// M8-42 · 74/A1-01. El contorno registrado es de octubre; la aérea Esri
// sirve para trasladar proporciones relativas, no para desplazar el terreno.
const points = [
  [-231.014,-144.009], [-208.072,-148.170], [-205.464,-142.449],
  [-191.907,-144.789], [-180.958,-93.301], [-217.457,-86.540],
];

// Frente estimado de paños rectangulares. Las coordenadas de vano se miden
// desde el primer vértice de la arista; el cierre queda detrás del paramento.
function elevation(edge, centres, doorway) {
  return {
    edge, plain: true,
    bays: centres.map((x, i) => {
      const door = i === doorway;
      return {x, w: door ? 2.05 : 1.8, h: door ? 2.95 : 1.95,
        b: door ? .08 : 1.0, rect: true, noBars: true,
        fillColor: door ? '#706e65' : '#7f8986', frameColor: '#ddd8ca', frameWidth: .10};
    }),
  };
}

// Las cotas se alojan en el cuerpo de 6.20 m del inventario. La observación
// fotográfica identifica niveles y ritmos; no aporta una escala de levantamiento.
const plaster = '#dad6c9';
const trim = '#c8c4b5';
const plinth = '#9e9786';
const glazing = '#414b48';
const frame = '#a5a89d';
const centre = Math.hypot(...points[4].map((value, axis) => value - points[5][axis])) / 2;
const aroundCentre = offsets => offsets.map(offset => centre + offset);

function windowBay(x, w, b, h, grid = true) {
  return {x,w,b,h,rect:true,noBars:true,recess:.16,fillColor:glazing,
    ...(grid ? {panelGrid:{columns:[.25,.50,.75],rows:[.31,.63],color:frame,width:.066}} : {})};
}

function arcade(x, {w=2.10, h=2.61, b=.08, recess=.34} = {}) {
  return {x,w,b,h,recess,noBars:true,fillColor:'#343b39',archFrameColor:plaster,
    archUpperFill:'#515954',
    panelGrid:{columns:[.50],rows:[.63],color:frame,width:.075}};
}

const serdan = {
  edge:4, plain:true, wallDepth:.34, curveSegments:7,
  // Retiene la arcada perforada y sus cierres a profundidad real en el binario.
  // Las otras caras siguen con el LOD tipológico y las cubiertas con sus mallas R1.
  liteLod:false,
  bays:[
    ...aroundCentre([-7.8,-3.9,0,3.9,7.8]).map(x=>arcade(x)),
    ...aroundCentre([-8.75,-4.38,0,4.38,8.75]).map(x=>windowBay(x,3.95,3.72,1.43)),
    ...aroundCentre([-15.15,15.15]).flatMap(x=>[
      windowBay(x,3.35,.78,1.44),
      windowBay(x,3.35,3.72,1.43),
    ]),
  ],
  bands:[{y:.24,h:.48,d:.08,color:plinth}],
  fins:[
    {x:centre,w:21.45,b:2.96,h:.24,d:1.32,color:trim,keepMeshName:true,label:'cubierta marquesina Serdán'},
    {x:centre,w:24.7,b:6.07,h:.42,d:.42,color:plaster,keepMeshName:true,label:'cubierta coronamiento central Serdán'},
    ...aroundCentre([-12.25,12.25]).map(x=>(
      {x,w:1.08,b:.02,h:6.73,d:.42,color:trim,keepMeshName:true,label:'muro pilastra del coronamiento Serdán'}
    )),
  ],
};

function lateral(edge, centres, arched) {
  return {edge,plain:true,curveSegments:6,
    bays:centres.flatMap((x,i)=>[
      arched.includes(i)
        ? arcade(x,{w:1.78,h:2.55,recess:.20})
        : windowBay(x,1.52,.89,1.48,false),
      windowBay(x,2.15,3.74,1.37),
    ]),
    bands:[{y:.24,h:.48,d:.08,color:plinth}],
  };
}

const equipment = [
  [-197.9,-122.7], [-196.8,-122.9], [-195.9,-122.9],
  [-214.5,-124.1], [-214.15,-125.3], [-188.0,-113.5], [-187.4,-111.2],
].map(([x,z]) => ({x,z,w:.56,d:.65,h:.5,baseOffset:.05,color:'#a5a59a'}));

export const C33_74 = {
  id: 'A1-01', evidence:'C33/20261210-modelado', points, holes: [], height: 6.2, uncertainty: 3.5,
  color: '#dad6c9', roofColor: '#e8e5da', liteLod: true,
  surfaceMaterial: {metalness: 0, roughness: .95},
  sources: [
    'calco/referencia.webp', 'ajuste-visual/C33.jpg', 'cuadras/C33-inventario.jpg',
    'evidence/A1-01/20261006-01-cierre.json', 'evidence/A1-01/20261006-02-registro.json',
    'evidence/C33/20261210-modelado/ficha.json',
    'https://bernardofigueroa.blogspot.com/2011/10/el-centro-de-la-ciudad-de-hermosillo.html',
    'https://www.mexicoenfotos.com/antiguas/sonora/hermosillo/oficinas-federales-MX13229838202547',
    'https://www.mexicoenfotos.com/antiguas/sonora/hermosillo/palacio-federal-MX14842725524980',
  ],
  // Aristas registradas: Pino Suárez (3), Aquiles Serdán (4) y Rosales (5).
  facades: [
    elevation(0, [6.5,15.5]), elevation(2, [6.8]),
    lateral(3, [5,12,19,26,33,40,47], [3,4,5]),
    serdan,
    lateral(5, [5.4,12.3,19.2,26.1,33,39.9,46.8,53.7], [2,3,4,5,6]),
  ],
  // Los anillos se escriben SO, SE, NE, NO. Ambos descansan sobre la tapa
  // superior de la losa (h + 0.05); las cotas verticales son hipótesis.
  hippedCaps: [
    {
      id: 'H74-R01',
      corners: [[-208.49,-108.23],[-195.99,-110.43],[-201.38,-130.85],[-214.41,-128.36]],
      crown: [[-204.80,-113.29],[-200.00,-114.26],[-203.86,-126.38],[-208.26,-125.70]],
      rise: 1.25, slopeColor: '#d3d2c3', crownColor: '#8d9889',
    },
    {
      id: 'H74-R02',
      corners: [[-204.91,-98.38],[-196.29,-100.34],[-198.54,-107.01],[-206.63,-105.34]],
      crown: [[-204.21,-100.32],[-198.19,-101.73],[-199.08,-104.61],[-205.10,-103.35]],
      rise: .85, slopeColor: '#c2c4b6', crownColor: '#939f93',
    },
  ],
  roofDetails: equipment,
  fabrica: {fecha:'2026-12-10', tipologia:'Palacio Federal, frente art déco documentado', fotoCalle:true},
  hypothesis: {
    id:'H74-C33', status:'frente Serdán documentado, dimensiones estimadas',
    measured:false, photoreal:false, generic:false,
    observed:'El inventario registra una planta quebrada de seis vértices. En la foto aérea hay una cubierta clara, un remate central largo con cuatro faldones, otro rectángulo menor al sur y grupos de puntos con sombra. La foto publicada en 2011 y las postales muestran dos niveles hacia Serdán, arcos en planta baja, marquesina, bandas de ventanas y un coronamiento central escalonado con pilastras. Las postales muestran ambas esquinas y el ritmo de los retornos.',
    estimated:'Altura base heredada 6.20 m. Los remates se ubicaron por su posición proporcional entre las esquinas del cuerpo claro. Subidas nominales 1.25 y 0.85 m. El remate menor se interpretó con cuatro faldones. Los siete volúmenes pequeños esquematizan grupos visibles. Las cotas de vanos, profundidad de jambas y vuelo, color, cancelería, número de vanos parcialmente ocultos y prolongación del ritmo lateral son estimaciones. El norte conserva la aproximación tipológica de R1.',
    inferred:'La función de remates y equipos es desconocida. El rótulo moderno, las obstrucciones temporales y la accesibilidad actual quedan fuera de la restitución.',
    unchanged:'Se conserva la planta de octubre, incertidumbre ±3.5 m y holes vacío. El registro aéreo de enero de 2024 deja residuos aparentes de 8.05 m NO, 5.86 m SO y 8.36 m SE (lectura ±0.8 m); la cubierta se ancla a la planta heredada en espera de control terrestre. Jardín, retranqueo norte y explanada continúan exteriores.',
    decision:{by:'Alejandro Puebla (criterio de modelado de Ola 5)',date:'2026-11-10',text:'Modelar lo observado en foto y completar por continuidad donde falte cobertura, con cotas estimadas.'},
  },
  note:'74/A1-01 · Palacio Federal. Frente sur de Serdán con arcada, marquesina, segundo nivel y coronamiento central documentados. Cotas estimadas.',
};
