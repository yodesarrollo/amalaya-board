"""Escena de revisión de C18 con las mallas de los 21 propietarios del recorrido.

Desde la raíz del repositorio, con Node en el PATH:
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/blender-c18.py -- --salida /tmp/c18 --terreno /tmp/superficies.json

La auditoría de huellas y la escena usan los mismos triángulos exportados. Los renders
representan los materiales de la malla con iluminación de lectura, sin texturas de campo.
"""
import argparse
import gc
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import subprocess
import shutil
import sys
import tempfile

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
CAMERAS = ROOT / 'public/levantamiento/evidence/C18/20261110-modelado/camaras-blender.json'
UNITS = {**{f'C3-{i:02d}': 115 + i for i in range(4, 10)},
         **{f'D3-{i:02d}': 124 + i for i in range(1, 16)}}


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
        node.inputs['Roughness'].default_value = 1
        node.inputs['Specular IOR Level'].default_value = 0
        # Luz de relleno constante: los detalles pequeños se leen en las caras en sombra.
        node.inputs['Emission Color'].default_value = item.diffuse_color
        node.inputs['Emission Strength'].default_value = .40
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

    route = json.loads((ROOT/'public/recorrido/rutas.json').read_text())['rutas']
    route = next(r for r in route if r['id'] == 'R-001')
    p14 = next(p for p in route['puntos'] if p['orden'] == 14)
    cam = camera('124-R001-P14', group)
    cam.location = ((p14['lng']+110.9547151)*97200, (p14['lat']-29.076115)*110950, 2.5)
    cam.rotation_euler = (math.pi/2, 0, -math.radians(207))
    cam.data.angle = math.radians(70)
    rows.append(dict(name=cam.name, file=cam.name+'.png', tipo='perspectiva orientativa desde R-001/P14',
                     source='public/recorrido/'+p14['id']+'.jpg', lat=p14['lat'], lon=p14['lng'],
                     heading=207, fov=70, pitch=0, roll=0, eye_m=2.5, altura_camara_estimada=True,
                     resolution=[780,490]))
    groups = [('planta', buildings),
              ('124-patios', [b for b in buildings if b['id'] == 'C3-09']),
              ('135-planta', [b for b in buildings if b['id'] == 'D3-11']),
              ('franja-sureste', [b for b in buildings if UNITS[b['id']] >= 133])]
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
    for unit, edge, distance, field, name in [
            ('D3-11', 2, 7.2, 67, '135-frente-felipe-salido'),
            ('C3-09', 0, 5.5, 106, '124-frente-sufragio')]:
        target = next(b for b in buildings if b['id'] == unit)
        footprint = [Vector((x, -z)) for x,z in target['points']]
        a, b = footprint[edge:edge+2]
        mid = (a+b)/2
        outward = Vector((b.y-a.y, a.x-b.x)).normalized()
        if outward.dot(mid-sum(footprint, Vector((0,0)))/len(footprint)) < 0:
            outward.negate()
        cam = camera(name, group)
        point = mid + outward*distance
        cam.location = (point.x, point.y, 2)
        aim = Vector((mid.x, mid.y, 2.2))
        cam.rotation_euler = (aim-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.angle = math.radians(field)
        bpy.context.view_layer.update()
        found, _, _, _, obstacle, _ = bpy.context.scene.ray_cast(
            bpy.context.evaluated_depsgraph_get(), cam.location, (aim-cam.location).normalized())
        if not found or obstacle.get('edificio') != unit:
            raise ValueError(f'La cámara perpendicular no alcanza el edificio {unit}')
        rows.append(dict(name=cam.name, file=cam.name+'.png', tipo='frente de revisión perpendicular',
                         origen_blender=list(cam.location), objetivo_blender=list(aim), fov=field, primer_impacto=unit,
                         resolution=[896,616]))
    target = next(b for b in buildings if b['id'] == 'D3-12')
    cx = sum(x for x, _ in target['points']) / len(target['points'])
    cz = sum(z for _, z in target['points']) / len(target['points'])
    cam = camera('136-contacto-ladera', group)
    cam.location = (cx+9, -cz+11, 7)
    aim = Vector((cx, -cz, 1.9))
    cam.rotation_euler = (aim-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.angle = math.radians(55)
    rows.append(dict(name=cam.name, file=cam.name+'.png', tipo='contacto del muro con la ladera',
                     origen_blender=list(cam.location), objetivo_blender=list(aim), fov=55,
                     resolution=[896,616]))
    return rows


def setup(scene):
    scene.unit_settings.system = 'METRIC'
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 4
    scene.cycles.max_bounces = 1
    scene.cycles.use_denoising = False
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.view_settings.view_transform = 'Standard'
    scene.world = bpy.data.worlds.new('Iluminación de lectura')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.62, .72, .83, 1)
    light_path = scene.world.node_tree.nodes.new('ShaderNodeLightPath')
    scene.world.node_tree.links.new(light_path.outputs['Is Camera Ray'], sky.inputs['Strength'])
    sun = bpy.data.lights.new('Sol de revisión', 'SUN')
    sun.energy = 2.4
    sun.angle = 0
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
    opts.add_argument('--terreno', required=True, type=Path,
                      help='superficies.json, obtenido con scripts/exportar-terreno-c18.mjs')
    opts.add_argument('--sin-render', action='store_true', help='Guardar y reabrir la escena sin lanzar Cycles')
    opts.add_argument('--encaje', type=Path, help='encaje.json medido sobre el mismo export')
    opts.add_argument('--python', default=shutil.which('python3'), help='Python externo con Shapely 2')
    opts.add_argument('--solo-vista', action='append', help='Reproducir una sola cámara en otro directorio de salida')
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
            subprocess.run(['node', '--max-old-space-size=195', '--max-semi-space-size=2', '--optimize-for-size',
                            'scripts/exportar-mallas-c18.mjs', str(source)], cwd=ROOT, check=True)
        fit = args.encaje
        if not fit:
            folder = out / 'geometria'
            subprocess.run([args.python, 'scripts/encaje-c18.py', str(source), str(folder)],
                           cwd=ROOT, check=True)
            fit = folder/'encaje.json'
        if json.loads(fit.read_text())['sha256_mallas'] != sha256(source):
            raise ValueError('El encaje pertenece a otra revisión de las mallas')
        build_scene(source, out, renders, args.terreno, fit, args.solo_vista, args.sin_render)


def add_terrain(source, bounds):
    # Recorte conservador idéntico al exportador: se retienen caras completas.
    xmin, zmin, xmax, zmax = bounds
    manifest = []
    surfaces = json.loads(source.read_text())['meshes']
    if len(surfaces) != 2:
        raise ValueError('Falta la malla del cerro o el suelo regional')
    for part in surfaces:
        name, indices, vertices = part['name'], part['indices'], part['vertices']
        color = 'ada591' if name.startswith('Plano') else '848366'
        triangles = []
        for i in range(0, len(indices), 3):
            points = [vertices[indices[j]] for j in range(i,i+3)]
            xx, _, zz = zip(*points)
            if max(xx)<xmin or min(xx)>xmax or max(zz)<zmin or min(zz)>zmax:
                continue
            triangles.append([v for pt in points for v in pt]+[color])
        if triangles:
            mesh(name, triangles, collection('Suelo regional' if name.startswith('Plano') else 'Relieve del visor'))
        manifest.append(dict(nombre=name, triangulos_en_visor=len(indices)//3,
                             triangulos_incluidos_en_escena=len(triangles), color_lectura=color))
    return manifest


def build_scene(source, out, renders, terreno, fit, solo, sin_render):
    digest = sha256(source)
    world = json.loads(source.read_text())
    buildings = world['buildings']
    if {b['id'] for b in buildings} != set(UNITS):
        raise ValueError('Los propietarios exportados no coinciden con C18')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    setup(scene)
    expected, owner_hashes = {}, {}
    for b in buildings:
        unit = b['id']
        group = collection(f'{UNITS[unit]} · {unit}')
        canonical = json.dumps(b['meshes'], sort_keys=True, separators=(',', ':')).encode()
        owner_hashes[unit] = hashlib.sha256(canonical).hexdigest()
        expected[unit] = 0
        for idx, part in enumerate(b['meshes']):
            if part['triangles']:
                mesh(part['name'] or f'{unit}-{idx}', part['triangles'], group, unit)
                expected[unit] += len(part['triangles'])
    pavement = collection('Banqueta C18')
    for part in world['sidewalk']:
        if part['triangles']:
            mesh(part['name'], part['triangles'], pavement)
    context = collection('Entorno del recorrido')
    mesh('Contexto a 25 m de C18', [t for part in world['context']['meshes'] for t in part['triangles']], context)
    surfaces = add_terrain(terreno, world['context']['bounds'])
    rows = cameras(buildings)
    if solo and not set(solo).issubset({r['name'] for r in rows}):
        raise ValueError(f'Selección de cámaras desconocida: {solo}')
    scene['procedencia'] = 'Triángulos visibles de loadWorld (overview), marco x este, y norte, z arriba'
    scene['sha256_mallas'] = digest
    scene.camera = bpy.data.objects['planta']
    scene.render.resolution_x = scene.render.resolution_y = 768
    bpy.context.view_layer.objects.active = scene.camera
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.shading.color_type = 'MATERIAL'
    saved = out/'C18.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(saved), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(saved))
    scene = bpy.context.scene
    report = inspect_scene()
    assert report['camaras'] == sorted(row['name'] for row in rows)
    for unit, count in expected.items():
        assert report['triangulos'][unit] == count > 0, unit
    if len(expected) != 21:
        raise ValueError('La escena debe contener 21 propietarios')
    # Guardar por toma permite reanudar el render conservando sólo vistas de los mismos insumos.
    revision = hashlib.sha256(''.join(sha256(p) for p in (source, terreno, CAMERAS, Path(__file__))).encode()).hexdigest()
    receipts = out / 'renders-verificados.json'
    prior = json.loads(receipts.read_text()) if receipts.is_file() else {}
    verified = prior.get('archivos', {}) if prior.get('revision') == revision else {}
    del buildings, world
    gc.collect()
    render_rows = [] if sin_render else sorted(rows, key=lambda row: 'bounds' not in row)
    for row in render_rows:
        if solo and row['name'] not in solo:
            continue
        path = renders/row['file']
        if path.is_file() and verified.get(row['file']) == sha256(path):
            row['sha256'] = verified[row['file']]
            continue
        scene.camera = bpy.data.objects[row['name']]
        scene.render.resolution_x, scene.render.resolution_y = row['resolution']
        partial = path.with_name('render-en-curso.png')
        scene.render.filepath = str(partial)
        bpy.ops.render.render(write_still=True)
        partial.replace(path)
        row['sha256'] = sha256(path)
        verified[row['file']] = row['sha256']
        write_json(receipts, dict(revision=revision, archivos=verified))
    report.update(blender=bpy.app.version_string, fuente_mallas_sha256=digest,
                  mallas_por_edificio_sha256=owner_hashes,
                  sha256_blend=sha256(saved), sha256_camaras_historicas=sha256(CAMERAS),
                  total_edificios=sum(expected.values()),
                  total_escena=sum(report['triangulos'].values()),
                  camaras_de_revision=len(rows), renders_realizados=sum('sha256' in row for row in rows), sha256_superficies=sha256(terreno),
                  sha256_encaje=sha256(fit), superficies=surfaces)
    write_json(out/'camaras.json', rows)
    write_json(out/'verificacion-blender.json', report)


if __name__ == '__main__':
    main()
