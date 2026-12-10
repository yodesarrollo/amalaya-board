// 43 / C3-01 / C22 · cuadra 11 · ESTRUCTURA ABIERTA DE CUBIERTAS PLEGADAS, CON FOTO DE CALLE (11-nov-2026).
// Criterio del propietario (10-nov-2026): «más que genérico, una versión aceptable a la realidad
// según las fotos». Fotos: panoramas del recorrido R-001 sobre Obregón (P08 en la esquina con
// Garmendia, P09 y P10 frente al edificio; Street View, dic-2023 según la revisión de octubre) y
// aérea Esri z19 (calco/referencia.webp, ajuste-visual/C22.jpg).
//
// Hoy este edificio sale del frente «estructura-sur» del paramento de octubre (FRONT_BUILDINGS en
// paramento-data.js, que no se edita). El paquete toma ese grupo como dueño, lo retira y lo vuelve a
// construir aquí con la MISMA planta y la MISMA altura (5.4 m): sus 118 colisiones quedan idénticas
// (pruebas-c1-13-enjambre) y no hay muros duplicados. No lleva marca de fábrica a propósito: es una
// estructura abierta con vanos sin cierre, y la prueba de la fábrica exige un modelo detrás de cada
// vano; por lo mismo no lleva equipos sobre la cubierta (pruebas-lamina fija su altura exacta).
//
// Visto en las fotos: espacio abierto de mesas bajo cubiertas plegadas sobre columnas inclinadas
// pintadas de blanco (una con mural); borde de la cubierta con plafón gris y remate rojo ladrillo;
// murete blanco con barandal negro en Obregón y en Garmendia; hacia el oriente, un quiosco acristalado
// de marcos grises (x 92.3–96.2) y, bajo la misma cubierta, un cuerpo cerrado de lámina galvanizada
// con rejilla de ventilación y puerta de servicio (desde x 96.2 hasta OB-21); al fondo, un muro de
// ladrillo con vanos. En la aérea, seis pliegues en V sobre la cubierta clara (mediana #e4dccc).
// R2: los pliegues y apoyos de P08/P09 se representan dentro de la planta registrada.
// Son estimaciones visuales. El barandal, el vuelo exacto y el frente sur se mantienen
// fuera de esta corrección; el paramento conserva su altura nominal y colisiones.
// Sin cambio: la planta del paramento queda 1.6–3.2 m detrás del borde de la cubierta que muestra la
// aérea; moverla cambiaría las colisiones auditadas, así que se conserva y se anota como límite. La
// huella provisional de OB-21 (x 100.6–114.3) sigue ocupando el tramo de lámina x 100.6–107.6.
const blanco='#e2e0d8',ladrillo='#a65a4a',plafon='#5f6466',vidrio='#3b4a50',marcoGris='#5b6264',lamina='#aeb4b5';
// Vanos abiertos del espacio de mesas: murete de 0.6 m y borde de cubierta de 1.2 m.
const abierto=(x,w=3.8)=>({x,w,h:3.6,b:.6,rect:true,open:true,noBars:true});
const panel=x=>({x,w:1.6,h:2.2,b:.3,rect:true,noBars:true,fillColor:vidrio,frameColor:marcoGris,frameWidth:.08});
export function cubiertaPlegada43(points,height){
 // La aérea permite contar seis motivos en V. Cada línea de valle quiebra en
 // el interior de la planta: no es una franja que dependa sólo de x.
 const start=75.2,end=99.947,folds=6,rise=.67,eave=height+.05,shear=.15;
 const minZ=Math.min(...points.map(p=>p[1])),maxZ=Math.max(...points.map(p=>p[1]));
 const creaseZ=(minZ+maxZ)/2,halfDepth=(maxZ-minZ)/2;
 const breaks=Array.from({length:2*folds+1},(_,i)=>start+(end-start)*i/(2*folds));
 const axis=(x,z)=>x+shear*(Math.abs(z-creaseZ)-halfDepth);
 const top=u=>{
  if(u<=start||u>=end)return eave;
  const phase=(u-start)*folds/(end-start)%1;
  return eave-rise*(1-Math.abs(2*phase-1));
 };
 const clip=(polygon,value,keepPositive)=>polygon.flatMap((a,i)=>{
  const b=polygon[(i+1)%polygon.length],va=value(a),vb=value(b);
  const inside=v=>keepPositive?v>=-1e-9:v<=1e-9;
  if(inside(va)===inside(vb))return inside(va)?[a]:[];
  const t=va/(va-vb),hit=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return inside(va)?[a,hit]:[hit];
 });
 const clean=polygon=>polygon.filter((point,i,ring)=>{
   const prev=ring[(i+ring.length-1)%ring.length];
   return Math.hypot(point[0]-prev[0],point[1]-prev[1])>1e-7;
  });
 // Los pliegues se recortan al intervalo registrado. El paño oriental se
 // añade después como un único polígono cóncavo: dividirlo por la línea de
 // quiebre producía componentes desconectados y un puente triangular fuera
 // de la huella junto a OB-21.
 const footprint=clip(clip(points,p=>p[0]-start,true),p=>p[0]-end,false);
 const ranges=[[-Infinity,start],...breaks.slice(0,-1).map((v,i)=>[v,breaks[i+1]]),[end,Infinity]];
 const contour=[];
 for(const side of [-1,1]){
  const half=clip(footprint,p=>side*(p[1]-creaseZ),true);
  const axisSide=p=>p[0]+shear*(side*(p[1]-creaseZ)-halfDepth);
  for(const [min,max] of ranges){
   let polygon=half;
   if(Number.isFinite(min))polygon=clip(polygon,p=>axisSide(p)-min,true);
   if(Number.isFinite(max))polygon=clip(polygon,p=>axisSide(p)-max,false);
   polygon=clean(polygon);
   if(polygon.length<3)continue;
   const anchor=polygon[0],u=axisSide(anchor);
   const pitched=Number.isFinite(min)&&Number.isFinite(max)&&min>=start&&max<=end;
   const sample=Math.max(start+1e-6,Math.min(end-1e-6,pitched?(min+max)/2:u));
   const phase=(sample-start)*folds/(end-start)%1;
   const derivative=pitched?(phase<.5?-2*rise*folds/(end-start):2*rise*folds/(end-start)):0;
   contour.push({points:polygon,anchor,top:top(u),gradient:[derivative,derivative*shear*side]});
  }
 }
 const eastern=clean(clip(points,p=>p[0]-end,true));
 if(eastern.length>=3)contour.push({points:eastern,anchor:eastern[0],top:eave,gradient:[0,0]});
 const edgeProfile=(a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),cuts=[0,1];
  if(Math.abs(dz)>1e-8){const t=(creaseZ-a[1])/dz;if(t>0&&t<1)cuts.push(t);}
  const sections=[...cuts].sort((s,t)=>s-t);
  for(let i=0;i<sections.length-1;i++){
   const lo=sections[i],hi=sections[i+1],mid=(lo+hi)/2,side=a[1]+dz*mid<creaseZ?-1:1;
   const u=t=>a[0]+dx*t+shear*(side*(a[1]+dz*t-creaseZ)-halfDepth);
   const du=u(hi)-u(lo);
   if(Math.abs(du)>1e-9)for(const mark of breaks){const t=lo+(mark-u(lo))*(hi-lo)/du;if(t>lo+1e-8&&t<hi-1e-8)cuts.push(t);}
  }
  return [...new Set(cuts.map(t=>t.toFixed(9)))].map(Number).sort((s,t)=>s-t)
   .map(t=>[length*t,top(axis(a[0]+dx*t,a[1]+dz*t))-.05]);
 };
 const onEdge=(edge,fraction)=>{
  const a=points[edge],b=points[(edge+1)%points.length];
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const inset=.15;
  return [a[0]+dx*fraction+dz*inset/length,a[1]+dz*fraction-dx*inset/length];
 };
 const braces=[
  // Garmendia, apoyo diagonal claramente visible desde P08.
  {edge:1,foot:.28,head:.74,width:.38},
  // Obregón, los dos apoyos oblicuos que enmarcan la estructura en P09.
  {edge:0,foot:.43,head:.49,width:.37},
  {edge:0,foot:.77,head:.70,width:.40},
 ].map(({edge,foot,head,width})=>{
  const [x0,z0]=onEdge(edge,foot),[x1,z1]=onEdge(edge,head);
  return {foot:[x0,.65,z0],head:[x1,top(x1)-.13,z1],width,color:'#efebe5'};
 });
 const period=(end-start)/folds;
 const chevrons=Array.from({length:folds},(_,i)=>{
  const u=start+(i+.5)*period;
  return [[u,minZ],[u+shear*halfDepth,creaseZ],[u,maxZ]];
 });
 return {contour,edgeProfile,braces,chevrons,creaseZ,thickness:.15,fascia:[{color:ladrillo,offset:.015,height:.18},{color:plafon,offset:.195,height:.12}]};
}
export const C22_43={block:'C22',evidence:'C22/20261111-modelado',buildings:[{
 id:'C3-01',height:5.4,color:blanco,roofColor:'#e4dccc',uncertainty:1.6,
 surfaceMaterial:{metalness:0,roughness:.95},liteLod:true,foldedCanopy:cubiertaPlegada43,
 sources:['recorrido/lKsrvsfkAzaSnxEQUwrxfA.jpg','recorrido/mxEvNEtgLgOSxKsRFwCiHg.jpg','recorrido/lYkbkN5HLT-6YQS4vIsd2g.jpg','evidence/paramento-20261007/revision.json','calco/referencia.webp','ajuste-visual/C22.jpg','evidence/C3-01/20261006-01-cierre.json','https://raw.githubusercontent.com/yodesarrollo/amalaya-board/c6d920b32d5f776c5eee5740483254d6ee6857cc/public/levantamiento/evidence/C22/20261111-modelado/ficha.json'],
 // Aristas de la planta registrada (paramento, sin points propios): 0 Obregón (de oriente a
 // poniente, x 99.95 → 75.33), 1 y 2 Garmendia, 3 y 4 Sufragio Efectivo, 5 hacia C3-02, 6 y 7 contra OB-21.
 facades:[
  // Lámina con rejilla (x 99.95–96.2), quiosco acristalado con el hueco oscuro bajo la cubierta
  // encima (x 96.0–92.3) y cuatro vanos abiertos hasta la esquina con Garmendia.
  {edge:0,plain:true,bands:[{x:1.875,w:3.75,y:2.1,h:4.2,d:.03,color:lamina}],
   bays:[{x:1.9,w:1.1,h:.7,b:2,rect:true,noBars:true,fillColor:'#8a9091',frameColor:'#9aa0a1',frameWidth:.05},
    panel(4.85),panel(6.65),{x:5.85,w:3.6,h:1.45,b:2.75,rect:true,open:true,noBars:true},
    abierto(9.981),abierto(14.144),abierto(18.306),abierto(22.469)]},
  // En el binario móvil este vano debe seguir siendo un hueco real: un panel
  // LOD oscuro tapaba casi todo el apoyo blanco observado desde P08.
  {edge:1,plain:true,liteOpeningsExact:true,bays:[abierto(2.49,3.9)]},
  {edge:2,plain:true,bays:[abierto(2.5,3.9),abierto(6.75,3.9)]},
  {edge:3,tipo:'muro',colorRemate:ladrillo},
  {edge:4,tipo:'muro',colorRemate:ladrillo}],
 hypothesis:{id:'H43-01',status:'reconstruido con foto de calle sobre la planta y altura del paramento de octubre',measured:false,photoreal:false,generic:false,
  observed:'Espacio abierto de mesas bajo cubiertas plegadas sobre columnas inclinadas blancas; borde de cubierta con plafón gris y remate rojo ladrillo; murete blanco con barandal negro en Obregón y Garmendia; quiosco acristalado de marcos grises; cuerpo de lámina galvanizada con rejilla y puerta de servicio bajo la misma cubierta; muro de ladrillo con vanos al fondo (fotos P08, P09 y P10). En la aérea, seis pliegues en V sobre la cubierta clara (mediana #e4dccc).',
  estimated:'Vanos de tamaño y posición aproximados. Seis pliegues estimados de paso 4.12 m y desnivel 0.67 m, entre 4.78 y 5.45 m en coordenadas de la escena. Tres apoyos inclinados estimados de 0.37–0.40 m de sección y 1.42–2.29 m de desplazamiento horizontal. El vuelo real y el barandal quedan pendientes. Lámina como banda de color; cara sur por tipología.',
  unchanged:'Planta registrada del paramento de octubre (frente estructura-sur, paramento-data.js sin editar) y altura de 5.4 m, con sus 118 colisiones; la planta queda 1.6–3.2 m detrás del borde de la cubierta que muestra la aérea; la esquina ocupada por la huella provisional de OB-21 queda recortada como antes.',
  decision:{by:'Alejandro Puebla (propietario)',date:'2026-11-10',text:'Más que genérico, una versión aceptable a la realidad según lo que muestren las fotos.'}},
 note:'43/C3-01: estructura abierta de cubiertas plegadas con quiosco acristalado y cuerpo de lámina en Obregón; foto de calle P08–P10 sobre la planta y altura del paramento.'}]};
