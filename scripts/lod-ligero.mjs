// Shared by generar-vista-ligera.mjs and pruebas-lod-ligero.mjs: the phone
// overview LOD of a paramento wall (wall() with liteLod) is its outer face plus
// one flat panel per opening. Panels sit 6 cm proud of the face so the 5 cm
// quantization of the overview can never place them behind the wall.
export const LOD_OFFSET=.06;

// Outline of an opening in wall-local metres (x along the wall, y up).
export function lodOutline(v){
 const lo=v.b+(v.infill||0),r=v.w/2,top=v.b+v.h;
 if(v.rect)return [[v.x-r,lo],[v.x+r,lo],[v.x+r,top],[v.x-r,top]];
 const spring=Math.max(lo,top-r);
 return [[v.x-r,lo],[v.x+r,lo],[v.x+r,spring],...Array.from({length:7},(_,k)=>{const t=Math.PI*(k+1)/8;return [v.x+r*Math.cos(t),top-r+r*Math.sin(t)];}),[v.x-r,spring]];
}

// Triangles of one LOD wall in world coordinates: [{vs:[V,V,V],color,part}].
// `matrix` is the wall group's column-major world matrix captured by compact().
export function lodTriangles(w,Vector3){
 const e=w.matrix,at=(x,y,z)=>new Vector3(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);
 const out=[],fan=(pts,color,part)=>{for(let i=1;i<pts.length-1;i++)out.push({vs:[pts[0],pts[i],pts[i+1]],color,part});};
 const rect=(x0,y0,x1,y1,z,color,part)=>fan([at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),at(x0,y1,z)],color,part);
 if(w.cutouts?.length){
  const ys=[0,w.height,...w.cutouts.flatMap(v=>[v.b,v.b+v.h])].filter(y=>y>=0&&y<=w.height).sort((a,b)=>a-b),levels=[...new Set(ys)];
  for(let j=0;j<levels.length-1;j++){
   const y0=levels[j],y1=levels[j+1];if(y1-y0<1e-6)continue;let spans=[[0,w.length]];
   for(const v of w.cutouts){if(v.b>=y1||v.b+v.h<=y0)continue;const lo=v.x-v.w/2,hi=v.x+v.w/2;spans=spans.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.max(a,lo)],[Math.min(b,hi),b]].filter(([l,r])=>r-l>1e-6));}
   for(const [x0,x1] of spans)fan([at(x0,y0,0),at(x1,y0,0),at(x1,y1,0),at(x0,y1,0)],w.color,'muro');
  }
 }else fan([at(0,0,0),at(w.length,0,0),at(w.length,w.height,0),at(0,w.height,0)],w.color,'muro');
 for(const v of w.bays){
  const grille=v.overviewGrille,left=v.x-v.w/2,right=v.x+v.w/2,top=v.b+v.h;
  if(grille){
   // One continuous light surround, seen behind the projecting opening panel.
   const fw=v.frameWidth;
   rect(left-fw,v.b-fw,right+fw,top+fw,.015,v.frameColor,'marco');
  }
  fan(lodOutline(v).map(([x,y])=>at(x,y,LOD_OFFSET)),v.color,'vano');
  if(v.upperGrille){
   const panel=v.upperGrille,bottom=v.b+panel.sill,upper=bottom+panel.h,start=v.x-panel.w/2;
   rect(start,bottom,start+panel.w,upper,.12,panel.backColor,'paño de puerta');
   for(let i=1;i<=panel.bars;i++){
    const x=start+i*panel.w/(panel.bars+1);
    rect(x-panel.barWidth/2,bottom,x+panel.barWidth/2,upper,.19,panel.barColor,'barrote de puerta');
   }
  }
  if(grille){
   for(let i=1;i<grille.columns;i++){
    const x=left+v.w*i/grille.columns;
    rect(x-grille.barWidth/2,v.b,x+grille.barWidth/2,top,.14,grille.color,'barrote');
   }
   const y=v.b+.64*v.h;
   rect(left,y-grille.railHeight/2,right,y+grille.railHeight/2,.145,grille.color,'travesaño');
  }
 }
 return out;
}
