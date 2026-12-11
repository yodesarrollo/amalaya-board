"""Escena de revisión reproducible de C13.

Desde la raíz del repositorio (Node, Blender 4.3.2, GDAL/OGR con GEOS):
  blender -b -t 2 --python-exit-code 1 -P scripts/blender-c13.py -- directorio-entrega
En máquinas con RAM limitada, exportar antes con
  node --max-old-space-size=360 scripts/exportar-blender-c13.mjs /tmp/c13.json
y añadir /tmp/c13.json después de directorio-entrega en la llamada a Blender.
Las tres colecciones de edificios vienen de la geometría visible del recorrido.
El plano de fondo y las calles recortadas son contexto; se excluyen de las medidas.
"""
from itertools import combinations
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import math
import subprocess
import sys

import bpy
from mathutils import Vector
from osgeo import ogr

ROOT = Path(__file__).resolve().parents[1]
DEST = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
SCENE_DIR = DEST / 'escena'
RENDERS = DEST / 'renders'
for directory in (SCENE_DIR, RENDERS):
    directory.mkdir(parents=True, exist_ok=True)
if bpy.app.version[:3] != (4, 3, 2):
    raise RuntimeError(f'Blender 4.3.2 requerido, recibido {bpy.app.version_string}')

arguments = sys.argv[sys.argv.index('--')+1:]
if len(arguments) == 2:
    raw = Path(arguments[1]).read_bytes()
else:
    with TemporaryDirectory() as temporary:
        source_file = Path(temporary) / 'c13.json'
        subprocess.run(['node', '--max-old-space-size=360', 'scripts/exportar-blender-c13.mjs',
                        str(source_file)], cwd=ROOT, check=True)
        raw = source_file.read_bytes()
source_sha = hashlib.sha256(raw).hexdigest()
source = json.loads(raw)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene['marco'] = 'mundo (x este, y altura, z sur) → Blender (x, -z, y), metros'
scene['sha256_geometria_y_contexto'] = source_sha


def collection(name):
    item = bpy.data.collections.new(name)
    scene.collection.children.link(item)
    return item


def blender_xyz(v):
    return (v[0], -v[2], v[1])


def material(hex_rgb):
    mat = bpy.data.materials.get(hex_rgb)
    if mat is None:
        mat = bpy.data.materials.new(hex_rgb)
        rgb = [int(hex_rgb[i:i+2], 16)/255 for i in (0, 2, 4)]
        mat.diffuse_color = [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in rgb] + [1]
        mat.roughness = .9
    return mat


def mesh_object(group, name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([blender_xyz(v) for v in vertices], [], [f[:3] for f in faces])
    colors = {}
    for poly, face in zip(mesh.polygons, faces):
        color = face[3]
        if color not in colors:
            colors[color] = len(colors)
            mesh.materials.append(material(color))
        poly.material_index = colors[color]
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    return obj


def polygon(points, holes=()):
    shape = ogr.Geometry(ogr.wkbPolygon)
    for vertices in [points, *holes]:
        ring = ogr.Geometry(ogr.wkbLinearRing)
        for x, z in vertices:
            ring.AddPoint_2D(x, z)
        ring.CloseRings()
        shape.AddGeometry(ring)
    return shape


def surface_projection(meshes):
    # All projected top, bottom and inclined triangles count. Degenerate XZ
    # projections (vertical trim) count too and can set the minimum clearance.
    area = ogr.Geometry(ogr.wkbMultiPolygon)
    lines = ogr.Geometry(ogr.wkbMultiLineString)
    for mesh in meshes:
        for face in mesh['faces']:
            points = [(mesh['vertices'][i][0], mesh['vertices'][i][2]) for i in face[:3]]
            poly = polygon(points)
            if poly.GetArea() > 1.e-12:
                area.AddGeometry(poly)
            elif len(set(points)) > 1:
                line = ogr.Geometry(ogr.wkbLineString)
                for x, z in points:
                    line.AddPoint_2D(x, z)
                lines.AddGeometry(line)
    outline = area.UnionCascaded()
    # Keep degenerate projections as separate geometry: unioning every line into
    # the polygon would subdivide the surface without changing these distances.
    return outline, lines


def distances(parts, target):
    return min(part.Distance(target) for part in parts if not part.IsEmpty())


sidewalk = source['sidewalk']['polygons'][0]
sidewalk_area = polygon(sidewalk['points'], sidewalk['holes'])
lot = polygon(source['lot'][0]['points'], source['lot'][0]['holes'])
report = {'blender': bpy.app.version_string, 'sha256_geom': source_sha, 'edificios': {},
          'pares': [], 'metodo': 'Mínimos euclidianos XZ de las proyecciones de todos los '
          'triángulos visibles contra superficies de ajuste-visual/cuadras.json. Se incluyen '
          'las aristas de las caras verticales. Una separación horizontal positiva implica '
          'volumen de intersección cero entre ambos propietarios a cualquier cota. El cotejo '
          'no exige que las molduras de un propietario estén separadas de su propio muro.'}
projections = {}
for building in source['buildings']:
    key = building['id']
    group = collection(f"{key} · visor {building['number']}")
    triangles = 0
    heights = []
    for i, mesh in enumerate(building['meshes']):
        obj = mesh_object(group, f"{key} {i+1:02} · {mesh['name']}", mesh['vertices'], mesh['faces'])
        heights.extend(v.co.z for v in obj.data.vertices)
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)
    assert triangles == sum(len(m['faces']) for m in building['meshes'])
    projection = surface_projection(building['meshes'])
    projections[key] = projection
    assert all(lot.Covers(p) if hasattr(lot, 'Covers') else p.Difference(lot).IsEmpty()
               for p in projection if not p.IsEmpty()), f'{key} fuera de cuadra'
    report['edificios'][key] = {
        'numero_visor': building['number'], 'triangulos_detallados': triangles,
        'mallas_visibles': len(building['meshes']), 'z_min_m': round(min(heights), 5),
        'z_max_m': round(max(heights), 5), 'distancia_banqueta_m': round(distances(projection, sidewalk_area), 5),
        'distancia_limite_cuadra_m': round(distances(projection, lot.Boundary()), 5),
        'area_proyectada_m2': round(projection[0].GetArea(), 5)}
for a, b in combinations(projections, 2):
    gap = min(distances(projections[a], other) for other in projections[b] if not other.IsEmpty())
    if gap <= 0:
        raise ValueError(f'Proyecciones en contacto: comprobar sólidos {a}/{b}')
    report['pares'].append({'a': a, 'b': b, 'separacion_horizontal_m': round(gap, 5),
                            'solape_volumetrico_m3': 0})

context = collection('Contexto · excluido de cantidades')
for name, triangles, height, color in [
        ('Banqueta C13', [source['sidewalk']['triangles'][i:i+6]
                          for i in range(0, len(source['sidewalk']['triangles']), 6)],
         source['sidewalk']['elevation'], 'beaf96'), ('Calzada próxima', source['roads'], 0.005, '878c8e')]:
    vertices = [(t[i], height, t[i+1]) for t in triangles for i in (0, 2, 4)]
    mesh_object(context, name, vertices, [(i, i+1, i+2, color) for i in range(0, len(vertices), 3)])
mesh_object(context, 'Fondo de revisión', [(-600,-.025,-200), (300,-.025,-200),
            (300,-.025,700), (-600,-.025,700)], [(0,2,1,'dbd9cf'), (0,3,2,'dbd9cf')])

lighting = collection('Iluminación')
sun = bpy.data.lights.new('Sol de estudio', 'SUN')
sun.energy = 2.5
sun.angle = math.radians(12)
light = bpy.data.objects.new('Sol de estudio', sun)
lighting.objects.link(light)
light.rotation_euler = Vector((.8, -.45, -1.1)).to_track_quat('-Z','Y').to_euler()
scene.world = bpy.data.worlds.new('Luz ambiente')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.79, .86, .94, 1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = .85
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = False
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x, scene.render.resolution_y = 960, 640
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.compression = 45
scene.render.threads_mode = 'FIXED'
scene.render.threads = 2
bpy.context.preferences.filepaths.save_version = 0
cameras = collection('Cámaras de revisión')
poses = {}


def camera(name, eye, target, note, fov=78, width=None):
    cam = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, cam)
    cameras.objects.link(obj)
    obj.location = blender_xyz(eye)
    if width:
        cam.type = 'ORTHO'
        cam.ortho_scale = width
        obj.rotation_euler = (0, 0, 0)  # nadir; north is up
    else:
        cam.sensor_fit = 'HORIZONTAL'
        cam.angle = math.radians(fov)
        obj.rotation_euler = (Vector(blender_xyz(target)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    cam.clip_end = 1200
    poses[name] = {'ojo_XYZ_mundo': eye, 'destino_XYZ_mundo': target, 'nota': note,
                   'fov_horizontal_grados': None if width else fov, 'ancho_ortografico_m': width}
    return obj


def projected_camera(key, front, output, eye_height, pitch=0, fov=78):
    evidence = json.loads((ROOT / 'public/levantamiento/evidence' / key /
                           '20261028-seis-pasos.json').read_text())
    ref = next(item for item in evidence['sources'] if item['front'] == front)
    lat, lon = ref['camera']
    x, z = (lon + 110.9547151)*97200, (29.076115-lat)*110950
    heading = math.radians(ref['heading'])
    camera(key+'-'+output, [x,eye_height,z],
           [x+math.sin(heading),eye_height+math.tan(math.radians(pitch)),z-math.cos(heading)],
           f"Estación aproximada {ref['pano']} · {ref['date']}, rumbo de ficha {ref['heading']}°. "
           "Ojo, inclinación y campo estimados.", fov)


camera('D1-05-frente', [-205,2.5,146], [-223,2.9,155], 'Paliza desde el NE, pose estimada.', 80)
camera('D1-05-esquina', [-246,2.6,147], [-233,3.1,160], 'Cruce de Paliza y Pedro Moreno, pose estimada.', 86)
camera('D1-06-frente', [-182.6,2.6,183.0], [-198.1,3.2,184.1],
       'Rosales este, ene-2026. Cámara estimada y recentrada en la celosía respecto a la estación VDWmhpCVtDpzxbWKHvSxSA.', 76)
camera('D1-06-esquina', [-246.5,2.5,174.8], [-234,3.1,184],
       'Ala escolar desde Pedro Moreno hacia el sureste. Posición estimada al oeste del cuerpo D1-05 para evitar su ocultación.', 79)
projected_camera('D1-06', 'west', 'oeste', 2.5, 2, 85)
camera('D1-07-frente', [-239.7,2.25,206.4], [-228,1.9,206.5],
       'Pedro Moreno, dic-2023. Vista estimada, recentrada en la puerta y hastial respecto a la estación vAprcC0SAsufBetxTU1BEQ.', 86)
projected_camera('D1-07', 'east', 'este', 2.35, 0, 85)
camera('D1-07-esquina', [-235,8.5,238], [-216,2,210],
       'Oblicua de control del patio SO, sin fotografía de esquina identificada.', 72)
for name, x, z, width in [('D1-05', -219.3, 166.8, 46), ('D1-06', -216,185.6,46),
                          ('D1-07', -214,214.7,72)]:
    camera(name+'-aerea', [x,88,z], [x,0,z], 'Cenital de revisión. Norte arriba.', width=width)
overview = camera('C13-conjunto', [-275,82,113], [-218,2,193], 'Vista oblicua de las tres unidades.', 49)
scene.camera = overview
report['camaras'] = poses
report['resolucion'] = [scene.render.resolution_x, scene.render.resolution_y]
(SCENE_DIR/'mediciones-camaras.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
# Al abrir la escena, la primera pantalla encuadra la cuadra completa.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.shading.color_type = 'MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(SCENE_DIR/'C13.blend'), compress=True)
for obj in cameras.objects:
    scene.camera = obj
    scene.render.filepath = str(RENDERS / (obj.name + '.png'))
    bpy.ops.render.render(write_still=True)
