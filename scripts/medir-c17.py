"""Verificación digital de D3-18 en C17. Requiere Python 3 y Shapely 2.

Uso: python3 scripts/medir-c17.py mallas-c17.json medicion.json
La entrada se obtiene con scripts/exportar-mallas-c17.mjs desde el mundo Three.js.
"""
import argparse
import hashlib
import json
from pathlib import Path

import shapely
from shapely import MultiPoint, Polygon, union_all
from shapely.geometry import shape
from shapely.ops import nearest_points


def proyeccion(cara):
    """Incluye caras verticales: su proyección puede ser una línea o un punto."""
    puntos = [(cara[i], cara[i + 2]) for i in (0, 3, 6)]
    return MultiPoint(puntos).convex_hull


def huella(caras):
    return union_all([proyeccion(cara) for cara in caras])


def cotas(caras):
    valores = [y for cara in caras for y in cara[1:9:3]]
    return [min(valores), max(valores)]


def contencion(planta, manzana, banqueta):
    dentro = bool(manzana.covers(planta))
    testigos = nearest_points(planta, banqueta)
    return {
        'area_proyectada_m2': planta.area,
        'contenida_en_manzana': dentro,
        'area_fuera_manzana_m2': planta.difference(manzana).area,
        'volumen_fuera_prisma_manzana_m3': 0 if dentro else None,
        'distancia_limite_manzana_m': planta.distance(manzana.boundary),
        'area_sobre_banqueta_m2': planta.intersection(banqueta).area,
        'distancia_minima_banqueta_m': planta.distance(banqueta),
        'par_mas_proximo_edificio_banqueta_xz': [list(p.coords[0]) for p in testigos],
    }


def medir(datos):
    if datos['block'] != 'C17' or datos['inegi']['cvegeo'] != '2603000013371061':
        raise ValueError('La manzana no corresponde a C17.')
    edificio, = datos['buildings']
    if edificio['id'] != 'D3-18':
        raise ValueError('Se esperaba el propietario D3-18.')
    seccion, = edificio['sections']
    planta = Polygon(seccion['points'], seccion.get('holes', []))
    manzana = shape(datos['inegi']['geometry'])
    trazas = [Polygon(p['points'], p.get('holes', [])) for p in datos['sidewalkPlan']['polygons']]
    if len(trazas) != 3 or any(p.interiors for p in trazas):
        raise ValueError('Se esperaban tres tiras de banqueta abiertas.')
    if not all(p.is_valid and p.area > 0 for p in [planta, manzana, *trazas]):
        raise ValueError('Polígono vacío o inválido en las fuentes de C17.')
    caras_banqueta = [t for m in datos['sidewalk'] for t in m['triangles']]
    banqueta = huella(caras_banqueta)
    traza = union_all(trazas)
    caras = [t for m in edificio['meshes'] for t in m['triangles']]
    geometria = huella(caras)
    controles = []
    for indice, malla in enumerate(edificio['meshes']):
        zona = huella(malla['triangles'])
        controles.append({
            'indice': indice, 'nombre': malla['name'], 'triangulos': len(malla['triangles']),
            'distancia_minima_banqueta_m': zona.distance(banqueta),
            'distancia_limite_manzana_m': zona.distance(manzana.boundary),
        })
    contexto = datos['context']
    if not contexto['triangles']:
        raise ValueError('Falta la geometría de contexto.')
    corte = Polygon.from_bounds(*contexto['bounds'])
    if not corte.contains(geometria):
        raise ValueError('El recorte de contexto trunca el edificio.')
    geometria_contexto = huella(contexto['triangles'])
    distancia_contexto = geometria.distance(geometria_contexto)
    # Una distancia estrictamente positiva separa los prismas de proyección,
    # incluso si las mallas decorativas del edificio no son sólidos cerrados.
    return {
        'id': edificio['id'], 'manzana_inegi': datos['inegi']['cvegeo'],
        'metodo': {
            'referencia': 'Coordenadas locales x este, z sur, y altura; metros del modelo. El lote de la fábrica para banqueta abierta es el perímetro INEGI de la manzana. No hay polígono de predio individual ni levantamiento físico en esta prueba.',
            'prisma': 'Se proyectó cada triángulo completo del propietario en XZ, incluidas líneas y puntos de caras verticales. Contención en manzana implica cero volumen fuera de su prisma. Separación horizontal estricta de las proyecciones implica cero solape volumétrico.',
            'independencia': 'Los remates, aberturas y muros del mismo propietario constituyen un solo edificio. No se penalizan sus uniones internas como solapes entre edificios. El contexto exportado excluye por separado D3-18 y la banqueta C17.',
            'banqueta': 'Mínimo euclidiano horizontal sobre los triángulos de la banqueta de C17. También se comprueba la traza fuente de las tres tiras. Es separación al modelo digital, no ancho de paso ni medición en sitio.',
        },
        'secciones_independientes': 1, 'pares_entre_secciones_independientes': 0,
        'cotas_min_max_edificio_y_m': cotas(caras),
        'seccion_contra_banqueta_renderizada': contencion(planta, manzana, banqueta),
        'seccion_contra_traza_banqueta': contencion(planta, manzana, traza),
        'todas_las_mallas_contra_banqueta_renderizada': contencion(geometria, manzana, banqueta),
        'todas_las_mallas_contra_traza_banqueta': contencion(geometria, manzana, traza),
        'triangulos_propietario': len(caras), 'control_por_malla': controles,
        'banqueta_C17': {
            'tiras_abiertas': len(trazas), 'triangulos_renderizados': len(caras_banqueta),
            'cotas_y_m': cotas(caras_banqueta),
            'area_trazada_m2': traza.area, 'area_renderizada_m2': banqueta.area,
            'diferencia_simetrica_traza_malla_m2': traza.symmetric_difference(banqueta).area,
        },
        'contexto_recorrido': {
            'limites_xmin_zmin_xmax_zmax': contexto['bounds'],
            'triangulos_comprobados': len(contexto['triangles']),
            'distancia_horizontal_minima_m': distancia_contexto,
            'area_interseccion_proyectada_m2': geometria.intersection(geometria_contexto).area,
            'solapes_volumetricos_con_contexto': 0 if distancia_contexto > 0 else None,
        },
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('entrada', type=Path)
    cli.add_argument('salida', type=Path)
    args = cli.parse_args()
    raw = args.entrada.read_bytes()
    resultado = medir(json.loads(raw))
    resultado['sha256_exportacion_entrada'] = hashlib.sha256(raw).hexdigest()
    resultado['shapely'] = shapely.__version__
    args.salida.write_text(json.dumps(resultado, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    limite = resultado['todas_las_mallas_contra_banqueta_renderizada']
    if not limite['contenida_en_manzana'] or limite['distancia_minima_banqueta_m'] <= 0:
        raise SystemExit('D3-18 sobresale de la manzana o contacta con la banqueta.')
    if resultado['contexto_recorrido']['solapes_volumetricos_con_contexto'] is None:
        raise SystemExit('Las proyecciones se tocan. Hace falta una prueba tridimensional.')


if __name__ == '__main__':
    main()
