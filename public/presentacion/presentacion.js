import {
  ESTADOS_VISTA,
  ESCENAS_PRESENTACION,
  resolveSceneIndex,
  decodePresentationHash,
  encodePresentationHash,
} from './datos-presentacion.js?v=m14-1'
import { ILUSTRACIONES_V1 } from './ilustraciones-v1.js?v=m14-1'

const $ = (s) => document.querySelector(s)
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

if (new URLSearchParams(location.search).get('integrado') === '1') {
  document.body.classList.add('pres-integrado')
}

let { sceneIdx, stateId } = decodePresentationHash(location.hash)
let ensayarMode = false
let arteMode = 'v1'

const INK = '#241D17'
const MUTED = '#574C41'
const PAPER = '#F8F4EC'
const TERRACOTA = '#B85C38'
const TERRACOTA_TEXT = '#934424'
const OLIVA = '#466141'
const ORO = '#7A5E2A'

function svgWrap(inner, viewBox = '0 0 640 320') {
  return `<svg viewBox="${viewBox}" role="img" aria-label="Diagrama conceptual Amalaya" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`
}

function renderDiagram(scene, st) {
  const refV1 = scene.ilustracionV1?.[st]
  if (arteMode === 'v1' && refV1 && refV1 !== 'diagrama') {
    const isCut = refV1.endsWith(':cut')
    const keyV1 = isCut ? refV1.slice(0, -4) : refV1
    const v1 = ILUSTRACIONES_V1[keyV1]
    if (v1) {
      if (isCut) {
        return `<div class="pres-cut-badge">${esc(v1.tituloCorte)}</div>${v1.svgCorte}`
      }
      return v1.svgPrincipal
    }
  }

  const act = st === 'activacion'
  const cor = st === 'corte'
  const d = scene.diagrama

  if (d === 'marco_distrito') {
    const boxes = Array.from({ length: 12 }, (_, idx) => {
      const col = idx % 4
      const row = Math.floor(idx / 4)
      const x = 165 + col * 82
      const y = 70 + row * 68
      const active = (act && [0, 3, 9, 11].includes(idx)) || (cor && [1, 2, 5, 6].includes(idx)) || (!act && !cor && [0, 3, 9, 11].includes(idx))
      const fill = active ? TERRACOTA : '#EFE7D8'
      const txt = active ? '#FFFFFF' : MUTED
      const label = active ? '✓' : String(idx + 1).padStart(2, '0')
      return `<rect x="${x}" y="${y}" width="64" height="48" rx="4" fill="${fill}" stroke="${INK}" stroke-width="1.2"/><text x="${x + 32}" y="${y + 29}" text-anchor="middle" font-size="14" font-weight="700" fill="${txt}">${label}</text>`
    }).join('')
    const routes = `<line x1="320" y1="30" x2="320" y2="290" stroke="${cor ? OLIVA : '#5C4A3A'}" stroke-width="11" stroke-linecap="round"/><line x1="120" y1="162" x2="520" y2="162" stroke="${act ? TERRACOTA : '#5C4A3A'}" stroke-width="11" stroke-linecap="round"/><line x1="320" y1="34" x2="320" y2="286" stroke="${PAPER}" stroke-dasharray="6 6" stroke-width="1.5"/><line x1="124" y1="162" x2="516" y2="162" stroke="${PAPER}" stroke-dasharray="6 6" stroke-width="1.5"/>`
    return svgWrap(`
      <polygon points="120,44 510,28 538,266 138,292" fill="#E8DDD0" stroke="${TERRACOTA}" stroke-dasharray="6 5" stroke-width="1.8"/>
      ${boxes}
      ${routes}
      <text x="150" y="295" font-size="11" font-weight="700" fill="${INK}">PAC 36.6 HA · ${act ? 'SOLO RUTA ACTIVA ENTRA AL FIDEICOMISO' : cor ? 'CALLE INDEPENDIENTE DE LOTES' : 'ANCLAS + RUTAS CONECTADAS'}</text>
    `)
  }

  if (d === 'cuatro_ramas') {
    const temas = [
      ['URBANISMO', 'Piso · Agua · Sombra', OLIVA, 70, 52],
      ['AMBIENTACIÓN', 'Murales · Botas · QR', TERRACOTA, 340, 52],
      ['TECNOLOGÍA', 'Solar · Wi-Fi · C5', '#3B647F', 70, 174],
      ['COMERCIO', '35% Mesas · Marcas', ORO, 340, 174],
    ]
    const cards = temas
      .map(
        ([t, sub, c, x, y], i) =>
          `<rect x="${x}" y="${y}" width="230" height="92" rx="9" fill="#FFFFFF" stroke="${c}" stroke-width="${act || i === 0 ? 2.4 : 1.5}"/><rect x="${x}" y="${y}" width="10" height="92" rx="3" fill="${c}"/><text x="${x + 24}" y="${y + 38}" font-size="15" font-weight="800" fill="${INK}">${t}</text><text x="${x + 24}" y="${y + 62}" font-size="12" fill="${MUTED}">${sub}</text>`,
      )
      .join('')
    return svgWrap(`
      ${cards}
      <rect x="200" y="144" width="240" height="32" rx="16" fill="${INK}"/><text x="320" y="164" text-anchor="middle" font-size="11" font-weight="700" fill="#FAF6EE">${act ? 'CAM + OPERACIÓN CONTINUA' : cor ? '17 CAPAS MEDIBLES POR METRO' : 'CUATRO RAMAS ARTICULADAS'}</text>
    `)
  }

  if (d === 'calle_actual' || d === 'corte_urbanismo' || d === 'cubierta_solar' || d === 'corte_arte' || d === 'corte_servicios') {
    const showPiso = d !== 'calle_actual'
    const showArbol = ['corte_urbanismo', 'cubierta_solar', 'corte_arte', 'corte_servicios'].includes(d)
    const showSolar = ['cubierta_solar', 'corte_servicios'].includes(d) || (d === 'corte_urbanismo' && act)
    const showArte = d === 'corte_arte'
    const showTech = d === 'corte_servicios'
    return svgWrap(`
      <rect x="40" y="236" width="560" height="28" fill="${showPiso ? '#E2D6C3' : '#C9C0B4'}" stroke="${INK}" stroke-width="1.3"/>
      <rect x="30" y="96" width="74" height="140" fill="#EAE1D3" stroke="${INK}" stroke-width="1.8"/>
      <rect x="536" y="88" width="74" height="148" fill="#EAE1D3" stroke="${INK}" stroke-width="1.8"/>
      ${!showPiso ? `<rect x="104" y="220" width="90" height="16" fill="#BDB3A6" stroke="${INK}"/><rect x="446" y="220" width="90" height="16" fill="#BDB3A6" stroke="${INK}"/><rect x="260" y="198" width="120" height="36" rx="8" fill="#8C7E70"/><text x="320" y="221" text-anchor="middle" font-size="11" fill="#FFF" font-weight="700">AUTOS Y SOL SIN SOMBRA</text>` : `<line x1="104" y1="236" x2="536" y2="236" stroke="${OLIVA}" stroke-width="4"/><circle cx="320" cy="250" r="5" fill="#3B647F"/><text x="320" y="284" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">PISO CONTINUO PEATONAL + CAPTACIÓN PLUVIAL + PASO LIBRE</text>`}
      ${showArbol ? `<circle cx="195" cy="148" r="34" fill="rgba(70,97,65,0.22)" stroke="${OLIVA}" stroke-width="2"/><line x1="195" y1="158" x2="195" y2="236" stroke="${ORO}" stroke-width="4"/><circle cx="445" cy="144" r="36" fill="rgba(70,97,65,0.22)" stroke="${OLIVA}" stroke-width="2"/><line x1="445" y1="154" x2="445" y2="236" stroke="${ORO}" stroke-width="4"/>` : ''}
      ${showSolar ? `<polygon points="175,92 465,78 465,90 175,104" fill="rgba(59,100,127,0.34)" stroke="#2E546E" stroke-width="2"/><text x="320" y="70" text-anchor="middle" font-size="11" font-weight="700" fill="#2E546E">CUBIERTA FOTOVOLTAICA ½–¾ + CLAROS PARA COPAS</text>` : ''}
      ${showArte ? `<rect x="42" y="122" width="50" height="82" fill="rgba(184,92,56,0.28)" stroke="${TERRACOTA_TEXT}" stroke-width="1.6"/><text x="67" y="166" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">MURAL</text><polygon points="285,236 355,236 340,185 300,185" fill="${TERRACOTA}" opacity="0.85"/><text x="320" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="${TERRACOTA_TEXT}">ESCULTURA QR · 10–15% + BOTAS AL RAS</text>` : ''}
      ${showTech ? `<rect x="292" y="138" width="56" height="98" rx="4" fill="${INK}"/><rect x="299" y="148" width="42" height="58" fill="${ORO}"/><circle cx="148" cy="116" r="10" fill="${TERRACOTA}"/><circle cx="492" cy="112" r="10" fill="#3B647F"/><text x="320" y="124" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">C5 + WI-FI + PANTALLA PUBLICIDAD + REPORTE QR</text>` : ''}
    `)
  }

  if (d === 'mezcla_comercial' || d === 'fideicomiso_pac') {
    return svgWrap(`
      <rect x="48" y="48" width="544" height="224" rx="12" fill="#FFF" stroke="${INK}" stroke-width="1.5"/>
      <rect x="68" y="74" width="232" height="170" rx="8" fill="#EFE7D8" stroke="${OLIVA}" stroke-width="1.6"/>
      <text x="184" y="102" text-anchor="middle" font-size="13" font-weight="800" fill="${OLIVA}">${d === 'fideicomiso_pac' ? 'EN RUTA ACTIVA' : 'COMIDA Y ESTANCIA'}</text>
      <text x="184" y="130" text-anchor="middle" font-size="12" fill="${INK}">• Mesas frente (35% hipótesis)</text>
      <text x="184" y="156" text-anchor="middle" font-size="12" fill="${INK}">• 1–2 vendedores tipo estadio</text>
      <text x="184" y="182" text-anchor="middle" font-size="12" fill="${INK}">• Pauta en pantallas y QR</text>
      <rect x="340" y="74" width="232" height="170" rx="8" fill="#F9EFEA" stroke="${TERRACOTA_TEXT}" stroke-width="1.6"/>
      <text x="456" y="102" text-anchor="middle" font-size="13" font-weight="800" fill="${TERRACOTA_TEXT}">${d === 'fideicomiso_pac' ? 'CONTRAPRESTACIÓN CAM' : 'RECORRIDO Y SERVICIO'}</text>
      <text x="456" y="130" text-anchor="middle" font-size="12" fill="${INK}">• Cuota operativa mensual</text>
      <text x="456" y="156" text-anchor="middle" font-size="12" fill="${INK}">• Techo renta anti-especulación</text>
      <text x="456" y="182" text-anchor="middle" font-size="12" fill="${INK}">• Carga/descarga y baños ordenados</text>
    `)
  }

  if (d === 'agenda_manana') {
    const dias = [
      ['LUN / MAR', 'Abasto y mercadito · 4–5 puestos', 'Retiro < 11:00 AM', OLIVA, 54],
      ['JUE 8–11 (MIÉ)', 'Comida local y desayunos', 'Antes de barra vespertina', ORO, 198],
      ['SÁB (VIE)', 'Arte sonorense y galería QR', 'Comisión 10%–15%', TERRACOTA_TEXT, 342],
      ['DOMINGO', 'Bici, patines + Foro multiuso', 'Flujo Mercado Municipal', '#2E546E', 486],
    ]
    return svgWrap(
      dias
        .map(
          ([t, b, s, c, x]) =>
            `<rect x="${x}" y="54" width="128" height="206" rx="10" fill="#FFF" stroke="${c}" stroke-width="2"/><rect x="${x}" y="54" width="128" height="38" rx="10" fill="${c}"/><text x="${x + 64}" y="78" text-anchor="middle" font-size="12" font-weight="800" fill="#FFF">${t}</text><text x="${x + 64}" y="126" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${esc(b.split(' · ')[0])}</text><text x="${x + 64}" y="150" text-anchor="middle" font-size="10" fill="${MUTED}">${esc(b.split(' · ')[1] || '')}</text><rect x="${x + 10}" y="196" width="108" height="44" rx="6" fill="#F4EDE0"/><text x="${x + 64}" y="222" text-anchor="middle" font-size="10" font-weight="700" fill="${c}">${s}</text>`,
        )
        .join(''),
    )
  }

  if (d === 'cierre_dic2026') {
    const bloques = [
      ['36.6 HA · 80 MANZANAS 3D', '116/139 dentro PAC + 47 Olas A·B·C', '', OLIVA, 46, 44],
      ['17 CAPAS + FORO INTEGRADO', 'FORO 2,442 m² · 1,428/952', 'Balance kWh + Galería QR 10–15%', TERRACOTA_TEXT, 332, 44],
      ['OBSERVATORIO · 37 FUENTES', '128 nodos · Conciliación portales', 'amalayasonora.com ↔ amalaya-board', '#2E546E', 46, 174],
      ['JUNTA HOY · 3 ACUERDOS', 'CAD/KML Drive + Alineación portales', 'Elegir 1er Nodo Piloto (60 días)', INK, 332, 174],
    ]
    return svgWrap(
      bloques
        .map(
          ([t, s, s2, c, x, y], i) =>
            `<rect x="${x}" y="${y}" width="262" height="106" rx="10" fill="${i === 3 && act ? c : '#FFF'}" stroke="${c}" stroke-width="2.2"/><text x="${x + 18}" y="${y + 36}" font-size="13" font-weight="800" fill="${i === 3 && act ? '#FFF' : c}">${esc(t)}</text><text x="${x + 18}" y="${y + 62}" font-size="12" fill="${i === 3 && act ? '#EFE7D8' : INK}">${esc(s)}</text>${s2 ? `<text x="${x + 18}" y="${y + 84}" font-size="11" fill="${i === 3 && act ? '#D8CBBB' : MUTED}">${esc(s2)}</text>` : ''}`,
        )
        .join(''),
    )
  }

  // Diagrama genérico limpio para marcas_coleccionables, economia_cam, matriz_control
  const cards = [
    ['ENTRADAS', d === 'economia_cam' ? 'Pauta + Galería QR + Marcas + CAM' : 'Atributo + Cuadra + Costo', OLIVA],
    ['REGLA CLARA', d === 'marcas_coleccionables' ? 'Comercio + Artista + Amalaya' : 'Responsable + Dependencia + Evidencia', TERRACOTA_TEXT],
    ['RESULTADO', d === 'economia_cam' ? 'Equilibrio operativo sostenible' : 'Decisión trazable en YOD OS / Board', INK],
  ]
  return svgWrap(
    cards
      .map(
        ([t, s, c], i) =>
          `<rect x="${42 + i * 194}" y="72" width="174" height="176" rx="10" fill="#FFF" stroke="${c}" stroke-width="2"/><text x="${129 + i * 194}" y="120" text-anchor="middle" font-size="13" font-weight="800" fill="${c}">${t}</text><text x="${129 + i * 194}" y="162" text-anchor="middle" font-size="11" fill="${INK}">${s}</text>`,
      )
      .join(''),
  )
}

function render() {
  sceneIdx = resolveSceneIndex(sceneIdx)
  const sc = ESCENAS_PRESENTACION[sceneIdx]
  const st = sc.estados[stateId] || sc.estados.conjunto

  $('#pres-kicker').textContent = `${sc.numero} / ${sc.bloque} · ${stateId.toUpperCase()}`
  $('#pres-corte').textContent = sc.corte
  $('#pres-headline').textContent = sc.titulo
  $('#pres-subtitle').textContent = sc.bajada
  $('#pres-bullets').innerHTML = sc.viñetas
    .map((v, i) => `<li class="pres-bullet ${i === 0 ? 'is-lead' : ''}">${esc(v)}</li>`)
    .join('')

  const linksHtml = (sc.enlaces || [])
    .map((l) => `<a class="pres-portal-link" href="${esc(l.href)}" target="_top">${esc(l.label)} ↗</a>`)
    .join('')
  $('#pres-links').innerHTML = linksHtml

  document.querySelectorAll('.pres-state-btn').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.estado === stateId))
  })
  const btnArte = $('#btn-modo-arte')
  if (btnArte) {
    const refV1 = sc.ilustracionV1?.[stateId]
    const usaV1 = arteMode === 'v1' && Boolean(refV1 && refV1 !== 'diagrama')
    btnArte.setAttribute('aria-pressed', String(arteMode === 'v1'))
    btnArte.textContent = arteMode === 'v1' ? 'Ilustración V1' : 'Esquema técnico'
    btnArte.dataset.activoV1 = String(usaV1)
    btnArte.title =
      arteMode === 'v1'
        ? usaV1
          ? 'Mostrando ilustración V1 · Clic para ver esquema técnico'
          : 'Modo V1 activo (esta vista usa esquema técnico) · Clic para fijar esquema'
        : 'Mostrando esquema técnico · Clic para volver a ilustración V1'
  }
  $('#pres-state-kpi').textContent = st.kpi
  $('#pres-canvas').innerHTML = renderDiagram(sc, stateId)
  $('#pres-caption').textContent = st.caption
  $('#pres-state-subtitulo').textContent = st.subtitulo
  $('#pres-state-resumen').textContent = st.resumen

  const total = ESCENAS_PRESENTACION.length
  $('#pres-track-label').textContent = `${stateId.toUpperCase()} · ${sceneIdx + 1} / ${total}`
  $('#btn-prev').disabled = sceneIdx === 0
  $('#btn-next').disabled = sceneIdx === total - 1

  $('#pres-dots').innerHTML = ESCENAS_PRESENTACION.map(
    (item, idx) =>
      `<button type="button" class="pres-dot" data-jump="${idx}" aria-label="Escena ${item.numero}: ${esc(item.titulo)}" ${idx === sceneIdx ? 'aria-current="step"' : ''}></button>`,
  ).join('')

  $('#pres-map-list').innerHTML = ESCENAS_PRESENTACION.map(
    (item, idx) =>
      `<button type="button" class="pres-map-item" data-jump="${idx}" ${idx === sceneIdx ? 'aria-current="true"' : ''}><span class="pres-map-num">${esc(item.numero)}</span><div><strong>${esc(item.titulo)}</strong><div style="font-size:12px;color:#5F5448">${esc(item.bloque)} · ${esc(item.corte)}</div></div></button>`,
  ).join('')

  $('#pres-guion-titulo').textContent = `Escena ${sc.numero} — ${sc.titulo}`
  $('#pres-guion-texto').textContent = sc.guion

  history.replaceState(null, '', '#' + encodePresentationHash({ sceneIdx, stateId }))
}

function openDrawer(id) {
  $('#drawer-mapa').hidden = id !== 'drawer-mapa'
  $('#drawer-guion').hidden = id !== 'drawer-guion'
  $('#btn-mapa').setAttribute('aria-expanded', String(id === 'drawer-mapa'))
  $('#btn-guion').setAttribute('aria-expanded', String(id === 'drawer-guion'))
}

function closeDrawers() {
  openDrawer('')
}

document.querySelectorAll('.pres-state-btn').forEach((b) => {
  b.addEventListener('click', () => {
    stateId = b.dataset.estado
    render()
  })
})

$('#btn-modo-arte')?.addEventListener('click', () => {
  arteMode = arteMode === 'v1' ? 'esquema' : 'v1'
  render()
})

$('#btn-prev').addEventListener('click', () => {
  if (sceneIdx > 0) {
    sceneIdx -= 1
    render()
  }
})
$('#btn-next').addEventListener('click', () => {
  if (sceneIdx < ESCENAS_PRESENTACION.length - 1) {
    sceneIdx += 1
    render()
  }
})

document.addEventListener('click', (ev) => {
  const jump = ev.target.closest('[data-jump]')
  if (jump) {
    sceneIdx = resolveSceneIndex(jump.dataset.jump)
    closeDrawers()
    render()
    return
  }
  const closeId = ev.target.closest('[data-close-drawer]')?.dataset.closeDrawer
  if (closeId) closeDrawers()
})

$('#btn-mapa').addEventListener('click', () => openDrawer($('#drawer-mapa').hidden ? 'drawer-mapa' : ''))
$('#btn-guion').addEventListener('click', () => openDrawer($('#drawer-guion').hidden ? 'drawer-guion' : ''))
$('#btn-ensayar').addEventListener('click', () => {
  ensayarMode = !ensayarMode
  document.body.classList.toggle('pres-ensayar', ensayarMode)
  $('#btn-ensayar').setAttribute('aria-pressed', String(ensayarMode))
})
$('#btn-imprimir').addEventListener('click', () => window.print())
$('#btn-compartir').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    $('#pres-notice').textContent = 'Liga de esta escena copiada.'
  } catch {
    $('#pres-notice').textContent = 'Copia la dirección actual de tu navegador.'
  }
})
$('#btn-copiar-guion').addEventListener('click', async () => {
  const sc = ESCENAS_PRESENTACION[sceneIdx]
  try {
    await navigator.clipboard.writeText(`Escena ${sc.numero}: ${sc.titulo}\n\n${sc.guion}`)
    $('#pres-notice').textContent = 'Guion copiado.'
  } catch {
    $('#pres-notice').textContent = 'No se pudo copiar al portapapeles.'
  }
})

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') closeDrawers()
  else if (ev.key === 'ArrowRight' && sceneIdx < ESCENAS_PRESENTACION.length - 1) {
    sceneIdx += 1
    render()
  } else if (ev.key === 'ArrowLeft' && sceneIdx > 0) {
    sceneIdx -= 1
    render()
  } else if (ev.key === '1') {
    stateId = 'conjunto'
    render()
  } else if (ev.key === '2') {
    stateId = 'corte'
    render()
  } else if (ev.key === '3') {
    stateId = 'activacion'
    render()
  } else if (ev.key.toLowerCase() === 'm') {
    openDrawer($('#drawer-mapa').hidden ? 'drawer-mapa' : '')
  } else if (ev.key.toLowerCase() === 'g') {
    openDrawer($('#drawer-guion').hidden ? 'drawer-guion' : '')
  }
})

window.addEventListener('hashchange', () => {
  const next = decodePresentationHash(location.hash)
  sceneIdx = next.sceneIdx
  stateId = next.stateId
  render()
})

render()
