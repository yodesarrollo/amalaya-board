// First run: node scripts/generar-vista-ligera.mjs --atribucion /tmp/atribucion.json
// Then: node scripts/auditar-lod-c18.mjs /tmp/atribucion.json /tmp/c18-ligero.json
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { fachada } from '../public/levantamiento/fabrica-fachadas.js';
import { expandFacePages } from '../public/levantamiento/delta-caras-v1.js';
import { CUADRA_DETAILS } from '../public/levantamiento/cuadra-detail-data.js';

const [attributionPath, reportPath] = process.argv.slice(2);
if (!attributionPath || !reportPath) throw Error('Indica archivo de atribución y ruta del informe');
const root = 'public/levantamiento/';
const meta = JSON.parse(await readFile(root + 'modelo-ligero.json'));
const bytes = await readFile(root + 'modelo-ligero.bin');
const { version, spans, plans } = JSON.parse(await readFile(attributionPath));
const serials = JSON.parse(await readFile(root + 'identificadores-provisionales.json')).numbers;
const buildings = CUADRA_DETAILS.filter(item => item.block === 'C18').flatMap(item => item.buildings);
const ids = new Set(buildings.map(b => b.id));
const sha256 = createHash('sha256').update(bytes).digest('hex');
assert.equal(version, sha256.slice(0, 12));
assert.equal(meta.version, version);
assert.equal(ids.size, 21);

const globalGzip = gzipSync(bytes).length;
const spansC18 = spans.filter(s => ids.has(s.id));
function measure(selected) {
  const own = [], rest = [], byPart = {};
  let offset = 0;
  for (const s of selected) {
    const start = s.first * 20, end = (s.first + s.count) * 20;
    assert(start >= offset && end <= meta.actualTriangles * 20);
    rest.push(bytes.subarray(offset, start));
    own.push(bytes.subarray(start, end));
    byPart[s.part] = (byPart[s.part] ?? 0) + s.count;
    offset = end;
  }
  assert(own.length > 0);
  rest.push(bytes.subarray(offset));
  const payload = Buffer.concat(own);
  const gzipWithout = gzipSync(Buffer.concat(rest)).length;
  return { triangulos: payload.length / 20, bytes: payload.length, gzipAislado: gzipSync(payload).length,
    gzipMundoSinGrupo: gzipWithout, aporteMarginalGzip: globalGzip - gzipWithout, triangulosPorMalla: byPart };
}
// A position-based check on the distributed binary. Each rooftop box keeps its
// upper face and four sides after encoding on the 5 cm grid.
function roofEquipment(building, selected) {
  return (building.roofDetails ?? []).map(detail => {
    const counts = { arriba:0, oeste:0, este:0, norte:0, sur:0 };
    const tolerance = meta.scale / 2 + 1e-4;
    const near = (value, expected) => Math.abs(value - expected) <= tolerance;
    for (const span of selected) {
      for (let index = span.first; index < span.first + span.count; index++) {
        const vertices = Array.from({length:3}, (_,vertex) =>
          [0,1,2].map(axis => bytes.readInt16LE(index*20 + vertex*6 + axis*2) * meta.scale));
        const {x,z,w,d,h} = detail, bottom = building.height, top = bottom + h;
        if (!vertices.every(([vx,vy,vz]) => near(Math.abs(vx-x),w/2) &&
            near(Math.abs(vz-z),d/2) && (near(vy,bottom) || near(vy,top)))) continue;
        for (const [plane,axis,value] of [['arriba',1,top],['oeste',0,x-w/2],['este',0,x+w/2],
                                          ['norte',2,z-d/2],['sur',2,z+d/2]]) {
          if (vertices.every(v => near(v[axis],value))) counts[plane]++;
        }
      }
    }
    for (const [plane,count] of Object.entries(counts)) {
      assert.equal(count, 2, building.id + ': equipo en ' + detail.x + ',' + detail.z + ', ' + plane);
    }
    return {x:detail.x, z:detail.z, triangulosPorPlano:counts};
  });
}

// The trim keeps its exterior surface. Only the reverse rectangles buried in
// the (solid typological) wall are removed. Check the released grid, independently
// of how the exporter groups or names those faces.
function trimFaces(building, selected) {
  const points = plans[building.id];
  const signed = points.reduce((sum,p,i) => {
    const q=points[(i+1)%points.length];
    return sum+p[0]*q[1]-q[0]*p[1];
  },0);
  const reports=[];
  for (const face of building.facades.filter(f => f.tipo && !f.liteExact)) {
    const a=points[face.edge], b=points[(face.edge+1)%points.length];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]), ux=(b[0]-a[0])/length, uz=(b[1]-a[1])/length;
    for (const band of fachada(points,face.edge,building.height,face.tipo,face).bands) {
      const back=.02-band.d/2, front=.02+band.d/2;
      if (back>-.05 || back<-.17 || length*band.h<1 || band.y+band.h/2>building.height) continue;
      const y0=.05+band.y-band.h/2, y1=.05+band.y+band.h/2;
      const counts=[0,0];
      for (const span of selected) {
        for (let i=span.first;i<span.first+span.count;i++) {
          const verts=Array.from({length:3},(_,j)=>{
            const [x,y,z]=[0,1,2].map(k=>bytes.readInt16LE(i*20+j*6+k*2)*meta.scale);
            return {u:(x-a[0])*ux+(z-a[1])*uz,
              d:Math.sign(signed)*((x-a[0])*uz-(z-a[1])*ux), y};
          });
          const onBand=verts.every(v => v.u>=-.036 && v.u<=length+.036 &&
              Math.min(Math.abs(v.y-y0),Math.abs(v.y-y1))<.026) &&
              Math.max(...verts.map(v=>v.y))-Math.min(...verts.map(v=>v.y))>.10;
          if (!onBand) continue;
          for (const [side,offset] of [back,front].entries()) {
            if (verts.every(v=>Math.abs(v.d-offset)<.036)) counts[side]++;
          }
        }
      }
      assert.deepEqual(counts,[0,2],building.id+' / arista '+face.edge+': trasdós oculto y frente conservado');
      reports.push({arista:face.edge, planoTraseroM:back, planoFrontalM:front,
        triangulosTraseros:counts[0],triangulosFrontales:counts[1]});
    }
  }
  return reports;
}

const rows = buildings.map(b => {
  const selected = spansC18.filter(s => s.id === b.id);
  return {numero:serials[b.id], id:b.id, ...measure(selected), equipos:roofEquipment(b, selected),
    remates:trimFaces(b, selected)};
}).sort((a,b) => a.numero - b.numero);
assert.equal(rows.reduce((n, row) => n + row.equipos.length, 0), 12);
assert.deepEqual(rows.map(r => r.numero), Array.from({length:21},(_,i)=>119+i));
const total = measure(spansC18);
assert.equal(rows.reduce((acc, r) => acc + r.triangulos, 0), total.triangulos);
const factoryCount = CUADRA_DETAILS.flatMap(item => item.buildings).filter(b => b.fabrica).length;
const ceiling = Math.min(1350000, Math.max(1000000, 846000 + 3500 * factoryCount));
const gzipCeiling = Math.min(450000, Math.max(325000, 277000 + 1250 * factoryCount));
const mobile = await readFile('public/' + meta.mobile.url.split('?')[0]);
const mobileSha = createHash('sha256').update(mobile).digest('hex');
const mobileGzip = gzipSync(mobile).length;
assert.equal(mobileSha, meta.mobile.sha256);
assert.equal(Buffer.compare(expandFacePages(mobile, meta.triangles, meta.mobile.pages), bytes), 0);
assert(mobile.length < ceiling && mobileGzip < gzipCeiling);
const report = { version, sha256, node:process.version, zlib:process.versions.zlib,
  metodo: 'El generador canónico verifica igualdad byte a byte con el archivo distribuido y registra el propietario de cada intervalo. Se conservan orden de caras, paleta y registros de 20 B. El aporte marginal es gzip del mundo menos gzip del mismo flujo sin esos registros. Gzip aislado incluye su propia cabecera. Los aportes gzip individuales no son aditivos. El límite contractual se aplica al mundo entero.',
  mundo:{triangulos:meta.triangles, triangulosActuales:meta.actualTriangles, bytesCanonico:bytes.length, gzipCanonico:globalGzip, edificiosFabrica:factoryCount,
    transferencia:{sha256:mobileSha, bytes:mobile.length, limite:ceiling, margen:ceiling-mobile.length,
      gzip:mobileGzip, limiteGzip:gzipCeiling, margenGzip:gzipCeiling-mobileGzip}},
  c18:total, edificios:rows };
await writeFile(reportPath, JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({mundo:report.mundo, c18:{triangulos:total.triangulos,bytes:total.bytes,gzipAislado:total.gzipAislado,aporteMarginalGzip:total.aporteMarginalGzip}}));
