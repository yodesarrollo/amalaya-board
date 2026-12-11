"""Auditoría métrica del modelo de recorrido. Requiere Python 3 y osgeo.ogr con GEOS."""
import argparse
from collections import defaultdict
from itertools import combinations
from hashlib import sha256
import json
import struct
from pathlib import Path

from osgeo import gdal, ogr

ROOT = Path(__file__).resolve().parents[1] / "public" / "levantamiento"
ogr.UseExceptions()


def read_json(path):
    return json.loads(path.read_bytes())


def polygon(outer, holes=()):
    rings = [points if points[0] == points[-1] else [*points, points[0]]
             for points in (outer, *holes)]
    return ogr.CreateGeometryFromJson(json.dumps({"type": "Polygon", "coordinates": rings}))


def union(geometries):
    group = ogr.Geometry(ogr.wkbGeometryCollection)
    for geometry in geometries:
        group.AddGeometry(geometry)
    return group.UnaryUnion()


def area(geometry):
    if geometry.IsEmpty() or geometry.GetDimension() < 2:
        return 0.0
    if geometry.GetGeometryName() == "GEOMETRYCOLLECTION":
        return sum(area(part) for part in geometry)
    return geometry.GetArea()


def project(triangles):
    # No se descartan caras verticales ni puntas. Su proyección es un segmento o un punto.
    pieces = []
    unique = set()
    for triangle in triangles:
        points = tuple(sorted(set((triangle[i], triangle[i+2]) for i in (0, 3, 6))))
        if points in unique:
            continue
        unique.add(points)
        cloud = ogr.Geometry(ogr.wkbMultiPoint)
        for x, z in points:
            p = ogr.Geometry(ogr.wkbPoint)
            p.AddPoint_2D(x, z)
            cloud.AddGeometry(p)
        pieces.append(cloud.ConvexHull())
    return union(pieces)


def mesh_projections(building):
    grouped = defaultdict(list)
    for triangle in building["triangles"]:
        grouped[triangle[10]].append(triangle)
    assert len(grouped) == len(building["meshes"]), building["id"]
    results = []
    for index, triangles in sorted(grouped.items()):
        heights = [t[i] for t in triangles for i in (1, 4, 7)]
        results.append((project(triangles), min(heights), max(heights), index))
    return results


def compare_pair(a, b, shapes, mesh_shapes):
    ua, ub = shapes[a], shapes[b]
    overlap = area(ua.Intersection(ub))
    record = {"ids": [a, b], "separacionXZ_m": ua.Distance(ub), "interseccionXZ_m2": overlap,
              "paresMallaConCandidatura3D": []}
    if overlap:
        # Las proyecciones distintas o un intervalo vertical de ancho cero prueban
        # que no puede existir volumen común. Un candidato exige análisis adicional.
        for ga, amin, amax, ai in mesh_shapes[a]:
            for gb, bmin, bmax, bi in mesh_shapes[b]:
                depth = min(amax, bmax) - max(amin, bmin)
                if depth <= 0 or not ga.Intersects(gb):
                    continue
                projected = area(ga.Intersection(gb))
                if projected > 0:
                    record["paresMallaConCandidatura3D"].append(
                        {"indicesMalla": [ai, bi], "interseccionXZ_m2": projected, "intervaloY_m": depth})
    record["volumenComun_m3"] = None if record["paresMallaConCandidatura3D"] else 0
    return record


def fit(shape, inegi, sidewalk):
    outside = shape.Difference(inegi)
    return {"superficieXZ_m2": area(shape), "fueraINEGI_m2": area(outside),
            "cualquierParteFueraINEGI": not (shape.Within(inegi) or outside.IsEmpty()),
            "distanciaLimiteINEGI_m": shape.Distance(inegi.Boundary()),
            "interseccionBanqueta_m2": area(shape.Intersection(sidewalk)),
            "distanciaBanqueta_m": shape.Distance(sidewalk)}


def check_vertices(triangles, inegi):
    boundary = inegi.Boundary()
    points = {(t[i], t[i+2]) for t in triangles for i in (0, 3, 6)}
    minimum = float("inf")
    outside = 0
    nearest = None
    for x, z in sorted(points):
        vertex = ogr.Geometry(ogr.wkbPoint)
        vertex.AddPoint_2D(x, z)
        if not vertex.Intersects(inegi):
            outside += 1
        distance = vertex.Distance(boundary)
        if distance < minimum:
            minimum, nearest = distance, [x, z]
    return {"verticesDistintosXZ": len(points), "verticesFueraINEGI": outside,
            "verticeMasCercanoINEGI_XZ": nearest, "minimaVerticeLimiteINEGI_m": minimum}


def limits():
    blocks = read_json(ROOT / "cuadras.json")["blocks"]
    block = next(b for b in blocks if b["id"] == "C19")
    inegi = ogr.CreateGeometryFromJson(json.dumps(block["boundaryLocal"]))
    surfaces = read_json(ROOT / "ajuste-visual" / "cuadras.json")["surfaces"]
    sidewalks = [p for s in surfaces if s["id"] == "C19" and s["kind"] == "sidewalk"
                 for p in s["polygons"]]
    assert sidewalks
    sidewalk = union(polygon(p["points"], p.get("holes", [])) for p in sidewalks)
    return block, inegi, sidewalk


def mobile_audit(binary, spans):
    block, inegi, sidewalk = limits()
    assert sorted(spans["buildings"]) == sorted(set(block["buildingIds"]))
    assert sha256(binary).hexdigest() == spans["sha256"], "Rangos de otra versión del binario"
    assert spans["bytes"] == len(binary) == 20 * spans["totalTriangles"]
    meta = read_json(ROOT / "modelo-ligero.json")
    assert meta["scale"] == .05, "Revisar escala del formato ligero"
    shapes = {}
    rows = []
    face = struct.Struct("<9hH")
    claimed = set()
    for key in block["buildingIds"]:
        unit = spans["buildings"][key]
        triangles = []
        for start, count in unit["spans"]:
            assert start >= 0 and count > 0 and start+count <= spans["presentDayTriangles"]
            for i in range(start, start+count):
                assert i not in claimed, "Dos rangos de dueño contienen la misma cara"
                claimed.add(i)
                coords = face.unpack_from(binary, i*face.size)[:9]
                triangles.append([x * meta["scale"] for x in coords])
        assert len(triangles) == unit["triangles"] > 0
        shape = shapes[key] = project(triangles)
        rows.append({"id": key, "triangulos": len(triangles), **fit(shape, inegi, sidewalk),
                     **check_vertices(triangles, inegi)})
    assert len(claimed) == spans["c19Triangles"]
    pairs = [{"ids": [a,b], "separacionXZ_m": shapes[a].Distance(shapes[b]),
              "interseccionXZ_m2": area(shapes[a].Intersection(shapes[b]))}
             for a,b in combinations(shapes, 2)]
    return {"binarioSha256": spans["sha256"], "cvegeo": block["cvegeo"], "escala_m": meta["scale"],
            "metodo": "Decodificación <9hH de cada cara atribuida al ID. Uniones y distancias "
                      "de proyecciones XZ sobre INEGI y superficie modelada de banqueta. "
                      "La malla LOD abierta permite medir solapes de proyección, no su volumen.",
            "edificios": rows, "pares": pairs, "triangulosC19": len(claimed),
            "paresConSolapeXZ": sum(r["interseccionXZ_m2"] > 0 for r in pairs),
            "mallasConDesbordeINEGI": [r["id"] for r in rows if r["cualquierParteFueraINEGI"] or r["verticesFueraINEGI"]],
            "mallasConSuperficieSobreBanqueta": [r["id"] for r in rows if r["interseccionBanqueta_m2"] > 0]}


def audit(scene):
    block, inegi, sidewalk = limits()
    assert scene["block"] == block["id"]
    buildings = scene["buildings"]
    assert sorted(b["id"] for b in buildings) == sorted(set(block["buildingIds"]))
    mesh_shapes = {b["id"]: mesh_projections(b) for b in buildings}
    shapes = {key: union(g for g, *_ in meshes) for key, meshes in mesh_shapes.items()}
    rows = []
    for building in buildings:
        key = building["id"]
        bodies = union(polygon(s["points"], s.get("holes", [])) for s in building["sections"])
        rows.append({"numero": building["number"], "id": key, "nSecciones": len(building["sections"]),
                     "triangulos": len(building["triangles"]), "mallas": len(building["meshes"]),
                     "huellaCuerpos": fit(bodies, inegi, sidewalk),
                     "mallaCompleta": {**fit(shapes[key], inegi, sidewalk),
                                      **check_vertices(building["triangles"], inegi)}})
    pairs = [compare_pair(a, b, shapes, mesh_shapes) for a, b in combinations(shapes, 2)]
    old = read_json(ROOT / "evidence" / "C2-09" / "20261006-01-cierre.json")["source"]
    historic = polygon(old["points"], old.get("holes", []))
    assignment = next(b for b in read_json(ROOT / "cuadras" / "asignaciones.json")["assignments"]
                      if b["buildingId"] == "C2-09")
    return {"cvegeo": block["cvegeo"], "worldSha256": scene["worldSha256"],
            "motor": {"gdal": gdal.__version__, "geos": ".".join(str(f()) for f in
                      (ogr.GetGEOSVersionMajor, ogr.GetGEOSVersionMinor, ogr.GetGEOSVersionMicro))},
            "metodo": "Unión XZ de todos los triángulos de cada propietario, con transformación mundial. "
                      "Proyecciones sin área común implican volumen común cero. Si las proyecciones "
                      "se cruzan, se contrastan las cotas y la proyección de cada par de mallas. "
                      "Una candidatura residual se informa sin atribuirle volumen.",
            "alcance": "Metros del modelo. INEGI delimita la manzana de inventario; la banqueta "
                       "modelada es la superficie con sus huecos de ajuste-visual/cuadras.json.",
            "inventarioOctubre103": {"poligono": fit(historic, inegi, sidewalk), "asignacion": assignment},
            "edificios": rows, "pares": pairs,
            "paresConVolumenCeroVerificado": sum(r["volumenComun_m3"] == 0 for r in pairs),
            "mallasConDesbordeINEGI": [r["id"] for r in rows if (r["mallaCompleta"]["cualquierParteFueraINEGI"]
                                                or r["mallaCompleta"]["verticesFueraINEGI"])],
            "mallasConSuperficieSobreBanqueta": [r["id"] for r in rows if r["mallaCompleta"]["interseccionBanqueta_m2"] > 0]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("escena", type=Path, help="Escena JSON, o modelo-ligero.bin en modo --rangos-binario")
    parser.add_argument("resultado", type=Path)
    parser.add_argument("--rangos-binario", type=Path, help="Usa el JSON de rangos atribuidos al modelo-ligero.bin")
    args = parser.parse_args()
    if args.rangos_binario:
        report = mobile_audit(args.escena.read_bytes(), read_json(args.rangos_binario))
        args.resultado.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        print(f'{report["triangulosC19"]} caras ligeras, {report["paresConSolapeXZ"]} pares con cruce en XZ, '
              f'sobre banqueta: {report["mallasConSuperficieSobreBanqueta"]}.')
        raise SystemExit(bool(report["mallasConDesbordeINEGI"] or report["paresConSolapeXZ"]
                              or report["mallasConSuperficieSobreBanqueta"]))
    with args.escena.open("rb") as fp:
        scene_sha256 = sha256(fp.read()).hexdigest()
    report = audit(read_json(args.escena))
    report["escenaSha256"] = scene_sha256
    args.resultado.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    positions = [r["mallaCompleta"]["distanciaBanqueta_m"] for r in report["edificios"]]
    print(f'{report["paresConVolumenCeroVerificado"]}/36 pares sin volumen común, '
          f'{len(report["mallasConDesbordeINEGI"])} desbordes INEGI, '
          f'{len(report["mallasConSuperficieSobreBanqueta"])} sobre banqueta, mínimo {min(positions):.6f} m.')
    if (report["paresConVolumenCeroVerificado"] != 36 or report["mallasConDesbordeINEGI"]
            or report["mallasConSuperficieSobreBanqueta"]):
        raise SystemExit(1)
