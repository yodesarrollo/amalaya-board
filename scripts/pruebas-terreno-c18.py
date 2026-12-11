"""Measure terrain and full building meshes in world coordinates. Python 3, numpy, shapely 2."""
import argparse
import hashlib
from collections import defaultdict
import json
from pathlib import Path

import numpy as np
import shapely
from shapely.strtree import STRtree


def terrain(path):
    doc = json.loads(path.read_text())
    ground, hill = doc['meshes']
    assert ground['name'].startswith('Plano de suelo regional')
    vertices = np.asarray(hill['vertices'])
    triangles = vertices[np.asarray(hill['indices']).reshape(-1, 3)]
    projected = shapely.polygons(triangles[:, :, [0, 2]])
    return {'mesh': hill, 'floor': max(v[1] for v in ground['vertices']), 'tri': triangles,
            'plan': projected, 'tree': STRtree(projected), 'coverage': shapely.union_all(projected)}


def building(owner):
    vertices = np.array([row[:9] for mesh in owner['meshes'] for row in mesh['triangles']]).reshape(-1, 3, 3)
    # Walls vertical in plan project to lines. hulls retain those lines.
    projected = shapely.convex_hull(shapely.multipoints(vertices[:, :, [0, 2]]))
    return shapely.union_all(projected), float(vertices[:, :, 1].min())


def stats(model, shape, bottom):
    pieces = []
    highest = None
    for i in model['tree'].query(shape, predicate='intersects'):
        hit = shape.intersection(model['plan'][i])
        tri = model['tri'][i]
        system = np.c_[tri[:, 0], tri[:, 2], np.ones(3)]
        if abs(np.linalg.det(system)) < 1e-11:
            continue
        slope = np.linalg.solve(system, tri[:, 1])
        coords = shapely.get_coordinates(hit)
        top = float(np.max(np.c_[coords, np.ones(len(coords))] @ slope))
        highest = max(highest, top) if highest is not None else top
        pieces.append(hit)
    area = shapely.union_all(pieces).area if pieces else 0
    return {'separacionHorizontalM':shape.distance(model['coverage']), 'proyeccionComunM2':area,
            'cotaMaxCerroEnProyeccionM':highest, 'cotaInferiorEdificioM':bottom,
            'holguraVerticalMinGarantizadaM': None if highest is None else bottom - highest}


def check_seams(before, after):
    """Contrastar Y al mismo XZ en cada lado de una arista o unión en T.

    Incluye las hijas de una misma cara y las caras vecinas que compartían la
    arista original. Los pliegues radiales no son vecinos por mera proyección.
    """
    partitions = dict(after['mesh']['ajuste']['particiones'])
    src, dst = before['tri'], after['tri']
    children = {}
    edge_owners = defaultdict(set)
    cursor = 0
    for i, tri in enumerate(src):
        count = partitions.get(i, 1)
        children[i] = np.arange(cursor, cursor + count)
        if i not in partitions:
            assert np.array_equal(tri, dst[cursor]), i
        cursor += count
        for a, b in zip(tri, np.roll(tri, -1, axis=0)):
            edge_owners[tuple(sorted((tuple(a), tuple(b))))].add(i)
    assert cursor == len(dst)
    comparisons = 0
    maximum = 0
    # Float32 en la región de C18 tiene paso máximo de 0.00001526 m en XZ.
    tol_xz = 2e-5
    for original in partitions:
        parent = src[original]
        own = children[original]
        for index in own:
            tri = dst[index]
            for a, b in zip(tri, np.roll(tri, -1, axis=0)):
                xz = [0, 2]
                direction = b[xz] - a[xz]
                length2 = direction @ direction
                if length2 == 0:
                    continue
                owners = {original}
                for va, vb in zip(parent, np.roll(parent, -1, axis=0)):
                    edge = shapely.LineString([va[xz], vb[xz]])
                    if all(edge.distance(shapely.Point(x[xz])) <= tol_xz for x in (a,b)):
                        owners.update(edge_owners[tuple(sorted((tuple(va), tuple(vb))))])
                others = np.concatenate([children[i] for i in owners])
                points = dst[others[others != index]].reshape(-1, 3)
                if len(points) == 0:
                    continue
                uv = points[:, xz] - a[xz]
                frac = (uv @ direction) / length2
                on = ((frac >= 0) & (frac <= 1) &
                      (np.linalg.norm(uv - frac[:, None] * direction, axis=1) <= tol_xz))
                if on.any():
                    errors = abs(a[1] + frac[on] * (b[1] - a[1]) - points[on,1])
                    maximum = max(maximum, float(errors.max()))
                    comparisons += int(on.sum())
    assert comparisons > 0 and maximum < 0.0001, (comparisons, maximum)
    return {'comparacionesAristaVertice':comparisons, 'saltoVerticalMaxM':maximum,
            'umbralXZparaCoincidenciaM':tol_xz, 'umbralSaltoVerticalM':0.0001}


def surface_crossing(model, owner):
    """Un segmento de cruce entre dos triángulos 3D aleja la duda de una mera cota."""
    for mesh in owner['meshes']:
        for row in mesh['triangles']:
            face = np.array(row[:9]).reshape(3,3)
            xz = face[:, [0,2]]
            hull = shapely.convex_hull(shapely.multipoints(xz))
            for i in model['tree'].query(hull, predicate='intersects'):
                tri = model['tri'][i]
                system = np.c_[tri[:, 0], tri[:, 2], np.ones(3)]
                if abs(np.linalg.det(system)) < 1e-11:
                    continue
                slope = np.linalg.solve(system, tri[:, 1])
                distances = face[:,1] - np.c_[xz, np.ones(3)] @ slope
                if min(distances) >= -1e-8 or max(distances) <= 1e-8:
                    continue
                hits = []
                for j in range(3):
                    k = (j+1) % 3
                    if distances[j] * distances[k] < 0:
                        f = distances[j] / (distances[j] - distances[k])
                        hits.append(xz[j] + (xz[k]-xz[j])*f)
                    elif distances[j] == 0:
                        hits.append(xz[j])
                if len(hits) < 2:
                    continue
                clipped = shapely.LineString(hits).intersection(model['plan'][i])
                if clipped.length > 1e-5:
                    coords = shapely.get_coordinates(clipped)
                    points = [[float(x), float(slope @ [x,z,1]), float(z)] for x,z in coords]
                    return {'id':owner['id'],'trianguloCerro':int(i),
                            'extremosXYZm':points, 'longitudM':float(np.linalg.norm(
                                np.array(points[0])-np.array(points[-1])))}
    return None


def audit(mesh_file, before_path, after_path):
    before, after = terrain(before_path), terrain(after_path)
    owners = json.loads(mesh_file.read_text())['buildings']
    assert len(owners) == 21
    rows = []
    for owner in owners:
        shape, bottom = building(owner)
        row = {'id':owner['id'], 'base':stats(before,shape,bottom), 'candidato':stats(after,shape,bottom),
               'separacionPlanoRegionalM':bottom-after['floor']}
        gap = row['candidato']['holguraVerticalMinGarantizadaM']
        assert row['separacionPlanoRegionalM']>0 and (gap is None or gap>0),row
        rows.append(row)
    culprit = [r for r in rows if (r['base']['holguraVerticalMinGarantizadaM'] is not None and
                                    r['base']['holguraVerticalMinGarantizadaM'] < 0)]
    assert [r['id'] for r in culprit]==['D3-12'],culprit
    before_hit = surface_crossing(before, next(o for o in owners if o['id']=='D3-12'))
    assert before_hit is not None
    seams = check_seams(before, after)
    # Outside triangles are byte-identical in world positions. The clipping
    # partitions each intersected original face, including radial folds.
    keys = lambda ts: {tuple(t.flatten()) for t in ts}
    identical = len(keys(before['tri']) & keys(after['tri']))
    delta_union = after['coverage'].symmetric_difference(before['coverage']).area
    delta_sum = float(sum(shapely.area(after['plan']))-sum(shapely.area(before['plan'])))
    assert delta_union<0.001 and abs(delta_sum)<0.001,(delta_union,delta_sum)
    assert len(before['tri'])-identical==after['mesh']['ajuste']['triangulosOriginalesAfectados']
    return {'metodo':'Proyección horizontal XZ de Three.js de todas las caras por dueño; altura máxima de cada plano del DEM recortado a esa proyección frente a la cota inferior del edificio. Se conserva la multiplicidad de caras en pliegues radiales.',
            'sha256_mallas':hashlib.sha256(mesh_file.read_bytes()).hexdigest(),
            'sha256_superficies_base':hashlib.sha256(before_path.read_bytes()).hexdigest(),
            'sha256_superficies_candidato':hashlib.sha256(after_path.read_bytes()).hexdigest(),
            'cruceComprobadoBase':before_hit,'continuidad':seams,
            'antes':len(before['tri']),'despues':len(after['tri']),'carasOriginalesIdenticas':identical,
            'reglaGrafica':after['mesh']['ajuste'],'difCoberturaProyectadaM2':delta_union,
            'difAreaSumadaCarasM2':delta_sum, 'edificiosConPenetracionDespues':0, 'edificios':rows}


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for field in ('buildings','before','after','out'):
        parser.add_argument(field,type=Path)
    a=parser.parse_args()
    result=audit(a.buildings,a.before,a.after)
    a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k!='edificios'},ensure_ascii=False))
    print(json.dumps(result['edificios'][17],ensure_ascii=False))
