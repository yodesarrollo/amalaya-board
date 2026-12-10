#!/usr/bin/env python3
"""Auditoría reproducible de la geometría de revisión de 51/B3-05 (C28).

Desde la raíz, con Node en PATH y sin instalar paquetes de Python:
  python3 scripts/blender-c28.py --json /tmp/C28.json
  blender -b --factory-startup --python-exit-code 1 -P scripts/blender-c28.py -- --exigir-portal --blend /tmp/C28.blend
--repo permite indicar otro worktree. Sólo se escriben las salidas solicitadas.
Los metros pertenecen al modelo visual. La escena es el propietario compilado,
antes de generar el binario móvil. La prueba no certifica medidas de campo.
"""
import argparse
import hashlib
import itertools
import json
import math
from pathlib import Path
import subprocess
import sys


PUBLIC = Path('public/levantamiento')
HISTORY = PUBLIC / 'evidence/C28/20261110-modelado'
PLANS = PUBLIC / 'ajuste-visual/cuadras.json'
INVENTORY = PUBLIC / 'evidence/B3-05/20261006-01-cierre.json'
MODULE = PUBLIC / 'c28-51-data.js'
EPS = 1e-8
EXPECTED_PARTS = {'51-esquina', '51-cuarto', '51-obregon', '51-blanco'}
EXPECTED_CAMS = {'foto-r001-14', 'foto-r002-1', 'abasolo', 'obregon', 'esquina',
                 'obregon-oriente', 'aerea', 'aerea-suroeste'}

# La fábrica expande las fachadas tipológicas. El propietario incluye las
# aberturas, marcos, relieves y equipos tal como los compila el mundo de Three.
READ_WORLD = r"""
import {C28_51} from './public/levantamiento/c28-51-data.js';
import {fachada} from './public/levantamiento/fabrica-fachadas.js';
import {crearMundoLigero} from './scripts/mundo-ligero.mjs';
const building=C28_51.buildings.find(b=>b.id==='B3-05');
if (C28_51.block!=='C28' || !building?.normalizeSections) throw Error('Sin secciones C28 normalizadas');
const sections=building.sections.map(s=>({...s,facades:s.facades.map(f=>
  f.tipo && !f.bays ? {...f,...fachada(s.points,f.edge,s.height,f.tipo,f)} : f)}));
const {R,world}=await crearMundoLigero();
world.updateMatrixWorld(true);
const owners=[];
world.traverse(o=>{if(o.userData.buildingId==='B3-05' && o.userData.blockReview==='C28') owners.push(o)});
if (owners.length!==1) throw Error('Propietarios efectivos de B3-05: '+owners.length);
const meshes=[];
owners[0].traverse(m=>{
  if(!m.isMesh || !m.visible) return;
  if(m.isInstancedMesh || Array.isArray(m.material)) throw Error('Revisar nuevo formato de malla');
  const pos=m.geometry.attributes.position, index=m.geometry.index, xyz=[];
  for(let i=0;i<(index?.count??pos.count);i++) {
    const v=new R.Vector3().fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(m.matrixWorld);
    xyz.push([v.x,v.y,v.z]);
  }
  meshes.push({name:m.name,color:m.material.color.getHexString(),xyz});
});
console.log(JSON.stringify({sections,meshes}));
"""


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_json(root, name):
    return json.loads((root / name).read_text(encoding='utf-8'))


def cross(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])


def edges(poly):
    return zip(poly, poly[1:] + poly[:1])


def area(poly):
    return sum(cross(poly[0], a, b) for a, b in edges(poly)) / 2


def inside_margin(point, hole):
    """Distancia firmada a los semiplanos del lote convexo. Positiva dentro."""
    return min(cross(a, b, point)/math.dist(a, b) for a, b in edges(hole))


def slices(poly, x):
    endpoints = sorted(a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])
                       for a, b in edges(poly) if min(a[0], b[0]) < x < max(a[0], b[0]))
    return list(zip(endpoints[::2], endpoints[1::2]))


def intersection_area(left, right):
    """Integral exacta por franjas de dos polígonos simples, incluso cóncavos.

    Entre vértices e intersecciones de aristas la longitud común de la sección
    vertical es lineal. El valor en el punto medio integra esa franja completa.
    """
    xs = {p[0] for p in left + right}
    for (a, b), (c, d) in itertools.product(edges(left), edges(right)):
        ab_c, ab_d = cross(a, b, c), cross(a, b, d)
        cd_a, cd_b = cross(c, d, a), cross(c, d, b)
        if ab_c*ab_d < 0 and cd_a*cd_b < 0:
            t = cd_a/(cd_a-cd_b)
            xs.add(a[0]+t*(b[0]-a[0]))
    cuts = sorted(xs)
    total = 0.
    for lo, hi in zip(cuts, cuts[1:]):
        if hi-lo < EPS:
            continue
        x = (lo+hi)/2
        common = sum(max(0., min(b, d)-max(a, c))
                     for (a, b), (c, d) in itertools.product(slices(left, x), slices(right, x)))
        total += common * (hi-lo)
    return total


def facade_slice(tris, a, direction, outward, height):
    """Segmentos del corte de la malla en coordenadas (estación, relieve)."""
    segments = []
    for color, points in tris:
        cut = []
        for p, q in edges(points):
            if (p[1] > height) != (q[1] > height):
                f = (height-p[1])/(q[1]-p[1])
                x, z = p[0]+f*(q[0]-p[0])-a[0], p[2]+f*(q[2]-p[2])-a[1]
                cut.append((x*direction[0]+z*direction[1], x*outward[0]+z*outward[1]))
        if len(cut) == 2 and any(abs(v) < .45 for _, v in cut):
            segments.append((*cut, color))
    return segments


def hits(segments, distance):
    """Superficies en orden de profundidad sobre la normal del frente."""
    found = []
    for (u, v), (j, k), color in segments:
        if min(u, j) < distance < max(u, j):
            depth = v + (k-v)*(distance-u)/(j-u)
            if abs(depth) < .45:
                found.append((depth, color))
    return sorted(found, reverse=True)


def portal(section, tris, meshes):
    # Eje P14 y alto publicados en el paquete de noviembre. El dintel se
    # revisa a media altura y los barrotes en el corte horizontal del paño.
    a, b = section['points'][:2]
    length = math.dist(a, b)
    ux, uz = (b[0]-a[0])/length, (b[1]-a[1])/length
    side = 1 if area(section['points']) > 0 else -1
    direction, outward = (ux,uz), (side*uz,-side*ux)
    face = next(f for f in section['facades'] if f['edge']==0)
    door = next(bay for bay in face['bays'] if bay['x']==2.4)
    stone = door['frameColor'].lstrip('#')
    lintel = max((b for b in face['bands'] if b.get('color')==door['frameColor']),
                 key=lambda b:b['y'])
    segments = facade_slice(tris, a, direction, outward, lintel['y']+.05)
    left, right = lintel['x']-lintel['w']/2, lintel['x']+lintel['w']/2
    # Todos los vértices del corte y los cambios de orden por cruce de dos
    # superficies dividen el dintel en intervalos de color frontal constante.
    cuts = {left,right}
    def add_cut(x):
        if left < x < right:
            cuts.add(x)
    for p,q,color in segments:
        add_cut(p[0])
        add_cut(q[0])
    for (a1,a2,_),(b1,b2,_) in itertools.combinations(segments,2):
        ca, cb = cross(a1,a2,b1), cross(a1,a2,b2)
        cc, cd = cross(b1,b2,a1), cross(b1,b2,a2)
        if ca*cb < 0 and cc*cd < 0:
            add_cut(a1[0]+cc/(cc-cd)*(a2[0]-a1[0]))
    cuts = sorted(cuts)
    width = 0.
    for lo, hi in zip(cuts,cuts[1:]):
        contact = hits(segments, (lo+hi)/2)
        if contact and contact[0][1] == stone:
            width += hi-lo
    # Tolerancia numérica para la conversión del motor a Float32; no es
    # tolerancia de levantamiento ni una afirmación sobre el portal físico.
    continuous = abs(width-lintel['w']) < 1e-4
    report = dict(ancho_dintel_declarado_m=lintel['w'], piedra_visible_en_corte_m=round(width,6),
                  altura_del_corte_m=round(lintel['y']+.05,6), dintel_continuo=continuous, pano_verificado=False)
    panel = door.get('upperGrille')
    if panel:
        expected = {'B3-05 · paño de puerta','B3-05 · barrotes de puerta'}
        require(expected.issubset({m['name'] for m in meshes}), 'Faltan mallas del portal en B3-05')
        band = facade_slice(tris, a, direction, outward, .05+door['b']+panel['sill']+.487*panel['h'])
        n = panel['bars']
        require(n >= 1 and panel['w'] < door['w'] and panel['sill']+panel['h'] <= door['h'],
                'Dimensiones del paño incompatibles con la puerta')
        pitch = panel['w']/(n+1)
        start = door['x']-panel['w']/2
        for i in range(1,n+1):
            cut = hits(band,start+i*pitch+.003)
            require(cut and cut[0][1] == panel['barColor'].lstrip('#'), 'Barrote oculto o ausente')
        for i in range(n+1):
            cut = hits(band,start+(i+.5)*pitch)
            require(cut and cut[0][1] == panel['backColor'].lstrip('#'), 'Paño oculto entre barrotes')
        report.update(pano_verificado=True, barrotes_modelados=n, huecos_sondeados=n+1)
    return report


def check_bays(section, tris):
    """Valida ancho, altura y sondeo real de cada vano rectangular declarado."""
    results = []
    walls = []
    pts = section['points']
    ccw = 1 if area(pts) > 0 else -1
    shell = section['color'].lstrip('#')
    for face in section['facades']:
        e = face['edge']
        a, b = pts[e], pts[(e+1) % len(pts)]
        length = math.dist(a, b)
        ux, uz = (b[0]-a[0])/length, (b[1]-a[1])/length
        outward = (ccw*uz, -ccw*ux)
        rectangles = []
        for bay in face.get('bays', []):
            x, y, w, h = (bay[k] for k in ('x', 'b', 'w', 'h'))
            rect = (x-w/2, y, x+w/2, y+h)
            require(bay.get('rect') and w > 0 and h > 0 and 0 <= rect[0] < rect[2] <= length
                    and 0 <= y < y+h <= section['height'], 'Vano fuera de su paño o forma nueva')
            for l, bot, r, top in rectangles:
                require(min(rect[2], r)-max(rect[0], l) <= EPS or
                        min(rect[3], top)-max(y, bot) <= EPS, 'Dos vanos se superponen')
            rectangles.append(rect)
            # Punto interior desplazado del centro para evitar bordes de triángulos.
            s, elevation = x+.117*w, .05+y+.41*h
            def section_at(y_world):
                return facade_slice(tris, a, (ux, uz), outward, y_world)

            scan = section_at(elevation)
            colors = {col for _,col in hits(scan,s)}
            require(shell not in colors, f"{section['part']} arista {e}, vano {x}: intercepta el muro")
            # Acotar ambos laterales y dintel con sondas a ±2 mm de su cota
            # digital. Cuando el umbral cae bajo la losa, ésta oculta la arista.
            tol = .002
            for at, sign in ((rect[0],1),(rect[2],-1)):
                require(shell not in {col for _,col in hits(scan,at+sign*tol)} and
                        shell in {col for _,col in hits(scan,at-sign*tol)}, 'Ancho de vano distinto en malla')
            for at, sign in ((y+h,-1),(y,1)):
                if at+.05-tol <= .17:   # cara superior de la losa de planta
                    continue
                inner = {col for _,col in hits(section_at(.05+at+sign*tol),s)}
                outer = {col for _,col in hits(section_at(.05+at-sign*tol),s)}
                require(shell not in inner and shell in outer, 'Cota de vano distinta en malla')
            if not bay.get('open'):
                fill = bay.get('fillColor', '#59472f' if bay.get('wood') else '#262e32')
                require(fill.lstrip('#') in colors, f"{section['part']} vano {x}: sin cierre en la malla")
            results.append(dict(arista=e, centro_m=x, ancho_m=w, alto_m=h, antepecho_m=y,
                                vacio_en_paño_m3=round(w*h*.22, 6)))
        # En el paño entre vanos, dos caras del mismo color deben delimitar
        # el espesor de construcción. Su volumen excluye las perforaciones.
        stations = sorted([(0.,0.), (length,length)] + [(l,r) for l,_,r,_ in rectangles])
        gaps = [(r1,l2) for (_,r1),(l2,_) in zip(stations,stations[1:]) if l2 > r1]
        lo,hi = max(gaps,key=lambda g:g[1]-g[0])
        scan = facade_slice(tris,a,(ux,uz),outward,.05+section['height']*.43)
        depths = [d for d,c in hits(scan,lo+(hi-lo)*.473) if c==shell]
        require(len(depths)>=2, f"Faltan caras del muro de {section['part']}, arista {e}")
        thickness = max(depths)-min(depths)
        require(abs(thickness-.22)<.001,
                f"Espesor de paño de {section['part']} arista {e}: {thickness:.4f} m")
        cut_area = sum((r-l)*(top-bot) for l,bot,r,top in rectangles)
        gross_area = length*section['height']
        walls.append(dict(arista=e, longitud_m=round(length,6), espesor_malla_m=round(thickness,5),
                          muro_bruto_m3=round(.22*gross_area,6), vanos_m3=round(.22*cut_area,6),
                          muro_neto_m3=round(.22*(gross_area-cut_area),6)))
    return results, walls


def audit(root, require_portal):
    proc = subprocess.run(['node', '--input-type=module', '-e', READ_WORLD],
                          cwd=root, text=True, stdout=subprocess.PIPE, check=True)
    world = json.loads(proc.stdout)
    sections, meshes = world['sections'], world['meshes']
    require(meshes and all(len(m['xyz']) and len(m['xyz']) % 3 == 0 for m in meshes),
            'El propietario no contiene mallas triangulares completas')
    tris = [(mesh['color'], mesh['xyz'][i:i+3]) for mesh in meshes for i in range(0,len(mesh['xyz']),3)]
    ficha = load_json(root, HISTORY / 'ficha.json')
    historical = {s['part']: s for s in ficha['trazado']['secciones']}
    require(len(sections) == 4 and {s['part'] for s in sections} == set(historical) == EXPECTED_PARTS,
            'Identidad o número de secciones distinto de cuatro')
    inventory = load_json(root, INVENTORY)['source']['points']
    require(inventory == [[188.85,-20.027],[207.882,-22.368],[211.01,-3.645],[190.153,-1.044]],
            'Cambió la planta del registro de inventario')
    walks = [s for s in load_json(root, PLANS)['surfaces'] if s['id']=='C28' and s['kind']=='sidewalk']
    require(len(walks) == 1, 'Falta el anillo único C28')
    walk = walks[0]
    require(len(walk['polygons']) == 1 and len(walk['polygons'][0]['holes']) == 1,
            'Cambió la topología de la banqueta C28')
    hole = walk['polygons'][0]['holes'][0]
    if area(hole) < 0:
        hole = list(reversed(hole))
    require(all(cross(hole[i-1], p, hole[(i+1)%len(hole)]) > EPS for i,p in enumerate(hole)),
            'El anillo interior dejó de ser convexo. Reexaminar el método de contención')
    # La convexidad prueba todos los segmentos y triángulos, no sólo sus centros.
    mesh_margin = min(inside_margin((p[0],p[2]),hole) for mesh in meshes for p in mesh['xyz'])
    require(mesh_margin >= -1e-5, f'Un detalle de la malla sobresale del lote: {mesh_margin:.5f} m')
    out = {}
    for s in sections:
        name, pts, h = s['part'], s['points'], s['height']
        require((pts,h) == (historical[name]['puntos'],historical[name]['altura']),
                f'{name}: la planta o la altura difiere de la ficha')
        clearance = min(inside_margin(p,hole) for p in pts)
        require(clearance >= -EPS, f'{name} invade la banqueta')
        # Las cubiertas de fábrica tienen su cara superior a h+0.05 (suelo del muro).
        # Comparar suma de áreas de TODA la tapa, no sólo un vértice o un punto central.
        roof = sum(intersection_area(pts,[(v[0],v[2]) for v in tri]) for col,tri in tris
                   if col == s['roofColor'].lstrip('#') and all(abs(v[1]-(h+.05))<1e-4 for v in tri))
        footprint = abs(area(pts))
        require(abs(roof-footprint) <= .002,f'{name}: la cubierta a cota {h+.05:g} cubre {roof}, se esperan {footprint}')
        openings, walls = check_bays(s,tris)
        out[name] = dict(planta_xz=pts, altura_nominal_m=h, superficie_m2=round(footprint,6),
                         envolvente_m3=round(h*footprint,6), margen_al_anillo_m=round(clearance,6),
                         tapa_triangulada_m2=round(roof,6), vanos=openings, fachadas_declaradas=walls)
    # Es una única sección de suelo a coronación. Sólo el tramo por encima
    # de la azotea vecina se interpreta visualmente como cuarto de azotea.
    room = out['51-cuarto']
    above = room['altura_nominal_m'] - out['51-esquina']['altura_nominal_m']
    room['altura_sobre_cubierta_esquina_m'] = round(above, 6)
    room['envolvente_sobre_cubierta_esquina_m3'] = round(above*room['superficie_m2'],6)
    pairs = {}
    for s,t in itertools.combinations(sections,2):
        overlap = intersection_area(s['points'],t['points'])
        require(overlap <= EPS, f"Intersección de {s['part']} y {t['part']}: {overlap} m²")
        pairs[s['part']+' / '+t['part']] = round(overlap*min(s['height'],t['height']),8)
    require(len(out['51-esquina']['vanos']) >= 4 and len(out['51-obregon']['vanos']) == 7,
            'Faltan los vanos de la referencia de noviembre')
    portal_report = portal(next(s for s in sections if s['part']=='51-esquina'),tris,meshes)
    if require_portal:
        require(portal_report['dintel_continuo'] and portal_report['pano_verificado'],
                'Portal pendiente: '+json.dumps(portal_report, ensure_ascii=False))
    cams = load_json(root, HISTORY/'camaras.json')
    require(len(cams)==8 and {c[0] for c in cams} == EXPECTED_CAMS and
            all(len(c)==7 and all(math.isfinite(n) for n in c[1:]) and
                0<c[4]<180 and -90<=c[5]<=90 and c[6]>0 for c in cams), 'Cámaras de revisión inválidas')
    paths = [MODULE, PUBLIC/'fabrica-fachadas.js',PUBLIC/'paramento-refinement.js',
             PLANS, INVENTORY, HISTORY/'ficha.json', HISTORY/'camaras.json']
    hashes = {str(p): hashlib.sha256((root/p).read_bytes()).hexdigest() for p in paths}
    result = dict(unidad='51/B3-05', revision_git=subprocess.check_output(['git','rev-parse','HEAD'],
                  cwd=root,text=True).strip(), fuentes_sha256=hashes, inventario_xz=inventory,
                  secciones=out, portal_abasolo=portal_report, intersecciones_envolventes_m3=pairs, triangulos_propietario=len(tris),
                  margen_malla_al_anillo_m=round(mesh_margin,6), camaras=cams)
    return result, meshes, walk


def blender_scene(path, meshes, walk, cam_rows):
    import bpy
    require(bpy.app.background, 'Crear la escena en una sesión de Blender en segundo plano')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'M8-34 C28 | modelo y anillo'
    scene.unit_settings.system='METRIC'
    mats = {}
    def material(rgb):
        if rgb not in mats:
            c = [int(rgb[i:i+2],16)/255 for i in (0,2,4)]
            m = bpy.data.materials.new(rgb)
            m.diffuse_color = [n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4 for n in c]+[1]
            mats[rgb] = m
        return mats[rgb]

    def add(name, vertices, color):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices,[],[(i,i+1,i+2) for i in range(0,len(vertices),3)])
        require(not mesh.validate(), f'Blender reparó geometría de {name}')
        mesh.materials.append(material(color))
        scene.collection.objects.link(bpy.data.objects.new(name,mesh))

    for i,m in enumerate(meshes):
        add(f"B3-05 {i+1:02} {m['name']}",[(x,-z,y) for x,y,z in m['xyz']],m['color'])
    v=walk['triangles']
    add('Banqueta C28 | superficie',[(x,-z,walk['elevation']) for x,z in zip(v[::2],v[1::2])],'b9b6ab')
    for name,lat,lng,bearing,fov,pitch,eye in cam_rows:
        cam=bpy.data.cameras.new(name)
        cam.angle=math.radians(fov)
        cam.clip_end=2000
        obj=bpy.data.objects.new(name,cam)
        scene.collection.objects.link(obj)
        # Transformación y convenio FOV de herramientas/blender/render-revision.py.
        obj.location=((lng+110.9547151)*97200, (lat-29.076115)*110950, eye)
        obj.rotation_euler=(math.radians(90+pitch),0,-math.radians(bearing))
        if name=='foto-r001-14':
            scene.camera=obj
    scene.render.resolution_x,scene.render.resolution_y=1280,880
    scene.render.resolution_percentage=100
    scene.render.engine='BLENDER_WORKBENCH'
    scene.display.shading.color_type='MATERIAL'
    require(scene.camera is not None, 'Falta la cámara principal R-001/P14')
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()))
    return bpy.app.version_string


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo',type=Path,default=Path.cwd())
    parser.add_argument('--json',type=Path)
    parser.add_argument('--blend',type=Path)
    parser.add_argument('--exigir-portal',action='store_true',help='Exige dintel y paño enrejado de diciembre')
    argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else (
        [] if Path(sys.argv[0]).name.startswith('blender') and 'bpy' in sys.modules else sys.argv[1:])
    args=parser.parse_args(argv)
    result,meshes,walk=audit(args.repo.resolve(),args.exigir_portal)
    if args.blend:
        result['blender']=blender_scene(args.blend,meshes,walk,result['camaras'])
    report=json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)+'\n'
    if args.json:
        args.json.write_text(report,encoding='utf-8')
    else:
        print(report,end='')


if __name__=='__main__':
    main()
