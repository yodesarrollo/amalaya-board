// En Actual, sólo acabado gráfico sobre los paños ya dibujados. En Amalaya,
// los mismos apoyos, rampas, cruces y tendidos propuestos en la caminata.
import { montarEntorno } from './urbano.js'
import { SITIOS } from './urbano-sitios.js'
import { ejeAndador, ejeLosa, losa, largo, ancho } from './suelo-pac.js'

export function reservasEntorno(ocupaPasaje) {
  // Reservar el lugar de los elementos del lote 101–253. Eliminar también
  // el vano de cable si falta uno de sus dos apoyos. No mover los demás.
  const reservas = new Set([
    'poste 57.744 -74.244',       // defensa de acceso, lote253-cafe
    'farola 71.759 -117.047',     // farol existente, lote253-merceria
    'bolardo 130.374 -128.836',   // pie de luminaria, lote253-super
    'bolardo 154.985 -133.754',   // segunda luminaria del mismo cruce
    'bolardo 107.8 -41.047',      // barandal bajo, lote253-oeste
  ])
  // El pasaje ya incluye sus propias jardineras, bancos, faroles y soportes.
  return new Set(SITIOS.filter(([tipo,x,,z]) =>
    reservas.has(`${tipo} ${x} ${z}`) || ocupaPasaje?.(x,z,tipo)))
}

export function prepararCallesMapa(world, R) {
  world.traverse(o => {
    const fit = o.userData?.visualFit
    const mat = o.material
    if (!fit?.approximate || !mat?.isMeshStandardMaterial || mat.map || Object.hasOwn(mat, 'onBeforeCompile')) return
    const via = fit.kind === 'road'
    const paseo = fit.kind === 'path' && (fit.id === 'C08-peatonal' || fit.id === 'pasos')
    if (!via && !paseo && fit.kind !== 'sidewalk') return
    const eje = fit.id === 'C08-peatonal' ? ejeAndador : ejeLosa
    const modulo = via ? [0, 0] : paseo ? [largo, ancho] : [losa, losa]
    mat.onBeforeCompile = shader => pavimento(shader, [...eje, ...modulo])
    mat.customProgramCacheKey = () => 'pac-pavimento-mapa-1'
    mat.needsUpdate = true
  })

  // Se construye sólo al solicitar la propuesta, una vez por mundo. No
  // instalar la navegación del peatón ni alterar colisiones desde el mapa.
  let lotes
  world.userData.prepararPropuesta = ocupaPasaje => {
    if (lotes) return
    const omitir = reservasEntorno(ocupaPasaje)
    lotes = montarEntorno(world, R, omitir)
    for (const lote of lotes) {
      lote.visible = false
    }
  }
}

// Un programa para todos los materiales de suelo, en metros del mundo.
// La trama sigue el andador y se desvanece al abrir la vista del polígono.
// No se precisan UV, texturas descargadas ni una segunda losa superpuesta.
function pavimento(shader, modulo) {
  shader.uniforms.pacModulo = { value: modulo }
  const plano = 'varying vec2 pacSuelo;\n'
  shader.vertexShader = plano + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    pacSuelo = (modelMatrix * vec4(transformed, 1.)).xz;
  `)
  shader.fragmentShader = plano + `
    uniform vec4 pacModulo;
    float pacSemilla(vec2 p) {
      vec3 h = fract(p.xyx * vec3(.1031,.1030,.0973));
      h += dot(h,h.yzx + 33.33);
      return fract((h.x + h.y) * h.z) - .5;
    }
    float pacGrano(vec2 p) {
      vec2 i=floor(p), a=fract(p);
      a=a*a*(3.-2.*a);
      return mix(mix(pacSemilla(i), pacSemilla(i+vec2(1.,0.)),a.x),
                 mix(pacSemilla(i+vec2(0.,1.)),pacSemilla(i+vec2(1.)),a.x),a.y);
    }
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    vec2 eje = pacModulo.xy;
    vec2 m = mat2(eje.x,-eje.y,eje.y,eje.x)*pacSuelo;
    vec2 huella = max(fwidth(m),vec2(.0001));
    float paso = max(huella.x,huella.y);
    float fino = pacGrano(m*6.)*(1.-smoothstep(.052,.21,paso));
    if (pacModulo.z == 0.) {
      // Desgaste difuso y árido orientativo, sin inventar señalización.
      float desgaste = pacGrano(m*vec2(.36,.53))*(1.-smoothstep(.35,1.35,paso));
      float polvo = pacGrano(m*1.54)*(1.-smoothstep(.17,.6,paso));
      diffuseColor.rgb *= vec3(.78,.81,.9) * (.96+.24*desgaste+.15*polvo+.22*fino);
    } else {
      vec2 uv = m/pacModulo.zw;
      vec2 anchoPx = huella/pacModulo.zw;
      if (pacModulo.z != pacModulo.w) uv.x += .5*mod(floor(uv.y),2.);
      vec2 borde = .5-abs(fract(uv)-.5);
      vec2 junta = vec2(.012)/pacModulo.zw;
      vec2 marca = (1.-smoothstep(vec2(0.),junta+anchoPx,borde))*min(vec2(1.),1.8*junta/anchoPx);
      float cerca = 1.-smoothstep(.17,.87,max(anchoPx.x,anchoPx.y));
      float tono = pacSemilla(floor(uv));
      diffuseColor.rgb *= .96+.096*fino+cerca*(.14*tono-.47*max(marca.x,marca.y));
    }
  `)
}
