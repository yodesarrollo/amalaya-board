// Ejes del estudio, expresados en el mismo plano métrico que la malla móvil.
// Los extremos corresponden al paño intervenido, con retiros en las esquinas.
// Solo se ofrecen estaciones del catálogo, sin sintetizar panoramas.
const ruta=(r,claves)=>claves.split(' ').map(k=>'R-00'+r+'/P'+k)
const sitios=(a,b)=>Array.from({length:Math.abs(a-b)+1},(_,i)=>'S'+String(a+i*Math.sign(b-a)).padStart(4,'0'))
function tramo(id,nombre,ids,inicial,a,b,ancho){
  const dx=b[0]-a[0],dz=b[1]-a[1], largo=Math.hypot(dx,dz)
  const giro=Math.atan2(-dz,dx)
  // El prototipo ocupa de -27 a +49 en X y de -6.72 a +3.88 en Z.
  const centro=[a[0]+dx*27/76,a[1]+dz*27/76]
  return {id,nombre,ids,inicial,centro,giro,largo,ancho,rumbo:90-giro*180/Math.PI}
}
const obregon=tramo('frente','Garmendia – Abasolo',ruta(1,'09 09a 10 10a 11 11a'),2,[80,13],[156,8],10.6)
// Conservar la cámara y la geometría aprobadas del piloto P10.
Object.assign(obregon,{centro:[106.96,11.57],giro:.065,largo:76,rumbo:86.4})
export const calles=[
  {id:'obregon',nombre:'Álvaro Obregón',tramos:[
    obregon,
    tramo('plaza','Plaza Hidalgo · poniente',ruta(1,'01 01a 02 02a 03 03a 04'),2,[-84.4,25.7],[-21.5,20.3],10.6),
    tramo('oriente','Plaza Hidalgo · oriente',ruta(1,'05 05a 06 06a 07 07a'),1,[-9,19.55],[61.6,13.2],10.4)
  ]},
  {id:'garmendia',nombre:'Garmendia',tramos:[
    tramo('foro','Serdán – Chihuahua',ruta(3,'03 03a 04 04a 05 05a 06'),2,[46.58,-109.31],[58.2,-47.9],8.25),
    tramo('plaza','Chihuahua – Obregón',ruta(2,'07a 08 09'),0,[59.7,-34],[67.4,6.5],8.15),
    tramo('sur','Desde Felipe Salido',sitios(210,204),2,[55.4,162.3],[84.2,104.6],8.3)
  ]},
  {id:'chihuahua',nombre:'Chihuahua',tramos:[
    tramo('foro','Garmendia – Abasolo',ruta(2,'06 05a 05 04a 04 03a 03 02a'),2,[70.52,-41.73],[146.45,-45.38],8.58)
  ]},
  {id:'sufragio',nombre:'Sufragio Efectivo',tramos:[
    tramo('healy','Garmendia – Juan Álvarez',sitios(444,437),2,[65.7,48.97],[0.3,68.35],9.46),
    tramo('mina','Juan Álvarez – Mina',sitios(435,432),1,[-14.4,74.1],[-49,84.38],8.85)
  ]},
  {id:'alvarez',nombre:'Juan Álvarez',tramos:[
    tramo('andador','Obregón – Sufragio',sitios(246,249),0,[-15.6,27.5],[-8.6,64.7],7.1),
    tramo('sur','Sufragio – Felipe Salido',sitios(251,260),3,[-4.9,80.5],[0.8,165.5],6.95)
  ]},
  {id:'yanez',nombre:'Yáñez',tramos:[
    tramo('plaza','Acceso a Plaza Hidalgo',sitios(1151,1155),1,[-86.3,-24],[-84.2,19.7],9.5)
  ]},
  {id:'abasolo',nombre:'Abasolo',tramos:[
    tramo('chihuahua','Acceso a Chihuahua',sitios(132,138),2,[176.52,-114.5],[179.96,-55],8.28)
  ]},
  {id:'mina',nombre:'Francisco Javier Mina',tramos:[
    tramo('sur','Sufragio – Felipe Salido',sitios(147,154),2,[-54.55,96],[-61.4,167.8],6.92)
  ]},
  {id:'salido',nombre:'Felipe Salido',tramos:[
    tramo('healy','Juan Álvarez – Garmendia',sitios(284,288),1,[6.3,173.5],[46.3,171.7],9.2),
    tramo('mina','Mina – Juan Álvarez',sitios(278,282),1,[-54.6,176.55],[-6.8,174.7],6.63)
  ]},
  {id:'serdan',nombre:'Aquiles Serdán',borde:true,tramos:[
    tramo('foro','Borde norte del Foro',ruta(0,'01a 02a 03 03a 04 04a 05 05a 06'),3,[56.68,-116.73],[148.23,-133.95],10.5)
  ]}
]
export function marco(c){
  return [(c.modelo.lng+110.9547151)*97200,(29.076115-c.modelo.lat)*110950]
}
export function vincular(t,c){
  const [x,z]=marco(c),cos=Math.cos(t.giro),sin=Math.sin(t.giro)
  const v=(x-t.centro[0])*sin+(z-t.centro[1])*cos
  // En los sitios sin JPG, centrar la cámara virtual dentro del paso peatonal.
  // La referencia de Maps conserva las coordenadas y el identificador originales.
  const ajuste=c.archivo?0:v
  return {...c,tramo:t,ajuste,xyz:[x-ajuste*sin,c.altura,z-ajuste*cos]}
}
