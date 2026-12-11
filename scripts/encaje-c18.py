"""C18: áreas y distancias en metros locales desde la malla del recorrido (Shapely 2).

python scripts/encaje-c18.py mallas.json resultados/
Generar la entrada con scripts/exportar-mallas-c18.mjs desde la misma revisión.
"""
import argparse
import csv
import hashlib
import json
import struct
from itertools import combinations
from math import hypot
from pathlib import Path

from shapely import geos_version_string
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, box, mapping, shape
from shapely.ops import nearest_points, unary_union

DATA = Path(__file__).resolve().parents[1] / 'public/levantamiento'


def read(path):
    return json.loads(path.read_text())


def union_rings(items):
    return unary_union([Polygon(p['points'], p.get('holes', [])) for p in items])


def project_triangles(triangles):
    """Retener los muros verticales que se proyectan como líneas o puntos."""
    faces = []
    for t in triangles:
        coords = [(t[i], t[i + 2]) for i in (0, 3, 6)]
        face = Polygon(coords)
        faces.append(face if face.area else LineString(coords).convex_hull)
    if not faces:
        raise ValueError('Malla vacía')
    return unary_union(faces)


def projection(meshes):
    return project_triangles(t for mesh in meshes for t in mesh['triangles'])


def lightweight_projections(attribution_file, ids):
    attribution = read(attribution_file)
    meta = read(DATA / 'modelo-ligero.json')
    payload = (DATA / 'modelo-ligero.bin').read_bytes()
    version = hashlib.sha256(payload).hexdigest()
    packed_face = struct.Struct('<9hH')
    if (version[:12] != meta['version'] or meta['version'] != attribution['version']
            or len(payload) != meta['triangles'] * packed_face.size):
        raise ValueError('Metadatos o atribución ajenos al binario ligero de esta revisión')
    triangles = {key: [] for key in ids}
    for span in attribution['spans']:
        if span['id'] not in triangles:
            continue
        start, stop = span['first'], span['first'] + span['count']
        if not 0 <= start < stop <= meta['actualTriangles']:
            raise ValueError(f'Intervalo de caras inválido: {span}')
        for index in range(start, stop):
            record = packed_face.unpack_from(payload, index * packed_face.size)
            triangles[span['id']].append([v * meta['scale'] for v in record[:9]])
    return {key: project_triangles(faces) for key, faces in triangles.items()}, version


def cross_blocks(plans, detailed, lightweight, blocks, own_inegi, other_inegi, output):
    """Cruzar las plantas y la proyección de las dos mallas contra los límites de origen."""
    neighbors = {key: union_rings(rings) for key, rings in blocks.items() if key != 'C18'}
    if len(neighbors) != 32 or 'C17' not in neighbors:
        raise ValueError('Se requieren los 32 contornos visuales ajenos a C18')
    ids = list(plans)
    modes = {'planta': plans, 'detallada': detailed}
    if lightweight:
        modes['ligera'] = lightweight

    def measure(values, neighbor):
        return {f'{mode}_{unit}': value for mode, g in values.items() for unit, value in (
            ('m2', g.intersection(neighbor).area), ('separacion_m', g.distance(neighbor)))}

    rows = []
    for key in ids:
        values = {mode: geometries[key] for mode, geometries in modes.items()}
        rows.extend({'id': key, 'cuadra': block, **measure(values, g)}
                    for block, g in neighbors.items())
    target = {mode: geometries['D3-11'] for mode, geometries in modes.items()}
    by_c17 = next(r for r in rows if r['id'] == 'D3-11' and r['cuadra'] == 'C17')
    all_target_rows = [r for r in rows if r['id'] == 'D3-11']
    inegi_c17 = other_inegi['2603000013371061']
    inegi = {code: measure(target, g) for code, g in other_inegi.items()}
    inegi_own = {mode: {'dentro_m2': g.intersection(own_inegi).area,
                        'fuera_m2': g.difference(own_inegi).area,
                        'total_m2': g.area} for mode, g in target.items()}
    modes_overlap = {mode: sum(r[f'{mode}_m2'] > 0 for r in rows) for mode in modes}
    target_clear = all(row[f'{mode}_separacion_m'] > 0 for mode in modes for row in all_target_rows)
    target_inegi_clear = all(inegi['2603000013371061'][f'{mode}_separacion_m'] > 0 for mode in modes)
    output.mkdir(parents=True, exist_ok=True)
    for name, data in [('cruces-cuadras', rows), ('cruces-inegi-135', [
            {'cvegeo': code, **values} for code, values in inegi.items()])]:
        with (output / f'{name}.csv').open('w', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=list(data[0]), lineterminator="\n")
            writer.writeheader()
            writer.writerows(data)
    shapes = {**target, 'c17_visual': neighbors['C17'], 'c17_inegi': inegi_c17,
              'c18_inegi': own_inegi, 'c18_visual': union_rings(blocks['C18'])}
    (output / 'geometrias-135-XZ.json').write_text(json.dumps({
        key: mapping(geom) for key, geom in shapes.items()}, ensure_ascii=False) + '\n')
    return {'cuadras_ajenas': len(neighbors), 'pares_edificio_cuadra': len(rows),
            'cruces_por_modo_en_21_edificios': modes_overlap,
            '135_todas_las_cuadras_con_separacion_positiva': target_clear,
            '135_con_C17_visual': by_c17,
            '135_con_C17_INEGI_2603000013371061': inegi['2603000013371061'],
            '135_encaje_propio_INEGI_2603000013371069': inegi_own,
            '135_fuera_de_C17_INEGI': target_inegi_clear}


def nearest(a, b):
    return [[round(x, 8) for x in p.coords[0]] for p in nearest_points(a, b)]


def distance_to_level(meshes, pavement, level):
    """Encerrar el mínimo 3D entre cotas demostrables, sin muestrear la banqueta.

    Cota inferior por triángulo: distancia horizontal de toda su proyección y
    distancia vertical de todo su intervalo Y. Cota superior: puntos que sí
    existen en la malla (vértices o corte horizontal al nivel de la banqueta).
    """
    lower = upper = float('inf')
    overlap_elevations = []
    for mesh in meshes:
        for t in mesh['triangles']:
            points = [t[i:i+3] for i in (0, 3, 6)]
            lo, hi = min(t[1:9:3]), max(t[1:9:3])
            projected = Polygon([(x, z) for x, _, z in points]).convex_hull
            horizontal = projected.distance(pavement)
            if horizontal == 0:
                overlap_elevations.extend((lo, hi))
            floor = hypot(horizontal, max(lo - level, level - hi, 0))
            lower = min(lower, floor)
            if floor >= upper:
                continue
            if hi == lo:
                upper = min(upper, floor)  # El triángulo es horizontal.
                continue
            plane_cut = []
            for i, (x, y, z) in enumerate(points):
                upper = min(upper, hypot(Point(x, z).distance(pavement), y - level))
                xx, yy, zz = points[(i + 1) % 3]
                if y == level:
                    plane_cut.append((x, z))
                if (y - level) * (yy - level) < 0:
                    f = (level - y) / (yy - y)
                    plane_cut.append((x + f * (xx - x), z + f * (zz - z)))
            if len(plane_cut) > 1:
                upper = min(upper, LineString(plane_cut).distance(pavement))
    yrange = [min(overlap_elevations), max(overlap_elevations)] if overlap_elevations else None
    return lower, upper, yrange


def check_units(rows):
    expected = [f'C3-{i:02}' for i in range(4, 10)] + [f'D3-{i:02}' for i in range(1, 16)]
    if [b['id'] for b in rows] != expected:
        raise ValueError('No coinciden los propietarios de las 21 plantas C18')


def audit(scene_file, output, attribution=None):
    scene = read(scene_file)
    units = scene['buildings']
    check_units(units)
    fit = read(DATA / 'ajuste-visual/cuadras.json')
    assigned = {b['buildingId']: b for b in read(DATA / 'cuadras/asignaciones.json')['assignments']}
    surfaces = {s['id']: s for s in fit['surfaces']}
    block = union_rings(fit['independentBlockBoundaries']['C18'])
    # Sur del frente de Sufragio y fondo de la franja de Felipe Salido.
    # Sólo borde del polígono montado sobre la aérea; no son cambios de pendiente.
    ridge_ring = fit['independentBlockBoundaries']['C18'][0]['points']
    if ridge_ring[2] != [176.78545, 64.69488] or ridge_ring[7] != [164.70432, 211.59018]:
        raise ValueError('Cambió la numeración del borde oriental; volver a cotejar con la aérea')
    hillside_edges = {i: LineString(ridge_ring[i:i + 2]) for i in range(2, 7)}
    hillside = unary_union(list(hillside_edges.values()))
    inegi = shape(scene['inegi']['geometry'])
    # Misma conversión lon/lat a X,Z que scripts/generar-ajuste-visual.py.
    neighbors = {}
    for f in read(DATA / 'cuadras/manzanas-inegi.geojson')['features']:
        code = f['properties']['cvegeo']
        if code != scene['inegi']['cvegeo']:
            poly = shape(f['geometry'])
            # Trasladar al origen antes de multiplicar, como en la fórmula fuente.
            local = affine_transform(poly, [1, 0, 0, 1, 110.9547151, -29.076115])
            neighbors[code] = affine_transform(local, [97200, 0, 0, -110950, 0, 0])
    road_plan = union_rings(surfaces['vial']['polygons'])
    sidewalk_plan = union_rings(scene['sidewalkPlan']['polygons'])
    sidewalk_mesh = projection(scene['sidewalk'])
    road_meshes = [m for m in scene['context']['meshes'] if m['name'] == 'Ajuste visual · road · vial']
    road_mesh = projection(road_meshes)
    levels = {t[i] for m in scene['sidewalk'] for t in m['triangles'] for i in (1, 4, 7)}
    if len(levels) != 1:
        raise ValueError('La banqueta dejó de ser una superficie horizontal')
    level = levels.pop()

    buildings, plans, projections = [], {}, {}
    for number, u in enumerate(units, start=119):
        key = u['id']
        plan = Polygon(u['points'], u['holes'])
        if not plan.is_valid or plan.area == 0 or not u['colliders']:
            raise ValueError(f'Planta o colisión inválida: {key}')
        colliders = unary_union([box(c['min'][0], c['min'][2], c['max'][0], c['max'][2])
                                 for c in u['colliders']])
        mesh = projection(u['meshes'])
        plans[key] = plan
        projections[key] = mesh
        history = assigned[key]
        other = {code: plan.intersection(g).area for code, g in neighbors.items() if g.intersects(plan)}
        other = {code: a for code, a in other.items() if a > 0}
        inside = plan.intersection(inegi).area
        lower, upper, yrange = distance_to_level(u['meshes'], sidewalk_mesh, level)
        b = {
            'dist_3d_malla_banqueta_cota_inferior_m': lower,
            'dist_3d_malla_banqueta_cota_superior_m': upper,
            'rango_y_triangulos_sobre_banqueta_m': yrange,
            'numero': number, 'id': key, 'area_planta_m2': plan.area,
            'planta_dentro_inegi_m2': inside, 'planta_fuera_inegi_m2': plan.difference(inegi).area,
            'porcentaje_inegi_hoy': inside / plan.area * 100,
            'porcentaje_inegi_inventario': history['overlapRatio'] * 100,
            'planta_fuera_contorno_visual_m2': plan.difference(block).area,
            'malla_fuera_contorno_visual_m2': mesh.difference(block).area,
            'dist_planta_banqueta_m': plan.distance(sidewalk_plan),
            'dist_malla_banqueta_m': mesh.distance(sidewalk_mesh),
            'dist_colision_banqueta_m': colliders.distance(sidewalk_mesh),
            'malla_sobre_banqueta_m2': mesh.intersection(sidewalk_mesh).area,
            'colision_sobre_banqueta_m2': colliders.intersection(sidewalk_mesh).area,
            'dist_malla_calzada_m': mesh.distance(road_mesh),
            'malla_sobre_calzada_m2': mesh.intersection(road_mesh).area,
            'colision_sobre_calzada_m2': colliders.intersection(road_mesh).area,
            'plan_sobre_calzada_m2': plan.intersection(road_plan).area,
            'area_proyectada_malla_m2': mesh.area,
            'dist_planta_limite_visual_m': plan.distance(block.boundary),
            'dist_malla_limite_visual_m': mesh.distance(block.boundary),
            'dist_planta_borde_visual_cerro_m': plan.distance(hillside),
            'dist_malla_borde_visual_cerro_m': mesh.distance(hillside),
            'interseccion_otras_manzanas_m2': other,
            'puntos_mas_proximos_banqueta_xz_m': nearest(mesh, sidewalk_mesh),
        }
        buildings.append(b)
    corner = next(u for u in units if u['id'] == 'C3-09')
    awning_meshes = [m for m in corner['meshes'] if m['name'] == 'Paramento · marquesina inclinada']
    awning = projection(awning_meshes)
    heights = [t[i] for m in awning_meshes for t in m['triangles'] for i in (1, 4, 7)]
    awning_report = {
        'area_proyectada_m2': awning.area, 'sobre_banqueta_m2': awning.intersection(sidewalk_mesh).area,
        'sobre_calzada_m2': awning.intersection(road_mesh).area,
        'fuera_franja_visual_m2': awning.difference(block).area,
        'distancia_xz_calzada_m': awning.distance(road_mesh), 'rango_y_m': [min(heights), max(heights)],
        'holgura_vertical_min_garantizada_m': min(heights) - level,
    }
    pairs = []
    for a, b in combinations(projections, 2):
        first, second = projections[a], projections[b]
        pairs.append({'a': a, 'b': b, 'distancia_xz_m': first.distance(second),
                      'area_comun_xz_m2': first.intersection(second).area})
    # Disjoint positive-gap projections prove disjoint 3D solids regardless of height.
    # An intersecting projection alone does not prove a 3D collision.
    distinct = [p for p in pairs if p['distancia_xz_m'] > 0]
    lightweight, lite_hash = lightweight_projections(attribution, plans) if attribution else ({}, None)
    crossings = cross_blocks(plans, projections, lightweight, fit['independentBlockBoundaries'],
                             inegi, neighbors, output)
    summary = {
        'metodo': 'Unión vectorial GEOS de todos los triángulos visibles en XZ (incluidas aristas verticales). '
                  'Una distancia XZ positiva prueba separación de sólidos a cualquier altura. '
                  'El polígono INEGI y el contorno visual son referencias planimétricas.',
        'marquesina_124': awning_report,
        'borde_visual_cerro': [
            {'arista_C18_L01_base_cero': i, 'extremos_xz': list(line.coords),
             'id_malla_mas_proxima': min(projections, key=lambda k: projections[k].distance(line)),
             'distancia_xz_m': min(p.distance(line) for p in projections.values())}
            for i, line in hillside_edges.items()],
        'cruces_cuadras': crossings, 'sha256_modelo_ligero_bin': lite_hash,
        'GEOS': geos_version_string, 'sha256_mallas': hashlib.sha256(scene_file.read_bytes()).hexdigest(),
        'total_pares': len(pairs), 'pares_separados_con_distancia_positiva': len(distinct),
        'par_mas_proximo': min(pairs, key=lambda p: p['distancia_xz_m']),
        'banqueta_poligonos_abiertos': len(scene['sidewalkPlan']['polygons']),
        'banqueta_anillos_interiores': sum(len(p.get('holes', [])) for p in scene['sidewalkPlan']['polygons']),
        'banqueta_area_plan_m2': sidewalk_plan.area, 'banqueta_area_malla_m2': sidewalk_mesh.area,
        'banqueta_diferencia_simetrica_plan_malla_m2': sidewalk_plan.symmetric_difference(sidewalk_mesh).area,
        'minimos_m': {k: min(buildings, key=lambda u: u[k])[k] for k in
                      ('dist_planta_banqueta_m', 'dist_malla_banqueta_m', 'dist_colision_banqueta_m',
                       'dist_malla_calzada_m')},
        'nivel_banqueta_y_m': level,
        'pares_edificio_banqueta_con_separacion_3d': sum(
            u['dist_3d_malla_banqueta_cota_inferior_m'] > 0 for u in buildings),
        'intervalo_minimo_3d_malla_banqueta_m': [
            min(u['dist_3d_malla_banqueta_cota_inferior_m'] for u in buildings),
            min(u['dist_3d_malla_banqueta_cota_superior_m'] for u in buildings)],
        'inegi': scene['inegi']['cvegeo'], 'manzanas_comparadas_con_C18': len(neighbors),
        'edificios': buildings, 'pares': pairs,
    }
    output.mkdir(parents=True, exist_ok=True)
    (output / 'encaje.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n')
    for name, rows in [('edificios', buildings), ('pares', pairs)]:
        keys = [k for k, v in rows[0].items() if not isinstance(v, (dict, list)) and v is not None]
        with (output / f'{name}.csv').open('w', newline='') as f:
            w = csv.DictWriter(f, fieldnames=keys, extrasaction='ignore')
            w.writeheader()
            w.writerows(rows)
    print(json.dumps({k: v for k, v in summary.items() if k not in ('edificios', 'pares')}, ensure_ascii=False))
    if not (crossings['135_todas_las_cuadras_con_separacion_positiva']
            and crossings['135_fuera_de_C17_INEGI']):
        raise ValueError('135/D3-11 requiere separación positiva frente a las 32 cuadras y C17 INEGI')
    if len(distinct) != len(pairs):
        raise ValueError('Hay pares sin separación horizontal probada: revisar en 3D')
    if any(b['dist_3d_malla_banqueta_cota_inferior_m'] <= 0 for b in buildings):
        raise ValueError('Hay contacto posible con la banqueta: revisar las mallas')
    for column in ('malla_fuera_contorno_visual_m2', 'malla_sobre_calzada_m2',
                   'colision_sobre_banqueta_m2', 'colision_sobre_calzada_m2'):
        if any(b[column] > 1e-8 for b in buildings):
            raise ValueError(f'{column}: revisar los edificios fuera de tolerancia numérica')



if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mallas', type=Path)
    parser.add_argument('directorio', type=Path)
    parser.add_argument('--atribucion', type=Path, help='Intervalos por edificio del modelo-ligero.bin servido')
    args = parser.parse_args()
    audit(args.mallas, args.directorio, args.atribucion)
