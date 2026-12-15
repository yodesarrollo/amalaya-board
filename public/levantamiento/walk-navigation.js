import {vestirVato,animarVato} from './el-vato.js'
import {entorno,obstaculosUrbanos} from './urbano-estado.js'
// Navigation works in model metres; the same routines are tested without a GPU.
export function createCollisionIndex(boxes, cellSize = 8) {
  const cells = new Map();
  for (const box of boxes) {
    for (let x = Math.floor(box.min.x / cellSize); x <= Math.floor(box.max.x / cellSize); x++)
      for (let z = Math.floor(box.min.z / cellSize); z <= Math.floor(box.max.z / cellSize); z++) {
        const key = `${x},${z}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(box);
      }
  }
  return { boxes, query(minX, minZ, maxX, maxZ) {
    const result = new Set();
    // Una cámara todavía sin dimensiones nunca debe recorrer infinitas celdas.
    if(![minX,minZ,maxX,maxZ].every(Number.isFinite))return result;
    for (let x = Math.floor(minX / cellSize); x <= Math.floor(maxX / cellSize); x++)
      for (let z = Math.floor(minZ / cellSize); z <= Math.floor(maxZ / cellSize); z++)
        for (const b of cells.get(`${x},${z}`) || []) result.add(b);
    return result;
  }};
}
export function blocked(index, p, radius = .23) {
  for (const b of index.query(p.x-radius,p.z-radius,p.x+radius,p.z+radius))
    if (b.max.y >= p.y+.17 && b.min.y <= p.y+1.74 &&
        b.min.x <= p.x+radius && b.max.x >= p.x-radius &&
        b.min.z <= p.z+radius && b.max.z >= p.z-radius) return true;
  return false;
}
export function safeSpawn(index, point, bounds, maxDistance = 12) {
  const valid = p => (!bounds || (p.x >= bounds.minX && p.x <= bounds.maxX && p.z >= bounds.minZ && p.z <= bounds.maxZ)) && !blocked(index,p);
  if (valid(point)) return {...point};
  for (let radius = .25; radius <= maxDistance; radius += .25) {
    const count = Math.ceil(Math.PI*2*radius/.25);
    for (let i=0; i<count; i++) {
      const p={x:point.x+Math.cos(i/count*Math.PI*2)*radius,y:point.y,z:point.z+Math.sin(i/count*Math.PI*2)*radius};
      if (valid(p)) return p;
    }
  }
  return null;
}
// A swept segment catches thin walls even when both endpoints are outside.
export function clipCamera(index, origin, destination, radius = .16) {
  let fraction=1;
  for (const b of index.query(Math.min(origin.x,destination.x)-radius,Math.min(origin.z,destination.z)-radius,Math.max(origin.x,destination.x)+radius,Math.max(origin.z,destination.z)+radius)) {
    let near=0,far=1,hit=true;
    for(const axis of ['x','y','z']) {
      const d=destination[axis]-origin[axis],lo=b.min[axis]-radius,hi=b.max[axis]+radius;
      if(Math.abs(d)<1e-10) {if(origin[axis]<lo||origin[axis]>hi){hit=false;break;}}
      else {let a=(lo-origin[axis])/d,c=(hi-origin[axis])/d;if(a>c)[a,c]=[c,a];near=Math.max(near,a);far=Math.min(far,c);if(near>far){hit=false;break;}}
    }
    if(hit) fraction=Math.min(fraction,Math.max(0,near-.01));
  }
  return Object.fromEntries(['x','y','z'].map(a=>[a,origin[a]+(destination[a]-origin[a])*fraction]));
}
export function moveSafely(index, start, dx, dz, bounds) {
  const p={...start},steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
  for(let i=0;i<steps;i++) {
    const next={...p,x:p.x+dx/steps,z:p.z+dz/steps};
    if(bounds){next.x=Math.max(bounds.minX,Math.min(bounds.maxX,next.x));next.z=Math.max(bounds.minZ,Math.min(bounds.maxZ,next.z));}
    if(!blocked(index,next)) Object.assign(p,next);
    else {const x={...p,x:next.x};if(!blocked(index,x))p.x=x.x;const z={...p,z:next.z};if(!blocked(index,z))p.z=z.z;}
  }
  return p;
}
export function installWalkingNavigation(Character,{colliders,bounds,notify=()=>{}}) {
  if(Character.prototype.navigationSafe)return;
  const base=createCollisionIndex(colliders),proto=Character.prototype
  let extras
  const index={query(...args){
    const nearby=base.query(...args)
    if(entorno.visible){
      extras??=createCollisionIndex(entorno.obstaculos?.() ?? obstaculosUrbanos())
      for(const box of extras.query(...args))nearby.add(box)
    }
    return nearby
  }}
  const originalEnter=proto.enter,originalMove=proto.move;
  const adjuntar=proto.attach, primera=proto.setFirstPerson
  proto.navigationSafe=true;
  proto.attach=function(world){
    if(this.actor.userData.character==='vaquero-sonorense-original'){
      const rig=vestirVato(this.actor)
      if(rig && typeof window!=='undefined' && window.parent!==window){
        window.addEventListener('message',event=>{
          const msg=event.data
          if(event.source!==window.parent || event.origin!==location.origin ||
            msg?.type!=='amalaya:camara-vato' || !['seguir','primera','frente'].includes(msg.camara))return
          this._camaraFrente=msg.camara==='frente'
          this.setFirstPerson(msg.camara==='primera')
          this._corte=true
        })
      }
    }
    return adjuntar.call(this,world)
  }
  proto.setFirstPerson=function(value){
    if(value)this._camaraFrente=false
    primera.call(this,value)
    const camara=value?'primera':this._camaraFrente?'frente':'seguir'
    if(this._camara!==camara && this.actor.userData.vato && typeof window!=='undefined' && window.parent!==window)
      window.parent.postMessage({type:'amalaya:camara-vato',camara},location.origin)
    this._camara=camara
  }
  proto.blocked=function(p){return blocked(index,p)};
  proto.enter=function(p,yaw){
    const safe=safeSpawn(index,{x:p.x,y:p.y,z:p.z},bounds);
    if(!safe){notify('No hay paso libre cerca de este punto. Conservamos tu posición anterior.');return false;}
    if(Math.hypot(p.x-safe.x,p.z-safe.z)>.1)notify('Punto ajustado al paso libre más cercano.');
    const position=p.clone().set(safe.x,safe.y,safe.z);
    originalEnter.call(this,position,yaw);
    // enter vuelve a mostrar al personaje. Recuperar la vista elegida antes
    // de dibujar evita ver su cara desde dentro al avanzar en primera persona.
    this.setFirstPerson(this.firstPerson);
    if(!this.firstPerson){this.camera.position.copy(this.cameraWanted);this.camera.lookAt(this.cameraTarget);}
    this._propuesta=entorno.visible
    this._lastGround=this.actor.position.clone();
    return true;
  };
  // Conservar la estación al cambiar de capa. Sólo apartarse cuando se
  // materializa un obstáculo exactamente donde ya estaba el caminante.
  proto.move=function(dt,input,yaw,pitch){
    if(!this.ready)return;
    const pos=this.actor.position
    if(this._propuesta!==entorno.visible){
      this._propuesta=entorno.visible
      if(blocked(index,pos)){
        const libre=safeSpawn(index,{x:pos.x,y:pos.y,z:pos.z},bounds)
        if(libre){
          pos.set(libre.x,libre.y,libre.z)
          notify('Ajustamos el paso para librar el mobiliario de la propuesta.')
        }
      }
      this._lastGround=null
    }
    const start=pos.clone(),length=Math.hypot(input.movement,input.strafe);
    if(length && this._camaraFrente){
      this._camaraFrente=false
      this.setFirstPerson(false)
      this._corte=true
    }
    const step=Math.min(Math.max(dt,0),.1);
    const distance=(input.fast?3.2:1.75)*step;
    const sinYaw=Math.sin(yaw),cosYaw=Math.cos(yaw);
    // Three's camera looks down local -Z; its right axis is local +X.
    const worldX=-sinYaw*input.movement+cosYaw*input.strafe;
    const worldZ=-cosYaw*input.movement-sinYaw*input.strafe;
    const scale=length?distance/length:0;
    const next=moveSafely(index,start,worldX*scale,worldZ*scale,bounds);
    // The bundled character animates in a mirrored basis. Project the same
    // world direction onto its forward/right axes while retaining camera yaw.
    const gaitInput=length?{
      ...input,
      movement:worldX*sinYaw-worldZ*cosYaw,
      strafe:worldX*cosYaw+worldZ*sinYaw,
    }:input;
    originalMove.call(this,step,gaitInput,yaw,pitch);
    this.actor.position.set(next.x,start.y,next.z);
    const rig=this.actor.userData.vato
    if(rig && (length||rig.velocidad||rig.saludo!==Boolean(this._camaraFrente)))
      animarVato(rig,Math.hypot(next.x-start.x,next.z-start.z),step,Boolean(this._camaraFrente))
    if(!this._lastGround||Math.hypot(next.x-this._lastGround.x,next.z-this._lastGround.z)>.4) {
      const height=this.groundHeight(this.actor.position);
      if(Math.abs(height-start.y)<=.28)this.actor.position.y=height;
      this._lastGround=this.actor.position.clone();
    }
    this.shadow.position.set(next.x,this.actor.position.y+(rig?.pelvis ? .012 : .105),next.z);
    this.updateCamera(yaw,pitch,dt);
  };
  proto.updateCamera=function(yaw,pitch,dt){
    const p=this.actor.position;
    const cuerpo=this.actor.userData.vato?.pelvis.parent
    if(cuerpo && !this._camaraFrente)cuerpo.rotation.y=0
    if(this.firstPerson){this.camera.position.set(p.x,p.y+1.7,p.z);this.camera.rotation.set(pitch,yaw,0);return;}
    if(this._camaraFrente){
      // El Vato voltea, la calle conserva su eje y el rumbo de marcha no
      // cambia. La proporción puede ser nula al ocultar el iframe.
      const origen={x:p.x,y:p.y+1.45,z:p.z}
      const aspecto=Number.isFinite(this.camera.aspect)?Math.max(.32,this.camera.aspect):1
      const fov=this.camera.fov>0 && this.camera.fov<180 ? this.camera.fov : 63
      const tangente=Math.tan(fov*Math.PI/360)
      const distancia=Math.min(3.6,Math.max(1.24,.63/tangente,.66/(aspecto*tangente)))
      let encuadre,mejor=-1
      for(const giro of [.12,-.12,0,-.52,.52,-1.05,1.05]){
        const angulo=yaw+giro
        const q=clipCamera(index,origen,{x:p.x+Math.sin(angulo)*distancia,y:p.y+1.54,z:p.z+Math.cos(angulo)*distancia})
        const espacio=Math.hypot(q.x-p.x,q.z-p.z)
        if(espacio>mejor){mejor=espacio;encuadre=q}
        if(espacio>=distancia-.01)break
      }
      if(cuerpo)cuerpo.rotation.y=Math.atan2(p.x-encuadre.x,p.z-encuadre.z)-this.actor.rotation.y+.14
      this.cameraTarget.set(p.x,p.y+1.29,p.z)
      this.cameraWanted.set(encuadre.x,encuadre.y,encuadre.z)
      this.camera.position.copy(this.cameraWanted)
      this.camera.lookAt(this.cameraTarget)
      return
    }
    this.cameraTarget.set(p.x,p.y+1.24,p.z);
    const origin={x:p.x,y:p.y+1.45,z:p.z};
    const wanted={x:p.x+Math.sin(yaw)*4.1+Math.cos(yaw)*.48,y:p.y+2.38+Math.max(-.5,pitch)*1.1,z:p.z+Math.cos(yaw)*4.1-Math.sin(yaw)*.48};
    const safe=clipCamera(index,origin,wanted);
    this.cameraWanted.set(safe.x,safe.y,safe.z);
    if(this._corte){this.camera.position.copy(this.cameraWanted);this._corte=false}
    else this.camera.position.lerp(this.cameraWanted,Math.min(1,Math.max(0,dt)*6));
    const final=clipCamera(index,origin,this.camera.position);
    this.camera.position.set(final.x,final.y,final.z);this.camera.lookAt(this.cameraTarget);
  };
}
