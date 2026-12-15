// Vista de localización en metros. Este hacia la derecha, sur hacia abajo.
// Contorno y anclas redondeados de src/territorio.js, láminas 3 y 4 de PG.
// Manzanas y vías de recorrido/sitios.json (OSM). x = (lng+110.9547151)*97200,
// z = (29.076115-lat)*110950. La vía 545173384 prolonga Yáñez según C06–C08.
const nucleo='M159,-129 167,-129 171,-116 192,23 123,42 101,53 109,105 92,145 86,198 -32,201 -34,193 -63,192 -66,155 -86,147 -111,155 -131,154 -133,118 -104,110 -89,98 -94,46 -87,25 -88,-27 -6,-46 -4,-52 16,-61 16,-96 21,-101 47,-100 51,-109 91,-112 93,-116 112,-116 119,-123Z'
const manzanas=[
  'M104,139 108,158 165,212 154,218 132,208 108,173 91,166 76,168 63,166 67,148 95,95 81,50 167,27 177,65 109,88 112,98Z',
  'M74,17 204,9 79,44Z',
  'M372,32 370,51 366,54 287,53 202,65 201,61 197,62 195,59 182,60 173,25 231,10 295,5 296,26Z',
  'M187,3 184,-45 291,-48 293,-4Z',
  'M374,-54 183,-48 176,-138 373,-178 379,-132Z',
  'M232,-157 158,-142 153,-207 228,-215Z',
  'M-157,23 -204,28 -217,-59 -171,-68Z',
  'M73,9 64,-39 110,-41 117,7Z',
  'M90,172 93,201 81,259 43,250 60,170Z',
  'M151,-140 49,-120 37,-195 146,-206Z',
  'M-88,-92 -99,-176 29,-190 42,-119Z',
  'M-77,22 -87,-85 44,-109 65,11Z',
  'M48,169 6,170 0,74 75,52 87,96Z',
  'M-57,174 -51,89 -7,77 -1,171Z',
  'M179,-48 63,-43 50,-113 173,-137Z',
  'M4,243 5,175 48,173 37,250Z',
  'M-61,228 -58,179 -1,176 -1,241Z',
  'M74,44 67,49 -2,69 -11,23 70,17Z',
  'M-92,96 -95,63 -93,30 -19,25 -10,71Z',
  'M123,7 117,-42 179,-44 183,4Z',
  'M-135,113 -57,90 -65,175 -128,181Z',
  'M-128,186 -66,179 -67,226 -123,229Z',
  'M-170,-174 -110,-180 -99,-92 -155,-81Z',
  'M-153,-71 -98,-83 -90,-33 -87,12 -140,22Z',
  'M-202,42 -155,38 -149,120 -186,161Z',
  'M-163,144 -148,131 -143,120 -130,250 -163,253 -178,197 -180,165Z',
  'M-139,36 -98,32 -99,61 -136,76Z',
  'M-136,80 -99,65 -96,97 -134,107Z'
].join('')

// Cada rótulo se orienta sobre su segmento y es parte del mismo botón.
const ejes=[
  ['obregon','Álvaro Obregón','M-91 30L-77 27 -16 21 69 14 186 6',[[126,9.8,-4,'Obregón']]],
  ['garmendia','Garmendia','M47 -115L54 -69 58 -40 69 14 74 46 86 88 87 93 86 97 85 101 57 159 54 165 52 172',[[71.5,128.6,-64,'Garmendia']]],
  ['chihuahua','Chihuahua','M58 -40L181 -48',[[119,-44,-3.8,'Chihuahua']]],
  ['abasolo','Abasolo','M176 -141L179 -90 181 -48 186 6',[[178.4,-94,87,'Abasolo']]],
  ['yanez','Yáñez','M-87 -35L-84 6 -85 17 -91 30 -95 39 -97 55 -97 67 -95 85 -92 98',[[-85,-4,86,'Yáñez']]],
  ['alvarez','Juan Álvarez','M-16 21L-6 71 0 174',[[-3,123,86.6,'Juan Álvarez']]],
  ['mina','Francisco Javier Mina','M-53 85L-61 177',[[-57,131,-85,'Mina']]],
  ['sufragio','Sufragio Efectivo','M-92 98L-53 85 -6 71 74 46 167 21 190 14',[[42,56,-17.3,'Sufragio'],[102,38.6,-15,'Efectivo']]],
  ['salido','Felipe Salido','M-61 177L0 174 52 172 76 172 90 172',[[-2,174.5,-2.5,'Felipe Salido']]],
  ['serdan','Aquiles Serdán','M47 -115L118 -130 159 -139 176 -141',[[110,-128,-11.6,'Aquiles Serdán']]]
]

export function plano(destino,calle,elegir) {
  const vias=ejes.map(([id,nombre,d,rotulos])=>{
    const r=rotulos.map(([x,z,a,txt])=>`<text transform="translate(${x} ${z}) rotate(${a})" dy=".34em">${txt}</text>`).join('')
    return `<g class="eje" role="button" tabindex="0" data-calle="${id}" aria-label="${nombre}" aria-pressed="${calle===id}">
      <title>${nombre}</title>
      <path class="toque" d="${d}"/><path class="canto" d="${d}"/><path class="paseo" d="${d}"/>${r}
    </g>`
  }).join('')
  destino.innerHTML=`<svg class="plano-pg" viewBox="-163 -169 398 398" role="group" aria-label="Calles de la Zona Núcleo y borde de Serdán. Norte arriba." xmlns="http://www.w3.org/2000/svg">
    <style>
      svg.plano-pg{display:block;width:100%;height:auto;aspect-ratio:1;stroke:none;fill:#18493c;background:#f8f5ec;border-radius:14px;font-family:'Amalaya Montserrat',Arial,sans-serif}
      .plano-pg text{text-anchor:middle;font-size:12px;font-weight:690;pointer-events:none}
      .plano-pg path{stroke-linecap:round;stroke-linejoin:round}
      .plano-pg .eje{cursor:pointer;outline:none;--via:#265548;--acera:#fffcf3;--orilla:#588172;touch-action:manipulation}
      .plano-pg .eje[data-calle=serdan]{--via:#704914;--acera:#fff1cf;--orilla:#b07825}
      .plano-pg .eje:is(:hover,:focus-visible){--via:#fffaf0;--acera:#18493c;--orilla:#18493c}
      .plano-pg .eje[aria-pressed=true]{--via:#fffdf6;--acera:#b14927;--orilla:#943a1c}
      .plano-pg .eje path{fill:none;stroke:var(--orilla);stroke-width:18}
      .plano-pg .eje .toque{stroke:transparent;stroke-width:34;pointer-events:stroke}
      .plano-pg .eje .paseo{stroke:var(--acera);stroke-width:15.8}
      .plano-pg .eje:focus-visible .toque{stroke:#d5a949;stroke-width:24}
      .plano-pg .eje text{fill:var(--via);stroke:var(--acera);stroke-width:3;paint-order:stroke;letter-spacing:-.12px}
      .plano-pg .eje:is([data-calle=alvarez],[data-calle=garmendia]) text{font-size:11.3px}
      .plano-pg .ancla{font-size:10.8px;letter-spacing:.12px}
      .plano-pg .guia{font-size:10px;letter-spacing:.6px}
    </style>
    <path d="${manzanas}" fill="#edeadf" stroke="#e1ddcf" stroke-width=".8"/>
    <path d="${nucleo}" fill="#d9e5d4" stroke="#668270" stroke-width="1.2" stroke-dasharray="3 3"/>
    <path d="M66 -95L121 -101 125 -40 66 -28Z M14 77L64 65 52 120 1 141Z" stroke="#c3966b" stroke-width="1" fill="#ebd6b4"/>
    <path d="M-76 4L63 -8 64 10 -74 22Z" fill="#a0bf90"/>
    <g fill="#553b25">
      <text class="ancla" x="94" y="-68">Foro</text>
      <text class="ancla" x="31" y="104">Healy</text>
    </g>
    <text class="ancla" transform="translate(-10 5) rotate(-4.9)" dy=".32em">Plaza Hidalgo</text>
    <g transform="translate(-132 -134)">
      <text y="-8">N</text>
      <path d="M0 0L-7 23 0 18 7 23Z"/>
      <path fill="#f8f5ec" d="M0 3L0 16.8 5.4 20.9Z"/>
    </g>
    <g transform="translate(166 170)">
      <text class="guia" y="15">50 m</text>
      <path d="M-25 -5V0H25V-5M0 -4V0" fill="none" stroke="#18493c" stroke-width="1.5"/>
    </g>
    ${vias}
  </svg>`
  for (const nodo of destino.querySelectorAll('.plano-pg .eje')) {
    const activar=()=>elegir(nodo.dataset.calle)
    nodo.addEventListener('click',activar)
    nodo.addEventListener('keydown',ev=>{
      if ((ev.key===' '||ev.key==='Enter')&&!ev.repeat) {
        ev.preventDefault()
        activar()
      }
    })
  }
}
