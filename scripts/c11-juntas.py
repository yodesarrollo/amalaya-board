"""Cruce C10/C11 y retiros sobre metros X/Z del modelo. Python 3, Shapely 2 y matplotlib.

Desde la raíz: python scripts/c11-juntas.py escena-C11.json directorio_de_salida [recibo_de_marcha.json]
La lámina sólo dibuja el itinerario si el recibo procede del verificador de marcha.
"""
import argparse
import hashlib
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.path import Path as DrawPath
from matplotlib.patches import PathPatch
from shapely import union_all
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parents[1]
LEV = ROOT / "public/levantamiento"
FIT = LEV / "ajuste-visual/cuadras.json"
REG = LEV / "cuadras.json"
ROUTES = ROOT / "public/recorrido/rutas.json"
PHOTO = LEV / "evidence/D1-12/20261029-ola1/paquete.json"
PANO = "wCAjZTaNz6Qt4POhDordqw"


def read(path):
    return json.loads(path.read_text())


def by_id(entries, key):
    return next(e for e in entries if e["id"] == key)


def polygons(packed):
    return union_all([Polygon(p["points"], p.get("holes", [])) for p in packed])


def local(point):
    return Point((point["lng"] + 110.9547151) * 97200, (29.076115 - point["lat"]) * 110950)


def distance(a, b):
    first, second = nearest_points(a, b)
    return {"m": a.distance(b), "xz": [list(first.coords[0]), list(second.coords[0])]}


def floor_triangles(entry):
    values = entry["triangles"]
    assert len(values) % 6 == 0
    return union_all([Polygon(zip(values[i:i+6:2], values[i+1:i+6:2])) for i in range(0, len(values), 6)])


def clipped_triangle(face, sidewalk):
    """Clip real XYZ face against a vertical prism over one CCW sidewalk triangle."""
    poly = face[:]
    for a, b in zip(sidewalk, sidewalk[1:]+sidewalk[:1]):
        def side(p):
            return (b[0]-a[0])*(p[2]-a[1]) - (b[1]-a[1])*(p[0]-a[0])
        result = []
        for prev, curr in zip(poly[-1:]+poly[:-1],poly):
            sp, sc = side(prev), side(curr)
            if (sc >= 0) != (sp >= 0):
                t = sp/(sp-sc)
                result.append([p+t*(q-p) for p,q in zip(prev,curr)])
            if sc >= 0:
                result.append(curr)
        poly = result
        if not poly:
            break
    return poly


def measure_actual_meshes(scene, block, road, surface_entry, sidewalk):
    # Use indexed world-space XYZ from the detailed constructor. A vertical facade
    # can have zero projected area but still bound the min/max elevation.
    meshes = [m for m in scene["meshes"] if m["owner"] == "D1-12"]
    tri_values = surface_entry["triangles"]
    floor_tri = []
    for i in range(0,len(tri_values),6):
        shape = Polygon(zip(tri_values[i:i+6:2],tri_values[i+1:i+6:2]))
        floor_tri.append((shape.bounds, list(orient(shape, sign=1).exterior.coords)[:-1]))
    projections, overhangs = [], []
    for mesh in meshes:
        rows = []
        verts = mesh["vertices"]
        for indices, color in zip(mesh["faces"],mesh["colors"],strict=True):
            face = [verts[i] for i in indices]
            proj = Polygon([(v[0],v[2]) for v in face])
            if proj.area > 1e-12:
                projections.append(proj)
            xmin,zmin,xmax,zmax = proj.bounds
            for (x0,z0,x1,z1), tri in floor_tri:
                if xmax < x0 or xmin > x1 or zmax < z0 or zmin > z1:
                    continue
                clipped = clipped_triangle(face,tri)
                if clipped:
                    rows.append((color, min(v[1] for v in clipped), max(v[1] for v in clipped)))
        if rows:
            overhangs.append({"malla":mesh["name"], "ruta":mesh["path"],
                              "colores":sorted(set(r[0] for r in rows)),
                              "intervalo_Y":[min(r[1] for r in rows),max(r[2] for r in rows)]})
    footprint = union_all(projections)
    aerial = footprint.intersection(sidewalk)
    # Max distance of any overhang point to the nearest pavement edge. The
    # offset uses GEOS round joins. Retain the binary-search bracket for audit.
    lo,hi = 0.,1.
    if not aerial.is_empty:
        assert sidewalk.buffer(-hi,quad_segs=64).disjoint(aerial)
        while hi - lo > .000005:
            mid = (lo+hi)/2
            if sidewalk.buffer(-mid,quad_segs=64).intersects(aerial):
                lo = mid
            else:
                hi = mid
    else:
        hi = 0.
    return {
        "proyeccion_union_area_m2":footprint.area,
        "distancia_planimetrica_manzana_m":distance(footprint,block.boundary),
        "distancia_planimetrica_calzada_m":distance(footprint,road),
        "distancia_planimetrica_banqueta_m":distance(footprint,sidewalk),
        "fuera_manzana_m2":footprint.difference(block).area,
        "vuelo_sobre_banqueta_m2":aerial.area,
        "profundidad_max_vuelo_m_intervalo":[lo,hi],
        "definicion_profundidad":"Máximo retiro del punto de vuelo al borde más cercano del pavimento; erosión plana y bisección.",
        "intervalo_Y_sobre_banqueta_m":[min(m["intervalo_Y"][0] for m in overhangs),max(m["intervalo_Y"][1] for m in overhangs)] if overhangs else None,
        "elevacion_modelo_banqueta_Y":surface_entry["elevation"],
        "partes_en_prisma_banqueta":overhangs,
    }


def mesh_ground(scene, name):
    key = "road" if name == "vial" else "sidewalk"
    mesh = next(m for m in scene["meshes"] if m["name"] == f"Ajuste visual · {key} · {name}")
    vertices = mesh["vertices"]
    values = [v for face in mesh["faces"] for i in face for v in (vertices[i][0],vertices[i][2])]
    return {"triangles":values, "elevation":vertices[0][1]}


def sections_at(x, walk_a, walk_b, road):
    # Intersect in XZ, measuring along Z. Restrict to the interior length of the facing
    # fronts, away from both intersections. Never connect across disjoint components.
    section = LineString([(x, 170), (x, 192)])
    a = walk_a.intersection(section)
    b = walk_b.intersection(section)
    underside = a.bounds[3]
    topside = b.bounds[1]
    assert underside < topside
    middle = LineString([(x, underside), (x, topside)])
    r = road.intersection(middle)
    assert not r.is_empty and r.geom_type == "LineString"
    return {"x": x, "z_borde_C10": underside, "z_borde_C11": topside,
            "calzada_Z_m": r.length, "junta_sur_C10_Z_m": r.bounds[1] - underside,
            "junta_norte_C11_Z_m": topside - r.bounds[3]}


def draw_geometry(ax, geometry, color, edge, label):
    if geometry.is_empty:
        return
    parts = geometry.geoms if isinstance(geometry, MultiPolygon) else [geometry]
    for part in parts:
        if part.geom_type != "Polygon":
            continue
        part = orient(part, sign=1)
        cs = []
        vs = []
        for ring in [part.exterior, *part.interiors]:
            pts = list(ring.coords)
            cs.extend([DrawPath.MOVETO, *([DrawPath.LINETO] * (len(pts) - 2)), DrawPath.CLOSEPOLY])
            vs.extend(pts)
        ax.add_patch(PathPatch(DrawPath(vs, cs), facecolor=color, edgecolor=edge, lw=.8, label=label))
        label = None


def perimeter_audit(fit, c11, sidewalk, road):
    # INEGI enumerates six edges for four street fronts; split internal
    # collinear vertices on Salido (0,1) and Bavispe (3,4) explicitly.
    assert c11.exterior.is_ccw
    ring = list(c11.exterior.coords)
    assert len(ring) == 7
    neighbors = {k:polygons(fit["independentBlockBoundaries"][k]) for k in ["C09","C10","C12","C14"]}
    sw_neighbors = {k:polygons(by_id(fit["surfaces"],k)["polygons"]) for k in neighbors}
    sections = []
    names = ["N · Felipe Salido", "N · Felipe Salido", "E · Mina", "S · Bavispe", "S · Bavispe", "O · Pino Suárez"]
    for i,(a,b) in enumerate(zip(ring, ring[1:])):
        edge = LineString([a,b])
        mid = edge.interpolate(.5,normalized=True)
        nx, nz = (b[1]-a[1])/edge.length, (a[0]-b[0])/edge.length
        inner = LineString([mid,(mid.x-3*nx,mid.y-3*nz)])
        outer = LineString([mid,(mid.x+40*nx,mid.y+40*nz)])
        crossed = sorted((mid.distance(g.intersection(outer)), k) for k,g in neighbors.items()
                         if outer.intersection(g).length > .01)
        carriage = road.intersection(outer)
        parts = getattr(carriage,"geoms",[carriage])
        first = min((g for g in parts if g.geom_type=="LineString"), key=mid.distance)
        sections.append({
            "arista":i,"lado":names[i],"longitud_borde_m":edge.length,
            "sin_banqueta_a_35mm_m":edge.difference(sidewalk.buffer(.035)).length,
            "sin_calzada_a_35mm_m":edge.difference(road.buffer(.035)).length,
            "vertice_inicial_a_banqueta_m":Point(a).distance(sidewalk),
            "media_arista_xz":list(mid.coords[0]),
            "ancho_banqueta_sobre_normal_media_m":inner.intersection(sidewalk).length,
            "calzada_contigua_sobre_normal_media_m":first.length,
            "vecina_en_normal_media_hasta_40m":crossed[0][1] if crossed else None})
    return {
        "anillos_exteriores":1 if sidewalk.geom_type == "Polygon" else len(sidewalk.geoms),
        "huecos_del_anillo_principal":len(sidewalk.interiors) if sidewalk.geom_type=="Polygon" else None,
        "frentes":sections,
        "separacion_a_banquetas_de_vecinas_m":{k:sidewalk.distance(g) for k,g in sw_neighbors.items()},
        "metodo":"Cobertura lineal de cada arista y distancia de sus vértices al pavimento, tolerancia horizontal 0.035 m. Las normales centrales se miden desde el borde de la manzana. Bavispe sin contraparte de las cuatro vecinas en la normal; C09 diagonal. Sin deslinde catastral o certificación de tránsito por toda la acera.",
    }


def make_figure(out, blocks, road, walks, building, receipt):
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 7.1), gridspec_kw={"width_ratios":[1.02, 1]})
    for ax, bounds, title in zip(axes, [(-144, -54, 91, 237), (-119, -80, 173, 195)],
                                ["Planta de conjunto", "Junta de Felipe Salido"]):
        x0, x1, z0, z1 = bounds
        frame = box(x0, z0, x1, z1)
        draw_geometry(ax, road.intersection(frame), "#e2e1dc", "#a6a6a0", "Calzada")
        for k in ["C10", "C11"]:
            ring = blocks[k].exterior
            ax.plot(*ring.xy, color="#474747", lw=.7, ls=":")
            draw_geometry(ax, walks[k].intersection(frame), "#d4bc91", "#9d8058", "Banqueta" if k == "C10" else None)
        draw_geometry(ax, building.intersection(frame), "#75a4a2", "#356b69", "89 · planta efectiva")
        if receipt:
            pts = receipt["itinerario_xz"]
            ax.plot(*zip(*pts), color="#803d65", lw=1.9, ls="--", label="Marcha simulada")
            ax.plot(*pts[0], marker="o", ms=5, color="#803d65")
            ax.plot(*pts[-1], marker="s", ms=5, color="#803d65")
        ax.set(xlim=(x0, x1), ylim=(z1, z0), xlabel="X local (m)", ylabel="Z local (m)", title=title, aspect="equal")
        ax.set_axisbelow(True)
        ax.grid(alpha=.15)
    axes[0].text(-107, 147, "25 / C10", ha="center", color="#454545")
    axes[0].text(-97, 207, "26 / C11", ha="center", color="#253f40")
    axes[0].text(-93, 183.0, "Felipe Salido", fontsize=7, ha="center", rotation=4)
    axes[0].text(-98, 234.5, "Bavispe", fontsize=7, ha="center", rotation=3)
    axes[0].text(-60, 211, "Mina", fontsize=7, ha="center", rotation=88)
    axes[0].text(-137.5, 210, "Pino Suárez", fontsize=7, ha="center", rotation=83)
    xs = -100
    section = sections_at(xs, walks["C10"], walks["C11"], road)
    za, zb = section["z_borde_C10"], section["z_borde_C11"]
    axes[1].plot([xs, xs], [za, zb], color="#313637", lw=.9, ls=":")
    axes[1].annotate(f"Calzada • {section['calzada_Z_m']:.2f} m", xy=(xs, (za+zb)/2),
                     xytext=(-117, 177), arrowprops={"arrowstyle":"-", "color":"#474747"}, fontsize=8)
    axes[1].text(-116.5, 191.4, "Junta de diseño ≈ 0.02 m por lado\nentre las capas de pavimento", fontsize=9)
    handles, labels = axes[0].get_legend_handles_labels()
    fig.legend(handles, labels, loc="lower center", ncol=4, frameon=False)
    fig.suptitle("Edificio 89 • encuentro entre las cuadras 25 y 26", fontsize=16, x=.5, y=.985)
    fig.text(.5, .921, "Cartografía aproximada del modelo   /   norte hacia arriba   /   escala local en metros",
             ha="center", fontsize=10, color="#4c5353")
    fig.tight_layout(rect=(.02, .055, .99, .905))
    fig.savefig(out / "planta-junta.png", dpi=155, bbox_inches="tight")
    plt.close(fig)


def supplement_p113(receipt, joined, fit, draw, blocks, walks, building, out):
    from subprocess import check_output
    line = LineString(receipt["itinerario_xz"])
    assert line.coords[-1] == tuple(joined["itinerario_xz"][0])
    raw = json.loads(check_output(["node","--input-type=module","-e",
        "import {SHEET_PLANS} from './public/levantamiento/sheet-plan-data.js'; console.log(JSON.stringify(SHEET_PLANS))"],
        cwd=ROOT, text=True))
    reg10 = by_id(read(REG)["blocks"], "C10")
    by_building = {}
    for owner in reg10["buildingIds"]:
        assert not any(a["id"] == owner for a in fit["adjustments"])
        entry = next((p for p in fit["planCorrections"] if p["id"] == owner), None) or by_id(raw, owner)
        by_building[owner] = polygons([entry])
    no_surface = line.difference(union_all(list(draw.values())))
    parts = sorted((g for g in getattr(no_surface,"geoms",[no_surface]) if not g.is_empty),
                   key=lambda g:line.project(Point(g.coords[0])))
    assert all(line.intersection(g).length < .00001 for g in by_building.values())
    result = {
        "longitud_conector_m":line.length, "total_P113_Bavispe_por_sentido_m":line.length+joined["ida"]["longitud_m"],
        "por_superficie_m":{k:g.intersection(line).length for k,g in draw.items()},
        "sin_capa_de_pavimento_del_ajuste_m":no_surface.length,
        "tramos_sin_capa":[{"desde_xz":list(g.coords[0]),"hasta_xz":list(g.coords[-1]),"longitud_m":g.length} for g in parts],
        "interseccion_eje_con_plantas_C10_m":{k:g.intersection(line).length for k,g in by_building.items()},
        "primera_salida_a_banqueta_m":parts[0].length, "distancia_del_pie_de_P113_a_banqueta_m":Point(line.coords[0]).distance(walks["C10"]),
        "alcance":"El tramo inicial parte del espacio libre entre plantas dentro de la manzana. El ajuste no clasifica ese suelo como banqueta ni calzada. La geometría no establece derecho de paso, pavimentación o acceso real a un inmueble.",
    }
    (out/"p113-suelo.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    fig,ax = plt.subplots(figsize=(7.1,7.8))
    frame = box(-143,95,-54,236)
    draw_geometry(ax,draw["vial"].intersection(frame),"#e2e1dc","#a6a6a0","Calzada")
    for k in ["C10","C11"]:
        ax.plot(*blocks[k].exterior.xy,color="#474747",lw=.7,ls=":")
        draw_geometry(ax,walks[k].intersection(frame),"#d4bc91","#9d8058","Banqueta" if k=="C10" else None)
    for k,g in by_building.items():
        draw_geometry(ax,g.intersection(frame),"#becbca","#87908f",None)
    draw_geometry(ax,building,"#75a4a2","#356b69","89 · planta efectiva")
    ax.plot(*line.xy,color="#602752",lw=1.8,label="P113 al cruce de C10")
    for i,g in enumerate(parts):
        ax.plot(*g.xy,color="#c55318",lw=2.2,ls="--",label="Sin pavimento clasificado" if i==0 else None)
    ax.plot(*zip(*joined["itinerario_xz"]),color="#344692",lw=1.7,label="Cruce al frente Bavispe")
    for pt,tag,delta in [(line.coords[0],"P113 (pie libre)",(6,2)),(line.coords[-1],"Cruce C10",(4,-7)),
                         (joined["itinerario_xz"][-1],"89 / Bavispe",(-22,-2))]:
        ax.scatter(*pt,color="#2b3536",s=18,zorder=5)
        ax.annotate(tag,xy=pt,xytext=(pt[0]+delta[0],pt[1]+delta[1]),fontsize=9,
                    bbox={"facecolor":"white","edgecolor":"none","pad":1.4,"alpha":.88},
                    arrowprops={"arrowstyle":"-","color":"#414141"})
    ax.set(aspect="equal", xlim=(-143,-54),ylim=(237,93),xlabel="X local (m)",ylabel="Z local (m)")
    ax.grid(alpha=.16);ax.set_axisbelow(True)
    fig.suptitle("Ruta de P113 al edificio 89",fontsize=16,y=.97)
    ax.set_title("Ida y vuelta simuladas • Norte hacia arriba",fontsize=10)
    ax.legend(loc="upper center",bbox_to_anchor=(.5,-.095),ncol=2,frameon=False,fontsize=8)
    fig.subplots_adjust(bottom=.20,top=.87);fig.savefig(out/"planta-P113.png",dpi=150,bbox_inches="tight");plt.close(fig)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("mallas", type=Path, help="Salida de scripts/exportar-c11-revision.mjs")
    p.add_argument("salida", type=Path)
    p.add_argument("recibo_marcha", nargs="?", type=Path)
    p.add_argument("--p113",type=Path,help="Recibo de scripts/c11-juntas-p113.mjs para dibujar el enlace extendido")
    args = p.parse_args()
    args.salida.mkdir(parents=True, exist_ok=True)
    fit, registry = read(FIT), read(REG)
    selected = by_id(fit["planCorrections"], "D1-12")
    raw = polygons(selected["before"])
    scene = read(args.mallas)
    assert scene["plan"]["points"] == selected["points"], "El recorrido debe conservar el contorno de R1"
    building = polygons([scene["plan"]])
    blocks = {k: polygons(fit["independentBlockBoundaries"][k]) for k in ["C10", "C11"]}
    features = {e["id"]: e for e in fit["surfaces"] if e["id"] in ["vial", "C10", "C11"]}
    walk = {k: polygons(features[k]["polygons"]) for k in blocks}
    road = polygons(features["vial"]["polygons"])
    # Compare the triangles sent to the constructor to the polygon design, near C11.
    frame = box(-145, 88, -54, 236)
    draw = {k: floor_triangles(entry).intersection(frame) for k, entry in features.items()}
    roads_areas = {k: draw[k].symmetric_difference((road if k == "vial" else walk[k]).intersection(frame)).area for k in draw}
    assert all(v < .01 for v in roads_areas.values())
    reg11 = by_id(registry["blocks"], "C11")
    inegi = MultiPolygon([Polygon(p[0], p[1:]) for p in reg11["boundaryLocal"]["coordinates"]])
    assert reg11["buildingIds"] == ["D1-12"] and "C10" in reg11["adjacentBlocks"]
    assert blocks["C11"].symmetric_difference(inegi).area < 1e-6
    assert building.is_valid and len(building.interiors) == 2
    assert building.difference(blocks["C11"]).area < 1e-6 and raw.difference(blocks["C11"]).area > 1
    cuts = [sections_at(x, draw["C10"], draw["C11"], draw["vial"]) for x in range(-125,-67)]
    routes = read(ROUTES)["rutas"]
    jpgs = {p.stem for p in ROUTES.parent.glob("*.jpg")}
    catalogued = {p["id"] for r in routes for p in r["puntos"]}
    pano_routes = []
    for r in routes:
        p = min(r["puntos"], key=lambda p: blocks["C11"].distance(local(p)))
        pano_routes.append({"ruta": r["id"], "puntos": len(r["puntos"]), "parada_cercana": p["orden"], "id":p["id"],
                            "a_limite_C11_m": blocks["C11"].distance(local(p)),
                            "a_planta_89_m": building.distance(local(p)), "archivo_jpg": p["id"] in jpgs})
    assert catalogued <= jpgs
    result = {
        "unidades": "Metros de maqueta en X/Z. Distancias horizontales entre plantas o contornos explícitos.",
        "anillo_base_area_neta_m2":raw.area, "anillo_efectivo_area_neta_m2":building.area,
        "area_base_fuera_manzana_m2":raw.difference(inegi).area, "area_efectiva_fuera_manzana_m2":building.difference(inegi).area,
        "plantas_vecinas": reg11["adjacentBlocks"], "patios_area_planta_m2":[Polygon(r).area for r in building.interiors],
        "distancias_planta_efectiva":{
            "a_limite_manzana_inegi":distance(building, inegi.boundary),
            "a_banqueta_C11_triangulada":distance(building,draw["C11"]), "a_calzada_triangulada":distance(building,draw["vial"]),
            "a_lindero_catastral":None,
        },
        "area_solape_planta_suelo_m2":{k:building.intersection(g).area for k,g in draw.items()},
        "area_solape_calzada_banqueta_C11_m2":draw["C11"].intersection(draw["vial"]).area,
        "separacion_banquetas_C10_C11_global_m":walk["C10"].distance(walk["C11"]),
        "junta_minima_C11_calzada_poligonos_m":walk["C11"].distance(road),
        "diferencia_simetrica_malla_y_poligonos_en_ventana_m2": roads_areas,
        "ventana_xz_m":list(frame.bounds), "secciones_sobre_triangulos":cuts,
        "limites": ["Sin parcela catastral individual en estas fuentes: límite de manzana como referencia independiente.",
                    "La distancia es desde la planta efectiva; rejas y remates pueden sobresalir.",
                    "La junta de pavimentos es visible en las capas del ajuste; el suelo base y la colisión se prueban aparte.",
                    "Los 58 cortes métricos interiores excluyen bocacalles. No acreditan rampas ni accesibilidad física."],
        "notas_de_fuente":[r["historicalGaps"] for r in fit["reviews"] if r["blockId"] in blocks],
        "recorrido":{"por_ruta":pano_routes, "jpgs":len(jpgs),"ids_georreferenciados":len(catalogued),
                     "jpgs_sin_parada_en_rutas":sorted(jpgs-catalogued),
                     "pano_Bavispe_id":PANO,"pano_Bavispe_jpg_local":PANO in jpgs,
                     "consta_en_ficha_ola1":PANO in PHOTO.read_text()},
        "fuentes_sha256":{str(path.relative_to(ROOT)):hashlib.sha256(path.read_bytes()).hexdigest()
                          for path in [FIT, REG, ROUTES, PHOTO, LEV/"ajuste-visual-data.js"]},
    }
    result["rangos_transectos_m"] = {
        k: [min(c[k] for c in cuts), max(c[k] for c in cuts)]
        for k in ["calzada_Z_m", "junta_sur_C10_Z_m", "junta_norte_C11_Z_m"]}
    assert all(area < 1e-5 for area in result["area_solape_planta_suelo_m2"].values())
    receipt = read(args.recibo_marcha) if args.recibo_marcha else None
    runtime_walk = mesh_ground(scene,"C11")
    runtime_pavement = floor_triangles(runtime_walk)
    result["envolvente_detallada_89"] = measure_actual_meshes(
        scene,blocks["C11"],floor_triangles(mesh_ground(scene,"vial")),runtime_walk,runtime_pavement)
    result["distancias_planta_efectiva"]["a_banqueta_C11_binaria_Float32"] = distance(building,runtime_pavement)
    result["perimetro_C11"] = perimeter_audit(fit, blocks["C11"], walk["C11"], road)
    result["mallas_sha256"] = hashlib.sha256(args.mallas.read_bytes()).hexdigest()
    if receipt:
        assert receipt["escena_sha256"] == result["mallas_sha256"]
        line = LineString(receipt["itinerario_xz"])
        outside = line.difference(union_all(list(draw.values())))
        result["suelo_del_itinerario"] = {
            "distancia_total_m":line.length, "por_superficie_m":{k:g.intersection(line).length for k,g in draw.items()},
            "sin_capa_de_ajuste_m":outside.length,
            "juntas_xz":[list(g.coords) for g in getattr(outside, "geoms", [outside]) if not g.is_empty],
        }
    make_figure(args.salida, blocks, draw["vial"], walk, building, receipt)
    (args.salida/"medidas-juntas.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    if args.p113:
        assert receipt, "El suplemento requiere los dos recibos de marcha"
        supplement_p113(read(args.p113), receipt, fit, draw, blocks, walk, building, args.salida)
    print(json.dumps(result["rangos_transectos_m"], ensure_ascii=False))


if __name__ == "__main__":
    main()
