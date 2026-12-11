"""Mide el modelo del recorrido C16. Requiere Python 3 y Shapely 2.
Uso: python3 scripts/medir-geometria-c16.py mallas-c16.json resultado.json
"""
import argparse
import hashlib
import itertools
import json
import struct
from pathlib import Path

from shapely import MultiPoint, Polygon, box, union_all
from shapely.geometry import shape
from shapely.ops import nearest_points


def proyecto(t, altura=None):
    """Proyección XZ de la parte de cada triángulo en o sobre la cota y indicada."""
    pts = [t[0:3], t[3:6], t[6:9]]
    plena = MultiPoint([(x, z) for x, _, z in pts]).convex_hull
    if altura is None or min(p[1] for p in pts) >= altura:
        return plena
    coords = []
    for a, b in zip(pts, pts[1:] + pts[:1]):
        if a[1] >= altura:
            coords.append((a[0], a[2]))
        if (a[1] >= altura) != (b[1] >= altura):
            f = (altura - a[1]) / (b[1] - a[1])
            coords.append((a[0] + f*(b[0] - a[0]), a[2] + f*(b[2] - a[2])))
    # Un triángulo vertical siempre proyecta línea, incluso al interpolar una cota.
    return plena.intersection(MultiPoint(coords).convex_hull)


def triangulos(meshes):
    return [t for m in meshes for t in m['triangles']]


def limites(poly, lote, banqueta):
    nearest = nearest_points(poly, banqueta)
    return {'contenido_en_manzana_inegi': lote.covers(poly),
            'area_fuera_inegi_m2': poly.difference(lote).area,
            'distancia_al_limite_inegi_m': poly.distance(lote.boundary),
            'distancia_a_banqueta_m': poly.distance(banqueta),
            'area_sobre_banqueta_m2': poly.intersection(banqueta).area,
            'puntos_mas_proximos_xz': [[p.x, p.y] for p in nearest]}


def medir(datos):
    lote = shape(datos['inegi']['geometry'])
    banqueta = union_all([proyecto(t) for t in triangulos(datos['sidewalk'])])
    source = datos['sidewalkPlan']
    source_ring = union_all([Polygon(p['points'], p.get('holes', [])) for p in source['polygons']])
    rows, proyecciones = [], []
    for building in datos['buildings']:
        parts = building['sections'] or [building]
        planos = [Polygon(p['points'], p.get('holes', [])) for p in parts]
        if not all(p.is_valid and p.area > 0 for p in planos):
            raise ValueError('Planta inválida de ' + building['id'])
        pairs = []
        for (i, a), (j, b) in itertools.combinations(enumerate(planos), 2):
            inter = a.intersection(b)
            pairs.append({'a': parts[i]['part'], 'b': parts[j]['part'],
                          'area_comun_m2': inter.area, 'longitud_contacto_m': inter.length})
        triangles = triangulos(building['meshes'])
        projection = union_all([proyecto(t) for t in triangles])
        proyecciones.append(projection)
        rows.append({'id': building['id'], 'triangulos': len(triangles),
                     'cuerpos': limites(union_all(planos), lote, banqueta),
                     'todas_las_mallas': limites(projection, lote, banqueta),
                     'pares_de_secciones': pairs})
    if [b['id'] for b in datos['buildings']] != ['D3-16', 'D3-17']:
        raise ValueError('Las dos unidades esperadas son D3-16 y D3-17.')
    first, second = proyecciones
    area = first.intersection(second).area
    if area > 0:
        raise ValueError(f'La proyección se cruza ({area} m²): se requiere ensayo volumétrico 3D.')
    first_building = datos['buildings'][0]
    hole, = first_building['holes']
    patio = Polygon(hole)
    # La geometría de BufferAttribute guarda las coordenadas como Float32.
    patio_malla = Polygon([struct.unpack('<ff', struct.pack('<ff', *p)) for p in hole])
    altura = 0.10  # Por encima del piso, con cubierta superior a y=0.085 m.
    def cobertura(serie, objetivo):
        x0, z0, x1, z1 = objetivo.bounds
        geometries = []
        for t in serie:
            xs, zs = t[:9:3], t[2:9:3]
            if max(xs) < x0 or min(xs) > x1 or max(zs) < z0 or min(zs) > z1:
                continue
            geometries.append(proyecto(t, altura))
        return objetivo.intersection(union_all(geometries))
    muestra = [t for b in datos['buildings'] for t in triangulos(b['meshes'])]
    roof = cobertura(muestra, patio)
    context = cobertura(datos['context']['triangles'], patio)
    roof_mesh = cobertura(muestra + datos['context']['triangles'], patio_malla)
    obstructions = roof.union(context)
    boxes = [box(c['min'][0], c['min'][2], c['max'][0], c['max'][2])
             for b in datos['buildings'] for c in b['colliders'] if c['min'][1] < 1.5 < c['max'][1]]
    collision = patio.intersection(union_all(boxes))
    return {'inegi': datos['inegi']['cvegeo'], 'banqueta_cota_m': source['elevation'],
            'diferencia_simetrica_banqueta_malla_traza_m2': banqueta.symmetric_difference(source_ring).area,
            'edificios': rows, 'triangulos_edificios': sum(r['triangulos'] for r in rows),
            'pares_edificios': 1, 'distancia_minima_entre_edificios_xz_m': first.distance(second),
            'area_interseccion_entre_edificios_m2': area, 'volumen_comun_entre_edificios_m3': 0,
            'patio_D3_16': {'area_trazada_m2': patio.area, 'cota_de_sondeo_m': altura,
                            'area_del_hueco_en_malla_float32_m2': patio_malla.area,
                            'area_cubierta_del_hueco_en_malla_float32_m2': roof_mesh.area,
                            'area_cubierta_por_edificios_m2': roof.area,
                            'area_cubierta_por_contexto_m2': context.area,
                            'area_abierta_al_cielo_m2': patio.area-obstructions.area,
                            'porcentaje_abierto': 100*(1-obstructions.area/patio.area),
                            'centroide_xz': list(patio.centroid.coords[0]),
                            'centroide_abierto': not obstructions.covers(patio.centroid),
                            'centroide_libre_a_altura_1_5_m': not collision.covers(patio.centroid),
                            'area_de_cajas_de_colision_en_patio_a_1_5_m_m2': collision.area},
            'metodo': {'solape': 'Proyección XZ de todos los triángulos de los dos propietarios, con accesorios y salientes. Área de intersección cero implica volumen común cero.',
                       'limite': 'Prisma vertical del polígono INEGI de manzana. Si la proyección está contenida, el volumen exterior es cero. Este límite de inventario no deslinda predios.',
                       'banqueta': 'Distancia euclidiana horizontal al conjunto de triángulos de banqueta C16 en el mundo, con referencia a la traza de ajuste visual. Distancias digitales, sin verificación de campo.',
                       'patio': 'Proyección exhaustiva de las caras por encima del piso del patio, recortadas a y ≥ 0.10 m, e intersección con el hole de la ficha. Incluye contexto del mundo detallado en el recorte. Se repite sobre el contorno convertido a Float32 para controlar la deriva del perímetro al pasar de ficha a malla. Las cajas de navegación se evalúan por separado.'}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    contents = args.input.read_bytes()
    result = medir(json.loads(contents))
    result['sha256_mallas'] = hashlib.sha256(contents).hexdigest()
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
    for building in result['edificios']:
        limits = building['todas_las_mallas']
        if not limits['contenido_en_manzana_inegi'] or limits['area_sobre_banqueta_m2'] > 0:
            raise ValueError(f"{building['id']} rebasa el límite INEGI u ocupa la banqueta.")
    patio = result['patio_D3_16']
    if patio['area_cubierta_del_hueco_en_malla_float32_m2'] > 0 or not patio['centroide_abierto']:
        raise ValueError('El patio de D3-16 tiene cubierta sobre su hueco.')

    if not all(row['todas_las_mallas']['contenido_en_manzana_inegi'] for row in result['edificios']):
        raise SystemExit('Hay geometría de los edificios fuera del perímetro INEGI.')
    if result['patio_D3_16']['area_cubierta_del_hueco_en_malla_float32_m2'] > 0:
        raise SystemExit('Patio del modelo parcialmente cubierto.')


if __name__ == '__main__':
    main()
