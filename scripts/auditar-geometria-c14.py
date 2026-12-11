"""Mediciones en metros del modelo de C14 y lámina a escala. Python 3, Shapely 2, Pillow.
Uso: python3 scripts/auditar-geometria-c14.py mallas-c14.json geometria/resultado.json
Los valores geométricos se refieren al modelo digital, con las incertidumbres de sus fuentes.
"""
import argparse
import hashlib
import itertools
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from shapely import MultiPoint, Polygon, box, union_all
from shapely.geometry import shape
from shapely.ops import nearest_points

ROOT = Path(__file__).resolve().parents[1] / "public" / "levantamiento"
IDS = [f"D2-{i}" for i in range(16, 21)]
AREA_TOLERANCE = 1e-8


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def r(value):
    return round(value, 8)


def section_polygon(part):
    polygon = Polygon(part["points"], part.get("holes", []))
    if not polygon.is_valid or polygon.is_empty:
        raise ValueError(f"Contorno inválido en {part.get('part', '')}")
    return polygon


def project(triangle):
    """Una pared vertical proyecta línea; conservarla al medir despejes."""
    return MultiPoint([(triangle[i], triangle[i+2]) for i in (0, 3, 6)]).convex_hull


def nearest(a, b):
    return [[r(p.x), r(p.y)] for p in nearest_points(a, b)]


def limits(polygon, sidewalk, block):
    return {
        "distancia_banqueta_m": r(polygon.distance(sidewalk)),
        "puntos_mas_cercanos_xz": nearest(polygon, sidewalk),
        "sobre_banqueta_m2": r(polygon.intersection(sidewalk).area),
        "fuera_inegi_m2": r(polygon.difference(block).area),
        "contenido_inegi": block.covers(polygon),
    }


def project_above(triangle, height):
    """Proyectar sólo el área que obstruye un rayo vertical desde esa altura."""
    vertices = [triangle[j:j+3] for j in (0, 3, 6)]
    clipped = []
    for a, b in zip(vertices, vertices[1:]+vertices[:1]):
        if a[1] >= height:
            clipped.append((a[0], a[2]))
        if (a[1] < height) != (b[1] < height):
            t = (height-a[1])/(b[1]-a[1])
            clipped.append((a[0]+t*(b[0]-a[0]), a[2]+t*(b[2]-a[2])))
    return MultiPoint(clipped).convex_hull


def sidewalk_heights(mesh, sidewalk, elevation):
    """Acotar altura y verificar los extremos con tapas horizontales sobre la banqueta."""
    all_levels, flat_hits, colors = [], [], set()
    for tri in mesh["triangles"]:
        hit = project(tri).intersection(sidewalk)
        if hit.is_empty:
            continue
        levels = [tri[1], tri[4], tri[7]]
        all_levels.extend(levels)
        colors.add(tri[9])
        if max(levels) == min(levels) and hit.area > 0:
            flat_hits.append(levels[0])
    y0, y1 = min(all_levels), max(all_levels)
    return {"colores": sorted(colors),
            "cota_y_m": [r(y0), r(y1)],
            "altura_sobre_banqueta_m": [r(y0-elevation), r(y1-elevation)],
            "extremos_confirmados_por_caras_horizontales": y0 in flat_hits and y1 in flat_hits}


def audit(buildings, block, sidewalk, elevation, holes):
    if [b["id"] for b in buildings] != IDS:
        raise ValueError("La exportación debe incluir las cinco unidades en orden.")
    rows, pairs, patios = [], [], []
    meshes, bodies = {}, {}
    roofs = []
    for b in buildings:
        ident = b["id"]
        sections = b["sections"] or [b]
        bodies[ident] = union_all([section_polygon(p) for p in sections])
        # Las proyecciones incluyen los salientes de todos los propietarios.
        parts = [union_all([project(t) for t in m["triangles"]]) for m in b["meshes"]]
        if not parts:
            raise ValueError(f"Sin mallas de {ident}")
        meshes[ident] = union_all(parts)
        sidewalk_parts = []
        for mesh, projection in zip(b["meshes"], parts):
            area = projection.intersection(sidewalk).area
            if area > 0:
                sidewalk_parts.append({"malla": mesh["name"], "sobre_banqueta_m2": r(area),
                                       **sidewalk_heights(mesh, sidewalk, elevation)})
            if ident == "D2-20":
                roofs.extend(project_above(t, 1) for t in mesh["triangles"])
        rows.append({"id": ident, "partes": len(sections),
                     "cuerpos": limits(bodies[ident], sidewalk, block),
                     "malla_completa": limits(meshes[ident], sidewalk, block),
                     "piezas_sobre_banqueta": sidewalk_parts})
    for a, b in itertools.combinations(IDS, 2):
        distance = meshes[a].distance(meshes[b])
        area = meshes[a].intersection(meshes[b]).area
        pairs.append({"a": a, "b": b, "distancia_proyectada_m": r(distance),
                      "interseccion_proyectada_m2": r(area),
                      "solape_volumetrico_m3": 0 if area == 0 else None})
    last = buildings[-1]
    columns = union_all([box(c["min"][0], c["min"][2], c["max"][0], c["max"][2])
                         for c in last["colliders"] if c["min"][1] < 1.5 < c["max"][1]])
    overhead = union_all(roofs)
    covers = []
    for i, h in enumerate(holes, 1):
        center = h.centroid
        cover = h.intersection(overhead)
        covers.append(cover)
        intersecting = []
        for p in last["sections"]:
            area = section_polygon(p).intersection(h).area
            if area > AREA_TOLERANCE:
                intersecting.append({"seccion": p["part"], "planta_en_patio_m2": r(area)})
        patios.append({
            "patio": i, "inventario_m2": r(h.area), "proyeccion_sobre_1m_m2": r(cover.area),
            "abierto_al_cielo_porcentaje": r(100 * (h.area-cover.area) / h.area),
            "centroide_xz": [r(center.x), r(center.y)],
            "centroide_abierto": not overhead.covers(center),
            "centroide_sin_colision_a_1_5m": not columns.covers(center),
            "colision_a_1_5m_m2": r(h.intersection(columns).area),
            "secciones_intersectadas": intersecting,
            "integramente_abierto": cover.area < AREA_TOLERANCE,
        })
    return rows, pairs, patios, covers


def section_contacts(sections):
    checks = 0
    contacts = []
    for a, b in itertools.combinations(sections, 2):
        common = section_polygon(a).intersection(section_polygon(b))
        checks += 1
        if not common.is_empty:
            contacts.append({"secciones": [a["part"], b["part"]],
                             "area_comun_m2": r(common.area), "longitud_m": r(common.length)})
    return {"pares": checks, "contactos": contacts}


def plate(target, img_ref, ref, holes, covers, sections, patios):
    def pixel(x, z):
        lon, lat = -110.9547151+x/97200, 29.076115-z/110950
        n = 2 ** ref["tileZoom"]
        return (((lon+180)/360*n-ref["tileBounds"][0])*256,
                ((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n-ref["tileBounds"][1])*256)
    def font(size):
        return ImageFont.truetype("DejaVuSans.ttf", size)
    def ring(draw, geom, coord, **kw):
        if geom.is_empty:
            return
        if geom.geom_type == "Polygon":
            draw.polygon([coord(x, z) for x,z in geom.exterior.coords], **kw)
        elif hasattr(geom, "geoms"):
            for sub in geom.geoms:
                ring(draw, sub, coord, **kw)
    img = Image.open(img_ref).convert("RGB")
    board = Image.new("RGB", (1280, 665), "#f5f4ed")
    title = ImageDraw.Draw(board)
    title.text((24, 13), "D2-20   /   Patios abiertos en el modelo R3", fill="#13232d", font=font(30))
    title.text((24, 53), "C14   ·   Contornos vigentes sobre la aérea   ·   Norte arriba", fill="#344957", font=font(18))
    for i, h in enumerate(holes):
        width, height = 600, 388
        x0, z0, x1, z1 = h.bounds
        a, b = pixel(x0,z0), pixel(x1,z1)
        midx, midy = (a[0]+b[0])/2, (a[1]+b[1])/2
        wx = max((b[0]-a[0])*1.7, (b[1]-a[1])*1.7*width/height)
        crop = (math.floor(midx-wx/2), math.floor(midy-wx*height/width/2),
                math.ceil(midx+wx/2), math.ceil(midy+wx*height/width/2))
        def coord(x, z):
            dx, dy = pixel(x,z)
            return ((dx-crop[0])*width/(crop[2]-crop[0]), (dy-crop[1])*height/(crop[3]-crop[1]))
        panel = img.crop(crop).resize((width,height), Image.Resampling.BICUBIC).convert("RGBA")
        overlay = Image.new("RGBA", panel.size)
        draw = ImageDraw.Draw(overlay)
        for part in sections:
            ring(draw, section_polygon(part), coord, outline=(245,245,245,220), width=2)
        ring(draw, covers[i], coord, fill=(242,55,62,165))
        ring(draw, h, coord, outline=(255,228,77,255), width=4)
        panel = Image.alpha_composite(panel, overlay)
        scale_pixels = round((coord(x0+5,z0)[0]-coord(x0,z0)[0]))
        pd = ImageDraw.Draw(panel)
        pd.rectangle((12,height-35,25+scale_pixels,height-7), fill="#20252d")
        pd.line((19,height-14,19+scale_pixels,height-14), width=3, fill="white")
        pd.text((22,height-36), "5 m", fill="white", font=font(15))
        dx = 24+632*i
        title.text((dx,94), f"Patio {i+1}", font=font(24), fill="#13232d")
        board.paste(panel.convert("RGB"), (dx,135))
        m = patios[i]
        title.text((dx,532), f"{m['proyeccion_sobre_1m_m2']:.3f} m² cubiertos de {m['inventario_m2']:.3f} m²",
                   font=font(20), fill="#13232d")
        title.text((dx,561), "Cruces · " + (" / ".join(s["seccion"] for s in m["secciones_intersectadas"]) or "0 m²"),
                   font=font(17), fill="#344957")
    title.text((24,602), "Amarillo · contorno del patio en planta     Blanco · contorno de sección     Rojo · malla proyectada sobre el patio, y ≥ 1 m",
               font=font(18), fill="#13232d")
    title.text((24,633), "Fuente · Esri / Vantor, calco/referencia.webp, z19. Encaje visual según ajuste-visual; áreas medidas en el modelo.",
               font=font(16), fill="#344957")
    board.save(target, quality=92, optimize=True)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("mallas", type=Path)
    args.add_argument("salida", type=Path)
    opts = args.parse_args()
    data = read(opts.mallas)
    blocks = read(ROOT/"cuadras.json")["blocks"]
    av = read(ROOT/"ajuste-visual/cuadras.json")
    c14 = next(b for b in blocks if b["id"] == "C14")
    block = shape(c14["boundaryLocal"])
    sidewalk = next(s for s in av["surfaces"] if (s["id"],s["kind"]) == ("C14","sidewalk"))
    elevation = sidewalk["elevation"]
    sidewalk = union_all([section_polygon(p) for p in sidewalk["polygons"]])
    patio_source = next(p for p in av["planCorrections"] if p["id"] == "D2-20")
    holes = [Polygon(h) for h in patio_source["holes"]]
    if len(holes) != 2:
        raise ValueError("Se esperaban dos patios de inventario.")
    rows, pairs, patios, covers = audit(data["buildings"], block, sidewalk, elevation, holes)
    opts.salida.parent.mkdir(exist_ok=True,parents=True)
    result = {"unidades":"metros locales del proyecto; área en m²; volumen en m³",
              "sha256_mallas":hashlib.sha256(opts.mallas.read_bytes()).hexdigest(),
              "inegi": c14["cvegeo"], "cota_banqueta_y_m": elevation, "edificios": rows, "parejas": pairs, "patios_D2_20": patios,
              "secciones_D2_20": section_contacts(data["buildings"][-1]["sections"]),
              "criterios": {"solapes":"Proyección XZ de todos los triángulos. Intersección de área cero prueba volumen común cero. Un valor JSON null se reserva para un caso con área común positiva que exigiría un ensayo 3D adicional.",
                            "lote":"Contención de toda la proyección en boundaryLocal (INEGI).",
                            "banqueta":"Distancia mínima XZ al polígono de banqueta estimado; incluye salientes de fachada y azotea.",
                            "patio":"Intersección completa de cada hole de ajuste-visual con la proyección de todos los triángulos del 94 recortados a y ≥ 1 m. Colisión de caminante a y=1.5 m sólo contra las cajas del 94."}}
    opts.salida.write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n")
    ref = av["reference"]
    plate(opts.salida.with_name("patios-sobre-aerea.jpg"), ROOT.parent/ref["image"], ref,
          holes, covers, data["buildings"][-1]["sections"], patios)


if __name__ == "__main__":
    main()
