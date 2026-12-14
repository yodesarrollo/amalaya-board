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
assert.match(aud.lote1.motor,/^41f6d5af354e[0-9a-f]{52}$/)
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
  const previo=t.revision100.estadoAntes
  assert.equal(x.mejora==='resuelta',previo==='verde')
  bal[x.mejora]=(bal[x.mejora]||0)+1
  semaforo[previo]=(semaforo[previo]||0)+1
}
assert.deepEqual(aud.lote1.mejoras,bal)
assert.deepEqual(aud.lote1.estados,semaforo)
console.log('Primeras 50 tomas',bal,semaforo)
// Las fotos de control de #188 no se vuelven a interpretar como dictámenes
// de la versión actual. En 1–50 hay dos revisiones enlazadas por su firma.
const info=aud.lote100,actual=aud.tomas.filter(t=>t.revision100)
assert.equal(info.motorAnterior,aud.lote1.motor)
assert.equal(info.motor,'1ec95c90af80a3ebbbb55884159435d966c9886109c9971e26d12ea541f1cb4b')
assert.deepEqual([info.ancho,info.alto],[960,540])
assert.equal(actual.length,100)
assert.deepEqual(actual,aud.tomas.slice(0,100))
assert.equal(new Set(actual.map(t=>t.camara)).size,26)
const conteo={},resultado={},origen={}
const sumar=(m,k)=>{m[k]=(m[k]||0)+1}
for(const [i,t] of actual.entries()){
 const x=t.revision100
 assert.equal(x.n,i+1)
 assert.equal(t.revision,info.motor.slice(0,12))
 assert.match(t.control253,/^[0-9a-f]{64}$/)
 assert(Object.hasOwn(estados,x.estadoAntes))
 for(const k of ['cambio','ancla','incertidumbre','tareaAntes','evidenciaAntes'])assert(x[k]?.length>8,k+' #'+x.n)
 for(const k of ['shaAntes','shaDespues'])assert.match(x[k],/^[a-f0-9]{64}$/)
 if(t.lote)assert.equal(t.lote.shaDespues,x.shaAntes)
 assert(['resuelta','conservada','parcial','sin cambio','regresión','sin evidencia'].includes(x.mejora))
 if(['resuelta','parcial'].includes(x.mejora))assert.notEqual(x.shaAntes,x.shaDespues)
 assert.equal(x.mejora==='resuelta',t.estado==='verde'&&x.estadoAntes!=='verde')
 assert.equal(x.mejora==='conservada',t.estado==='verde'&&x.estadoAntes==='verde')
 if(x.complemento){
  const {heading:h,pitch:p,fov:f,motivo}=x.complemento
  assert([h,p,f].every(Number.isFinite)&&h>=0&&h<360&&p>=-90&&p<=90&&f>=20&&f<=120)
  assert(motivo?.length>10&&(h!==t.heading||p!==t.pitch||f!==t.fov))
 }
 sumar(conteo,x.mejora)
 sumar(origen,x.estadoAntes)
 sumar(resultado,t.estado)
}
assert.deepEqual(conteo,info.mejoras)
assert.deepEqual(resultado,info.estados)
assert.deepEqual(origen,info.antes)
console.log('Primeras 100 tomas',conteo,resultado)
// La edición #189 es ahora una versión de archivo. No actualizar los
// dictámenes anteriores con el hash del motor que se esté publicando.
const tramo=aud.lote253
const serie=aud.tomas.filter(t=>t.revision253)
assert.equal(tramo.motorAnterior,info.motor)
assert.equal(tramo.motor,aud.motorSHA256)
assert.match(tramo.motor,/^[0-9a-f]{64}$/)
assert.equal(tramo.motor.slice(0,12),aud.revision)
assert.deepEqual([tramo.ancho,tramo.alto],[960,540])
assert.equal(serie.length,153)
assert.deepEqual(serie,aud.tomas.slice(100))
const cambios={},antes={},revisado={}
for(const [i,t] of serie.entries()){
 const x=t.revision253
 assert.equal(x.n,101+i)
 assert.equal(t.revision,aud.revision)
 assert(Object.hasOwn(estados,x.estadoAntes))
 for(const k of ['cambio','ancla','incertidumbre','evidenciaAntes','tareaAntes'])assert(x[k]?.length>8,k+' #'+x.n)
 for(const k of ['shaAntes','shaDespues'])assert.match(x[k],/^[0-9a-f]{64}$/)
 assert(['resuelta','conservada','parcial','sin cambio','sin evidencia'].includes(x.mejora))
 if(x.mejora==='conservada')assert.equal(x.shaAntes,x.shaDespues)
 if(['resuelta','parcial'].includes(x.mejora))assert.notEqual(x.shaAntes,x.shaDespues)
 if([224,227,231].includes(x.n)){
  assert.equal(x.historicas.length,2)
  for(const h of x.historicas){
   assert.match(h.pano,/^[A-Za-z0-9_-]{22}$/)
   assert(h.fecha.length&&Math.abs(h.lat-29.077)<.001&&Math.abs(h.lng+110.954)<.001)
  }
 }
 assert.equal(['resuelta','conservada'].includes(x.mejora),t.estado==='verde')
 if(x.estadoAntes==='gris'&&t.estado==='verde')assert(x.complemento,'Vistas inicialmente obstruidas requieren respaldo')
 if(x.complemento){
  const {camara,heading:h,pitch:p,fov:f,motivo}=x.complemento
  const apoyo=idx.get(camara)
  assert(apoyo?.modelo&&apoyo.archivo,'No se puede proyectar el apoyo de '+x.n)
  assert([h,p,f].every(Number.isFinite)&&h>=0&&h<360&&p>=-70&&p<=70&&f>=30&&f<=100,'Encuadre '+x.n)
  assert(motivo?.length>10&&(camara!==t.camara||h!==t.heading||p!==t.pitch||f!==t.fov),'Vista complementaria '+x.n)
 }
 sumar(cambios,x.mejora)
 sumar(antes,x.estadoAntes)
 sumar(revisado,t.estado)
}
assert.deepEqual(cambios,tramo.mejoras)
assert.deepEqual(revisado,tramo.estados)
assert.deepEqual(antes,tramo.antes)
assert.deepEqual(antes,{rojo:74,amarillo:73,gris:6})
console.log('Tomas 101–253', revisado,cambios)
if(process.argv[2]){
  const sha=createHash('sha256').update(bytes('calle-ligera.js')).digest('hex')
  assert.equal(sha,aud.motorSHA256,'La revisión independiente corresponde a otro motor')
}
console.log('Dictamen íntegro',aud.revision,estados,'·',archivos.size,'referencias,',direcciones.size,'repeticiones.')
