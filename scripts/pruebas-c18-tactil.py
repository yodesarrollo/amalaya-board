"""Prueba local con Chromium, Playwright y el contenido estático de public/.
Ejemplo: python scripts/pruebas-c18-tactil.py SALIDA --chromium /ruta/a/chrome
Por omisión sigue hasta WebGL los 21 enlaces. --muestra acepta números separados por coma.
"""
import argparse
import base64
import hashlib
import json
import math
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('salida', type=Path)
parser.add_argument('--chromium')
parser.add_argument('--muestra')
parser.add_argument('--sin-capturas', action='store_true', help='Comprobar sólo la interacción y las posiciones.')
parser.add_argument('--continuar', action='store_true', help='Reutilizar sólo resultados de la misma revisión y versión de Chromium.')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1] / 'public'
out = args.salida
out.mkdir(parents=True, exist_ok=True)
units = json.loads((root/'levantamiento/evidence/C18/20261110-modelado/ficha.json').read_text())['edificios']
sample = args.muestra.split(',') if args.muestra else list(units)
assert all(n in units for n in sample)
def file_sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

sources = ['modelo-completo.html', 'levantamiento/modelo-completo.js',
           'levantamiento/sector-visor.js','levantamiento/c18-terreno.js',
           'levantamiento/c18-caminata.js','levantamiento/c18-evidencia.js',
           'levantamiento/visor/assets/index-RoPA5goG.js', 'levantamiento/visor/index.html',
           'levantamiento/modelo-ligero.bin','levantamiento/modelo-ligero-movil.bin','levantamiento/modelo-ligero.json']
sources.extend(str(p.relative_to(root)) for p in sorted((root/'levantamiento').glob('c18-*-data.js')))
signature={name:file_sha(root/name) for name in sources}


def capture(page, filename):
    session = page.context.new_cdp_session(page)
    image = session.send('Page.captureScreenshot', {
        'format':'jpeg', 'quality':75, 'captureBeyondViewport':False
    })
    (out/filename).write_bytes(base64.b64decode(image['data']))
    session.detach()
    return {'archivo':filename, 'sha256':file_sha(out/filename)}


class QuietHTTP(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHTTP, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
board = base+'modelo-completo.html?cuadra=C18&vista=volumen'
report = {'viewportCSS': [440, 956], 'dpr': 1, 'selector': {}, 'caminatas': {}}
options = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
           '--enable-unsafe-swiftshader', '--disable-dev-shm-usage',
           '--disable-accelerated-2d-canvas', '--renderer-process-limit=1',
           '--no-zygote', '--single-process', '--js-flags=--max-old-space-size=240 --max-semi-space-size=2', '--in-process-gpu']
context = dict(viewport={'width': 440, 'height': 956}, is_mobile=True,
               has_touch=True, device_scale_factor=1)
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, headless=True, args=options)
        report['chromium'] = browser.version
        report['sha256'] = signature
        if args.continuar and (out/'caminata-movil.json').exists():
            old = json.loads((out/'caminata-movil.json').read_text())
            if old.get('sha256') == signature and old.get('chromium') == browser.version:
                report = old
        page = browser.new_page(**context)
        page.goto(board,wait_until='domcontentloaded')
        page.wait_for_function("()=>Number(document.querySelector('#model').dataset.faces)>0",timeout=90000)
        if not page.locator('#building-panel').evaluate('p=>p.open'):
            page.locator('#building-panel summary').first.tap()
        for n, key in units.items():
            page.locator('#building').select_option(key)
            assert page.locator('#detail strong').text_content().startswith(key)
            href = page.locator('header [data-detailed-walk]').get_attribute('href')
            assert page.locator('[data-detailed-walk]').last.get_attribute('href') == href
            q = parse_qs(urlsplit(href).query)
            assert (q['cuadra'], q['edificio'], q['movement']) == (['C18'], [key], ['walk'])
            evidence=page.locator('#facade-note').inner_text().strip()
            assert ('R-001/P14' in evidence if n=='124' else 'Fachada estimada' in evidence), key
            entry=report['selector'].setdefault(n,{})
            entry.update(clave=key,enlace=href)
        browser.close()
        (out/'caminata-movil.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
        for n in sample:
            if args.continuar and n in report['caminatas']:
                continue
            # Releasing the browser process also releases its software GPU context.
            browser = pw.chromium.launch(executable_path=args.chromium, headless=True, args=options)
            page = browser.new_page(**context)
            key = units[n]
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script("""window.m854={ready:false,lost:false,scenes:[]};
            window.__THREE_DEVTOOLS__=new EventTarget();
            __THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
              if(detail?.isScene) m854.scenes.push(new WeakRef(detail));
            });
            addEventListener('amalaya:world-ready',()=>{m854.ready=true});
            addEventListener('webglcontextlost',()=>{m854.lost=true},true);""")
            page.goto(board+'&edificio='+key,wait_until='domcontentloaded')
            page.wait_for_function("()=>Number(document.querySelector('#model').dataset.faces)>0",timeout=90000)
            if page.locator('#building-panel').evaluate('p=>p.open'):
                page.locator('#building-panel summary').first.tap()
            link = page.locator('header [data-detailed-walk]')
            assert link.get_attribute('href') == report['selector'][n]['enlace']
            if not args.sin_capturas and n in ('124','135'):
                report['selector'][n]['captura']=capture(page,n+'-ficha.jpg')
            link.tap()
            page.wait_for_function("()=>window.m854.ready",timeout=90000)
            page.wait_for_function("()=>getComputedStyle(document.querySelector('#walk-load-state')).display==='none'")
            title = page.locator('#c18-ficha-caminata summary').inner_text()
            assert title.startswith(f'{n} / {key}'), title
            note = page.locator('#c18-ficha-caminata p').first.text_content()
            if n == '124':
                assert 'R-001/P14' in note and 'Dos patios abiertos' in note
            page.wait_for_function("()=>document.querySelector('#geo-coordinates').textContent.includes(',')")
            state = page.evaluate("""async key=>{
              const {c18Camaras} = await import('../c18-caminata.js');
              const c=c18Camaras.get(key), geo=document.querySelector('#geo-coordinates').textContent;
              const [lat,lon]=geo.split(',').map(Number);
              const x=(lon+110.9547151)*97200,z=(29.076115-lat)*110950;
              const game=document.querySelector('#game'), gl=game.getContext('webgl2');
              return {modo:document.querySelector('#movement-mode-status').textContent, clave:c.id,
                ajusteTerreno:m854.scenes.map(s=>s.deref()?.getObjectByProperty('name',
                  'Cerro de la Campana · superficie numérica Terrarium/INEGI calibrada a la cima OSM; malla original, sin textura')?.userData.ajusteC18).find(Boolean),
                viewport:[innerWidth,innerHeight],canvas:[game.width,game.height],geo,observadaXZ:[x,z],
                objetivoXZ:[c.x,c.z],errorXZ:Math.hypot(x-c.x,z-c.z),webgl:gl?.getParameter(gl.VERSION),perdido:m854.lost||gl?.isContextLost()};
            }""",key)
            assert 'CAMINAR' in state['modo'] and state['webgl'] and not state['perdido'],state
            assert state.get('ajusteTerreno',{}).get('edificio')=='D3-12',state
            assert state['errorXZ']<.15 and state['viewport']==[440,956],state
            arrow = page.get_by_role('button', name='Derecha',exact=True)
            assert arrow.is_visible()
            box = arrow.bounding_box()
            cdp = page.context.new_cdp_session(page)
            before=page.locator('#geo-coordinates').inner_text()
            finger = {'id':1,'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[finger]})
            try:
                page.wait_for_function("(s)=>document.querySelector('#geo-coordinates').textContent!==s",arg=before,timeout=15000)
            finally:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            after=page.locator('#geo-coordinates').inner_text()
            la,lo=map(float,before.split(','))
            lb,lp=map(float,after.split(','))
            dist=math.hypot((la-lb)*110950,(lo-lp)*97200)
            assert dist>.01 and not errors,(key,dist,errors)
            assert all(file_sha(root/name)==digest for name,digest in signature.items()),'Cambió el candidato durante la ejecución'
            report['caminatas'][n]={**state,'etiqueta':title,'movimientoTactilM':dist,'erroresJS':errors,**({'nota124':note} if n=='124' else {})}
            (out/'caminata-movil.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
            print(n,key,round(state['errorXZ'],3),round(dist,3),flush=True)
            if not args.sin_capturas and n in ['119','124','131','135','139']:
                report['caminatas'][n]['captura']=capture(page,n+'-caminata.jpg')
                (out/'caminata-movil.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
            browser.close()
finally:
    server.shutdown()
