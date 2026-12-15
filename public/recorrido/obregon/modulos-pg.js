import { calles } from './tramos.js'
// Un solo patrón local para la vista a pie y la maqueta territorial.
// Las cotas son las de la propuesta conceptual. No modifican el levantamiento.
export const jardineras = [[-23,2.5],[-13,-3.25],[-3,2.5],[2,-3.25],[17,2.5],[22,-3.25],[37,2.5],[42,-3.25]]
export const terrazas = [[-6,-1,2,0xb45032],[1,6.7,2,0xb45032],[22,28,3,0x914e34]]

// Claros de la cubierta comprobados contra las copas y el tendido del
// levantamiento. En el marco local de la pérgola, el vidrio termina en
// el último módulo entero libre. No cambiar la estructura ni podar árboles.
// Intervalo X de centros y última fila Z que queda abierta, desde el norte.
const reservas = {
  'obregon/plaza': [[-8,-1,-.8],[4,8,-2.5],[11,20,-.8],[25,26,-2.5],[34,40,-2.5],[45,48,-.8]],
  'obregon/oriente': [[-6,-1,-.8],[4,5,-2.5],[11,18,-2.5],[26,35,-2.5],[30,31,-1]],
  'chihuahua/foro': [[-26,1,.4],[-26,-15,2.7],[-15,-12,1.1],[4,8,-2.5],[5,7,-1]],
}
const claros = new Map()
for (const calle of calles) for (const t of calle.tramos) {
  const franjas = reservas[calle.id+'/'+t.id]
  if (franjas) claros.set(t,franjas)
}
export function panelLibre(tramo, x, z) {
  return !claros.get(tramo)?.some(([inicio,fin,borde]) => x>=inicio && x<=fin && z<=borde)
}

export function situarPasaje(objeto, tramo) {
  objeto.position.set(tramo.centro[0],0,tramo.centro[1])
  objeto.rotation.y=tramo.giro
  objeto.scale.set(tramo.largo/76,1,tramo.ancho/10.6)
}

export function pergola(pieza, colocarPanel) {
  const metal=0x3b4340, bronce=0xab7747, madera=0xb57847
  // Módulos de 6.4 m de ancho sobre 10.6 m de piso. Los claros alternan de lado.
  const ang=.065, y=z=>4.76-(z+.5)*Math.tan(ang)
  const tramos = [-26,-18,-8,-.5,8.15,19.95,29.4,39.8,48]
  for (let i=0;i<tramos.length;i++){
    const p=tramos[i]
    for (const z of [-3.68,2.68]){
      const h=y(z)-.12
      pieza('solar',metal,p,(h+.13)/2,z,.115,h-.13,.115)
      pieza('solar',bronce,p,.33,z,.155,.36,.155)
      pieza('solar',bronce,p,h-.58,z,.15,.09,.15)
      for(const k of [-1,1]) {
        if((i===0&&k<0)||(i===tramos.length-1&&k>0))continue
        pieza('solar',metal,p+k*.48,h-.37,z,1.23,.066,.068,0,k*.61)
      }
    }
    pieza('solar',metal,p,y(-.5)-.14,-.5,.128,.185,6.56,ang)
    if(i===tramos.length-1)break
    const pasos=Math.ceil((tramos[i+1]-p)/1.68),ancho=(tramos[i+1]-p)/pasos
    for(let j=0;j<pasos;j++){
      const x=p+(j+.5)*ancho
      const norte=jardineras.some(([t,z])=>z<0 && Math.abs(t-x)<2.15) ? -.64 : -3.7
      const sur=jardineras.some(([t,z])=>z>0 && Math.abs(t-x)<2.15) ? .03 : 2.7
      const largo=(sur-norte)/Math.cos(ang),medio=(sur+norte)/2
      for (let k=0;k<Math.ceil(largo/1.64);k++){
        const n=Math.ceil(largo/1.64),d=largo/n,z=norte+(k+.5)*(sur-norte)/n
        colocarPanel(x,y(z),z,ancho-.045,d-.04,ang)
        if(k)pieza('solar',metal,x,y(z-d*.5)-.026,z-d*.5,ancho,.063,.044,ang)
      }
      pieza('solar',metal,x-ancho/2,y(medio)-.045,medio,.06,.112,largo+.06,ang)
      for(const z of [norte,sur]) {
        pieza('solar',metal,x,y(z)-.045,z,ancho,.105,.091,ang)
        pieza('solar',madera,x,y(z)-.094,z,ancho,.034,.106,ang)
      }
    }
  }
}
