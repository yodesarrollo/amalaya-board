"""Desde la raíz del checkout: python scripts/pruebas-c19-movil.py URL_PUBLICA DIRECTORIO."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('base')
parser.add_argument('output', type=Path)
parser.add_argument('--chromium')
parser.add_argument('--solo-fichas',action='store_true',help='Revisar sólo selector, evidencias y salida al recorrido en la vista ligera.')
parser.add_argument('--sin-capturas',action='store_true')
parser.add_argument('--lista', action='store_true', help='Usar la lista numerada de identificación en lugar del selector de fichas.')
parser.add_argument('--unidades', type=int, nargs='+', default=list(range(103, 112)))
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
units = dict(zip(range(103, 112), ['C2-09', 'C2-10', 'C2-11', 'C2-12', 'D2-11', 'D2-12', 'D2-13', 'D2-14', 'D2-15']))
browser_setup = """
window.c19Review={ready:false, lost:false, scenes:[], renderers:[]};
window.__THREE_DEVTOOLS__=new EventTarget();
__THREE_DEVTOOLS__.addEventListener('observe',({detail:o})=>{
  if(o.isScene)c19Review.scenes.push(o);
  if(o.isWebGLRenderer)c19Review.renderers.push(o);
});
addEventListener('amalaya:world-ready',()=>{c19Review.ready=true});
addEventListener('webglcontextlost',()=>{c19Review.lost=true},true);
"""
def digest(data):
    return hashlib.sha256(data).hexdigest()

def coordinates(page):
    lat, lng = map(float, page.locator('#geo-coordinates').text_content().split(','))
    return [(lng + 110.9547151) * 97200, (29.076115 - lat) * 110950]

def test_unit(context, number):
    unit = units[number]
    page = context.new_page()
    page.set_default_timeout(45000)
    errors, bad, resources = [], [], {}
    page.on('pageerror', lambda e: errors.append(str(e)))
    def collect(response):
        source = urlsplit(response.url)
        root = urlsplit(args.base)
        if source.netloc != root.netloc:
            return
        path = source.path.removeprefix(root.path.rstrip('/'))
        if response.status >= 400:
            bad.append([path, response.status])
        if path.endswith(('modelo-ligero.bin', 'modelo-ligero.json', 'index-RoPA5goG.js', 'c19-entradas.js', 'modelo-completo.js', 'sector-visor.js')) or path.endswith(f'c19-{number}-data.js'):
            resources[path] = response
    page.on('response', collect)
    url = args.base.rstrip('/') + '/modelo-completo.html?cuadra=C19&vista=volumen'
    page.goto(url + ('&identificar=1' if args.lista else ''), wait_until='domcontentloaded')
    page.wait_for_function("()=>Number(document.querySelector('#model').dataset.faces)>0")
    if args.lista:
        page.locator(f'[data-block="C19"] button[data-building="{unit}"]').tap()
        assert page.locator('#model').get_attribute('data-focus-label') == unit
        assert page.locator('#detail').inner_text().startswith(str(number))
    else:
        if not page.locator('#building-panel').evaluate('p=>p.open'):
            page.locator('#building-panel summary').first.tap()
        page.locator('#building').select_option(unit)
        assert page.locator('#detail strong').inner_text().startswith(unit)
    assert page.locator('#building').input_value() == unit
    note = page.locator('#facade-note')
    assert note.is_visible()
    evidence = note.inner_text()
    assert 'Observado' in evidence and 'Estimado' in evidence
    if number in (104, 105, 106, 107, 108):
        assert 'Hipótesis' in evidence
    link = page.locator('header [data-detailed-walk]')
    href = link.get_attribute('href')
    q = parse_qs(urlsplit(href).query)
    assert [q.get(k) for k in ('cuadra','edificio','movement')] == [['C19'],[unit],['walk']]
    assert page.locator('details.scope [data-detailed-walk]').get_attribute('href') == href
    page.locator('#building-panel summary').first.tap()
    assert not page.locator('#building-panel').evaluate('p=>p.open')
    if not args.sin_capturas:
        page.screenshot(path=str(args.output / f'{number}-ficha.jpg'), type='jpeg', quality=78, scale='css')
    meta = resources['/levantamiento/modelo-ligero.json'].json()
    lite = resources['/levantamiento/modelo-ligero.bin'].body()
    assert digest(lite)[:12] == meta['version'] and len(lite) == meta['triangles'] * 20
    source_hashes = {path:digest(r.body()) for path,r in resources.items()}
    link.tap()
    page.wait_for_function('()=>window.c19Review?.ready', timeout=95000)
    page.wait_for_function("()=>getComputedStyle(document.querySelector('#walk-load-state')).display==='none'")
    actual = page.evaluate("""id=>{
      const q=c19Review, group=q.scenes.map(s=>s.getObjectByName('Planta física · '+id)).find(Boolean);
      const gl=q.renderers.find(r=>r.domElement.id==='game')?.getContext(), names=[];
      group?.traverse(o=>{if(o.isMesh && o.visible)names.push(o.name)});
      return {viewport:[innerWidth,innerHeight], webgl:gl?.getParameter(gl.VERSION),lost:q.lost||gl?.isContextLost(),
        station:document.querySelector('#station-status').textContent, mode:document.querySelector('#movement-mode-status').textContent,
        visibleMeshes:names.length};
    }""", unit)
    assert actual['viewport'] == [440,956] and actual['webgl'] and not actual['lost']
    assert unit in actual['station'] and 'vista estimada' in actual['station'] and 'CAMINAR' in actual['mode'], actual
    assert actual['visibleMeshes'] > 0
    start = page.evaluate("""async () => {
      const mod=[...performance.getEntriesByType('resource')].find(r=>r.name.includes('/c19-entradas.js?'));
      return (await import(mod.name)).c19WalkEntry(location.search);
    }""")
    origin = coordinates(page)
    drift = math.dist(origin, [start['x'],start['z']])
    assert drift < .10, (number,origin,drift)
    if not args.sin_capturas:
        page.screenshot(path=str(args.output / f'{number}-caminata.jpg'), type='jpeg', quality=78, scale='css')
    direction = page.get_by_role('button', name='Derecha', exact=True)
    assert direction.is_visible()
    rect = direction.bounding_box()
    point = {'x':rect['x']+rect['width']/2,'y':rect['y']+rect['height']/2, 'id':1}
    cdp = context.new_cdp_session(page)
    coords_before = page.locator('#geo-coordinates').text_content()
    cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[point]})
    try:
        page.wait_for_function("s=>document.querySelector('#geo-coordinates').textContent!==s", arg=coords_before, timeout=15000)
    finally:
        cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    distance = math.dist(origin,coordinates(page))
    assert distance > .025, distance
    for path,response in resources.items():
        if path not in source_hashes:
            source_hashes[path]=digest(response.body())
        assert source_hashes[path]==digest(Path('public'+path).read_bytes()), path
    assert any(p.endswith(f'c19-{number}-data.js') for p in source_hashes)
    assert not errors and not bad, (errors,bad)
    return {'edificio':unit,'origen':'lista numerada' if args.lista else 'selector de la ficha','entrada':href,'clasificacion':evidence,'vista':actual,'posicionXZ':origin,
            'deriva_m':round(drift,4),'movimientoTactil_m':round(distance,4),'sha256HTTP':source_hashes}

def check_cards(browser):
    context=browser.new_context(viewport={'width':440,'height':956}, is_mobile=True, has_touch=True)
    page=context.new_page()
    page.goto(args.base.rstrip('/')+'/modelo-completo.html?cuadra=C19&vista=volumen',wait_until='domcontentloaded')
    page.wait_for_function("()=>Number(document.querySelector('#model').dataset.faces)>0")
    panel=page.locator('#building-panel')
    if not panel.evaluate('p=>p.open'):
        panel.locator('summary').first.tap()
    rows=[]
    for number,unit in units.items():
        page.locator('#building').select_option(unit)
        assert page.locator('#detail strong').inner_text().startswith(unit)
        note = page.locator('#facade-note')
        assert note.is_visible()
        evidence = note.inner_text()
        assert 'Observado' in evidence and 'Estimado' in evidence
        if number in (104,105,106,107,108):
            assert 'Hipótesis' in evidence
        urls=page.locator('[data-detailed-walk]').evaluate_all('ns=>ns.map(n=>n.getAttribute("href"))')
        assert len(urls)==2 and urls[0]==urls[1]
        q=parse_qs(urlsplit(urls[0]).query)
        assert [q.get(k) for k in ('cuadra','edificio','movement')]==[['C19'],[unit],['walk']]
        rows.append({'numero':number,'id':unit,'enlace':urls[0],'notaVisible':evidence})
    page.locator('#building').select_option('A2-05')
    inactive=page.locator('header [data-detailed-walk]').get_attribute('href')
    assert 'C19' not in inactive and 'C19' not in page.url
    meta = context.request.get(args.base.rstrip('/')+'/levantamiento/modelo-ligero.json').json()
    buf = context.request.get(args.base.rstrip('/')+'/'+meta['url']).body()
    assert digest(buf)[:12]==meta['version'] and len(buf)==meta['triangles']*20
    report={'chromium':browser.version,'viewportCSS':page.evaluate('()=>[innerWidth,innerHeight]'),
            'sha256BinarioServido':digest(buf),'pruebaCambioFueraC19':inactive,'fichas':rows}
    assert report['viewportCSS']==[440,956]
    (args.output/'fichas-ligeras.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('9/9 fichas, notas, enlaces exactos y salida de C19', flush=True)
    context.close()

with sync_playwright() as pw:
    if args.solo_fichas:
        browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas','--js-flags=--max-old-space-size=200','--renderer-process-limit=1','--disable-dev-shm-usage'])
        try:
            check_cards(browser)
        finally:
            browser.close()
        raise SystemExit()
    for number in args.unidades:
        browser = pw.chromium.launch(executable_path=args.chromium,headless=True,args=[
            '--no-sandbox','--disable-accelerated-2d-canvas','--js-flags=--max-old-space-size=280',
            '--renderer-process-limit=1','--enable-logging=stderr','--no-zygote','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader',
            '--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        try:
            context = browser.new_context(viewport={'width':440,'height':956}, device_scale_factor=1, is_mobile=True, has_touch=True)
            context.add_init_script(browser_setup)
            result = test_unit(context, number)
            result['chromium'] = browser.version
            (args.output / f'{number}-recibo.json').write_text(json.dumps(result, ensure_ascii=False,indent=2)+'\n')
            print(number, result['vista']['station'], result['movimientoTactil_m'], flush=True)
        finally:
            browser.close()
