// Croquis conceptuales. La misma calle se mira de frente, en sección y en uso.
// No hay coordenadas de predios ni medidas de obra en estas proyecciones.
const tinta = '#393b33', teja = '#b4512c', pino = '#285348', papel = '#fdfaf6'
const repetir = (n, dibujar) => Array.from({ length: n }, (_, i) => dibujar(i)).join('')
const grupo = (x, y, s, contenido, ancho = s) =>
  `<g transform="translate(${x} ${y}) scale(${ancho} ${s})">${contenido}</g>`
const trazo = (d, color = 'none', borde = tinta, grosor = 1.35) =>
  `<path d="${d}" fill="${color}" stroke="${borde}" stroke-width="${grosor}"/>`
const mancha = (d, color) => trazo(d, color, 'none')
const ovalo = (x, y, a, b, color) =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${color}"/>`
const sombra = (x, y, ancho) => ovalo(x, y, ancho, ancho * .086, '#57402e33')

const notas = {
  2: ['Una calle compartida', 'De fachada a fachada', 'Encuentros al atardecer'],
  3: ['Sol directo y poco espacio', 'Desniveles en la banqueta', 'Del auto a la puerta'],
  4: ['Sombra para caminar', 'Captación de lluvia', 'Descanso bajo los árboles'],
  5: ['Cubierta solar parcial', 'Claros para los árboles', 'Luz para el paseo'],
  6: ['Arte de Sonora', 'Obra a nivel del piso', 'Galería al aire libre'],
  7: ['Directorio de la calle', 'Servicios en la cubierta', 'Información a pie de calle'],
  8: ['Café y comercio local', 'Paso libre entre terrazas', 'Mesas frente al local'],
}

function persona(x, y, s, prenda, variante = 0) {
  const falda = variante === 1
  const piel = variante === 2 ? '#a65a37' : '#cb8960'
  const pantalon = variante === 3 ? '#876349' : '#334344'
  return grupo(x, y, s, `
    ${sombra(3, 0, 22)}
    ${trazo('M-6-46Q-6-23-10-5L-9-2H-6L2-24L5-44Z', falda ? piel : pantalon)}
    ${trazo('M-2-44L3-23L9-3H13L10-26L8-44Z', falda ? piel : '#465352')}
    ${trazo('M-10-4L-6-3L-2 0H-11ZM9-4H13L18-1V0H9Z', tinta)}
    ${mancha('M-6-39L-8-12L0-25L4-20L3-42Z', '#2b211e35')}
    ${trazo('M-5-71L-4-78Q-11-91-1-94Q8-96 8-86L10-83L8-82L7-78L4-77L5-71Z', piel)}
    ${trazo('M-6-79Q-13-92-5-95Q3-99 9-92L8-89L2-90L0-84L-3-85L-3-80Z', tinta)}
    ${falda ? mancha('M-7-91Q-13-89-12-79L-17-65Q-5-65-3-85Z', tinta) : ''}
    ${trazo('M5-69L10-66L13-53L22-47L21-44L10-50L5-59Z', piel)}
    ${trazo(falda
      ? 'M-4-74Q-10-73-10-66L-6-54L-16-24Q-3-21 16-26L7-55L10-65L4-73Z'
      : 'M-5-74Q-12-72-10-62L-7-51L-10-41Q0-38 10-42L8-59L11-60Q10-73 4-74Z', prenda)}
    ${mancha(falda ? 'M-8-65L-2-58L-3-51L-8-25L-15-25L-5-53Z' : 'M-8-67L-1-56L-3-44L4-40L-9-41L-6-52Z','#24251a35')}
    ${trazo('M-11-60L-13-51L-18-42L-16-39L-9-48L-5-59Z', piel)}
    ${trazo('M-4-71Q-12-74-13-60L-5-58L-3-65', prenda)}
    ${variante === 2 ? trazo('M-14-87L-6-91L-4-98L6-97L9-91L16-89Z', '#f2d28f') : ''}
  `, variante === 3 ? -s : s)
}

function arbol(x, y, s, invertido = false) {
  const copa = 'M-49 10Q-56-4-43-9Q-47-19-33-18Q-31-32-14-27Q-8-37 5-30Q22-35 25-23Q41-24 41-12Q57-3 47 9Q50 18 36 21Q30 31 18 26Q8 34-3 27Q-17 36-27 24Q-47 26-43 18Q-53 18-49 10Z'
  return grupo(x, y, s, `
    ${sombra(9, 0, 61)}
    ${grupo(-31,-142,1.03,trazo(copa, '#889761', pino))}
    ${grupo(45,-134,.88,trazo(copa, '#749269', pino))}
    ${trazo('M-9 1Q-1-32-8-91L-48-146L-37-137L-20-119L-29-152L-12-113L-4-105L3-142L13-173L7-132L4-94L32-113L51-136L44-120L69-136L48-116L28-99L5-81Q1-49 9 1Z', '#8d6745')}
    ${trazo('M-5-3Q2-45-3-89M-3-90L-33-132M1-88L32-108M-2-97L7-145', 'none', '#e7bd82', 2)}
    ${grupo(6,-168,1.13,trazo(copa, '#a6ae6a', pino))}
    ${grupo(-30,-163,.78,mancha(copa, '#c3c984'))}
    ${grupo(49,-151,.81,mancha(copa, '#aab570'))}
    ${trazo('M-83-138q-8-10 4-13m-1-7q3-9 12-8m9-12q2-10 16-7m8-8q7-6 17-4m21-9q18-8 26 6m24 6q12 1 14 12m14 4q11 0 13 12m9 16q9 4 5 14M-65-124q6 5 13-1m10-8q14 7 21-3m38-6q9 3 16-4m19 15q9 5 14-1m2 8q9 3 11-3', 'none', '#496441', 1.2)}
    ${repetir(26, i => grupo((i * 39 % 128)-59, -175+(i * 31 % 39), .55+(i%4)*.15,
      mancha('M-6-2Q-2-3 0 2Q0-4 6-4Q4 1 0 3Q-4 3-6-2', ['#768f55','#e1db85','#597843'][i%3])))}
    ${trazo('M-75-142q-1-5 4-9m5-3l3-4m3 1l2-4m4 0l1-4m-12 25l6-6m-3 9l7-7m-4 9l9-8m19 16l3-4m3 5l3-5m8-15l7-6m-4 8l6-6m0 6l5-4m16-14l5-4m1 4l4-4m3 6l4-7m10 20l4-3m-1 7l6-5m-2 6l5-5m19-9l3-4m-1 9l6-5m-3 9l6-7', 'none', '#48653f', .9)}
  `, invertido ? -s : s)
}

function jardinera(x, y, s) {
  return grupo(x, y, s, `
    ${sombra(0, 1, 30)}
    ${trazo('M-4-14Q-17-33-28-36L-13-33L-18-58L-3-32L2-65L7-39L19-51L13-27L27-35L9-12Z', '#76895d')}
    ${trazo('M-15-16L-28-26L-7-25L-14-42L1-28L13-39L8-24L22-27L10-14Z', '#44664d')}
    ${trazo('M-21-20H21L17 0H-17ZM-23-23H23V-18H-23Z', teja)}
    ${trazo('M-16-15H13M-15-11H0', 'none', '#e5a171')}
  `)
}

function sentado(prenda) {
  return `
    ${trazo('M-50-61L-46-32H-23L-18-3L-9-1H-22L-31-24H-49Q-56-24-53-42Z', tinta)}
    ${trazo('M-50-66Q-60-79-48-83Q-37-84-38-73L-36-70L-42-67V-61Z', '#c48358')}
    ${trazo('M-37-78Q-39-89-52-84Q-63-79-56-64L-48-60L-48-76Z', tinta)}
    ${trazo('M-46-65Q-55-69-54-46L-51-32L-33-35L-36-53L-25-43L-16-47L-28-49L-37-61Z', prenda)}
  `
}

function terraza(x, y, s, izquierda = false) {
  return grupo(x, y, s, `
    ${sombra(0,0,72)}
    ${repetir(2,i=>grupo(i ? 44 : -44,0,1,`
      ${trazo('M-9-26L-14 0M9-26L14 0M-10-27L-17-55M-16-52L-9-29', 'none', tinta, 2.8)}
      ${trazo('M-17-55H-11L-8-40H-15ZM-11-28H14V-24H-11Z', '#bf7941')}
    `,i ? -1 : 1))}
    ${sentado(izquierda ? '#e8976a' : '#f5d890')}
    ${trazo('M-2-44H2L3-4H14V-1H-14V-4H-3Z', pino)}
    ${trazo('M-31-45H31V-40H-31Z', '#c5824c')}
    ${trazo('M-19-52H-9L-10-45H-17ZM-9-51q7 0 0 4M11-54H17L16-45H12Z', papel)}
  `, izquierda ? -s : s)
}

function banca(enUso) {
  return grupo(607,365,.88,`
    ${sombra(0,0,66)}
    ${trazo('M-49-36V0M49-36V0M-60-24H60','none',tinta,4)}
    ${trazo('M-56-28H53V-24H-56ZM-55-41H54V-34H-55ZM-55-53H54V-46H-55Z','#b57449')}
    ${enUso ? grupo(-21,0,1,sentado('#da9155'),-1) : ''}
  `)
}

function cerro(atardecer, actual) {
  const cielo = atardecer ? '#f0c194' : actual ? '#f9e8bd' : '#dce9e5'
  return `
    ${mancha('M42 201Q71 87 169 80Q292-3 476 42Q634 53 684 162V265H42Z', cielo)}
    ${ovalo(actual?373:534,actual?96:107,actual?53:38,actual?53:38,atardecer?'#ea8748':'#f0b35a')}
    ${mancha('M132 114Q176 104 183 108Q200 94 224 103L265 111ZM427 79Q443 74 455 75Q475 65 486 73L520 78ZM481 149L549 137L619 142Z', '#fff7e3')}
    ${trazo('M121 119L235 115M444 83L569 82M526 153L579 148M253 76q7-3 11 3q2-7 10-7M287 57q8-1 10 5q3-6 9-5', 'none', '#877553', 1)}
    ${mancha('M82 253L183 174L205 178L267 209L339 188L400 219L479 176L522 184L637 261H82Z', '#d8b49a')}
    ${trazo('M164 267L306 216L324 200L336 199L362 161L374 159L393 191L409 197L416 207L440 210L480 239L592 266Z', '#bd8d6d', '#99654e')}
    ${mancha('M369 160L355 204L323 216L344 213L293 240L344 223L319 251L394 249L379 217L439 234L390 211Z','#996950')}
    ${trazo('M286 235L333 207L361 170M347 200L356 188M381 175L406 207M369 159V117M361 160L369 128L377 160M359 157V139M377 166V132M364 142H374M363 149H375','none','#775742',1)}
    ${repetir(11, i => grupo(265+i*17,260, .7+((i*3)%7)/10,
      trazo('M0 0V-22H10V-17H24V0Z', i%2?'#e2c4a0':'#f3e3c2','#976f57',.8)+
      mancha('M3-13H6V-7H3ZM9-13H12V-7H9ZM16-12H20V0H16Z','#996951')))}
  `
}

// Un módulo de fachada hacia el punto de fuga central.
function portal(x, y, s, relleno, atardecer, espejo = false) {
  return grupo(x,y,s,`
    ${trazo('M0 0V-246L105-171V-31Z',relleno)}
    ${trazo('M-4-259L106-181V-170L-4-245ZM0-219L105-153V-148L0-210Z','#f9e9c9')}
    ${mancha('M0-244L105-170V-158L0-226ZM0-29L105-48V-31L0 0Z','#5a341f3d')}
    ${trazo('M15-4V-145C15-216 89-169 89-119V-26Z','#f9e4c4')}
    ${trazo('M23-7V-141C23-196 84-160 84-116V-25Z',atardecer?'#f6bc70':'#315856')}
    ${mancha('M24-94L52-153L72-136L24-37ZM66-29L83-72V-101L46-24Z','#ffffff20')}
    ${trazo('M23-141L84-116M53-128V-16M22-60L84-65M28-164L53-128L69-148M52-171L53-128','none',atardecer?'#956439':'#dbc9a5',2.5)}
    ${trazo('M30-10L30-136M59-19V-125M0 0L105-31M8-199L8-30M98-143L98-50','none',tinta,1)}
  `, espejo ? -s : s)
}

function mural() {
  return `
    ${trazo('M16 135L150 191V313L16 351Z','#efb76b')}
    ${ovalo(78,218,36,36,'#c55b31')}
    ${mancha('M16 267L53 216L82 250L114 226L150 244V313L16 351Z','#9d492d')}
    ${mancha('M16 301L43 271L65 283L124 248L150 254V313L16 351Z','#dd834b')}
    ${mancha('M16 323Q43 287 76 305Q115 272 150 278V313L16 351Z','#426659')}
    ${trazo('M46 312V268Q23 268 25 232Q29 224 34 232Q33 258 46 257V185Q53 173 58 185V229Q68 229 68 213Q73 203 78 213Q76 240 58 241V310Z',pino)}
    ${trazo('M51 190L51 292M85 188L106 195M94 207L132 215M96 295L111 266L125 285L135 267','none','#f5d58c',2)}
    ${trazo('M16 331L150 303V313L16 351ZM15 123L157 184V194L15 136Z','#efdfbb')}
  `
}

function fachadas(arte, cafe, tarde) {
  return `
    ${repetir(2,i=>grupo(i?720:0,0,1,`
      ${portal(315,273,.14,'#f8eccf',tarde)}
      ${portal(294,279,.21,'#c5744d',tarde)}
      ${portal(258,289,.34,'#eec081',tarde)}
      ${portal(219,301,.43,'#e6dac7',tarde)}
      ${portal(149,320,.68,i?'#77a093':'#dba471',tarde)}
    `,i?-1:1))}
    ${portal(17,357,1.31,'#f1d59e',tarde)}
    ${arte ? mural() : ''}
    ${portal(706,357,1.31,'#d8a37c',tarde,true)}
    ${cafe ? `
      ${mancha('M573 211L703 157L704 186L585 237Z','#68473255')}
      ${trazo('M584 162L702 120L657 176L537 210Z',teja)}
      ${repetir(5,i=>trazo(`M${584+24*i} ${162-8*i}l12-4-46 49-12 3Z`,'#ffedc7','#98442e',.85))}
      ${trazo('M537 210L657 175L657 189L537 222Z',teja)}
      ${trazo('M537 221L583 211M657 188L702 181','none',tinta,2)}
    ` : ''}
    ${trazo('M15 20V367M709 23V369M8 43L165 157M716 42L567 153','none','#6b5746',.75)}
  `
}

function pavimento(actual, solar) {
  return `
    ${mancha('M18 352L340 258H383L704 352L704 400L507 413L49 407L18 395Z',actual?'#c7b8a1':'#ede0c7')}
    ${actual ? `
      ${trazo('M15 346L321 270L33 385L15 379ZM706 343L400 269L669 376L706 365Z','#eed8b9')}
      ${trazo('M19 376L73 357V350L181 316V310L314 272M698 361L607 332V326L403 269','none',tinta,2)}
      ${trazo('M327 400L335 356M341 331L345 309M348 294L351 282','none','#f4ebce',5)}
      ${mancha('M102 399L110 377L173 365L190 358L143 384Z','#594d4325')}
    ` : `
      ${repetir(13,i=>trazo(`M360 258L${55+51*i} 407`,'none','#bca383',.8))}
      ${trazo('M45 399H680M19 374H699M25 351H699M91 333H629M137 319H581M184 307H535M218 297H507M247 289H478M268 283H450M297 277H420M309 272H403','none','#beab92',.92)}
      ${mancha('M18 354L333 262L213 334L96 389L18 384Z','#976a3f2e')}
      ${solar ? repetir(5,i=>mancha(`M${339-i*22} ${281+i*i*5}l${55+i*42} 0 14 ${5+i*4}h-${73+i*51}Z`,'#4c6c622d')) : ''}
      ${trazo('M53 411L299 413M374 418H548M565 416L713 405M12 367L284 281','none','#79634e',.75)}
    `}
  `
}

function coche(x,y,s) {
  return grupo(x,y,s,`
    ${sombra(3,0,106)}
    ${trazo('M-77-46H-53V-4Q-54 4-75 0ZM52-45H76V-3Q74 4 52 0Z',tinta)}
    ${trazo('M-80-14L-79-53L-62-73L-51-104Q-40-114 39-107L57-75L79-55L80-17L63-11L-65-10Z','#ae6146')}
    ${trazo('M-55-71L-45-101Q-7-107 34-101L48-73Z','#466068')}
    ${mancha('M-44-100L-10-102L28-73L0-73Z','#feefce77')}
    ${trazo('M-79-53L-50-47L-35-34H-15L-29-23H-58L-75-30ZM78-53L50-47L35-34H15L30-23H64L77-32Z','#f3d6a1')}
    ${trazo('M-43-46H43L33-20H-32Z',tinta)}
    ${trazo('M-37-39H37M-35-34H35M-32-29H32M-74-16H73M-19-72L27-72','none','#f8dec1',2)}
    ${trazo('M-16-31H16V-18H-16Z',papel)}
  `)
}


function cubierta(servicios,tarde) {
  return `
    ${trazo('M228 345V97L300 192V290M492 345V97L420 192V290','none','#544735',5)}
    ${trazo('M229 342V101M493 342V101','none','#ecc898',1)}
    ${trazo('M228 164L279 100M492 164L441 100M228 139L261 175M492 139L459 175','none',tinta,3)}
    ${trazo('M196 86L524 86L414 202H306Z','#639599bc')}
    ${trazo('M248 86L323 202M305 86L340 202M360 86V202M415 86L380 202M472 86L397 202M229 120H491M252 146H468M274 169H446M292 188H428','none','#f3e7d2',2)}
    ${mancha('M252 88L278 88L335 199L324 199ZM392 90H402L372 199H368Z','#fff9e544')}
    ${trazo('M196 82H524V91H196ZM245 137H475V141H245ZM275 168H445V171H275ZM301 197H419V201H301Z','#815b3e')}
    ${trazo('M195 90L304 202M525 90L416 202','none',tinta,2.5)}
    ${servicios || tarde ? repetir(6,i=>grupo(232+51*i,92,1,`
      ${trazo('M0 0V8M-6 8H6L10 14H-10Z', tinta)}
      ${tarde?ovalo(0,16,15,15,'#ffe19660'):''}
      ${ovalo(0,15,6,3,tarde?'#ffdd7c':papel)}
    `)) : ''}
  `
}

function directorio(x,y,s) {
  return grupo(x,y,s,`
    ${sombra(7,0,36)}
    ${trazo('M-22 0V-118L20-116L28-110V-3L17 1Z',pino)}
    ${trazo('M19-116V1L28-3V-110Z', tinta)}
    ${trazo('M-17-89H14V-40H-17Z','#fff6d5')}
    ${trazo('M-10-80V-57H-2V-50M1-86L0-72H9M-12-66H2M8-63V-46','none','#b9946c',2)}
    ${ovalo(3,-65,5,5,teja)}
    ${ovalo(-2,-109,2,2,papel)}
    ${trazo('M-2-104V-96M-11-32H10M-11-26H6','none',papel,2.5)}
    ${ovalo(-1,-14,5,5,'#df8a46')}
  `)
}

function perspectiva(n,tarde) {
  const actual = n===3, solar = n===2 || n>=5, arte = n===2 || n>=6
  const servicios = n===2 || n>=7, cafe = n===2 || n===8
  const fondo = cerro(tarde,actual) + pavimento(actual,solar) + fachadas(arte,cafe,tarde)
  if (actual) return fondo + `
    ${trazo('M37 59Q264 237 677 67M48 72Q319 209 685 74M140 115Q340 194 598 132','none','#766454',1)}
    ${persona(399,282,.28,teja)}
    ${coche(449,302,.44)}
    ${persona(627,344,.91,pino,2)}
    ${tarde ? persona(111,347,.96,teja,3) : ''}
    ${coche(198,371,1.11)}
    ${trazo('M9 385L147 334M617 373L712 368M18 357V393M594 336L666 365M200 395L209 385L228 384L244 373','none','#645344',1)}
  `
  return fondo + `
    ${mancha('M16 360Q48 335 108 336Q159 307 215 325Q290 325 250 348Q224 357 155 351Q91 373 16 360ZM392 320Q442 295 486 309Q560 294 584 320L515 326Z','#696b4731')}
    ${arbol(318,281,.27)}
    ${arbol(413,288,.37,true)}
    ${solar ? cubierta(servicios,tarde) : ''}
    ${persona(370,288,.33,teja)}
    ${persona(348,291,.39,pino,3)}
    ${arbol(274,305,.57)}
    ${arbol(475,320,.84,true)}
    ${persona(308,314,.59,'#f0b44c',2)}
    ${persona(331,317,.56,'#f8e2af',1)}
    ${arbol(181,361,1.26)}
    ${jardinera(157,361,.88)}
    ${jardinera(194,365,.64)}
    ${jardinera(676,363,1.12)}
    ${jardinera(53,362,.85)}
    ${jardinera(458,322,.62)}
    ${servicios ? directorio(520,354,n===7?1.19:.88) : ''}
    ${cafe ? terraza(608,378,1.01) : banca(tarde)}
    ${n===8 ? terraza(108,400,1.08,true) : ''}
    ${tarde ? persona(249,339,.86,'#e2934d',2)+persona(287,343,.89,pino,3) : ''}
    ${n===6 ? persona(109,357,1.04,'#f9db8b',3) : ''}
    ${persona(411,361,1.03,n===7?pino:teja,1)}
    ${persona(n===7?465:366,373,1.26,n===7?'#edab62':pino,n===7?0:3)}
  `
}

function seccion(n) {
  const actual = n===3, solar=n===2 || n>=5, cafe=n===2 || n===8
  return `
    ${mancha('M84 333V180Q142 68 317 65Q545 33 631 190V333Z',actual?'#f9e8bd':'#e5eee9')}
    ${ovalo(391,105,42,42,'#f2bf6a')}
    ${trazo('M20 354H699M42 361H371M443 361H684M119 378H432','none','#8c7961',.9)}
    ${trazo('M20 328H700V352H20Z','#ebdac2')}
    ${repetir(66,i=>trazo(`M${22+10*i} 350l20-19`,'none','#a4896a',.86))}
    ${repetir(2,i=>grupo(i?720:0,0,1,`
      ${trazo('M21 326V128H114V328Z',i?'#e7c399':'#ebac78')}
      ${trazo('M24 326V226H95V326ZM24 139H95V205H24Z','#fdf5df')}
      ${trazo('M17 119H118V130H17ZM24 207H114V218H24ZM98 130H108V207H98ZM98 219H108V325H98Z',tinta)}
      ${trazo('M22 102V347M113 111V338M9 135H134M33 241H73V300H33ZM40 250H66V292H40Z','none','#705642',1.3)}
      ${trazo('M99 210L159 225H99Z',teja)}
    `,i?-1:1))}
    ${actual ? `
      ${trazo('M112 310H163V317H191V329H112ZM610 301H585V314H559V329H610Z','#bd926c')}
      ${persona(143,310,.74,teja)}
      ${coche(333,327,1.12)}
      ${trazo('M163 314V350M191 319V349M561 303V349M580 304V353','none',teja,2)}
    ` : `
      ${trazo('M110 324H608V330H110Z',pino)}
      ${solar ? trazo('M253 324V158H471V324M251 192L290 158M470 192L437 158','none',tinta,4)+
        trazo('M223 155L498 130L499 140L224 165Z','#639599')+
        repetir(8,i=>trazo(`M${232+33*i} ${155-3*i}v8`,'none',papel,2)) : ''}
      ${arbol(198,323,.94)}
      ${arbol(530,323,1.11,true)}
      ${n===4 ? `
        ${trazo('M310 323H408L384 372H335Z','#d8ecee','#3f7580',2)}
        ${trazo('M308 328H410M319 335H399M327 342H390','none','#528494',2)}
        ${repetir(3,i=>grupo(324+36*i,236-(i%2)*21,1,trazo('M0 0V63M-6 56L0 63L6 56','none','#346c84',3)))}
      ` : ''}
      ${n===6 ? `
        ${trazo('M301 323H416V330H301Z',teja)}
        ${trazo('M357 345V386M350 352L357 345L364 352','none',teja,2)}
        ${trazo('M33 239H88V302H33Z','#efbf71')}
        ${ovalo(52,255,11,11,teja)}
        ${mancha('M34 301V273L49 281L69 260L87 281V301Z',pino)}
      ` : ''}
      ${n===7 ? directorio(297,324,.9)+repetir(3,i=>grupo(305+i*52,159,1,
        trazo('M0 0V12M-6 12H6L10 21H-10Z',teja)+mancha('M-7 22L-24 67H24L7 22Z','#f4d88c88'))) : ''}
      ${cafe ? terraza(557,322,.75,true) : ''}
      ${n===8 ? terraza(160,322,.75) : ''}
      ${persona(n===7?347:279,324,.88,teja,1)}
      ${persona(430,324,.97,pino,3)}
      ${n===8 ? trazo('M265 384H461M274 376L265 384L274 392M452 376L461 384L452 392','none',teja,2.6) : ''}
    `}
  `
}

export function dibujarCalle(numero, estado = 'conjunto') {
  const n = Number(numero)
  if (!Object.hasOwn(notas, n)) return ''
  const vista = estado==='corte' ? 1 : estado==='activacion' ? 2 : 0
  const nota = notas[n][vista]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 480" role="img"
    aria-label="${vista===1?'Sección':'Perspectiva'} conceptual. ${nota}."
    stroke-linejoin="round" stroke-linecap="round">
    ${vista===1 ? seccion(n) : perspectiva(n,vista===2)}
    <text x="360" y="459" text-anchor="middle" fill="#67422f" font-family="Georgia, serif" font-size="26" font-style="italic">${nota}</text>
  </svg>`
}
