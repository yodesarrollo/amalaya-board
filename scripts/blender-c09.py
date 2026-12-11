"""Escena de revisión M8-49 · Blender 4.3.2.

Desde la raíz del board, con npm install y GDAL/OGR en el Python del sistema:
  blender -b -t 2 --python-exit-code 1 -P scripts/blender-c09.py -- /tmp/M8-49
Usar --world /ruta/c09.json para reutilizar la salida de exportar-c09-revision.mjs.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public/levantamiento'
IDS = [f'D2-{i:02d}' for i in range(3, 11)]
HISTORIC = PUBLIC / 'evidence/C09/20261110-modelado/camaras.json'


def sha256(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def cli():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--world', type=Path)
    parser.add_argument('--python-ogr', default='/usr/bin/python3')
    return parser.parse_args(sys.argv[sys.argv.index('--') + 1:])


def collection(scene, name):
    result = bpy.data.collections.new(name)
    scene.collection.children.link(result)
    return result


def linear(srgb):
    return srgb/12.92 if srgb <= 0.04045 else ((srgb+0.055)/1.055)**2.4


def material(color):
    existing = bpy.data.materials.get('#' + color)
    if existing:
        return existing
    mat = bpy.data.materials.new('#' + color)
    mat.diffuse_color = [linear(int(color[i:i+2], 16) / 255) for i in (0, 2, 4)] + [1]
    mat.use_nodes = True
    surface = mat.node_tree.nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = mat.diffuse_color
    surface.inputs['Roughness'].default_value = 0.92
    return mat


def build_meshes(scene, world):
    groups = defaultdict(list)
    for m in world['meshes']:
        groups[(m['owner'] or 'Entorno', m['name'])].append(m)
    owners = {key: collection(scene, key) for key in IDS + ['Entorno']}
    counts = Counter()
    for (owner, name), components in groups.items():
        verts, faces, codes = [], [], []
        for mesh in components:
            offset = len(verts)
            # Three (este, arriba, sur) -> Blender (este, norte, arriba).
            verts.extend((x, -z, y) for x, y, z in mesh['vertices'])
            faces.extend(tuple(offset+i for i in face) for face in mesh['faces'])
            codes.extend(mesh['colors'])
        geo = bpy.data.meshes.new(name)
        geo.from_pydata(verts, [], faces)
        geo.update()
        indices = {code: i for i, code in enumerate(dict.fromkeys(codes))}
        for code in indices:
            geo.materials.append(material(code))
        geo.polygons.foreach_set('material_index', [indices[c] for c in codes])
        geo.calc_loop_triangles()
        assert len(geo.loop_triangles) == len(faces)
        obj = bpy.data.objects.new(name, geo)
        owners[owner].objects.link(obj)
        obj['unidad'] = owner
        obj['nombre_en_visor'] = name
        obj['mallas_de_origen'] = len(components)
        counts[owner] += len(geo.loop_triangles)
    return dict(counts)


def make_camera(group, name, location, direction):
    optics = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, optics)
    group.objects.link(obj)
    obj.location = location
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    optics.clip_start = 0.05
    optics.clip_end = 1200
    return obj


def unit_cameras(scene, group, plans):
    # Primera arista de frente escogida entre facades de cada paquete.
    # La unidad 101 sólo tiene muros interiores. Su arista occidental da al patio.
    front_edges = [7, 1, 1, 1, 4, 5, 3, 4]
    cameras, specs = {}, {}
    deps = bpy.context.evaluated_depsgraph_get()
    for number, unit in enumerate(IDS, 95):
        edge = front_edges[number-95]
        ring = [Vector((x,-z,0)) for x,z in plans[unit]['points']]
        a, b = ring[edge], ring[(edge+1) % len(ring)]
        normal = (b-a).cross(Vector((0,0,1))).normalized()
        area2 = sum(u.x*v.y-v.x*u.y for u,v in zip(ring,ring[1:]+ring[:1]))
        if area2 < 0:
            normal.negate()
        middle = (a+b)*0.5
        along = (b-a).normalized()
        width = max(12, (b-a).length*1.16)
        for kind, shift in [('frente', 0.0), ('esquina', 0.8)]:
            target = middle + Vector((0,0,2.2)) + along*(b-a).length*shift*0.20
            horizontal = (normal + along*shift).normalized()
            # Cotejar la visibilidad con la malla real, elevando el punto de vista
            # cuando un colindante intercepta la línea visual en planta.
            best = None
            for tilt in (7, 15, 25, 38, 54):
                pos = target + horizontal*width + Vector((0,0,width*math.tan(math.radians(tilt))))
                hits = 0
                for fraction in (0.18, 0.34, 0.50, 0.66, 0.82):
                    for height in (1.1, 2.8):
                        sample = a.lerp(b,fraction)+Vector((0,0,height))
                        result = scene.ray_cast(deps, pos, (sample-pos).normalized())
                        if result[0] and result[4].get('unidad') == unit:
                            hits += 1
                if best is None or hits > best[0]:
                    best = hits, tilt, pos
                if hits == 10:
                    break
            hits, tilt, pos = best
            if hits < 1:
                raise ValueError(f'{number} {kind}: edificio fuera de la línea visual')
            name = f'{number}-{kind}'
            obj = make_camera(group, name, pos, target-pos)
            obj.data.sensor_fit = 'HORIZONTAL'
            obj.data.angle = math.radians(57)
            cameras[name] = obj
            specs[name] = dict(type='diagnóstico del modelo', unidad=unit, pixels=[720,450],
                arista=edge, elevacionSobreObjetivoGrados=tilt, boardXYZ=[pos.x,pos.z,-pos.y],
                direccionBlender=list((target-pos).normalized()), horizontalFov=57,
                primerosImpactosUnidad=hits, rayosDeControl=10,
                limite='Unidad interior, sin fachada a calle.' if number==101 else 'Fachada tipológica estimada.')
    return cameras, specs


def add_cameras(scene, world):
    group = collection(scene, 'Cámaras de revisión')
    cameras, specifications = {}, {}
    ring = world['blockRing']
    x0, x1 = min(x for x, _ in ring), max(x for x, _ in ring)
    z0, z1 = min(z for _, z in ring), max(z for _, z in ring)
    cx, cz = (x0+x1)/2, (z0+z1)/2
    span = math.ceil(max(x1-x0, z1-z0) + 10)
    nadir = make_camera(group, 'nadir', (cx, -cz, 140), (0, 0, -1))
    nadir.rotation_euler = (0, 0, 0)  # norte arriba, este a la derecha
    nadir.data.type = 'ORTHO'
    nadir.data.ortho_scale = span
    cameras['nadir'] = nadir
    specifications['nadir'] = dict(type='ortográfica', pixels=[1560,1560],
        boardBoundsXZ=[cx-span/2,cz-span/2,cx+span/2,cz+span/2],
        northUp=True, metresPerPixel=span/1560, centrePixelConvention='(col+0.5,row+0.5)')
    for name, latitude, longitude, heading, fov, pitch, height in json.loads(HISTORIC.read_text()):
        x = (longitude + 110.9547151) * 97200
        z = (29.076115 - latitude) * 110950
        h, p = math.radians(heading), math.radians(pitch)
        direction = (math.sin(h)*math.cos(p), math.cos(h)*math.cos(p), math.sin(p))
        obj = make_camera(group, name, (x, -z, height), direction)
        obj.data.sensor_fit = 'HORIZONTAL'
        obj.data.angle = math.radians(fov)
        cameras[name] = obj
        specifications[name] = dict(type='perspectiva', pixels=[1280,880],
            boardXZ=[x,z], height=height, heading=heading, horizontalFov=fov, pitch=pitch,
            source='evidence/C09/20261110-modelado/camaras.json')
    more, notes = unit_cameras(scene,group,world['plans'])
    cameras.update(more)
    specifications.update(notes)
    return cameras, specifications


def lighting(scene):
    scene.world = bpy.data.worlds.new('Luz ambiente')
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value = (0.74, 0.81, 0.89, 1)
    background.inputs['Strength'].default_value = 0.85
    sun = bpy.data.lights.new('Sol de revisión', 'SUN')
    sun.energy = 1.8
    sun.angle = math.radians(12)
    obj = bpy.data.objects.new(sun.name, sun)
    scene.collection.objects.link(obj)
    obj.rotation_euler = Vector((-0.52,-0.43,-0.82)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 3
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = False
    scene.cycles.device = 'CPU'
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'


def run(args, world_file):
    if bpy.app.version[:3] != (4,3,2):
        raise RuntimeError('Se requiere Blender 4.3.2 para esta revisión.')
    out = args.output.resolve()
    for subdir in ['renders', 'escena', 'mediciones']:
        (out/subdir).mkdir(parents=True, exist_ok=True)
    world = json.loads(world_file.read_text())
    assert world['worldSha256'] == sha256(PUBLIC/'world.js')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'METERS'
    scene['C09_world_sha256'] = world['worldSha256']
    counts = build_meshes(scene, world)
    cameras, specs = add_cameras(scene, world)
    lighting(scene)
    scene.camera = cameras['aerea-suroeste']
    scene.render.resolution_x, scene.render.resolution_y = 1280,880
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_perspective = 'CAMERA'
                area.spaces.active.shading.color_type = 'MATERIAL'
    scene.render.filepath = '//../renders/aerea-suroeste.png'
    bpy.context.preferences.filepaths.save_version = 0
    dest = out/'escena/C09.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
    receipt = dict(blender=bpy.app.version_string, units='m', worldSha256=world['worldSha256'],
        fuente='createWorld(pilot, overview=true) conserva la geometría del recorrido por unidad',
        sha256Escena=sha256(dest), triangulosPorUnidad={k:counts[k] for k in IDS},
        triangulosEdificios=sum(counts[k] for k in IDS), triangulosEntorno=counts.get('Entorno',0),
        camaras=len(cameras), archivoCamarasHistoricasSha256=sha256(HISTORIC), vistas=specs)
    write_json(out/'escena/mediciones-blender.json', receipt)
    for name, obj in cameras.items():
        scene.camera = obj
        scene.render.resolution_x, scene.render.resolution_y = specs[name]['pixels']
        scene.render.filepath = str(out/'renders'/(name+'.png'))
        bpy.ops.render.render(write_still=True)
        assert Path(scene.render.filepath).is_file()

    # La medición y Blender consumen exactamente las mismas caras y coordenadas.
    subprocess.run([args.python_ogr, str(ROOT/'scripts/medir-c09.py'),
                    str(world_file), str(out/'mediciones/geometria.json')], cwd=ROOT, check=True)


if __name__ == '__main__':
    args = cli()
    if args.world:
        run(args,args.world.resolve())
    else:
        with tempfile.TemporaryDirectory() as scratch:
            path = Path(scratch)/'c09.json'
            subprocess.run(['node','--max-old-space-size=275','--max-semi-space-size=2',
                '--v8-pool-size=1','scripts/exportar-c09-revision.mjs',str(path)],cwd=ROOT,check=True)
            run(args,path)
