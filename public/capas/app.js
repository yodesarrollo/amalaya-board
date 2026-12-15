import {THEMES,LAYERS,sequence,decode,encode,estimateCorridorCapex,estimateCorridorOperations,estimateSolarAutonomy,estimateComplementaryRevenues,FIDEICOMISO_BENEFICIOS,NADBANK_CRITERIA,OPERACION_DISTRITO_CHECKLIST,KPIS_DISTRITO_BASE} from './model.js?v=marca-6'
import {scene} from './scene.js?v=marca-3'
import {urlTablero} from '../vista-territorio.js'
const PUENTE_CAPAS_KEY='amalaya_tramo_capas_v1'
const $=s=>document.querySelector(s)
const fmtMxn=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0})
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const formatMxn=n=>Number.isFinite(n)?`${fmtMxn.format(Math.round(n))} MXN`:'—'
const formatDec=n=>Number.isFinite(n)?n.toLocaleString('es-MX',{maximumFractionDigits:2}):'0'
const labelForId=id=>LAYERS.find(l=>l.id===id)?.label||id
const params=new URLSearchParams(location.search)
if(window.top===window)location.replace(urlTablero('capas',params,location.hash))
const integrado=params.get('integrado')==='1'&&window.parent&&window.parent!==window
const calles3d=$('#obregon3d')
if(params.has('calle')||params.has('p'))$('#nombre-regreso').textContent='Volver a la calle'
const shareLink=$('#share-link')
const shareStatus=$('#share-status')
$('.skip').addEventListener('click',e=>{
 e.preventDefault()
 $('#scene').focus()
})
if(integrado){
 document.body.classList.add('capas-integrado')
 calles3d.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  window.parent.postMessage({tipo:'amalaya:ir-territorio',destino:'calles'},location.origin)
 })
}
// El corte empieza en la base. En 3D la ausencia de capas significa «todas»
// y capas= significa que el usuario pidió quitar la propuesta.
let capasExplicitas=false
function leerCorte(){
 const datos=new URLSearchParams(location.hash.slice(1))
 if(!datos.has('capas')&&params.has('capas'))datos.set('capas',params.get('capas'))
 capasExplicitas=datos.has('capas')
 return decode(datos.toString())
}
function hashDeCorte(){
 const hash=encode(state)
 if(capasExplicitas)return hash
 const datos=new URLSearchParams(hash)
 datos.delete('capas')
 return datos.toString()
}
let state=leerCorte(),selected=new Set(state.layers),comparing=false,step=0,lengthMeters=200,totemSpacing=50,localesAdheridos=12,cuotaMensualCam=4500,solarCoveragePct=60,solarAutonomyHours=6,comisionGaleriaPct=12.5,obrasRotativas=24,precioPromedioObra=18000,tasaVentaAnualPct=35,pautaMensualPantalla=3000,habilitarAgua10=false,lastBudgetEst=null,lastOpsEst=null,lastSolarEst=null,lastCompEst=null
$('#scene').innerHTML=scene()
$('#themes').innerHTML=THEMES.map(t=>`<button data-theme="${t.id}" aria-pressed="false">${t.label}</button>`).join('')+'<button data-theme="todo" aria-pressed="false">Todo el proyecto</button>'
$('#controls').innerHTML=THEMES.map(t=>`<details class="layer-group" data-group="${t.id}" open><summary>${t.label}</summary>${LAYERS.filter(l=>l.theme===t.id).map(l=>`<label class="layer-row"><input type="checkbox" value="${l.id}" aria-label="${l.label}"><span>${l.label}</span><small>${String(LAYERS.indexOf(l)+1).padStart(2,'0')}</small></label>`).join('')}</details>`).join('')
const list=()=>sequence(state.theme,state.mode)
function persist(){
 shareStatus.textContent=''
 shareLink.hidden=true
 state.layers=[...selected]
 if(selected.size)capasExplicitas=true
 const hash=hashDeCorte()
 history.replaceState(null,'','#'+hash)
 if(integrado)window.parent.postMessage({tipo:'amalaya:vista-corte',hash},location.origin)
 if(calles3d&&window.parent){
  const parametros=new URLSearchParams(location.search)
  if(capasExplicitas)parametros.set('capas',state.layers.join(','))
  if(parametros.get('calle'))parametros.delete('plano')
  else parametros.set('plano','1')
  calles3d.href=urlTablero('calles',parametros)
 }
}
function render(note=null){
 const shown=comparing||state.background==='foto'?new Set():selected
 document.querySelectorAll('[data-layer]').forEach(g=>g.toggleAttribute('hidden',!shown.has(g.dataset.layer)))
 document.querySelectorAll('#scene [data-background]').forEach(g=>g.toggleAttribute('hidden',g.dataset.background!==state.background))
 document.querySelectorAll('#controls input[type=checkbox]').forEach(c=>c.checked=selected.has(c.value))
 document.querySelectorAll('button[data-theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===state.theme))
 document.querySelectorAll('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===state.mode))
 document.querySelectorAll('button[data-background]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.background===state.background))
 $('#compare').setAttribute('aria-pressed',comparing);$('#compare').textContent=comparing?'Volver':'Ver base'
 $('#compare').disabled=!comparing&&(!selected.size||state.background==='foto')
 $('#count').textContent=`${shown.size} ${shown.size===1?'capa visible':'capas visibles'}`
 $('#selected').textContent=`${selected.size} / ${LAYERS.length}`
 document.querySelectorAll('[data-guide]').forEach(g=>g.toggleAttribute('hidden',state.background==='foto'||(g.dataset.guide==='actual'&&shown.has('piso'))||(g.dataset.guide==='propuesta'&&!shown.has('piso'))));
 document.querySelectorAll('[data-road-object]').forEach(g=>g.setAttribute('transform',`translate(0 ${shown.has('piso')?0:13})`));
 $('#scene-label').textContent=state.background==='foto'?'Referencia · Obregón, frente 21':comparing?'Base sin intervenciones':'Corte de referencia · Sin escala'
 const seq=list(),isPrefix=selected.size===step&&seq.slice(0,step).every(id=>selected.has(id))
 $('#prev').disabled=selected.size===0
 $('#next').disabled=isPrefix&&step===seq.length
 $('#step-count').textContent=state.background==='foto'?'Referencia fotográfica':comparing?'Comparación temporal':isPrefix?`Paso ${step} de ${seq.length}`:'Combinación libre'
 $('#step-title').textContent=state.background==='foto'?'Referencia del tramo':comparing?'El corte base, sin propuestas':!selected.size?'La calle antes de sumar propuestas':note?.label|| (isPrefix?LAYERS.find(x=>x.id===seq[step-1])?.label:'Tu combinación de capas')
 $('#step-note').textContent=state.background==='foto'?'Foto P10, frente 21 de Obregón. Fecha de captura no confirmada. Tu selección se conserva al regresar al corte dibujado.':comparing?'Tu selección se conserva. Pulsa «Volver» para recuperarla.':note?.note||(!selected.size?'Sección transversal de estudio, dibujada desde cero. Alturas y anchos aproximados. Usa Siguiente para agregar una mejora.':isPrefix?LAYERS.find(x=>x.id===seq[step-1])?.note:'Puedes activar o retirar cualquier elemento. Las capas son propuestas conceptuales, no obra autorizada.')
 renderBudget()
 persist()
}
function renderBudget(){
 if(!$('#budget-module'))return
 const est=estimateCorridorCapex([...selected],{lengthMeters,totemSpacing})
 lengthMeters=est.lengthMeters
 totemSpacing=est.totemSpacing
 $('#budget-total').textContent=formatMxn(est.totalCapex)
 $('#budget-per-meter').textContent=`${formatMxn(est.capexPerMeter)}/m`
 $('#budget-meta').textContent=`Tramo de ${est.lengthMeters} m · separación cada ${est.totemSpacing} m`
 document.querySelectorAll('[data-length]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.length)===est.lengthMeters))
 document.querySelectorAll('[data-spacing]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.spacing)===est.totemSpacing))
 $('#nadbank-score').textContent=`${est.nadbank.met} / ${est.nadbank.total} criterios cubiertos`
 const barWrap=$('.nadbank-bar')
 if(barWrap)barWrap.setAttribute('aria-valuenow',String(est.nadbank.met))
 $('#nadbank-bar').style.width=`${est.nadbank.percent}%`
 $('#nadbank-checks').innerHTML=est.nadbank.checks.map(c=>{
  const reqText=c.requiredAny.map(labelForId).join(' o ')
  const statusText=c.met?`Cubierto (${c.matched.map(labelForId).join(', ')})`:`Falta: ${reqText}`
  return `<li class="nadbank-check" data-met="${c.met}"><span class="nadbank-icon" aria-hidden="true">${c.met?'✓':'○'}</span><div><strong>${esc(c.label)}</strong><small>${esc(statusText)}</small></div></li>`
 }).join('')
 $('#budget-items-count').textContent=String(est.items.length)
 $('#budget-disclaimer').textContent=`Supuesto paramétrico de estudio · ${est.disclaimer}`
 $('#budget-items').innerHTML=est.items.length?est.items.map(it=>{
  const modoTxt=it.modo==='metro'?`${it.quantity} m × ${formatMxn(it.unitCost)}/m`:it.modo==='intervalo'?`${it.quantity} pza (c/${est.totemSpacing} m) × ${formatMxn(it.unitCost)}`:`1 tramo × ${formatMxn(it.unitCost)}`
  return `<div class="budget-item"><div class="budget-item-main"><strong>${esc(it.label)}</strong><small>${esc(modoTxt)} · ${esc(it.supuesto)}</small></div><div class="budget-item-cost">${esc(formatMxn(it.subtotal))}</div></div>`
 }).join(''):'<p class="budget-empty">Enciende una o más capas para estimar partidas del tramo.</p>'
 const ops=estimateCorridorOperations([...selected],{lengthMeters,totemSpacing,localesAdheridos,cuotaMensualCam})
 const solar=estimateSolarAutonomy([...selected],{lengthMeters,totemSpacing,coverageRatio:solarCoveragePct/100,autonomyHours:solarAutonomyHours})
 const comp=estimateComplementaryRevenues([...selected],{lengthMeters,totemSpacing,comisionGaleriaPct,obrasRotativas,precioPromedioObra,tasaVentaAnualPct,pautaMensualPantalla,habilitarAgua10})
 lastBudgetEst=est
 lastOpsEst=ops
 lastSolarEst=solar
 lastCompEst=comp
 renderOperations(ops)
 renderSolar(solar)
 renderComplementarios(comp,ops)
 renderOperacionKpis()
}
function renderOperations(ops){
 if(!$('#cam-module'))return
 localesAdheridos=ops.localesAdheridos
 cuotaMensualCam=ops.cuotaMensualCam
 $('#cam-opex').textContent=formatMxn(ops.opexAnual)
 $('#cam-opex-note').textContent=`${formatMxn(ops.opexAnual/12)} / mes estimado`
 $('#cam-ingresos-propios').textContent=formatMxn(ops.ingresosPropiosAnuales)
 $('#cam-ingresos-note').textContent=`+ ${formatMxn(ops.aportacionCamAnual)} cuotas CAM (${ops.localesAdheridos} locales)`
 $('#cam-balance').textContent=formatMxn(ops.balanceOperativoAnual)
 $('#cam-balance-note').textContent=ops.balanceOperativoAnual>=0?'Superávit anual para reserva CAM':'Déficit por cubrir con cuota o pauta'
 $('#cam-equilibrio').textContent=ops.localesAdheridos>0?formatMxn(ops.cuotaEquilibrioMensualPorLocal):'Sin locales adheridos'
 $('#cam-cobertura').textContent=`${ops.coberturaOpexPct}%`
 const fidList=$('#fideicomiso-list')
 if(fidList){
  fidList.innerHTML=ops.beneficiosFideicomiso.map(b=>`<li class="fideicomiso-item"><strong>${esc(b.titulo)}</strong><span>${esc(b.regla)}</span><small>${esc(b.impacto)}</small></li>`).join('')
 }
 const tbl=$('#atributos-table')
 if(tbl){
  tbl.innerHTML=ops.matrizAtributos.length?`<table class="atributos-table"><thead><tr><th>Capa</th><th>CAPEX est.</th><th>OPEX/año</th><th>Ingreso propio/año</th><th>Responsable</th><th>Dependencia</th><th>Estado</th><th>Métrica / Evidencia (Lámina 14)</th></tr></thead><tbody>${ops.matrizAtributos.map(r=>`<tr><td><strong>${esc(r.label)}</strong></td><td class="atributos-num">${esc(formatMxn(r.capexSubtotal))}</td><td class="atributos-num">${esc(formatMxn(r.opexAnual))}</td><td class="atributos-num">${esc(formatMxn(r.ingresoAnual))}</td><td>${esc(r.responsable)}</td><td>${esc(r.dependencia)}</td><td>${esc(r.estado)}</td><td><strong>${esc(r.metricaKpi)}</strong><small class="atributos-evidencia">${esc(r.evidenciaRequerida)}</small></td></tr>`).join('')}</tbody></table>`:'<p class="budget-empty">Enciende una o más capas para consultar su matriz operativa.</p>'
 }
}
function renderSolar(solar){
 if(!$('#solar-module'))return
 $('#solar-demanda').textContent=`${formatDec(solar.kwhDiaDemanda)} kWh/día`
 $('#solar-demanda-note').textContent=solar.cargasActivas.length?`${Math.round(solar.wattsConectados)} W conectados (${solar.cargasActivas.map(c=>c.label).join(', ')})`:'Sin cargas eléctricas activas'
 $('#solar-generacion').textContent=`${formatDec(solar.kwhDiaGeneracion)} kWh/día`
 $('#solar-generacion-note').textContent=solar.solarActivo?`${formatDec(solar.kwpInstalados)} kWp · ${Math.round(solar.areaSolarM2)} m² vidrio FV`:'Enciende «Cubierta solar» para estimar generación'
 $('#solar-baterias').textContent=`${formatDec(solar.bancoBateriasKwh)} kWh`
 $('#solar-baterias-note').textContent=solar.bancoBateriasKwh>0?`Respaldo ${solar.autonomyHours} h nocturnas (DoD ${Math.round(solar.dod*100)}%)`:(solar.solarActivo?'Sin demanda eléctrica activa':'Requiere «Cubierta solar» y cargas activas')
 $('#solar-cobertura').textContent=`${solar.coberturaSolarPct}%`
 $('#solar-veredicto').textContent=solar.veredicto
 const wrap=$('#solar-verdict-wrap')
 if(wrap){
  wrap.dataset.status=(!solar.solarActivo||solar.kwhDiaGeneracion<=0)?'none':(solar.coberturaSolarPct>=100?'covered':'partial')
 }
 const loadsEl=$('#solar-loads-list')
 if(loadsEl){
  loadsEl.innerHTML=solar.cargasActivas.length?solar.cargasActivas.map(c=>`<span class="solar-load-chip"><strong>${esc(c.label)}</strong> · ${c.cantidad} u · ${Math.round(c.wattsTotales)} W · ${formatDec(c.kwhDia)} kWh/d</span>`).join(''):'<p class="budget-empty">Enciende capas eléctricas (Luz ambiental, Bocinas, Pantallas, Wi-Fi o Cámaras) para ver su demanda.</p>'
 }
 const discEl=$('#solar-disclaimer')
 if(discEl)discEl.textContent=solar.disclaimer
}
function renderComplementarios(comp,ops){
 if(!$('#complementarios-module'))return
 comisionGaleriaPct=comp.comisionGaleriaPct
 $('#comp-galeria-qr').textContent=formatMxn(comp.galeriaQrAnual)
 $('#comp-galeria-note').textContent=comp.galeriaActiva?`${comp.comisionGaleriaPct}% comisión (${comp.obrasRotativas} obras) · requiere custodia y seguro de obra`:'Enciende «Exposiciones cambiantes» o «Esculturas»'
 $('#comp-pantallas').textContent=formatMxn(comp.publicidadPantallasAnual)
 $('#comp-pantallas-note').textContent=comp.pantallasActivas?`${comp.pantallasCantidad} pantalla(s) · reserva pauta gratuita a adherentes PAC`:'Enciende «Pantallas» para estimar pauta programada'
 $('#comp-agua10-total').textContent=formatMxn(comp.agua10Anual)
 $('#comp-agua10-note').textContent=comp.habilitarAgua10?`${comp.aguaServiciosDia} serv./día × ${comp.aguaDiasAnio} d · Hipótesis abierta por definir operación, consumo y costo`:'Apagada por defecto · Hipótesis abierta por definir operación, consumo y costo'
 $('#comp-total').textContent=formatMxn(comp.totalComplementarioAnual)
 const activas=comp.partidas.filter(p=>p.activo).length
 $('#comp-total-note').textContent=`${activas} de ${comp.partidas.length} partidas activas`
 const combinedIngresos=Math.round((ops.ingresosTotalesAnuales+comp.totalComplementarioAnual)*100)/100
 const combinedBalance=Math.round((combinedIngresos-ops.opexAnual)*100)/100
 const combinedCobertura=ops.opexAnual>0?Math.round((combinedIngresos/ops.opexAnual)*1000)/10:(combinedIngresos>0?100:0)
 $('#comp-con-cam-ingresos').textContent=formatMxn(combinedIngresos)
 $('#comp-con-cam-balance').textContent=formatMxn(combinedBalance)
 $('#comp-con-cam-cobertura').textContent=`${combinedCobertura}%`
 const discEl=$('#comp-disclaimer')
 if(discEl)discEl.textContent=comp.disclaimer
}
function renderOperacionKpis(){
 const mod=$('#operacion-kpis-module')
 if(!mod)return
 const checkEl=$('#operacion-checklist')
 if(checkEl&&!checkEl.dataset.ready){
  checkEl.innerHTML=OPERACION_DISTRITO_CHECKLIST.map(item=>`<li class="operacion-item"><strong>${esc(item.titulo)}</strong><span>${esc(item.detalle)}</span><small>${esc(item.requisito)}</small></li>`).join('')
  checkEl.dataset.ready='1'
 }
 const kpiEl=$('#kpis-distrito-list')
 if(kpiEl&&!kpiEl.dataset.ready){
  kpiEl.innerHTML=KPIS_DISTRITO_BASE.map(k=>`<li class="kpi-base-item"><strong>${esc(k.nombre)}</strong><span>${esc(k.unidad)}</span><small>${esc(k.supuesto)}</small></li>`).join('')
  kpiEl.dataset.ready='1'
 }
}
function csvCell(val){
 let s=String(val??'')
 if(/^[=+\-@]/.test(s))s="'"+s
 return '"'+s.replaceAll('"','""')+'"'
}
function applyStep(n){const seq=list();step=Math.max(0,Math.min(seq.length,n));selected=new Set(seq.slice(0,step));comparing=false;state.background='croquis';render()}
function openGroup(){document.querySelectorAll('[data-group]').forEach(d=>d.open=state.theme==='todo'||d.dataset.group===state.theme||state.mode==='acumulativo')}
function chooseTheme(theme){state.theme=theme;openGroup();applyStep(list().length)}
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>chooseTheme(b.dataset.theme))
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{state.mode=b.dataset.mode;openGroup();applyStep(list().length)})
document.querySelectorAll('button[data-background]').forEach(b=>b.onclick=()=>{state.background=b.dataset.background;comparing=false;render()})
$('#controls').addEventListener('change',e=>{if(e.target.type!=='checkbox')return;const id=e.target.value;e.target.checked?selected.add(id):selected.delete(id);comparing=false;state.background='croquis';const l=LAYERS.find(l=>l.id===id);render({label:(e.target.checked?'Añadido: ':'Retirado: ')+l.label,note:l.note})})
$('#prev').onclick=()=>applyStep(Math.min(step||selected.size,list().length)-1)
$('#next').onclick=()=>applyStep(Math.min(step,list().length)+1)
$('#original').onclick=()=>{capasExplicitas=true;state.background='croquis';applyStep(0)}
$('#compare').onclick=()=>{comparing=!comparing;state.background='croquis';render()}
$('#all').onclick=()=>{state.theme='todo';openGroup();applyStep(LAYERS.length)}
$('#expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('.viewer').requestFullscreen()}catch{$('#notice').textContent='Este navegador no permite pantalla completa. Puedes ampliar la página con los controles del navegador.'}}
$('#share').onclick=async()=>{
 const parametros=new URLSearchParams(location.search)
 parametros.delete('capas')
 const liga=urlTablero('capas',parametros,hashDeCorte())
 try{
  await navigator.clipboard.writeText(liga)
  shareLink.hidden=true
  shareStatus.textContent='Liga copiada con tus capas.'
 }catch{
  shareStatus.textContent='Copia esta liga para compartir tu vista.'
  shareLink.value=liga
  shareLink.hidden=false
  shareLink.select()
 }
}
$('#print').onclick=()=>window.print()
$('#scene').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();$('#next').click()}if(e.key==='ArrowLeft'){e.preventDefault();$('#prev').click()}})
window.addEventListener('hashchange',()=>{state=leerCorte();selected=new Set(state.layers);step=0;comparing=false;openGroup();render()})
$('#export').onclick=async()=>{
 const button=$('#export');button.disabled=true;$('#notice').textContent='Preparando la lámina…'
 try{
  const svg=$('#scene svg').cloneNode(true);svg.querySelectorAll('[hidden]').forEach(n=>n.remove());
  const embedded=new Map();
  for(const im of svg.querySelectorAll('image')){const href=im.getAttribute('href');if(!embedded.has(href)){const response=await fetch(href);if(!response.ok)throw new Error('asset');const blob=await response.blob();embedded.set(href,await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)}))}im.setAttribute('href',embedded.get(href))}
  svg.setAttribute('width','1672');svg.setAttribute('height','941');
  const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),image=new Image()
  try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url});const canvas=document.createElement('canvas');canvas.width=1672;canvas.height=1061;const ctx=canvas.getContext('2d');ctx.fillStyle='#FDFAF6';ctx.fillRect(0,0,1672,1061);ctx.drawImage(image,0,0,1672,941);ctx.fillStyle='#2C2925';ctx.font='25px Arial';ctx.fillText('Amalaya · '+(state.background==='foto'?'Foto de referencia':comparing?'Corte base':'Corte transversal por capas'),32,981);ctx.font='18px Arial';ctx.fillText('Sección transversal · Proporciones aproximadas. Elementos en proyección; sin escala.',32,1018);const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!png)throw new Error('png');const download=URL.createObjectURL(png),a=document.createElement('a');a.href=download;a.download='amalaya-capas.png';a.click();setTimeout(()=>URL.revokeObjectURL(download),10000);$('#notice').textContent='Lámina descargada con las capas visibles.'}finally{URL.revokeObjectURL(url)}
 }catch{$('#notice').textContent='No se pudo descargar la lámina. Puedes usar Imprimir o compartir esta vista.'}finally{button.disabled=false}
}
if(window.innerWidth<701)openGroup()
const initialSeq=list();for(let n=0;n<=initialSeq.length;n++)if(selected.size===n&&initialSeq.slice(0,n).every(id=>selected.has(id)))step=n
render()

function layersOpen(open){document.body.classList.toggle("layers-open",open);$("#toggle-layers").setAttribute("aria-expanded",open);if(open)$("#scene").scrollIntoView({block:"start"});else $("#toggle-layers").focus()}
$("#toggle-layers").onclick=()=>layersOpen(!document.body.classList.contains("layers-open"));$("#close-layers").onclick=()=>layersOpen(false);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("layers-open"))layersOpen(false)});

const lengthInput=$('#budget-length')
if(lengthInput){
 lengthInput.addEventListener('input',e=>{
  const v=Number(e.target.value)
  if(Number.isFinite(v)&&v>=20){lengthMeters=v;renderBudget()}
 })
 lengthInput.addEventListener('change',e=>{
  const v=Number(e.target.value)
  lengthMeters=Number.isFinite(v)?Math.min(2000,Math.max(20,v)):200
  e.target.value=String(lengthMeters)
  renderBudget()
 })
}
document.querySelectorAll('[data-length]').forEach(b=>b.onclick=()=>{
 lengthMeters=Number(b.dataset.length)||200
 if(lengthInput)lengthInput.value=String(lengthMeters)
 renderBudget()
})
document.querySelectorAll('[data-spacing]').forEach(b=>b.onclick=()=>{
 totemSpacing=Number(b.dataset.spacing)||50
 renderBudget()
})
function bindNumberInput(el,maxVal,fallbackVal,setter,minVal=0){
 if(!el)return
 el.addEventListener('input',e=>{
  const v=Number(e.target.value)
  if(Number.isFinite(v)&&v>=minVal&&(minVal===0||v<=maxVal)){setter(Math.min(maxVal,v));renderBudget()}
 })
 el.addEventListener('change',e=>{
  const v=Number(e.target.value)
  const clean=Number.isFinite(v)?Math.min(maxVal,Math.max(minVal,v)):fallbackVal
  setter(clean)
  e.target.value=String(clean)
  renderBudget()
 })
}
bindNumberInput($('#cam-locales'),500,12,v=>{localesAdheridos=Math.round(v)})
bindNumberInput($('#cam-cuota'),200000,4500,v=>{cuotaMensualCam=v})
bindNumberInput($('#solar-coverage'),100,60,v=>{solarCoveragePct=v})
bindNumberInput($('#solar-autonomy-hours'),48,6,v=>{solarAutonomyHours=v})
bindNumberInput($('#comp-comision-qr'),15,12.5,v=>{comisionGaleriaPct=v},10)
bindNumberInput($('#comp-obras'),500,24,v=>{obrasRotativas=Math.round(v)})
bindNumberInput($('#comp-precio-obra'),5000000,18000,v=>{precioPromedioObra=v})
bindNumberInput($('#comp-tasa-venta'),100,35,v=>{tasaVentaAnualPct=v})
bindNumberInput($('#comp-pauta-pantalla'),500000,3000,v=>{pautaMensualPantalla=v})
const agua10Input=$('#comp-agua10')
if(agua10Input){
 agua10Input.checked=false
 agua10Input.addEventListener('change',e=>{
  habilitarAgua10=Boolean(e.target.checked)
  renderBudget()
 })
}
const sendFinBtn=$('#send-finanzas'),copyFinBtn=$('#copy-finanzas'),exportCsvBtn=$('#export-atributos-csv'),feedbackEl=$('#atributos-feedback'),puenteConfEl=$('#puente-confirmacion')
function buildTramoCapasPayload(){
 const ids=[...selected]
 const est=estimateCorridorCapex(ids,{lengthMeters,totemSpacing})
 const ops=estimateCorridorOperations(ids,{lengthMeters:est.lengthMeters,totemSpacing:est.totemSpacing,localesAdheridos,cuotaMensualCam})
 const solar=estimateSolarAutonomy(ids,{lengthMeters:est.lengthMeters,totemSpacing:est.totemSpacing,coverageRatio:solarCoveragePct/100,autonomyHours:solarAutonomyHours})
 const comp=estimateComplementaryRevenues(ids,{lengthMeters:est.lengthMeters,totemSpacing:est.totemSpacing,comisionGaleriaPct,obrasRotativas,precioPromedioObra,tasaVentaAnualPct,pautaMensualPantalla,habilitarAgua10})
 const round2=n=>Math.round((Number(n)||0)*100)/100
 const combinadoIngresosAnuales=round2(ops.ingresosTotalesAnuales+comp.totalComplementarioAnual)
 const combinadoBalanceAnual=round2(combinadoIngresosAnuales-ops.opexAnual)
 const combinadoCoberturaOpexPct=ops.opexAnual>0?Math.round((combinadoIngresosAnuales/ops.opexAnual)*1000)/10:(combinadoIngresosAnuales>0?100:0)
 return {
  v:1,
  actualizadoEn:new Date().toISOString(),
  tramo:{
   longitudM:est.lengthMeters,
   separacionTotemM:est.totemSpacing,
   capas:est.items.map(it=>it.id),
   capasDetalle:est.items.map(it=>({id:it.id,label:it.label,theme:it.theme})),
   fondo:state.background,
   tema:state.theme,
   modo:state.mode,
  },
  parametros:{
   localesAdheridos:ops.localesAdheridos,
   cuotaMensualCam:ops.cuotaMensualCam,
   solarCoveragePct,
   solarAutonomyHours,
   comisionGaleriaPct:comp.comisionGaleriaPct,
   obrasRotativas:comp.obrasRotativas,
   precioPromedioObra:comp.precioPromedioObra,
   tasaVentaAnualPct:comp.tasaVentaAnualPct,
   pautaMensualPantalla:comp.pautaMensualPantalla,
   habilitarAgua10:comp.habilitarAgua10,
  },
  resumen:{
   capexTotal:est.totalCapex,
   capexPorMetro:round2(est.capexPerMeter),
   capexPartidas:est.items.map(it=>({id:it.id,label:it.label,modo:it.modo,cantidad:it.quantity,costoUnitario:it.unitCost,subtotal:it.subtotal})),
   camOpexAnual:ops.opexAnual,
   camOpexMensual:round2(ops.opexAnual/12),
   camIngresosPropiosAnuales:ops.ingresosPropiosAnuales,
   camIngresosPropiosMensuales:round2(ops.ingresosPropiosAnuales/12),
   camAportacionAnual:ops.aportacionCamAnual,
   camAportacionMensual:round2(ops.aportacionCamAnual/12),
   camIngresosTotalesAnuales:ops.ingresosTotalesAnuales,
   camIngresosTotalesMensuales:round2(ops.ingresosTotalesAnuales/12),
   camBalanceAnual:ops.balanceOperativoAnual,
   camBalanceMensual:round2(ops.balanceOperativoAnual/12),
   camCoberturaOpexPct:ops.coberturaOpexPct,
   camCuotaEquilibrioMensual:ops.cuotaEquilibrioMensualPorLocal,
   solarActivo:solar.solarActivo,
   solarDemandaKwhDia:solar.kwhDiaDemanda,
   solarGeneracionKwhDia:solar.kwhDiaGeneracion,
   solarCoberturaPct:solar.coberturaSolarPct,
   solarBancoBateriasKwh:solar.bancoBateriasKwh,
   solarKwpInstalados:solar.kwpInstalados,
   solarAreaM2:solar.areaSolarM2,
   solarVeredicto:solar.veredicto,
   complementariosGaleriaQrAnual:comp.galeriaQrAnual,
   complementariosPantallasAnual:comp.publicidadPantallasAnual,
   complementariosAgua10Anual:comp.agua10Anual,
   complementariosTotalAnual:comp.totalComplementarioAnual,
   complementariosTotalMensual:round2(comp.totalComplementarioAnual/12),
   combinadoIngresosAnuales,
   combinadoIngresosMensuales:round2(combinadoIngresosAnuales/12),
   combinadoBalanceAnual,
   combinadoBalanceMensual:round2(combinadoBalanceAnual/12),
   combinadoCoberturaOpexPct,
  },
  fideicomiso:{
   reglaActiva:ops.reglaFideicomiso||FIDEICOMISO_BENEFICIOS[0]?.regla||'',
   beneficios:FIDEICOMISO_BENEFICIOS.map(b=>({id:b.id,titulo:b.titulo,regla:b.regla,impacto:b.impacto})),
   criteriosBancables:{
    cubiertos:est.nadbank.met,
    total:est.nadbank.total||NADBANK_CRITERIA.length,
    porcentaje:est.nadbank.percent,
    criterios:est.nadbank.checks.map(c=>({id:c.id,label:c.label,detail:c.detail,met:c.met,matched:c.matched.map(labelForId)})),
   },
  },
  notas:'Supuestos paramétricos de estudio desde Por Capas; independientes del modelo base de Finanzas_Lineas.',
 }
}
if(sendFinBtn){
 sendFinBtn.onclick=()=>{
  const payload=buildTramoCapasPayload()
  try{
   localStorage.setItem(PUENTE_CAPAS_KEY,JSON.stringify(payload))
   if(feedbackEl)feedbackEl.textContent='Tramo enviado a Financiero y Reporte.'
   if(puenteConfEl){
    puenteConfEl.hidden=false
    puenteConfEl.innerHTML=`<span><strong>Tramo guardado</strong> (${esc(payload.tramo.capas.length)} capas · ${esc(payload.tramo.longitudM)} m · CAPEX ${esc(formatMxn(payload.resumen.capexTotal))}). Listo para consultar sin alterar el modelo base:</span> <a href="../?seccion=finanzas" target="_top">Abrir Financiero ↗</a> <a href="../?seccion=reporte" target="_top">Abrir Reporte ↗</a>`
   }
  }catch{
   if(feedbackEl)feedbackEl.textContent='No se pudo guardar en este navegador.'
   if(puenteConfEl){
    puenteConfEl.hidden=false
    puenteConfEl.textContent='No se pudo escribir en localStorage (navegador en modo privado o almacenamiento bloqueado).'
   }
  }
 }
}
if(copyFinBtn){
 copyFinBtn.onclick=async()=>{
  if(!lastBudgetEst||!lastOpsEst)return
  const summary=[
   `Amalaya por capas — Resumen paramétrico (${lastOpsEst.lengthMeters} m, tótem c/${lastOpsEst.totemSpacing} m)`,
   `Capas activas: ${lastOpsEst.matrizAtributos.length} | Locales adheridos: ${lastOpsEst.localesAdheridos} | Cuota CAM: ${formatMxn(lastOpsEst.cuotaMensualCam)}/mes`,
   `CAPEX estudio: ${formatMxn(lastBudgetEst.totalCapex)} (${formatMxn(lastBudgetEst.capexPerMeter)}/m) | NADBank: ${lastBudgetEst.nadbank.met}/${lastBudgetEst.nadbank.total}`,
   `OPEX CAM anual: ${formatMxn(lastOpsEst.opexAnual)} | Ingresos propios: ${formatMxn(lastOpsEst.ingresosPropiosAnuales)} | Balance operativo: ${formatMxn(lastOpsEst.balanceOperativoAnual)} (${lastOpsEst.coberturaOpexPct}% cobertura)`,
   `Cuota de equilibrio tras ingresos propios: ${formatMxn(lastOpsEst.cuotaEquilibrioMensualPorLocal)}/mes por local`,
   lastSolarEst?`Autonomía solar: demanda ${formatDec(lastSolarEst.kwhDiaDemanda)} kWh/d vs generación ${formatDec(lastSolarEst.kwhDiaGeneracion)} kWh/d (${lastSolarEst.coberturaSolarPct}% · ${lastSolarEst.veredicto} · baterías ${formatDec(lastSolarEst.bancoBateriasKwh)} kWh)`:'',
   lastCompEst?`Ingresos complementarios: ${formatMxn(lastCompEst.totalComplementarioAnual)}/año (acumulado CAM: ${formatMxn(lastOpsEst.ingresosTotalesAnuales+lastCompEst.totalComplementarioAnual)}/año)`:'',
   `Regla Fideicomiso PAC: ${lastOpsEst.reglaFideicomiso}`,
  ].filter(Boolean).join('\n')
  try{
   if(navigator.clipboard?.writeText){
    await navigator.clipboard.writeText(summary)
    if(feedbackEl)feedbackEl.textContent='Resumen copiado.'
   }else if(feedbackEl){feedbackEl.textContent='Portapapeles no disponible.'}
  }catch{
   if(feedbackEl)feedbackEl.textContent='No se pudo copiar; usa Exportar CSV.'
  }
 }
}
if(exportCsvBtn){
 exportCsvBtn.onclick=()=>{
  if(!lastOpsEst)return
  const headers=['Capa','CAPEX_MXN','OPEX_Anual_MXN','Ingreso_Propio_Anual_MXN','Responsable','Dependencia','Estado','Métrica / Evidencia (Lámina 14)']
  const rows=lastOpsEst.matrizAtributos.map(r=>[r.label,r.capexSubtotal,r.opexAnual,r.ingresoAnual,r.responsable,r.dependencia,r.estado,`${r.metricaKpi} · Evidencia: ${r.evidenciaRequerida}`])
  const csv='\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'})
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url
  a.download='amalaya-capas-atributos-cam.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
  if(feedbackEl)feedbackEl.textContent='CSV descargado.'
 }
}
