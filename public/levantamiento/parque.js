// Parque Leona Vicario. S0048 y S0050, 2026. Flecha, modulación
// y apoyos del lado opuesto estimados. Se conserva libre el centro.
export function parque({id,pts,base,alto,tono},emitir){
 if(id!=='AER-C44-M01')return false
 const [so,se,ne,no]=pts
 const p=(u,v,y)=>{
  const c=i=>(so[i]*(1-u)+se[i]*u)*(1-v)+(no[i]*(1-u)+ne[i]*u)*v
  return [c(0),y,c(1)]
 }
 const q=(a,b,c,d,k)=>{emitir(a,b,c,k);emitir(a,c,d,k)}
 const metal=0xf0eee7,n=24,h=alto-base
 const y=v=>alto-h*.59*(1-2*v)**2
 const esp=Math.min(.076,.13*h)
 for(let i=0;i<n;i++){
  const a=i/n,b=(i+1)/n
  const t=(u,v,d=0)=>p(u,v,y(v)-d)
  q(t(0,a),t(1,a),t(1,b),t(0,b),tono)
  q(t(0,a,esp),t(0,b,esp),t(1,b,esp),t(1,a,esp),i%2?0x4d5559:0x474f53)
  for(const u of [0,1]){
   q(t(u,a),t(u,b),t(u,b,esp),t(u,a,esp),metal)
   // Cordón y diagonales de la cercha en el mismo plano de los apoyos.
   const r=(v,z)=>p(u?.976:.024,v,z)
   const e=Math.min(.085,h*.13),l=base+e
   q(r(a,base),r(b,base),r(b,l),r(a,l),metal)
   const A=i%2?y(a)-esp:l+e,B=i%2?l+e:y(b)-esp
   q(r(a,A-e),r(a,A),r(b,B),r(b,B-e),metal)
  }
 }
 for(const v of [0,1]){
  const r=(u,z)=>p(u,v,z)
  q(r(0,y(v)),r(1,y(v)),r(1,y(v)-esp),r(0,y(v)-esp),metal)
 }
 for(const u of [.024,.976])for(const v of [.024,.5,.976]){
  const a=[p(u-.004,v-.003,0),p(u+.004,v-.003,0),p(u+.004,v+.003,0),p(u-.004,v+.003,0)]
  const b=a.map(([x,,z])=>[x,base,z])
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   q(a[i],a[j],b[j],b[i],i%2?0xbec4c1:metal)
  }
 }
 return true
}
