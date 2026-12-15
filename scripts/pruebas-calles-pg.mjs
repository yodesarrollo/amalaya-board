// Contrato del recorrido de la Zona Núcleo. No requiere navegador ni conexiones.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {calles,marco,vincular} from '../public/recorrido/obregon/tramos.js'
import {LAYERS,THEMES,encode,decode} from '../public/capas/model.js'

const leer=archivo=>readFileSync(new URL('../public/recorrido/'+archivo,import.meta.url))
const catalogo=new Map(JSON.parse(leer('camaras-pac.json')).camaras.map(c=>[c.id,c]))
const tramos=calles.flatMap(v=>v.tramos)
assert.deepEqual(calles.map(v=>v.id).sort(),['abasolo','alvarez','chihuahua','garmendia','mina','obregon','salido','serdan','sufragio','yanez'])
assert.equal(tramos.length,17)
const capas=LAYERS.map(c=>c.id)
assert.equal(new Set(capas).size,17)
assert.deepEqual(decode(encode({layers:capas,theme:'todo',mode:'tema',background:'croquis'})).layers,capas)
assert.ok(LAYERS.every(c=>THEMES.some(t=>t.id===c.theme)))
const piloto=calles.find(v=>v.id==='obregon').tramos.find(t=>t.id==='frente')
assert.equal(piloto.ids[piloto.inicial],'R-001/P10')

const vistos=new Set(),panos=new Set(),fotos=new Set()
for(const via of calles){
  assert.ok(via.nombre && via.tramos.length)
  assert.equal(new Set(via.tramos.map(t=>t.id)).size,via.tramos.length,via.id)
  for(const t of via.tramos){
    const clave=via.id+'/'+t.id
    assert.ok(t.nombre && t.ids.length>1 && t.ids[t.inicial],clave)
    assert.ok([...t.centro,t.largo,t.ancho,t.giro,t.rumbo].every(Number.isFinite),clave)
    assert.ok(t.largo>t.ancho && t.ancho>0,clave)
    const cos=Math.cos(t.giro),sin=Math.sin(t.giro)
    assert.ok(Math.cos(t.rumbo*Math.PI/180+t.giro-Math.PI/2)>.99999,clave+' · rumbo')
    let anterior=-Infinity
    for(const id of t.ids){
      const c=catalogo.get(id),etiqueta=clave+' · '+id
      assert.ok(c?.modelo && c.pano && c.cobertura==='ambas',etiqueta)
      assert.ok(!vistos.has(id) && !panos.has(c.pano),etiqueta+' · duplicado')
      vistos.add(id)
      panos.add(c.pano)
      const [x,z]=marco(c),p=vincular(t,c)
      assert.ok([c.lat,c.lng,x,z,p.ajuste,...p.xyz].every(Number.isFinite),etiqueta)
      assert.equal(p.xyz[1],c.altura,etiqueta)
      assert.deepEqual([p.lat,p.lng,p.pano],[c.lat,c.lng,c.pano],etiqueta)
      const u=(x-t.centro[0])*cos-(z-t.centro[1])*sin+t.largo*27/76
      const v=(x-t.centro[0])*sin+(z-t.centro[1])*cos
      // En las esquinas la cámara puede quedar hasta 5 m antes o después del paño.
      assert.ok(u>anterior && u>=-5 && u<=t.largo+5,etiqueta+' · secuencia longitudinal')
      anterior=u
      assert.ok(Math.abs(v)<t.ancho/2,etiqueta+' · fuera de la sección')
      const ajuste=c.archivo?0:v
      assert.ok(Math.abs(p.ajuste-ajuste)<1e-6 && Math.hypot(p.xyz[0]-x+ajuste*sin,p.xyz[2]-z+ajuste*cos)<1e-6,etiqueta+' · centrado')
      if(c.archivo){
        assert.equal(c.archivo,c.pano,etiqueta)
        assert.match(c.archivo,/^[A-Za-z0-9_-]+$/)
        const jpg=leer(c.archivo+'.jpg')
        assert.ok(jpg.readUInt16BE(0)===0xffd8 && jpg.readUInt16BE(jpg.length-2)===0xffd9,etiqueta+' · JPEG incompleto')
        fotos.add(c.archivo)
      }
    }
  }
}
assert.equal(vistos.size,109)
assert.equal(fotos.size,46)
console.log('Zona Núcleo · 10 vías, 17 tramos, 109 estaciones únicas, 46 panoramas locales, 63 referencias de Maps y 17 capas.')
