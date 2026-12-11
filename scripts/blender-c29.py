"""Escena y comprobación M8-35. Ejecutar en Blender 4 desde el worktree integrado.

blender -b --factory-startup --python-exit-code 1 --python scripts/blender-c29.py -- --salida /tmp/c29 --render
Usa Node y el constructor del tablero para obtener exactamente los dos dueños del
paramento. En Blender un punto local (x, altura, z-sur) pasa a (x, -z, altura).
"""

import argparse
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ROOT = Path(__file__).resolve().parents[1]
# Se usa la misma detección que la fábrica; la banqueta abierta se expresa en tiras.
# Se exportan mallas de recorrido, con todas sus caras. No es el binario del móvil.
EXPORTAR = """
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {SHEET_PLANS} from './public/levantamiento/sheet-plan-data.js';
import {CUADRA_DETAILS} from './public/levantamiento/cuadra-detail-data.js';
import {crearMundoLigero} from './scripts/mundo-ligero.mjs';
import {frentesDeCalle,lineaDeFachada,loteDeCuadra} from './scripts/frentes-calle-lib.mjs';
const leer=async ruta=>JSON.parse(await readFile('public/levantamiento/'+ruta,'utf8'));
const ajuste=await leer('ajuste-visual/cuadras.json'), registro=await leer('cuadras.json');
const cuadra=registro.blocks.find(b=>b.id==='C29');
assert.equal(cuadra.cvegeo,'2603000013371029');
const borde=lineaDeFachada(ajuste,'C29'), lote=loteDeCuadra(ajuste,registro,'C29');
const banqueta=ajuste.surfaces.find(s=>s.id==='C29'&&s.kind==='sidewalk');
const {R,world}=await crearMundoLigero();
world.updateMatrixWorld(true);
const edificios=cuadra.buildingIds.map(id=>{
  const registros=CUADRA_DETAILS.filter(p=>p.block==='C29').flatMap(p=>p.buildings).filter(b=>b.id===id);
  assert.equal(registros.length,1,'Aplicar el registro de C29 exactamente una vez: '+id);
  const b=registros[0], owner=world.getObjectByName('Planta física · '+id);
  assert.equal(owner?.userData.frontageId,'cuadra-'+id);
  const base=SHEET_PLANS.find(p=>p.id===id), efectiva=owner.userData.fittedPlan;
  const correccion=ajuste.planCorrections.find(p=>p.id===id);
  assert.deepEqual(efectiva.points,correccion?.points??base.points);
  assert.deepEqual(efectiva.holes,base.holes);
  const aristas=frentesDeCalle(efectiva.points,borde);
  for(const e of aristas.filter(e=>e.calle)) assert(b.facades.some(f=>f.edge===e.edge&&(f.ciega||f.tipo||f.bays?.length)),'Sin fachada: '+id+'/'+e.edge);
  const mallas=[];
  owner.traverse(m=>{
    if(!m.isMesh||!m.visible)return;
    assert(!m.isInstancedMesh&&!Array.isArray(m.material),'Revisar cambio de representación: '+id);
    const g=m.geometry,p=g.attributes.position,vertices=[];
    for(let i=0;i<p.count;i++) vertices.push(new R.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).toArray());
    mallas.push({nombre:m.name,color:m.material.color.getHexString(),vertices,
      indices:g.index?Array.from(g.index.array):null,lite:m.userData.lite});
  });
  const colisiones=world.userData.navigationColliders.filter(c=>c.buildingId===id);
  assert(colisiones.length&&colisiones.every(c=>Math.abs(c.max.y-(b.height+.05))<.001));
  return {id,base:{points:base.points,heights:base.heightMeters},efectiva,aristas,altura:b.height,
    pretil:!!b.parapet,mallas,colisiones:colisiones.map(c=>[c.min.toArray(),c.max.toArray()])};
});
assert.deepEqual(edificios.map(b=>b.id).sort(),['C3-10','C3-11']);
process.stdout.write(JSON.stringify({lote,banqueta:banqueta.triangles,borde,edificios}));
"""


def exigir(ok, mensaje):
    if not ok:
        raise ValueError(mensaje)


def area_firmada(pol):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in lados(pol)) / 2


def lados(pol):
    return zip(pol, pol[1:] + pol[:1])


def triangulos(pol):
    puntos = pol[:-1] if pol[0] == pol[-1] else pol
    indices = tessellate_polygon([[Vector((x, z, 0)) for x, z in puntos]])
    tris = [[puntos[i] for i in cara] for cara in indices]
    exigir(abs(sum(abs(area_firmada(t)) for t in tris) - abs(area_firmada(puntos))) < .001,
           "La triangulación no conserva el área")
    return tris


def lado(a, b, p):
    return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])


def interseccion(t, recorte):
    """Área común entre dos triángulos o polígonos convexos, en metros cuadrados."""
    if any(max(p[k] for p in t) < min(p[k] for p in recorte) or
           max(p[k] for p in recorte) < min(p[k] for p in t) for k in (0, 1)):
        return 0.0
    if area_firmada(recorte) < 0:
        recorte = recorte[::-1]
    pol = t
    for a, b in lados(recorte):
        salida = []
        for p, q in lados(pol):
            u, v = lado(a, b, p), lado(a, b, q)
            if u >= 0:
                salida.append(p)
            if (u > 0 and v < 0) or (u < 0 and v > 0):
                salida.append([p[k] + (q[k] - p[k]) * u / (u - v) for k in (0, 1)])
        pol = salida
        if len(pol) < 3:
            return 0.0
    return abs(area_firmada(pol))


def compartida(piezas_a, piezas_b):
    return sum(interseccion(a, b) for a in piezas_a for b in piezas_b)


def distancia_segmento(p, a, b):
    v = [b[k] - a[k] for k in (0, 1)]
    l2 = sum(u*u for u in v)
    t = min(1, max(0, sum((p[k]-a[k])*v[k] for k in (0, 1)) / l2)) if l2 else 0
    return math.hypot(*(p[k]-a[k]-t*v[k] for k in (0, 1)))


def separacion(a, b):
    # Para polígonos ya comprobados disjuntos; el mínimo puede estar en un lado.
    return min(distancia_segmento(p, u, v)
               for p_ring, q_ring in ((a, b), (b, a)) for p in p_ring for u, v in lados(q_ring))


def superficie(pol, lotes, aceras):
    tris = triangulos(pol)
    area = abs(area_firmada(pol))
    return dict(area_m2=round(area, 6),
                fuera_INEGI_m2=round(max(0, area-compartida(tris, lotes)), 6),
                sobre_banqueta_m2=round(compartida(tris, aceras), 6))


def union_cajas(cajas):
    """Descompone la unión en rectángulos disjuntos antes de recortar en planta."""
    xs = sorted({extremo[0] for caja in cajas for extremo in caja})
    for izquierda, derecha in zip(xs, xs[1:]):
        tramos = sorted((a[2], b[2]) for a, b in cajas
                        if a[0] < derecha and b[0] > izquierda)
        unidos = []
        for inicio, fin in tramos:
            if unidos and inicio <= unidos[-1][1]:
                unidos[-1][1] = max(fin, unidos[-1][1])
            else:
                unidos.append([inicio, fin])
        for sur_min, sur_max in unidos:
            yield [(izquierda, sur_min), (derecha, sur_min),
                   (derecha, sur_max), (izquierda, sur_max)]


def xyz(p):
    return (p[0], -p[2], p[1])


def material(hexadecimal):
    nombre = '#' + hexadecimal
    if nombre in bpy.data.materials:
        return bpy.data.materials[nombre]
    def lineal(n):
        s = int(n, 16) / 255
        return s/12.92 if s <= .04045 else ((s+.055)/1.055)**2.4
    m = bpy.data.materials.new(nombre)
    rgba = tuple(lineal(hexadecimal[k:k+2]) for k in (0, 2, 4)) + (1,)
    m.diffuse_color = rgba
    m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgba
    shader.inputs['Roughness'].default_value = .9
    return m


def malla(nombre, vertices, caras, color, grupo):
    mesh = bpy.data.meshes.new(nombre)
    mesh.from_pydata(vertices, [], caras)
    mesh.update()
    exigir(not mesh.validate(), 'Malla inválida: '+nombre)
    obj = bpy.data.objects.new(nombre, mesh)
    grupo.objects.link(obj)
    mesh.materials.append(material(color))
    return obj


def agregar_edificio(e, lote, aceras, borde):
    clave, ef, h = e['id'], e['efectiva'], e['altura']
    grupo = bpy.data.collections.new(clave)
    bpy.context.scene.collection.children.link(grupo)
    pol, patios = ef['points'], ef['holes']
    exigir(len(e['base']['points']) == 4 and len(pol) == (4 if clave=='C3-10' else 5), clave+' planta')
    exigir(len(patios) == (1 if clave=='C3-10' else 0), clave+' patios')
    efectiva = superficie(pol, lote, aceras)
    exigir(efectiva['fuera_INEGI_m2'] < .001 and efectiva['sobre_banqueta_m2'] < .001, clave+' invasión de planta')
    huella_neta = abs(area_firmada(pol))-sum(abs(area_firmada(p)) for p in patios)
    patio_tris = [t for p in patios for t in triangulos(p)]
    cajas = list(union_cajas(e['colisiones']))
    invasion_patio = compartida(cajas, patio_tris)
    invasion_banqueta = compartida(cajas, aceras)
    exceso_lote = max(0, sum(abs(area_firmada(r)) for r in cajas) - compartida(cajas, lote))
    exigir(max(invasion_banqueta, exceso_lote) <= .001, clave+' colisiones fuera del lote o en banqueta')
    exigir(invasion_patio <= .001, f'{clave} colisiones invaden {invasion_patio:.6f} m² de patio')
    area_tapa, tapa_en_patio, remate, zmax = 0, 0, 0, -math.inf
    peor_fuera, peor_acera = 0, 0
    for j, m in enumerate(e['mallas']):
        vs = m['vertices']
        ix = range(len(vs)) if m['indices'] is None else m['indices']
        caras = list(zip(ix[::3], ix[1::3], ix[2::3]))
        obj = malla(f"{clave}-{j:02d} {m['nombre']}", [xyz(v) for v in vs], caras, m['color'], grupo)
        obj['unidad'] = clave
        zmax = max(zmax, max(v[1] for v in vs))
        for cara in caras:
            v = [vs[k] for k in cara]
            planta = [[p[0],p[2]] for p in v]
            area = abs(area_firmada(planta))
            if area <= .000001:
                continue
            peor_fuera = max(peor_fuera, area-compartida([planta], lote))
            peor_acera = max(peor_acera, compartida([planta], aceras))
            if m.get('lite') == 'top' and all(abs(p[1]-(h+.05)) < .001 for p in v):
                area_tapa += area
                tapa_en_patio += compartida([planta], patio_tris)
            if all(abs(p[1]-(h+.26)) < .001 for p in v):
                remate += area
    exigir(abs(area_tapa-huella_neta) < .005 and tapa_en_patio < .001, clave+' cubierta o patio')
    exigir(abs(zmax-(h+(.26 if e['pretil'] else .05))) < .001, clave+' coronación')
    exigir((remate>.001) == e['pretil'], clave+' pretil')
    exigir(max(peor_fuera, peor_acera) < .001, clave+' malla invade banqueta o sale del lote')
    return dict(inventario=superficie(e['base']['points'], lote, aceras), planta_efectiva=efectiva,
                puntos_efectivos=pol, altura_inventario_m=e['base']['heights'], altura_adoptada_m=h,
                cubierta_superior_m=round(h+.05,3), coronacion_m=round(zmax,3),
                pretil=e['pretil'], area_cara_superior_pretil_m2=round(remate,5),
                azotea_neta_m2=round(area_tapa,5), patio_abierto_m2=round(sum(abs(area_firmada(p)) for p in patios),5),
                cubierta_sobre_patio_m2=round(tapa_en_patio,6), solape_colisiones_patio_m2=round(invasion_patio,6),
                colisiones=len(e['colisiones']), solape_colisiones_banqueta_m2=round(invasion_banqueta,6),
                colisiones_fuera_INEGI_m2=round(exceso_lote,6),
                max_interseccion_triangulo_banqueta_m2=round(peor_acera,6),
                max_exceso_triangulo_fuera_INEGI_m2=round(peor_fuera,6),
                separacion_planta_banqueta_m=round(min(separacion(pol,r) for r in borde),6),
                aristas=e['aristas'])


def mirar(nombre, posicion, objetivo, fov, escala=None):
    cam = bpy.data.cameras.new(nombre)
    obj = bpy.data.objects.new(nombre, cam)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = posicion
    direccion = Vector(objetivo)-Vector(posicion)
    obj.rotation_euler = direccion.to_track_quat('-Z', 'Y').to_euler() if escala is None else (0,0,0)
    cam.angle = math.radians(fov)
    if escala:
        cam.type = 'ORTHO'
        cam.ortho_scale = escala
    return obj


def preparar_camaras(edificios):
    a, b = edificios[0]['efectiva']['points'][:2]
    v = Vector(b)-Vector(a)
    u = v.normalized()
    # El norte del 52 tiene orden positivo en el plano X/Z y normal hacia la calle.
    norte = Vector((u.y,-u.x))
    centro = (Vector(a) + Vector(b)) / 2
    # Margen total del 12 % por ambos extremos del frente a campo horizontal 65°.
    distancia = 1.12 * v.length / (2 * math.tan(math.radians(65) / 2))
    ojo = centro + norte * distancia
    frente = mirar('52-frente-norte',(ojo.x,-ojo.y,1.68),(centro.x,-centro.y,2.1),65)
    # Pose diagnóstica oeste reproducida del folio R2, cámara sin foto homóloga.
    x, y = (-110.95292132897961+110.9547151)*97200, (29.07560208132766-29.076115)*110950
    rumbo, pitch = map(math.radians, (72.36673485202222,6))
    direccion=Vector((math.sin(rumbo)*math.cos(pitch),math.cos(rumbo)*math.cos(pitch),math.sin(pitch)))
    pos=Vector((x,y,1.68))
    oeste = mirar('53-frente-oeste',pos,pos+direccion,76)
    esquina = mirar('C29-esquina',(156,-13,22),(184.5,-42,2),60)
    aerea = mirar('C29-aerea',(184,-42,70),(184,-42,0),50,60)
    return [frente,oeste,esquina,aerea]


def comprobar_rayos(edificios, camaras, reporte):
    bpy.context.view_layer.update()
    sc = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    for e, cam in zip(edificios,camaras):
        direccion = cam.rotation_euler.to_quaternion() @ Vector((0,0,-1))
        hit, _, _, _, obj, _ = sc.ray_cast(deps,cam.location,direccion,distance=60)
        exigir(hit and obj.get('unidad')==e['id'], cam.name+' no ve al propietario en su eje')
        reporte[e['id']]['dueno_en_eje_de_camara'] = obj['unidad']
        for hole in e['efectiva']['holes']:
            centro = sum((Vector(p) for p in hole), Vector((0,0))) / len(hole)
            muestras = [centro] + [centro.lerp(Vector(p),.6) for p in hole]
            for x,z in muestras:
                r = sc.ray_cast(deps,(x,-z,15),(0,0,-1),distance=16)
                exigir(not r[0], 'Patio obstruido por una cara en '+str((x,z)))
                exigir(not any(a[0]<x<b[0] and a[2]<z<b[2] for a,b in e['colisiones']), 'Colisión en patio')
            reporte[e['id']]['sondeos_verticales_libres'] = len(muestras)


def preparar_escena(lote, aceras):
    sc = bpy.context.scene
    for nombre,tris,cota,color in [('Lote INEGI · referencia',lote,-.03,'c7c2b0'),
                                   ('Banqueta abierta C29',aceras,.005,'b8b5af')]:
        vs = [(p[0],-p[1],cota) for t in tris for p in t]
        malla(nombre,vs,list(zip(range(0,len(vs),3),range(1,len(vs),3),range(2,len(vs),3))),color,sc.collection)
    sc.world = bpy.data.worlds.new('Luz de revisión')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.72,.77,.82,1)
    sol = bpy.data.lights.new('Sol de revisión','SUN')
    sol.energy=2.6
    ob = bpy.data.objects.new(sol.name,sol)
    sc.collection.objects.link(ob)
    ob.rotation_euler=(math.radians(30),math.radians(-25),math.radians(-30))
    sc.view_settings.view_transform='Standard'
    sc.render.engine='CYCLES'
    sc.cycles.samples=48
    sc.cycles.use_denoising=False
    sc.render.resolution_x,sc.render.resolution_y=960,660
    sc.render.resolution_percentage=100


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--salida',type=Path,required=True)
    p.add_argument('--render',action='store_true')
    args=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    out=args.salida.resolve()
    run=subprocess.run(['node','--input-type=module','-e',EXPORTAR],cwd=ROOT,stdout=subprocess.PIPE,check=True,text=True)
    datos=json.loads(run.stdout)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    lote = triangulos(datos['lote'])
    flat = datos['banqueta']
    aceras = [[flat[k:k+2] for k in range(i,i+6,2)] for i in range(0,len(flat),6)]
    edificios=sorted(datos['edificios'],key=lambda e:e['id'])
    reporte={e['id']:agregar_edificio(e,lote,aceras,datos['borde']) for e in edificios}
    pol_a,pol_b=[e['efectiva']['points'] for e in edificios]
    comun=compartida(triangulos(pol_a),triangulos(pol_b))
    exigir(comun<.001,'Solape entre 52 y 53')
    camaras=preparar_camaras(edificios)
    comprobar_rayos(edificios,camaras,reporte)
    preparar_escena(lote,aceras)
    sc=bpy.context.scene
    sc.unit_settings.system='METRIC'
    sc.camera = camaras[2]
    for pantalla in bpy.data.screens:
        for area in pantalla.areas:
            if area.type == 'VIEW_3D':
                vista = area.spaces.active
                vista.region_3d.view_perspective = 'CAMERA'
                vista.region_3d.view_camera_zoom = 4
                vista.shading.color_type = 'MATERIAL'
                vista.overlay.show_overlays = False
    out.mkdir(parents=True,exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'C29.blend'))
    informe=dict(cuadra='C29',INEGI='2603000013371029',unidades='metros de modelo',blender=bpy.app.version_string,
                 edificios=reporte,solape_cuerpos_m2=round(comun,6),distancia_entre_huellas_m=round(separacion(pol_a,pol_b),6),
                 camaras=[dict(nombre=c.name,xyz_blender=list(c.location),rotacion_euler_rad=list(c.rotation_euler),
                              tipo=c.data.type,fov_horizontal_grados=math.degrees(c.data.angle) if c.data.type=='PERSP' else None,
                              escala_ortografica_m=c.data.ortho_scale if c.data.type=='ORTHO' else None) for c in camaras])
    fuentes = (
        'scripts/blender-c29.py',
        'public/levantamiento/sheet-plan-data.js',
        'public/levantamiento/ajuste-visual/cuadras.json',
        'public/levantamiento/cuadras.json',
        'public/levantamiento/paramento-refinement.js',
        'public/levantamiento/cuadra-detail-data.js',
        'public/levantamiento/c29-52-data.js',
        'public/levantamiento/c29-53-data.js',
    )
    informe['sha256_fuentes'] = {
        ruta: hashlib.sha256((ROOT/ruta).read_bytes()).hexdigest() for ruta in fuentes
    }
    if args.render:
        for cam in camaras:
            sc.camera=cam
            sc.render.filepath=str(out/(cam.name+'.png'))
            bpy.ops.render.render(write_still=True)
    (out/'geometria.json').write_text(json.dumps(informe,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print('C29 comprobada:',out/'geometria.json')


if __name__ == '__main__':
    main()
