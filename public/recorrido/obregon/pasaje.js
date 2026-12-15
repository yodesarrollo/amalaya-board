// Todas las piezas de proyecto se expresan en el marco local de la calle.
// El modelo base y la fotografía son de solo lectura.
const T = globalThis.THREE
function mapa(lado, pintar) {
  const c = document.createElement('canvas')
  c.width = c.height = lado
  pintar(c.getContext('2d'), lado)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 2
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

function cantera() {
  let s = 72
  const azar = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296)
  const tex = mapa(1024, (ctx, n) => {
    ctx.fillStyle = '#8c7864'
    ctx.fillRect(0,0,n,n)
    for (let y=0;y<n;y+=64) for (let x=-128;x<n;x+=128) {
      const i = x + (y%128 ? 64 : 0)
      const r = 193+azar()*27|0
      ctx.fillStyle = 'rgb('+r+','+(r-18)+','+(r-41)+')'
      ctx.fillRect(i+1,y+1,126,62)
      ctx.fillStyle = '#fff6d7a6'
      ctx.fillRect(i+1,y+1,126,1)
    }
    const p=ctx.getImageData(0,0,n,n)
    for (let k=0;k<p.data.length;k+=4) {
      const d=17*(azar()-.5)+7*Math.sin(.023*(k/4%n)+.066*(k/(4*n))+azar()*8)
      for(let j=0;j<3;j++)p.data[k+j]+=d
    }
    ctx.putImageData(p,0,0)
  })
  tex.repeat.set(10,1.4)
  return new T.MeshStandardMaterial({map:tex,roughness:.93})
}

// Vidrio intercalado entre hileras de celdas, con la misma trama en la sombra.
function fotovoltaico() {
  return mapa(512, (c,n)=>{
    c.fillStyle='rgba(132,190,199,.20)'
    c.fillRect(0,0,n,n)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64+7,y=j*64+7
      c.fillStyle=['#354f61','#395769','#416175','#365065'][(i+3*j)%4]
      c.beginPath()
      c.moveTo(x+5,y);c.lineTo(x+45,y);c.lineTo(x+50,y+5);c.lineTo(x+50,y+45)
      c.lineTo(x+45,y+50);c.lineTo(x+5,y+50);c.lineTo(x,y+45);c.lineTo(x,y+5)
      c.closePath();c.fill()
      c.fillStyle='#b7d4e1ac'
      for(let a=0;a<3;a++)c.fillRect(x+9+a*16,y-7,1.4,64)
    }
  })
}
export function pasaje(capas) {
  const caja = new T.BoxGeometry()
  const lotes = new Map(), tmp = new T.Object3D()
  function pieza(capa,color,x,y,z,w,h,d,rx=0,rz=0) {
    if(!lotes.has(capa))lotes.set(capa,[])
    tmp.position.set(x,y,z)
    tmp.rotation.set(rx,0,rz)
    tmp.scale.set(w,h,d)
    tmp.updateMatrix()
    lotes.get(capa).push([tmp.matrix.clone(),new T.Color(color)])
  }
  const losa = new T.Mesh(new T.PlaneGeometry(76,10.6),cantera())
  losa.rotation.x=-Math.PI/2
  losa.position.set(11,.16,-1.42)
  losa.receiveShadow=true
  capas.piso.add(losa)
  pieza('piso',0xc9ad8b,11,.085,-1.42,76,.14,10.6)
  // Bandas longitudinales a hueso y coladeras ranuradas.
  for (const z of [-2.06,1.48]) {
    pieza('piso',0xb78760,11,.161,z+.12,76,.003,.11)
    pieza('piso',0x866754,11,.162,z+.21,76,.003,.016)
    pieza('drenaje',0x463f39,11,.105,z,76,.118,.12)
    for(let i=0;i<380;i++)pieza('drenaje',0xa79478,-26.89+.2*i,.165,z,.168,.004,.109)
  }
  const metal=0x3b4340, bronce=0xab7747, madera=0xb57847
  const trama=fotovoltaico()
  const vidrio=new T.MeshBasicMaterial({map:trama,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false})
  vidrio.forceSinglePass=true
  const sombra = new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:trama,alphaTest:.55,side:T.DoubleSide})
  // Módulos de 6.4 m de ancho sobre 10.6 m de piso. Los claros alternan de lado.
  const ang=.065, y=z=>4.76-(z+.5)*Math.tan(ang)
  const copasNorte=[-13,2,22,42], copasSur=[-23,-3,17,37]
  const tramos = [-26,-18,-8,-.5,8.15,19.95,29.4,39.8,48]
  const lamina=new T.PlaneGeometry(1,1)
  for (let i=0;i<tramos.length;i++){
    const p=tramos[i]
    for (const z of [-3.68,2.68]){
      const h=y(z)-.12
      pieza('solar',metal,p,(h+.13)/2,z,.115,h-.13,.115)
      pieza('solar',bronce,p,.33,z,.155,.36,.155)
      pieza('solar',bronce,p,h-.58,z,.15,.09,.15)
      for(const k of [-1,1]) {
        if((i===0&&k<0)||(i===tramos.length-1&&k>0))continue
        pieza('solar',metal,p+k*.48,h-.37,z,1.23,.066,.068,0,k*.61)
      }
    }
    pieza('solar',metal,p,y(-.5)-.14,-.5,.128,.185,6.56,ang)
    if(i===tramos.length-1)break
    const pasos=Math.ceil((tramos[i+1]-p)/1.68),ancho=(tramos[i+1]-p)/pasos
    for(let j=0;j<pasos;j++){
      const x=p+(j+.5)*ancho
      const norte=copasNorte.some(t=>Math.abs(t-x)<2.15) ? -.64 : -3.7
      const sur=copasSur.some(t=>Math.abs(t-x)<2.15) ? .03 : 2.7
      const largo=(sur-norte)/Math.cos(ang),medio=(sur+norte)/2
      for (let k=0;k<Math.ceil(largo/1.64);k++){
        const n=Math.ceil(largo/1.64),d=largo/n,z=norte+(k+.5)*(sur-norte)/n
        const panel = new T.Mesh(lamina,vidrio)
        panel.rotation.x=ang-Math.PI/2
        panel.scale.set(ancho-.045,d-.04,1)
        panel.position.set(x,y(z),z)
        panel.customDepthMaterial=sombra
        panel.castShadow=true
        capas.solar.add(panel)
        if(k)pieza('solar',metal,x,y(z-d*.5)-.026,z-d*.5,ancho,.063,.044,ang)
      }
      pieza('solar',metal,x-ancho/2,y(medio)-.045,medio,.06,.112,largo+.06,ang)
      for(const z of [norte,sur]) {
        pieza('solar',metal,x,y(z)-.045,z,ancho,.105,.091,ang)
        pieza('solar',madera,x,y(z)-.094,z,ancho,.034,.106,ang)
      }
    }
  }
  for(const [id,lote] of lotes) {
    const m=new T.InstancedMesh(caja,new T.MeshStandardMaterial({roughness:.77}),lote.length)
    lote.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
    m.castShadow=id==='solar'
    m.receiveShadow=true
    capas[id].add(m)
  }
}
