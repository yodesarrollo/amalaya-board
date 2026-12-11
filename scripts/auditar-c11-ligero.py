"""Comprueba visibilidad desde Bavispe en los bytes del visor, con primer impacto por píxel.

python scripts/auditar-c11-ligero.py SALIDA --mallas MALLAS.json [--url http://127.0.0.1:8000/levantamiento/]
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'public/levantamiento'
W, H = 440, 956


def load(name, url):
    if not url:
        return (ROOT / name.split('?')[0]).read_bytes()
    with urlopen(url.rstrip('/') + '/' + name, timeout=30) as response:
        return response.read()


def clip(triangle):
    result = []
    for a, b in zip(triangle, np.roll(triangle, -1, axis=0)):
        if a[2] >= .15:
            result.append(a)
        if (a[2] >= .15) != (b[2] >= .15):
            result.append(a + (.15-a[2]) / (b[2]-a[2]) * (b-a))
    return result


def render(vertices, colors, camera, heading, fov, pitch):
    h, p = map(math.radians, [heading, pitch])
    right = [math.cos(h), 0, math.sin(h)]
    forward = [math.sin(h)*math.cos(p), math.sin(p), -math.cos(h)*math.cos(p)]
    basis = np.stack([right, np.cross(right, forward), forward], axis=1)
    view = (vertices-camera) @ basis
    focal = W / (2*math.tan(math.radians(fov)/2))
    inverse_depth = np.zeros((H,W), np.float32)
    hits = np.full((H,W), -1, np.int32)
    for index in np.flatnonzero(view[:,:,2].max(axis=1) >= .15):
        v = view[index]
        if np.all(v[:,0] < -v[:,2]*W/(2*focal)) or np.all(v[:,0] > v[:,2]*W/(2*focal)):
            continue
        poly = clip(v) if v[:,2].min() < .15 else v
        for j in range(1,len(poly)-1):
            pts = np.array([poly[0], poly[j], poly[j+1]])
            x, y = W/2+focal*pts[:,0]/pts[:,2], H/2-focal*pts[:,1]/pts[:,2]
            x0, x1 = max(0,math.floor(min(x))), min(W-1,math.ceil(max(x)))
            y0, y1 = max(0,math.floor(min(y))), min(H-1,math.ceil(max(y)))
            den = (y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
            if x0>x1 or y0>y1 or abs(den)<1e-8:
                continue
            xx = np.arange(x0,x1+1)[None,:]+.5-x[2]
            yy = np.arange(y0,y1+1)[:,None]+.5-y[2]
            u = ((y[1]-y[2])*xx+(x[2]-x[1])*yy)/den
            v = ((y[2]-y[0])*xx+(x[0]-x[2])*yy)/den
            w = 1-u-v
            z = u/pts[0,2]+v/pts[1,2]+w/pts[2,2]
            depth = inverse_depth[y0:y1+1,x0:x1+1]
            mask = (u>=-1e-8)&(v>=-1e-8)&(w>=-1e-8)&(z>depth)
            depth[mask] = z[mask]
            hits[y0:y1+1,x0:x1+1][mask] = index
    pixels = colors[hits].copy()
    pixels[hits==-1] = [190,214,227]
    return pixels, hits


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('--url',help='Directorio servido que contiene modelo-ligero.json')
    parser.add_argument('--mallas',type=Path,required=True,help='Exportación de scripts/exportar-c11-revision.mjs')
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    meta = json.loads(load('modelo-ligero.json',args.url))
    raw = load('modelo-ligero.bin?v='+meta['version'],args.url)
    sha = hashlib.sha256(raw).hexdigest()
    assert sha.startswith(meta['version']) and len(raw)==20*meta['triangles']
    rows = np.frombuffer(raw,dtype='<i2').reshape(-1,10)[:meta['actualTriangles']]
    verts = rows[:,:9].reshape(-1,3,3) * meta['scale']
    palette = np.asarray([list(bytes.fromhex(c[1:])) for c in meta['palette']],dtype=np.uint8)
    colors = palette[rows[:,9]]
    cameras = json.loads((ROOT/'evidence/D1-12/20261110-modelado/camaras.json').read_text())
    name,lat,lon,heading,_,pitch,_ = next(c for c in cameras if c[0]=='foto-streetview')
    # La pose horizontal es la del visor. Esta proyección de cotejo abre el
    # campo horizontal lo suficiente para mostrar también los dos nichos.
    fov, eye = 103, 1.74
    camera = np.array([(lon+110.9547151)*97200,eye,(29.076115-lat)*110950])
    pixels,hits = render(verts, colors, camera, heading, fov, pitch)
    Image.fromarray(pixels).save(args.out/'bavispe-440x956.png')
    scene = json.loads(args.mallas.read_text())
    assert scene['worldSha256'] == meta['worldSha256'], 'Modelo ligero de otro mundo'
    observed = scene['observedStreet']
    wanted = {}
    for t in observed['grilleFaces']:
        key = tuple(sorted(tuple(v) for v in t['coordinates']))
        if len(set(key)) == 3:
            wanted.setdefault(key,set()).add(t['part'])
    groups = {part:[] for parts in wanted.values() for part in parts}
    for i, triangle in enumerate(rows[:,:9].reshape(-1,3,3)):
        key = tuple(sorted(tuple(v) for v in triangle.tolist()))
        for part in wanted.get(key, ()):
            groups[part].append(i)
    matrix = np.array(observed['matrix'])
    local = verts[:,:,[0,2]] - matrix[[12,14]]
    axis, normal = matrix[[0,2]], matrix[[8,10]]
    along,depth = local@axis, local@normal
    ymin,ymax = verts[:,:,1].min(1),verts[:,:,1].max(1)
    mid_x = along.mean(1)
    for label, bay in zip(('nicho-izquierdo','nicho-derecho','orificio-alto'),
                          (v for v in observed['bays'] if v['w'] < .5)):
        groups[label] = np.flatnonzero((abs(mid_x-bay['x'])<bay['w']/2)
            & (ymin>=bay['b']+.01) & (ymax<=bay['b']+bay['h']+.09)
            & (depth.mean(1)>.025) & (depth.mean(1)<.099))
    results = {}
    visible_counts = np.bincount(hits[hits>=0], minlength=len(verts))
    for label, ids in groups.items():
        ids = np.asarray(ids,dtype=int)
        mask = np.isin(hits,ids)
        yy,xx = np.where(mask)
        results[label] = {'triangulos':len(ids),'triangulos_con_primer_impacto':int((visible_counts[ids]>0).sum()),'pixeles_visibles':int(mask.sum()),'caja_px': [int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())] if len(xx) else None,'profundidad_media_sobre_pano_m':round(float(depth[ids].mean()),3) if len(ids) else None}
    report = {'sha256':sha,'version':meta['version'],'origen':args.url or 'archivo local','camara':name,'lat':lat,'lon':lon,'rumbo':heading,'pitch':pitch,'fov_horizontal':fov,'altura_ojo':eye,'viewport':[W,H],'prueba':'raster de profundidad perspectiva sobre todas las caras actuales del binario; una proyección de revisión, sin interfaz del navegador','fondo':'Azul claro = rayo sin impacto en esta proyección del binario, incluso al pie del muro. La continuidad del suelo se comprueba en la marcha 3D.','rasgos':results}
    (args.out/'bavispe.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(results,ensure_ascii=False))
    required = ['reja-baja-base','reja-baja-marco','reja-baja-barras','reja-baja-corona',
                'reja-alta-barras','reja-alta-aros','nicho-izquierdo','nicho-derecho','orificio-alto']
    for label in required:
        assert results[label]['triangulos_con_primer_impacto']>0, f'{label}: geometría ausente u ocluida'
        assert results[label]['pixeles_visibles']>12, f'{label}: detalle subpíxel o tapado en Bavispe'

if __name__=='__main__':
    main()
