"""M8-51: GEOS/GDAL, mallas de exportar-mallas-c15.mjs. Unidades locales en metros."""
import argparse
import hashlib
import itertools
import json
import math
from pathlib import Path
import struct
import subprocess

from osgeo import gdal, ogr


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/levantamiento"
IDS = ["D2-21", "D2-22", "D2-23", "D2-24"]
AREA_ROUNDOFF = 1e-8  # únicamente para el empalme decimal de secciones contiguas


def read_json(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def polygon(points, holes=()):
    geom = ogr.Geometry(ogr.wkbPolygon)
    for vertices in (points, *holes):
        ring = ogr.Geometry(ogr.wkbLinearRing)
        for x, z in vertices:
            ring.AddPoint_2D(x, z)
        ring.CloseRings()
        geom.AddGeometry(ring)
    return geom


def merged(parts):
    collection = ogr.Geometry(ogr.wkbGeometryCollection)
    for part in parts:
        collection.AddGeometry(part)
    return collection.UnaryUnion()


def area(geom):
    kind = geom.GetGeometryName()
    if kind in ("POLYGON", "MULTIPOLYGON"):
        return geom.Area()
    if kind == "GEOMETRYCOLLECTION":
        return sum(area(geom.GetGeometryRef(i)) for i in range(geom.GetGeometryCount()))
    return 0.0


def silhouette(triangles):
    """Incluye la arista o el punto proyectado incluso para caras verticales."""
    parts = []
    for triangle in triangles:
        points = [(triangle[i], triangle[i+2]) for i in (0, 3, 6)]
        assert all(math.isfinite(c) for point in points for c in point)
        (x1, z1), (x2, z2), (x3, z3) = points
        cross = (x2-x1)*(z3-z1) - (z2-z1)*(x3-x1)
        if cross:
            geom = polygon(points)
        else:
            unique = sorted(set(points))
            geom = ogr.Geometry(ogr.wkbPoint if len(unique) == 1 else ogr.wkbLineString)
            for x, z in unique:
                geom.AddPoint_2D(x, z)
        parts.append(geom)
    assert parts
    return merged(parts)


def inventory_and_sections():
    # Leer los módulos ES; contiene funciones y comentarios, además de los puntos.
    program = """
      import {SHEET_PLANS} from './public/levantamiento/sheet-plan-data.js';
      const units = {};
      for (const n of [112,113,114,115]) {
        const name = 'C15_'+n;
        const mod = await import('./public/levantamiento/c15-'+n+'-data.js');
        const building = mod[name].buildings[0];
        const {sections,id} = building;
        units[id] = {sections, inventory:SHEET_PLANS.find(p=>p.id===id)};
      }
      console.log(JSON.stringify(units));
    """
    out = subprocess.check_output(["node", "--input-type=module", "-e", program], cwd=ROOT)
    return json.loads(out)


def audit(scene_path):
    registry = read_json(SOURCE / "cuadras.json")
    block = next(b for b in registry["blocks"] if b["id"] == "C15")
    lot = ogr.CreateGeometryFromJson(json.dumps(block["boundaryLocal"]))
    adjustment = read_json(SOURCE / "ajuste-visual/cuadras.json")
    walk = next(s for s in adjustment["surfaces"] if s["id"] == "C15" and s["kind"] == "sidewalk")
    sidewalk = merged(polygon(s["points"], s.get("holes", [])) for s in walk["polygons"])
    modeled = read_json(scene_path)["units"]
    plans = inventory_and_sections()
    assert set(modeled) == set(plans) == set(IDS) == set(block["buildingIds"])
    checks, units, footprints, meshes = [], {}, {}, {}
    for uid in IDS:
        data = plans[uid]
        old = data["inventory"]
        inv = polygon(old["points"], old.get("holes", []))
        sections = data["sections"]
        individual = {s["part"]: polygon(s["points"], s.get("holes", [])) for s in sections}
        assert all(p.IsValid() for p in individual.values())
        footprint = footprints[uid] = merged(individual.values())
        inside = [
            {"secciones": [a,b], "interseccion_m2": area(pa.Intersection(pb))}
            for (a,pa), (b,pb) in itertools.combinations(individual.items(), 2)
        ]
        tris = modeled[uid]["triangles"]
        detailed = meshes[uid] = silhouette(tris)
        exterior = area(detailed.Difference(lot))
        walk_overlap = area(detailed.Intersection(sidewalk))
        checks.extend([lot.Contains(detailed), detailed.Disjoint(sidewalk),
                       all(p["interseccion_m2"] <= AREA_ROUNDOFF for p in inside)])
        units[uid] = {
            "planta_inventario_m2": area(inv), "incertidumbre_inventario_m": old.get("uncertaintyMeters"),
            "planta_inventario_fuera_inegi_m2": area(inv.Difference(lot)),
            "huella_secciones_m2": area(footprint), "proyeccion_malla_m2": area(detailed),
            "secciones": list(individual), "juntas_mismo_edificio": inside,
            "triangulos_malla": len(tris),
            "huella_a_banqueta_m": footprint.Distance(sidewalk),
            "malla_a_banqueta_m": detailed.Distance(sidewalk),
            "malla_al_limite_inegi_m": detailed.Distance(lot.GetBoundary()),
            "malla_fuera_inegi_m2": exterior, "malla_sobre_banqueta_m2": walk_overlap,
        }
    # La cubierta y las fachadas se exportan con coordenadas Float32.
    # En esa misma precisión, probar el vacío completo y el piso por separado.
    def float32(value):
        return struct.unpack("f", struct.pack("f", value))[0]

    hole = plans["D2-23"]["sections"][0]["holes"][0]
    opening = polygon([[float32(x), float32(z)] for x, z in hole])
    faces = modeled["D2-23"]["triangles"]
    floor_cut = 0.5
    high = [t for t in faces if max(t[i] for i in (1, 4, 7)) > floor_cut]
    low = [t for t in faces if max(t[i] for i in (1, 4, 7)) <= floor_cut]
    over = area(silhouette(high).Intersection(opening))
    uncovered_floor = area(opening.Difference(silhouette(low)))
    checks.extend([over == 0, uncovered_floor == 0])
    courtyard = {
        "id": "D2-23", "vacio_nominal_m2": area(polygon(hole)),
        "vacio_en_precision_malla_m2": area(opening),
        "altura_de_corte_m": floor_cut,
        "proyeccion_de_caras_que_superan_corte_sobre_vacio_m2": over,
        "superficie_sin_piso_m2": uncovered_floor,
    }
    pairs = []
    for a,b in itertools.combinations(IDS, 2):
        separation = meshes[a].Distance(meshes[b])
        disjoint = meshes[a].Disjoint(meshes[b])
        checks.append(disjoint and separation > 0)
        pairs.append({
            "edificios": [a,b], "huellas_separacion_m": footprints[a].Distance(footprints[b]),
            "mallas_separacion_horizontal_m": separation,
            "mallas_interseccion_proyectada_m2": area(meshes[a].Intersection(meshes[b])),
            # Con proyecciones XY disjuntas se prueba un volumen de intersección nulo a toda altura.
            "solape_volumetrico_m3": 0 if disjoint else None,
        })
    return {
        "prueba": "M8-51 / C15", "fuente_inegi": block["source"], "cvegeo": block["cvegeo"],
        "metodo": "Unión GEOS en XZ de cada triángulo completo de las mallas por dueño. Una distancia positiva prueba separación de los sólidos a cualquier altura. Una proyección común dejaría el volumen indeterminado y la prueba fallaría.",
        "banqueta": "Distancia horizontal mínima a toda la superficie modelada (polígono con hueco). La huella descuenta los patios abiertos; la malla incluye salientes y pisos visibles.",
        "limite": "Lindero de manzana INEGI; no hay predios catastrales individuales ni levantamiento de banqueta.",
        "gdal": gdal.VersionInfo("RELEASE_NAME"),
        "tolerancia_solo_juntas_internas_m2": AREA_ROUNDOFF,
        "sha256_escena_json": digest(scene_path),
        "sha256_inegi": digest(SOURCE / "cuadras.json"),
        "sha256_ajuste": digest(SOURCE / "ajuste-visual/cuadras.json"),
        "inegi_m2": area(lot), "banqueta_m2": area(sidewalk), "unidades": units,
        "patio": courtyard, "parejas": pairs, "pasa": all(checks)
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--escena", required=True, type=Path)
    parser.add_argument("--salida", required=True, type=Path)
    args = parser.parse_args()
    result = audit(args.escena)
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    args.salida.write_text(json.dumps(result, indent=2, ensure_ascii=False, allow_nan=False) + "\n")
    print(f"{args.salida} · {'PASA' if result['pasa'] else 'REVISAR'}")
    raise SystemExit(0 if result["pasa"] else 1)
