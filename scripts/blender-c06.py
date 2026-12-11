"""Construye y audita C06 con Blender 4.3.2, GDAL/OGR con GEOS y Node.

Desde la raíz del repositorio:
blender -b -t 4 --python-exit-code 1 -P scripts/blender-c06.py -- /tmp/c06
El exportador existente proporciona las mallas del mundo, antes de agruparlas
para dibujo territorial. Se conserva cada triángulo y su material de superficie.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector, geometry
from osgeo import ogr

ROOT = Path(__file__).resolve().parents[1]
UNITS = ('C1-12', 'C1-13')
SIDEWALK = 'Ajuste visual · sidewalk · C06'
# Coordenadas, color, nombre y dueño de cada triángulo de C06 en M8-45 R2.
R2_GEOMETRY = {
    'C1-12': '401233ba822e5c664754403bfdf8451dc7201f442db85202427ba132efa32c30',
    'C1-13': '7edd5ce1b4f247182f15b61d2cbb6ba2739f971c5ae049432215634a61b3dec0',
}


def mesh_position(values):
    x, up, south = values
    return (x, -south, up)


def material(color):
    name = '#' + color
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    rgb = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
    linear = tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055)**2.4 for c in rgb)
    mat.diffuse_color = (*linear, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*linear, 1)
    shader.inputs['Roughness'].default_value = .8
    return mat


def add_mesh(name, rows, collection):
    verts, faces, colors, indices = [], [], {}, []
    for tri in rows:
        start = len(verts)
        verts.extend(mesh_position(tri[i:i+3]) for i in (0, 3, 6))
        faces.append((start, start+1, start+2))
        color = tri[9]
        if color not in colors:
            colors[color] = len(colors)
        indices.append(colors[color])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    for color in colors:
        mesh.materials.append(material(color))
    mesh.polygons.foreach_set('material_index', indices)
    mesh.update()
    assert len(mesh.polygons) == len(rows)
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    return obj


def triangle_projection(triangle):
    # The source world uses X/Z for the horizontal plane.
    coords = [(triangle[i], triangle[i + 2]) for i in (0, 3, 6)]
    points = ogr.Geometry(ogr.wkbMultiPoint)
    for x, south in coords:
        p = ogr.Geometry(ogr.wkbPoint)
        p.AddPoint_2D(x, south)
        points.AddGeometry(p)
    return points.ConvexHull()


def project(rows):
    solids = ogr.Geometry(ogr.wkbMultiPolygon)
    residual = ogr.Geometry(ogr.wkbGeometryCollection)
    seen = set()
    for tri in rows:
        key = tuple(sorted((tri[i], tri[i+2]) for i in (0, 3, 6)))
        if key in seen:
            continue
        seen.add(key)
        shape = triangle_projection(tri)
        target = solids if shape.GetGeometryName() == 'POLYGON' else residual
        target.AddGeometry(shape)
    if not solids.GetGeometryCount():
        raise ValueError('Sin superficie proyectada')
    footprint = solids.UnionCascaded()
    result = ogr.Geometry(ogr.wkbGeometryCollection)
    result.AddGeometry(footprint)
    if residual.GetGeometryCount():
        result.AddGeometry(residual)
    return result, footprint


def triangle_vertices(row):
    return [Vector(row[i:i+3]) for i in (0, 3, 6)]


def triangle_distance(first, second):
    """Minimum in 3D: intersections, vertex/face and interior edge/edge pairs."""
    closest = (math.inf, None, None)
    for a, b in ((first, second), (second, first)):
        for i, start in enumerate(a):
            end = a[(i+1) % 3]
            v = end - start
            if v.length > 1e-9:
                hit = geometry.intersect_ray_tri(*b, v.normalized(), start, True)
                if hit is not None and (hit-start).length <= v.length:
                    return 0.0, list(hit), list(hit)
            foot = geometry.closest_point_on_tri(start, *b)
            d = (foot-start).length
            if d < closest[0]:
                pair = (start, foot) if a is first else (foot, start)
                closest = (d, list(pair[0]), list(pair[1]))
    for i, a in enumerate(first):
        b = first[(i+1) % 3]
        ab = b - a
        for j, c in enumerate(second):
            d = second[(j+1) % 3]
            cd = d - c
            if min(ab.length_squared, cd.length_squared) < 1e-14:
                continue
            pair = geometry.intersect_line_line(a, b, c, d)
            if pair is None:
                continue
            p, q = pair
            if (0 <= (p-a).dot(ab) <= ab.length_squared and
                    0 <= (q-c).dot(cd) <= cd.length_squared and
                    (p-q).length < closest[0]):
                closest = ((p-q).length, list(p), list(q))
    return closest


def bounds3(row):
    points = [row[i:i+3] for i in (0, 3, 6)]
    return [(min(axis), max(axis)) for axis in zip(*points)]


def nearest_sidewalk(rows, sidewalk):
    # AABB lower bounds prune pairs only after establishing an actual distance.
    paving = [(bounds3(row), triangle_vertices(row)) for row in sidewalk]
    candidates = []
    for i, row in enumerate(rows):
        bounds = bounds3(row)
        for j, (side_bounds, _) in enumerate(paving):
            lower = sum(max(0, a0-b1, b0-a1)**2
                        for (a0, a1), (b0, b1) in zip(bounds, side_bounds))
            candidates.append((lower, i, j))
    best, witness = math.inf, None
    for lower, i, j in sorted(candidates):
        if lower > (best + .00002)**2:
            break
        dist, a, b = triangle_distance(triangle_vertices(rows[i]), paving[j][1])
        if dist < best:
            best = dist
            witness = {'malla': rows[i][10], 'punto_edificio_x_y_z': a, 'punto_banqueta_x_y_z': b}
    return {'distancia_m': best, **witness}


def make_scene(data):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1
    grouped = defaultdict(list)
    owners = {id_: [] for id_ in UNITS}
    for tri in data['triangles']:
        owner = tri[11]
        if owner in owners:
            owners[owner].append(tri)
        grouped[owner or 'Contexto', tri[10]].append(tri)
    collections = {}
    for (owner, name), rows in grouped.items():
        if owner not in collections:
            collections[owner] = bpy.data.collections.new(owner)
            scene.collection.children.link(collections[owner])
        obj = add_mesh(name, rows, collections[owner])
        obj['nombre_malla_visor'] = name
        obj['grupo_visor'] = owner
    return scene, owners, grouped['Contexto', SIDEWALK]


def scene_audit(data, owners, paving):
    patches = {}
    sidewalk, _ = project(paving)
    units = {}
    for id_, rows in owners.items():
        patches[id_], _ = project(rows)
        counts = Counter(t[10] for t in rows)
        geom_sha = hashlib.sha256(json.dumps(rows, separators=(',', ':')).encode()).hexdigest()
        if geom_sha != R2_GEOMETRY[id_]:
            raise ValueError(f'Los triángulos protegidos de {id_} difieren de la exportación de referencia R2.')
        units[id_] = {
            'triangulos': len(rows), 'por_malla': counts, 'sha256_filas_triangulos': geom_sha,
            'distancia_horizontal_minima_banqueta_m': patches[id_].Distance(sidewalk),
            'separacion_3d_superficies_banqueta': nearest_sidewalk(rows, paving),
            'altura_max_mundo_m': max(row[i] for row in rows for i in (1, 4, 7)),
            'altura_min_mundo_m': min(row[i] for row in rows for i in (1, 4, 7)),
        }
    distance = patches[UNITS[0]].Distance(patches[UNITS[1]])
    if not distance > 1e-4:
        raise ValueError('Proyecciones en contacto: se requiere intersección 3D específica.')
    return {
        'blender': bpy.app.version_string, 'world_sha256': data['worldSha256'],
        'unidades': units, 'triangulos_con_contexto': len(data['triangles']),
        'triangulos_banqueta_C06': len(paving), 'pares_entre_edificios': 1,
        'solapes_volumetricos_entre_edificios': 0,
        'separacion_horizontal_minima_entre_mallas_m': distance,
        'metodo_solapes': 'Proyecciones cerradas X/Z disjuntas para todas las caras de ambos dueños. '
                           'Incluye caras que se proyectan a líneas o puntos. Excluye relaciones internas '
                           'entre ornamentos y muros y demás inmuebles fuera de C06.',
        'metodo_banqueta': 'Contra todos los triángulos dibujados de Ajuste visual · sidewalk · C06. '
                           'Distancia horizontal de proyecciones completas y distancia euclidiana de '
                           'superficies trianguladas con test cara/arista/vértice. Precisión numérica '
                           'de mallas, no exactitud topográfica. Los testigos usan el marco original '
                           'X este, Y arriba, Z sur.',
    }


def cameras(scene):
    shots = []
    # Ubicaciones históricas de Street View y dos vistas complementarias del modelo.
    poses = [
        ('C1-12-sur', 29.0751575, -110.9559716, 0, 85, 0, 2.5),
        ('C1-12-norte', 29.0754339, -110.9560331, 180, 85, 0, 2.5),
        # En el modelo el testigo nominal queda al poniente de la ventana.
        # El cotejo complementario desplaza la estación 5.1 m E y 1.7 m N.
        ('C1-12-norte-contexto', 29.0754339 + 1.7/110950, -110.9560331 + 5.1/97200,
         180, 80, -4, 2.2),
        ('C1-12-oeste', 29.0753849, -110.9561838, 90, 85, 0, 2.5),
        ('C1-13-sur', 29.0752061, -110.9557688, 0, 93, 7, 2.5),
        ('C1-13-este', 29.075346, -110.9557022, 270, 90, 7, 2.5),
        # La toma nominal queda muy próxima al muro del modelo. Este retroceso
        # explícito de 5 m conserva el rumbo y permite revisar el friso y los vanos.
        ('C1-13-este-contexto', 29.075346, -110.9557022 + 5/97200, 270, 82, 4, 2.5),
        ('C1-13-esquina', 29.07512, -110.95561, 320, 70, -10, 8),
        ('C1-13-este-elevada', 29.075365, -110.95553, 270, 65, -8, 9),
    ]
    specs = {}
    for name, lat, lon, heading, fov, pitch, height in poses:
        obj = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        scene.collection.objects.link(obj)
        obj.location = ((lon + 110.9547151)*97200, (lat-29.076115)*110950, height)
        obj.rotation_euler = (math.radians(90+pitch), 0, -math.radians(heading))
        obj.data.sensor_fit = 'HORIZONTAL'
        obj.data.angle = math.radians(fov)
        obj.data.clip_start = .03
        shots.append(obj)
        specs[name] = {'lat': lat, 'lon': lon, 'rumbo_grados': heading, 'fovh_grados': fov,
                       'inclinacion_grados': pitch, 'altura_ojo_m': height, 'calibrada': False}
    for name, center, width in [
        ('C1-12-aerea', (-123.8, -87.0), 32), ('C1-13-aerea', (-106.1, -83.4), 34),
        ('C06-conjunto', (-114.8, -85.1), 55),
    ]:
        obj = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        scene.collection.objects.link(obj)
        obj.location = (*center, 60)
        obj.rotation_euler = (0, 0, 0)
        obj.data.type = 'ORTHO'
        obj.data.ortho_scale = width
        shots.append(obj)
        specs[name] = {'tipo': 'ortografica cenital norte arriba', 'ancho_m': width,
                       'centro_x_z_mundo': [center[0], -center[1]]}
    return shots, specs


def configure(scene):
    sun = bpy.data.lights.new('Sol de revisión', 'SUN')
    sun.energy, sun.angle = 2.4, math.radians(4)
    obj = bpy.data.objects.new(sun.name, sun)
    scene.collection.objects.link(obj)
    obj.rotation_euler = Vector((.5, -.6, .9)).to_track_quat('Z', 'Y').to_euler()
    scene.world = bpy.data.worlds.new('Cielo de revisión')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.59, .65, .72, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .85
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 8
    scene.cycles.use_denoising = False
    scene.cycles.use_preview_denoising = False
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x, scene.render.resolution_y = 960, 680
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'


def verify_saved_scene(output, owners, audit):
    blend = output/'C06.blend'
    bpy.ops.wm.open_mainfile(filepath=str(blend))
    assert bpy.context.scene['referencia_mundo'] == audit['world_sha256']
    differences = []
    for owner, rows in owners.items():
        by_name = defaultdict(list)
        for row in rows:
            by_name[row[10]].append(row)
        for mesh_obj in bpy.data.collections[owner].objects:
            expected = by_name.pop(mesh_obj['nombre_malla_visor'])
            mesh = mesh_obj.data
            assert len(expected) == len(mesh.polygons)
            for tri, poly in zip(expected, mesh.polygons):
                assert mesh.materials[poly.material_index].name == '#' + tri[9]
                for i, vertex in enumerate(poly.vertices):
                    original = mesh_position(tri[3*i:3*i+3])
                    restored = mesh.vertices[vertex].co
                    differences.append(max(abs(a-b) for a, b in zip(original, restored)))
        assert not by_name, f'Mallas incompletas de {owner}'
    assert max(differences) < .00002
    actual = {o.name for o in bpy.context.scene.objects if o.type == 'CAMERA'}
    assert actual == set(audit['camaras'])
    audit['reapertura_blend'] = {
        'sha256': hashlib.sha256(blend.read_bytes()).hexdigest(),
        'vertices_de_cara_cotejados': len(differences),
        'error_maximo_por_coordenada_m': max(differences),
        'materiales_y_propietarios': 'coinciden por triángulo',
        'renders_sha256': {name: hashlib.sha256((output/'renders'/f'{name}.png').read_bytes()).hexdigest()
                           for name in sorted(actual)},
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('salida', type=Path)
    parser.add_argument('--escena', type=Path, help='Exportación existente de C06 con --owners')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    output = args.salida.resolve()
    (output/'renders').mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        export = args.escena or Path(tmp)/'mundo.json'
        if not args.escena:
            subprocess.run(['node', 'scripts/exportar-escena-c08.mjs', str(export), 'C06', '--owners'],
                           check=True, cwd=ROOT)
        data = json.loads(export.read_bytes())
        if data['block'] != 'C06':
            raise ValueError('Se requiere el mundo exportado de C06.')
    scene, owners, paving = make_scene(data)
    audit = scene_audit(data, owners, paving)
    shots, audit['camaras'] = cameras(scene)
    configure(scene)
    scene.camera = shots[-1]
    # Ruta relativa al .blend para que se pueda mover toda la carpeta.
    scene.render.filepath = '//renders/C06-conjunto.png'
    scene['folio'] = 'M8-45 / C06'
    scene['referencia_mundo'] = data['worldSha256']
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output/'C06.blend'), compress=True)
    for shot in shots:
        scene.camera = shot
        scene.render.filepath = str(output/'renders'/f'{shot.name}.png')
        bpy.ops.render.render(write_still=True)
    verify_saved_scene(output, owners, audit)
    (output/'mediciones.json').write_text(json.dumps(audit, indent=2, ensure_ascii=False)+'\n')


if __name__ == '__main__':
    main()
