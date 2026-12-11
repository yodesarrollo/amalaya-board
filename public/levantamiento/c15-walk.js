// Local metres X east, Z south. Ground viewpoints are from the C15 camera sheet.
// Headings centre each selected facade rather than the full block.
const common = 'Estimado: altura de 4,0 ± 0,7 m, vanos y acabados de fachada por tipología.';
const entries = new Map([
  ['D2-21', {number:112, street:'Felipe Salido y Juan Álvarez', camera:'esquina-noroeste', x:1.4, z:172.2, heading:136,
    note:'Observado en aérea: cuatro cubiertas y jardín. Hipótesis: función del equipo en la cubierta rosada.'}],
  ['D2-22', {number:113, street:'Felipe Salido', camera:'felipe-salido', x:30, z:171.4, heading:180,
    note:'Observado en aérea: dos cubiertas y franja ajardinada. Hipótesis: función de tres equipos.'}],
  ['D2-23', {number:114, street:'Garmendia', camera:'garmendia', x:50.6, z:196, heading:320,
    note:'Observado en aérea: cubierta y patio abierto. Hipótesis: uso del ala norte y naturaleza de la mancha oscura del patio.'}],
  ['D2-24', {number:115, street:'Juan Álvarez', camera:'juan-alvarez', x:1.4, z:206, heading:45,
    note:'Observado en aérea: cubierta detrás del jardín y seis equipos. Hipótesis: función de los equipos.'}],
]);

export function c15Entry(id) {
  const entry = entries.get(id);
  return entry ? {...entry, id, description:entry.note+' '+common} : null;
}

export function c15WalkLink(block,id) {
  if (!entries.has(id) && block !== 'C15') return null;
  const query = new URLSearchParams({cuadra:'C15'});
  if (entries.has(id)) query.set('edificio',id);
  query.set('movement','walk');
  query.set('clean','1');
  query.set('embed','1');
  return 'levantamiento/visor/?'+query;
}

export function startC15Walk(query,enter) {
  if (query.get('cuadra') !== 'C15') return;
  const id = query.get('edificio') || 'D2-22';
  const entry = c15Entry(id);
  if (!entry) return;
  enter(entry);
  const detail = document.createElement('details');
  detail.id = 'c15-walk-detail';
  detail.style.cssText = 'position:fixed;z-index:5;top:max(8px,env(safe-area-inset-top));left:8px;max-width:min(28em,calc(100% - 16px));box-sizing:border-box;background:#17262ded;color:white;border-radius:8px;padding:8px 12px;font:14px/1.4 system-ui';
  const title = document.createElement('summary');
  title.textContent = entry.number+' / '+id+' · '+entry.street;
  const text = document.createElement('p');
  text.textContent = entry.description;
  detail.append(title,text);
  document.body.append(detail);
}
