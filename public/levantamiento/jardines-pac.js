// Calco Esri z19 (calco/referencia.webp) y secciones cXX-YY-data.js.
// Interpretación visual del arbolado y las matas en claros documentados.
// Las especies, el porte y el número de ejemplares no son mediciones.
// Cuadra, X, Z, radio máximo de copa y altura en metros del modelo.
import {mata,arbolBajo} from './arriates.js'
import {colorFollaje} from './follaje.js'

const arboles=[
 // 07, franja entre Serdán y el cuerpo poniente. Dejar libre el acceso central.
 [1,-134,-71.5,2.16,5.6,1],[1,-122.3,-72.5,2.32,4.9,1],
 // 94, jardín central, no los dos patios abiertos al oriente.
 [14,-42.4,203.4,4.13,6.9],[14,-31.1,204,5.05,8.1],[14,-23.9,209.6,2.96,5.6],
 // 112 y 115, jardín común al sur de la esquina de Juan Álvarez.
 [15,7.7,193,1.89,5.35,1],
 // 119, 121, 124 y 125. Al poniente del paño azul, fuera de su reja.
 [18,86.5,65,1.83,4.88,1],[18,111.5,56.7,4.31,7.44],
 [18,152.1,38.8,2.76,5.71,1],[18,94.4,99.9,1.66,4.56,1],
 // 104, 107 y 108. Jardín posterior al este de las crujías.
 [19,19,81,3.78,6.2],[19,26.2,97.2,3.16,6.71],
 // 106, sólo en el patio arbolado. El pozo de luz se conserva libre.
 [19,61.5,76.8,2.12,4.82]
]
const matas=[
 // 06 y 116 tienen piso de patio a .085 (.10 en la retícula móvil).
 [7,-126.3,52.7,2.08,1.55,.085],[7,-122,52.9,1.41,1.21,.085],
 [16,65,180.3,.99,1.41,.085],[16,64.9,183.5,1.04,1.72,.085],[16,64.6,185,.77,.82,.085],
 // 94, 112, 113 y 115, entre las cubiertas.
 [14,-40.9,210,2.85,1.64],[15,11.3,190.4,1.24,1.57],[15,22.4,180.2,1.12,1.34],
 // 120, patio con plantas. 124, franja arbolada al poniente.
 [18,98.7,58.5,1.93,1.33],[18,153.2,48,1.62,1.48],
 // 104 y 108. No ocupar el carril ni el estacionamiento.
 [19,23,88.5,2.46,1.54],[19,30.2,105.1,2.82,1.91]
]

// Rosales, 14/C1-01. Foto W2-_SAM-080 de enero de 2026 y arista 3 de
// c05-14-data.js. La banda baja se omite en móvil. Revestir las dos hiladas
// por fuera de la pieza existente en WebGL, sin prolongarla hacia los vanos.
function bugambilia(tri){
 const p=(u,y,d)=>[-197.643-.08062*u-.99674*d,y,61.037-.99674*u+.08062*d]
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)}
 const frente=(a,b,y,h,d,k)=>quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),k)
 frente(6.25,9.55,.03,.63,.178,0x786450)
 for(const u of [6.25,9.55])quad(p(u,.03,0),p(u,.03,.18),p(u,.63,.18),p(u,.63,0),0xaa947a)
 quad(p(6.25,.63,0),p(9.55,.63,0),p(9.55,.63,.18),p(6.25,.63,.18),0x604d37)
 for(let i=0;i<2;i++){
  const y=.05+i*.29
  for(let j=0;j<6+i;j++){
   const a=6.25+.55*(j-.5*i)
   frente(Math.max(6.25,a+.012),Math.min(9.55,a+.535),y,y+.272,.19,
    [0xb6a082,0xc6b196,0xa8957e][(i+j)%3])
  }
 }
 // Ramillas trepadoras y brácteas rojas hacia el extremo norte.
 for(let i=0;i<54;i++){
  const t=i*2.4,u=6.65+2.5*(i%13)/12,y=1.02+1.37*(i%7)/6+.18*Math.cos(t)
  const d=.27+.09*Math.sin(t)
  tri(p(u-.38,y+.18*Math.cos(t),d),p(u+.38,y-.21*Math.cos(t),.32),
   p(u+.23*Math.sin(t),.63,.16),colorFollaje(i%3?3:0,.63+.25*y))
 }
 for(let i=0;i<9;i++){
  const u=8.94+.19*Math.cos(2.4*i),y=1.59+.16*Math.sin(i*4)
  tri(p(u-.066,y,.37),p(u+.061,y-.041,.38),p(u,y+.095,.41),i%2?0xce4942:0xe77350)
 }
}

// Tierra y tapizantes sólo en los seis pies visibles desde la calle.
// Un borde irregular al ras evita prolongar el pavimento gris hasta el tronco.
function pie(tri,x,z,s){
 const punto=i=>{
  const a=s+(i%8)*Math.PI/4,r=.99+.16*Math.cos(3*a)
  return [x+Math.sin(a)*r,.002,z+Math.cos(a)*r]
 }
 for(let i=0;i<8;i++){
  tri(punto(i),punto(i+1),[x,.08,z],i%2?0x816b4e:0x866f52)
 }
 for(const d of [-1,1])mata(tri,[x+d*.5,.02,z+.18*Math.sin(s)],.46,.33+.09*d,s+d,7)
}

export function jardines(emitir,centro){
 const cerca=(x,z)=>!centro||Math.hypot(x-centro[0],z-centro[1])<208
 const lote=n=>(a,b,c,k)=>emitir(a,b,c,k,'C'+(n<10?'0':'')+n+'-verde')
 if(cerca(-198,53))bugambilia(lote(5))
 // C28/51, R-001 P14. Sobre las seis macetas de la terraza de Abasolo,
 // 0.90 × 0.90 m, con tapa a 4.30 + 0.80 m en los dos visores.
 for(const [i,[x,z]] of [[193,-12],[194.2,-14],[196,-3.9],[197.9,-4],[199.5,-4],[201.4,-4.2]].entries()){
  if(cerca(x,z))mata(lote(28),[x,5.10,z],.44,.61+.19*(i%3),51+i)
 }
 for(const [n,x,z,r,h,frente] of arboles)if(cerca(x,z)){
  const tri=lote(n),s=Math.round(x*17+z)
  if(frente){
   arbolBajo(tri,[x,0,z],r,h,s)
   pie(tri,x,z,s)
  }else{
   // Los interiores se leen principalmente desde arriba. Una copa con
   // frondas radiales y fuste de tres caras evita cargar las ramas ocultas.
   const eje=[x,.32*h,z]
   const base=i=>[x+.047*r*Math.cos(i*2.094395),0,z+.047*r*Math.sin(i*2.094395)]
   for(let i=0;i<3;i++)tri(base(i),base((i+1)%3),eje,0x695442)
   mata((a,b,raiz,k)=>tri(a,b,eje,k),eje,r,.67*h,s,20)
  }
 }
 for(const [n,x,z,r,h,y=0] of matas)if(cerca(x,z))mata(lote(n),[x,y,z],r,h,Math.round(x*17+z),12)
}
