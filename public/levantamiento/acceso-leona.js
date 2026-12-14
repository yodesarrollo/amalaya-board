// Yáñez, S0031. Dimensiones y vegetación estimadas.
import {verde} from './urbano-verde.js'
export function accesoLeona({quad,rect,caja,tri,ancho,ligero}){
 const d=11.4,rojo=0xa54031,piedra=0xd2c9ae,metal=0x878f8c
 function pieza(x,X,y,Y,r,k){
  caja(x,y,X,Y,d-r,d+r,k)
  rect(x,y,X,Y,d-r,k)
 }
 // Dejar el eje del portón abierto. Continúa hasta el pórtico.
 const suelo=(l,u,L,U,D,k)=>quad([l,.056,d],[u,.056,d],[U,.056,D],[L,.056,D],k)
 suelo(0,6.02,0,8.93,.29,0xb5a37c)
 suelo(6.02,9.98,8.93,12.42,.29,0xcec2aa)
 suelo(9.98,ancho,12.42,ancho,.29,0xa79874)
 for(const [l,u] of [[0,5.84],[10.16,ancho]]){
  pieza(l,u,0,.39,.115,rojo)
  pieza(l,u,.39,.44,.13,piedra)
  for(const y of [.55,1.86,2.08])pieza(l,u,y,y+.046,.036,metal)
  const n=Math.ceil((u-l)/(ligero?.24:.157))
  for(let i=0;i<=n;i++){
   const x=l+(u-l)*i/n,r=i%12===0?.041:ligero?.023:.015
   rect(x-r,.44,x+r,2.18,d+.006,metal)
   if(!ligero)tri([x-.04,2.18,d],[x+.04,2.18,d],[x,2.31,d],metal)
  }
 }
 for(const x of [6.02,9.98]){
  // Apoyo sin las tapas coplanares.
  for(const [u,v] of [[.06,.04],[-.06,.04],[-.06,-.04],[.06,-.04]]){
   const A=[x+u,3.2+v],B=u*v>0?[x-u,3.2+v]:[x+u,3.2-v]
   quad([...A,d+.2],[...B,d+.2],[...B,d+.255],[...A,d+.255],metal)
  }
  for(const [r,y,Y,k] of [[.22,0,.32,0x843629],[.18,.32,3.04,rojo],[.24,3.04,3.15,piedra],[.21,3.15,3.28,rojo]])
   pieza(x-r,x+r,y,Y,r,k)
 }
 pieza(6.15,9.85,2.65,2.92,.11,rojo)
 rotulo(quad,d+.255)
 // Reutilizar el árbol de calle, con raíz al ras del jardín.
 // Podar el último brote bajo el nivel original de esta copa (6.85 m).
 const local=([x,y,z])=>[13.9+x*1.86,Math.min(6.85,.056+y*1.28),7+z*1.68]
 verde('arbol',42,(a,b,c,k)=>tri(local(a),local(b),local(c),k),ligero)
}
// Cuatro vértices por trazo en una retícula 8 × 8.
function rotulo(quad,d){
 const p=(x,y,z)=>[8+x,3.62-.3*(x/1.95)**2+y,z]
 for(let i=-10;i<10;i++){
  const a=i*.195,b=a+.195
  quad(p(a,-.275,d),p(b,-.275,d),p(b,.275,d),p(a,.275,d),0xf6eace)
 }
 const l={E:'00202808278788282080812124747525',S:'07876828052527072484650561818464206081010121220266868767',C:'2060810101212707078768286181826266868767',U:'206081010121280861818868',L:'0020280820808121',A:'002033136080735313737414143447275474674727675838',O:'20608101012127076181876707876828',N:'002028086080886825606328',V:'214128084161886830506121',I:'315157371777781810707111',R:'0020280827876828236384246484876760805333'}
 ;[...'ESCUELA LEONA VICARIO'].forEach((c,i)=>{
  const s=l[c]||''
  const v=j=>p((i-10)*.173+(s[j]-4)*.017,(s[j+1]-4)*.03,d+.012)
  for(let j=0;j<s.length;j+=8)quad(v(j),v(j+2),v(j+4),v(j+6),0x482921)
 })
}
