#!/usr/bin/env node
// Pruebas del piloto de seguimiento M9-07 (E-001 ↔ C10) y matriz multi-rol M9-08
// (PESTANAS_POR_ROL, ESCRITURA_POR_ROL y espejo Portal_Revisiones) sobre el simulador.
// Cero red, cero Google Sheets productivos y cero secretos reales.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { servidor, resetSimulador } from '../herramientas/simulador/boards/amalaya/board.mjs'
import { resolverVinculo3DEspacio } from '../src/ficha-cuadra.js'

const cuadras = JSON.parse(readFileSync(new URL('../public/levantamiento/cuadras.json', import.meta.url), 'utf8'))
const asignaciones = JSON.parse(readFileSync(new URL('../public/levantamiento/cuadras/asignaciones.json', import.meta.url), 'utf8'))
const esquemaPortal = JSON.parse(readFileSync(new URL('../docs/ESQUEMA-PORTAL-CONTENIDO-V1.json', import.meta.url), 'utf8'))

const TABS_INVERSIONISTA = ['Config', 'Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas']
const TABS_OPERATIVAS = ['Espacios', 'Factores', 'Finanzas_Lineas', 'Escenarios', 'Rutas', 'Paradas', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos']
const PESTANAS_ESPERADAS = {
  admin: ['Config', 'Usuarios', ...TABS_OPERATIVAS, 'Historial', 'Versiones'],
  master: ['Config', ...TABS_OPERATIVAS, 'Historial', 'Versiones'],
  editor: ['Config', ...TABS_OPERATIVAS, 'Historial'],
  visor: ['Config', ...TABS_OPERATIVAS, 'Historial'],
  inversionista: [...TABS_INVERSIONISTA],
}

const CODIGOS = {
  admin: 'SIMULADOR',
  master: 'MASTER1',
  editor: 'EDITOR1',
  visor: 'VISOR1',
  inversionista: 'INVERSOR1',
}

let aserciones = 0
const eq = (actual, esperado, msg) => {
  aserciones++
  assert.equal(actual, esperado, msg)
}
const deq = (actual, esperado, msg) => {
  aserciones++
  assert.deepEqual(actual, esperado, msg)
}
const ok = (cond, msg) => {
  aserciones++
  assert.ok(cond, msg)
}

const casos = []
const test = (nombre, fn) => casos.push({ nombre, fn })

// ---------------------------------------------------------------------------
// M9-07 · Flujo completo de seguimiento de pendientes ligado a E-001 ↔ C10
// ---------------------------------------------------------------------------
test('M9-07 · Flujo completo: E-001 → vínculo C10 → crear tarea → Historial → guardar hecho=si → chinche', () => {
  resetSimulador()

  // 1. EDITOR1 obtiene E-001 (Foro Amalaya) y verifica su vínculo canónico C10
  const allInicio = servidor('getAll', { codigo: CODIGOS.editor })
  eq(allInicio.ok, true, 'EDITOR1 debe leer getAll')
  eq(allInicio.rol, 'editor', 'rol devuelto debe ser editor')

  const e001 = allInicio.datos.Espacios.find((e) => e.id === 'E-001')
  ok(e001, 'Debe existir E-001 en Espacios del simulador')
  eq(e001.nombre, 'Foro Amalaya', 'E-001 debe ser Foro Amalaya')
  eq(e001.cuadra_id, 'C10', 'E-001 debe declarar cuadra_id C10')

  const vinculo = resolverVinculo3DEspacio(e001, { cuadras, asignaciones })
  deq(vinculo, {
    cuadraId: 'C10',
    edificioId: null,
    modo: 'cuadra',
    urlModelo: '/amalaya-board/modelo-completo.html?cuadra=C10',
    urlIdentificar: '/amalaya-board/modelo-completo.html?cuadra=C10&identificar=1',
    urlCaminar: '/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1',
  }, 'E-001 debe resolver al visor 3D canónico de C10')

  const bloqueC10 = cuadras.blocks.find((b) => b.id === 'C10')
  ok(bloqueC10 && bloqueC10.buildingIds.includes('D1-08'), 'C10 debe existir en cuadras.json con edificios asignados')

  // 2. EDITOR1 crea tarea piloto en Tareas ligada a E-001 y C10
  const creada = servidor('crear', {
    codigo: CODIGOS.editor,
    tab: 'Tareas',
    fila: {
      espacio_id: 'E-001',
      cuadra_id: 'C10',
      texto: 'Piloto C10: validar alturas y frentes de cuadra C10 en sitio',
      responsable: 'Luis Puebla',
      fecha: '2026-12-12',
      hecho: 'no',
    },
  })
  eq(creada.ok, true, 'EDITOR1 debe poder crear tarea piloto')
  ok(/^T-\d{3}$/.test(creada.fila.id), 'ID autogenerado de tarea debe ser T-XXX')
  eq(creada.fila.espacio_id, 'E-001', 'La tarea creada conserva espacio_id E-001')
  eq(creada.fila.cuadra_id, 'C10', 'La tarea creada conserva cuadra_id C10')
  eq(creada.fila.hecho, 'no', 'La tarea inicia pendiente (hecho=no)')

  // 3. Verificar que Historial registró la creación
  const trasCrear = servidor('getAll', { codigo: CODIGOS.editor })
  eq(trasCrear.ok, true)
  const tareaEnLista = trasCrear.datos.Tareas.find((t) => t.id === creada.fila.id)
  ok(tareaEnLista && tareaEnLista.cuadra_id === 'C10', 'getAll debe devolver la tarea con cuadra_id C10')

  const histCreacion = trasCrear.datos.Historial.find(
    (h) => h.tab === 'Tareas' && h.llave === creada.fila.id && h.campo === '(fila nueva)'
  )
  ok(histCreacion, 'Historial debe registrar la creación de la tarea')
  eq(histCreacion.usuario, 'Luis Puebla', 'Historial registra el autor de la creación')
  ok(histCreacion.despues.includes('"espacio_id":"E-001"') && histCreacion.despues.includes('"cuadra_id":"C10"'), 'Historial conserva vínculo E-001 y C10')

  // 4. EDITOR1 actualiza hecho='si' vía guardar y verifica protección de conflicto
  const guardada = servidor('guardar', {
    codigo: CODIGOS.editor,
    tab: 'Tareas',
    key: creada.fila.id,
    patch: { hecho: 'si' },
  })
  eq(guardada.ok, true, 'EDITOR1 debe poder cerrar la tarea con hecho=si')

  const conflicto = servidor('guardar', {
    codigo: CODIGOS.editor,
    tab: 'Tareas',
    key: creada.fila.id,
    patch: { hecho: 'no' },
    esperado: { hecho: 'no' },
  })
  eq(conflicto.ok, false, 'guardar con esperado obsoleto debe rechazar por conflicto')
  eq(conflicto.conflicto, true, 'Debe marcar conflicto=true')

  const trasGuardar = servidor('getAll', { codigo: CODIGOS.editor })
  const tareaActualizada = trasGuardar.datos.Tareas.find((t) => t.id === creada.fila.id)
  eq(tareaActualizada.hecho, 'si', 'getAll debe reflejar hecho=si')
  eq(tareaActualizada.cuadra_id, 'C10', 'cuadra_id C10 permanece intacto tras guardar')

  const histHecho = trasGuardar.datos.Historial.find(
    (h) => h.tab === 'Tareas' && h.llave === creada.fila.id && h.campo === 'hecho'
  )
  ok(histHecho, 'Historial debe registrar el cambio de campo hecho')
  eq(histHecho.antes, 'no', 'Historial antes=no')
  eq(histHecho.despues, 'si', 'Historial despues=si')

  // 5. EDITOR1 clava una chinche de prueba vía chinche (idempotente y no expuesta en getAll)
  const ch1 = servidor('chinche', {
    codigo: CODIGOS.editor,
    chinche: {
      id: 'CHN-PILOTO-M9-07',
      pantalla: 'seguimiento-3d',
      vista: 'cuadra-C10',
      texto: 'Piloto M9-07: verificar colindancia sur de C10 / E-001',
    },
  })
  eq(ch1.ok, true, 'EDITOR1 debe poder clavar chinche')
  eq(ch1.id, 'CHN-PILOTO-M9-07')

  const chDup = servidor('chinche', {
    codigo: CODIGOS.editor,
    chinche: { id: 'CHN-PILOTO-M9-07', texto: 'Duplicado' },
  })
  eq(chDup.ok, true)
  eq(chDup.repetida, true, 'Reenvío del mismo ID de chinche es idempotente')

  const trasChinche = servidor('getAll', { codigo: CODIGOS.editor })
  eq('Chinches' in trasChinche.datos, false, 'getAll nunca expone Chinches')
})

// ---------------------------------------------------------------------------
// M9-08 · Matriz multi-rol: fail-closed y PESTANAS_POR_ROL
// ---------------------------------------------------------------------------
test('M9-08 · Fail-closed ante credenciales inválidas y separación exacta de PESTANAS_POR_ROL en 5 roles', () => {
  resetSimulador()

  // Acciones públicas sin código no filtran datos privados
  const ping = servidor('ping')
  eq(ping.ok, true)
  eq('datos' in ping, false)
  const pet = servidor('peticiones')
  eq(pet.ok, true)
  ok(Array.isArray(pet.rutas) && Array.isArray(pet.paradas))
  eq('Espacios' in pet, false)
  eq('Usuarios' in pet, false)

  // Credenciales vacías, inválidas o llaves de prototipo rechazadas fail-closed
  const accionesProtegidas = [
    ['login', {}],
    ['getAll', {}],
    ['guardar', { tab: 'Espacios', key: 'E-001', patch: { m2: '9999' } }],
    ['crear', { tab: 'Tareas', fila: { espacio_id: 'E-001', texto: 'Intruso' } }],
    ['borrar', { tab: 'Tareas', key: 'T-001' }],
    ['congelarReporte', { cifras: {} }],
    ['verVersion', { id: 'V-001' }],
    ['chinche', { chinche: { id: 'CHN-BAD', texto: 'Intruso' } }],
    ['nuevoCodigo', { usuario_id: 'U-002' }],
    ['generarLiga', { usuario_id: 'U-002' }],
    ['revocarLiga', { usuario_id: 'U-002' }],
    ['respaldoAhora', {}],
    ['instalarRespaldo', {}],
    ['portalListarRevisiones', {}],
    ['portalGuardarBorrador', { contenido: esquemaPortal.valoresPorDefecto }],
    ['portalEnviarRevision', { id: 'PR-001', contenido_sha256: 'abc' }],
    ['portalAprobar', { id: 'PR-001', contenido_sha256: 'abc' }],
    ['portalRechazar', { id: 'PR-001', motivo_revision: 'Motivo de prueba' }],
    ['portalPublicar', { id: 'PR-001', contenido_sha256: 'abc' }],
    ['portalRestaurar', { id: 'PR-001' }],
  ]

  for (const invalido of [undefined, '', '   ', 'INVALIDO', '__proto__', 'constructor', 'toString']) {
    for (const [accion, payload] of accionesProtegidas) {
      const r = servidor(accion, { ...payload, codigo: invalido })
      eq(r.ok, false, `${accion} debe rechazar código "${String(invalido)}"`)
      eq('datos' in r, false, `${accion} rechazado no filtra datos`)
      eq('codigo' in r, false, `${accion} rechazado no filtra codigo`)
      eq('liga' in r, false, `${accion} rechazado no filtra liga`)
    }
  }

  // Verificar los 5 roles en login y getAll
  for (const [rol, codigo] of Object.entries(CODIGOS)) {
    const lg = servidor('login', { codigo })
    eq(lg.ok, true, `login debe aceptar ${rol}`)
    eq(lg.rol, rol, `login devuelve rol ${rol}`)
    ok(Boolean(lg.id), `${rol} debe incluir id de usuario`)

    const all = servidor('getAll', { codigo })
    eq(all.ok, true, `getAll debe aceptar ${rol}`)
    eq(all.rol, rol, `getAll devuelve rol ${rol}`)
    deq(Object.keys(all.datos).sort(), [...PESTANAS_ESPERADAS[rol]].sort(), `Pestañas exactas de PESTANAS_POR_ROL para ${rol}`)

    eq('Portal_Revisiones' in all.datos, false, `${rol} nunca recibe Portal_Revisiones en getAll`)
    eq('Chinches' in all.datos, false, `${rol} nunca recibe Chinches en getAll`)

    if (rol !== 'admin') {
      eq('Usuarios' in all.datos, false, `${rol} nunca recibe Usuarios`)
    }
    if (rol === 'editor' || rol === 'visor') {
      eq('Versiones' in all.datos, false, `${rol} nunca recibe Versiones`)
    }
    if (rol === 'inversionista') {
      for (const prohibida of ['Usuarios', 'Versiones', 'Tareas', 'Metas', 'Objetivos', 'Conocimientos', 'Archivos', 'Historial']) {
        eq(prohibida in all.datos, false, `inversionista nunca recibe ${prohibida}`)
      }
    }
  }

  // Verificar Usuarios en admin (incluye U-005 visor y sin secretos planos)
  const adminAll = servidor('getAll', { codigo: CODIGOS.admin })
  const u5 = adminAll.datos.Usuarios.find((u) => u.id === 'U-005')
  ok(u5 && u5.rol === 'visor' && u5.codigo_enmascarado === '••••SIM5', 'Usuarios debe incluir U-005 visor enmascarado')
  const u1 = adminAll.datos.Usuarios.find((u) => u.id === 'U-001')
  eq(u1.maestra, 'si')
  eq(u1.yo, 'si')
  for (const u of adminAll.datos.Usuarios) {
    eq('codigo_acceso' in u, false, 'Nunca exponer codigo_acceso')
    eq('liga_token' in u, false, 'Nunca exponer liga_token')
  }
})

// ---------------------------------------------------------------------------
// M9-08 · Escrituras por rol, congelarReporte, verVersion, chinche y admin-only
// ---------------------------------------------------------------------------
test('M9-08 · ESCRITURA_POR_ROL, congelarReporte, verVersion, chinche y acciones exclusivas de admin', () => {
  resetSimulador()

  // visor e inversionista rechazados fail-closed en toda escritura
  for (const rol of ['visor', 'inversionista']) {
    const codigo = CODIGOS[rol]
    for (const tab of ['Espacios', 'Tareas', 'Finanzas_Lineas', 'Config', 'Usuarios', 'Portal_Revisiones']) {
      const g = servidor('guardar', { codigo, tab, key: 'E-001', patch: { m2: '100' } })
      const c = servidor('crear', { codigo, tab, fila: { nombre: 'Bloqueado' } })
      const b = servidor('borrar', { codigo, tab, key: 'E-001' })
      eq(g.ok, false, `${rol} rechazado al guardar en ${tab}`)
      eq(c.ok, false, `${rol} rechazado al crear en ${tab}`)
      eq(b.ok, false, `${rol} rechazado al borrar en ${tab}`)
    }
  }

  // Ningún rol (ni admin) escribe por guardar/crear/borrar en tablas protegidas del servidor
  for (const rol of ['admin', 'master', 'editor']) {
    const codigo = CODIGOS[rol]
    for (const tabProtegida of ['Historial', 'Versiones', 'Chinches', 'Portal_Revisiones']) {
      eq(servidor('guardar', { codigo, tab: tabProtegida, key: 'X-001', patch: { estado: 'hack' } }).ok, false, `${rol} no guarda en ${tabProtegida}`)
      eq(servidor('crear', { codigo, tab: tabProtegida, fila: { texto: 'hack' } }).ok, false, `${rol} no crea en ${tabProtegida}`)
      eq(servidor('borrar', { codigo, tab: tabProtegida, key: 'X-001' }).ok, false, `${rol} no borra en ${tabProtegida}`)
    }
  }

  // editor y master rechazados en Config y Usuarios, permitidos en operativas
  for (const rol of ['editor', 'master']) {
    const codigo = CODIGOS[rol]
    eq(servidor('guardar', { codigo, tab: 'Config', key: 'nombre_proyecto', patch: { valor: 'Hack' } }).ok, false, `${rol} no guarda Config`)
    eq(servidor('guardar', { codigo, tab: 'Usuarios', key: 'U-002', patch: { rol: 'admin' } }).ok, false, `${rol} no guarda Usuarios`)
    eq(servidor('crear', { codigo, tab: 'Usuarios', fila: { nombre: 'Intruso', rol: 'admin' } }).ok, false, `${rol} no crea Usuarios`)
    eq(servidor('borrar', { codigo, tab: 'Usuarios', key: 'U-005' }).ok, false, `${rol} no borra Usuarios`)
    eq(servidor('guardar', { codigo, tab: 'Espacios', key: 'E-001', patch: { notas: `Nota ${rol}` } }).ok, true, `${rol} sí edita Espacios`)
  }

  // admin sí edita Config y Usuarios (respetando vetoUsuarios)
  eq(servidor('guardar', { codigo: CODIGOS.admin, tab: 'Config', key: 'nombre_proyecto', patch: { valor: 'Amalaya Piloto' } }).ok, true, 'admin sí edita Config')
  eq(servidor('guardar', { codigo: CODIGOS.admin, tab: 'Usuarios', key: 'U-001', patch: { activo: 'no' } }).ok, false, 'vetoUsuarios protege maestra/propia U-001')
  eq(servidor('guardar', { codigo: CODIGOS.admin, tab: 'Usuarios', key: 'U-002', patch: { codigo_acceso: 'HACK' } }).ok, false, 'vetoUsuarios bloquea codigo_acceso')

  // congelarReporte y verVersion: solo admin y master
  for (const rol of ['editor', 'visor', 'inversionista']) {
    eq(servidor('congelarReporte', { codigo: CODIGOS[rol], cifras: { total: 1 } }).ok, false, `${rol} no congela reporte`)
    eq(servidor('verVersion', { codigo: CODIGOS[rol], id: 'V-001' }).ok, false, `${rol} no abre versiones`)
  }
  const cong = servidor('congelarReporte', { codigo: CODIGOS.master, cifras: { valorPorAccion: 123 } })
  eq(cong.ok, true, 'master puede congelarReporte')
  eq(cong.fila.id, 'V-001')

  eq(servidor('verVersion', { codigo: CODIGOS.admin, id: 'V-001' }).ok, true, 'admin puede abrir verVersion')
  eq(servidor('verVersion', { codigo: CODIGOS.master, id: 'V-001' }).ok, true, 'master puede abrir verVersion')
  eq(servidor('verVersion', { codigo: CODIGOS.editor, id: 'V-001' }).ok, false, 'editor sigue rechazado en verVersion')

  // inversionista recibe versión congelada y jamás recibe Tareas/Usuarios/Versiones
  const invAll = servidor('getAll', { codigo: CODIGOS.inversionista })
  eq(invAll.ok, true)
  eq(invAll.congelada.id, 'V-001')
  deq(Object.keys(invAll.datos).sort(), [...TABS_INVERSIONISTA].sort(), 'inversionista congelado solo recibe 7 pestañas')
  eq('Tareas' in invAll.datos, false)
  eq('Usuarios' in invAll.datos, false)
  eq('Versiones' in invAll.datos, false)

  // chinche: permitido a admin, master, editor, visor; rechazado a inversionista
  for (const rol of ['admin', 'master', 'editor', 'visor']) {
    const r = servidor('chinche', { codigo: CODIGOS[rol], chinche: { id: `CHN-${rol}`, texto: `Nota de ${rol}` } })
    eq(r.ok, true, `${rol} puede clavar chinche`)
  }
  eq(servidor('chinche', { codigo: CODIGOS.inversionista, chinche: { id: 'CHN-INV', texto: 'Bloqueada' } }).ok, false, 'inversionista no puede clavar chinche')

  // nuevoCodigo, generarLiga, revocarLiga, respaldoAhora, instalarRespaldo: solo admin
  for (const rol of ['master', 'editor', 'visor', 'inversionista']) {
    const codigo = CODIGOS[rol]
    eq(servidor('nuevoCodigo', { codigo, usuario_id: 'U-002' }).ok, false, `${rol} rechazado en nuevoCodigo`)
    eq(servidor('generarLiga', { codigo, usuario_id: 'U-002' }).ok, false, `${rol} rechazado en generarLiga`)
    eq(servidor('revocarLiga', { codigo, usuario_id: 'U-002' }).ok, false, `${rol} rechazado en revocarLiga`)
    eq(servidor('respaldoAhora', { codigo }).ok, false, `${rol} rechazado en respaldoAhora`)
    eq(servidor('instalarRespaldo', { codigo }).ok, false, `${rol} rechazado en instalarRespaldo`)
  }
  eq(servidor('nuevoCodigo', { codigo: CODIGOS.admin, usuario_id: 'U-002' }).ok, true, 'admin sí ejecuta nuevoCodigo')
  eq(servidor('generarLiga', { codigo: CODIGOS.admin, usuario_id: 'U-002' }).ok, true, 'admin sí ejecuta generarLiga')
  eq(servidor('revocarLiga', { codigo: CODIGOS.admin, usuario_id: 'U-002' }).ok, true, 'admin sí ejecuta revocarLiga')
  eq(servidor('respaldoAhora', { codigo: CODIGOS.admin }).ok, true, 'admin sí ejecuta respaldoAhora')
  eq(servidor('instalarRespaldo', { codigo: CODIGOS.admin }).ok, true, 'admin sí ejecuta instalarRespaldo')

  // verArchivo (render360): visor sí, inversionista no
  eq(servidor('verArchivo', { codigo: CODIGOS.visor, file_id: 'SIM-RENDER' }).ok, true, 'visor puede abrir render360')
  eq(servidor('verArchivo', { codigo: CODIGOS.inversionista, file_id: 'SIM-RENDER' }).ok, false, 'inversionista no abre render360')
})

// ---------------------------------------------------------------------------
// M9-08 · Espejo completo Portal_Revisiones (8 acciones portal* + esquema v1)
// ---------------------------------------------------------------------------
test('M9-08 · Espejo Portal_Revisiones: 8 acciones portal*, validación ESQUEMA v1, anti-autoaprobación y restauración inmutable', () => {
  resetSimulador()
  const baseContenido = structuredClone(esquemaPortal.valoresPorDefecto)

  // 1. Sin publicaciones aún: portalContenidoPublico sin código responde publicado: false
  const pubVacio = servidor('portalContenidoPublico')
  eq(pubVacio.ok, true)
  eq(pubVacio.publicado, false)
  eq(pubVacio.contenido, null)

  // 2. visor e inversionista rechazados en todas las acciones editoriales autenticadas
  for (const rol of ['visor', 'inversionista']) {
    const codigo = CODIGOS[rol]
    eq(servidor('portalListarRevisiones', { codigo }).ok, false, `${rol} no lista revisiones`)
    eq(servidor('portalGuardarBorrador', { codigo, contenido: baseContenido }).ok, false, `${rol} no guarda borrador`)
    eq(servidor('portalEnviarRevision', { codigo, id: 'PR-001', contenido_sha256: 'x' }).ok, false, `${rol} no envía revisión`)
    eq(servidor('portalAprobar', { codigo, id: 'PR-001', contenido_sha256: 'x' }).ok, false, `${rol} no aprueba`)
    eq(servidor('portalRechazar', { codigo, id: 'PR-001', motivo_revision: 'No autorizado' }).ok, false, `${rol} no rechaza`)
    eq(servidor('portalPublicar', { codigo, id: 'PR-001', contenido_sha256: 'x' }).ok, false, `${rol} no publica`)
    eq(servidor('portalRestaurar', { codigo, id: 'PR-001' }).ok, false, `${rol} no restaura`)
  }

  // 3. Validaciones estrictas contra ESQUEMA-PORTAL-CONTENIDO-V1.json
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: { ...baseContenido, campo_inventado: 'x' } }).ok, false, 'Rechaza llave fuera de esquema')
  const sinObligatorio = structuredClone(baseContenido)
  delete sinObligatorio.cabecera_subtitulo_titulo
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: sinObligatorio }).ok, false, 'Rechaza campo obligatorio ausente')
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: { ...baseContenido, cabecera_subtitulo_titulo: '<script>alert(1)</script>' } }).ok, false, 'Rechaza HTML/script')
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: { ...baseContenido, cabecera_subtitulo_titulo: 'Texto\u0007control' } }).ok, false, 'Rechaza caracteres de control ASCII')
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: { ...baseContenido, inicio_hero_tarjeta_imagen_url: 'http://sitio-externo.test/img.jpg' } }).ok, false, 'Rechaza URL http:// fuera de lista blanca')
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: { ...baseContenido, inicio_hero_tarjeta_imagen_url: '/amalaya-board/../secreto.jpg' } }).ok, false, 'Rechaza salto de ruta .. en imagen')
  const enlaceJs = structuredClone(baseContenido)
  enlaceJs.enlaces_destacados[0].url = 'javascript:alert(1)'
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: enlaceJs }).ok, false, 'Rechaza esquema javascript: en enlaces')
  const enlaceProtoRel = structuredClone(baseContenido)
  enlaceProtoRel.tarjetas_destacadas[0].url = '//evil.test/x'
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: enlaceProtoRel }).ok, false, 'Rechaza URL protocol-relative //')
  const enorme = structuredClone(baseContenido)
  enorme.ayuda_editorial_mapa = Array.from({ length: 10 }, () => 'x'.repeat(180))
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: enorme }).ok, false, 'Rechaza exceder maxItems/tamaño')

  // 4. Ciclo editorial: EDITOR1 crea borrador v1, falla privilegios, envía, reedita, rechaza, corrige y MASTER1 aprueba y publica
  const v1Contenido = { ...baseContenido, acceso_titulo: 'Tu espacio editorial v1.' }
  const borrador1 = servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: v1Contenido })
  eq(borrador1.ok, true, 'EDITOR1 crea borrador PR-001')
  eq(borrador1.revision.id, 'PR-001')
  eq(borrador1.revision.estado, 'borrador')
  eq(borrador1.revision.autor_id, 'U-002')
  ok(/^[0-9a-f]{64}$/.test(borrador1.revision.contenido_sha256), 'SHA-256 de 64 hex')

  // EDITOR1 no puede aprobar, rechazar, publicar ni restaurar
  eq(servidor('portalAprobar', { codigo: CODIGOS.editor, id: 'PR-001', contenido_sha256: borrador1.contenido_sha256 }).ok, false, 'editor no aprueba')
  eq(servidor('portalRechazar', { codigo: CODIGOS.editor, id: 'PR-001', motivo_revision: 'No debería' }).ok, false, 'editor no rechaza')
  eq(servidor('portalPublicar', { codigo: CODIGOS.editor, id: 'PR-001', contenido_sha256: borrador1.contenido_sha256 }).ok, false, 'editor no publica')
  eq(servidor('portalRestaurar', { codigo: CODIGOS.editor, id: 'PR-001' }).ok, false, 'editor no restaura')

  // Envío a revisión exige SHA-256 exacto
  eq(servidor('portalEnviarRevision', { codigo: CODIGOS.editor, id: 'PR-001', contenido_sha256: '0'.repeat(64) }).ok, false, 'portalEnviarRevision rechaza SHA-256 incorrecto')
  const env1 = servidor('portalEnviarRevision', { codigo: CODIGOS.editor, id: 'PR-001', contenido_sha256: borrador1.contenido_sha256 })
  eq(env1.ok, true)
  eq(env1.estado, 'en_revision')

  // Re-edición regresa a borrador y caduca SHA previo
  const reed = servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, id: 'PR-001', contenido: { ...v1Contenido, acceso_titulo: 'Tu espacio editorial v1b.' } })
  eq(reed.ok, true)
  eq(reed.estado, 'borrador')
  ok(reed.contenido_sha256 !== borrador1.contenido_sha256, 'Re-edición recalcula SHA-256')
  const env2 = servidor('portalEnviarRevision', { codigo: CODIGOS.editor, id: 'PR-001', contenido_sha256: reed.contenido_sha256 })
  eq(env2.ok, true)
  eq(env2.estado, 'en_revision')

  // MASTER1 intenta aprobar con SHA viejo (rechazado) y rechazar con motivo corto (<5 chars)
  eq(servidor('portalAprobar', { codigo: CODIGOS.master, id: 'PR-001', contenido_sha256: borrador1.contenido_sha256 }).ok, false, 'portalAprobar rechaza SHA-256 obsoleto')
  eq(servidor('portalRechazar', { codigo: CODIGOS.master, id: 'PR-001', motivo_revision: 'mal' }).ok, false, 'portalRechazar exige motivo >= 5 chars')

  const rech = servidor('portalRechazar', { codigo: CODIGOS.master, id: 'PR-001', motivo_revision: 'Ajustar redacción de acceso' })
  eq(rech.ok, true)
  eq(rech.estado, 'rechazada')
  eq(rech.revision.revisor_id, 'U-004')

  // EDITOR1 ajusta y reenvía
  const reed2 = servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, id: 'PR-001', contenido: v1Contenido })
  eq(reed2.ok, true)
  eq(reed2.revision.motivo_revision, '', 'Re-editar limpia motivo de rechazo previo')
  const env3 = servidor('portalEnviarRevision', { codigo: CODIGOS.editor, id: 'PR-001', contenido_sha256: reed2.contenido_sha256 })
  eq(env3.ok, true)

  // Anti-autoaprobación: MASTER1 y SIMULADOR no pueden aprobar ni rechazar su propio borrador
  const propioMaster = servidor('portalGuardarBorrador', { codigo: CODIGOS.master, contenido: { ...baseContenido, acceso_titulo: 'Borrador propio máster' } })
  eq(propioMaster.ok, true)
  eq(servidor('portalEnviarRevision', { codigo: CODIGOS.master, id: propioMaster.id, contenido_sha256: propioMaster.contenido_sha256 }).ok, true)
  eq(servidor('portalAprobar', { codigo: CODIGOS.master, id: propioMaster.id, contenido_sha256: propioMaster.contenido_sha256 }).ok, false, 'MASTER1 no puede auto-aprobar su revisión')
  eq(servidor('portalRechazar', { codigo: CODIGOS.master, id: propioMaster.id, motivo_revision: 'Auto rechazo' }).ok, false, 'MASTER1 no puede auto-rechazar su revisión')

  // MASTER1 aprueba y publica PR-001
  const aprob1 = servidor('portalAprobar', { codigo: CODIGOS.master, id: 'PR-001', contenido_sha256: reed2.contenido_sha256 })
  eq(aprob1.ok, true)
  eq(aprob1.estado, 'aprobada')
  eq(aprob1.revision.revisor_id, 'U-004')

  eq(servidor('portalPublicar', { codigo: CODIGOS.master, id: 'PR-001', contenido_sha256: '0'.repeat(64) }).ok, false, 'portalPublicar exige SHA-256 exacto')
  const pub1 = servidor('portalPublicar', { codigo: CODIGOS.master, id: 'PR-001', contenido_sha256: reed2.contenido_sha256 })
  eq(pub1.ok, true)
  eq(pub1.estado, 'publicada')

  // Inmutabilidad: una revisión publicada no se edita vía portalGuardarBorrador
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, id: 'PR-001', contenido: baseContenido }).ok, false, 'No se puede editar una revisión publicada')
  eq(servidor('portalGuardarBorrador', { codigo: CODIGOS.admin, id: 'PR-001', contenido: baseContenido }).ok, false, 'Ni admin puede editar una revisión publicada')

  // Lectura pública sin código ni datos privados
  const publico1 = servidor('portalContenidoPublico')
  eq(publico1.ok, true)
  eq(publico1.publicado, true)
  eq(publico1.revision_id, 'PR-001')
  eq(publico1.version_seq, 1)
  eq(publico1.contenido.acceso_titulo, 'Tu espacio editorial v1.')
  for (const campoPrivado of ['autor_id', 'autor_nombre', 'revisor_id', 'revisor_nombre', 'motivo_revision', 'correo']) {
    eq(campoPrivado in publico1, false, `portalContenidoPublico nunca expone ${campoPrivado}`)
  }

  // 5. Publicar v2 vía EDITOR1 + SIMULADOR (admin) y restaurar PR-001 vía MASTER1 sin alterar historial
  const b2 = servidor('portalGuardarBorrador', { codigo: CODIGOS.editor, contenido: { ...baseContenido, acceso_titulo: 'Tu espacio editorial v2.' } })
  eq(b2.ok, true)
  eq(servidor('portalEnviarRevision', { codigo: CODIGOS.editor, id: b2.id, contenido_sha256: b2.contenido_sha256 }).ok, true)
  eq(servidor('portalAprobar', { codigo: CODIGOS.admin, id: b2.id, contenido_sha256: b2.contenido_sha256 }).ok, true)
  eq(servidor('portalPublicar', { codigo: CODIGOS.admin, id: b2.id, contenido_sha256: b2.contenido_sha256 }).ok, true)

  const publico2 = servidor('portalContenidoPublico')
  eq(publico2.revision_id, b2.id)
  eq(publico2.contenido.acceso_titulo, 'Tu espacio editorial v2.')

  const rest = servidor('portalRestaurar', { codigo: CODIGOS.master, id: 'PR-001' })
  eq(rest.ok, true, 'MASTER1 puede restaurar PR-001')
  eq(rest.estado, 'restaurada')
  eq(rest.restaurada_de_id, 'PR-001')
  ok(rest.id !== 'PR-001' && rest.version_seq > b2.version_seq, 'portalRestaurar crea nueva fila con version_seq mayor')

  const publico3 = servidor('portalContenidoPublico')
  eq(publico3.revision_id, rest.id)
  eq(publico3.version_seq, rest.version_seq)
  eq(publico3.contenido.acceso_titulo, 'Tu espacio editorial v1.')

  const lista = servidor('portalListarRevisiones', { codigo: CODIGOS.editor })
  eq(lista.ok, true)
  eq(lista.revisiones.find((r) => r.id === 'PR-001')?.estado, 'publicada', 'La fila origen PR-001 permanece intacta')
  eq(lista.revisiones.find((r) => r.id === b2.id)?.estado, 'publicada', 'La fila intermedia v2 permanece intacta')
})

let fallos = 0
for (const c of casos) {
  try {
    c.fn()
    console.log(`  ✓ ${c.nombre}`)
  } catch (err) {
    fallos++
    console.error(`  ✗ ${c.nombre}\n    ${err.stack || err.message}`)
  }
}

console.log(`\nResultado piloto M9-07/M9-08: ${casos.length - fallos}/${casos.length} bloques aprobados (${aserciones} aserciones verificadas).`)
if (fallos > 0) process.exit(1)
