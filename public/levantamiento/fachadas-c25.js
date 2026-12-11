// M8-38 R2. Exterior cotejado por fotografías; dimensiones visuales estimadas.
import { ROTULOS_C25 } from './rotulos-c25.js?v=9cb7309aefa6';

const WALL = '#eeece5';
const STONE = '#c8ba9f';
const BASE = '#a6a399';
const GLASS = '#4c6260';
const FRAME = '#a5a398';
const METAL = '#8e928a';
const AWNING = '#a35040';

const signs = {
  woolworth: ROTULOS_C25.woolworth,
  fantasias: ROTULOS_C25.fantasias,
  miguel: ROTULOS_C25.miguel,
};

const units = [
  {id:'A3-01', n:'57', owner:'Planta física · A3-01', height:8.2,
   street:3, reverse:true, color:WALL, buildStreet:build57},
  {id:'SER-HSBC', n:'58', owner:'Huella OSM 499759728 · altura provisional, sin fachada restituida',
   height:8, street:2, reverse:true, color:'#e8e3d8', buildStreet:build58,
   sides:{3:build58Return,4:build58West}},
];

const boxFaces = [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
const groundY = .05;

function panel(b, name, color, l, r, y0, y1, d0, d1, fall=0) {
  const v = [[l,y0,d0],[r,y0,d0],[r,y1,d0],[l,y1,d0],
             [l,y0-fall,d1],[r,y0-fall,d1],[r,y1-fall,d1],[l,y1-fall,d1]];
  for (const [a,c,d,e] of boxFaces) {
    b.triangle(name,color,v[a],v[c],v[d]);
    b.triangle(name,color,v[a],v[d],v[e]);
  }
}

function wall(b, h, openings, color) {
  const x = [...new Set([0,b.length,...openings.flatMap(o=>[o.l,o.r])])].sort((a,c)=>a-c);
  const y = [...new Set([0,h,...openings.flatMap(o=>[o.bottom,o.top])])].sort((a,c)=>a-c);
  for (const o of openings) {
    if (!(0<o.l && o.l<o.r && o.r<b.length && 0<=o.bottom && o.bottom<o.top && o.top<h))
      throw Error('C25: vano fuera del borde');
  }
  for (let i=0;i<x.length-1;i++) {
    for (let j=0;j<y.length-1;j++) {
      const u=(x[i]+x[i+1])/2,v=(y[j]+y[j+1])/2;
      if (!openings.some(o=>u>o.l&&u<o.r&&v>o.bottom&&v<o.top)) {
        b.triangle('muro',color,[x[i],y[j],0],[x[i+1],y[j],0],[x[i+1],y[j+1],0]);
        b.triangle('muro',color,[x[i],y[j],0],[x[i+1],y[j+1],0],[x[i],y[j+1],0]);
      }
    }
  }
}

function glass(b,o,feature,depth,divisions,door=false,color=GLASS) {
  const {l,r,bottom,top}=o;
  reveal(b,o,feature,depth,BASE);
  panel(b,feature,color,l,r,bottom,top,-depth-.04,-depth);
  const width=r-l;
  for (let i=0;i<=divisions;i++) {
    const x=l+width*i/divisions;
    panel(b,feature,FRAME,x-.037,x+.037,bottom,top,-depth,-depth+.073);
  }
  for (const y of [bottom+.055,top-.055,door?top-.53:bottom+(top-bottom)*.72]) {
    panel(b,feature,FRAME,l,r,y-.038,y+.038,-depth,-depth+.077);
  }
  if (door) {
    for (const x of [l+width*.47,l+width*.53]) {
      panel(b,feature,'#b2a38a',x-.035,x+.035,1.05,1.49,-depth+.07,-depth+.15);
    }
  }
}

function reveal(b,o,feature,depth,color) {
  const {l,r,bottom,top}=o,trim=.11;
  panel(b,feature,color,l-trim,l+trim,bottom,top,-depth,.07);
  panel(b,feature,color,r-trim,r+trim,bottom,top,-depth,.07);
  panel(b,feature,color,l,r,top-trim,top+trim,-depth,.11);
  if (bottom>.14) panel(b,feature,color,l,r,bottom-trim,bottom+trim,-depth,.10);
}

function shutter(b,o,feature) {
  const {l,r,bottom,top}=o;
  reveal(b,o,feature,.43,STONE);
  panel(b,feature,METAL,l,r,bottom,top,-.49,-.43);
  // The corrugation is represented as repeated relief, without a claimed slat count.
  for (let y=bottom+.15;y<top-.10;y+=.22)
    panel(b,feature,'#a7a8a0',l+.12,r-.12,y,y+.061,-.43,-.365);
}

function lettering(b,feature,key,color,l,r,y0,y1,d) {
  const edges=new Map();
  const local=([x,y],z)=>[l+x*(r-l),y0+y*(y1-y0),z];
  for(const [a,c,e] of signs[key]) {
    b.triangle(feature,color,local(a,d),local(c,d),local(e,d));
    for(const [p,q] of [[a,c],[c,e],[e,a]]) {
      const edge=[p.join(','),q.join(',')].sort().join(':');
      if(edges.has(edge)) edges.delete(edge);
      else edges.set(edge,[p,q]);
    }
  }
  for(const [p,q] of edges.values()) {
    b.triangle(feature,color,local(p,d),local(p,d-.075),local(q,d-.075));
    b.triangle(feature,color,local(p,d),local(q,d-.075),local(q,d));
  }
}

function build57(b) {
  const h=8.2,x=f=>b.length*f;
  // From west to east. The easternmost visible neighboring shop has no assigned claim.
  const bays=[[.085,.285,.52,3.34],[.300,.536,.48,3.36],
    [.553,.639,.05,3.49],[.656,.739,.48,3.36],[.756,.910,.48,3.32]]
    .map(([l,r,bottom,top])=>({l:x(l),r:x(r),bottom,top}));
  wall(b,h,bays,WALL);
  for (const [i,o] of bays.entries()) {
    glass(b,o,i===2?'acceso-remetido':'escaparates-montantes',i===2?1.05:.35,i===2?2:4,i===2);
  }
  for (const [l,r] of [[.03,.553],[.639,.971]]) panel(b,'zocalo',BASE,x(l),x(r),.06,.50,0,.12);
  for (const [l,r] of [[.061,.270],[.283,.489],[.502,.625],[.640,.775],[.789,.921]]) {
    panel(b,'marquesinas-inclinadas',AWNING,x(l),x(r),3.81,4.03,0,1.39,.52);
    panel(b,'marquesinas-inclinadas','#833b34',x(l),x(r),3.28,3.50,1.30,1.41);
  }
  panel(b,'franja-y-pretil',WALL,x(.043),x(.938),5.01,6.96,-.02,.16);
  for (const [l,r,step] of [[.035,.211,.10],[.211,.405,.30],[.405,.674,.50],[.674,.94,.29]]) {
    panel(b,'franja-y-pretil','#d1c5ad',x(l),x(r),7.96,h+step,-.36,.065);
  }
  lettering(b,'rotulo-en-relieve','woolworth','#ab3d32',x(.133),x(.661),5.12,6.84,.235);
}

function build58(b) {
  const h=8,x=f=>b.length*f;
  const bays=[[.065,.288,.53,3.28],[.313,.426,.48,3.27],
    [.446,.641,.06,3.53],[.678,.869,.49,3.30]]
    .map(([l,r,bottom,top])=>({l:x(l),r:x(r),bottom,top}));
  wall(b,h,bays,'#e8e3d8');
  shutter(b,bays[0],'cortinas-frontales');
  shutter(b,bays[1],'cortinas-frontales');
  glass(b,bays[2],'vano-bajo-rotulo-estimado',.92,2,true,'#424b47');
  glass(b,bays[3],'vano-oriente-estimado',.54,2,false,'#555b55');
  for (const [l,r] of [[.035,.446],[.641,.983]]) panel(b,'zocalo-petreo',STONE,x(l),x(r),0,.50,0,.14);
  for (const [l,r] of [[.029,.072],[.292,.313],[.427,.448],[.641,.672],[.875,.929]]) {
    panel(b,'jambas-y-pilastras',STONE,x(l),x(r),.45,5.88,0,.31);
  }
  panel(b,'dinteles',STONE,x(.054),x(.883),3.50,3.80,0,.36);
  panel(b,'cornisa-con-sofito','#e0d6bf',x(.022),x(.894),6.76,7.52,0,1.07);
  panel(b,'cornisa-con-sofito','#f0e9dc',x(.891),x(.989),6.82,7.26,0,.73);
  panel(b,'cornisa-con-sofito','#c6bca7',x(.026),x(.889),6.70,6.79,.23,.99);
  for (const fraction of [.13,.24,.37,.52,.64,.75,.83]) {
    panel(b,'luminarias-sofito','#fcf0c9',x(fraction)-.10,x(fraction)+.10,6.60,6.713,.81,.96);
  }
  panel(b,'caja-de-rotulo',STONE,x(.435),x(.770),3.95,6.33,0,.75);
  panel(b,'caja-de-rotulo','#f7f2e9',x(.448),x(.758),4.11,6.19,.75,.83);
  lettering(b,'rotulo-en-relieve','fantasias','#283d54',x(.488),x(.718),5.46,5.97,.88);
  lettering(b,'rotulo-en-relieve','miguel','#9d332c',x(.475),x(.731),4.55,5.40,.89);
}

function build58Return(b) {
  const o={l:b.length*.15,r:b.length*.75,bottom:.48,top:3.25};
  wall(b,8,[o],'#e9e4da');
  shutter(b,o,'cortina-en-retorno');
  panel(b,'zocalo-petreo',STONE,.05,b.length-.05,.05,.46,0,.12);
  panel(b,'cornisa-con-sofito','#e0d6bf',.04,b.length-.04,6.75,7.49,0,.72);
}

function build58West(b) {
  wall(b,8,[],'#e9e4da');
  panel(b,'zocalo-petreo',STONE,.05,b.length-.05,.05,.47,0,.12);
  for (const f of [.16,.37,.59,.82])
    panel(b,'modulacion-lateral', '#dad4c8',b.length*f-.065,b.length*f+.065,.46,7.27,0,.09);
}

function edgeBuilder(entry, points, i, batches) {
  const start=points[i],end=points[(i+1)%points.length];
  const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz);
  const area=points.reduce((a,p,k)=>a+p[0]*points[(k+1)%points.length][1]-p[1]*points[(k+1)%points.length][0],0);
  const sign=area>0?1:-1;
  const out=[sign*dz/length,-sign*dx/length];
  const reversed=i===entry.street&&entry.reverse, dir=reversed?-1:1;
  const u=[dir*dx/length,dir*dz/length],origin=reversed?end:start;
  const orientation=u[0]*out[1]-u[1]*out[0];
  const position=([x,y,d])=>[origin[0]+u[0]*x+out[0]*d,groundY+y,origin[1]+u[1]*x+out[1]*d];
  return {
    length,
    triangle(feature,color,a,b,c) {
      const id=entry.n+'-'+feature,key=id+'|'+color;
      if(!batches.has(key)) batches.set(key,{id,color,vertices:[]});
      const points=[a,b,c].map(position);
      if(orientation<0) [points[1],points[2]]=[points[2],points[1]];
      batches.get(key).vertices.push(...points.flat());
    },
  };
}

export function applyC25Facades(world) {
  for (const entry of units) {
    const owner=world.getObjectByName(entry.owner);
    if (owner?.userData.c25Revision==='R2') continue;
    const plan=owner?.userData.fittedPlan;
    const roof=owner?.children.filter(m=>m.isMesh&&m.userData.lite==='top');
    if (!plan?.points || owner.userData.buildingId!==entry.id ||
        owner.userData.heightMeters!==entry.height || roof?.length!==1) {
      throw Error('C25: propietario, huella o cubierta distintos para '+entry.id);
    }
    // Keep the exact roof cap and any holes. Replace only the owned façade meshes.
    const source=roof[0], Buffer=source.geometry.constructor;
    const Attribute=source.geometry.attributes.position.constructor;
    const batches=new Map();
    for(let i=0;i<plan.points.length;i++) {
      const b=edgeBuilder(entry,plan.points,i,batches);
      if(i===entry.street) entry.buildStreet(b);
      else if(entry.sides?.[i]) entry.sides[i](b);
      else wall(b,entry.height,[],entry.color);
    }
    // Retain real hole edges if the accepted footprint ever has holes.
    for(const hole of plan.holes||[])for(let i=0;i<hole.length;i++) {
      const b=edgeBuilder({...entry,street:-1},hole,i,batches);
      const reverse={length:b.length,triangle:(feature,color,a,d,c)=>b.triangle(feature,color,a,c,d)};
      wall(reverse,entry.height,[],entry.color);
    }
    for(const m of [...owner.children])if(!roof.includes(m))owner.remove(m);
    delete owner.userData.liteLod;
    for(const {id,color,vertices} of batches.values()) {
      const g=new Buffer();
      g.setAttribute('position',new Attribute(vertices,3));g.computeVertexNormals();
      const mat=source.material.clone();
      mat.map=null;mat.color.set(color);mat.roughness=.86;mat.metalness=0;
      const m=new source.constructor(g,mat);
      m.name='C25 · '+id;
      m.castShadow=m.receiveShadow=true;
      const isOpening = id.includes('escaparate') || id.includes('acceso') || id.includes('vano-') || id.includes('cortina');
      const skipLite = id.endsWith('-rotulo-en-relieve') || id === '58-luminarias-sofito' ||
        color === '#a7a8a0' || color === FRAME || color === '#b2a38a' ||
        (isOpening && (color === BASE || color === STONE));
      const carasLite = !skipLite && !id.endsWith('-muro') && !id.includes('marquesina') && !isOpening;
      m.userData={
        c25FeatureId:id,buildingId:entry.id,liteStructural:true,
        ...(skipLite?{lite:'skip'}:carasLite?{lite:'caras'}:{}),
      };
      owner.add(m);
    }
    owner.userData.c25Revision='R2';
    owner.userData.c25HeightStatus='estimado visual; no medido';
  }
  world.updateMatrixWorld(true);
}
