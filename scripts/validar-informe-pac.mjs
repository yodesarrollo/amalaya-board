// La validación del dictamen editorial es distinta de la prueba de navegador.
// Para cotejar el motor de producción: node scripts/validar-informe-pac.mjs dist
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
const fuente=resolve(process.argv[2]||'public','recorrido')
const bytes=n=>readFileSync(resolve(fuente,n))
const leer=n=>JSON.parse(bytes(n))
const {camaras,resumen,unidades}=leer('camaras-pac.json')
const aud=leer('auditoria-pac.json')
const idx=new Map(camaras.map(c=>[c.id,c]))
const archivos=new Set(camaras.map(c=>c.archivo).filter(Boolean))
assert.equal(idx.size,camaras.length)
assert.equal(new Set(unidades.map(x=>x.cuadra)).size,33)
assert.equal(new Set(unidades.map(x=>x.numero)).size,139)
const direcciones=new Set()
const estados={rojo:0,verde:0,amarillo:0,gris:0}
for(const t of aud.tomas){
  const c=idx.get(t.camara)
  assert(c?.modelo&&c?.archivo,t.camara)
  assert.equal(t.referencia,c.archivo)
  assert(t.aliases.every(a=>idx.get(a)?.archivo===c.archivo))
  const u=new URL(t.repetir,'https://example.invalid/recorrido/')
  assert.equal(u.origin,'https://example.invalid')
  assert.equal(u.pathname,'/recorrido/comparar.html')
  for(const [clave,valor] of Object.entries({id:c.id,h:t.heading,pitch:t.pitch,fov:t.fov,fuente:'archivo',vista:'doble',version:'calle'})){
    assert.equal(u.searchParams.get(clave),String(valor))
  }
  const id=c.archivo+'/'+t.heading
  assert(!direcciones.has(id));direcciones.add(id)
  assert(Object.hasOwn(estados,t.estado))
  estados[t.estado]++
  assert.match(t.responsable,/^A[1-6]$/)
  assert(t.evidencia.length>8&&t.tarea.length>8)
}
for(const id of archivos)for(const rumbo of [45,135,225,315])assert(direcciones.has(id+'/'+rumbo))
for(const [estado,n] of Object.entries(estados))assert.equal(aud.resumen[estado],n)
assert.equal(aud.resumen.tomas,direcciones.size)
assert.equal(aud.resumen.archivos,archivos.size)
assert.equal(aud.resumen.estaciones,resumen.rutas.encuadres)
assert.equal(aud.equipo.length,6)
assert.equal(aud.metricas.length,2)
for(const caso of ['piloto','ordinal','U64'])for(const version of ['previa','calle']){
  const foto=bytes(caso+'-'+version+'.webp')
  assert.equal(foto.subarray(8,12).toString(),'WEBP')
}
if(process.argv[2]){
  const sha=createHash('sha256').update(bytes('calle-ligera.js')).digest('hex')
  assert.equal(sha,aud.motorSHA256,'La revisión independiente corresponde a otro motor')
}
console.log('Dictamen íntegro',aud.revision,estados,'·',archivos.size,'referencias,',direcciones.size,'repeticiones.')
