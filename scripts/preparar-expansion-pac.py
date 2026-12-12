#!/usr/bin/env python3
"""Prepara de forma determinista la base INEGI + OSM y el catálogo C34+ dentro del PAC Amalaya.

Usa exclusivamente Python 3 + NumPy (`scripts/pac_geom.py`), sin dependencias externas ni cambios
sobre `public/levantamiento/`. Genera únicamente:
  - public/expansion-pac/manzanas-inegi-pac.geojson
  - public/expansion-pac/cuadras-faltantes-pac.json
  - /tmp/osm-pac-buildings.geojson (caché temporal de huellas OSM para los arquitectos 3D)
"""
import json
import sys
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import pac_geom as pg  # noqa: E402

OUT_DIR = ROOT / 'public' / 'expansion-pac'
OUT_DIR.mkdir(parents=True, exist_ok=True)

INEGI_CACHE = Path('/tmp/inegi-hmo-mza.geojson')
OSM_CACHE = Path('/tmp/osm-pac-centro.json')
OSM_BUILDINGS_OUT = Path('/tmp/osm-pac-buildings.geojson')

INEGI_URL = 'https://gaia.inegi.org.mx/wscatgeo/v2/geo/mza/26/030/0001'
OSM_URL = 'https://api.openstreetmap.org/api/0.6/map.json?bbox=-110.9606,29.0724,-110.9478,29.0812'


def cargar_contornos():
    cmd = [
        'node', '--input-type=module', '-e',
        'import { CONTORNO_PAC, CONTORNO_ZONA_NUCLEO } from "./src/territorio.js"; '
        'console.log(JSON.stringify({ CONTORNO_PAC, CONTORNO_ZONA_NUCLEO }));',
    ]
    return json.loads(subprocess.run(cmd, cwd=ROOT, check=True, capture_output=True, text=True).stdout)


def descargar_con_cache(url, destino, timeout=30):
    if destino.exists() and destino.stat().st_size > 1000:
        return json.loads(destino.read_text(encoding='utf-8'))
    req = urllib.request.Request(url, headers={'User-Agent': 'amalaya-board/1.0', 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode('utf-8')
    destino.write_text(raw, encoding='utf-8')
    return json.loads(raw)


def _dist_seg(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    l2 = vx * vx + vy * vy
    if l2 < 1e-12:
        return ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
    t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / l2))
    return ((px - (ax + t * vx)) ** 2 + (py - (ay + t * vy)) ** 2) ** 0.5


def polyline_hits_poly(line_pts_m, poly_pts_m, buf_m=18.0):
    pxs = [p[0] for p in poly_pts_m]; pys = [p[1] for p in poly_pts_m]
    lxs = [p[0] for p in line_pts_m]; lys = [p[1] for p in line_pts_m]
    if max(lxs) + buf_m < min(pxs) or min(lxs) - buf_m > max(pxs) or max(lys) + buf_m < min(pys) or min(lys) - buf_m > max(pys):
        return 0.0
    score = 0.0
    for i in range(len(line_pts_m) - 1):
        ax, ay = line_pts_m[i]; bx, by = line_pts_m[i + 1]
        seg_len = ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5
        if seg_len < 0.5:
            continue
        steps = max(2, int(seg_len / 4.0) + 1)
        hits = 0
        for k in range(steps):
            u = k / (steps - 1)
            mx, my = ax + u * (bx - ax), ay + u * (by - ay)
            if any(_dist_seg(mx, my, poly_pts_m[j][0], poly_pts_m[j][1], poly_pts_m[(j + 1) % len(poly_pts_m)][0], poly_pts_m[(j + 1) % len(poly_pts_m)][1]) <= buf_m for j in range(len(poly_pts_m))):
                hits += 1
        score += seg_len * (hits / steps)
    return score


def clasificar_ola(cx, cy):
    if cx >= -110.9513:
        return 'ola_b'
    if cy >= 29.0772 and cx > -110.9565:
        return 'ola_a'
    return 'ola_c'


def main():
    contornos = cargar_contornos()
    pac_m = pg.ensure_ccw(pg.ring_to_m(contornos['CONTORNO_PAC']['anillo']))
    nuc_m = pg.ensure_ccw(pg.ring_to_m(contornos['CONTORNO_ZONA_NUCLEO']['anillo']))
    pac_geo_pts = contornos['CONTORNO_PAC']['anillo']
    minx = min(p[0] for p in pac_geo_pts); maxx = max(p[0] for p in pac_geo_pts)
    miny = min(p[1] for p in pac_geo_pts); maxy = max(p[1] for p in pac_geo_pts)

    fuente_inegi = 'INEGI · Marco Geoestadístico dic 2025 (wscatgeo completo)'
    try:
        inegi_all = descargar_con_cache(INEGI_URL, INEGI_CACHE)
    except Exception as exc:
        print(f'AVISO: fallback INEGI local ({exc})')
        inegi_all = json.loads((ROOT / 'public/levantamiento/cuadras/manzanas-inegi.geojson').read_text(encoding='utf-8'))
        fuente_inegi = 'INEGI · Marco Geoestadístico dic 2025 (recorte local)'

    osm_data = descargar_con_cache(OSM_URL, OSM_CACHE)
    nodes = {e['id']: (e['lon'], e['lat']) for e in osm_data.get('elements', []) if e.get('type') == 'node'}
    ways = {e['id']: e for e in osm_data.get('elements', []) if e.get('type') == 'way'}

    roads_m = []
    for w in ways.values():
        tags = w.get('tags', {})
        if tags.get('highway') and tags.get('name') and len(w.get('nodes', [])) >= 2:
            pts = [pg.to_m(*nodes[nid]) for nid in w['nodes'] if nid in nodes]
            if len(pts) >= 2:
                roads_m.append((tags['name'], pts))

    # Huellas OSM útiles (edificios, plazas, parques, Mercado Municipal) recortadas al PAC
    osm_feats = []
    for w in ways.values():
        tags = w.get('tags', {})
        name = tags.get('name', '')
        is_bld = 'building' in tags
        is_plaza = tags.get('leisure') == 'park' or 'Zaragoza' in name or 'Alonso Vidal' in name
        is_mercado = 'Mercado Municipal' in name
        if not (is_bld or is_plaza or is_mercado):
            continue
        pts = [nodes[nid] for nid in w.get('nodes', []) if nid in nodes]
        if len(pts) < 4 or pts[0] != pts[-1]:
            continue
        m_pts = pg.ring_to_m(pts)
        if len(m_pts) < 3:
            continue
        for clip_m in pg.clip_poly_weiler(m_pts, pac_m):
            a = pg.area_m2(clip_m)
            if a < 18.0:
                continue
            cx_m, cy_m = pg.poly_centroid(clip_m)
            cx_g, cy_g = pg.to_geo(cx_m, cy_m)
            osm_feats.append({
                'type': 'Feature',
                'properties': {
                    'osm_id': f"way/{w['id']}",
                    'name': name,
                    'building': tags.get('building', ''),
                    'leisure': tags.get('leisure', ''),
                    'landuse': tags.get('landuse', ''),
                    'levels': tags.get('building:levels', ''),
                    'height': tags.get('height', ''),
                    'area_m2': round(a, 1),
                    'cx': cx_g,
                    'cy': cy_g,
                },
                'geometry': {'type': 'Polygon', 'coordinates': [pg.ring_to_geo(clip_m)]},
            })

    OSM_BUILDINGS_OUT.write_text(json.dumps({'type': 'FeatureCollection', 'features': osm_feats}, ensure_ascii=False), encoding='utf-8')

    cuadras_33 = json.loads((ROOT / 'public/levantamiento/cuadras.json').read_text(encoding='utf-8'))
    cvegeos_33 = {b['cvegeo'] for b in cuadras_33['blocks']}

    candidatas = []
    for f in inegi_all.get('features', []):
        props = f.get('properties', {})
        cvegeo = props.get('cvegeo')
        if not cvegeo or cvegeo in cvegeos_33:
            continue
        geom = f['geometry']
        rings_geo = [geom['coordinates'][0]] if geom['type'] == 'Polygon' else [p[0] for p in geom['coordinates']]
        for rg in rings_geo:
            rxs = [p[0] for p in rg]; rys = [p[1] for p in rg]
            if max(rxs) < minx or min(rxs) > maxx or max(rys) < miny or min(rys) > maxy:
                continue
            m_ring = pg.ring_to_m(rg)
            orig_a = pg.area_m2(m_ring)
            if orig_a < 250.0:
                continue
            clipped_list = pg.clip_poly_weiler(m_ring, pac_m)
            for c_m in clipped_list:
                a_pac = pg.area_m2(c_m)
                if a_pac < 250.0:
                    continue
                pct_pac = round(100.0 * a_pac / max(orig_a, 1.0), 1)
                # Evitar micro-fragmentos de banqueta/esquina en bordes exteriores (<10% y <400 m2)
                if a_pac < 400.0 and pct_pac < 10.0:
                    continue
                cx_m, cy_m = pg.poly_centroid(c_m)
                cx_g, cy_g = pg.to_geo(cx_m, cy_m)
                ola = clasificar_ola(cx_g, cy_g)
                scores = sorted([(polyline_hits_poly(lpts, c_m, 18.0), name) for name, lpts in roads_m], reverse=True)
                calles = list(dict.fromkeys(name for sc, name in scores if sc > 18.0))[:4]
                candidatas.append({
                    'cvegeo': cvegeo,
                    'cve_ageb': props.get('cve_ageb', ''),
                    'cve_mza': props.get('cve_mza', ''),
                    'ola': ola,
                    'areaPacM2': round(a_pac, 1),
                    'pctEnPac': min(100.0, pct_pac),
                    'enNucleo': pg.point_in_poly(cx_m, cy_m, nuc_m),
                    'calles': calles,
                    'cx': cx_g,
                    'cy': cy_g,
                    'geom_m': c_m,
                })

    ola_ord = {'ola_a': 0, 'ola_b': 1, 'ola_c': 2}
    candidatas.sort(key=lambda c: (ola_ord[c['ola']], -round(c['cy'], 4), c['cx'], c['cvegeo']))

    features_out = []
    blocks_out = []
    for idx, c in enumerate(candidatas, start=34):
        cid = f'C{idx:02d}'
        nombre = ' / '.join(c['calles'][:2]) if c['calles'] else f"Manzana {c['cve_ageb']}-{c['cve_mza']}"
        props_out = {
            'id': cid,
            'cvegeo': c['cvegeo'],
            'ola': c['ola'],
            'nombre': nombre,
            'calles': c['calles'],
            'areaPacM2': c['areaPacM2'],
            'pctEnPac': c['pctEnPac'],
            'enNucleo': c['enNucleo'],
            'cx': c['cx'],
            'cy': c['cy'],
        }
        features_out.append({
            'type': 'Feature',
            'properties': props_out,
            'geometry': {'type': 'Polygon', 'coordinates': [pg.ring_to_geo(c['geom_m'])]},
        })
        blocks_out.append({**props_out, 'centro': [c['cx'], c['cy']]})

    (OUT_DIR / 'manzanas-inegi-pac.geojson').write_text(
        json.dumps({'type': 'FeatureCollection', 'fuente': fuente_inegi, 'total': len(features_out), 'features': features_out}, ensure_ascii=False, separators=(',', ':')) + '\n',
        encoding='utf-8',
    )

    counts = {o: sum(1 for b in blocks_out if b['ola'] == o) for o in ('ola_a', 'ola_b', 'ola_c')}
    areas = {o: round(sum(b['areaPacM2'] for b in blocks_out if b['ola'] == o), 1) for o in ('ola_a', 'ola_b', 'ola_c')}
    catalogo = {
        'version': 1,
        'meta': 'M12',
        'fuente': fuente_inegi,
        'bboxPac': [round(minx, 6), round(miny, 6), round(maxx, 6), round(maxy, 6)],
        'totales': {
            'totalFaltantes': len(blocks_out),
            **counts,
            'areaPacM2': round(sum(areas.values()), 1),
            'areaPorOlaM2': areas,
        },
        'blocks': blocks_out,
    }
    (OUT_DIR / 'cuadras-faltantes-pac.json').write_text(json.dumps(catalogo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    print(f"OSM huellas en PAC: {len(osm_feats)}")
    print(f"Manzanas faltantes C34..C{33 + len(blocks_out)}: total={len(blocks_out)} | {counts} | area={catalogo['totales']['areaPacM2']} m2")
    for o in ('ola_a', 'ola_b', 'ola_c'):
        sub = [b for b in blocks_out if b['ola'] == o]
        print(f"  {o}: {len(sub)} mzas | area={areas[o]} m2")
        for b in sub:
            print(f"    {b['id']} ({b['cvegeo']}) {b['areaPacM2']}m2 [{b['pctEnPac']}%] {b['nombre']} @ ({b['cx']:.5f}, {b['cy']:.5f})")


if __name__ == '__main__':
    main()
