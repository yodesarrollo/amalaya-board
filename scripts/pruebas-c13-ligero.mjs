// M8-43: inspect the street-facing ornament in the exported phone binary.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createDepthFrame, drawDepthFrame} from '../public/levantamiento/depth-raster.js';

const root = 'public/levantamiento/';
const meta = JSON.parse(await readFile(root + 'modelo-ligero.json'));
const bytes = await readFile(root + 'modelo-ligero.bin');
const triangles = [];
for (let face = 0; face < meta.actualTriangles; face++) {
  const offset = face * 20;
  const vertices = [0, 1, 2].map(i => [0, 1, 2].map(j =>
    bytes.readInt16LE(offset + i * 6 + j * 2) * meta.scale));
  triangles.push([...vertices, meta.palette[bytes.readUInt16LE(offset + 18)]]);
}

// Orthographic elevations clipped to the frontage, including the recess and cerco toward Rosales.
// These controlled sections complement street-camera screenshots with occluders.
const width = 440, height = 956;
function elevation(a, b, sign, span, depth=[-.50,.55]) {
  const mid = a.map((v,i) => (v + b[i]) / 2);
  const dx = b[0]-a[0], dz = b[1]-a[1], length = Math.hypot(dx, dz);
  const nx = -sign*dz/length, nz = sign*dx/length;
  function local([x,y,z]) {
    return [(x-mid[0])*nz-(z-mid[1])*nx, y, (x-mid[0])*nx+(z-mid[1])*nz];
  }
  const selected = triangles.filter(t => t.slice(0,3).map(local).every(([x,y,z]) =>
    Math.abs(x) < length/2+.8 && y>.025 && y<7 && z>depth[0] && z<depth[1]));
  return drawDepthFrame(createDepthFrame(width,height),selected,p => {
    const [x,y,z] = local(p);
    return [width/2+x*width/span,height/2+(3.12-y)*width/span,z];
  });
}

// Count separate runs of the characteristic material on a horizontal or
// vertical scanline. Tolerance accommodates slight palette rounding.
function countRuns(frame, color, fixed, vertical=false, interval=[0,vertical?height:width]) {
  let runs = 0, previous = false;
  for (let i=interval[0]; i<interval[1]; i++) {
    const offset = 4*(vertical?i*width+fixed:fixed*width+i);
    const matches = frame.pixels[offset+3] && color.every((c,j) =>
      Math.abs(frame.pixels[offset+j]-c)<=2);
    if (matches && !previous) runs++;
    previous = matches;
  }
  return runs;
}

const north = elevation([-237.271,155.894],[-205.725,153.814],-1,33.9);
const east = elevation([-199.468,179.818],[-196.861,188.399],-1,10.8,[-.80,.78]);
const west = elevation([-229.189,198.021],[-226.8427,214.52025],1,18.1);
const greenFaces = triangles.filter(([a,b,c,color]) =>
  color==='#738a82' && [a,b,c].every(([x,y,z])=>x>=-225&&x<=-204&&y>5&&z>=169&&z<=177));
const result = {
  balustresD105: countRuns(north,[173,171,165],445),
  rejasD105: countRuns(north,[14,21,25],489),
  roleosD105: Math.max(...[477,478,479,480,481,482].map(y=>countRuns(north,[38,45,48],y))),
  carasPañoVerdeD105: greenFaces.length,
  perforacionesFilaD106: countRuns(east,[51,57,53],444),
  montantesD106: countRuns(east,[133,140,137],443),
  pañosBajosD106: [[89,59,52],[69,48,44],[61,67,64]].filter(color=>countRuns(east,color,548)>0).length,
  estríasHorizScanD107: countRuns(west,[80,91,100],525,false,[22,70]),
  estríasVertScanD107: Math.max(...[35,40,45,50].map(x=>countRuns(west,[80,91,100],x,true,[507,551]))),
};
console.log(JSON.stringify({viewport:[width,height],version:meta.version,...result}));
// Optional raw frames for the photo/model sheets (440 × 956, RGBA).
if(process.argv[2])for(const [id,frame] of Object.entries({'D1-05':north,'D1-06':east,'D1-07':west})){
 await writeFile(join(process.argv[2],id+'.rgba'),frame.pixels);
}
assert.equal(result.balustresD105,45,'Balaustres individuales de D1-05');
assert(result.rejasD105>=20,'Barrotes visibles en las cuatro ventanas de D1-05');
assert(result.roleosD105>=16,'Remate ornamental de D1-05 presente en el raster de 440 px');
assert(result.carasPañoVerdeD105>=2,'El binario contiene el paño posterior verdoso de D1-05');
assert(result.perforacionesFilaD106>=28,'Huecos visibles en la celosía de D1-06');
assert(result.montantesD106>=3,'Montantes grises de D1-06');
assert(result.pañosBajosD106===3,'Los tres paños bajos contrastantes de Rosales aparecen tras el cerco');
assert(result.estríasHorizScanD107>=7&&result.estríasVertScanD107<=2,'El relieve de la hoja debe correr verticalmente');
