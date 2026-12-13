// ============================================================
// Mini MOAC de Amalaya — reglas puras (sin React), con pruebas en
// scripts/pruebas-moac.mjs. Mismo modelo que el MOAC de Operación
// semanal, más simple: metas → objetivos → acciones (las Tareas).
// Regla D.2 del MOAC: toda acción cierra un objetivo.
// ============================================================

const DIA = 24 * 3600 * 1000

const hecho = (t) => ['si', 'sí', 'true', '1'].includes(String(t?.hecho ?? '').trim().toLowerCase())

// Semáforo de una acción: 'hecho' | 'rojo' (vencida) | 'ambar' (vence en
// 7 días o menos) | 'verde' | 'sin-fecha'.
export function semaforo(tarea, hoy = new Date()) {
  if (hecho(tarea)) return 'hecho'
  const f = String(tarea?.fecha || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return 'sin-fecha'
  const limite = new Date(f + 'T23:59:59')
  const dias = (limite - hoy) / DIA
  if (dias < 0) return 'rojo'
  if (dias <= 7) return 'ambar'
  return 'verde'
}

export function accionesSinObjetivo(tareas = [], objetivos = []) {
  const ids = new Set(objetivos.map((o) => String(o.id)))
  return tareas.filter((t) => !ids.has(String(t.objetivo_id || '')))
}

// Cada elemento deseado de cada parada es una petición. Si trae id
// propio se conserva estable aunque cambie el orden; si no, usa el índice.
export function peticionesDe(paradas = [], rutas = [], leerElementos) {
  return paradas.flatMap((p) => {
    const ruta = rutas.find((r) => String(r.id) === String(p.ruta_id))
    return leerElementos(p).map((el, i) => ({
      id: el.id ? `${p.id}#${el.id}` : `${p.id}#${i}`,
      texto: el.texto,
      estado: ['pendiente', 'gestionado', 'logrado'].includes(el.estado) ? el.estado : 'pendiente',
      parada: p,
      ruta,
    }))
  })
}

// Avance de un objetivo: acciones hechas / acciones.
export function avanceObjetivo(objetivo, tareas = []) {
  const suyas = tareas.filter((t) => String(t.objetivo_id) === String(objetivo.id))
  return { total: suyas.length, hechas: suyas.filter(hecho).length }
}

function normTexto(v) {
  return String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function filtrarTareasMoac(tareas = [], filtros = {}, hoy = new Date()) {
  const lista = Array.isArray(tareas) ? tareas : []
  const {
    espacioId = '',
    espacio = '',
    responsable = '',
    semaforo: semFiltro = 'todos',
    soloPendientes = false,
    soloMias = false,
    usuario = '',
  } = filtros || {}

  const esp = String(espacioId || espacio || '').trim()
  const resp = String(responsable || '').trim()
  const usrNorm = normTexto(usuario)
  const fechaHoy = hoy instanceof Date ? hoy : new Date(hoy || Date.now())

  return lista.filter((t) => {
    if (!t || typeof t !== 'object') return false
    if (esp && String(t.espacio_id || '') !== esp) return false
    if (soloPendientes && hecho(t)) return false
    if (soloMias) {
      if (!usrNorm || normTexto(t.responsable) !== usrNorm) return false
    }
    if (resp === '__sin') {
      if (String(t.responsable || '').trim() !== '') return false
    } else if (resp && normTexto(t.responsable) !== normTexto(resp)) {
      return false
    }
    if (semFiltro && semFiltro !== 'todos') {
      if (semFiltro === 'pendientes') {
        if (hecho(t)) return false
      } else if (semaforo(t, fechaHoy) !== semFiltro) {
        return false
      }
    }
    return true
  })
}

export function contarAlertasMoac(tareas = [], objetivos = [], hoyOUsuario = new Date(), usuarioOpt = '') {
  const lista = Array.isArray(tareas) ? tareas : []
  const objs = Array.isArray(objetivos) ? objetivos : []

  let fechaHoy = new Date()
  let usuario = String(usuarioOpt || '')
  if (hoyOUsuario instanceof Date || typeof hoyOUsuario === 'string' || typeof hoyOUsuario === 'number') {
    fechaHoy = hoyOUsuario instanceof Date ? hoyOUsuario : new Date(hoyOUsuario)
  } else if (hoyOUsuario && typeof hoyOUsuario === 'object') {
    fechaHoy = hoyOUsuario.hoy instanceof Date ? hoyOUsuario.hoy : new Date(hoyOUsuario.hoy || Date.now())
    usuario = String(hoyOUsuario.usuario ?? hoyOUsuario.nombre ?? usuarioOpt ?? '')
  }

  const usrNorm = normTexto(usuario)
  let vencidas = 0
  let sinResponsable = 0
  let mias = 0

  for (const t of lista) {
    if (!t || typeof t !== 'object') continue
    if (semaforo(t, fechaHoy) === 'rojo') vencidas++
    if (String(t.responsable || '').trim() === '') sinResponsable++
    if (usrNorm && !hecho(t) && normTexto(t.responsable) === usrNorm) mias++
  }

  const sinObjetivo = accionesSinObjetivo(lista, objs).length
  return { vencidas, sinResponsable, sinObjetivo, mias }
}
