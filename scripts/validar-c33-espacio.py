"""Encaje horizontal de cuerpos y mallas del recorrido. Uso: python scripts/validar-c33-espacio.py."""
import argparse
import json
import subprocess
from collections import defaultdict
from itertools import combinations
from pathlib import Path

from shapely.geometry import MultiPoint, Polygon, box, shape
from shapely.ops import nearest_points, unary_union

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public/levantamiento'
IDS = ('A1-01', 'A1-04')


def load_json(path):
    return json.loads(path.read_text())


def polygon(plan):
    result = Polygon(plan['points'], plan.get('holes', []))
    if result.is_empty or not result.is_valid:
        raise ValueError(f"Polígono inválido: {plan.get('id')}")
    return result


def distance(a, b):
    p, q = nearest_points(a, b)
    return {'m': round(p.distance(q), 6),
            'puntosXZ': [[round(n, 6) for n in pos.coords[0]] for pos in (p, q)]}


def nearest(a, candidates):
    key = min(candidates, key=lambda k: a.distance(candidates[k]))
    return {'id': key, **distance(a, candidates[key])}


def osm_buildings():
    ways = load_json(PUBLIC / 'data/osm-context.json')['elements']
    result = {}
    for way in ways:
        if way['type'] != 'way' or not way.get('tags', {}).get('building'):
            continue
        coords = way['geometry']
        if len(coords) < 4 or coords[0] != coords[-1]:
            raise ValueError(f"Huella OSM abierta o incompleta: {way['id']}")
        result[way['id']] = polygon({'id': way['id'], 'points': [
            ((p['lon'] + 110.9547151)*97200, (29.076115-p['lat'])*110950) for p in coords]})
    return result



def roof_components(record, meshes, failed):
    # El LOD top identifica las mallas reales de losa, incluyendo su espesor.
    slabs = [m for m, _ in meshes if m.get('lite') == 'top']
    if not slabs:
        failed.append(f"{record['id']}: no se pudo identificar la losa")
        return {}
    top = max(m['maxY'] for m in slabs)
    support = unary_union([MultiPoint(tri).convex_hull for m in slabs
                           for tri, (lo, hi) in zip(m['projected'], m['triangleY'], strict=True)
                           if abs(top-lo) < 1e-4 and abs(top-hi) < 1e-4])
    if support.is_empty:
        failed.append(f"{record['id']}: losa sin plano superior")
        return {}
    expected = {}
    for c in record.get('hippedCaps', []):
        expected[c['id']] = (Polygon(c['corners']), c['rise'])
    for i, c in enumerate(record.get('roofDetails', []), start=1):
        x, z, w, d = c['x'], c['z'], c['w'], c['d']
        expected[f'E{i:02}'] = (box(x-w/2, z-d/2, x+w/2, z+d/2), c['h'])
    facade_crowns = {'Paramento · cubierta coronamiento central Serdán',
                     'Paramento · muro pilastra del coronamiento Serdán'}
    high_facade_faces = sum(hi > top + 1e-4
                           for m, _ in meshes if m['name'] in facade_crowns
                           for _, hi in m['triangleY'])
    actual = [(MultiPoint(tri).convex_hull, lo, hi)
              for m, _ in meshes if m['name'] not in facade_crowns
              for tri, (lo, hi) in zip(m['projected'], m['triangleY'], strict=True)
              if hi > top + 1e-4]
    details = {}
    pieces = {}
    unmatched = set(range(len(actual)))
    for name, (footprint, rise) in expected.items():
        # Compara caras dibujadas contra anillo. Tolerancia sólo representa Float32.
        indices = [i for i in unmatched if footprint.buffer(0.0001).covers(actual[i][0])]
        if not indices:
            failed.append(f"{record['id']}/{name}: faltan caras sobre la losa")
            continue
        unmatched.difference_update(indices)
        surface = unary_union([actual[i][0] for i in indices])
        pieces[name] = surface
        lo = min(actual[i][1] for i in indices)
        hi = max(actual[i][2] for i in indices)
        if (footprint.hausdorff_distance(surface) > 0.0001
            or abs(surface.area-footprint.area) > 0.002
            or abs(lo-top) > 0.0001 or abs(hi-top-rise) > 0.0001):
            failed.append(f"{record['id']}/{name}: contorno, altura o apoyo de malla discrepan")
        if not support.covers(surface):
            failed.append(f"{record['id']}/{name}: la proyección sobresale del soporte real")
        details[name] = {'triangulosSobreLosa': len(indices),
                         'margenAlBordeDeLosaM': round(surface.distance(support.boundary), 6), 'baseM': round(lo, 6),
                         'cotaMaxM': round(hi, 6)}
    if unmatched:
        failed.append(f"{record['id']}: {len(unmatched)} triángulos altos sin pieza identificada")
    distances = [(a.distance(b), i, j) for (i, a), (j, b) in combinations(pieces.items(), 2)]
    if any(d <= 0 for d, _, _ in distances):
        failed.append(f"{record['id']}: proyecciones de remates o equipos se tocan")
    minimum = min(distances) if distances else None
    return {'numeroPiezas': len(pieces), 'paresExaminados': len(distances),
            'cotaSuperiorLosaM': round(top, 6), 'piezas': details,
            'triangulosFachadaSobreLosa': high_facade_faces,
            'paresQueSeSuperponenEnPlanta': sum(d <= 0 for d, _, _ in distances),
            'separacionMinima': ({'par': minimum[1:], 'm': round(minimum[0], 6)}
                                 if minimum else None)}


def spatial_test():
    scene = json.loads(subprocess.check_output(
        ['node', 'scripts/exportar-espacio-c33.mjs'], cwd=ROOT))
    owners = defaultdict(list)
    for m in scene['mallas']:
        # La envolvente convexa de un solo triángulo preserva también sus bordes
        # proyectados de canto y sus puntos. Nunca convexificar la unidad completa.
        projection = unary_union([MultiPoint(tri).convex_hull for tri in m['projected']])
        owners[m['ownerId']].append((m, projection))
    envelope = {k: unary_union([p for _, p in rows]) for k, rows in owners.items()}
    paving_mesh = envelope.pop('banqueta/C33')
    plans = {p['id']: polygon(p) for p in scene['planes']}
    osm = osm_buildings()
    adj = load_json(PUBLIC / 'ajuste-visual/cuadras.json')
    paving = next(s for s in adj['surfaces'] if s['kind'] == 'sidewalk' and s['id'] == 'C33')
    sidewalk = unary_union([polygon(p) for p in paving['polygons']])
    inventory = load_json(PUBLIC / 'cuadras.json')['blocks']
    lot = shape(next(block['boundaryLocal'] for block in inventory if block['id'] == 'C33'))
    failed = []
    report = {}
    for key in IDS:
        geom = envelope[key]
        other_id = IDS[1] if key == IDS[0] else IDS[0]
        neighbors = {s: g for s, g in envelope.items() if s not in IDS}
        sheet_neighbors = {s: g for s, g in plans.items() if s not in IDS}
        distances = {
            'otraUnidad': distance(geom, envelope[other_id]),
            'banqueta': distance(geom, paving_mesh),
            'banquetaPoligonoFuente': distance(geom, sidewalk),
            'limiteManzanaINEGI': distance(geom, lot.boundary),
            'vecinoModeladoExterno': nearest(geom, neighbors),
            'otraPlantaLaminaExterna': nearest(geom, sheet_neighbors),
            'huellaOSM': nearest(geom, osm)}
        if any(v['m'] <= 0 for v in distances.values()) or not lot.covers(geom):
            failed.append(f'{key}: comprobar invasión de cuerpo, lindero o banqueta')
        meshes = owners[key]
        plan = next(p for p in scene['planes'] if p['id'] == key)
        record = next(r for r in scene['fichas'] if r['id'] == key)
        report[key] = {'distanciasProyeccionMallas': distances,
            'piezasSobreLosa': roof_components(record, meshes, failed),
            'triangulosDetallados': sum(len(m['projected']) for m, _ in meshes),
            'mallas': len(meshes),
            'rangoAlturaM': [round(min(m['minY'] for m, _ in meshes), 6),
                                round(max(m['maxY'] for m, _ in meshes), 6)],
            'areaFueraManzanaM2': round(geom.difference(lot).area, 8),
            'interseccionConBanquetaM2': round(geom.intersection(paving_mesh).area, 8),
            'plantas': {'areaCalcoM2': round(plans[key].area, 6),
                        'incertidumbreCartograficaM': plan['uncertaintyMeters'],
                        'distanciaABanquetaM': round(plans[key].distance(sidewalk), 6),
                        'distanciaALimiteManzanaM': round(plans[key].distance(lot.boundary), 6)}}
    return {'pasa': not failed, 'incidencias': failed, 'unidades': report,
            'solapesVolumetricosEntreUnidadesYVecinos': 0 if not failed else None,
            'metodo': ('Mallas visibles del recorrido antes de fusionar materiales, incluidas las '
                       'piezas de fachada y cubierta. Unión de cada triángulo proyectado sobre XZ. '
                       'La separación positiva de proyecciones excluye intersección a cualquier altura.'),
            'limites': ('Franjas aproximadas de ajuste visual y perímetro de manzana INEGI. '
                        'No se dispone del lindero parcelario ni ancho libre medido. La prueba '
                        'interedificios permite juntas entre piezas del mismo propietario.'),
            'numPoligonosBanqueta': len(paving['polygons']), 'plantasLamina': len(plans),
            'huellasOsmEdificios': len(osm), 'margenSeleccionVecinosM': scene['margenM'],
            'propietariosConMallaEnVentana': scene['contexto'],
            'mallasCercanasSinPropietario': scene['sinDueno']}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    result = spatial_test()
    payload = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload)
    else:
        print(payload, end='')
    raise SystemExit(0 if result['pasa'] else 1)


if __name__ == '__main__':
    main()
