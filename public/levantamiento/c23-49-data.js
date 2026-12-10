// 49 / EB-NE / C23 R3. P01 muestra un ochave de block entre los dos
// frentes enrejados. La longitud del corte es una estimación visual: se
// recortan 1.50 m sobre cada alineación heredada sin mover el ancla gráfica.
const original=[[176.42772,-41.7172],[152.41932,-40.05295],[155.14107,-23.4478],[179.14947,-25.11205]];
const corner=original[0];
const along=(to,d)=>{const dx=to[0]-corner[0],dz=to[1]-corner[1],l=Math.hypot(dx,dz);return [corner[0]+dx*d/l,corner[1]+dz*d/l]};
const abasolo=along(original[3],1.50);
const chihuahua=along(original[1],1.50);

export const C23_49={block:'C23',evidence:'M8-33/C23/R3',buildings:[],openLots:[{
 id:'EB-NE',ownerPrefix:'ESQUINA NORESTE',
 points:[abasolo,chihuahua,original[1],original[2],original[3]],
 height:3.0,color:'#9d8d7d',keepGrilles:true,
 sources:['recorrido/77G-ooH2G6Dx2QbnJ20OAQ.jpg','recorrido/TMvGKzSUcJSVhkTRRxjHIA.jpg'],
 walls:[
  {edge:0,bays:[]},
  {edge:1,bays:[2.5,9.5,16.5].map(x=>({x,w:2.25,h:2.35,b:.15,rect:true,open:true,fullBars:true,barWidth:.055}))},
  {edge:4,bays:[4,10,14].map(x=>({x,w:2.0,h:2.3,b:.15,rect:true,open:true,fullBars:true,barWidth:.055}))}
 ],
 note:'49/EB-NE: recinto abierto con dos frentes enrejados y ochave central de block observado en P01; corte de 1.50 m por lado estimado, sin mover el ancla gráfica.'
}]};
