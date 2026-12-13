import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const hash=s=>createHash('sha256').update(s).digest('hex');
const contextGuard='i.id===gm||i.id===Sm';
const restoredContextGuard='!shouldBuildOsmContextMass(i.id)';
const sectorAnchor='applyPlanRoundRefinement(Ng,Hg,{Box3:Jn,Vector3:U,Shape:da,Mesh:J});';
const sectorCall='ensureViewerSector(Ng,{Shape:da,Mesh:J,createProceduralMaterial:Q,osmContext:l});';
const boardStart='function cv(){if(!P_)return;let e=P_';
const boardStartNew='function cv(){if(!P_)return;let boardPrevious=$.position.clone();let e=P_';
const boardEnd='La referencia Street View abre fuera del modelo.`),Tv()}function lv';
const boardEndNew='La referencia Street View abre fuera del modelo.`),enterBoardPoint({camera:$,character:Ug,point:t,previous:boardPrevious,yaw:E_,mode:k_,colliders:Hg,bounds:H_,notify:xv}),Tv()}function lv';
const sectorImport=h=>'\nimport { ensureViewerSector, enterBoardPoint, shouldBuildOsmContextMass, hasBlockWalkEntry, applyBlockWalkEntry, c33StationStatus } from "../../sector-visor.js?v='+h.slice(0,12)+'";\n';
// Start at the existing H02 photo anchor only after the public scene has assembled its colliders.
const worldReady='window.dispatchEvent(new Event("amalaya:world-ready"));';
export const C04_WALK_START={id:'H02',name:'Cuadra 06 · bulevar Miguel Hidalgo',lat:29.075781,lon:-110.957122,headingDegrees:170,captureDate:'diciembre de 2023'};
export const C11_WALK_START={id:'D1-12',name:'Edificio 89 · Bavispe',lat:29.0740423,lon:-110.9557832,headingDegrees:0,captureDate:'diciembre de 2023'};
const c04Query='new URLSearchParams(location.search).get("cuadra")==="C04"';
const c04Init=`if(${c04Query}){let entry=${JSON.stringify(C04_WALK_START)},previous=$.position.clone();yv("walk",!1,!0);uv(entry);enterBoardPoint({camera:$,character:Ug,point:$u(entry),previous,yaw:E_,mode:k_,colliders:Hg,bounds:H_,notify:xv});if(mg(location.search).cleanView)document.body.classList.add("clean-inspection");Sv(!1);Tv()}`;
const prevBlockInit='applyBlockWalkEntry(location.search,{camera:$,character:Ug,colliders:Hg,bounds:H_,notify:xv,setMode:yv,setAnchor:uv,toLocal:$u,setYaw:v=>v===undefined?E_:(E_=v),setPitch:v=>D_=v,setStarted:()=>O_=!0,clearKeys:()=>Vg.clear(),expandBoundsZ:z=>H_.maxZ=Math.max(H_.maxZ,z),dismissIntro:()=>document.getElementById("intro").classList.add("is-dismissed"),applyClean:()=>{if(mg(location.search).cleanView)document.body.classList.add("clean-inspection")},finish:()=>{Sv(!1);Tv()},degToRad:Et.degToRad});';
const blockInit='applyBlockWalkEntry(location.search,{camera:$,character:Ug,colliders:Hg,bounds:H_,notify:xv,setMode:yv,setAnchor:uv,toLocal:$u,setYaw:v=>v===undefined?E_:(E_=v),setPitch:v=>D_=v,setStarted:()=>O_=!0,clearKeys:()=>Vg.clear(),expandBoundsZ:z=>H_.maxZ=Math.max(H_.maxZ,z),expandRouteBounds:pts=>U_(pts),eyeHeight:()=>_v(),dismissIntro:()=>document.getElementById("intro").classList.add("is-dismissed"),applyClean:()=>{if(mg(location.search).cleanView)document.body.classList.add("clean-inspection")},finish:()=>{Sv(!1);Tv()},degToRad:Et.degToRad});';
const stationUpdate='r_.textContent!==g&&(r_.textContent=g)';
const c14StationUpdate='g=r_.dataset.c14Camera||g;'+stationUpdate;
const blockStationUpdate='g=c33StationStatus(i,r_.dataset.c14Camera||g);'+stationUpdate;
const c17Query='new URLSearchParams(location.search).get("cuadra")==="C17"';
const startDraw='}),Ev()}if(kv(),';
const startC17Draw=`}),${c17Query}?window.addEventListener("amalaya:world-ready",Ev,{once:true}):Ev()}if(kv(),`;
const c29Entry='resolveC29WalkEntry(location.search)';
const c29Init=`{const entry=${c29Entry};if(entry){const previous=$.position.clone();yv("walk",!1,!0);uv(entry);enterBoardPoint({camera:$,character:Ug,point:$u(entry),previous,yaw:E_,mode:k_,colliders:Hg,bounds:H_,notify:xv});document.body.dataset.walkBuilding=entry.id;if(mg(location.search).cleanView)document.body.classList.add("clean-inspection");Sv(!1);Tv()}}`;
// These block links keep the embedded renderer budget and the touch controls.
const touchWalk='Ig||!Fg&&mg(window.location.search).cleanView';
const touchC04=`Ig||(!Fg||${c04Query})&&mg(window.location.search).cleanView`;
const touchC29=`Ig||(!Fg||${c04Query}||${c29Entry})&&mg(window.location.search).cleanView`;
const touchBlocks=`Ig||(!Fg||${c04Query}||hasBlockWalkEntry(location.search))&&mg(window.location.search).cleanView`;
 export function removeViewerSectorHook(source){
 const m=source.match(/\nimport \{ ensureViewerSector(?:, enterBoardPoint)?(?:, shouldBuildOsmContextMass)?(?:, resolveC29WalkEntry)?(?:, hasBlockWalkEntry, applyBlockWalkEntry)?(?:, c33StationStatus)? \} from "\.\.\/\.\.\/sector-visor\.js\?v=[a-f0-9]{12}";\n$/);
 if(!m)return source;
 source=source.slice(0,-m[0].length).replace(startC17Draw,startDraw).replace(blockStationUpdate,stationUpdate).replace(c14StationUpdate,stationUpdate).replace(restoredContextGuard,contextGuard).replace(c04Init+blockInit+worldReady,worldReady).replace(c04Init+prevBlockInit+worldReady,worldReady).replace(c04Init+c29Init+worldReady,worldReady).replace(c04Init+worldReady,worldReady)
  .replace(touchBlocks,touchWalk).replace(touchC29,touchWalk).replace(touchC04,touchWalk);
 if(source.includes('enterBoardPoint({')){if(source.split(boardStartNew).length!==2||source.split(boardEndNew).length!==2)throw Error('Viewer board: unknown hook');source=source.replace(boardStartNew,boardStart).replace(boardEndNew,boardEnd)}
 if(source.split(sectorCall+sectorAnchor).length!==2)throw Error('Viewer sector: unknown hook');
 return source.replace(sectorCall+sectorAnchor,sectorAnchor);
}
export function refineViewerSector(input,moduleHash){
 const base=removeViewerSectorHook(input);
 if(!/^(?:[a-f0-9]{12}|[a-f0-9]{64})$/.test(moduleHash)||[contextGuard,sectorAnchor,boardStart,boardEnd,worldReady,touchWalk,stationUpdate,startDraw].some(anchor=>base.split(anchor).length!==2))throw Error('Viewer sector: invalid baseline');
 return base.replace(startDraw,startC17Draw).replace(stationUpdate,blockStationUpdate).replace(contextGuard,restoredContextGuard).replace(sectorAnchor,sectorCall+sectorAnchor).replace(boardStart,boardStartNew).replace(boardEnd,boardEndNew).replace(worldReady,c04Init+blockInit+worldReady).replace(touchWalk,touchBlocks)+sectorImport(moduleHash);
}
const changes=[
 ['Ig&&(Ug=new Eg(Ng,$,Hg)', 'installWalkingNavigation(Eg,{colliders:Hg,bounds:H_,notify:xv});Ig&&(Ug=new Eg(Ng,$,Hg)'],
 ['mv().then(()=>{Fg&&window.parent', 'mv().then(()=>{window.dispatchEvent(new Event("amalaya:world-ready"));Fg&&window.parent'],
 ['console.warn(`No se pudo cargar la capa OSM; se conserva el pavimento provisional.`,e)', 'window.dispatchEvent(new Event("amalaya:world-error"));console.warn(`No se pudo cargar la capa OSM; se conserva el pavimento provisional.`,e)'],
 ['}),window.parent.postMessage({type:`amalaya:ready`},location.origin)}export{sd as t};', '}),window.parent.postMessage({type:`amalaya:boot`},location.origin)}export{sd as t};'],
];
export function removeNavigationHook(source) {
 source=removeViewerSectorHook(source);
 if(!source.includes('import { installWalkingNavigation }'))return source;
 const match=source.match(/\nimport \{ installWalkingNavigation \} from "\.\.\/\.\.\/walk-navigation\.js\?v=[a-f0-9]{12}";\n$/);
 if(!match)throw Error('Navigation: unknown import');
 source=source.slice(0,-match[0].length);
 for(const [before,after] of changes){if(source.split(after).length!==2)throw Error('Navigation: unknown hook');source=source.replace(after,before);}
 return source;
}
export function refineNavigation(input,moduleHash){
 const sectorHash=input.match(/sector-visor\.js\?v=([a-f0-9]{12})/)?.[1];const base=removeNavigationHook(input);let source=base;
 for(const [before,after] of changes){if(source.split(before).length!==2)throw Error('Navigation: missing unique anchor');source=source.replace(before,after);}
 source+='\nimport { installWalkingNavigation } from "../../walk-navigation.js?v='+moduleHash.slice(0,12)+'";\n';
 if(sectorHash)source=refineViewerSector(source,sectorHash);
 if(removeNavigationHook(source)!==base)throw Error('Navigation: baseline not preserved');return source;
}
async function versionImports(path, children) {
 let source=await readFile(path,'utf8');
 for (const child of children) {
  const digest=hash(await readFile('public/levantamiento/'+child)).slice(0,12);
  const pattern=new RegExp(child.replaceAll('.', '\\.')+'(?:\\?v=[a-f0-9]{12})?');
  if(!pattern.test(source))throw Error('Missing import '+child+' in '+path);
  source=source.replace(pattern,child+'?v='+digest);
 }
 await writeFile(path,source);
}
export async function prepareNavigation(){
 const dir='public/levantamiento/';
 await versionImports(dir+'c18-terreno.js',['sheet-plan-data.js']);
 await versionImports(dir+'sector-visor.js',['c18-caminata.js','c18-evidencia.js','c18-terreno.js','luz-calle.js']);
 await versionImports(dir+'modelo-completo.js',['c18-caminata.js','c18-evidencia.js']);
 await versionImports('public/modelo-completo.html',['modelo-completo.js']);
 const path='public/levantamiento/visor/assets/index-RoPA5goG.js';
 const navigation=refineNavigation(await readFile(path,'utf8'),hash(await readFile('public/levantamiento/walk-navigation.js')));
 const source=refineViewerSector(navigation,hash(await readFile('public/levantamiento/sector-visor.js')));
 await writeFile(path,source);
 const htmlPath='public/levantamiento/visor/index.html';let html=await readFile(htmlPath,'utf8');
 html=html.replace(/index-RoPA5goG\.js\?v=[a-f0-9]{12}/g,'index-RoPA5goG.js?v='+hash(source).slice(0,12));
 html=html.replace(/visor-loader\.js\?v=[a-zA-Z0-9]+/g,'visor-loader.js?v='+hash(await readFile('public/levantamiento/visor-loader.js')).slice(0,12));
 await writeFile(htmlPath,html);
 await writeFile('src/caminata-version.js',"// Generated by preparar-navegacion.mjs.\nexport const VERSION_CAMINATA = '"+hash(source+await readFile('public/levantamiento/visor-loader.js','utf8')).slice(0,12)+"'\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await prepareNavigation();
