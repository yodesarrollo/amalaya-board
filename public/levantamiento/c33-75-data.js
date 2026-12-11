// M8-42 · 75/A1-04. La georreferencia Esri sitúa copa/sombra sobre el
// anexo registrado. El volumen procede del trazado original de inventario.
const windowAt = x => ({
  x,w:1.35,h:1.55,b:1.05,rect:true,noBars:true,
  fillColor:'#848d85',frameColor:'#d6d1c4',frameWidth:.09,
});
const closedDoor = {
  x:3.2,w:1.15,h:2.45,b:.06,rect:true,noBars:true,
  fillColor:'#746f63',frameColor:'#d6d1c4',frameWidth:.09,
};
export const C33_75 = {
  id:'A1-04',evidence:'C33/20261209-modelado',
  points:[[-206.247,-159.611],[-196.340,-161.432],[-192.950,-148.430],[-203.379,-146.609]],
  holes:[],height:6.2,uncertainty:3,
  color:'#d8d2c2',roofColor:'#d8d6c9',liteLod:true,
  surfaceMaterial:{metalness:0,roughness:.95},
  sources:[
    'calco/referencia.webp','ajuste-visual/C33.jpg','cuadras/C33-inventario.jpg',
    'evidence/A1-04/20261006-01-cierre.json','evidence/A1-04/20261006-02-registro.json',
    'evidence/C33/20261209-modelado/ficha.json',
  ],
  facades:[
    {edge:0,plain:true,bays:[closedDoor,windowAt(7.1)]},
    {edge:1,plain:true,bays:[windowAt(3.9),windowAt(9.4)]},
    {edge:3,plain:true,bays:[windowAt(6.6)]},
  ],
  roofDetails:[],
  fabrica:{fecha:'2026-12-09',tipologia:'anexo de alzado estimado',fotoCalle:false},
  hypothesis:{
    id:'H75-C33',status:'volumen de inventario y fachadas estimadas',
    measured:false,photoreal:false,generic:false,
    observed:'El registro A1-04 de octubre delimita un anexo rectangular al norte del cuerpo principal. En la georreferencia de la aérea Esri predominan copa y sombra sobre esos cuatro vértices. Se distingue cubierta clara hacia el este, sin correspondencia unívoca con el anexo inventariado.',
    estimated:'Se conserva la altura nominal de inventario de 6.20 m. El tono y la solución de cubierta plana, los cuatro paños de ventana y un cierre a nivel de piso son una hipótesis tipológica. Se desconoce el número y la posición real de vanos.',
    inferred:'La toma aérea no identifica equipos, inclinación, materiales, acceso ni uso. La hipótesis sólo describe el volumen registrado y no asigna al anexo el techo claro contiguo.',
    unchanged:'Cuatro vértices, holes vacío y tolerancia visual ±3 m de octubre. El espacio entre cuerpos queda libre. La posición sigue la planta aun donde la copa impide cotejar sus límites.',
    decision:{by:'Alejandro Puebla (criterio de modelado de Ola 5)',date:'2026-11-10',text:'Con aérea, reproducir lo visible y declarar la tipología estimada donde falte foto de calle.'},
  },
  note:'75/A1-04 · anexo de inventario; copa/sombra impide cotejar su perímetro en Esri. Altura, cubierta y frente estimados.',
};
