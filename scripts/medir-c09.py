#!/usr/bin/env python3
"""Mide la malla mundial que exporta blender-c09.py. Requiere GDAL/OGR con GEOS."""
import argparse
import hashlib
import itertools
import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

from osgeo import ogr

ROOT = Path(__file__).resolve().parents[1] / "public" / "levantamiento"
IDS = [f"D2-{i:02}" for i in range(3, 11)]


def polygon(shell, holes=()):
    geometry = ogr.Geometry(ogr.wkbPolygon)
    for points in (shell, *holes):
        ring = ogr.Geometry(ogr.wkbLinearRing)
        for x, z in points:
            ring.AddPoint_2D(x, z)
        ring.CloseRings()
        geometry.AddGeometry(ring)
    return geometry


def point_xz(vertex):
    point = ogr.Geometry(ogr.wkbPoint)
    point.AddPoint_2D(vertex[0], vertex[2])
    return point


def union(parts):
    collection = ogr.Geometry(ogr.wkbGeometryCollection)
    for part in parts:
        collection.AddGeometry(part)
    return collection.UnaryUnion() if collection.GetGeometryCount() else collection


def flat_face(vertices):
    """Una cara vertical proyecta a línea; una arista vertical, a punto."""
    points = list(dict.fromkeys((p[0], p[2]) for p in vertices))
    if len(points) >= 3:
        # Área orientada triangulada desde el primer vértice para evitar
        # cancelación por la distancia de la cuadra al origen.
        x, z = points[0]
        area2 = sum((u-x)*(w-z) - (v-z)*(t-x)
                    for (u,v),(t,w) in zip(points[1:], points[2:]))
        if area2:
            return polygon(points)
    if len(points) == 1:
        geometry = ogr.Geometry(ogr.wkbPoint)
        geometry.AddPoint_2D(*points[0])
        return geometry
    a, b = min(points), max(points)  # extremos lexicográficos de los puntos colineales
    geometry = ogr.Geometry(ogr.wkbLineString)
    geometry.AddPoint_2D(*a)
    geometry.AddPoint_2D(*b)
    return geometry


def clip_above(vertices, height):
    """Recorte lineal en cada cara antes de proyectar sobre el patio."""
    result = []
    last = vertices[-1]
    for current in vertices:
        if (last[1] > height) != (current[1] > height):
            t = (height - last[1]) / (current[1] - last[1])
            result.append([a + t*(b-a) for a,b in zip(last, current)])
        if current[1] > height:
            result.append(current)
        last = current
    return result


def faces(mesh):
    verts = mesh["vertices"]
    for face in mesh["faces"]:
        if len(face) != 3:
            raise ValueError(f"Cara sin triangular en {mesh['name']}")
        yield [verts[i] for i in face]


def area(geometry):
    # GetArea de un contacto lineal puro emite un aviso GDAL. Su área es cero.
    typ = geometry.GetGeometryName()
    if typ in ("POLYGON", "MULTIPOLYGON"):
        return geometry.GetArea()
    if typ == "GEOMETRYCOLLECTION":
        return sum(area(geometry.GetGeometryRef(i)) for i in range(geometry.GetGeometryCount()))
    return 0.0


def read_source(path):
    return json.loads(path.read_bytes())


def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def measure(scene_path):
    scene = read_source(scene_path)
    blocks_path = ROOT / "cuadras.json"
    sidewalk_path = ROOT / "ajuste-visual" / "cuadras.json"
    block = next(b for b in read_source(blocks_path)["blocks"] if b["id"] == "C09")
    assert block["buildingIds"] == IDS
    lot = ogr.CreateGeometryFromJson(json.dumps(block["boundaryLocal"]))
    source = next(s for s in read_source(sidewalk_path)["surfaces"]
                  if s["kind"] == "sidewalk" and s["id"] == "C09")
    sidewalk_reference = union(polygon(p["points"], p.get("holes", [])) for p in source["polygons"])
    units = defaultdict(list)
    sidewalks = []
    for mesh in scene["meshes"]:
        if mesh.get("owner") in IDS:
            units[mesh["owner"]].append(mesh)
        if mesh.get("role") == "sidewalk":
            sidewalks.append(mesh)

    if set(units) != set(IDS):
        raise ValueError(f"Identidad incompleta en el mundo exportado: {sorted(units)}")
    if not sidewalks:
        raise ValueError("Falta la malla de banqueta activa C09 en el mundo exportado")
    walk = union(flat_face(f) for mesh in sidewalks for f in faces(mesh))
    if not 0.99 < area(walk) / area(sidewalk_reference) < 1.01:
        raise ValueError("La superficie extraída y la banqueta C09 de ajuste-visual discrepan en más de 1 %")
    footprints = {}
    mesh_projections = {}
    summary = {}
    for unit in IDS:
        meshes = units[unit]
        mesh_projections[unit] = [(m["name"], union(flat_face(f) for f in faces(m))) for m in meshes]
        projection = union(g for _, g in mesh_projections[unit])
        if not projection.IsValid() or projection.IsEmpty():
            raise ValueError(f"Proyección inválida: {unit}")
        footprints[unit] = projection
        plan = scene["plans"][unit]
        base = polygon(plan["points"], plan.get("holes", []))
        summary[unit] = {
            "objetosMalla": len(meshes),
            "triangulos": sum(len(m["faces"]) for m in meshes),
            "areaProyeccionM2": area(projection),
            "areaFueraINEGIM2": area(projection.Difference(lot)),
            "proyeccionIntegraEnINEGI": projection.Difference(lot).IsEmpty(),
            "minimoAlLimiteINEGIM": projection.Distance(lot.Boundary()),
            "minimoPlantaABanquetaM": base.Distance(walk),
            "minimoMallaABanquetaM": projection.Distance(walk),
            "mallaMasCercanaABanqueta": min(mesh_projections[unit], key=lambda pair: pair[1].Distance(walk))[0],
            "areaMallaSobreBanquetaM2": area(projection.Intersection(walk)),
            "minimoMallaABanquetaFuenteM": projection.Distance(sidewalk_reference)
        }
    closest = min(IDS, key=lambda unit: summary[unit]["minimoMallaABanquetaM"])
    index = min(range(len(mesh_projections[closest])), key=lambda i: mesh_projections[closest][i][1].Distance(walk))
    closest_mesh = units[closest][index]
    min_distance = summary[closest]["minimoMallaABanquetaM"]
    # Evidencia puntual sólo si el mínimo continuo cae en un vértice.
    vertices = dict.fromkeys(tuple(v) for v in closest_mesh["vertices"])
    witnesses = [v for v in vertices if abs(point_xz(v).Distance(walk)-min_distance) <= 1e-9]
    pairs = []
    for a, b in itertools.combinations(IDS, 2):
        left, right = footprints[a], footprints[b]
        common = left.Intersection(right)
        pairs.append({
            "a": a, "b": b, "distanciaProyectadaM": left.Distance(right),
            "areaComunProyectadaM2": area(common),
            # Un sólido con volumen positivo proyecta a una región de área
            # positiva. Si hay área común, la proyección por sí sola no decide.
            "volumenComunM3": 0 if area(common) == 0 else None
        })

    # La fábrica agrupa el piso al exportar; el nombre genérico no identifica el agua.
    # El material, la unidad exacta y la coincidencia en planta sí la individualizan.
    module_path = ROOT / "c09-95-data.js"
    water_spec = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "const {C09_95}=await import(process.argv[1]);"
        "console.log(JSON.stringify(C09_95.buildings[0].yardSurface));", module_path.as_uri()
    ]))
    expected_water = polygon(water_spec["points"])
    water_faces = []
    water_meshes = []
    for mesh in units["D2-03"]:
        for color, face in zip(mesh["colors"], faces(mesh), strict=True):
            if (color.lower().lstrip("#") == water_spec["color"].lower().lstrip("#")
                    and flat_face(face).Distance(expected_water) < 0.001):
                water_faces.append(face)
                if mesh["name"] not in water_meshes:
                    water_meshes.append(mesh["name"])
    if not water_faces:
        raise ValueError("La malla de 95 no contiene la superficie de agua declarada")
    water_surface = union(flat_face(f) for f in water_faces)
    water_top = max(v[1] for f in water_faces for v in f)
    pool_holes = scene["plans"]["D2-03"].get("holes", [])
    if len(pool_holes) != 1:
        raise ValueError("Se esperaba un patio de D2-03")
    court = polygon(pool_holes[0])
    # Incluye el contexto visible que la exportación conserva alrededor de C09.
    # Una cara cuyo rectángulo no toca el patio no puede cubrir el agua.
    xmin, xmax, zmin, zmax = court.GetEnvelope()
    over = {"building": [], "context": []}
    for mesh in scene["meshes"]:
        group = "building" if mesh.get("owner") in units else "context"
        for face in faces(mesh):
            if (max(v[0] for v in face) < xmin or min(v[0] for v in face) > xmax
                    or max(v[2] for v in face) < zmin or min(v[2] for v in face) > zmax):
                continue
            segment = clip_above(face, water_top + 0.001)
            if len(segment) >= 3:
                over[group].append(flat_face(segment))
    overhead = union(over["building"])
    context_overhead = union(over["context"])
    covered = water_surface.Intersection(overhead)
    return {
        "metodo": "Proyección X/Z de cada triángulo mundial, incluidas líneas verticales, unión vectorial GEOS sin raster ni cajas. Área horizontal común cero implica volumen común cero. Una proyección coincidente de área positiva se marca indeterminada hasta una prueba 3D.",
        "limites": "Metros del modelo. El perímetro INEGI es el límite de inventario. Las distancias a banqueta son horizontales a su superficie modelada de C09 y no su ancho libre ni una medición de campo.",
        "INEGI": block["cvegeo"],
        "versionGEOS": ".".join(str(f()) for f in (ogr.GetGEOSVersionMajor, ogr.GetGEOSVersionMinor, ogr.GetGEOSVersionMicro)),
        "fuentesSHA256": {"exportacionMundo": checksum(scene_path),
                           "cuadras.json": checksum(blocks_path),
                           "ajuste-visual/cuadras.json": checksum(sidewalk_path)},
        "banqueta": {"mallas": [m["name"] for m in sidewalks], "areaActivaM2": area(walk),
                     "areaReferenciaM2": area(sidewalk_reference),
                     "diferenciaSimetricaM2": area(walk.SymmetricDifference(sidewalk_reference))},
        "edificios": summary, "pares": pairs,
        "triangulosOchoEdificios": sum(v["triangulos"] for v in summary.values()),
        "minimoGlobalABanqueta": {"id": closest, "distanciaM": min_distance,
                                  "malla": closest_mesh["name"], "colores": sorted(set(closest_mesh["colors"])),
                                  "verticesTestigoXYZ": witnesses[:8]},

        "paresConVolumenCeroDemostrado": sum(p["volumenComunM3"] == 0 for p in pairs),
        "alberca": {"mallas": water_meshes, "material": water_spec["color"],
                    "triangulos": len(water_faces), "areaDiscrepanciaConYardSurfaceM2": area(water_surface.SymmetricDifference(expected_water)),
                    "areaAguaM2": area(water_surface), "cotaSuperiorM": water_top,
                    "areaPatioDeclaradoM2": area(court), "distanciaAguaAlLimitePatioM": water_surface.Distance(court.Boundary()),
                    "aguaIntegraEnPatio": water_surface.Difference(court).IsEmpty(),
                    "areaSuperpuestaPorEdificiosSobreAguaM2": area(covered),
                    "areaSuperpuestaPorContextoSobreAguaM2": area(water_surface.Intersection(context_overhead)),
                    "centroAguaLibreArriba": not union([overhead, context_overhead]).Intersects(water_surface.Centroid()),
                    "areaPatioSuperpuestaSobreCotaAguaM2": area(court.Intersection(overhead)),
                    "umbralVerticalSobreAguaM": .001}
    }


def checks(result):
    # Las áreas emparejadas del mundo comparten precisión: todo cruce cuenta.
    # Al comparar Float32 de Three con el trazo decimal fuente, permitimos sólo
    # la banda de cuantización: 0.001 m² para el patio/agua y 0.005 m² para la
    # banqueta completa de ~300 m² (mayor perímetro). No es tolerancia de campo.
    units, pool = result["edificios"], result["alberca"]
    return {
        "solapesPositivosDescartadosEn28Pares": len(result["pares"]) == 28 and result["paresConVolumenCeroDemostrado"] == 28,
        "ochoProyeccionesIntegramenteEnINEGI": set(units) == set(IDS) and all(m["proyeccionIntegraEnINEGI"] for m in units.values()),
        "sinAreaConstruidaSobreBanqueta": all(m["areaMallaSobreBanquetaM2"] == 0 for m in units.values()),
        "banquetaActivaConcuerdaConTrazoFuente": result["banqueta"]["diferenciaSimetricaM2"] <= .005,
        "aguaActivaConcuerdaConYardSurface": pool["aguaIntegraEnPatio"] and pool["areaAguaM2"] > 0 and pool["areaDiscrepanciaConYardSurfaceM2"] <= .001,
        "aguaDescubiertaEnMundoExportado": pool["centroAguaLibreArriba"] and pool["areaSuperpuestaPorEdificiosSobreAguaM2"] == 0 and pool["areaSuperpuestaPorContextoSobreAguaM2"] == 0,
        "patioAbiertoPorEncimaDeLaCotaDelAgua": pool["areaPatioSuperpuestaSobreCotaAguaM2"] <= .001
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("escena", type=Path)
    parser.add_argument("salida", type=Path)
    args = parser.parse_args()
    ogr.UseExceptions()
    result = measure(args.escena)
    result["controles"] = checks(result)
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    args.salida.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False)+"\n")
    failed = [label for label, passed in result["controles"].items() if not passed]
    if failed:
        sys.exit("Controles incumplidos: " + ", ".join(failed))
