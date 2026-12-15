// Cada visor vive en su propia ventana. No se alteran los colisionadores
// del levantamiento ni los de la vista de revisión de un edificio.
import {SITIOS} from './urbano-sitios.js'

const dimensiones = {
  arbol:[.34,.34,2.35], jardinera:[1.30,.68,.72], farola:[.35,.35,5.5],
  poste:[.4,.4,8], banca:[1.50,.56,.88], bolardo:[.2,.2,.92]
}

export function obstaculosUrbanos(sitios=SITIOS) {
  const cajas=[]
  for(const [tipo,x,y,z,angulo] of sitios) {
    if(!dimensiones[tipo])continue
    const [ancho,fondo,alto]=dimensiones[tipo]
    const c=Math.abs(Math.cos(angulo)),s=Math.abs(Math.sin(angulo))
    const dx=(ancho*c+fondo*s)/2,dz=(ancho*s+fondo*c)/2
    cajas.push({min:{x:x-dx,y,z:z-dz},max:{x:x+dx,y:y+alto,z:z+dz}})
  }
  return cajas
}

export const entorno={visible:false}
export function escucharEntorno(query, preparar) {
  if(typeof window==='undefined'||query.get('character')!=='sonora')return false
  const pac=query.has('paisaje')
  const cambiar=!pac && preparar?.()
  entorno.visible=pac&&query.get('paisaje')==='1'
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==window.parent)return
    const msg=e.data
    if(pac){
      if(msg?.type==='amalaya:version'&&typeof msg.entorno==='boolean')entorno.visible=msg.entorno
    }else if(['amalaya:navigate','amalaya:version'].includes(msg?.type)&&['actual','amalaya'].includes(msg.version)){
      const visible=msg.version==='amalaya'
      if(visible===entorno.visible)return
      const cajas=cambiar?.(visible)
      entorno.obstaculos=cajas ? ()=>cajas : null
      entorno.visible=visible
    }
  },true) // Cambiar también el suelo antes de que navigate coloque al peatón.
  return true
}
