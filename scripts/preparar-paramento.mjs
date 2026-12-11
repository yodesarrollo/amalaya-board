import {readFile,writeFile} from 'node:fs/promises';
import {sheetHash} from './preparar-lamina.mjs';
const root='public/levantamiento';
// The block packet is a separate browser module; invalidate it before hashing
// the parent module so visitors do not keep an older C02 reconstruction.
let details=await readFile(root+'/cuadra-detail-data.js','utf8');
details=details.replace(/cuadra-c02-aproximada\.js(?:\?v=[a-f0-9]{12})?/,'cuadra-c02-aproximada.js?v='+sheetHash(await readFile(root+'/cuadra-c02-aproximada.js')).slice(0,12));
details=details.replace(/bloque1-serdan-20261026\.js(?:\?v=[a-f0-9]{12})?/,'bloque1-serdan-20261026.js?v='+sheetHash(await readFile(root+'/bloque1-serdan-20261026.js')).slice(0,12));
details=details.replace(/c31-67-69-data\.js(?:\?v=[a-f0-9]{12})?/,'c31-67-69-data.js?v='+sheetHash(await readFile(root+'/c31-67-69-data.js')).slice(0,12));
// Every per-building packet (c10-84-data.js, c11-89-data.js, …) is invalidated by
// its own content hash, so a new building never needs another list edit here.
// Shared facade factory: version it inside each packet first, so a factory change
// also changes the packet hash and therefore the import chain above it.
const factoryVersion='fabrica-fachadas.js?v='+sheetHash(await readFile(root+'/fabrica-fachadas.js')).slice(0,12);
for(const file of new Set([...details.matchAll(/'\.\/(c\d{2}-\d{2,3}-data\.js)/g)].map(m=>m[1]))){
 const packet=await readFile(root+'/'+file,'utf8'),versioned=packet.replace(/'\.\/fabrica-fachadas\.js(?:\?v=[a-f0-9]{12})?'/g,"'./"+factoryVersion+"'");
 if(versioned!==packet)await writeFile(root+'/'+file,versioned);
}
const packetKeys=new Map();
for(const file of new Set([...details.matchAll(/'\.\/(c\d{2}-\d{2,3}-data\.js)/g)].map(m=>m[1]))){
 const key=file+'?v='+sheetHash(await readFile(root+'/'+file)).slice(0,12);
 packetKeys.set(file,key);
 const pattern=new RegExp(file.replaceAll('.','\\.')+'(?:\\?v=[a-f0-9]{12})?');
 details=details.replace(pattern,key);
}
await writeFile(root+'/cuadra-detail-data.js',details);
// The lightweight viewer and walking sector also consume the C06 review stations.
for(const consumer of ['modelo-completo.js','sector-visor.js']){
 const path=root+'/'+consumer,source=await readFile(path,'utf8');
 const versioned=source.replace(/(c\d{2}-\d{2,3}-data\.js)(?:\?v=[a-f0-9]{12})?/g,(reference,file)=>packetKeys.get(file)||reference);
 if(versioned!==source)await writeFile(path,versioned);
}
const modelPage='public/modelo-completo.html',html=await readFile(modelPage,'utf8');
const modelKey='modelo-completo.js?v='+sheetHash(await readFile(root+'/modelo-completo.js')).slice(0,12);
await writeFile(modelPage,html.replace(/modelo-completo\.js\?v=[a-f0-9]{12}/,modelKey));
let c25Facade=await readFile(root+'/fachadas-c25.js','utf8');
c25Facade=c25Facade.replace(/rotulos-c25\.js(?:\?v=[a-f0-9]{12})?/,'rotulos-c25.js?v='+sheetHash(await readFile(root+'/rotulos-c25.js')).slice(0,12));
await writeFile(root+'/fachadas-c25.js',c25Facade);
let runtime=await readFile(root+'/paramento-refinement.js','utf8');
for(const file of ['paramento-data.js','paramento-sidewalks.js','cuadra-detail-data.js','obregon-aproximado-data.js','fabrica-fachadas.js','c21-42-crown.js','c23-47-fachada.js','c24-64-data.js','c24-65-data.js','c26-56-refinement.js','c32-extras.js','fachadas-c25.js','ocultacion-58.js'])runtime=runtime.replace(new RegExp(file.replaceAll('.','\\.')+'(?:\\?v=[a-f0-9]{12})?'),file+'?v='+sheetHash(await readFile(root+'/'+file)).slice(0,12));
await writeFile(root+'/paramento-refinement.js',runtime);
let sheet=await readFile(root+'/sheet-plan-refinement.js','utf8');
sheet=sheet.replace(/sheet-plan-data\.js(?:\?v=[a-f0-9]{12})?/,'sheet-plan-data.js?v='+sheetHash(await readFile(root+'/sheet-plan-data.js')).slice(0,12));
sheet=sheet.replace(/paramento-refinement\.js(?:\?v=[a-f0-9]{12})?/,'paramento-refinement.js?v='+sheetHash(runtime).slice(0,12));
await writeFile(root+'/sheet-plan-refinement.js',sheet);
await import('./preparar-ajuste-visual.mjs');

// Invalidate the iframe HTML as well as its nested model modules.
const {prepareNavigation}=await import('./preparar-navegacion.mjs');
await prepareNavigation();
