import {THEMES,LAYERS,sequence,decode,encode,estimateCorridorCapex} from './model.js?v=marca-4'
import {scene} from './scene.js?v=marca-3'
const $=s=>document.querySelector(s)
const fmtMxn=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0})
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const formatMxn=n=>Number.isFinite(n)?`${fmtMxn.format(Math.round(n))} MXN`:'—'
const labelForId=id=>LAYERS.find(l=>l.id===id)?.label||id
if(new URLSearchParams(location.search).get('integrado')==='1')document.body.classList.add('capas-integrado')
let state=decode(location.hash),selected=new Set(state.layers),comparing=false,step=0,lengthMeters=200,totemSpacing=50
$('#scene').innerHTML=scene()
$('#themes').innerHTML=THEMES.map(t=>`<button data-theme="${t.id}" aria-pressed="false">${t.label}</button>`).join('')+'<button data-theme="todo" aria-pressed="false">Todo el proyecto</button>'
$('#controls').innerHTML=THEMES.map(t=>`<details class="layer-group" data-group="${t.id}" open><summary>${t.label}</summary>${LAYERS.filter(l=>l.theme===t.id).map(l=>`<label class="layer-row"><input type="checkbox" value="${l.id}" aria-label="${l.label}"><span>${l.label}</span><small>${String(LAYERS.indexOf(l)+1).padStart(2,'0')}</small></label>`).join('')}</details>`).join('')
const list=()=>sequence(state.theme,state.mode)
function persist(){state.layers=[...selected];history.replaceState(null,'','#'+encode(state))}
function render(note=null){
 const shown=comparing||state.background==='foto'?new Set():selected
 document.querySelectorAll('[data-layer]').forEach(g=>g.toggleAttribute('hidden',!shown.has(g.dataset.layer)))
 document.querySelectorAll('#scene [data-background]').forEach(g=>g.toggleAttribute('hidden',g.dataset.background!==state.background))
 document.querySelectorAll('input[type=checkbox]').forEach(c=>c.checked=selected.has(c.value))
 document.querySelectorAll('button[data-theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===state.theme))
 document.querySelectorAll('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===state.mode))
 document.querySelectorAll('button[data-background]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.background===state.background))
 $('#compare').setAttribute('aria-pressed',comparing);$('#compare').textContent=comparing?'Regresar a mi propuesta':'Comparar base'
 $('#count').textContent=`${shown.size} ${shown.size===1?'capa':'capas'} visibles`
 $('#selected').textContent=`${selected.size} / ${LAYERS.length}`
 document.querySelectorAll('[data-guide]').forEach(g=>g.toggleAttribute('hidden',state.background==='foto'||(g.dataset.guide==='actual'&&shown.has('piso'))||(g.dataset.guide==='propuesta'&&!shown.has('piso'))));
 document.querySelectorAll('[data-road-object]').forEach(g=>g.setAttribute('transform',`translate(0 ${shown.has('piso')?0:13})`));
 $('#scene-label').textContent=state.background==='foto'?'Foto de referencia · Obregón, frente 21':'Corte transversal · interpretación sin escala'
 const seq=list(),isPrefix=selected.size===step&&seq.slice(0,step).every(id=>selected.has(id))
 $('#prev').disabled=selected.size===0
 $('#next').disabled=isPrefix&&step===seq.length
 $('#step-count').textContent=state.background==='foto'?'Referencia fotográfica':comparing?'Comparación temporal':isPrefix?`Paso ${step} de ${seq.length}`:'Combinación libre'
 $('#step-title').textContent=state.background==='foto'?'Referencia del tramo':comparing?'El corte base, sin propuestas':!selected.size?'La calle antes de sumar propuestas':note?.label|| (isPrefix?LAYERS.find(x=>x.id===seq[step-1])?.label:'Tu combinación de capas')
 $('#step-note').textContent=state.background==='foto'?'Foto P10, frente 21 de Obregón. Fecha de captura no confirmada. Tu selección se conserva al regresar al corte dibujado.':comparing?'Tu selección se conserva. Pulsa «Regresar a mi propuesta» para recuperarla.':note?.note||(!selected.size?'Sección transversal de estudio, dibujada desde cero. Alturas y anchos aproximados. Usa Siguiente para agregar una mejora.':isPrefix?LAYERS.find(x=>x.id===seq[step-1])?.note:'Puedes activar o retirar cualquier elemento. Las capas son propuestas conceptuales, no obra autorizada.')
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
$('#original').onclick=()=>{state.background='croquis';applyStep(0)}
$('#compare').onclick=()=>{comparing=!comparing;state.background='croquis';render()}
$('#all').onclick=()=>{state.theme='todo';openGroup();applyStep(LAYERS.length)}
$('#expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('.viewer').requestFullscreen()}catch{$('#notice').textContent='Este navegador no permite pantalla completa. Puedes ampliar la página con los controles del navegador.'}}
$('#share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#notice').textContent='Liga copiada. Conserva tu fondo, recorrido y capas.'}catch{$('#notice').textContent='La barra de direcciones ya contiene tu vista. Copia esa liga para compartirla.'}}
$('#print').onclick=()=>window.print()
$('#scene').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();$('#next').click()}if(e.key==='ArrowLeft'){e.preventDefault();$('#prev').click()}})
window.addEventListener('hashchange',()=>{state=decode(location.hash);selected=new Set(state.layers);step=0;comparing=false;openGroup();render()})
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
