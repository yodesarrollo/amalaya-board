"""Raster del binario servido y visibilidad por primer impacto en P14 y en Sufragio.
Uso: python scripts/verificar-124-ligero.py atribucion.json directorio-salida
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image


def clip_near(vertices):
    out = []
    for a, b in zip(vertices, vertices[1:] + vertices[:1]):
        if a[2] >= .15:
            out.append(a)
        if (a[2] >= .15) != (b[2] >= .15):
            out.append(a + (.15-a[2]) / (b[2]-a[2]) * (b-a))
    return out


def render(vertices, rgb, camera, yaw, pitch, fov, width=440, height=956):
    """First surface at the pixel centre; reciprocal depth for perspective."""
    yaw, pitch = map(math.radians, [yaw, pitch])
    facing = [math.sin(yaw)*math.cos(pitch), math.sin(pitch), -math.cos(yaw)*math.cos(pitch)]
    right = [math.cos(yaw), 0., math.sin(yaw)]
    cam = (vertices - camera) @ np.stack([right, np.cross(right, facing), facing], axis=1)
    f = width / (2*math.tan(math.radians(fov)/2))
    ids = np.full((height,width), -1, dtype=np.int32)
    depth = np.full(ids.shape, -np.inf)
    # Reject faces entirely outside any frustum plane before clipping.
    x, y, z = np.moveaxis(cam, 2, 0)
    active = np.any(z >= .15, axis=1)
    for coords, radius in [(x,width/2/f), (y,height/2/f)]:
        active &= np.any(coords >= -radius*z,axis=1) & np.any(coords <= radius*z,axis=1)
    for i in np.where(active)[0]:
        poly = clip_near(list(cam[i]))
        for k in range(1,len(poly)-1):
            tri = np.asarray([poly[0],poly[k],poly[k+1]])
            sx, sy = width/2 + f*tri[:,0]/tri[:,2], height/2 - f*tri[:,1]/tri[:,2]
            x0,x1 = max(0,int(np.floor(min(sx)))),min(width,int(np.ceil(max(sx)))+1)
            y0,y1 = max(0,int(np.floor(min(sy)))),min(height,int(np.ceil(max(sy)))+1)
            if x0 >= x1 or y0 >= y1:
                continue
            area = (sy[1]-sy[2])*(sx[0]-sx[2]) + (sx[2]-sx[1])*(sy[0]-sy[2])
            if abs(area) < 1e-8:
                continue
            ys,xs=np.ogrid[y0:y1,x0:x1]
            dx,dy=xs+.5-sx[2],ys+.5-sy[2]
            b0=((sy[1]-sy[2])*dx+(sx[2]-sx[1])*dy)/area
            b1=((sy[2]-sy[0])*dx+(sx[0]-sx[2])*dy)/area
            b2=1-b0-b1
            iz=b0/tri[0,2]+b1/tri[1,2]+b2/tri[2,2]
            region=depth[y0:y1,x0:x1]
            win=(b0>=0)&(b1>=0)&(b2>=0)&(iz>region)
            region[win]=iz[win]
            ids[y0:y1,x0:x1][win]=i
    pixels = np.full((height,width,3),[226,230,232],dtype='uint8')
    pixels[ids>=0]=rgb[ids[ids>=0]]
    return ids, Image.fromarray(pixels)


def measurements(root, provenance, output):
    metadata=json.loads((root/'modelo-ligero.json').read_text())
    assert metadata['version']==provenance['version']
    records=np.frombuffer((root/'modelo-ligero.bin').read_bytes(),dtype='<i2').reshape(-1,10)
    records=records[:metadata['actualTriangles']]
    vertices=records[:,:9].reshape(-1,3,3)*metadata['scale']
    palette=np.asarray([[int(h[i:i+2],16) for i in [1,3,5]] for h in metadata['palette']])
    rgb=palette[records[:,9]]
    owner=np.zeros(len(vertices),bool)
    features={}
    primitive={'Paramento · reja':'barrotes','Paramento · travesaño de reja':'travesaños',
               'Paramento · marquesina inclinada':'visera'}
    for span in provenance['spans']:
        if span['id']=='C3-09':
            indices=np.arange(span['first'],span['first']+span['count'])
            owner[indices]=True
            if span['part'] in primitive:
                features[primitive[span['part']]]=indices
    a,b=np.array([155.2,30.89]),np.array([166.73,27.69])
    u=(b-a)/np.linalg.norm(b-a)
    n=np.array([u[1],-u[0]])
    center=vertices.mean(axis=1)
    s=(center[:,[0,2]]-a)@u
    outward=(center[:,[0,2]]-a)@n
    blue=owner&(s>=0)&(s<=np.linalg.norm(b-a))&(abs(outward)<.04)
    features['muro azul']=np.where(blue&(rgb[:,2]>rgb[:,1])&(rgb[:,1]>rgb[:,0]*1.9)&(center[:,1]<4.1))[0]
    for name,x,w,y,h in [('ventana oeste',2.05,1.1,1.03,1.1),('acceso',5.45,.94,.05,2.14),
                         ('ventana este',8.85,1.23,1.,1.28)]:
        panel=owner&(abs(s-x)<w/2)&(abs(outward-.06)<.04)&(center[:,1]>y-.03)&(center[:,1]<y+h+.1)
        for detail in primitive.values():
            panel[features[detail]]=False
        features[name]=np.where(panel)[0]
    expected={'barrotes':10,'travesaños':4,'visera':12,'ventana oeste':2,'acceso':2,'ventana este':2}
    for name,count in expected.items():
        assert len(features[name])==count, (name,len(features[name]))
    front=a+u*5.45+n*7.5
    cameras=[('P14',[177.80796,2.5,6.90109],207.,0.,70.),
             ('frontal',[front[0],1.65,front[1]],math.degrees(math.atan2(-n[0],n[1])),2.,78.)]
    result={'version':metadata['version'],'viewport':[440,956],
            'metodo':'Raster de profundidad perspectiva sobre todos los triángulos del modelo actual del binario. Colores horneados del visor, sin textura de aérea. La pose P14 es aproximada. Se cuenta el píxel de la superficie más cercana.', 'camaras':{}}
    for name,position,heading,pitch,fov in cameras:
        ids,picture=render(vertices,rgb,np.array(position),heading,pitch,fov)
        rows={tag:{'caras':len(indices),'pixeles':int(np.isin(ids,indices).sum())} for tag,indices in features.items()}
        if name=='frontal':
            assert all(v['pixeles']>0 for v in rows.values()), rows
        result['camaras'][name]={'posicionXYZ':position,'rumbo':heading,'inclinacion':pitch,'fovHorizontal':fov,'rasgos':rows}
        picture.save(output/f'124-lod-{name}.png')
    (output/'124-lod-visibilidad.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('atribucion',type=Path)
    parser.add_argument('salida',type=Path)
    args=parser.parse_args()
    args.salida.mkdir(parents=True,exist_ok=True)
    measurements(Path('public/levantamiento'),json.loads(args.atribucion.read_text()),args.salida)
