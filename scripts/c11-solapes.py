"""Analiza la malla del recorrido y los datos OSM locales del visor (Python 3, Shapely 2).

Uso desde la raíz: python scripts/c11-solapes.py /tmp/c11.json /tmp/solapes.json
La primera entrada se obtiene con scripts/exportar-c11-revision.mjs.
"""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

from shapely import Polygon, MultiPoint, unary_union

ROOT = Path('public/levantamiento')
OWNER = 'D1-12'
AREA_TOL = 1e-7  # m² de la malla; no es precisión de levantamiento
HEIGHT_TOL = 1e-6
# Nueve edificios vecinos y las mallas de contexto del recorte R1.
EXPECTED_NEIGHBOURS = {None: 6, 'D1-10': 4, 'D1-11': 4, 'D2-02': 4, 'D2-16': 8,
                       'D2-17': 8, 'D2-20': 12, 'D2-08': 5, 'D2-10': 8, 'D1-03': 4}



def read(path):
    return json.loads(path.read_text())


def hash_file(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def osm_audit(target):
    gross = Polygon(target.exterior)
    ways = {}
    datasets = {}
    rows = []
    for name in ['osm-context.json', 'osm-plaza-hidalgo.json']:
        path = ROOT / 'visor/data' / name
        sha = hash_file(path)
        assert sha == hash_file(ROOT / 'data' / name), 'Fuentes divergentes entre visor y mundo'
        elements = [w for w in read(path)['elements'] if w.get('tags', {}).get('building')]
        datasets[name] = {'buildingWays': len(elements), 'sha256': sha}
        for way in elements:
            assert way['type'] == 'way', 'Revisar la geometría de relación OSM antes de continuar'
            # La misma proyección que el recorrido: world.js y sector-visor.js.
            ring = [((p['lon'] + 110.9547151) * 97200, (29.076115 - p['lat']) * 110950)
                    for p in way['geometry']]
            assert ring[0] == ring[-1], way['id']
            geom = Polygon(ring)
            assert geom.is_valid and not geom.is_empty, way['id']
            if way['id'] in ways:
                assert geom.equals(ways[way['id']]), 'Mismo way con geometrías distintas'
                continue
            ways[way['id']] = geom
            rows.append({'id': way['id'], 'distance_m': target.distance(geom),
                         'overlap_m2': target.intersection(geom).area,
                         'overlapIncludingPatios_m2': gross.intersection(geom).area})
    assert [d['buildingWays'] for d in datasets.values()] == [41, 14] and len(ways) == 46, 'Catálogo OSM incompleto'
    rows.sort(key=lambda r:r['distance_m'])
    return {'sources': datasets, 'uniqueWays': len(ways), 'overlappingWays':
            [r for r in rows if r['overlapIncludingPatios_m2'] > AREA_TOL], 'nearest': rows[0]}


def interval(mesh):
    ys = [p[1] for p in mesh['vertices']]
    return min(ys), max(ys)


def projection(mesh):
    # Proyección de cada triángulo (incluye paredes, voladizos y piezas sin planta propia).
    vertices = mesh['vertices']
    polygons = []
    for face in mesh['faces']:
        tri = Polygon([(vertices[i][0], vertices[i][2]) for i in face])
        if tri.area > 1e-12:
            polygons.append(tri)
    return unary_union(polygons)


def separate_owners(meshes):
    own = [m for m in meshes if m['owner'] == OWNER]
    others = [m for m in meshes if m['owner'] != OWNER]
    assert Counter(m['owner'] for m in others) == EXPECTED_NEIGHBOURS, 'Inventario ajeno del recorte incompleto o distinto'
    assert own and all(m['faces'] for m in meshes)
    silhouettes = [projection(m) for m in own]
    footprints = unary_union(silhouettes)
    lo = min(interval(m)[0] for m in own)
    hi = max(interval(m)[1] for m in own)
    candidates = []
    context = []
    checked = Counter()
    for mesh in others:
        low, high = interval(mesh)
        owner = mesh['owner']
        checked[owner or '(entorno)'] += 1
        if min(hi, high) - max(lo, low) <= HEIGHT_TOL:
            continue
        outline = MultiPoint([(p[0], p[2]) for p in mesh['vertices']]).envelope
        if not footprints.intersects(outline):
            continue
        overlaps = footprints.intersection(projection(mesh)).area
        if overlaps <= AREA_TOL:
            continue
        row = {'owner': owner, 'name': mesh['name'], 'path': mesh['path'], 'interval_m': [low, high],
               'overlapXZ_m2': overlaps}
        (context if owner is None else candidates).append(row)
    return {'analysedOwnMeshes': len(own), 'otherMeshesByOwner': dict(checked),
            'ownHeightEnvelope_m': [lo, hi], 'ownProjectedUnion_m2': footprints.area,
            'possibleForeignSolidIntersections': candidates, 'contextIntersectionsToReview': context}


def top_interval(mesh):
    """Last vertical extrusion interval in a material group, from its actual faces."""
    verts = mesh['vertices']
    levels = sorted({round(p[1], 6) for p in verts})
    low, high = levels[-2:]
    caps = []
    for face in mesh['faces']:
        points = [verts[i] for i in face]
        if max(p[1] for p in points) < low + HEIGHT_TOL:
            continue
        ys = [p[1] for p in points]
        footprint = Polygon([(p[0], p[2]) for p in points])
        if max(ys) - min(ys) > HEIGHT_TOL:
            # If there is a slope in this band the footprint need not be constant.
            assert footprint.area < AREA_TOL, 'Cara oblicua: este intervalo no es un prisma'
        elif abs(ys[0] - high) < HEIGHT_TOL and footprint.area > AREA_TOL:
            caps.append(footprint)
    assert caps
    return low, high, unary_union(caps)


def internal_joints(meshes):
    # Sólo los tres grupos con tramos prismáticos verificables en la malla publicada.
    labels = {'cdc5b0': 'losa de cubierta',
              'e9ddb4': 'remate crema', 'e3d7ad': 'pretil'}
    groups = {}
    for m in meshes:
        if m['owner'] == OWNER and m['colors'][0] in labels:
            assert len(set(m['colors'])) == 1 and m['colors'][0] not in groups
            groups[m['colors'][0]] = top_interval(m)
    assert set(groups) == set(labels), 'Cambió el agrupamiento de materiales del 89'
    pairs = []
    for i, a in enumerate(groups):
        low_a, high_a, poly_a = groups[a]
        for b in list(groups)[i + 1:]:
            low_b, high_b, poly_b = groups[b]
            lower, upper = max(low_a, low_b), min(high_a, high_b)
            if upper <= lower + HEIGHT_TOL:
                continue
            area = poly_a.intersection(poly_b).area
            if area > AREA_TOL:
                pairs.append({'a': labels[a], 'b': labels[b], 'interval_m': [lower, upper],
                              'area_m2': area, 'volume_m3': area * (upper - lower)})
    return {'scope': 'Uniones del último tramo prismático de cubierta, remate y pretil. '
                    'Los pares no se suman: pueden solaparse entre sí. Quedan fuera los muros, uniones inferiores y piezas de reja.',
            'positivePairs': pairs}


def collider_audit(boxes):
    own = [r for r in boxes if r['owner'] == OWNER]
    others = [r for r in boxes if r['owner'] != OWNER]
    assert own and len(others) == 1007, 'Inventario de colisionadores del recorte incompleto o distinto'
    hits = []
    for i, a in enumerate(own):
        for j, b in enumerate(others):
            lengths = [min(a['max'][k], b['max'][k]) - max(a['min'][k], b['min'][k]) for k in range(3)]
            if min(lengths) > HEIGHT_TOL:
                hits.append({'i': i, 'j': j, 'foreignOwner': b['owner'], 'volume_m3':
                             lengths[0] * lengths[1] * lengths[2]})
    return {'ownCount': len(own), 'otherCountInCrop': len(others), 'intersections': hits}


def read_bin_patio(target, holes, world_hash):
    import struct
    meta = read(ROOT / 'modelo-ligero.json')
    path = ROOT / 'modelo-ligero.bin'
    digest = hash_file(path)
    version = meta['version']
    total, actual = meta['triangles'], meta['actualTriangles']
    assert digest[:12] == version, 'La huella del binario no coincide con sus metadatos'
    assert type(total) is int and type(actual) is int and 0 < actual <= total
    assert total - actual == 24, 'La capa de concepto debe conservar sus 24 caras'
    assert meta['scale'] == .05 and meta['worldSha256'] == world_hash, 'Escala o mundo incorrecto para este binario'
    raw = path.read_bytes()
    assert len(raw) == 20 * meta['triangles']
    cap = [[], []]
    spills = [0, 0]
    min_x, min_z, max_x, max_z = target.bounds
    patio = [Polygon(h) for h in holes]
    # Todos los triángulos de la escena actual, sin los 24 de la capa de propuesta.
    # A partir de 1 m sobre el suelo: detecta cualquier proyección que techaría parte del patio.
    for i, row in enumerate(struct.iter_unpack('<9hH', raw)):
        if i >= meta['actualTriangles']:
            break
        pts = [[n * meta['scale'] for n in row[j:j+3]] for j in (0,3,6)]
        if (all(p[0] < min_x for p in pts) or all(p[0] > max_x for p in pts) or
                all(p[2] < min_z for p in pts) or all(p[2] > max_z for p in pts) or
                max(p[1] for p in pts) < 1):
            continue
        # Corta exactamente en y=1, también para triángulos que cruzan la cota.
        clipped = []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            if a[1] >= 1:
                clipped.append((a[0], a[2]))
            if (a[1] < 1) != (b[1] < 1):
                t = (1 - a[1]) / (b[1] - a[1])
                clipped.append((a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])))
        if len(clipped) < 3:
            continue
        tri = Polygon(clipped)
        if not tri.area:
            continue
        for j, hole in enumerate(patio):
            part = tri.intersection(hole)
            if part.area > AREA_TOL:
                cap[j].append(part)
                spills[j] += 1
    return {'sha256': digest, 'allTriangles': meta['triangles'], 'actualTriangles': meta['actualTriangles'],
            'conceptTriangles': meta['triangles'] - meta['actualTriangles'], 'grid_m': meta['scale'],
            'projectedOverPatiosFrom1m': [{'area_m2': unary_union(c).area, 'faceCount': n,
            'areaInside5cmSetback_m2': unary_union(c).intersection(p.buffer(-.05)).area}
            for c,n,p in zip(cap, spills, patio)]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mesh', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    scene = read(args.mesh)
    world_hash = hash_file(ROOT / 'world.js')
    assert scene['worldSha256'] == world_hash, 'Mallas de otra revisión del mundo'
    plan = scene['plan']
    target = Polygon(plan['points'], plan['holes'])
    assert target.is_valid and len(plan['holes']) == 2
    result = {'owner': OWNER, 'tolerance_m': HEIGHT_TOL, 'area_tolerance_m2': AREA_TOL,
              'meshSha256': hash_file(args.mesh), 'worldSha256': scene['worldSha256'],
              'exportedBboxXZ': scene['bbox'], 'fitFootprint_m2': target.area, 'osm': osm_audit(target),
              'foreignMeshes': separate_owners(scene['meshes']), 'navigation': collider_audit(scene['colliders']),
              'internalJoints': internal_joints(scene['meshes']), 'binary': read_bin_patio(target, plan['holes'], world_hash)}
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    assert not result['osm']['overlappingWays'] and not result['foreignMeshes']['possibleForeignSolidIntersections']
    assert not result['foreignMeshes']['contextIntersectionsToReview'], 'Revisar las mallas del entorno'
    assert not result['navigation']['intersections']
    assert all(item['areaInside5cmSetback_m2'] <= AREA_TOL for item in result['binary']['projectedOverPatiosFrom1m'])


if __name__ == '__main__':
    main()
