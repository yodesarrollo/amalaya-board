// ============================================================
// datos.jsx — el estado global del board (DatosProvider).
//
// Qué garantiza:
// - Sesión fail-closed: al arrancar se revalida el código contra
//   el servidor ANTES de pintar números; si el código fue dado de
//   baja, se borra sesión Y caché y se vuelve a la pantalla de
//   acceso. La caché solo se muestra marcada como "copia local".
// - Escritura optimista con parches: lo que mueves se ve al
//   instante, se agrupa por fila (debounce) y se manda al servidor
//   como PARCHE {tab, key, patch}; el auto-refresh no pisa lo que
//   acabas de tocar (ventana de protección).
// - localStorage siempre entre try/catch (Safari en privado truena)
//   y jamás se guardan imágenes en la caché, solo datos.
// ============================================================

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import { apiCall, cargarDemo } from './api.js'
import { REFRESH_MS, SESION_DIAS, LLAVE_SESION, LLAVE_DATOS } from './config.js'

const Ctx = createContext(null)
export const usarDatos = () => useContext(Ctx)

// Presentar dentro de una sesión reutiliza la vista pública. Ninguna fila,
// método de edición o credencial de la sesión entra en ese subárbol.
const publico = Object.freeze({ sesion: null, datos: null, modo: 'vivo' })
export function DatosPublicos({ children }) {
  return <Ctx.Provider value={publico}>{children}</Ctx.Provider>
}

// --- almacenamiento con guardas -----------------------------
function leerLocal(llave) {
  try {
    const v = localStorage.getItem(llave)
    return v ? JSON.parse(v) : null
  } catch {
    return null
  }
}
function guardarLocal(llave, valor) {
  try {
    localStorage.setItem(llave, JSON.stringify(valor))
  } catch {
    /* cuota llena o modo privado: seguimos solo en memoria */
  }
}
function borrarLocal(llave) {
  try {
    localStorage.removeItem(llave)
  } catch { /* nada */ }
}

const DEBOUNCE_MS = 900        // agrupar movimientos de un mismo control
const PROTECCION_MS = 15000    // el refresh no pisa lo tocado hace <15 s

export function DatosProvider({ children }) {
  // sesion: { codigo, rol, nombre, ts } | null
  const [sesion, setSesion] = useState(null)
  const [arrancando, setArrancando] = useState(true)
  const [datos, setDatos] = useState(null)          // { Config: [...], Espacios: [...], ... }
  const [version, setVersion] = useState(null)       // contador de versión del servidor
  const [modo, setModo] = useState('vivo')           // 'vivo' | 'copia' | 'demo'
  const [sincronizando, setSincronizando] = useState(false)
  const [errorSync, setErrorSync] = useState(null)
  const [ultimaSync, setUltimaSync] = useState(null)
  const [copiaTs, setCopiaTs] = useState(null)       // cuándo se guardó la copia que se está viendo
  const [guardados, setGuardados] = useState({})     // { [tab:key]: 'guardando'|'ok'|'error' }
  const [ultimoPropio, setUltimoPropio] = useState(null) // UX-03: {tab, key, antes, despues}
  const [congelada, setCongelada] = useState(null)   // {id, fecha, nombre} si el servidor entregó una versión congelada

  const parchesPendientes = useRef({})   // { 'tab|key': {campo: valor} }
  const temporizadores = useRef({})
  const tocadoReciente = useRef({})      // { 'tab|key': timestamp }
  const valoresPrevios = useRef({})      // { 'tab|key': {campo: valor antes del primer cambio} }
  const datosRef = useRef(null)
  useEffect(() => { datosRef.current = datos }, [datos])
  const sesionRef = useRef(null)
  const ultimaSesionRenderRef = useRef(sesion)
  // Sincrónico cuando cambia el estado confirmado sin pisar asignaciones imperativas del mismo tick.
  if (sesion !== ultimaSesionRenderRef.current) {
    ultimaSesionRenderRef.current = sesion
    sesionRef.current = sesion
  }
  const sesionEpocaRef = useRef(0)
  const versionRef = useRef(null)
  useEffect(() => { versionRef.current = version }, [version])

  // --- cargar del servidor ----------------------------------
  const cargar = useCallback(async (codigo, { silencioso = false } = {}) => {
    const epoca = sesionEpocaRef.current
    if (!codigo || !sesionRef.current || sesionRef.current.codigo !== codigo) return false
    if (!silencioso) setSincronizando(true)
    setErrorSync(null)
    const hidratarIdSesion = (idServidor) => {
      if (!idServidor || epoca !== sesionEpocaRef.current) return
      const actual = sesionRef.current
      if (!actual || actual.codigo !== codigo || actual.id === idServidor) return
      const next = { ...actual, id: idServidor }
      sesionRef.current = next
      guardarLocal(LLAVE_SESION, next)
      setSesion((prev) => (prev && prev.codigo === codigo && prev.id !== idServidor ? { ...prev, id: idServidor } : prev))
    }
    try {
      const r = await apiCall('getAll', { codigo, v: versionRef.current })
      if (epoca !== sesionEpocaRef.current || !sesionRef.current || sesionRef.current.codigo !== codigo) return false
      if (r.sinCambios) {
        // Chinche #19: el servidor contestó "sin cambios" → lo que se ve YA es lo del servidor.
        hidratarIdSesion(r.id)
        setModo((m) => (m === 'copia' ? 'vivo' : m))
        setUltimaSync(new Date())
        return true
      }
      const ahora = Date.now()
      setDatos((previos) => {
        const entrantes = r.datos || {}
        if (!previos) return entrantes
        // Ventana de protección: si una fila se tocó hace poco,
        // conservamos la versión local para no pisar el dedo del usuario.
        const fusion = {}
        for (const tab of Object.keys(entrantes)) {
          fusion[tab] = (entrantes[tab] || []).map((fila) => {
            const llave = `${tab}|${fila.id ?? fila.clave}`
            const t = tocadoReciente.current[llave]
            if (t && ahora - t < PROTECCION_MS) {
              const local = (previos[tab] || []).find(
                (x) => (x.id ?? x.clave) === (fila.id ?? fila.clave)
              )
              return local || fila
            }
            return fila
          })
        }
        return fusion
      })
      setVersion(r.v ?? null)
      setCongelada(r.congelada || null)
      setModo('vivo')
      setUltimaSync(new Date())
      guardarLocal(LLAVE_DATOS, { datos: r.datos, v: r.v ?? null, congelada: r.congelada || null, ts: Date.now() })
      hidratarIdSesion(r.id)
      return true
    } catch (e) {
      if (epoca !== sesionEpocaRef.current) return false
      setErrorSync(e.message)
      return false
    } finally {
      if (!silencioso && epoca === sesionEpocaRef.current) setSincronizando(false)
    }
  }, [])

  // --- arranque: liga en la URL o sesión guardada -----------
  useEffect(() => {
    let cancelado = false
    async function arrancar() {
      // Liga de acceso estilo YOD OS: PORTAL?t=TOKEN. Se canjea, se limpia
      // la URL (que el token no viva en la barra ni en el historial), y la
      // sesión queda igual que si hubieras tecleado tu código.
      const params = new URLSearchParams(window.location.search)
      const token = (params.get('t') || '').trim()
      const epocaInicialUrl = sesionEpocaRef.current
      if (token) {
        window.history.replaceState({}, '', window.location.pathname)
        try {
          const r = await apiCall('login', { codigo: token })
          if (cancelado || epocaInicialUrl !== sesionEpocaRef.current) return
          const s = { id: r.id ?? null, codigo: token, rol: r.rol, nombre: r.nombre, ts: Date.now() }
          sesionEpocaRef.current += 1
          sesionRef.current = s
          setSesion(s)
          guardarLocal(LLAVE_SESION, s)
          await cargar(token, { silencioso: true })
          setArrancando(false)
          return
        } catch (e) {
          if (!cancelado && sesionEpocaRef.current === epocaInicialUrl) setErrorSync('La liga no es válida o ya fue revocada. Pide una nueva.')
          // sigue el arranque normal (sesión guardada o pantalla de acceso)
        }
      }

      const s = leerLocal(LLAVE_SESION)
      const vencida = s && Date.now() - (s.ts || 0) > SESION_DIAS * 24 * 3600 * 1000
      if (!s || !s.codigo || vencida) {
        borrarLocal(LLAVE_SESION)
        if (!cancelado) setArrancando(false)
        return
      }
      // Mostrar la copia local mientras el servidor confirma.
      const cache = leerLocal(LLAVE_DATOS)
      const cacheTieneMetaCongelada = cache && Object.prototype.hasOwnProperty.call(cache, 'congelada')
      const cacheUsable = cache && cache.datos && (s?.rol !== 'inversionista' || cacheTieneMetaCongelada)
      if (!cacheUsable && cache && s?.rol === 'inversionista' && !cacheTieneMetaCongelada) {
        borrarLocal(LLAVE_DATOS)
      }
      if (cacheUsable && !cancelado) {
        sesionRef.current = s
        setDatos(cache.datos)
        setVersion(cache.v ?? null)
        setCongelada(cache.congelada ?? null)
        setModo('copia')
        setCopiaTs(cache.ts || null)
        setSesion(s)
      } else if (!cancelado) {
        sesionRef.current = s
      }
      const epocaArranque = sesionEpocaRef.current
      try {
        const r = await apiCall('login', { codigo: s.codigo })
        if (cancelado || epocaArranque !== sesionEpocaRef.current) return
        const nueva = { id: r.id ?? s.id ?? null, codigo: s.codigo, rol: r.rol, nombre: r.nombre, ts: s.ts }
        sesionRef.current = nueva
        setSesion(nueva)
        guardarLocal(LLAVE_SESION, nueva)
        await cargar(s.codigo, { silencioso: true })
      } catch (e) {
        if (cancelado || epocaArranque !== sesionEpocaRef.current) return
        if (/código|codigo|autoriza|válido|valido/i.test(e.message)) {
          // El servidor rechazó el código: fail-closed también aquí.
          sesionEpocaRef.current += 1
          sesionRef.current = null
          borrarLocal(LLAVE_SESION)
          borrarLocal(LLAVE_DATOS)
          setSesion(null)
          setDatos(null)
          setVersion(null)
          setCongelada(null)
          setSincronizando(false)
        } else {
          // Sin red: la copia local queda marcada como tal.
          setErrorSync(e.message)
        }
      } finally {
        if (!cancelado) setArrancando(false)
      }
    }
    arrancar()
    return () => { cancelado = true }
  }, [cargar])

  // --- auto-refresh cada 10 minutos -------------------------
  useEffect(() => {
    if (!sesion || modo === 'demo') return
    const epocaEfecto = sesionEpocaRef.current
    const codigoEfecto = sesion.codigo
    const id = setInterval(() => {
      if (epocaEfecto !== sesionEpocaRef.current || sesionRef.current?.codigo !== codigoEfecto) return
      const hayPendientes = Object.values(parchesPendientes.current).some(
        (p) => Object.keys(p).length > 0
      )
      if (!hayPendientes) cargar(codigoEfecto, { silencioso: true })
    }, REFRESH_MS)
    return () => clearInterval(id)
  }, [sesion, modo, cargar])

  // --- acciones ---------------------------------------------
  const entrar = useCallback(async (codigo) => {
    const epocaPropia = ++sesionEpocaRef.current
    const r = await apiCall('login', { codigo })
    if (epocaPropia !== sesionEpocaRef.current) return null
    const s = { id: r.id ?? null, codigo, rol: r.rol, nombre: r.nombre, ts: Date.now() }
    sesionRef.current = s
    setSesion(s)
    guardarLocal(LLAVE_SESION, s)
    setModo('vivo')
    await cargar(codigo)
    return s
  }, [cargar])

  // Entrar con Google: el servidor valida el id_token y entrega una sesión
  // con la MISMA forma que la liga (su token hace de código).
  const entrarConGoogle = useCallback(async (idToken) => {
    const epocaPropia = ++sesionEpocaRef.current
    const r = await apiCall('google', { id_token: idToken })
    if (epocaPropia !== sesionEpocaRef.current) return null
    const s = { id: r.id ?? null, codigo: r.codigo, rol: r.rol, nombre: r.nombre, ts: Date.now() }
    sesionRef.current = s
    setSesion(s)
    guardarLocal(LLAVE_SESION, s)
    setModo('vivo')
    await cargar(r.codigo)
    return s
  }, [cargar])

  const salir = useCallback(() => {
    sesionEpocaRef.current += 1
    sesionRef.current = null
    borrarLocal(LLAVE_SESION)
    borrarLocal(LLAVE_DATOS)
    setSesion(null)
    setDatos(null)
    setVersion(null)
    setCongelada(null)
    setModo('vivo')
    setSincronizando(false)
    parchesPendientes.current = {}
    tocadoReciente.current = {}
  }, [])

  const actualizar = useCallback(() => {
    if (sesionRef.current && modo !== 'demo') return cargar(sesionRef.current.codigo)
    return Promise.resolve(false)
  }, [cargar, modo])

  const verDemo = useCallback(async () => {
    const epoca = ++sesionEpocaRef.current
    setSincronizando(false)
    const j = await cargarDemo()
    if (epoca !== sesionEpocaRef.current) return
    const demoSes = { codigo: null, rol: 'demo', nombre: 'Demostración', ts: Date.now() }
    sesionRef.current = demoSes
    setDatos(j.datos)
    setSesion(demoSes)
    setModo('demo')
    setSincronizando(false)
  }, [])

  // --- escritura optimista por parche -----------------------
  // editarFila('Espacios', 'E-001', { pos_x: 41 }) actualiza la
  // pantalla al instante y agrupa el envío al servidor.
  const editarFila = useCallback((tab, key, parche) => {
    if (modo === 'demo') return // en demostración no se escribe nada
    const llave = `${tab}|${key}`
    tocadoReciente.current[llave] = Date.now()
    // Lo que había antes (para el renglón del historial que se ve al instante).
    const actual = (datosRef.current?.[tab] || []).find((f) => (f.id ?? f.clave) === key) || {}
    const previos = valoresPrevios.current[llave] || {}
    for (const campo of Object.keys(parche)) if (!(campo in previos)) previos[campo] = actual[campo]
    valoresPrevios.current[llave] = previos

    setDatos((previos) => {
      if (!previos || !previos[tab]) return previos
      return {
        ...previos,
        [tab]: previos[tab].map((f) =>
          (f.id ?? f.clave) === key ? { ...f, ...parche } : f
        ),
      }
    })

    parchesPendientes.current[llave] = { ...(parchesPendientes.current[llave] || {}), ...parche }
    // UX-01: desde que se teclea hasta el {ok:true} el cambio cuenta como pendiente.
    setGuardados((g) => ({ ...g, [llave]: 'pendiente' }))
    if (temporizadores.current[llave]) clearTimeout(temporizadores.current[llave])
    temporizadores.current[llave] = setTimeout(() => enviarParche(tab, key), DEBOUNCE_MS)
  }, [modo]) // eslint-disable-line react-hooks/exhaustive-deps

  const enviarParche = useCallback(async (tab, key) => {
    const llave = `${tab}|${key}`
    const parche = parchesPendientes.current[llave]
    if (!parche || Object.keys(parche).length === 0) return
    parchesPendientes.current[llave] = {}
    // El estado "guardando" se sostiene hasta el {ok:true} real del
    // servidor: la paloma nunca aparece antes de que sea verdad.
    setGuardados((g) => ({ ...g, [llave]: 'guardando' }))
    try {
      const r = await apiCall('guardar', {
        codigo: sesionRef.current?.codigo,
        tab,
        key,
        patch: parche,
      })
      setVersion(r.v ?? null)
      // El servidor ya anotó el cambio en Historial; aquí se refleja al
      // instante (el próximo getAll trae el renglón oficial).
      const antes = valoresPrevios.current[llave] || {}
      delete valoresPrevios.current[llave]
      const fecha = new Date().toISOString()
      const nuevos = Object.keys(parche)
        .filter((c) => String(antes[c] ?? '') !== String(parche[c] ?? ''))
        .map((c) => ({ fecha, usuario: sesionRef.current?.nombre || '', tab, llave: key, campo: c, antes: String(antes[c] ?? ''), despues: String(parche[c] ?? '') }))
      if (nuevos.length) {
        setDatos((d) => (d && Array.isArray(d.Historial) ? { ...d, Historial: [...d.Historial, ...nuevos] } : d))
      }
      if (nuevos.length) {
        setUltimoPropio({
          tab, key,
          antes: Object.fromEntries(nuevos.map((n) => [n.campo, n.antes])),
          despues: Object.fromEntries(nuevos.map((n) => [n.campo, n.despues])),
        })
      }
      setGuardados((g) => ({ ...g, [llave]: 'ok' }))
      setTimeout(() => setGuardados((g) => {
        const { [llave]: _, ...resto } = g
        return resto
      }), 2500)
    } catch (e) {
      // Regresa el parche para poder reintentar a mano.
      parchesPendientes.current[llave] = { ...parche, ...(parchesPendientes.current[llave] || {}) }
      setGuardados((g) => ({ ...g, [llave]: 'error' }))
      setErrorSync(e.message)
    }
  }, [])

  const reintentarGuardado = useCallback((tab, key) => enviarParche(tab, key), [enviarParche])

  // UX-03: deshacer el último cambio propio SIN pisar uno ajeno. Primero se
  // lee lo que hay hoy en el servidor; si ya no es lo que tú dejaste, no se toca.
  // El servidor nuevo vuelve a comprobarlo bajo candado («esperado»).
  const deshacer = useCallback(async () => {
    const u = ultimoPropio
    if (!u) return { ok: false, error: 'No hay nada tuyo que deshacer.' }
    try {
      const r = await apiCall('getAll', { codigo: sesionRef.current?.codigo })
      const fila = (r.datos?.[u.tab] || []).find((f) => String(f.id ?? f.clave) === String(u.key))
      const ajenos = Object.keys(u.despues).filter((c) => String(fila?.[c] ?? '') !== String(u.despues[c]))
      if (!fila || ajenos.length) {
        setUltimoPropio(null)
        // Muestra lo que dejó la otra persona (no tu valor viejo).
        if (fila) setDatos((d) => (d && d[u.tab] ? { ...d, [u.tab]: d[u.tab].map((f) => (String(f.id ?? f.clave) === String(u.key) ? { ...f, ...fila } : f)) } : d))
        return { ok: false, conflicto: true, error: `Alguien más cambió ${ajenos.join(', ') || 'la fila'} después de ti (hoy: ${ajenos.map((c) => fila?.[c] ?? '—').join(', ')}). No se deshizo para no pisar su cambio.` }
      }
      const g = await apiCall('guardar', { codigo: sesionRef.current?.codigo, tab: u.tab, key: u.key, patch: u.antes, esperado: u.despues })
      setVersion(g.v ?? null)
      setDatos((d) => (d && d[u.tab] ? { ...d, [u.tab]: d[u.tab].map((f) => (String(f.id ?? f.clave) === String(u.key) ? { ...f, ...u.antes } : f)) } : d))
      setUltimoPropio(null)
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e.message }
    }
  }, [ultimoPropio])

  // UX-01: reintentar de un golpe todo lo que quedó sin guardar.
  const reintentarTodo = useCallback(() => {
    for (const llave of Object.keys(parchesPendientes.current)) {
      if (!Object.keys(parchesPendientes.current[llave] || {}).length) continue
      const i = llave.indexOf('|'); enviarParche(llave.slice(0, i), llave.slice(i + 1))
    }
  }, [enviarParche])

  // UX-01: no dejar cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    const hay = Object.values(guardados).some((e) => e !== 'ok')
    if (!hay) return
    const avisar = (ev) => { ev.preventDefault(); ev.returnValue = '' }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [guardados])

  // Crear una fila nueva: acción directa, sin reintento automático
  // (crear no es idempotente). Devuelve la fila con su id del servidor.
  const crearFila = useCallback(async (tab, fila) => {
    if (modo === 'demo') throw new Error('En la demostración no se puede crear nada.')
    const r = await apiCall('crear', { codigo: sesionRef.current?.codigo, tab, fila })
    setVersion(r.v ?? null)
    setDatos((previos) => {
      if (!previos) return previos
      return { ...previos, [tab]: [...(previos[tab] || []), r.fila] }
    })
    return r.fila
  }, [modo])

  const borrarFila = useCallback(async (tab, key) => {
    if (modo === 'demo') throw new Error('En la demostración no se puede borrar nada.')
    const r = await apiCall('borrar', { codigo: sesionRef.current?.codigo, tab, key })
    setVersion(r.v ?? null)
    setDatos((previos) => {
      if (!previos || !previos[tab]) return previos
      return { ...previos, [tab]: previos[tab].filter((f) => (f.id ?? f.clave) !== key) }
    })
    return true
  }, [modo])

  // Subir un archivo a la carpeta de Drive del espacio (vía Apps Script).
  // privado=false → foto con enlace (el board la pinta en <img>).
  // privado=true  → documento SIN compartir; solo se entrega por verArchivo.
  // tipo='render360' → el render «después» de un punto del recorrido (espacioId = id del punto).
  const subirArchivo = useCallback(async (espacioId, file, privado, tipo) => {
    if (modo === 'demo') throw new Error('En la demostración no se pueden subir archivos.')
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('El archivo pesa más de 10 MB. Usa una versión más ligera.')
    }
    const base64 = await new Promise((resolver, rechazar) => {
      const lector = new FileReader()
      lector.onload = () => resolver(String(lector.result).split(',')[1] || '')
      lector.onerror = () => rechazar(new Error('No se pudo leer el archivo.'))
      lector.readAsDataURL(file)
    })
    const r = await apiCall('subirArchivo', {
      codigo: sesionRef.current?.codigo,
      espacio_id: espacioId,
      nombre: file.name,
      mime: file.type || 'application/octet-stream',
      base64,
      privado,
      ...(tipo ? { tipo } : {}),
    })
    setVersion(r.v ?? null)
    setDatos((previos) => {
      if (!previos) return previos
      return { ...previos, Archivos: [...(previos.Archivos || []), r.fila] }
    })
    return r.fila
  }, [modo])

  // Pedir un documento privado al servidor (validado por rol) como base64.
  const verArchivo = useCallback(async (fileId) => {
    return apiCall('verArchivo', { codigo: sesionRef.current?.codigo, file_id: fileId })
  }, [])

  // Acción directa con la credencial de la sesión (nuevoCodigo, respaldoAhora…).
  // Sin reintento automático: son acciones que crean cosas.
  const apiAccion = useCallback(async (action, payload = {}) => {
    const r = await apiCall(action, { codigo: sesionRef.current?.codigo, ...payload })
    if (r.v !== undefined) setVersion(r.v)
    return r
  }, [])

  const valor = {
    sesion, arrancando, datos, modo, congelada,
    sincronizando, errorSync, ultimaSync, copiaTs, guardados, reintentarTodo, ultimoPropio, deshacer,
    entrar, entrarConGoogle, salir, actualizar, verDemo,
    editarFila, crearFila, borrarFila, reintentarGuardado,
    subirArchivo, verArchivo, apiAccion,
  }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}
