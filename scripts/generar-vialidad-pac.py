"""Desde la raíz: python3 scripts/generar-vialidad-pac.py [--escribir].
Requiere osgeo.ogr con GEOS y los paquetes Node del tablero. No procesa
imágenes ni descarga datos. Es una sección gráfica, no una medición en sitio.
"""
import argparse
import gzip
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from osgeo import ogr

ogr.UseExceptions()
BASE = Path('public/levantamiento')
DESTINO = BASE / 'vialidad-pac-datos.js'


def leer(archivo):
    return json.loads(Path(archivo).read_text(encoding='utf-8'))


def node(codigo, datos=None):
    entrada = '' if datos is None else json.dumps(datos)
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', codigo], input=entrada, text=True))


def local(p):
    return (p[0]+110.9547151)*97200, (29.076115-p[1])*110950


def poligono(p):
    aro = p if p[0] == p[-1] else p+[p[0]]
    return ogr.CreateGeometryFromJson(json.dumps({
        'type': 'Polygon', 'coordinates': [aro]})).Buffer(0)


def linea(p):
    l = ogr.Geometry(ogr.wkbLineString)
    for x, z in p:
        l.AddPoint_2D(x, z)
    return l


def unir(formas):
    grupo = ogr.Geometry(ogr.wkbGeometryCollection)
    for f in formas:
        grupo.AddGeometry(f)
    return grupo.UnaryUnion()


def partes(g):
    if g.IsEmpty():
        return
    if g.GetGeometryName() == 'POLYGON':
        yield g
    elif g.GetGeometryName() in ('GEOMETRYCOLLECTION', 'MULTIPOLYGON'):
        for h in g:
            yield from partes(h)


def margen(g, d):
    return g.Buffer(d, 2)


def recortar(g, mascara, area, radio):
    # Restar después de simplificar. El último ajuste a centímetros nunca
    # debe acercar las caras al modelo tanto como para tocarlo.
    paños = g.SimplifyPreserveTopology(.064).Difference(mascara)
    paños = paños.SimplifyPreserveTopology(.007).SetPrecision(.01)
    return unir([p for p in partes(paños)
                 if p.Area() > area and not margen(p, -radio).IsEmpty()])


def inventario():
    # Usar las plantas ya ajustadas, incluida la unión de los doce casos
    # que carecen de planta única en el inventario del núcleo.
    with TemporaryDirectory() as d:
        archivo = Path(d) / 'huellas.json'
        subprocess.run(['node', 'scripts/exportar-huellas-inventario.mjs', archivo], check=True)
        inv = leer(archivo)
    plantas = [poligono(s['points']) for s in inv['plans']]
    plantas.extend(unir([poligono(t) for t in s['triangles']]) for s in inv['entries'])
    assert len(plantas) == 139
    datos = node("""
      import {VISUAL_FIT} from './public/levantamiento/ajuste-visual-data.js'
      import {PARAMENTO_SIDEWALKS} from './public/levantamiento/paramento-sidewalks.js'
      import {cuerpos} from './public/levantamiento/entorno-datos.js'
      import {emitirFrentes} from './public/levantamiento/calle-frentes.js'
      const superficies=VISUAL_FIT.surfaces.map(s=>[s.kind,
        (PARAMENTO_SIDEWALKS.find(t=>s.id===t.id)||s).triangles])
      emitirFrentes((a,b,c,k)=>{
        if(Math.max(a[1],b[1],c[1])>.2)return
        if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))>.004)
          superficies.push([k===0x636665?'road':'other',[a[0],a[2],b[0],b[2],c[0],c[2]]])
      })
      console.log(JSON.stringify({superficies,cuerpos:cuerpos.filter(c=>c[2]<.11).map(c=>c[5])}))
    """)
    for xy in datos['cuerpos']:
        plantas.append(poligono([(u/100,v/100) for u,v in zip(xy[::2],xy[1::2])]))
    calzada, resto = [], []
    for tipo, t in datos['superficies']:
        for i in range(0,len(t),6):
            p = poligono([t[j:j+2] for j in range(i,i+6,2)])
            (calzada if tipo == 'road' else resto).append(p)
    return unir(plantas), unir(calzada), unir(calzada+resto)


def calcular(sitios, edificios, vial, previo):
    manzanas = unir([poligono(list(map(local, s))) for s in sitios['manzanas']])
    pac = poligono(list(map(local, sitios['borde'])))
    espacio = pac.Difference(manzanas)
    vehiculos, peatones, servicio, corredor = [], [], [], []
    for via in sitios['vias']:
        eje = linea(list(map(local, via['trazo'])))
        tipo = via['tipo']
        if tipo in ['path','footway','pedestrian']:
            peatones.append(margen(eje, {'pedestrian':1.54, 'footway':.93, 'path':.82}[tipo]))
        elif tipo == 'service':
            servicio.append(margen(eje,1.9))
        else:
            semiancho = {'primary':3.85, 'tertiary':3.04, 'residential':1.88}[tipo]
            corredor.append(margen(eje,semiancho+4.15))
            # Chihuahua al llegar a Jesús García. El eje OSM roza la huella
            # sur de C48. Desplazar el dibujo entre las dos hileras dejando
            # el propio eje y los puntos de visita dentro del pavimento.
            if via['osm'] == 28704525:
                puntos = [(x, z-min(2.05,max(0,x-531)*.026)) for x,z in eje.GetPoints()]
                eje = linea(puntos)
            if via['osm'] == 676507741:
                # Terminar el ramal norte dentro de la calzada ajustada.
                pts = eje.GetPoints()
                pts[-1] = (pts[-1][0],pts[-1][1]-1.55)
                eje = linea(pts)
            vehiculos.append(margen(eje,semiancho))
    # Los cuatro remates de Chihuahua quedan entre dos calles del propio
    # modelo. Llevarlos al cruce OSM de No Reelección, sin extender el PAC.
    for via in leer(BASE/'data/osm-context.json')['elements']:
        osm = via['id']
        if osm not in (1295021906,28704532,1294624523,28788557,1294624525,25677819):
            continue
        pts = [local([p['lon'],p['lat']]) for p in via['geometry']]
        if osm in (28788557,1294624525):
            pts = [p for p in pts if p[0]>290]
        else:
            pts = [p for p in pts if -55<p[1]<-2]
        if osm == 1295021906:  # Juárez
            # Bordes de la boca sur en el paño «vial» del núcleo. Interpolar
            # el ancho hasta el siguiente cruce evita un diente en la unión.
            x, z = pts[0]
            vehiculos.append(poligono([(373.89,-38.48), (381.17,-38.48),
                                       (x+2.45,z), (x-2.45,z)]))
        elif len(pts)>1:
            if osm == 28704532:
                # La tapa de la calle secundaria no debe sobresalir
                # hacia la banqueta opuesta al llegar a Chihuahua.
                pts[0] = (pts[0][0],pts[0][1]+1.2)
            vehiculos.append(margen(linea(pts),3.16 if osm==25677819 else 2.45))

    # Al norte del Mercado faltan ejes en sitios.json. Usar el espacio
    # entre las manzanas de Guerrero y Monterrey hasta los paños de Noriega.
    norte = poligono([(80,-514),(280,-514),(280,-231),(80,-231)])
    paso = unir(peatones)
    entre_manzanas = espacio.Intersection(unir(corredor+[norte])).Difference(paso)
    # Entre C46-10 y C46-12 la hendidura de INEGI no es una
    # continuación del ramal OSM 28704532. El acceso queda a nivel de acera.
    acceso = poligono([(424,-72),(438,-72),(438,-54),(424,-54)])
    # Los ejes del remate oriental ya enlazan con No Reelección. Evitar
    # que los cortes de inventario creen pequeños ensanches aislados.
    cortes = poligono([(427,-51),(585,-49),(585,-38),(427,-38)])
    traza = unir([margen(entre_manzanas,-1.26).Difference(unir([acceso,cortes])),
                  *vehiculos,vial])
    mascara = unir([margen(edificios,.105), margen(previo,.026)])
    pista = recortar(traza,mascara,1.05,.18)
    mascara = unir([mascara,margen(pista,.028)])
    paseo = recortar(paso,mascara,1.6,.17)
    mascara = unir([mascara,margen(paseo,.028)])
    # Los accesos del interior de los predios sólo se conservan cuando
    # tienen salida al pavimento. Sin abrazar los patios con guarniciones.
    accesos = recortar(unir(servicio),mascara,2.4,.28)
    calzada = unir([pista,vial])
    accesos = unir([p for p in partes(accesos) if p.Distance(calzada)<.2])
    mascara = unir([mascara,margen(accesos,.028)])
    # La misma unión crea las esquinas y deja las bocacalles despejadas.
    # Incluir las dos orillas del tramo preexistente hasta el corte oriental.
    este = poligono([(290,-174),(410,-174),(410,-30),(290,-30)])
    zona = unir([margen(pista,2.2),este])
    # Ajustar el borde interior a los paramentos próximos. En los huecos
    # de la fachada se mantiene el alineamiento, sin entrar en los patios.
    # La franja occidental de Juárez conserva su retiro ajardinado.
    frentes = poligono([(380,-133),(390,-133),(390,-61),(438,-61),
                        (523,-56),(605,-55),(616,-53),(616,-46),
                        (389,-49),(381,-49)])
    banda = margen(calzada,1.36).Intersection(zona)
    remates = margen(calzada,3.05).Intersection(frentes)
    acera = recortar(unir([banda,remates]),mascara,.55,.126)
    return unir([pista,accesos]), paseo, acera


def verificar(sitios, edificios, previo, capas):
    nombres = ['calzada', 'andador', 'banqueta']
    completo = previo
    for nombre, capa in zip(nombres, capas):
        assert capa.IsValid() and not capa.Intersects(edificios), nombre
        assert not capa.Intersects(completo), nombre
        completo = completo.Union(capa)
        print(nombre, round(capa.Area(),1), 'm² gráficos')
    # Despreciar sólo la junta de unión. Recorrer la longitud geométrica,
    # no una muestra de puntos de cámara con paso variable.
    a, b = margen(previo,.035), margen(completo,.035)
    total = antes = despues = 0
    for via in sitios['vias']:
        if via['tipo']=='service':
            continue
        eje = linea(list(map(local,via['trazo'])))
        total += eje.Length()
        antes += eje.Intersection(a).Length()
        despues += eje.Intersection(b).Length()
        if via['osm']==28704525:
            oriente = linea(list(map(local,via['trazo'][:5])))
            assert oriente.Difference(b).Length()<.1
            print('Chihuahua a partir de Juárez', round(oriente.Length(),1), 'm continuos')
    print('Ejes sin servicio',round(total,1),'m. Antes',round(antes,1),'m. Después',round(despues,1),'m.')
    assert despues/total>.995


def codificar(capas):
    # Conservar coordenadas enteras en cm y servir los índices ya resueltos.
    # Cada paño mantiene los anillos interiores, sin tapar patios o isletas.
    datos = [[[[[round(x*100),round(z*100)] for x,z in ring.GetPoints()[:-1]]
               for ring in p] for p in partes(c)] for c in capas]
    malla = node("""
      import {ShapeUtils,Vector2} from 'three'
      import {readFileSync} from 'node:fs'
      import assert from 'node:assert/strict'
      const planos=JSON.parse(readFileSync(0,'utf8'))
      const poligonos=planos.map(capa=>capa.map(anillos=>{
        const [outer,...holes]=anillos.map(aro=>aro.map(([x,z])=>new Vector2(x,z)))
        const area=curva=>Math.abs(ShapeUtils.area(curva))
        const esperada=area(outer)-holes.reduce((s,h)=>s+area(h),0)
        const ind=ShapeUtils.triangulateShape(outer,holes)
        const v=[outer,...holes].flat()
        let suma=0
        for(const t of ind){
          const a=ShapeUtils.area(t.map(i=>v[i]))
          assert(a>0)
          suma+=a
        }
        assert.equal(suma,esperada)
        const deltas=v.flatMap((p,i)=>i?[p.x-v[i-1].x,p.y-v[i-1].y]:[p.x,p.y])
        return [deltas,ind.flat()]
      }))
      console.log(JSON.stringify(poligonos))
    """,datos)
    lineas = ['// scripts/generar-vialidad-pac.py · INEGI y OSM. Secciones estimadas, sin colisión.',
              '// Tres capas de paños [desplazamientos XZ en cm, índices]: asfalto, pasos, banquetas.',
              'export const pisos=[']
    for capa in malla:
        lineas.append('[')
        lineas.extend(json.dumps(p,separators=(',',':'))+',' for p in capa)
        lineas.append('],')
    lineas.append(']')
    return '\n'.join(lineas)+'\n'


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--escribir',action='store_true')
    args = p.parse_args()
    sitios = leer('public/recorrido/sitios.json')
    edificios, vial, previo = inventario()
    capas = calcular(sitios, edificios, vial, previo)
    verificar(sitios, edificios, previo, capas)
    datos = codificar(capas)
    print('Datos de vialidad',len(gzip.compress(datos.encode())),'bytes gzip')
    if args.escribir:
        DESTINO.write_text(datos,encoding='utf-8')
    else:
        assert datos == DESTINO.read_text(encoding='utf-8'), 'Regenerar con --escribir'
