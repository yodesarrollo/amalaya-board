"""Escena de auditoría de C19, Ola 5. Ejecutar desde la raíz del repositorio.

blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/blender-c19.py -- --salida /tmp/C19 --python /usr/bin/python3

La malla procede del mundo del recorrido antes de agruparlo por material.
Las fotografías de fachada y las mediciones de campo no intervienen en el render.
"""
import argparse
import gc
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import bpy

ROOT = Path(__file__).resolve().parents[1]
PUB = ROOT / 'public/levantamiento'
HISTORY = PUB / 'evidence/C19/20261110-modelado'


def write_json(path, data):
    pending = path.with_suffix(path.suffix+'.tmp')
    pending.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    pending.replace(path)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def linear(component):
    unit = component / 255
    return unit / 12.92 if unit <= 0.04045 else ((unit + .055) / 1.055) ** 2.4


def material(color):
    key = 'sRGB-' + color
    result = bpy.data.materials.get(key)
    if result is None:
        result = bpy.data.materials.new(key)
        result.diffuse_color = (*[linear(int(color[i:i+2], 16)) for i in (0, 2, 4)], 1)
    return result


def mesh(name, triangles, group):
    # Preserve every source face, its winding and material, even on shared walls.
    vertices, lookup, faces, colors, palette, indices = [], {}, [], {}, [], []
    for row in triangles:
        face = []
        for i in (0, 3, 6):
            point = (row[i], -row[i+2], row[i+1])
            if point not in lookup:
                lookup[point] = len(vertices)
                vertices.append(point)
            face.append(lookup[point])
        faces.append(face)
        color = row[9]
        if color not in colors:
            colors[color] = len(palette)
            palette.append(color)
        indices.append(colors[color])
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    for color in palette:
        data.materials.append(material(color))
    data.polygons.foreach_set('material_index', indices)
    data.update()
    data.calc_loop_triangles()
    if len(data.loop_triangles) != len(triangles):
        raise ValueError(f'{name}: Blender cambió el conteo de triángulos.')
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    return obj


def camera(name, group):
    lens = bpy.data.cameras.new(name)
    lens.clip_end = 2500
    obj = bpy.data.objects.new(name, lens)
    group.objects.link(obj)
    return obj


def build_cameras(units, group):
    rows = []
    historical = json.loads((HISTORY / 'camaras.json').read_text())
    previous = json.loads((HISTORY / 'camaras-blender.json').read_text())
    if not all(row in historical for row in previous):
        raise ValueError('Las cámaras históricas de Blender ya no coinciden con el manifiesto.')
    for name, lat, lon, heading, fov, pitch, eye in historical:
        cam = camera(name, group)
        cam.location = ((lon + 110.9547151) * 97200, (lat - 29.076115) * 110950, eye)
        cam.rotation_euler = (math.radians(90 + pitch), 0, -math.radians(heading))
        cam.data.sensor_fit = 'HORIZONTAL'
        cam.data.angle = math.radians(fov)
        rows.append(dict(name=name, file=name+'.png', type='perspectiva histórica',
                         lat=lat, lon=lon, heading=heading, fov=fov, pitch=pitch, eye=eye,
                         resolution=[900, 620]))
    for row in units:
        name = f"{row['number']}-{row['id']}"
        tris = row['triangles']
        xs = [t[i] for t in tris for i in (0, 3, 6)]
        zs = [t[i] for t in tris for i in (2, 5, 8)]
        cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
        span = max(max(xs)-min(xs), max(zs)-min(zs))*1.16 + 1.0
        cam = camera(name, group)
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = span
        cam.location = (cx, -cz, 120)
        cam.rotation_euler = (0, 0, 0)
        rows.append(dict(name=name, file=name+'.png', type='ortográfica a nadir', id=row['id'],
                         number=row['number'], north='arriba', resolution=[640, 640],
                         bounds=[cx-span/2, cz-span/2, cx+span/2, cz+span/2]))
    return rows


def setup(scene):
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.color_depth = '8'
    scene.view_settings.view_transform = 'Standard'
    scene.world = bpy.data.worlds.new('Cielo de revisión')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.72, .78, .88, 1)
    sky.inputs[1].default_value = .75
    light = bpy.data.lights.new('Luz de revisión', 'SUN')
    light.energy = 2.4
    light.angle = math.radians(7)
    sun = bpy.data.objects.new(light.name, light)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(34), math.radians(-28), math.radians(-15))
    scene.unit_settings.system = 'METRIC'
    bpy.context.preferences.filepaths.save_version = 0


def render_images(out, rows, report):
    sc = bpy.context.scene
    for row in sorted(rows, key=lambda row: 'id' not in row):
        path = out / row['file']
        expected = report['renders'].get(row['file'])
        if expected and path.exists() and digest(path) == expected:
            continue
        sc.camera = bpy.data.objects[row['name']]
        sc.render.resolution_x, sc.render.resolution_y = row['resolution']
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        report['renders'][row['file']] = digest(path)
        write_json(out/'conteo.json', report)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--salida', type=Path, required=True)
    args.add_argument('--python', default=shutil.which('python3'),
                      help='Intérprete para scripts/medir-c19.py (GEOS).')
    args.add_argument('--exportado', type=Path, help='JSON previo de scripts/exportar-c19.mjs para reutilizar exactamente sus triángulos.')
    args.add_argument('--solo-escena', action='store_true', help='Omitir los PNG.')
    args.add_argument('--reanudar-renders', action='store_true',
                      help='Reabrir C19.blend y producir los PNG pendientes de esta misma escena.')
    opt = args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if bpy.app.version != (4, 3, 2):
        raise RuntimeError(f'Se requiere Blender 4.3.2. Se encontró {bpy.app.version_string}.')
    out = opt.salida.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if opt.reanudar_renders:
        report = json.loads((out/'conteo.json').read_text())
        if digest(out/'C19.blend') != report['blendSha256']:
            raise ValueError('La escena guardada difiere de la registrada para estos renders.')
        bpy.ops.wm.open_mainfile(filepath=str(out/'C19.blend'))
        render_images(out, json.loads((out/'camaras.json').read_text()), report)
        return
    with tempfile.TemporaryDirectory() as temp:
        source = opt.exportado.resolve() if opt.exportado else Path(temp) / 'escena-c19.json'
        if not opt.exportado:
            subprocess.run(['node', '--max-old-space-size=320', 'scripts/exportar-c19.mjs', str(source)],
                           cwd=ROOT, check=True)
        data = json.loads(source.read_text())
        source_hash = digest(source)
        if data['block'] != 'C19' or data['worldSha256'] != digest(PUB/'world.js'):
            raise ValueError('La escena exportada no corresponde a la versión del mundo de C19.')
        subprocess.run([opt.python, 'scripts/medir-c19.py', str(source), str(out/'geometria.json')],
                       cwd=ROOT, check=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    setup(sc)
    units = collection('C19 | 103–111')
    background = collection('Contexto del visor | fuera del conteo de edificios')
    cameras = collection('Cámaras de revisión')
    counts = {}
    for unit in data['buildings']:
        name = f"{unit['number']}-{unit['id']}"
        obj = mesh('Edificio '+name, unit['triangles'], units)
        obj['id_inventario'] = unit['id']
        obj['propietario_visor'] = unit['owner']
        counts[unit['id']] = len(obj.data.loop_triangles)
    context = mesh('Entorno del recorrido', data['context']['triangles'], background)
    # Patrón del render-revision histórico: el mundo no modela la superficie
    # de todos los lotes. Un fondo neutro recibe sombra sin sumar un suelo medido.
    studio = collection('Presentación | fuera del conteo')
    surface = bpy.data.meshes.new('Fondo neutro')
    extent = 2500
    surface.from_pydata([(-extent,-extent,-.04), (extent,-extent,-.04),
                         (extent,extent,-.04), (-extent,extent,-.04)], [], [(0,1,2,3)])
    surface.materials.append(material('bcb6a9'))
    studio.objects.link(bpy.data.objects.new('Suelo de presentación (sin dato de material)', surface))
    camera_rows = build_cameras(data['buildings'], cameras)
    if len(bpy.data.cameras) != len(camera_rows) or len(counts) != 9:
        raise ValueError('La escena no contiene todos los edificios o cámaras.')
    write_json(out/'camaras.json', camera_rows)
    sc.camera = cameras.objects['aerea-suroeste']
    sc.render.resolution_x, sc.render.resolution_y = 900, 620
    sc.render.filepath = '//aerea-suroeste.png'
    sc['cuadra'] = '29/C19'
    sc['origen'] = 'Three (x este, y arriba, z sur) → Blender (x, -z, y)'
    sc['world_sha256'] = data['worldSha256']
    sc['malla_exportada_sha256'] = source_hash
    sc['triangulos_9_edificios'] = sum(counts.values())
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.region_3d.view_perspective = 'CAMERA'
                space.shading.color_type = 'MATERIAL'
                space.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'C19.blend'), compress=True)
    report = dict(blender=bpy.app.version_string, worldSha256=data['worldSha256'], exportedSceneSha256=source_hash,
                  triangles=counts, total=sum(counts.values()), contextTriangles=len(context.data.loop_triangles),
                  cameras=len(camera_rows), historicalCameras=9, individualOrthoCameras=9,
                  boundsContext=data['context']['bounds'], blendSha256=digest(out/'C19.blend'), renders={})
    write_json(out/'conteo.json', report)
    del data, unit
    gc.collect()
    if not opt.solo_escena:
        render_images(out, camera_rows, report)


if __name__ == '__main__':
    main()
