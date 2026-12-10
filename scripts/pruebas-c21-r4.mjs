// M8-31 / C21 R4: four P04 oculi must be real apertures in the phone binary.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const root='public/levantamiento/';
const bytes=await readFile(root+'modelo-ligero.bin');
const meta=JSON.parse(await readFile(root+'modelo-ligero.json'));
const triangles=[];
for(let i=0;i<bytes.length;i+=20)triangles.push(Array.from({length:3},(_,j)=>[
 bytes.readInt16LE(i+j*6)*meta.scale,
 bytes.readInt16LE(i+j*6+2)*meta.scale,
 bytes.readInt16LE(i+j*6+4)*meta.scale,
]));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/Math.hypot(...a));
function firstHit(origin,direction){
 let best=Infinity;
 for(const [v0,v1,v2] of triangles){
  const e1=sub(v1,v0),e2=sub(v2,v0),p=cross(direction,e2),det=dot(e1,p);
  if(Math.abs(det)<1e-9)continue;
  const s=sub(origin,v0),u=dot(s,p)/det;if(u<0||u>1)continue;
  const q=cross(s,e1),v=dot(direction,q)/det;if(v<0||u+v>1)continue;
  const t=dot(e2,q)/det;if(t>.001&&t<best)best=t;
 }
 return best;
}

const edgeA=[110.23,-40.011],edgeB=[112.17,-24.123];
const dx=edgeB[0]-edgeA[0],dz=edgeB[1]-edgeA[1],length=Math.hypot(dx,dz);
const along=[dx/length,0,dz/length],outside=[-dz/length,0,dx/length],inward=mul(outside,-1);
const eyes=[.569,1.443,2.503,3.595].map(x=>({x,r:.25,center:[edgeA[0]+along[0]*x,4.49,edgeA[1]+along[2]*x]}));

// Orthogonal rays cross each aperture; neighbouring rays still hit its white rim.
for(const [i,eye] of eyes.entries()){
 const origin=add(eye.center,mul(outside,.7));
 const aperture=firstHit(origin,inward);
 const rimCenter=add(eye.center,mul(along,eye.r+.12));
 const rim=firstHit(add(rimCenter,mul(outside,.7)),inward);
 assert(aperture>1.0,`Oculus ${i+1}/4 is occluded at its centre (${aperture})`);
 assert(rim>.55&&rim<.85,`Oculus ${i+1}/4 has no surrounding rim (${rim})`);
}

// Reproduce the R-002/P04 camera on the real 440 x 956 phone viewport.
const W=440,H=956,lat=29.0765137,lon=-110.9535049,heading=236,pitch=4,fov=80,eyeHeight=2.5;
const camera=[(lon+110.9547151)*97200,eyeHeight,(29.076115-lat)*110950];
const h=heading*Math.PI/180,p=pitch*Math.PI/180;
const forward=[Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)];
const right=[Math.cos(h),0,Math.sin(h)],up=cross(right,forward),f=W/(2*Math.tan(fov*Math.PI/360));
const report=[];
for(const [i,eye] of eyes.entries()){
 const rel=sub(eye.center,camera),depth=dot(rel,forward);
 const sx=W/2+f*dot(rel,right)/depth,sy=H/2-f*dot(rel,up)/depth;
 const radiusPx=f*eye.r/depth;
 assert(radiusPx>3,`Oculus ${i+1}/4 is sub-pixel on phone viewport`);
 const px=Math.round(sx),py=Math.round(sy);
 const ray=norm(add(forward,add(mul(right,(px+.5-W/2)/f),mul(up,(H/2-(py+.5))/f))));
 const planeDistance=dot(sub(eye.center,camera),outside)/dot(ray,outside);
 const hit=firstHit(camera,ray);
 assert(hit>planeDistance+.25,`Oculus ${i+1}/4 has no independent open centre pixel`);
 report.push({oculus:i+1,screen:[+sx.toFixed(2),+sy.toFixed(2)],radiusPx:+radiusPx.toFixed(2),firstHitM:Number.isFinite(hit)?+hit.toFixed(3):'air',facadePlaneM:+planeDistance.toFixed(3)});
}
for(let i=1;i<report.length;i++)assert(Math.hypot(report[i].screen[0]-report[i-1].screen[0],report[i].screen[1]-report[i-1].screen[1])>10,'Oculi have distinct phone pixels');
console.log(JSON.stringify({pass:true,viewport:[W,H],binary:{triangles:meta.triangles,bytes:bytes.length,version:meta.version},oculi:report},null,2));
