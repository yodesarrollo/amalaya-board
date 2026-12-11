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
 if(w.cutouts?.length){
  const ys=[0,w.height,...w.cutouts.flatMap(v=>[v.b,v.b+v.h])].filter(y=>y>=0&&y<=w.height).sort((a,b)=>a-b),levels=[...new Set(ys)];
  for(let j=0;j<levels.length-1;j++){
   const y0=levels[j],y1=levels[j+1];if(y1-y0<1e-6)continue;let spans=[[0,w.length]];
   for(const v of w.cutouts){if(v.b>=y1||v.b+v.h<=y0)continue;const lo=v.x-v.w/2,hi=v.x+v.w/2;spans=spans.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.max(a,lo)],[Math.min(b,hi),b]].filter(([l,r])=>r-l>1e-6));}
   for(const [x0,x1] of spans)fan([at(x0,y0,0),at(x1,y0,0),at(x1,y1,0),at(x0,y1,0)],w.color,'muro');
  }
 }else{
  const rect=(l,b,r,t)=>{if(r>l&&t>b)fan([at(l,b,0),at(r,b,0),at(r,t,0),at(l,t,0)],w.color,'muro');};
  const portal=w.bays.find(v=>v.liteDepth>0);
  if(portal){
   const left=portal.x-portal.w/2,right=portal.x+portal.w/2,top=portal.b+portal.h;
   rect(0,0,left,w.height);rect(right,0,w.length,w.height);
   rect(left,0,right,portal.b);rect(left,top,right,w.height);
  }else rect(0,0,w.length,w.height);
 }
 const grilleDepth=w.streetProjectionLimit??Infinity;
 for(const v of w.bays){
  fan(lodOutline(v).map(([x,y])=>at(x,y,v.liteDepth?-v.liteDepth:LOD_OFFSET)),v.color,v.liteDepth?'portal':'vano');
  const strip=(x0,y0,x1,y1,z,color,part)=>fan([at(x0,y0,z),at(x1,y0,z),at(x1,y1,z),at(x0,y1,z)],color,part);
  if(v.cage){
   const {width,bottom,top,depth,railLevels,color,frame,plinth}=v.cage;
   const left=v.x-width/2,right=v.x+width/2;
   strip(left-.04,0,right+.04,plinth.height,plinth.depth,plinth.color,'reja-baja-base');
   const outside=v.x-frame.width/2,inside=v.x+frame.width/2;
   strip(outside,0,outside+frame.thickness,frame.top,.10,frame.color,'reja-baja-marco');
   strip(inside-frame.thickness,0,inside,frame.top,.10,frame.color,'reja-baja-marco');
   strip(outside,frame.top-frame.thickness,inside,frame.top,.10,frame.color,'reja-baja-marco');
   for(const y of railLevels)strip(left,y-.028,right,y+.028,depth,color,'reja-baja-barras');
   // Sample the real cage below 5 cm resolution. Keep the centre finial taller.
   for(let i=0;i<=10;i++){
    const x=left+(right-left)*i/10;
    strip(x-.028,bottom,x+.028,top,depth,color,'reja-baja-barras');
    const rise=i===5?.195:.115;
    fan([at(x-.035,top,depth),at(x+.035,top,depth),at(x,top+rise,depth)],color,'reja-baja-corona');
   }
  }
  if(v.horizontalGrille){
   const {rows,color}=v.horizontalGrille,pitch=v.h/(rows+1);
   for(let i=1;i<=rows;i++){
    const y=v.b+i*pitch;
    strip(v.x-v.w/2,y-.024,v.x+v.w/2,y+.024,.12,color,'reja-alta-barras');
   }
   // On the 5 cm grid a thinner ring would collapse. Sample four open rings,
   // retaining the alternating horizontal rhythm and the central axis.
   for(let i=1;i<rows;i+=2){
    const y=v.b+(i+.5)*pitch;
    const ringPoint=(step,radius)=>at(v.x+radius*Math.cos(step*Math.PI/4),
      y+radius*Math.sin(step*Math.PI/4),.16);
    for(let step=0;step<8;step++)fan([
     ringPoint(step,.039),ringPoint(step,.093),ringPoint(step+1,.093),ringPoint(step+1,.039)
    ],color,'reja-alta-aros');
   }
  }
  if(v.grille){
   // Two of the original 23 cm-spaced bars and the middle crossbar. The 7 cm
   // face survives the 5 cm quantization. Its depth stays ahead of the panel.
   const left=v.x-v.w/2,bottom=v.b,top=v.b+v.h,iron='#131c22',half=.035;
   for(const offset of [.36,.82]){
    const x=left+offset,depth=Math.min(.15,grilleDepth);
    fan([at(x-half,bottom,depth),at(x+half,bottom,depth),at(x+half,top,depth),at(x-half,top,depth)],iron,'barrote');
   }
   const y=bottom+.85,depth=Math.min(.17,grilleDepth);
   fan([at(left,y-half,depth),at(left+v.w,y-half,depth),at(left+v.w,y+half,depth),at(left,y+half,depth)],iron,'barrote');
  }
 }
 return out;
}
