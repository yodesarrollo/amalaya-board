"""Clip existing sidewalk triangles only where reviewed building footprints now stand.
Does not change or invent road centerlines. Aerial/Street View controls are in paramento-data.js.
"""
import argparse
import json,subprocess
from pathlib import Path
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon
from shapely.ops import unary_union,triangulate
root=Path(__file__).resolve().parents[1]
# Las juntas de C30 conservan los entrantes y huecos del suelo recortado.
BANQUETAS_C30 = {'C30', 'C20', 'C21', 'C22'}

def triangular_banqueta(geometria):
 caras = []
 for tri in constrained_delaunay_triangles(geometria).geoms:
  a,b,c = [tuple(round(v,6) for v in punto) for punto in list(tri.exterior.coords)[:3]]
  # En el mundo XZ, orientar el producto vectorial hacia +Y para el rayo de suelo.
  normal_y = (b[1]-a[1])*(c[0]-a[0]) - (b[0]-a[0])*(c[1]-a[1])
  if normal_y == 0: continue
  vertices = [a,b,c] if normal_y > 0 else [a,c,b]
  inicio = vertices.index(min(vertices))
  caras.append(vertices[inicio:]+vertices[:inicio])
 union = unary_union([Polygon(cara) for cara in caras])
 if union.symmetric_difference(geometria).area > .001:
  raise ValueError('Teselación incompleta de la banqueta recortada')
 return [v for cara in sorted(caras) for punto in cara for v in punto]

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--juntas-c30',action='store_true',help='Regenerar sólo C20, C21, C22 y C30')
args=parser.parse_args()
raw=subprocess.check_output(['node','--input-type=module','-e',"import {FRONT_BUILDINGS,ROUND2_BUILDINGS,JOIN_REVIEWS} from './public/levantamiento/paramento-data.js';import {SHEET_PLANS} from './public/levantamiento/sheet-plan-data.js';import {VISUAL_FIT} from './public/levantamiento/ajuste-visual-data.js';console.log(JSON.stringify({front:[...FRONT_BUILDINGS,...ROUND2_BUILDINGS],joins:JOIN_REVIEWS,plans:SHEET_PLANS,fit:VISUAL_FIT}));"],cwd=root)
d=json.loads(raw);polys=[Polygon(b['points']) for b in d['front']]
for change in d['joins']:
 if any(p['id']==change['id'] for p in d['front']):continue
 p=next((x for x in d['fit']['planCorrections'] if x['id']==change['id']),None) or next(x for x in d['plans'] if x['id']==change['id'])
 points=[list(p) for p in p['points']]
 for v in change['vertices']:points[v['index']]=v['point']
 poly=Polygon(points)
 if not poly.is_valid:raise ValueError(change['id']+' invalid footprint')
 polys.append(poly)
cut=unary_union([p.buffer(.13,join_style=2) for p in polys]);out=[]
for s in d['fit']['surfaces']:
 if s['kind']!='sidewalk' or (args.juntas_c30 and s['id'] not in BANQUETAS_C30):continue
 ts=s['triangles'];g=unary_union([Polygon([(ts[j],ts[j+1]) for j in range(i,i+6,2)]) for i in range(0,len(ts),6)])
 if g.intersection(cut).area<.001:continue
 after=g.difference(cut)
 if s['id'] in BANQUETAS_C30:
  coordinates=triangular_banqueta(after)
 else:
  tris=[t for t in triangulate(after) if after.covers(t.representative_point()) and t.intersection(after).area>t.area-.00001]
  coordinates=[round(v,6) for t in tris for p in list(t.exterior.coords)[:3] for v in p]
 out.append({'id':s['id'],'removedArea':round(g.area-after.area,3),'triangles':coordinates})
destino=root/'public/levantamiento/paramento-sidewalks.js'
if args.juntas_c30:
 anterior=json.loads(destino.read_text().removeprefix('export const PARAMENTO_SIDEWALKS=').strip().removesuffix(';'))
 reemplazos={s['id']:s for s in out}
 if set(reemplazos)!=BANQUETAS_C30 or not BANQUETAS_C30.issubset(s['id'] for s in anterior):
  raise ValueError('Cambió el registro de banquetas C30')
 out=[reemplazos.get(s['id'],s) for s in anterior]
destino.write_text('export const PARAMENTO_SIDEWALKS='+json.dumps(out,separators=(',',':'))+';\n')
print('Reviewed sidewalks:',[(p['id'],p['removedArea']) for p in out])
