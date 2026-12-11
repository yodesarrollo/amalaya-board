"""Reproduce the C14 scene, geometric audit and review renders in Blender 4.3.2.

blender -b -t 2 --python-exit-code 1 -P scripts/blender-c14.py -- --salida /tmp/C14
Run from the checkout with Node dependencies installed. The companion geometry
audit runs in system Python (Shapely 2). Blender itself requires no extension.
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
CAMERAS = ROOT / 'public/levantamiento/evidence/C14/20261110-modelado/camaras.json'


def material(color):
    name = '#' + color
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    rgb = [int(color[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    mat.diffuse_color = (*linear, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = 0.88
    return mat


def add_mesh(name, batches, collection):
    vertices, triangles, face_colors = [], [], []
    indices, colors = {}, {}
    for batch in batches:
        for triangle in batch['triangles']:
            face = []
            for i in (0, 3, 6):
                x, y, z = triangle[i:i + 3]
                point = (x, -z, y)
                if point not in indices:
                    indices[point] = len(vertices)
                    vertices.append(point)
                face.append(indices[point])
            triangles.append(face)
            color = triangle[9]
            face_colors.append(colors.setdefault(color, len(colors)))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], triangles)
    for color in colors:
        mesh.materials.append(material(color))
    mesh.polygons.foreach_set('material_index', face_colors)
    mesh.update()
    mesh.calc_loop_triangles()
    if len(mesh.loop_triangles) != len(triangles):
        raise ValueError(f'{name}: triangulación distinta a la fuente')
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return len(mesh.loop_triangles)


def collection(scene, name):
    result = bpy.data.collections.new(name)
    scene.collection.children.link(result)
    return result


def configure_scene(scene, context):
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 6
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = False
    scene.view_settings.view_transform = 'Standard'
    scene.render.image_settings.file_format = 'PNG'
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new('Luz de revisión')
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (0.8, 0.85, 0.92, 1)
    background.inputs['Strength'].default_value = 0.7
    sun = bpy.data.lights.new('Luz de revisión · oriente', 'SUN')
    sun.energy, sun.angle = 2.4, math.radians(6)
    light = bpy.data.objects.new(sun.name, sun)
    context.objects.link(light)
    light.rotation_euler = Vector((1, 0.2, 1.4)).to_track_quat('Z', 'Y').to_euler()
    # Studio ground, below registered sidewalk and solids. Excluded from counts.
    ground = bpy.data.meshes.new('Suelo de presentación')
    ground.from_pydata([(-450, -500, -0.03), (450, -500, -0.03),
                        (450, 500, -0.03), (-450, 500, -0.03)], [], [(0, 1, 2, 3)])
    ground.materials.append(material('afa99c'))
    context.objects.link(bpy.data.objects.new(ground.name, ground))


def review_cameras(scene, buildings):
    cameras = collection(scene, '03 · Cámaras')
    rows = []
    for name, lat, lon, heading, fov, pitch, height in json.loads(CAMERAS.read_text()):
        camera = bpy.data.cameras.new(name)
        camera.angle = math.radians(fov)
        camera.clip_end = 2000
        obj = bpy.data.objects.new(name, camera)
        cameras.objects.link(obj)
        obj.location = ((lon + 110.9547151) * 97200, (lat - 29.076115) * 110950, height)
        obj.rotation_euler = (math.radians(90 + pitch), 0, -math.radians(heading))
        rows.append((obj, 960, 660))
    camera = bpy.data.cameras.new('cenital')
    camera.type, camera.ortho_scale = 'ORTHO', 100
    obj = bpy.data.objects.new('cenital', camera)
    cameras.objects.link(obj)
    obj.location = (-29, -202, 75)
    rows.insert(0, (obj, 1200, 1200))
    # A frontal review for each registered owner. For the large compound, the
    # selected Bavispe facade is the south warehouse, not the whole complex.
    for building in buildings:
        key = building['id']
        if key == 'D2-20':
            points = next(s['points'] for s in building['sections'] if s['part'] == '94-nave-sur')
            edge = 2
        else:
            points = building['points']
            edge = 1 if key == 'D2-19' else 0
        a, b = (Vector(points[i % len(points)]) for i in (edge, edge + 1))
        v = b - a
        midpoint = (a + b) / 2
        twice_area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
        normal = Vector((v.y, -v.x)).normalized() * (1 if twice_area > 0 else -1)
        camera = bpy.data.cameras.new('frente-' + key)
        camera.angle = math.radians(64)
        obj = bpy.data.objects.new(camera.name, camera)
        cameras.objects.link(obj)
        distance = max(6.5, 0.97 * v.length)
        eye = midpoint + normal * distance
        obj.location = (eye.x, -eye.y, 1.65)
        target = Vector((midpoint.x, -midpoint.y, 2.2))
        obj.rotation_euler = (target - obj.location).to_track_quat('-Z', 'Y').to_euler()
        rows.append((obj, 800, 550))
    return rows


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--salida', type=Path, required=True)
    args.add_argument('--mallas', type=Path, help='Usar el JSON ya extraído con exportar-mallas-c14.mjs')
    args.add_argument('--camara', action='append', help='Renderizar sólo estas cámaras de revisión')
    args.add_argument('--solo-escena', action='store_true', help='Omitir auditoría geométrica externa')
    args.add_argument('--sin-renders', action='store_true', help='Guardar la escena y el conteo')
    opts = args.parse_args(sys.argv[sys.argv.index('--') + 1:])
    if bpy.app.version != (4, 3, 2):
        raise RuntimeError('Esta revisión requiere Blender 4.3.2')
    out = opts.salida.resolve()
    out.mkdir(parents=True, exist_ok=True)
    snapshot = opts.mallas.resolve() if opts.mallas else out / 'mallas-c14.json'
    if not opts.mallas:
        subprocess.run(['node', '--max-old-space-size=512', 'scripts/exportar-mallas-c14.mjs', str(snapshot)],
                       cwd=ROOT, check=True)
    if not opts.solo_escena:
        subprocess.run([os.environ.get('C14_PYTHON', 'python3'), 'scripts/auditar-geometria-c14.py',
                        str(snapshot), str(out / 'geometria.json')], cwd=ROOT, check=True)
    data = json.loads(snapshot.read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    objects = collection(scene, '01 · C14 · inventario')
    context = collection(scene, '02 · Contexto de revisión')
    totals = {b['id']: add_mesh(b['id'], b['meshes'], objects) for b in data['buildings']}
    sidewalk = add_mesh('Banqueta C14', data['sidewalk'], context)
    configure_scene(scene, context)
    cameras = review_cameras(scene, data['buildings'])
    scene.camera, scene.render.resolution_x, scene.render.resolution_y = next(row for row in cameras if row[0].name == 'aerea-sureste')
    scene.unit_settings.system = 'METRIC'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / 'C14.blend'), compress=True)
    audit = {'blender': bpy.app.version_string, 'triangulos_mundo_por_edificio': totals,
             'total_5_edificios': sum(totals.values()), 'banqueta': sidewalk,
             'suelo_presentacion': 2, 'total_mallas_escena': sum(totals.values()) + sidewalk + 2,
             'camara_activa_blend': scene.camera.name,
             'cenital_XZ_m': [-79, 152, 21, 252], 'camaras': []}
    for obj, width, height in cameras:
        scene.camera, scene.render.resolution_x, scene.render.resolution_y = obj, width, height
        audit['camaras'].append({'nombre': obj.name, 'ancho': width, 'alto': height,
                                 'tipo': obj.data.type, 'posicion_blender_m': list(obj.location),
                                 'rotacion_XYZ_rad': list(obj.rotation_euler)})
        if not opts.sin_renders and (not opts.camara or obj.name in opts.camara):
            scene.render.filepath = str(out / (obj.name + '.png'))
            bpy.ops.render.render(write_still=True)
    (out / 'escena.json').write_text(json.dumps(audit, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
