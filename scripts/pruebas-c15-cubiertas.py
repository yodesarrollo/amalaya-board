"""M8-51 R2: verifica cubiertas en los bytes publicados, con aritmética exacta.

Uso: python3 scripts/pruebas-c15-cubiertas.py public
     python3 scripts/pruebas-c15-cubiertas.py http://127.0.0.1:4173/amalaya-board/
"""
import argparse
from collections import Counter
from fractions import Fraction
from hashlib import sha256
from itertools import combinations
import json
from math import hypot
from pathlib import Path
from struct import iter_unpack
from urllib.parse import urljoin
from urllib.request import urlopen


PASO = Fraction(1, 20)
JUNTA = ((512, 3648), (716, 3673))
NORTE_R1 = ((476, 3542), (722, 3542), (722, 3674), (510, 3648), (476, 3648))
NORTE_R2 = (*NORTE_R1[:3], *JUNTA[::-1], NORTE_R1[-1])
SUR = (*JUNTA, (716, 3776), (512, 3776))
PATIO = ((730, 3732), (868, 3732), (868, 3792), (730, 3792))


def leer_activos(raiz):
    def leer(ruta):
        if raiz.startswith(('http://', 'https://')):
            with urlopen(urljoin(raiz.rstrip('/') + '/', ruta), timeout=30) as respuesta:
                return respuesta.read()
        return (Path(raiz) / ruta.split('?')[0]).read_bytes()

    meta = json.loads(leer('levantamiento/modelo-ligero.json'))
    datos = leer(meta['url'])
    huella = sha256(datos).hexdigest()
    assert Fraction(str(meta['scale'])) == PASO
    assert huella.startswith(meta['version']) and len(datos) == meta['triangles'] * 20

    caras = [
        (tuple(zip(t[0:9:3], t[1:9:3], t[2:9:3])), meta['palette'][t[9]])
        for t in iter_unpack('<9hH', datos)
    ]
    return huella, caras


def aristas(poligono):
    return zip(poligono, (*poligono[1:], poligono[0]))


def lado(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])


def area_doble(poligono):
    return sum(a[0] * b[1] - a[1] * b[0] for a, b in aristas(poligono))


def area_interseccion(poligono, recorte):
    # Recorte convexo de Sutherland–Hodgman. Los cruces usan fracciones de celda.
    salida = list(poligono)
    if area_doble(recorte) < 0:
        recorte = recorte[::-1]
    for a, b in aristas(recorte):
        if not salida:
            return Fraction(0)
        entrada, salida = salida, []
        for anterior, actual in aristas(entrada):
            d_anterior = lado(a, b, anterior)
            d_actual = lado(a, b, actual)
            if (d_anterior < 0) != (d_actual < 0):
                t = Fraction(d_anterior, d_anterior - d_actual)
                salida.append(tuple(p + t * (q - p) for p, q in zip(anterior, actual)))
            if d_actual >= 0:
                salida.append(actual)
    return Fraction(abs(area_doble(salida)), 2) * PASO ** 2 if salida else Fraction(0)


def medida(area):
    return {'m2': float(area), 'm2_exacto': str(area)}


def comprobar_cubiertas(caras, norte):
    contornos = (norte, SUR)
    conjuntos = tuple(set(contorno) for contorno in contornos)
    cubiertas = ([], [])
    for indice, (vertices, color) in enumerate(caras):
        if color != '#e1ddd1' or not all(
            y == 81 and 476 <= x <= 722 and 3542 <= z <= 3776 for x, y, z in vertices
        ):
            continue
        planta = tuple((x, z) for x, _, z in vertices)
        propietarios = [j for j, conjunto in enumerate(conjuntos) if set(planta) <= conjunto]
        assert len(propietarios) == 1, (indice, vertices, 'cara de cubierta sin asignación única')
        cubiertas[propietarios[0]].append((indice, planta))

    bordes = []
    for contorno, triangulos in zip(contornos, cubiertas):
        assert len(triangulos) == len(contorno) - 2
        assert all(area_doble(planta) < 0 for _, planta in triangulos)
        assert sum(abs(area_doble(planta)) for _, planta in triangulos) == abs(area_doble(contorno))
        assert all(area_interseccion(a, b) == 0 for (_, a), (_, b) in combinations(triangulos, 2))
        dirigidas = Counter(arista for _, planta in triangulos for arista in aristas(planta))
        assert all(n == 1 for n in dirigidas.values())
        borde = {arista for arista in dirigidas if arista[::-1] not in dirigidas}
        assert borde == set(aristas(contorno[::-1]))
        bordes.append(borde)

    encimes = []
    total = Fraction(0)
    for i, a in cubiertas[0]:
        for j, b in cubiertas[1]:
            area = area_interseccion(a, b)
            if area:
                total += area
                encimes.append({'triangulos': [i, j], **medida(area)})

    compartidas = sorted(arista for arista in bordes[0] if arista[::-1] in bordes[1])
    return {
        'altura_m': float(81 * PASO),
        'cubiertas': {
            nombre: [{'indice': i, 'vertices_xz_en_celdas': planta} for i, planta in triangulos]
            for nombre, triangulos in zip(('113-norte', '113-sur'), cubiertas)
        },
        'encime': medida(total),
        'pares_con_encime': encimes,
        'aristas_compartidas_en_celdas': compartidas,
    }


def comprobar_patio(caras):
    piso = []
    for indice, (vertices, color) in enumerate(caras):
        xs, ys, zs = zip(*vertices)
        if max(xs) <= 730 or min(xs) >= 868 or max(zs) <= 3732 or min(zs) >= 3792:
            continue
        planta = tuple(zip(xs, zs))
        if max(ys) > 10:
            assert area_interseccion(planta, PATIO) == 0, (indice, 'patio cubierto sobre 0.50 m')
        if color == '#4d513d' and all(y == 2 for y in ys):
            piso.append((indice, planta))
    assert len(piso) == 2
    assert not area_interseccion(piso[0][1], piso[1][1])
    area_piso = sum(area_interseccion(planta, PATIO) for _, planta in piso)
    assert area_piso == Fraction(207, 10)
    return {'piso': medida(area_piso), 'triangulos_del_piso': [i for i, _ in piso],
            'proyeccion_sobre_0_50_m': medida(Fraction(0))}


def comprobar_vecinas(base, actual):
    def firma(caras):
        # Rotar los vértices preserva su sentido. Comparar el RGB desreferenciado.
        return Counter((min(v, v[1:] + v[:1], v[2:] + v[:2]), color) for v, color in caras)

    antes, despues = firma(base), firma(actual)
    salidas, entradas = antes - despues, despues - antes
    assert all(
        476 <= x <= 722 and 3542 <= z <= 3674
        for cambio in (salidas, entradas) for vertices, _ in cambio for x, _, z in vertices
    ), 'Se alteró alguna cara fuera del polígono de revisión de 113'
    return {'triangulos_retirados': salidas.total(), 'triangulos_incorporados': entradas.total(),
            'caras_alteradas_fuera_del_entorno_xz_del_113': 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raiz', help='URL del sitio servido o directorio public/dist')
    parser.add_argument('--r1', help='Directorio public equivalente del candidato R1')
    parser.add_argument('--base', help='Directorio public equivalente de fe15977')
    args = parser.parse_args()

    huella, caras = leer_activos(args.raiz)
    junta = comprobar_cubiertas(caras, NORTE_R2)
    assert junta['encime']['m2_exacto'] == '0'
    assert len(junta['aristas_compartidas_en_celdas']) == 1
    assert set(junta['aristas_compartidas_en_celdas'][0]) == set(JUNTA)
    junta['longitud_de_junta_m'] = float(PASO) * hypot(*(b - a for a, b in zip(*JUNTA)))
    junta['grieta_en_la_arista_m'] = 0
    pruebas = {'reticula_m': float(PASO), 'origen_indices': 0, 'binario_sha256': huella,
               'R2': junta, 'patio_114': comprobar_patio(caras)}
    if args.r1:
        hash_r1, caras_r1 = leer_activos(args.r1)
        antes = comprobar_cubiertas(caras_r1, NORTE_R1)
        assert antes['encime']['m2_exacto'] == '1377/10600'
        assert [p['triangulos'] for p in antes['pares_con_encime']] == [[28450, 28451], [28450, 28452]]
        pruebas['R1'] = {'binario_sha256': hash_r1, **antes}
    if args.base:
        hash_base, caras_base = leer_activos(args.base)
        pruebas['respecto_a_fe15977'] = {'binario_sha256': hash_base, **comprobar_vecinas(caras_base, caras)}
    print(json.dumps(pruebas, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
