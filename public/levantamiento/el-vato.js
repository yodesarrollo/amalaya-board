// El Vato · figura original a escala humana. Eje Y vertical, mirada hacia -Z.
// La sastrería y el acordeón se hornean por articulación al crear al actor.
// El visor aporta sus propias clases de Three, sin otra copia del motor.
import { rostro } from './el-vato-rostro.js'

const tau=2*Math.PI
const miel=0xf4b63c, luz=0xffd36a, sombra=0xbb681b, piel=0xeea66f
const cuero=0x70371e, canto=0x3b2019, hilo=0xd49a5d, plata=0xcccbc1
const jean=0x36445a, oscuro=0x232a37, lavado=0x475972
const resta=(a,b)=>a.map((x,i)=>x-b[i])
const cruz=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unidad=a=>{const m=Math.hypot(...a)||1;return a.map(x=>x/m)}
const lineal=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4)
function tono(color,l) {
  const canal=t=>Math.min(255,Math.round((color>>t&255)*l))
  return (canal(16)<<16)|(canal(8)<<8)|canal(0)
}

function molde(){
  const xyz=[],rgb=[],norm=[]
  function tri(a,b,c,color,na,nb,nc){
    const n=na||unidad(cruz(resta(b,a),resta(c,a)))
    xyz.push(...a,...b,...c)
    norm.push(...n,...(nb||n),...(nc||n))
    for (const t of Array.isArray(color)?color:[color,color,color])
      rgb.push(lineal[t>>16&255],lineal[t>>8&255],lineal[t&255])
  }
  function quad(a,b,c,d,color){
    tri(a,b,c,color)
    tri(a,c,d,color)
  }
  // Perfiles [altura, semiancho, fondo, centro x, centro z, color].
  // Pendiente longitudinal suavizada. Las costuras se modelan por separado.
  function forma(color,perfil,n=16,ajuste){
    const filas=perfil.map(([y,w,d,x=0,z=0,t=color],j)=>Array.from({length:n},(_,i)=>{
      const a=i*tau/n, u=Math.cos(a),v=Math.sin(a)
      const p=[x+w*u,y,z+d*v]
      if(ajuste)ajuste(p,u,v,j,a)
      return {p,c:tono(t,.966+.034*Math.cos(2*a+.65))}
    }))
    for(let j=0;j<filas.length;j++)for(let i=0;i<n;i++){
      const dy=resta(filas[Math.min(j+1,filas.length-1)][i].p,filas[Math.max(0,j-1)][i].p)
      const da=resta(filas[j][(i+1)%n].p,filas[j][(i+n-1)%n].p)
      filas[j][i].n=unidad(cruz(dy,da))
    }
    const unir=(a,b,c)=>tri(a.p,b.p,c.p,[a.c,b.c,c.c],a.n,b.n,c.n)
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      for(let j=1;j<filas.length;j++){
        const a=filas[j-1],b=filas[j]
        unir(a[i],b[i],b[k]);unir(b[k],a[k],a[i])
      }
      if(i>0&&k!==0){
        const arriba=filas.at(-1),base=filas[0]
        tri(base[0].p,base[i].p,base[k].p,base[i].c)
        tri(arriba[0].p,arriba[k].p,arriba[i].p,arriba[i].c)
      }
    }
  }
  function oval(t,x,y,z,w,h,d,n=8) {
    forma(t,[-1,-.74,0,.74,1].map(v=>{
      const f=Math.sqrt(1.001-v*v)
      return [y+v*h,w*f,d*f,x,z]
    }),n)
  }
  function cordon(t,pts,r=.002,n=5){
    let anterior
    for(let j=0;j<pts.length;j++){
      const dir=unidad(resta(pts[Math.min(pts.length-1,j+1)],pts[Math.max(0,j-1)]))
      const u=unidad(cruz(dir,Math.abs(dir[2])>.98?[0,1,0]:[0,0,1])),v=cruz(dir,u)
      const aro=Array.from({length:n},(_,i)=>pts[j].map((x,k)=>x+r*(Math.cos(i*tau/n)*u[k]+Math.sin(i*tau/n)*v[k])))
      if(anterior)for(let i=0;i<n;i++){
        const k=(i+1)%n
        quad(anterior[i],anterior[k],aro[k],aro[i],t)
      }
      anterior=aro
    }
  }
  function caja(t,x,y,z,w,h,d){
    const aro=dy=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[x+u*w/2,y+dy*h/2,z+v*d/2])
    const a=aro(-1),b=aro(1)
    quad(...b,t);quad(...a.reverse(),t);a.reverse()
    for(let i=0;i<4;i++){const k=(i+1)%4;quad(a[i],a[k],b[k],b[i],t)}
  }
  return {xyz,rgb,norm,tri,quad,forma,oval,cordon,caja}
}

function camisa(g){
  // Cintura como pivote. Canesú en punta, broches y cuello doble.
  g.forma(luz,[
    [-.02,.153,.11,0,0,sombra],[.025,.166,.119,0,.003,miel],
    [.048,.177,.124,0,.002,0xe39a2e],[.061,.166,.115,0,0,miel],
    [.085,.172,.121],[.108,.163,.115,0,.002,miel],[.17,.174,.12],
    [.255,.193,.129,0,-.006],[.326,.212,.133,0,-.007],
    [.385,.221,.122,0,0,miel],[.43,.223,.108],[.465,.183,.084],
    [.49,.09,.074,0,0,miel]
  ],28,(p,u,v,j,a)=>{
    const f=Math.sin(8*a+j*.4)+.4*Math.sin(12*a-j)
    p[2]+=(j<7?.006:.002)*f
    if(j>1&&j<6)p[1]+=.012*Math.sin(j*2+3*a)
  })
  g.forma(0xc98156,[[.432,.074,.069],[.51,.061,.062],[.574,.069,.069,0,-.006,0xda8957],[.643,.058,.063,0,-.012,0xd4885c]])
  g.forma(miel,[[.448,.114,.091],[.483,.104,.084],[.517,.082,.077,0,0,luz]],22,
    (p,u,v)=>{if(v<0)p[1]-=.051*v**6})
  for (const s of [-1,1]){
    const p=(x,y,z)=>[s*x,y,z]
    g.quad(p(.005,.445,-.095),p(.059,.373,-.135),p(.115,.44,-.097),p(.071,.497,-.058),luz)
    g.cordon(sombra,[p(.005,.445,-.095),p(.059,.373,-.135),p(.115,.44,-.097)],.003)
    g.quad(p(.032,.252,-.141),p(.137,.26,-.107),p(.139,.341,-.109),p(.034,.341,-.144),miel)
    g.tri(p(.028,.343,-.147),p(.086,.309,-.141),p(.14,.343,-.113),luz)
    g.oval(0xfff7dc,...p(.084,.322,-.143),.006,.006,.004)
    for(const [y,c] of [[.349,0xc47b25],[.355,0xffe2a2]]){
      g.cordon(c,[p(0,y,.131),p(.065,y+.037,.118),p(.129,y+.053,.098),p(.2,y+.049,.055)],.0025)
    }
    // Tirantes de piel cosida, de la caja a la espaldera.
    const tira=[[.181,.054,.018],[.132,.111,.101],[.061,.178,.128],[.013,.226,.14],[.065,.293,.135],[.132,.398,.103],[.145,.461,.058],[.139,.474,-.015],[.119,.451,-.092],[.151,.36,-.129],[.19,.29,-.19]]
    const borde=k=>tira.map(([x,y,z])=>p(x+k,y,z))
    const a=borde(-.018),b=borde(.018)
    for(let i=1;i<a.length;i++)g.quad(a[i-1],a[i],b[i],b[i-1],0x814225)
    for(const k of [-.018,.018])g.cordon(canto,borde(k),.0035)
    g.cordon(hilo,borde(.012),.00125)
    for (const y of [.32,.34])g.cordon(plata,[p(.066+(y-.32)*.69,y,.136),p(.111+(y-.32)*.69,y,.119)],.0038)
  }
  g.oval(canto,0,.225,.142,.049,.042,.009,12)
  g.oval(0xaf6137,0,.225,.149,.039,.033,.008,12)
  g.oval(0xedc381,0,.225,.155,.013,.013,.006)
  g.cordon(0xaf681c,[[.002,.05,-.127],[.002,.32,-.146],[.002,.43,-.103]],.003)
  for(let y=.1;y<.44;y+=.065)g.oval(0xfff9e6,0,y,-.144+.026*Math.abs(y-.27)/.18,.007,.007,.005)
}

function pantalon(g) {
  g.forma(jean,[[-.108,.137,.094,0,.017,oscuro],[-.064,.18,.118,0,.008],[-.007,.181,.128,0,.004,lavado],[.062,.162,.111]])
  g.forma(cuero,[[.006,.177,.127,0,0,canto],[.012,.177,.128],[.049,.172,.125],[.055,.172,.125,0,0,canto]],24)
  g.caja(0x92897e,0,.03,-.129,.088,.056,.015)
  g.caja(plata,0,.03,-.138,.075,.046,.006)
  g.caja(cuero,0,.03,-.142,.055,.029,.005)
  g.caja(plata,-.02,.03,-.146,.04,.006,.005)
  for(const s of [-1,1]){
    g.caja(lavado,s*.091,.033,.111,.019,.07,.013)
    g.caja(jean,s*.085,.033,-.111,.019,.066,.012)
    g.caja(0x955531,s*.044,.031,.125,.02,.044,.014)
    const pocket=(x,y,z)=>[s*x,y,z]
    g.quad(pocket(.032,-.014,.138),pocket(.134,-.02,.094),pocket(.126,-.085,.083),pocket(.042,-.098,.114),jean)
    g.cordon(0xbe874c,[pocket(.032,-.014,.138),pocket(.134,-.02,.094),pocket(.126,-.085,.083),pocket(.079,-.104,.111),pocket(.042,-.098,.114),pocket(.032,-.014,.138)],.002)
    g.cordon(0xaa713a,[pocket(.037,-.043,.138),pocket(.086,-.065,.122),pocket(.129,-.051,.094)],.0017)
  }
}

function muslo(g,s){
  g.forma(jean,[
    [-.463,.065,.067,0,-.007,oscuro],[-.437,.073,.081,0,-.009],
    [-.404,.076,.087,0,-.012,lavado],[-.388,.074,.083,0,-.008],
    [-.357,.078,.088],[-.339,.079,.09,0,.003,lavado],
    [-.305,.077,.091],[-.189,.089,.094,0,.004,lavado],[-.098,.094,.108],
    [-.028,.095,.113],[.026,.087,.103,0,0,oscuro],[.063,.069,.085]
  ],16,(p,u,v,j,a)=>{if(j>1&&j<7)p[1]+=.013*Math.sin(j*2+a*2.3)})
  g.cordon(0x906849,[[.074*s,-.431,0],[.079*s,-.334,0],[.09*s,-.185,0],[.095*s,-.024,0]],.0018)
}
function pierna(g,s){
  g.forma(jean,[[-.267,.051,.064],[-.198,.067,.078],[-.173,.08,.081,0,.01,lavado],
    [-.152,.071,.078,0,.009,oscuro],[-.106,.076,.078,0,.009],[-.058,.07,.079,0,.005,lavado],
    [-.022,.073,.081],[.004,.072,.079,0,-.005],[.043,.057,.061,0,-.006,oscuro]],14,
  (p,u,v,j,a)=>{if(j<5)p[1]+=.014*Math.cos(2*a-j)})
  g.forma(cuero,[[-.425,.052,.067],[-.393,.061,.071,0,-.003,0x9a532c],[-.374,.064,.075],[-.34,.061,.077],[-.314,.066,.075,0,0,0xa65c30],
    [-.298,.063,.074,0,.004],[-.276,.067,.078],[-.214,.076,.088,0,.004,0x96512c],
    [-.18,.081,.092],[-.17,.082,.092,0,0,0xc67d42]],18,
  (p,u,v,j)=>{if(j>=5)p[1]+=.046*u*u})
  for (const f of [-1,1]) {
    g.cordon(0xc08a4d,[[-.069,-.148,f*.046],[-.047,-.196,f*.073],[0,-.251,f*.086],[.047,-.196,f*.073],[.069,-.148,f*.046]],.0025)
    g.cordon(canto,[[s*.08,-.135,f*.004],[s*.075,-.218,f*.004],[s*.064,-.314,f*.004]],.002)
  }
  g.oval(0xca8b4c,s*.081,-.169,0,.005,.018,.013)
}
function bota(g){
  g.forma(canto,[[-.093,.057,.06,0,.02],[-.056,.059,.061,0,.022]])
  g.forma(0x321f17,[[-.092,.065,.087,0,-.124],[-.083,.073,.14,0,-.068],[-.066,.076,.153,0,-.067],[-.055,.077,.152,0,-.067,0xbd8048]],18)
  g.forma(cuero,[[-.056,.074,.147,0,-.068],[-.04,.074,.144,0,-.066,0x914924],
    [-.019,.071,.126,0,-.052,0xa65b2d],[.002,.069,.095,0,-.024],
    [.031,.064,.078,0,-.006],[.065,.062,.073,0,0,0x90512c],[.097,.054,.065]],18)
  for(const y of [-.03,-.021])g.cordon(0xbc7840,[[-.055,y,-.155],[0,y+.005,-.181],[.055,y,-.155]],.002)
}
function manga(g) {
  g.forma(miel,[[-.298,.062,.062],[-.281,.074,.072,0,0,sombra],
    [-.254,.075,.073,0,0,luz],[-.238,.07,.073],[-.212,.078,.073,0,.006,luz],
    [-.183,.072,.071],[-.135,.078,.08,0,.004,luz],[-.09,.081,.087],
    [-.025,.084,.088,0,-.004,luz],[.027,.077,.08,0,0,luz],[.059,.054,.059],[.072,.02,.028]
  ],16,(p,u,v,j,a)=>{if(j<7)p[1]+=.012*Math.sin(2*a+j*.75)})
}
function antebrazo(g,s) {
  g.forma(piel,[[-.265,.033,.027],[-.218,.036,.036],[-.125,.051,.051],
    [-.069,.055,.06,0,0,0xc97746],[.04,.048,.051]])
  g.forma(miel,[[-.115,.059,.062,0,0,sombra],[-.106,.063,.066],[-.088,.067,.066,0,.002,luz],
    [-.069,.069,.074,0,0,0xd88b27],[-.057,.065,.071],[-.037,.071,.077,0,0,luz],
    [0,.071,.073,0,0,luz],[.038,.068,.071],[.059,.056,.059]])
  g.oval(0xffedc6,.066*s,-.08,-.007,.004,.008,.008)
  if(s<0){
    g.forma(cuero,[[-.235,.037,.038],[-.218,.038,.038]])
    g.oval(plata,s*.038,-.227,-.005,.008,.021,.02)
    g.oval(0x283540,s*.045,-.227,-.005,.004,.016,.016)
  }
}
function mano(g,s){
  g.oval(piel,0,-.041,0,.034,.063,.049,12)
  g.oval(0xe7925a,-s*.021,-.05,-.044,.02,.049,.021)
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.021, h=[.057,.068,.061,.043][i]
    g.forma(i===3?0xd78551:piel,[[-.078-h,.008,.008,-s*.012,z*1.36],
      [-.069-h,.012,.011,-s*.01,z*1.31],[-.086,.014,.012,-s*.002,z*1.1],[-.056,.014,.011,0,z]],7)
  }
}

function acordeon(g){
  // Cajas lacadas, cantoneras de latón, botoneras de tres filas y fuelle plisado.
  const rojo=0xb53219, naranja=0xeb632b, oro=0xf5bd65, nacar=0xffefd3
  g.caja(0x28181c,0,0,0,.226,.289,.164)
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.018
    g.caja(0x463136,x,0,0,.009,.3,.179)
    g.caja(0x836261,x,0,-.092,.004,.294,.005)
    for (const s of [-1,1])g.caja(i%2?oro:nacar,x,s*.146,-.089,.008,.013,.012)
  }
  for (const s of [-1,1]){
    const x=s*.17
    g.caja(rojo,x,0,0,.128,.312,.196)
    g.caja(naranja,x,0,-.099,.115,.293,.009)
    g.caja(0x8d2318,x,0,-.105,.101,.28,.006)
    for(const side of [-1,1]){
      g.caja(oro,x+.053*side,0,-.108,.005,.292,.006)
      g.caja(oro,x,side*.145,-.108,.111,.005,.006)
      g.caja(rojo,x,side*.157,0,.115,.007,.184)
      g.caja(oro,x,side*.157,-.078,.123,.014,.028)
    }
    const filas=s===1?2:3
    for(let i=0;i<filas;i++)for(let j=0;j<9;j++){
      const u=x+s*(.036-.021*i),y=.027*(j-4)+.009*(i%2)
      g.oval(nacar,u,y,-.111,.008,.008,.005,6)
    }
    for(let j=-5;j<=5;j++){
      const u=x-s*.033,v=j*.023
      g.quad([u,v+.011,-.109],[u+.009,v,-.109],[u,v-.011,-.109],[u-.009,v,-.109],oro)
    }
    for(let j=-4;j<=4;j++)g.caja(0x501c15,s*.235,.026*j,.013,.004,.009,.111)
  }
  g.cordon(canto,[[.224,.126,.055],[.262,.073,.004],[.271,-.066,-.006],[.225,-.122,.039]],.014)
}

// Un único material con color lineal por vértice. La costura, las hebillas
// y los botones forman parte de la malla, sin una llamada por detalle.
export function vestirVato(actor){
  if(actor.userData.vato)return actor.userData.vato
  let base
  actor.traverse(o=>{if(!base&&o.isMesh&&o.material.isMeshStandardMaterial)base=o})
  if(!base)return null
  const Grupo=actor.constructor, Malla=base.constructor, Atributo=base.geometry.attributes.position.constructor
  const tela=new base.material.constructor({color:0xffffff,vertexColors:true,side:2,roughness:.81,metalness:0})
  const grupo=(padre,x,y,z)=>{
    const o=new Grupo()
    o.position.set(x,y,z);padre.add(o)
    return o
  }
  function pieza(padre,nombre,x,y,z,crear,lado){
    const g=molde()
    crear(g,lado)
    const geo=base.geometry.clone()
    geo.setIndex(null);geo.clearGroups()
    for(const a of Object.keys(geo.attributes))geo.deleteAttribute(a)
    for(const [a,val] of [['position',g.xyz],['normal',g.norm],['color',g.rgb]])
      geo.setAttribute(a,new Atributo(new Float32Array(val),3))
    geo.computeBoundingSphere()
    const o=new Malla(geo,tela)
    o.name=nombre;o.receiveShadow=true;o.position.set(x,y,z);padre.add(o)
    return o
  }
  const cuerpo=new Grupo(), pelvis=grupo(cuerpo,0,.919,0)
  pieza(pelvis,'Mezclilla y cinturón',0,0,0,pantalon)
  const pecho=pieza(cuerpo,'Camisa de canesú y tirantes',0,.976,0,camisa)
  const cabeza=pieza(pecho,'Rostro y copete',0,.664,-.012,rostro)
  cabeza.scale.set(1.135,1.122,1.135)
  const caja=pieza(pecho,'Acordeón de botones',0,.179,-.222,acordeon)
  caja.rotation.z=-.083
  const piernas=[],brazos=[]
  for(const s of [-1,1]){
    const cadera=pieza(pelvis,'Muslo',s*.093,0,0,muslo,s)
    const rodilla=pieza(cadera,'Rodilla y caña',0,-.427,0,pierna,s)
    const pie=pieza(rodilla,'Botín',0,-.416,0,bota)
    piernas.push({cadera,rodilla,pie,s})
    const hombro=pieza(pecho,'Manga',s*.207,.416,0,manga)
    const codo=pieza(hombro,'Puño y antebrazo',0,-.286,0,antebrazo,s)
    const palma=pieza(codo,'Mano',0,-.247,0,mano,s)
    brazos.push({hombro,codo,palma,s})
  }
  actor.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
  actor.clear()
  actor.add(cuerpo)
  actor.name='El Vato · Amalaya'
  // No se combina la animación lineal del visor con la de las rodillas.
  actor.userData.gait={root:actor,legs:[],arms:[],phase:0}
  const rig={pelvis,pecho,cabeza,caja,piernas,brazos,fase:0,velocidad:0}
  actor.userData.vato=rig
  animarVato(rig,0,0)
  return rig
}

export function animarVato(r,distancia,dt,saludo=false){
  r.saludo=saludo
  const velocidad=dt>0?Math.min(3.2,distancia/dt):0
  r.velocidad+=(velocidad-r.velocidad)*Math.min(1,dt*13)
  if(r.velocidad<.005)r.velocidad=0
  const paso=Math.min(1,r.velocidad/1.4), carrera=Math.max(0,(r.velocidad-1.75)/1.45)
  r.fase=(r.fase+distancia/(1.52+.48*carrera))%1
  const giro=Math.cos(r.fase*tau)*paso, balance=Math.sin(r.fase*tau)*paso
  const y=.919-.061*giro*giro+.019*carrera*(1-giro*giro)
  r.pelvis.position.set(.017*balance,y,0)
  r.pelvis.rotation.y=.085*giro
  r.pecho.position.set(.011*balance,y+.07,0)
  r.pecho.rotation.set(-.028-.068*carrera,-.115*giro,-.031*balance)
  r.cabeza.rotation.set(.023+.052*carrera,.103*giro,-.017+.023*balance)
  r.caja.rotation.z=-.083+.033*balance
  for(const {cadera,rodilla,pie,s} of r.piernas){
    // Dos eslabones. El pie plantado se retrasa con el avance real, el
    // de retorno levanta la punta; al chocar la zancada desaparece.
    const f=(r.fase+(s<0?.5:0))%1
    const apoyo=.5-.13*carrera, retorno=Math.max(0,(f-apoyo)/(1-apoyo))
    const z=(f<apoyo ? 2*f/apoyo-1 : Math.cos(retorno*Math.PI))*.334*paso
    const alto=y-.093-(.135+.15*carrera)*Math.sin(retorno*Math.PI)*paso
    const a=.427,b=.416, d=Math.min(a+b,Math.hypot(z,alto))
    const flex=Math.acos(Math.max(-1,Math.min(1,(d*d-a*a-b*b)/(2*a*b))))
    cadera.rotation.x=Math.atan2(-z,alto)+Math.atan2(b*Math.sin(flex),a+b*Math.cos(flex))
    cadera.rotation.z=s*(.04-.022*paso)
    rodilla.rotation.x=-flex
    pie.rotation.x=flex-cadera.rotation.x-.32*paso*Math.sin(retorno*tau)
    pie.rotation.y=-s*.086
  }
  const [derecho,izquierdo]=r.brazos
  derecho.hombro.rotation.set(-.134+.39*giro-.22*carrera,0,-.146-.06*paso)
  derecho.codo.rotation.set(.36+.12*giro+.65*carrera,0,0)
  derecho.palma.rotation.set(-.096,.12,.025)
  if(saludo){
    // Pose del manual. El eje de marcha queda intacto al mirar a la cámara.
    derecho.hombro.rotation.set(.26,-.28,-1.19)
    derecho.codo.rotation.set(.03,.13,-1.83)
    derecho.palma.rotation.set(.03,1.55,.06)
    r.cabeza.rotation.set(-.03,-.16,-.056)
  }
  // La mano izquierda sujeta la correa. Compensa el pequeño cabeceo del fuelle.
  izquierdo.hombro.rotation.set(-.12+.015*balance,0,.222)
  izquierdo.codo.rotation.set(1.61,.067,-.034)
  izquierdo.palma.rotation.set(-.01,-.04,-.32)
}
