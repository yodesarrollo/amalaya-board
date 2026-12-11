"""Comprueba plantas, suelo y huellas de contexto C12. Requiere Shapely 2 y Pillow."""
import argparse
import hashlib
import json
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Polygon, shape
from shapely.ops import unary_union

DATA = Path(__file__).resolve().parents[1] / 'public/levantamiento'
UNITS = ('D1-03', 'D1-04')


def load(path):
    return json.loads((DATA / path).read_text())


def export_value(path, name):
    text = (DATA / path).read_text()
    prefix = 'export const ' + name + ' = '
    if not text.startswith(prefix):
        raise ValueError(f'Formato inesperado en {path}')
    return json.loads(text[len(prefix):].strip().removesuffix(';'))


def union(parts):
    return unary_union([Polygon(part['points'], part['holes']) for part in parts])


def local(lon, lat):
    return ((lon + 110.9547151) * 97200, (29.076115 - lat) * 110950)


def osm_footprints():
    ways = {}
    for name in ('osm-context.json', 'osm-plaza-hidalgo.json'):
        assert (DATA / 'data' / name).read_bytes() == (DATA / 'visor/data' / name).read_bytes()
        for obj in load('data/' + name)['elements']:
            if not obj.get('tags', {}).get('building'):
                continue
            assert obj['type'] == 'way'
            vertices = [local(node['lon'], node['lat']) for node in obj['geometry']]
            assert vertices[0] == vertices[-1]
            geom = Polygon(vertices)
            if obj['id'] in ways:
                assert ways[obj['id']].equals(geom)
            ways[obj['id']] = geom
    return ways


def check_inventory(fitted):
    # El exportador canónico combina las plantas ajustadas y las proyecciones
    # de triángulos de los propietarios que no proceden de sheet-plan-data.js.
    repo = DATA.parents[1]
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp) / 'huellas.json'
        subprocess.run(['node', '--max-old-space-size=520', 'scripts/exportar-huellas-inventario.mjs', str(target)],
                       cwd=repo, check=True)
        inventory = json.loads(target.read_text())
    assert inventory['worldSha256'] == hashlib.sha256((DATA/'world.js').read_bytes()).hexdigest()
    footprints = {p['id']: Polygon(p['points'], p['holes']) for p in inventory['plans']}
    for entry in inventory['entries']:
        assert entry['id'] not in footprints
        footprints[entry['id']] = unary_union([Polygon(triangle) for triangle in entry['triangles']])
    expected = {a['buildingId'] for a in load('cuadras/asignaciones.json')['assignments']}
    assert set(footprints) == expected and all(not p.is_empty for p in footprints.values())
    results = {'world_sha256': inventory['worldSha256'], 'total_plantas': len(footprints)}
    for key, p in fitted.items():
        assert footprints[key].equals(p)
        neighbors = {unit: g for unit, g in footprints.items() if unit != key}
        nearest = min(neighbors, key=lambda unit: neighbors[unit].distance(p))
        overlaps = {unit: p.intersection(g).area for unit, g in neighbors.items() if p.intersects(g)}
        assert all(area < 1e-8 for area in overlaps.values())
        results[key] = {'plantas_contrastadas': len(neighbors), 'solape_m2': round(sum(overlaps.values()), 6),
                        'vecino_mas_cercano': nearest, 'distancia_m': round(p.distance(neighbors[nearest]), 6)}
    return results


def render_plan(path, reference, original, fitted, boundary, inegi):
    def pixel(x, z):
        lon, lat = -110.9547151 + x / 97200, 29.076115 - z / 110950
        n = 2 ** reference['tileZoom']
        return (((lon + 180) / 360 * n - reference['tileBounds'][0]) * 256,
                ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - reference['tileBounds'][1]) * 256)

    a, b = pixel(-202, 106), pixel(-119, 231)
    bounds = tuple(round(v) for v in (*a, *b))
    raw = Image.open(DATA / 'calco/referencia.webp').convert('RGB').crop(bounds)
    size = (int(raw.width * 1.5), int(raw.height * 1.5))
    source = raw.resize(size, Image.Resampling.LANCZOS)
    sheet = Image.new('RGB', (size[0] * 2 + 18, size[1] + 118), '#16272a')
    title = ImageFont.truetype('DejaVuSans.ttf', 19)
    body = ImageFont.truetype('DejaVuSans.ttf', 15)

    def line(draw, ring, color, width):
        if hasattr(ring, 'geoms'):
            for segment in ring.geoms:
                line(draw, segment, color, width)
            return
        pts = []
        for x, z in ring.coords:
            u, v = pixel(x, z)
            pts.append(((u - bounds[0]) * size[0] / raw.width, (v - bounds[1]) * size[1] / raw.height))
        draw.line(pts, fill=color, width=width, joint='curve')

    for i, (plans, name) in enumerate(((original, 'Hoja original'), (fitted, 'Huellas efectivas del visor'))):
        panel = source.copy()
        draw = ImageDraw.Draw(panel)
        line(draw, inegi.boundary, '#ff87dc', 2)
        line(draw, boundary.boundary, '#53c9ff', 2)
        for key, plan in plans.items():
            line(draw, plan.exterior, '#fff36c', 3)
            x, y = pixel(plan.centroid.x, plan.centroid.y)
            draw.text(((x - bounds[0]) * size[0] / raw.width, (y - bounds[1]) * size[1] / raw.height),
                      key, fill='white', stroke_width=2, stroke_fill='black', font=body, anchor='mm')
        offset = i * (size[0] + 18)
        sheet.paste(panel, (offset, 38))
        ImageDraw.Draw(sheet).text((offset + 8, 8), name, font=title, fill='white')
    draw = ImageDraw.Draw(sheet)
    for x, label, shade in ((10, 'Huella', '#fff36c'), (155, 'Suelo ajustado', '#53c9ff'), (391, 'Manzana INEGI', '#ff87dc')):
        draw.line((x, size[1]+58, x+30, size[1]+58), fill=shade, width=3)
        draw.text((x+36, size[1]+46), label, font=body, fill='white')
    draw.text((10, size[1]+84), 'C12 · Norte arriba · Esri / Vantor (enero 2024) · ajuste visual, sin deslinde de propiedad', font=body, fill='white')
    sheet.save(path, quality=90)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destino', type=Path)
    out = parser.parse_args().destino
    out.mkdir(exist_ok=True, parents=True)
    fit = load('ajuste-visual/cuadras.json')
    runtime = export_value('ajuste-visual-data.js', 'VISUAL_FIT')
    sheet = export_value('sheet-plan-data.js', 'SHEET_PLANS')
    original = {p['id']: Polygon(p['points'], p['holes']) for p in sheet if p['id'] in UNITS}
    correction = next(c for c in fit['planCorrections'] if c['id'] == 'D1-03')
    active = next(c for c in runtime['planCorrections'] if c['id'] == 'D1-03')
    assert correction['points'] == active['points']
    fitted = {**original, 'D1-03': Polygon(correction['points'], correction['holes'])}
    boundary = union(fit['independentBlockBoundaries']['C12'])
    surfaces = {s['id']: union(s['polygons']) for s in fit['surfaces'] if s['id'] in ('vial', 'C12')}
    blocks = {b['id']: shape(b['boundaryLocal']) for b in load('cuadras.json')['blocks']}
    ways = osm_footprints()
    report = {'unidades': 'metros y m² en x este / z sur del visor',
              'fecha_base_osm': load('data/osm-context.json')['osm3s']['timestamp_osm_base'],
              'numero_huellas_osm_unicas_en_ambas_capturas': len(ways),
              'referencia_aerea_sha256': hashlib.sha256((DATA / 'calco/referencia.webp').read_bytes()).hexdigest(),
              'alcance': 'Distancias planimétricas del modelo desde las plantas; guarnición y propiedad sin levantamiento. El contraste OSM abarca los dos extractos del repositorio.',
              'unidades_c12': {}}
    assert report['referencia_aerea_sha256'] == fit['reference']['imageSha256']
    for key in UNITS:
        p = fitted[key]
        nearest = min(ways, key=lambda way: ways[way].distance(p))
        def inegi_fraction(plan):
            return {name: round(100 * plan.intersection(block).area / plan.area, 6)
                    for name, block in blocks.items() if plan.intersection(block).area > 1e-7}
        row = {'planta_original_m2': round(original[key].area, 6), 'planta_vigente_m2': round(p.area, 6),
               'anclajes_vigentes': list(p.exterior.coords)[:-1],
               'pct_inegi_original': inegi_fraction(original[key]), 'pct_inegi_vigente': inegi_fraction(p),
               'fuera_suelo_ajustado_m2': round(p.difference(boundary).area, 6),
               'fuera_inegi_c12_m2': round(p.difference(blocks['C12']).area, 6),
               'a_banqueta_m': round(p.distance(surfaces['C12']), 6),
               'a_calzada_m': round(p.distance(surfaces['vial']), 6),
               'solape_banqueta_m2': round(p.intersection(surfaces['C12']).area, 6),
               'solape_calzada_m2': round(p.intersection(surfaces['vial']).area, 6),
               'way_osm_mas_cercano': nearest, 'a_esa_huella_osm_m': round(p.distance(ways[nearest]), 6)}
        assert boundary.covers(p) and p.disjoint(surfaces['vial']) and p.disjoint(surfaces['C12'])
        assert set(row['pct_inegi_vigente']) == {'C12'} and row['a_esa_huella_osm_m'] > 0
        report['unidades_c12'][key] = row
    report['inventario_efectivo'] = check_inventory(fitted)
    report['interpretacion'] = {
        'D1-03': 'El ajuste existente excluye la sombra al noroeste de la cubierta. Los seis anclajes se conservan. La intersección con C05 pasó de 12.75% a cero.',
        'D1-04': 'La cubierta clara de Esri aparece unos 4–5 m al este de la planta de suelo del visor. Las vistas norte y oeste muestran el muro junto a la banqueta arbolada. Se conservan los cuatro anclajes auditados hasta disponer de un punto de control en suelo.',
    }
    a, b = (fitted[key] for key in UNITS)
    report['distancia_entre_plantas_m'] = round(a.distance(b), 6)
    report['solape_entre_plantas_m2'] = round(a.intersection(b).area, 6)
    assert a.disjoint(b)
    (out / 'encaje-c12.json').write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n')
    render_plan(out / 'encaje-c12.jpg', fit['reference'], original, fitted, boundary, blocks['C12'])


if __name__ == '__main__':
    main()
