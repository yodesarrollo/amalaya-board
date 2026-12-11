"""Auditoría de píxel del archivo móvil de C14. Requiere Chromium, Playwright y Pillow.
Desde la raíz: python scripts/pruebas-rejas-c14.py atribucion-ventanas.json salida/
Sirve R1 y candidato por HTTP local. Instrumenta sólo la cámara y la pasada de IDs.
"""
import argparse
import hashlib
import json
import math
import os
import struct
import subprocess
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
R1 = 'b4d43be829e24bec007aa6dddb6f1c9aac5116a1'
MOBILE = 'levantamiento/modelo-ligero.'
WIDTH, HEIGHT = 440, 956
IDS = [f'D2-{i}' for i in range(16, 21)]

# Render y composición de pantalla intactos. La pasada auxiliar pinta índices,
# con la proyección del visor, en una región de la misma cuadrícula de píxeles.
HOOK = """
window.c14Revision = function(camera, groups, capture) {
  target = camera.center; yaw = camera.yaw; tilt = camera.tilt; span = camera.span;
  if(capture){render();report();}
  const rect=canvas.getBoundingClientRect(), ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1200000/(rect.width*rect.height)));
  const sc=Math.min(rect.width,rect.height)/span,cp=Math.cos(yaw),sp=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
  const size=192, x0=Math.round(rect.width*ratio/2)-size/2,y0=Math.round(rect.height*ratio/2)-size/2;
  const project=p=>{
    const x=p[0]-target[0],y=p[1]-target[1],z=p[2]-target[2],r=sp*x+cp*z;
    return [((cp*x-sp*z)*sc+rect.width/2)*ratio-x0,((ct*r-st*y)*sc+rect.height/2)*ratio-y0,st*r+ct*y];
  };
  const faces=triangles.slice(0,actualTriangles), colors=faces.map(t=>t[3]);
  const byGroup=groups.map(indices=>indices.map(i=>faces[i]));
  const frame=createDepthFrame(size,size);
  const ids=()=>Array.from({length:size*size},(_,i)=>frame.pixels[4*i+2]);
  try {
    for(const t of faces)t[3]=0;
    byGroup.forEach((group,i)=>group.forEach(t=>t[3]=i+1));
    drawDepthFrame(frame,faces,project);
    const all=ids();
    const stats=byGroup.slice(1).map((group,j)=>{
      drawDepthFrame(frame,group,project);
      const isolated=ids();
      const n=j+2,projected=isolated.filter(v=>v===n).length;
      return {proyectados:projected,visibles:all.filter(v=>v===n).length};
    });
    // Control contrafactual: conserva todo el mundo excepto los barrotes de
    // esta ventana. ¿Qué superficie había inmediatamente detrás del metal?
    const bars=new Set(byGroup.slice(1).flat());
    drawDepthFrame(frame,faces.filter(t=>!bars.has(t)),project);
    const below=ids(),overPanel=all.reduce((s,id,i)=>s+Number(id>=2&&below[i]===1),0);
    return {panelVisible:all.filter(id=>id===1).length,barras:stats,pixelesMetalSobrePanel:overPanel,
      panelControl:below.filter(id=>id===1).length,
      firmasPanel:all.flatMap((id,i)=>id===1?[i]:[]),firmasMetal:all.flatMap((id,i)=>id>=2?[i]:[]),
      canvas:[rect.width,rect.height],origenCanvas:[rect.left,rect.top],dpr:ratio,roi:[x0,y0,size,size]};
  }finally{for(let i=0;i<faces.length;i++)faces[i][3]=colors[i];}
};
"""


def git_file(path):
    return subprocess.check_output(['git', 'show', R1+':public/'+path], cwd=ROOT)


def build_dataset(rev):
    def source(path):
        return git_file(path) if rev == 'r1' else (PUBLIC/path).read_bytes()
    data = source(MOBILE+'bin')
    meta = json.loads(source(MOBILE+'json'))
    sha = hashlib.sha256(data).hexdigest()
    assert len(data) == meta['triangles']*20 and meta['version'] == sha[:12]
    return data, meta, sha


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        parts = urlsplit(self.path).path.strip('/').split('/', 1)
        if len(parts) != 2 or parts[0] not in ('r1', 'r2'):
            self.send_error(404)
            return
        rev, path = parts[0], unquote(parts[1])
        full = (PUBLIC/path).resolve()
        if not full.is_relative_to(PUBLIC) or not full.is_file():
            self.send_error(404)
            return
        if rev == 'r1' and path in (MOBILE+'bin', MOBILE+'json','levantamiento/modelo-completo.js'):
            data = git_file(path)
        else:
            data = full.read_bytes()
        if path == 'levantamiento/modelo-completo.js':
            data += HOOK.encode()
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *_):
        pass


def face(data, i):
    xyz = struct.unpack_from('<9h', data, 20*i)
    return [tuple(xyz[k:k+3]) for k in (0,3,6)]


def signature(data, i):
    return tuple(sorted(face(data, i)))



def detail_sheet(results, output):
    """Las dos imágenes de cada fila son recortes originales, con escala entera."""
    canvas = Image.new('RGB', (786, 1224), '#faf8f2')
    draw = ImageDraw.Draw(canvas)
    ink = '#27281f'
    def font(size):
        return ImageFont.truetype('DejaVuSans.ttf',size=size)
    draw.text((26,20), 'C14 · Rejas en el visor ligero', font=font(29), fill=ink)
    draw.text((27,60),'440 × 956 · Encuadre de 15 m · Recortes de 72 × 52 px ampliados 4× sin interpolación.',
              font=font(15),fill=ink)
    draw.text((160,100),'R1 · Panel de ventana',font=font(18),fill=ink)
    draw.text((471,100),'R2 · Dos barrotes y un travesaño',font=font(18),fill=ink)
    samples=[r for r in results if 'pixelesConCambioRGBEnCaptura' in r['r2']]
    assert [r['edificio'] for r in samples]==IDS
    for i,row in enumerate(samples):
        y = 134 + 216*i
        unit = row['edificio']
        draw.line((26,y-4,759,y-4),fill='#d3d0c9')
        draw.text((28,y+60),str(90+i),font=font(26),fill=ink)
        draw.text((28,y+98),unit,font=font(19),fill=ink)
        draw.text((28,y+128),str(row['r2']['pixelesConCambioRGBEnCaptura'])+' px distintos',font=font(14),fill=ink)
        for x,rev in ((160,'r1'),(471,'r2')):
            a=row[rev]
            center=[round(p+d/2) for p,d in zip(a['origenCanvas'],a['canvas'])]
            crop=(center[0]-36,center[1]-26,center[0]+36,center[1]+26)
            with Image.open(output/f'{unit}-{rev}.png') as src:
                patch=src.convert('RGB').crop(crop).resize((288,208),Image.Resampling.NEAREST)
            canvas.paste(patch,(x,y))
    canvas.save(output/'C14-rejas-detalle-4x.png')


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('atribucion', type=Path)
    arg.add_argument('salida', type=Path)
    opt = arg.parse_args()
    opt.salida.mkdir(exist_ok=True, parents=True)
    windows = json.loads(opt.atribucion.read_text())
    old, new = build_dataset('r1'), build_dataset('r2')
    assert windows['sha256'] == new[2] and new[2] != old[2]
    windows = windows['ventanas']
    assert {w['id'] for w in windows} == set(IDS)
    # El orden y los índices de paleta pueden variar entre ediciones.
    index = {}
    for i in range(old[1]['actualTriangles']):
        index.setdefault(signature(old[0], i), []).append(i)
    requests = []
    for w in windows:
        assert len(w['panel']) == 2 and len(w['barrotes'])==3 and all(len(g)==2 for g in w['barrotes'])
        assert all(signature(new[0], i) not in index for bar in w['barrotes'] for i in bar), 'La malla atribuida al alta ya existía en R1'
        panels = []
        for i in w['panel']:
            candidates = index[signature(new[0], i)]
            assert len(candidates) == 1
            panels.append(candidates[0])
        vs = {v for i in w['panel'] for v in face(new[0], i)}
        center = [sum(p[k] for p in vs)/len(vs)*new[1]['scale'] for k in range(3)]
        nx,nz = w['normal']
        assert abs(math.hypot(nx,nz)-1)<.002
        key = f"{w['id']}-p{w['wallIndex']}-v{w['bayIndex']}"
        requests.append(dict(key=key, id=w['id'], center=center, yaw=math.atan2(nx,nz),
                             r1=[panels], r2=[w['panel'],*w['barrotes']]))
    assert len(requests) == len({w['key'] for w in requests})
    sampled = {next(w['key'] for w in requests if w['id']==id_) for id_ in IDS}
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=PUBLIC))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    results={}
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
                           args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote',
                                 '--renderer-process-limit=1'])
            version=browser.version
            for rev in ('r1','r2'):
                page=browser.new_page(viewport={'width':WIDTH,'height':HEIGHT},
                                      device_scale_factor=1,is_mobile=True,has_touch=True)
                seen=[]
                page.on('response',lambda res:seen.append(res.url))
                last_id=None
                for w in requests:
                    if w['id'] != last_id:
                        page.goto(f'http://127.0.0.1:{server.server_port}/{rev}/modelo-completo.html?'
                                  f'cuadra=C14&identificar=1&edificio={w["id"]}&vista=volumen')
                        page.wait_for_function("typeof window.c14Revision==='function' && Number(document.querySelector('#model').dataset.faces)>50000",timeout=45000)
                        page.locator('#building-panel').evaluate('(el)=>{el.open=false}')
                        last_id=w['id']
                    for span in (15,55):
                        camera=dict(center=w['center'],yaw=w['yaw'],tilt=.82,span=span)
                        capture=(w['key'] in sampled and span==15)
                        a=page.evaluate('([cam,groups,capture])=>window.c14Revision(cam,groups,capture)',
                                        [camera,w[rev],capture])
                        key=w['key']+'/'+str(span)
                        row=results.setdefault(key,dict(edificio=w['id'],ventana=w['key'],camara=camera))
                        row[rev]=a
                        if capture:
                            page.screenshot(path=opt.salida/f'{w["id"]}-{rev}.png',timeout=45000)
                assert any(MOBILE+'bin?v='+(old if rev=='r1' else new)[1]['version'] in u for u in seen)
                page.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    for row in results.values():
        before,after=row['r1'],row['r2']
        assert before['canvas']==after['canvas'] and before['roi']==after['roi']
        panel1 = set(before.pop('firmasPanel')); metal2=set(after.pop('firmasMetal'))
        before.pop('firmasMetal');after.pop('firmasPanel')
        after['pixelesMetalAntesPanelR1']=len(metal2 & panel1)
        if row['ventana'] in sampled and row['camara']['span']==15:
            # Contraste en las capturas a color del visor (sin recoloración de IDs).
            id_=row['edificio']
            r1=Image.open(opt.salida/f'{id_}-r1.png').convert('RGB')
            r2=Image.open(opt.salida/f'{id_}-r2.png').convert('RGB')
            x0,y0,size,_=after['roi']
            left,top=after['origenCanvas']
            assert after['dpr']==1 and before['origenCanvas']==after['origenCanvas']
            delta=[]
            for i in metal2 & panel1:
                px=(round(left+x0+i%size),round(top+y0+i//size))
                delta.append(max(abs(c-d) for c,d in zip(r1.getpixel(px),r2.getpixel(px))))
            after['pixelesConCambioRGBEnCaptura']=sum(value>0 for value in delta)
            after['diferenciaMaximaDeCanalRGB']=max(delta,default=0)
            assert after['pixelesConCambioRGBEnCaptura']>0, 'El metal no modifica la captura a color'

    checks = {str(span):{'ventanas':sum(row['camara']['span']==span for row in results.values()),
                         'conMetalSobrePanel':sum(row['camara']['span']==span and row['r2']['pixelesMetalSobrePanel']>0 for row in results.values()),
                         'conCadaBarraVisible':sum(row['camara']['span']==span and all(b['visibles']>0 for b in row['r2']['barras']) for row in results.values())} for span in (15,55)}
    report=dict(navegador=version,viewport=[WIDTH,HEIGHT],sha256R1=old[2],sha256R2=new[2],
                resumen=checks,resultados=list(results.values()))
    (opt.salida/'rejas-440x956.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    for id_ in IDS:
        before=Image.open(opt.salida/f'{id_}-r1.png').convert('RGB')
        after=Image.open(opt.salida/f'{id_}-r2.png').convert('RGB')
        plate=Image.new('RGB',(2*WIDTH,HEIGHT+38),'#f6f4ed')
        draw=ImageDraw.Draw(plate)
        draw.text((12,11),id_+'   R1',fill='black')
        draw.text((WIDTH+12,11),id_+'   R2',fill='black')
        plate.paste(before,(0,38));plate.paste(after,(WIDTH,38))
        plate.save(opt.salida/f'{id_}-comparativa.jpg',quality=90)
    detail_sheet(report['resultados'],opt.salida)
    print(json.dumps(checks,ensure_ascii=False))
    assert checks['15']['conCadaBarraVisible']==checks['15']['ventanas'], 'Algún barrote queda oculto a 15 m de encuadre.'
    assert checks['15']['conMetalSobrePanel']==checks['15']['ventanas'], 'Alguna ventana carece de metal visible delante de su panel a 15 m de encuadre.'


if __name__=='__main__':
    main()
