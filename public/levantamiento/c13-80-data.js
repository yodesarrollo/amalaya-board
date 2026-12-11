// M8-43 · 80 en la tarjeta / 78 en el visor de 0835523. Dueño estable D1-07.
const outline = [[-229.189,198.021],[-204.943,194.640],[-198.947,231.826],[-223.975,234.686]];
const mix = (a,b,t) => a.map((value,i)=>value+(b[i]-value)*t);
const at = (u,v) => mix(mix(outline[0],outline[1],u),mix(outline[3],outline[2],u),v);
const rect = (u0,v0,u1,v1) => [at(u0,v0),at(u0,v1),at(u1,v1),at(u1,v0)];

const westDoor = {
  x:1.3,w:1.25,h:2.6,b:.05,rect:true,noBars:true,
  fillColor:'#a0afb7',frameColor:'#dddcd2',
  ribbedLeaf:{count:9,ribColor:'#677581',headColor:'#aeb8bc',handleColor:'#373833'},
};
const westEave = {depth:.50,color:'#a6b1ad',rafterColor:'#d4d4c9',spacing:1.62};

export const C13_80 = {
  block:'C13', evidence:'tanda78-83-20261028', buildings:[{
    id:'D1-07', height:4, color:'#deded4', roofColor:'#e7e8df', uncertainty:3, facades:[],
    surfaceMaterial:{metalness:0, roughness:.95},
    sources:['ajuste-visual/C13.jpg','evidence/D1-07/d107-este-202601.jpg','evidence/D1-07/d107-oeste-202312.jpg','calco/referencia.webp'],
    // Identificadores de secciones del paquete histórico preservados para sus firmas de malla y colisión.
    sections:[
      {part:'78-servicio-oeste', points:rect(0,0,.32,.45), height:3.1, gableRise:.6, color:'#b96f60', roofColor:'#a8b4af', facades:[
        {edge:0,plain:true,gableRise:.6,projectingEave:westEave,bays:[westDoor],bands:[
          {y:.12,h:.22,d:.08,color:'#dfdfd4'},
          {x:.29,w:.58,y:1.30,h:2.60,d:.14,color:'#dfdfd4',label:'encuentro del murete'},
        ]},
        {edge:2,plain:true,gableRise:.6,bays:[]},
      ]},
      {part:'78-cuerpo-gris-norte', points:rect(.32,0,1,.4), height:3.5, color:'#d9d9ce', roofColor:'#a9b9b0', facades:[]},
      {part:'78-cubierta-clara-sur', points:rect(.32,.4,1,1), height:4, color:'#e2e3d8', roofColor:'#edeee5', facades:[]},
    ],
    hypothesis:{
      id:'M8-43-D1-07', measured:false, generic:false, photoreal:false,
      observed:'Testero oeste rojizo, puerta de estrías verticales con manija derecha y franja superior, alero con cabios y encuentro del murete. En la aérea se diferencian cubiertas claras y grises, con un espacio descubierto al suroeste.',
      estimated:'Subdivisión en tres cuerpos y alturas de 3.10, 3.50 y 4.00 m. Flecha virtual de 0.60 m; vuelo, separación y sección de cabios estimados. Incertidumbre heredada de la envolvente de ±3 m.',
      hypothesis:'La correspondencia de los apoyos y el cerramiento que se entrevén desde el este con la subdivisión interior sigue abierta.',
      unchanged:'Tres sólidos del paquete tanda78-83 y su patio suroeste. La subdivisión visual no delimita predios.',
    },
    note:'D1-07 · Puerta estriada y alero con cabios visibles en el testero oeste. Tres cuerpos de cota estimada y patio abierto al suroeste.',
  }],
};
