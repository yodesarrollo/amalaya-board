"""Reconstruye y audita C15 con Blender 4.3.2.

Desde la raíz del repositorio:
  blender -b -t 3 --python-exit-code 1 -P scripts/blender-c15.py -- --salida /tmp/c15

El exportador interroga al constructor del mundo y verifica las caras con sus
materiales después de la fusión territorial. No se aproxima la fábrica en Python.
"""
import argparse
import json
import math
import os
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
IDS = {"D2-21": 112, "D2-22": 113, "D2-23": 114, "D2-24": 115}
# Cámara, ojo, objetivo en coordenadas Three (E, altura, S) y campo horizontal.
VIEWS = [
    ("01-frente-112-juan-alvarez", (-9, 1.68, 184.5), (7, 2.15, 183.5), 63),
    ("02-frente-113-felipe-salido", (30, 1.68, 163), (30, 2.12, 177.1), 60),
    ("03-frente-114-garmendia", (57, 1.68, 189.1), (44.9, 2.05, 187.1), 57),
    ("04-frente-115-juan-alvarez", (-1.8, 1.68, 196.1), (10, 2.1, 196.1), 55),
    ("05-esquina-112-noroeste", (-6, 5.8, 165), (14, 2, 183.7), 57),
    ("06-esquina-114-noreste", (53.5, 8, 169.5), (37, 1.7, 185.5), 64),
]


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--salida", type=Path, required=True)
    parser.add_argument("--mallas", type=Path,
                        help="Usar una exportación previa de exportar-mallas-c15.mjs")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:])


def xyz(v):
    return (v[0], -v[2], v[1])


def collection(title):
    group = bpy.data.collections.new(title)
    bpy.context.scene.collection.children.link(group)
    return group


def linear(component):
    s = component / 255
    return s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4


def material(hex_color):
    name = "#" + hex_color
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        color = tuple(linear(int(hex_color[i:i + 2], 16)) for i in (0, 2, 4)) + (1.0,)
        mat.diffuse_color = color
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = color
        shader.inputs["Roughness"].default_value = 0.86
    return mat


def mesh(name, rows, group):
    # Las caras fuente pueden compartir aristas o estar duplicadas dentro de un
    # dueño. Mantener cada triángulo, su orden y su color hace auditable el conteo.
    data = bpy.data.meshes.new(name)
    colors = list(dict.fromkeys(row[9] for row in rows))
    palette = {color: i for i, color in enumerate(colors)}
    for color in colors:
        data.materials.append(material(color))
    verts = [xyz(t[i:i + 3]) for t in rows for i in (0, 3, 6)]
    faces = [(i, i + 1, i + 2) for i in range(0, len(verts), 3)]
    data.from_pydata(verts, [], faces)
    data.polygons.foreach_set("material_index", [palette[t[9]] for t in rows])
    data.update()
    data.calc_loop_triangles()
    assert len(data.loop_triangles) == len(rows), name
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    return obj


def camera(group, name, eye, target, fov=None):
    data = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    obj.location = xyz(eye)
    if fov is None:
        # Nadir exacto, +Y de la imagen = norte y +X = este; ancho de 48 m.
        data.type = "ORTHO"
        data.ortho_scale = 48
        obj.rotation_euler = (0, 0, 0)
    else:
        data.sensor_fit = "HORIZONTAL"
        data.angle = math.radians(fov)
        obj.rotation_euler = (Vector(xyz(target)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return obj


def light_and_ground(scene, group):
    # Plano neutro de presentación, ajeno al inventario y al cómputo de edificios.
    mat = "c3bcad"
    plane = [[-160, -.06, 20, 160, -.06, 380, 160, -.06, 20, mat],
             [-160, -.06, 20, -160, -.06, 380, 160, -.06, 380, mat]]
    mesh("Plano neutro para sombras", plane, group)
    world = bpy.data.worlds.new("Luz de revisión")
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.77, 0.83, 0.90, 1)
    background.inputs["Strength"].default_value = 0.60
    scene.world = world
    sun = bpy.data.lights.new("Sol de revisión", "SUN")
    sun.energy = 2.6
    sun.angle = math.radians(4)
    obj = bpy.data.objects.new(sun.name, sun)
    group.objects.link(obj)
    obj.rotation_euler = Vector((-.55, .85, 1.5)).to_track_quat("Z", "Y").to_euler()


def main():
    args = parse_args()
    assert bpy.app.version[:3] == (4, 3, 2), bpy.app.version_string
    out = args.salida.resolve()
    renders = out / "renders"
    renders.mkdir(parents=True, exist_ok=True)
    path = args.mallas.resolve() if args.mallas else out / "mallas.json"
    if args.mallas is None:
        cmd = ["node", "scripts/exportar-mallas-c15.mjs", path]
        subprocess.run(cmd, cwd=ROOT, check=True)
        subprocess.run([*cmd, "--verificar-recorrido"], cwd=ROOT, check=True)
    geom = json.loads(path.read_text(encoding="utf8"))
    assert geom["verifiedAgainstWalk"] is True
    geometry_check = ROOT / "scripts/auditar-geometria-c15.py"
    subprocess.run([os.environ.get("C15_PYTHON_GDAL", "/usr/bin/python3"), geometry_check,
                    "--escena", path, "--salida", out / "geometria.json"], cwd=ROOT, check=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    bpy.context.preferences.filepaths.save_version = 0
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    units = collection("C15 · cuatro edificios")
    context = collection("Vialidad del mundo")
    setup = collection("Presentación")
    cameras = collection("Cámaras")
    counts = {}
    assert set(geom["units"]) == set(IDS)
    for key, num in IDS.items():
        obj = mesh(f"{num} · {key}", geom["units"][key]["triangles"], units)
        obj["id inventario"] = key
        counts[key] = len(obj.data.loop_triangles)
    mesh("Calles y banquetas · entorno", geom["context"], context)
    light_and_ground(scene, setup)
    views = [("00-aerea", (25, 72, 189), (25, 0, 189), None), *VIEWS]
    sc_cameras = [camera(cameras, *v) for v in views]
    for i, cam in enumerate(sc_cameras, start=1):
        marker = scene.timeline_markers.new(cam.name, frame=i)
        marker.camera = cam
    scene.frame_end = len(sc_cameras)
    scene.camera = sc_cameras[0]
    scene["triángulos de edificios"] = sum(counts.values())
    scene["referencia"] = "X este, Y norte, Z arriba. Origen igual al del tablero. Fachadas tipológicas."
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "C15.blend"), compress=True)
    for i, cam in enumerate(sc_cameras, start=1):
        scene.frame_set(i)
        scene.camera = cam
        scene.render.filepath = str(renders / (cam.name + ".png"))
        bpy.ops.render.render(write_still=True)
    report = {
        "blender": bpy.app.version_string, "triangulos_edificios": counts,
        "total_edificios": sum(counts.values()), "contexto_vial": len(geom["context"]),
        "plano_de_presentacion": 2, "total_mallas_escena": sum(counts.values()) + len(geom["context"]) + 2,
        "comprobacion": "Caras por dueño en mundo detallado, posición Float32, orden y color confrontados con fusión territorial; Blender conserva cada cara.",
        "camaras": [{"nombre": n, "ojo_Three": e, "objetivo_Three": t, "campo_horizontal_grados": f,
                     **({"ancho_ortografico_m": 48, "alto_ortografico_m": 32, "arriba": "norte"} if f is None else {})}
                    for n, e, t, f in views],
        "resolucion_px": [1200, 800],
        "nota": "Cámaras de revisión. Los frentes tipológicos y la iluminación son estimados."
    }
    (out / "escena.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
