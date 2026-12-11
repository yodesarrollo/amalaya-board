// M8-36 R2 · 54/A3-09 · reconstrucción de la masa aérea sobre la planta vigente.
// Las estaciones de calle no permiten asignar vanos ni el comercio contiguo a este propietario.
export const C27_54 = {block:'C27',evidence:'M8-36/R2',buildings:[{
  id:'A3-09',height:6.2,uncertainty:3,color:'#c1b7a5',roofColor:'#c5bdab',liteLod:true,
  surfaceMaterial:{metalness:0,roughness:.96},
  // Paños provisionales sin abertura atribuida; no afirman ausencia de vanos.
  facades:[0,1,2,3].map(edge=>({edge,plain:true,ciega:true,bays:[]})),
  fabrica:{fecha:'2026-12-07',tipologia:'masa aérea con patio',fotoCalle:false},
  sources:['cuadras/C27-inventario.jpg','ajuste-visual/C27.jpg','evidence/A3-09/20261006-02-registro.json','recorrido/Qr8oDbAjuVbJnIJg-alGgQ.jpg','recorrido/TMvGKzSUcJSVhkTRRxjHIA.jpg'],
  hypothesis:{id:'M8-36-R2-54',measured:false,generic:false,
    observed:'La referencia aérea y el registro de planta ubican una masa de cubierta en la esquina Serdán–Abasolo con patio. R-000 P06 identifica el entorno del cruce; R-002 P01 ofrece vista distante y parcialmente ocluida.',
    estimated:'Huellas interpretadas a escala visual, altura heredada de 6.2 m sin medición, cubierta de tono aproximado y paños neutros provisionales.',
    pending:'Atribuir cada vano, altura de frente, material y equipo a una estación cercana del mismo edificio. El comercio contiguo queda fuera de la atribución de 54.',
    decision:{by:'Criterio de Dirección documentado en AGENTS.md',text:'Modelar el volumen visible en aérea y rotular como estimación los frentes sin atribución.'},
    unchanged:'Planta de cuatro vértices y patio abiertos; sin editar los recursos de calzada y colindancia.'},
  note:'Masa y patio cotejados en aéreas. Se requieren fotos atribuibles para resolver fachadas. Dictamen pendiente.'
}]};
