"""Escena de revisión de C16 con las mallas de los dos propietarios del recorrido.

Desde la raíz del repositorio, con Node y Shapely 2 en el Python externo:
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/blender-c16.py -- --salida /tmp/c16

La escena y las mediciones geométricas usan la misma exportación. Los renders
representan los materiales de la malla con iluminación de lectura, sin texturas de campo.
"""
import argparse
from collections import Counter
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
CAMERAS = ROOT / 'public/levantamiento/evidence/C16/20261110-modelado/camaras.json'
UNITS = {'D3-16': 116, 'D3-17': 117}


def write_json(path, item):
    path.write_text(json.dumps(item, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collection(name):
    obj = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(obj)
    return obj


def material(rgb):
    name = 'sRGB-' + rgb
    item = bpy.data.materials.get(name)
    if item is None:
        item = bpy.data.materials.new(name)
        srgb = [int(rgb[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
        linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in srgb]
        item.diffuse_color = (*linear, 1)
        item.use_nodes = True
        node = item.node_tree.nodes['Principled BSDF']
        node.inputs['Base Color'].default_value = item.diffuse_color
        node.inputs['Roughness'].default_value = .85
    return item


def mesh(name, triangles, group, unit=None):
    verts, faces, palette, colors = [], [], {}, []
    # Retain the export's indexed-triangle count, including any coincident vertices.
    for row in triangles:
        start = len(verts)
        verts.extend((row[i], -row[i+2], row[i+1]) for i in (0, 3, 6))
        faces.append((start, start + 1, start + 2))
        color = row[9]
        colors.append(palette.setdefault(color, len(palette)))
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    for rgb in palette:
        data.materials.append(material(rgb))
    data.polygons.foreach_set('material_index', colors)
    data.update()
    data.calc_loop_triangles()
    if len(data.loop_triangles) != len(triangles):
        raise ValueError(f'Cambió la triangulación en {name}')
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    obj['nombre_fuente'] = name
    if unit:
        obj['edificio'] = unit
    return obj


def camera(name, group):
    lens = bpy.data.cameras.new(name)
    lens.clip_end = 2500
    lens.sensor_fit = 'HORIZONTAL'
    obj = bpy.data.objects.new(name, lens)
    group.objects.link(obj)
    return obj


def cameras(buildings):
    group = collection('Cámaras de revisión')
    rows = []
    for name, lat, lon, heading, fov, pitch, eye in json.loads(CAMERAS.read_text()):
        cam = camera(name, group)
        cam.location = ((lon+110.9547151)*97200, (lat-29.076115)*110950, eye)
        cam.rotation_euler = (math.radians(90+pitch), 0, -math.radians(heading))
        cam.data.angle = math.radians(fov)
        rows.append(dict(name=name, file=name+'.png', tipo='perspectiva de noviembre',
                         lat=lat, lon=lon, heading=heading, fov=fov, pitch=pitch,
                         eye_m=eye, resolution=[896, 616]))

    groups = [('planta', buildings)] + [(str(UNITS[b['id']]), [b]) for b in buildings]
    for name, members in groups:
        xx, zz = [], []
        for b in members:
            for part in b['meshes']:
                for tri in part['triangles']:
                    xx.extend(tri[i] for i in (0, 3, 6))
                    zz.extend(tri[i] for i in (2, 5, 8))
        span = max(max(xx)-min(xx), max(zz)-min(zz)) * 1.18
        x, z = (min(xx)+max(xx))/2, (min(zz)+max(zz))/2
        cam = camera(name, group)
        cam.location = (x, -z, 100)
        cam.rotation_euler = (0, 0, 0)
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = span
        rows.append(dict(name=name, file=name+'.png', tipo='ortográfica a nadir',
                         north='arriba', resolution=[768, 768],
                         bounds=[x-span/2, z-span/2, x+span/2, z+span/2]))
    return rows


def setup(scene):
    scene.unit_settings.system = 'METRIC'
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 16
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = False
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'Standard'
    scene.world = bpy.data.worlds.new('Iluminación de lectura')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.62, .72, .83, 1)
    sky.inputs[1].default_value = .70
    sun = bpy.data.lights.new('Sol de revisión', 'SUN')
    sun.energy = 2.4
    sun.angle = math.radians(5)
    light = bpy.data.objects.new(sun.name, sun)
    scene.collection.objects.link(light)
    light.rotation_euler = (math.radians(34), math.radians(-24), math.radians(-15))
    bpy.context.preferences.filepaths.save_version = 0


def inspect_scene():
    counts = Counter()
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.data.calc_loop_triangles()
            key = obj.get('edificio') or obj.users_collection[0].name
            counts[key] += len(obj.data.loop_triangles)
    names = sorted(obj.name for obj in bpy.context.scene.objects if obj.type == 'CAMERA')
    return dict(triangulos=dict(counts), camaras=names)


def main():
    opts = argparse.ArgumentParser(description=__doc__)
    opts.add_argument('--salida', required=True, type=Path)
    opts.add_argument('--python', default=shutil.which('python3'), help='Python externo con Shapely 2')
    opts.add_argument('--mallas', type=Path, help='Reutilizar exportación del mundo de esta revisión')
    args = opts.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if bpy.app.version != (4, 3, 2):
        raise RuntimeError(f'Se requiere Blender 4.3.2, se encontró {bpy.app.version_string}')
    out = args.salida.resolve()
    renders = out / 'renders'
    renders.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as work:
        source = args.mallas.resolve() if args.mallas else Path(work) / 'mallas.json'
        if not args.mallas:
            subprocess.run(['node', '--max-old-space-size=384', '--max-semi-space-size=8',
                            'scripts/exportar-mallas-c16.mjs', str(source)], cwd=ROOT, check=True)
        build_scene(source, out, renders, args.python)


def build_scene(source, out, renders, python):
    digest = sha256(source)
    world = json.loads(source.read_text())
    buildings = world['buildings']
    if {b['id'] for b in buildings} != set(UNITS):
        raise ValueError('Los propietarios exportados no coinciden con C16')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup(scene)
    expected = {}
    for b in buildings:
        unit = b['id']
        group = collection(f'{UNITS[unit]} · {unit}')
        expected[unit] = 0
        for idx, part in enumerate(b['meshes']):
            if part['triangles']:
                mesh(part['name'] or f'{unit}-{idx}', part['triangles'], group, unit)
                expected[unit] += len(part['triangles'])
    pavement = collection('Banqueta C16')
    for part in world['sidewalk']:
        if part['triangles']:
            mesh(part['name'], part['triangles'], pavement)
    context = collection('Entorno del recorrido')
    mesh('Contexto a 25 m de C16', world['context']['triangles'], context)
    rows = cameras(buildings)
    write_json(out/'camaras.json', rows)
    scene['procedencia'] = 'Triángulos visibles de loadWorld (overview), marco x este, y norte, z arriba'
    scene['sha256_mallas'] = digest
    scene.camera = bpy.data.objects['planta']
    scene.render.resolution_x = scene.render.resolution_y = 768
    bpy.context.view_layer.objects.active = scene.camera
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.shading.color_type = 'MATERIAL'
    saved = out/'C16.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(saved), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(saved))
    scene = bpy.context.scene
    report = inspect_scene()
    assert report['camaras'] == sorted(row['name'] for row in rows)
    for unit, count in expected.items():
        assert report['triangulos'][unit] == count > 0, unit
    # Ortho images first so other reviewers can register the aerial comparisons.
    for row in sorted(rows, key=lambda r: 'bounds' not in r):
        scene.camera = bpy.data.objects[row['name']]
        scene.render.resolution_x, scene.render.resolution_y = row['resolution']
        path = renders/row['file']
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        row['sha256'] = sha256(path)
    subprocess.run([python, 'scripts/medir-geometria-c16.py', str(source),
                    str(out/'mediciones.json')], cwd=ROOT, check=True)
    report.update(blender=bpy.app.version_string, fuente_mallas_sha256=digest,
                  sha256_blend=sha256(saved), sha256_camaras_historicas=sha256(CAMERAS),
                  total_edificios=sum(expected.values()),
                  total_escena=sum(report['triangulos'].values()),
                  camaras_de_revision=len(rows), sha256_mediciones=sha256(out/'mediciones.json'))
    write_json(out/'camaras.json', rows)
    write_json(out/'verificacion-blender.json', report)


if __name__ == '__main__':
    main()
