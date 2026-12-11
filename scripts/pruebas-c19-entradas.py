"""Comprueba fachadas visibles y cruces con OSM en las mallas de exportar-c19.mjs.
Uso: /usr/bin/python3 scripts/pruebas-c19-entradas.py ESCENA.json RECIBO.json
Dependencias: NumPy y GDAL/OGR con GEOS, además de Node para leer las entradas reales.
"""
import argparse
import hashlib
import json
from math import sin, cos, radians
from pathlib import Path
import subprocess

import numpy as np
from osgeo import ogr

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('scene', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
scene = json.loads(args.scene.read_bytes())
layer = Path('public/levantamiento')
walk_osm = layer / 'visor/data/osm-context.json'
world_osm = layer / 'data/osm-context.json'
assert walk_osm.read_bytes() == world_osm.read_bytes()
ways = [w for w in json.loads(walk_osm.read_bytes())['elements']
        if w['type'] == 'way' and w.get('tags', {}).get('building') and len(w.get('geometry', [])) >= 4]

def polygon(points):
    ring = ogr.Geometry(ogr.wkbLinearRing)
    for x, z in points:
        ring.AddPoint_2D(x,z)
    ring.CloseRings()
    poly = ogr.Geometry(ogr.wkbPolygon)
    poly.AddGeometry(ring)
    return poly

osm = {w['id']:polygon([[(p['lon']+110.9547151)*97200, (29.076115-p['lat'])*110950]
                         for p in w['geometry']]) for w in ways}
buildings = scene['buildings']
entry_reader = """
import {c19WalkEntry} from './public/levantamiento/c19-entradas.js';
const ids=JSON.parse(process.argv[1]);
console.log(JSON.stringify(Object.fromEntries(ids.map(id=>[id,c19WalkEntry('?cuadra=C19&movement=walk&edificio='+id)]))));
"""
entries = json.loads(subprocess.check_output(['node', '--input-type=module','-e',entry_reader,
                                              json.dumps([b['id'] for b in buildings])]))
# Möller–Trumbore en ambas caras. El dueño del primer triángulo positivo
# detecta oclusión por edificios adyacentes, mobiliario, suelo o azoteas.
mesh_groups = {b['id']:b['triangles'] for b in buildings}
mesh_groups['contexto']=scene['context']['triangles']
vertices = np.concatenate([np.array([t[:9] for t in group]).reshape(-1,3,3)
                           for group in mesh_groups.values()])
owners = np.array([id for id, triangles in mesh_groups.items() for _ in triangles])
v0 = vertices[:,0]
edge1,edge2 = vertices[:,1]-v0, vertices[:,2]-v0
def first_hit(origin, heading, pitch):
    direction = np.array([sin(heading)*cos(pitch), sin(pitch), -cos(heading)*cos(pitch)])
    p = np.cross(direction,edge2)
    det = np.einsum('ij,ij->i',edge1,p)
    valid = abs(det)>1e-10
    det = np.where(valid, det, 1)
    delta = origin-v0
    q = np.cross(delta, edge1)
    u = np.einsum('ij,ij->i',delta,p)/det
    v = (q@direction)/det
    t = np.einsum('ij,ij->i', edge2, q)/det
    valid &= (u>=0)&(v>=0)&(u+v<=1)&(t>.001)
    assert np.any(valid), 'Sin impacto de cámara en el contexto'
    hit = np.argmin(np.where(valid,t,np.inf))
    return str(owners[hit]), round(float(t[hit]),4)

results = []
for building in buildings:
    id = building['id']
    parts = [polygon(section['points']) for section in building['sections']]
    intersections = {way:sum(p.Intersection(poly).GetArea() for p in parts if p.Intersects(poly))
                     for way,poly in osm.items()}
    overlaps = {way:area for way,area in intersections.items() if area > 1e-9}
    assert not overlaps, (id,overlaps)
    start = entries[id]
    origin = np.array([start['x'], 1.74, start['z']])
    heading = radians(start['headingDegrees'])
    owner,distance = first_hit(origin, heading, -.035)
    assert owner==id,(id,owner,distance)
    results.append({'unidad':id,'posicionXZ':[start['x'],start['z']],'rumbo':start['headingDegrees'],
                    'primerImpactoCentral':owner,'distancia_m':distance,'huellasOSMConAreaCompartida':overlaps})
out = {'metodo':'Proyección X/Z de secciones actuales contra todos los ways building en ambos contextos OSM. Primer impacto a 1.74 m, pitch -0.035 rad, sobre los triángulos de las nueve unidades y el contexto local exportado.',
       'numeroHuellasOSM':len(osm),'sha256OSM':hashlib.sha256(walk_osm.read_bytes()).hexdigest(),
       'sha256EscenaExportada':hashlib.sha256(args.scene.read_bytes()).hexdigest(), 'unidades':results}
args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
