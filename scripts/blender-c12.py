"""Reconstruir el expediente desde las mallas dibujadas por el visor.

blender -b -t 3 --python-exit-code 1 -P scripts/blender-c12.py -- /tmp/C12
Requiere Blender 4.3.2, osgeo.ogr (GEOS), Node y dependencias del repo.
"""
import argparse
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from osgeo import ogr

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public/levantamiento"
UNITS = ["D1-03", "D1-04"]


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def polygon(points, holes=()):
    poly = ogr.Geometry(ogr.wkbPolygon)
    for coords in (points, *holes):
        ring = ogr.Geometry(ogr.wkbLinearRing)
        for x, y in coords:
            ring.AddPoint_2D(x, y)
        ring.CloseRings()
        poly.AddGeometry(ring)
    return poly


def union(shapes):
    collection = ogr.Geometry(ogr.wkbGeometryCollection)
    for shape in shapes:
        collection.AddGeometry(shape)
    return collection.UnaryUnion()


def project_triangle(row):
    # Also retains a segment or a point when the triangle is exactly vertical.
    multi = ogr.Geometry(ogr.wkbMultiPoint)
    for i in (0, 3, 6):
        point = ogr.Geometry(ogr.wkbPoint)
        point.AddPoint_2D(row[i], row[i+2])
        multi.AddGeometry(point)
    return multi.ConvexHull()


def measure(data):
    terrain = read(DATA / "ajuste-visual/cuadras.json")
    surfaces = {entry["id"]: entry["polygons"] for entry in terrain["surfaces"]}
    def region(parts):
        return union(polygon(p["points"], p["holes"]) for p in parts)
    lot = region(terrain["independentBlockBoundaries"]["C12"])
    sidewalk, road = region(surfaces["C12"]), region(surfaces["vial"])

    def clearance(g):
        return {"area_m2": g.Area(), "outsideBlock_m2": g.Difference(lot).Area(),
                "sidewalk_m": g.Distance(sidewalk), "road_m": g.Distance(road),
                "sidewalkIntersection_m2": g.Intersection(sidewalk).Area(),
                "roadIntersection_m2": g.Intersection(road).Area()}

    projections, results = {}, {}
    for unit, owner in data["owners"].items():
        rows = [r for m in data["meshes"] if m["owner"] == unit for r in m["triangles"]]
        projections[unit] = union(project_triangle(r) for r in rows)
        plan = owner["plan"]
        results[unit] = {"plan": clearance(polygon(plan["points"], plan["holes"])),
                         "allMesh": clearance(projections[unit]), "triangles": len(rows)}
    gap = projections[UNITS[0]].Distance(projections[UNITS[1]])
    if gap <= 0:
        raise ValueError("Projections intersect; the separation proof is inconclusive.")
    for r in results.values():
        for key in ("plan", "allMesh"):
            if max(r[key][s] for s in ("outsideBlock_m2", "sidewalkIntersection_m2", "roadIntersection_m2")) > 1e-7:
                raise ValueError("C12 invades a ground control region: " + str(r[key]))
    return {"units": results, "meshSeparation_m": gap, "unitPairsChecked": 1,
            "interBuildingVolumetricOverlaps": 0,
            "method": "Unión GEOS de proyecciones XZ de todos los triángulos visibles por propietario. La separación horizontal positiva excluye solape volumétrico entre 79 y 80. No clasifica encuentros constructivos internos.",
            "terrain": "ajuste-visual/cuadras.json: independentBlockBoundaries.C12, surfaces.C12 y surfaces.vial; suelo del modelo, no deslinde ni distancia medida en campo."}


def color(hexcode):
    def linear(i):
        c = int(hexcode[i:i+2], 16)/255
        return c/12.92 if c < .04045 else ((c+.055)/1.055)**2.4
    return tuple(linear(i) for i in (0, 2, 4)) + (1,)


def material(name, hexcode):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.diffuse_color = color(hexcode)
    return mat


def collection(name):
    layer = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(layer)
    return layer


def create_geometry(data):
    layers = {key: collection(key) for key in [*UNITS, "Suelo"]}
    for m in data["meshes"]:
        tris, verts, lookup, palette, material_ids = [], [], {}, {}, []
        for row in m["triangles"]:
            tri = []
            for i in (0, 3, 6):
                xyz = (row[i], -row[i+2], row[i+1])
                if xyz not in lookup:
                    lookup[xyz] = len(verts)
                    verts.append(xyz)
                tri.append(lookup[xyz])
            tris.append(tri)
            hexcode = row[-1]
            palette.setdefault(hexcode, len(palette))
            material_ids.append(palette[hexcode])
        name = m["owner"] + " · " + m["name"]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], tris)
        mesh.update()
        for code in palette:
            mesh.materials.append(material("#" + code, code))
        mesh.polygons.foreach_set("material_index", material_ids)
        obj = bpy.data.objects.new(name, mesh)
        layers[m["owner"]].objects.link(obj)
        obj["propietario"] = m["owner"]

    # Neutral backdrop distinguishes the extracted C12 context from unsampled surroundings.
    bpy.ops.mesh.primitive_plane_add(size=4000, location=(-160, -165, -.20))
    ground = bpy.context.object
    ground.name = "Fondo neutro de presentación"
    ground.data.materials.append(material("Fondo", "d7d1c5"))


def cameras(data):
    layer = collection("Cámaras de revisión")
    records = []
    def make(name, position, direction, **settings):
        spec = bpy.data.cameras.new(name)
        obj = bpy.data.objects.new(name, spec)
        layer.objects.link(obj)
        obj.location = position
        obj.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()
        spec.clip_end = 600
        if "ortho_m" in settings:
            spec.type = "ORTHO"
            spec.ortho_scale = settings["ortho_m"]
        else:
            spec.sensor_fit = "HORIZONTAL"
            spec.angle = math.radians(settings["fov_deg"])
        records.append({"name": name, "positionBlender_m": list(position),
                        "directionBlender": list(direction), **settings})
        return obj

    for unit in UNITS:
        ref = read(DATA / "evidence" / unit / "20261028-calidad-r2.json")
        number = ref["visibleNumber"]
        for source in ref["sources"]:
            lat, lon = source["camera"]
            az = math.radians(source["heading"])
            # Same approximate local projection as renderizar-evidencia-paramento.py.
            origin = ((lon + 110.9547151)*97200, (lat - 29.076115)*110950, 2.5)
            near_front = next(c for c in ref["cameras"] if c[0].endswith("-calle"))
            fov = near_front[4] if source["camera"] == near_front[1:3] else 85
            make(f"CAM-{number}-{source['side']}", origin, (math.sin(az), math.cos(az), 0),
                 fov_deg=fov, source=source, pitch_deg=0, eyeEstimate_m=2.5,
                 limits="GPS y rumbo documentados; FOV y ojo aproximados. Sin registro óptico.")
            if unit == "D1-03" and source["side"] == "este":
                # The catalogued GPS lies just outside the facade. Retain that
                # close view and add a separate setback to inspect the full grille.
                direction = (math.sin(az), math.cos(az), 0)
                pos = tuple(origin[i]-9*direction[i] for i in range(3))
                make("CAM-79-este-reja", pos, direction, fov_deg=85, source=source,
                     pitch_deg=0, eyeEstimate_m=2.5, setback_m=9,
                     limits="Vista de control a 9 m detrás del GPS original, mismo rumbo.")
        points = data["owners"][unit]["plan"]["points"]
        xs = [p[0] for p in points]
        ys = [-p[1] for p in points]
        center = ((min(xs)+max(xs))/2, (min(ys)+max(ys))/2, 75)
        span = max(max(xs)-min(xs), (max(ys)-min(ys))*1.46)*1.25
        cam = make(f"CAM-{number}-cenital", center, (0, 0, -1), ortho_m=span)
        cam.rotation_euler = (0, 0, 0)  # +Y (north) up in image.
    position = (-235, -90, 72)
    target = Vector((-159, -172, 2))
    make("CAM-C12-isometrica", position, tuple(target-Vector(position)), ortho_m=106)
    return records


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--measure-only", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if bpy.app.version != (4, 3, 2):
        raise RuntimeError("Esta revisión requiere Blender 4.3.2")
    with tempfile.TemporaryDirectory() as tmp:
        extract = Path(tmp) / "mallas.json"
        subprocess.run(["node", "scripts/exportar-c12.mjs", str(extract)], cwd=ROOT, check=True)
        data = read(extract)
    report = measure(data)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 10
    scene.cycles.use_denoising = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 3
    scene.world = bpy.data.worlds.new("Cielo difuso")
    scene.world.color = (.68, .70, .72)
    scene.view_settings.view_transform = "Standard"
    sun = bpy.data.lights.new("Sol", "SUN")
    sun.energy = 2.0
    sun.angle = math.radians(15)
    obj = bpy.data.objects.new("Luz de revisión", sun)
    scene.collection.objects.link(obj)
    obj.rotation_euler = (math.radians(28), math.radians(-30), math.radians(-15))
    create_geometry(data)
    report["cameras"] = cameras(data)
    for unit in UNITS:
        evaluated = 0
        for obj in bpy.data.collections[unit].objects:
            obj.data.calc_loop_triangles()
            evaluated += len(obj.data.loop_triangles)
        if evaluated != report["units"][unit]["triangles"]:
            raise ValueError("Diferencia de teselación exportador/Blender: "+unit)
        report["units"][unit]["blenderTriangles"] = evaluated
    report["blender"] = bpy.app.version_string
    report["coordinates"] = "Three (este,altura,sur) a Blender (este,norte,altura), metros"
    (out / "mediciones-c12.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
    if args.measure_only:
        return
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 704
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 94
    scene.camera = bpy.data.objects["CAM-C12-isometrica"]
    scene.render.filepath = "//CAM-C12-isometrica.jpg"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "C12.blend"), compress=True)
    for cam in report["cameras"]:
        name = cam["name"]
        scene.camera = bpy.data.objects[name]
        scene.render.filepath = str(out / (name+".jpg"))
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    run()
