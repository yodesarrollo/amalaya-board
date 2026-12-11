// M8-45 R2 · 83/C1-13; identificador histórico 82. Acabado del paño hacia el patio observado desde el sur.
const turquoise='#8ddbd4',purple='#60405f';
const bands=[{y:.35,h:.7,d:.04,color:purple},{y:5.25,h:.16,d:.04,color:purple},{y:5.85,h:.16,d:.04,color:purple},{y:6.08,h:.16,d:.04,color:purple}];
export const C06_83 = {block:'C06',evidence:'C1-13/20261029-ola1',buildings:[{
  id:'C1-13',height:6.2,color:turquoise,roofColor:'#bcbcb2',uncertainty:3,keepDetails:true,keepGrilles:true,roundCorners:{3:1.4},
  ticketNumber:83, boardNumber:82,
  walkEntry:{id:'C1-13',name:'Fachada turquesa · frente sur',lat:29.0752061,lon:-110.9557688,headingDegrees:0,captureDate:'diciembre de 2023'},
  hypothesis:{observed:'Cuatro vanos rectangulares al sur con herrería y semicírculos pintados. Esquina curva, arcos profundos con impostas, pilastra rematada al este, barandal superior y muro gris hacia el patio oeste.',estimated:'Altura de 6.2 m, radio de esquina, profundidades, reparto de los vanos, sección de molduras y tono de gris hacia el patio.',unconfirmed:'La distribución interior y la configuración de la cubierta posterior.',measured:false},
  sources:['ajuste-visual/C06.jpg','evidence/C1-13/20261029-ola1/82-sur-fuente-202312.jpg','evidence/C1-13/20261029-ola1/82-este-fuente-202312.jpg'],
  facades:[{edge:0,plain:true,bays:[]},{edge:1,plain:true,bays:[],wallColor:'#969a9b'},{edge:2,plain:true,bays:[],bands},{edge:3,plain:true,bays:[],bands},{edge:4,plain:true,bays:[],bands}],
  note:'82/C1-13: masa turquesa con zócalo y cornisas morados, esquina suroriental redondeada hacia dentro de la huella histórica. Contorno de cinco puntos ajustado a calle, altura nominal 6.2 m e incertidumbre ±3 m conservadas; radios y bandas estimados visualmente, no medidos. Lateral este visto parcialmente: impostas de jambas y coronación escalonada de la pilastra con vuelos estimados. El paño ciego oeste es gris hasta el giro a la fachada sur. Cubierta posterior sin verificar.'
 }]};
