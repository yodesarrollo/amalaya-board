// Garmendia entre Serdán y el final del estacionamiento. Ejes de
// bloque1-serdan-20261026 y sheet-plan-data. Las cotas intermedias son
// estimaciones visuales cruzadas entre R-003/P03 y P07. Sin alterar huellas.
// Los dos cierres entre unidades de C30 son sólo alzados de calle sin
// cubierta, trasera ni piso nuevo, como la junta de cuadra-detail-data.
import {colorFollaje} from './follaje.js'

const letra={
 Z:'06460040',A:'002640 1232',B:'00063645443303 3342403000',C:'461605011040',D:'00062645412000',
 E:'46060040 0333',F:'000646 0333',G:'4616050110404323',I:'0646 2620 0040',L:'060040',
 M:'0006234640',N:'00064046',O:'0006464000',P:'00063645433303',R:'00063645433303 2340',
 S:'460603434000',T:'0646 2620',U:'060110304146',1:'152620',7:'064610',5:'46060333413000'
}
function eje(g,movil,[x,z],[X,Z],s=a=>a){
 const l=Math.hypot(X-x,Z-z),u=(X-x)/l,v=(Z-z)/l,ang=Math.atan2(v,u)
 const p=(a,y,d=0)=>[x+u*s(a)-v*d,y,z+v*s(a)+u*d]
 const plano=(a,b,y,h,d,c)=>g.quad(p(a,y,d),p(b,y,d),p(b,h,d),p(a,h,d),c)
 const lado=(a,y,h,d,e,c)=>g.quad(p(a,y,d),p(a,y,e),p(a,h,e),p(a,h,d),c)
 const tapa=(a,b,y,d,e,c)=>g.quad(p(a,y,d),p(b,y,d),p(b,y,e),p(a,y,e),c)
 const caja=(a,b,y,h,d,e,c)=>g.caja(p((a+b)/2,(y+h)/2,(d+e)/2),s(b)-s(a),h-y,e-d,c,ang)
 function t(a,y,b,h,w,d,c){
  if(movil&&g.hilo)return g.hilo(p(a,y,d),p(b,h,d),w,c)
  const m=w*.5/Math.hypot(a-b,y-h),i=(y-h)*m,j=(b-a)*m
  g.quad(p(a-i,y-j,d),p(b-i,h-j,d),p(b+i,h+j,d),p(a+i,y+j,d),c)
 }
 function texto(txt,a,y,w,h,d,c){
  w/=txt.length
  for(let ch of txt){
   for(const f of letra[ch].split(' ')){
    for(let i=2;i<f.length;i+=2)t(a+w*(.1+.2*f[i-2]),y+h*f[i-1]/6,a+w*(.1+.2*f[i]),y+h*f[i+1]/6,Math.min(.19*w,.14*h),d,c)
   }
   a+=w
  }
 }
 function rejilla(a,b,y,h,n,m,d,c,w=.035){
  for(let i=0;i<=n;i++){const x=a+(b-a)*i/n;t(x,y,x,h,w,d,c)}
  for(let i=0;i<=m;i++){const r=y+(h-y)*i/m;t(a,r,b,r,w,d+.003,c)}
 }
 function disco(x,y,r,d,c,N=10){
  const q=j=>p(x+r*Math.cos(6.283185*j/N),y+r*Math.sin(6.283185*j/N),d)
  for(let i=1;i<N-1;i++)g.tri(q(0),q(i),q(i+1),c)
 }
 function cortina(a,b,y,h,d,c,k){
  plano(a,b,y,h,d,k)
  plano(a+.058,b-.058,y+.035,h-.10,d+.016,c)
  for(let i=y+.11;i<h-.11;i+=movil?.118:.11)t(a+.06,i,b-.06,i,.021,d+.027,k)
  plano(a,b,h-.04,h+.05,d+.048,c)
 }
 return {p,g,movil,l,plano,lado,tapa,caja,t,texto,rejilla,disco,cortina}
}
const marfil=0xe5ded0,yeso=0xd9d3ca,antracita=0x353338,carbon=0x24252b,arena=0xb4a892
const ochava=[53.57592,-105.343545],papel=[56.12256,-109.79264],fin=[59.51484,-73.00162]
const A=[46.312,-79.259],B=[50.483,-65.534],C=[53.09,-53.052],D=[54.915,-41.87]
function aire({plano,caja,disco,t},x,d,y=2.86){
 caja(x-.49,x+.49,y,y+.66,d-.36,d,0xb7afa1)
 disco(x-.1,y+.325,.25,d+.009,0x4b4746,8)
 disco(x-.1,y+.325,.065,d+.017,arena,5)
 for(let i=0;i<3;i++)t(x-.45,y+.15+i*.18,x+.19,y+.15+i*.18,.021,d+.024,0x8c8982)
 plano(x+.27,x+.44,y+.16,y+.51,d+.018,0x959391)
}
// Fachadas visuales de los dos pisos, conservando la cubierta del modelo.
// El peto se apoya en una losa delgada con hueco transitable detrás.
function balcones(f,n){
 const {l,plano,caja,t,tapa}=f
 plano(0,l,3.94,10.84,.068,marfil)
 for(const h of [3.95,7.15]){
  caja(0,l,h,h+.17,0,1.2,yeso)
  caja(0,l,h+.17,h+1.24,1.07,1.2,yeso)
  t(0,h+1.19,l,h+1.19,.055,1.214,0xf0ede8)
  for(let j=0;j<n;j++){
   const a=j*l/n+.31,b=(j+1)*l/n-.31
   plano(a,b,h+.97,h+2.75,.091,j%4?0x564d46:0x625a51)
   for(const i of [1,2]){const j=a+(b-a)*i/3;t(j,h+.97,j,h+2.75,.061,.12,0x988778)}
   t(a,h+1.91,b,h+1.91,.062,.12,0x988778)
   if(j%3===0)plano(a+.04,a+(b-a)/3-.04,h+1.02,h+1.81,.105,0x7b604a)
   const x=(a+b)/2
   tapa(x-.15,x+.15,h-.015,.51,.77,0x74685b)
   const z=x+.73*Math.cos(j*3.17)
   t(z,h+.78+.21*Math.sin(2*j),z+.035,h+1.18,.044,1.218,0xbbb6ad)
  }
 }
 caja(0,l,10.55,10.85,0,1.2,yeso)
}
function esquina(g,movil){
 const f=eje(g,movil,papel,ochava)
 const {l,plano,caja,t,texto,rejilla,p}=f
 balcones(f,2)
 // Encuentros rectos de los tres vuelos de la esquina ochavada.
 const a=eje(g,movil,papel,[67.35888,-112.111495]),b=eje(g,movil,ochava,fin)
 // La dirección de Serdán se invierte para que su normal mire al norte.
 for(const [x,X,d] of [[0,a,-1.2],[l,b,1.2]]){
  for(const y of [3.95,7.15,10.55]){
   const h=y+(y>10?.3:1.24)
   if(y===3.95)g.quad(p(x,3.95,.068),p(x,10.84,.068),X.p(0,10.84,d<0?0:.068),X.p(0,3.95,d<0?0:.068),marfil)
   g.tri(p(x,y,0),p(x,y,1.2),X.p(0,y,d),yeso)
   g.quad(p(x,y,1.2),p(x,h,1.2),X.p(0,h,d),X.p(0,y,d),yeso)
  }
 }
 plano(0,l,.07,3.96,.19,antracita)
 plano(.83,4.28,.17,2.41,.215,0x484746)
 plano(1.04,1.99,.2,2.36,.23,0xc4beb3)
 rejilla(.88,4.23,.16,2.41,11,3,.25,carbon)
 plano(.84,4.24,2.76,3.91,.218,0x465156)
 rejilla(.84,4.24,2.76,3.91,7,2,.24,carbon,.058)
 for(const i of [.36,l-.36])caja(i-.36,i+.36,.07,3.95,.13,.37,0x414146)
 texto('PAPELSONORENSE',.93,2.47,3.2,.195,.269,0xd1ba84)
 texto('PAPELERIA',1.21,3.31,2.72,.36,.27,0x56b4d2)
 texto('GUTIERREZ',1.21,2.89,2.72,.32,.27,0x56b4d2)
 texto('ABIERTO',2.15,1.76,1.28,.18,.275,0xe44054)
 plano(4.43,4.83,1.95,2.21,.385,0x3c8b68)
 for(const a of [.15,4.43]){
  plano(a,a+.41,.84,1.4,.386,0xbcb6a5)
  plano(a+.05,a+.32,.94,1.25,.398,a<1?0xc7907b:0x926a58)
 }
}
// Desde P04a y P05 el extremo de las persianas precede al de la huella
// registrada. El último módulo se trata como retorno hacia el aparcamiento
// bajo el volado, conservando el muro estructural, la cubierta y la planta.
const retranqueo=5.65
function locales(g,movil){
 const base=eje(g,movil,ochava,fin)
 balcones({...base,l:base.l-retranqueo},9)
 // Quiebre entre comercios situado por las dos visuales de P04/P04a.
 // El último grupo absorbe la diferencia con el testero registrado.
 const f=eje(g,movil,ochava,fin,a=>a<=22.61?a*.81:18.3141+(a-22.61)*(base.l-retranqueo-18.3141)/(base.l-22.61))
 const {l,plano,lado,caja,t,rejilla,texto,cortina}=f
 plano(0,l,.07,3.97,.207,marfil)
 lado(l,.07,3.97,0,.207,marfil)
 plano(0,14.9,.095,3.94,.228,0x424046)
 for(const [a,b,c] of [[.48,2.72,0x74624e],[3.26,7.56,0xb9b7ae],[8.10,10.55,0xc4c0b5],[11,14.42,0x625549]]){
  plano(a,b,.23,2.41,.25,c)
  plano(a,b,2.76,3.93,.25,0x56605e)
  rejilla(a,b,2.76,3.93,Math.round((b-a)*2.1),3,.277,0x392e28,.055)
  if(a<8||a>10)rejilla(a,b,.22,2.44,Math.round((b-a)*4),a>10?6:2,.31,0x231f24,.034)
  else t((a+b)/2,.22,(a+b)/2,2.42,.055,.274,arena)
  caja(a-.46,a,.09,3.95,.18,.355,0x34363f)
 }
 plano(4.82,5.15,.28,2.42,.268,0x754c39)
 texto('PAPEL',3.59,2.48,3.73,.225,.32,0xc3af83)
 texto('SONORENSE',8.06,2.48,2.61,.222,.32,0xc3af83)
 for(const x of [1.55,5.82,12.17,13.55])aire(f,x,.71)
 caja(14.44,14.87,.09,3.95,.15,.37,antracita)
 // Uniformes, dos grupos de persianas y una puerta doble.
 plano(14.95,l-.19,.09,3.93,.22,0xd4cdc1)
 for(const [a,b,y] of [[15.1,17.5,.64],[19.56,21.94,.46],[22.62,26.41,.67],[26.51,28.59,.2],[28.72,l-.39,.67]]){
  cortina(a,b,y,2.43,.25,0xddd6ca,0x908983)
 }
 plano(17.6,19.46,.17,2.42,.252,0xe9e5db)
 rejilla(17.6,19.46,.17,2.42,12,2,.268,0xaca8a2,.021)
 for(const x of [14.96,22.25,l-.18])caja(x-.18,x+.18,.07,3.97,.12,.355,yeso)
 plano(26.54,28.55,.125,.24,.31,0xcc8430)
 texto('175A',22.018,1.16,.45,.17,.372,carbon)
 const azul=0x293869
 for(let j=0;j<9;j++){
  const a=15+j*1.94
  plano(a,a+1.92,2.61,3.78,.252,[0x4a666d,0x747973,0x827063,0x575a62][j%4])
  plano(a+.52,a+1.37,2.62,3.42,.266,j%2?0xac917c:0x907f7a)
 }
 plano(15,22,2.53,2.74,.29,azul)
 aire(f,20.77,.69,2.79)
 caja(22.61,32.48,2.58,3.51,.21,.41,0xe9e3db)
 for(const x of [22.85,27.73]){
  texto('FONTES',x+.26,2.98,3.32,.396,.428,azul)
  texto('UNIFORMES',x+.48,2.69,2.97,.191,.428,azul)
  f.disco(x+3.94,3.28,.132,.43,azul,8)
  t(x+3.83,3.19,x+4.17,3,.132,.43,0x65942d)
  t(x+4.20,3.27,x+4.03,2.66,.16,.43,azul)
 }
}
function costado(g,movil){
 const f=eje(g,movil,fin,[74.13372,-76.5964])
 const {l,plano,caja,rejilla,texto}=f
 plano(-.07,l,.09,10.84,.055,marfil)
 const a=eje(g,movil,ochava,fin),x=a.l-retranqueo
 for(const h of [3.95,7.15])a.lado(x,h+.17,h+1.24,.068,1.07,yeso)
 const q=a.p(x,0,.91),w=a.p(a.l,0,.343)
 const r=eje(g,movil,[q[0],q[2]],[w[0],w[2]])
 r.plano(0,r.l,2.42,10.84,0,marfil)
 r.lado(0,2.42,10.84,-.9,0,0xbab4a9)
 r.lado(r.l,2.42,10.84,-.43,0,0xbab4a9)
 for(const h of [4.83,8.31]){
  for(const [a,b] of [[.49,3.44],[4.55,5.21]]){
   r.plano(a,b,h,h+.81,.03,0x504b47)
   r.rejilla(a,b,h,h+.81,a<1?3:1,1,.053,0xd1c2ac,.068)
  }
 }
 r.texto('FONTES',.47,4.14,3.91,.43,.053,0xb3a592)
 r.texto('UNIFORMES',.59,3.70,3.69,.29,.053,0xb8aa95)
 aire(r,3.16,.485,2.81)
 // Perfil de la marquesina y apoyos inclinados del resguardo de entrada.
 a.plano(x,a.l,.07,2.7,.199,0x71655a)
 a.plano(x,a.l,.07,.59,.24,0xbab1a2)
 a.plano(x,a.l,.58,2.55,.24,0x56504c)
 a.caja(x-.03,a.l,2.48,2.66,.163,1.38,0x97795c)
 a.plano(x,a.l,2.46,2.54,1.387,0x733e2f)
 for(const c of [x+.36,x+2.81,a.l-.31]){
  g.viga(a.p(c,.08,1.19),a.p(c-.26,2.48,1.07),.078,0xd8cfc0)
  a.t(c,.63,c,2.45,.056,.282,0x9a8676)
 }
 for(const [i,k] of [0xe5b73d,0xe0a334,0xefa633,0x4c908e].entries()){
  const c=x+.23+i*.425
  a.caja(c,c+.39,.077,.76,.28,.74,k)
 }
 for(const h of [5.66,8.86])for(const [a,b] of [[.44,4.18],[6.23,7.38],[9.67,l-.56]]){
  plano(a,b,h,h+.73,.08,0x59514b)
  rejilla(a,b,h,h+.73,b-a<2?1:4,1,.103,0xb2a996,.07)
 }
 caja(4.87,8.5,10.63,12.06,-.22,.059,marfil)
 plano(5.49,7.96,10.98,11.69,.09,0x554f49)

}
// P04 y P04a. La junta alta conserva la modulación de C30/29. La zona
// de servicio enlaza con el primer tramo del frente ciego de P05.
function pardo(g,movil){
 const f=eje(g,movil,A,[41.098,-106.043])
 const {plano,caja,t,rejilla,p,disco,texto}=f
 const barro=0x926e58,oscuro=0x5d4335
 plano(0,15.23,.07,6.2,.089,barro)
 for(const x of [3.13,7.81,12.82]){
  t(x,.09,x,6.21,.034,.104,0x372928)
  if(x<4)t(x+.029,.09,x+.029,6.21,.012,.106,0x917663)
 }
 t(0,2.66,15.22,2.66,.035,.104,0x392927)
 t(0,2.689,4.58,2.689,.012,.106,0x917663)
 plano(.06,2.76,.09,2.15,.109,oscuro)
 plano(.17,1.32,.14,2.05,.13,0x80604a)
 rejilla(.17,1.32,.16,2.04,6,2,.142,0x624d3b)
 plano(1.47,2.69,.14,2.05,.13,0x644633)
 caja(.03,2.82,2.10,2.42,.08,.49,0xa17b61)
 for(const x of [2.02,9.27]){
  caja(x-.27,x+.27,3.77,3.94,.05,.37,0x514a42)
  g.quad(p(x-.264,3.77,.37),p(x+.264,3.77,.37),p(x+.264,3.67,.23),p(x-.264,3.67,.23),0xc8bb96)
 }
 for(const x of [4.62,7.36,11.95])disco(x,.33,.07,.12,0x342a27,6)
 caja(10.99,11.058,.06,2.51,1.53,1.59,0x716f69)
 // Señal vuelta al sur.
 f.lado(11,1.95,2.55,1.28,1.86,0xe6e4d7)
 const a=p(11,0,1.28),b=p(11,0,1.86)
 const s=eje(g,movil,[a[0],a[2]],[b[0],b[2]])
 s.disco(.29,2.25,.254,.014,0x9d3427)
 s.disco(.29,2.25,.212,.018,0xeeebdc)
 s.texto('E',.19,2.11,.21,.29,.026,carbon)
 s.t(.115,2.43,.46,2.07,.048,.035,0xa33828)
}
function blanco(g,movil){
 const f=eje(g,movil,B,A),{l,plano,caja,t,rejilla,cortina}=f
 const azul=0x4d6292
 plano(0,12.18,.054,4.16,0,0xe2d8c5)
 plano(12.18,l,.054,6.2,0,0x936c55)
 f.lado(12.18,4.16,6.2,-.24,0,0x735544)
 cortina(12.77,14.06,.145,2.2,.04,0x95775b,0x654d3d)
 t(12.18,2.66,l,2.66,.04,.02,0x644634)
 caja(0,12.21,2.39,2.53,-.05,.91,azul)
 for(const [a,b] of [[.04,6.16],[6.26,12.18]]){
  caja(a,b,4.07,4.21,-.11,.14,azul)
  plano(a+.16,b-.16,2.54,3.63,.032,0xf1e8d9)
  t(a+.18,3.66,b-.18,3.66,.05,.05,0xbba88a)
  caja(a+.34,a+1.8,.115,.25,-.04,.37,0xa9947c)
  plano(a+.32,a+1.86,.26,2.35,.042,azul)
  plano(a+.49,a+1.78,.27,2.33,.056,0xefe9df)
  rejilla(a+.51,a+1.75,.31,2.29,9,1,.068,0xaea398,.018)
  plano(a+2.12,b-.45,1,2.37,.045,azul)
  plano(a+2.23,b-.55,1.09,2.21,.055,0x4d4844)
  rejilla(a+2.08,b-.39,1,2.35,13,3,.121,0xede3ca,.039)
  caja(a+1.97,b-.29,.91,1.01,0,.23,azul)
  caja(b-.3,b-.095,1.27,1.58,.04,.21,0x79736b)
 }
 plano(3.65,5.24,2.64,3.54,.049,0xbc8060)
 for(let y=2.75;y<3.52;y+=.13)t(3.65,y,5.24,y,.02,.061,0x9b7354)
 // Alambre helicoidal visto sobre el pretil desde ambos extremos.
 for(let j=0;j<=3;j++)t(.06+j*4,4.11,.06+j*4,4.81,.039,.09,antracita)
 let a=[0,4.27]
 for(let i=1;i<=96;i++){
  const k=i*Math.PI/4,b=[.125*i+.37*Math.sin(k),4.47-.31*Math.cos(k)]
  t(...a,...b,.013,.078,0x77746c)
  a=b
 }
}
function turquesa(g,movil){
 const f=eje(g,movil,C,B),{l,caja,t,cortina,plano}=f
 caja(0,l,2.77,2.936,-.04,1.05,0x8a6c67)
 cortina(2.91,6.22,.156,2.64,.099,0x474944,0x242321)
 for(const [a,b] of [[.4,2.22],[6.83,9.69]]){
  caja(a-.07,b+.07,.607,.688,.032,.24,0x916957)
  for(let i=.83;i<2.32;i+=.38)t(a,i,b,i,.028,.154,0xcf9f63)
 }
 for(const x of [6.31,9.94,11.67])plano(x,x+.087,3.11,4.38,.134,0x588f89)
}
function cafe(g,movil){
 const f=eje(g,movil,D,C),{l,p,caja,plano,t,texto,disco,rejilla}=f
 const oro=0xe4a849,acero=0x29272a
 // Dos huecos con chevrones, portal vino y paño de reja al norte.
 plano(0,l,.067,3.64,.186,0x63c4dd)
 f.lado(l,.067,4.12,-.06,.186,0x5298a8)
 f.lado(0,.067,4.12,-.06,.186,0x5298a8)
 plano(0,l,.085,.91,.205,0x3986b4)
 plano(0,l,3.64,4.12,.186,0x63c4dd)
 caja(0,l,3.94,4.09,.03,.315,0xa0837b)
 t(.03,3.56,l,3.56,.061,.212,0x348592)
 plano(9.94,11.12,.14,2.41,.227,0x222e31)
 rejilla(9.96,11.09,.15,2.39,8,2,.247,0x46484a)
 // Composición original a base de abanicos, flores y un colibrí
 // geométrico. Las rejas y la puerta pasan por delante de la pintura.
 const faceta=(a,b,c,d,k)=>g.tri(p(...a,d),p(...b,d),p(...c,d),k)
 for(const [x,y,r] of [[.43,.15,.41],[1.13,.19,.68],[1.68,.23,.49],[2.21,.26,.61],[2.61,.16,.42],[3.24,.13,.48],[3.98,.17,.46],[4.79,.18,.53],[5.31,.18,.66],[5.96,.14,.43],[8.24,.17,.54],[8.73,.16,.43],[9.42,.18,.57]]){
  for(let j=0;j<6;j++){
   const a=.15+.52*j,b=r*(.87+.17*Math.sin(j*2+x*5))
   const punta=[x+b*Math.cos(a),y+b*Math.sin(a)],pie=[x,y]
   const medio=[(x+punta[0])*.5,(y+punta[1])*.5],i=Math.sin(a)*r*.165,v=Math.cos(a)*r*.165
   const d=.213+.001*j+.0006*x
   faceta(pie,punta,[medio[0]-i,medio[1]+v],d,j%2?0x4f9e51:0x277c65)
   faceta(pie,punta,[medio[0]+i,medio[1]-v],d,j%2?0x8fc858:0x48b889)
  }
 }
 for(const [x,y] of [[.56,.86],[1.54,1.11],[2.32,1.27],[3.55,.62],[5.13,.95],[8.67,.55],[9.48,.69]]){
  t(x+.15,.29,x,y,.033,.226,0x3b8058)
  for(let j=0;j<5;j++){
   const a=1.25664*j,b=a+.49
   faceta([x,y],[x+.148*Math.cos(a),y+.154*Math.sin(a)],[x+.105*Math.cos(b),y+.105*Math.sin(b)],.228,j%2?0xf28968:0xbe5370)
  }
  disco(x,y,.052,.232,0xffce58,5)
 }
 // Pico afilado, gorguera y remiges de varios tonos.
 const pluma=(a,b,c,k,d=.236)=>faceta(a,b,c,d,k)
 const pecho=[5.47,1.99],dorso=[5.72,1.82],cola=[5.96,1.39]
 pluma([5.21,2.11],[5.22,2.04],[4.56,1.99],0x253951)
 pluma([5.55,1.94],[5.77,2.68],[5.96,2.44],0x3866a8)
 pluma([5.55,1.94],[5.96,2.44],[5.79,1.87],0x6576bd)
 pluma([5.83,1.56],[6.23,1.22],[5.99,1.5],0x3d497b)
 pluma([5.84,1.53],[6.12,1.03],[6.1,1.35],0x6256a3)
 disco(5.35,2.075,.189,.238,0x274682,10)
 pluma([5.22,2.035],[5.44,2.15],[5.52,1.84],0x148d9b,.239)
 pluma([5.23,2.028],dorso,[5.54,1.59],0x5074c4,.24)
 pluma([5.54,1.59],dorso,cola,0x53529a,.24)
 pluma([5.23,2.028],[5.31,1.77],[5.54,1.59],0x96c4d1,.241)
 pluma([5.28,1.992],[5.53,1.88],[5.37,1.74],0xa95295,.242)
 for(const [i,ext] of [[0,[6.25,2.54]],[1,[6.36,2.37]],[2,[6.35,2.19]],[3,[6.25,2.03]]]){
  pluma(pecho,ext,[5.85,1.78-.035*i],[0x3d589e,0x5667b2,0x747ac6,0x8987c9][i],.241+i*.001)
 }
 disco(5.313,2.124,.044,.243,0xe2edd5,7)
 disco(5.308,2.128,.027,.244,0x202540,6)
 for(const x of [3.78,9.03]){
  const a=x-1,b=x+1
  plano(a-.07,b+.07,.851,2.25,.248,0xb9843d)
  plano(a,b,.925,2.183,.262,0x262e2c)
  for(const j of [-1,1]){
   for(let i=0;i<4;i++){
    const u=x+(i*.22-.13)*j,v=u+.408*j,w=i===3?.14:.025
    t(u,1.55,v,2.17,w,.295,oro)
    t(u,1.55,v,.94,w,.295,oro)
   }
   t(x,1.76,x+.33*j,2.17,.105,.297,oro)
   t(x,1.35,x+.33*j,.95,.105,.297,oro)
  }
  caja(a-.085,b+.085,.83,.92,.14,.39,0x875939)
 }
 plano(6.27,7.92,.134,2.37,.246,oro)
 plano(6.35,7.84,.154,2.29,.265,0x742748)
 for(const x of [6.77,7.41]){
  t(x,.78,x,1.66,.087,.295,acero)
  t(x-.12,1.03,x+.12,1.42,.055,.295,acero)
 }
 texto('CASA',6.02,3.99,1.74,.36,.39,0x543326)
 texto('GARMENDIA',5.31,3.46,3.24,.399,.39,0x543326)
 texto('CAFE',6.04,2.94,1.71,.403,.39,0x543326)
 t(7.49,3.367,7.6,3.425,.064,.39,0x543326)
 // Bandera redonda de doble cara perpendicular al muro.
 caja(10.53,10.57,3.22,3.28,.172,1.3,acero)
 const a=p(10.55,0,.56),b=p(10.55,0,1.46)
 const r=eje(g,movil,[a[0],a[2]],[b[0],b[2]])
 r.disco(.45,2.93,.44,0,0x3d5247,14)
 for(const s of [-1,1]){
  r.disco(.45,2.93,.377,.012*s,0xe2ddc7,12)
  r.disco(.45,2.93,.341,.021*s,0x43574c,12)
  const cara=s>0?r:eje(g,movil,[b[0],b[2]],[a[0],a[2]])
  cara.texto('G',.28,2.72,.318,.412,.032,0xd9d3bd)
 }
}
// Estacionamiento. Eje de fachada desde el vértice de la tienda hasta
// la jardinera de C24 (lado corto y poste en lote253-oriente). La boca de
// entrada se comprueba desde P04a y P05, la salida desde P06 y P07.
function entrada(g,movil){
 const f=eje(g,movil,fin,[64.083,-44.291])
 const {p,caja,tapa,lado,plano}=f
 const amarillo=0xe6a32b,blanco=0xecebe4,rojo=0xb3382f,viga=0x58493d
 
 // Paños y ménsulas del cobertizo lateral.
 g.quad(p(-1.25,2.72,-15),p(-.075,2.72,-1.68),p(4.95,2.59,-1.68),p(4.95,2.59,-15),0x95765c)
 plano(-.075,4.95,2.49,2.7,-1.68,viga)
 lado(4.95,2.49,2.67,-15,-1.68,viga)
 for(const d of [-3.24,-8.2,-13.65]){
  g.viga(p(4.68,.05,d),p(4.07,2.6,d),.074,blanco)
  tapa(3.69,3.83,.084,d+.12,d+1.6,0xddd5c6)
 }
 // El resguardo gira en el vértice. La defensa continúa hasta el borde
 // del carril y libera la visual al fondo del acceso desde el norte.
 const v=eje(g,movil,ochava,fin)
 g.quad(v.p(v.l,2.66,1.38),v.p(v.l,2.66,.16),p(-.075,2.72,-1.68),p(.47,2.61,1.26),0x97795c)
 g.quad(v.p(v.l,2.48,1.38),v.p(v.l,2.66,1.38),p(.47,2.61,1.26),p(.47,2.47,1.26),0x795241)
 tapa(.34,1.37,2.62,-1.68,1.26,0x97795c)
 plano(.36,1.37,2.48,2.62,1.26,0x795241)
 g.viga(p(1.32,.06,1.28),p(1.1,2.58,1.21),.077,blanco)
 for(const y of [.28,.71])f.t(-2.07,y,.57,y,.084,1.54,amarillo)
 for(const x of [-2.07,.57])g.viga(p(x,.053,1.54),p(x,.75,1.54),.072,amarillo)
 for(const y of [.28,.71])g.viga(p(.57,y,1.54),p(.57,y,.54),.084,amarillo)
 // Caseta en la isla de control. Ventana al carril de entrada, puerta
 // hacia la salida y costado de calle cerrado, como se ve en P05a.
 caja(5.38,10.20,.086,.217,-3.67,1.02,amarillo)
 caja(5.82,10.03,.21,2.69,-2.48,.67,blanco)
 lado(5.786,1.14,2.21,-1.81,-.44,0x413c40)
 for(const d of [-1.34,-.88])lado(5.77,1.15,2.19,d-.02,d+.02,0xa39485)
 lado(10.045,.23,2.24,-1.94,-.75,0x73675e)
 lado(10.066,.32,2.13,-1.84,-.85,0xc9c9bb)
 lado(10.086,1.21,2.04,-1.74,-.95,0x7b8790)
 caja(5.47,10.38,2.61,2.76,-2.85,.97,0xd0c6b4)
 caja(5.52,10.34,2.76,2.93,-2.81,.96,0x795243)
 for(let x=5.58;x<10.35;x+=.186)f.t(x,2.77,x,2.93,.026,.97,0x53332a)
 caja(10.28,15.23,2.58,2.73,-2.52,.51,0x765749)
 for(const d of [-2.37,.43])g.viga(p(15.03,.06,d),p(15.03,2.6,d),.079,blanco)
 // Letreros altos E en ambos extremos. Las líneas menores no se
 // transcriben por el contraluz y la resolución del panorama.
 for(const a of [5.76,10.10]){
  lado(a,2.89,4.05,-2.26,.39,blanco)
  const u=p(a,0,-2.26),v=p(a,0,.39)
  const o=[u[0],u[2]],q=[v[0],v[2]]
  const r=a===5.76?eje(g,movil,o,q):eje(g,movil,q,o)
  const d=.01
  r.disco(1.32,3.71,.287,d,rojo)
  r.disco(1.32,3.71,.221,d*1.6,blanco)
  r.texto('E',1.2,3.552,.233,.314,d*2.5,antracita)
  r.t(.36,3.272,2.28,3.272,.078,d*2,0x6f5c4c)
  r.t(.66,3.088,1.98,3.088,.09,d*2,0x6f5c4c)
 }
 // Barreras y defensas sobre sus islas, sin cerrar el paso peatonal.
 caja(15.91,17.11,.054,.18,-5.53,.31,amarillo)
 for(const [x,d,s] of [[5.58,-.37,-1],[16.6,-4.4,1]]){
  caja(x-.18,x+.18,.16,1.16,d-.23,d+.23,0xe98230)
  caja(x-.19,x+.19,1.12,1.26,d-.24,d+.24,0x386598)
  caja(Math.min(x,x+s*4.13),Math.max(x,x+s*4.13),.99,1.105,d+.235,d+.31,blanco)
  for(let j=.46;j<3.96;j+=.75)plano(x+j*s,x+(j+.31)*s,.99,1.105,d+.323,rojo)
  g.viga(p(x+s*4.14,.05,d+.31),p(x+s*4.14,1.01,d+.31),.086,amarillo)
 }
 for(const x of [.52,5.54,10.44,15.99])g.viga(p(x,.06,.86),p(x,.96,.86),.113,amarillo)
 for(const [a,b] of [[.56,4.81],[12.71,16]]){
  for(const x of [a,b])g.viga(p(x,.07,.54),p(x,.72,.54),.071,amarillo)
  for(const h of [.28,.71])f.t(a,h,b,h,.084,.54,amarillo)
 }
 for(const [a,b] of [[5.42,5.65],[15.84,16.06],[16.99,17.22]])caja(a,b,.16,1.14,-3.21,-2.91,0xbcb6a9)
 // Farola del borde de entrada y brazo del poste de esquina.
 g.tubo(p(7.67,.073,1.44),p(7.67,6.66,1.44),.11,0x8e8a80,6,.074)
 for(const [x,y,z] of [p(7.67,6.54,1.44),[64.196,6.72,-43.75]]){
  const a=[x,y,z],b=[x-.71,y+.67,z+.11],c=[x-2.15,y+.86,z+.27]
  g.viga(a,b,.067,0x7e7769)
  g.viga(b,c,.069,0x7e7769)
  g.caja(c,.77,.127,.31,0x504f48,-.132)
  g.caja([c[0],c[1]-.089,c[2]],.63,.059,.233,0xece3c5,-.132)
 }
 // Topes del pasillo central. El paño distante visible al este en P05
 // se sitúa al fondo del solar, sin dividirlo junto a Chihuahua (R-002/P04a).
 tapa(11.34,11.46,.06,-38,-7.45,0xe2dfc6)
 tapa(13.13,13.25,.06,-38,-7.45,0xe2dfc6)
 for(let d=-9;d>-38;d-=2.57){
  tapa(13.26,17.61,.06,d-1.17,d-1.105,0xe2dfc6)
  tapa(7.06,11.31,.06,d-1.17,d-1.105,0xe2dfc6)
  lado(11.04,.04,.161,d-.85,d+.85,0xe1c281)
  lado(13.53,.04,.161,d-.85,d+.85,0xe1c281)
  tapa(13.39,13.53,.161,d-.85,d+.85,0xf0dbac)
 }
 plano(4.7,28.51,.04,2.62,-77.71,0x999284)
 plano(4.7,28.51,2.52,2.7,-77.69,0x874e3f)
 // Árbol central al fondo de la caseta, independiente del de la jardinera.
 const pie=p(12.3,.04,-14.45)
 for(let j=0;j<4;j++){
  const a=j*1.64,b=p(12.3+.59*Math.cos(a),1.88,-14.36+.57*Math.sin(a))
  g.tubo(pie,b,.129,0x6c5c49,4,.078)
  const q=p(12.34+1.55*Math.cos(a),3.36+.73*Math.sin(a),-14.32+1.64*Math.sin(a))
  g.viga(b,q,.109,0x6c5c49)
  g.elipse(q,2.19,1.47,1.91,colorFollaje(2,1+.13*Math.sin(a)),6,3)
 }
 g.elipse(p(12.14,4.59,-14.33),2.2,1.33,2.4,colorFollaje(2,1.23),6,3)
}
export function dibujar(g,movil){esquina(g,movil);locales(g,movil);costado(g,movil);pardo(g,movil);blanco(g,movil);turquesa(g,movil);cafe(g,movil);entrada(g,movil)}
