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
const lote=aud.tomas.filter(t=>t.lote)
assert.equal(lote.length,50)
assert.deepEqual(lote,aud.tomas.slice(0,50))
assert.equal(aud.lote1.motor,aud.motorSHA256)
assert.match(aud.lote1.motorAnterior,/^770b398bb844[0-9a-f]{52}$/)
assert.deepEqual([aud.lote1.ancho,aud.lote1.alto],[960,540])
const bal={},semaforo={}
for(const [i,t] of lote.entries()){
  const x=t.lote
  assert.equal(x.n,i+1)
  for(const k of ['cambio','ancla','incertidumbre','tareaAntes','evidenciaAntes'])assert(x[k]?.length>8)
  for(const k of ['shaAntes','shaDespues'])assert.match(x[k],/^[a-f0-9]{64}$/)
  assert(['resuelta','parcial','sin cambio','regresión','sin evidencia'].includes(x.mejora))
  if(['resuelta','parcial'].includes(x.mejora))assert.notEqual(x.shaAntes,x.shaDespues)
  assert.equal(x.mejora==='resuelta',t.estado==='verde')
  bal[x.mejora]=(bal[x.mejora]||0)+1
  semaforo[t.estado]=(semaforo[t.estado]||0)+1
}
assert.deepEqual(aud.lote1.mejoras,bal)
assert.deepEqual(aud.lote1.estados,semaforo)
console.log('Primeras 50 tomas',bal,semaforo)
if(process.argv[2]){
  const sha=createHash('sha256').update(bytes('calle-ligera.js')).digest('hex')
  assert.equal(sha,aud.motorSHA256,'La revisión independiente corresponde a otro motor')
}
console.log('Dictamen íntegro',aud.revision,estados,'·',archivos.size,'referencias,',direcciones.size,'repeticiones.')
