// Compact summary usable by the lightweight map and the detailed walking view.
// Keys are physical building IDs. Descriptions refer to the aerial, not street photos.
const formaVisible = {
  'C3-04': 'Cubierta en L, jardín al poniente y dos piezas sobre el ala norte.',
  'C3-05': 'Cubierta alrededor de un patio con plantas, abierto al sur.',
  'C3-06': 'Crujía blanca con pretiles y árboles detrás.',
  'C3-07': 'Dos azoteas blancas contiguas con tres piezas.',
  'C3-08': 'Dos cubiertas con distinta textura, dos piezas y terreno abierto al oriente.',
  'C3-09': 'Dos patios abiertos, franja arbolada y tres piezas sobre las azoteas.',
  'D3-01': 'Azotea blanca en cuña, con árboles entre la cubierta y la banqueta.',
  'D3-02': 'Arbolado, cubierta parcialmente visible y forma blanca alargada al oriente.',
  'D3-03': 'Cubierta gris clara junto a Garmendia.',
  'D3-04': 'Azotea blanca junto al conjunto de cubiertas que continúa al oriente.',
  'D3-05': 'Cubierta parcialmente oculta por árboles junto a Garmendia.',
  'D3-06': 'Cubierta en L en la esquina de Garmendia y Felipe Salido.',
  'D3-07': 'Pieza blanca al norte de la huella y arbolado al sur.',
  'D3-08': 'Cubierta blanca al oriente y sombra al poniente.',
  'D3-09': 'Franja clara y arbolado sobre Felipe Salido.',
  'D3-10': 'Azotea blanca alargada, detrás de D3-11.',
  'D3-11': 'Azotea blanca pequeña en el giro de Felipe Salido.',
  'D3-12': 'Azotea clara en la ladera, detrás de D3-13.',
  'D3-13': 'Azotea blanca sobre Felipe Salido.',
  'D3-14': 'Cubierta clara parcialmente sombreada sobre Felipe Salido.',
  'D3-15': 'Azotea blanca con dos piezas. La lámina termina sobre la huella.',
};

const interpretacion = {
  'C3-04': 'Hipótesis de uso: dos posibles tinacos.',
  'C3-07': 'Hipótesis de uso: dos posibles calentadores y un posible tinaco.',
  'C3-08': 'Hipótesis de uso: dos posibles tinacos.',
  'C3-09': 'Hipótesis de uso: tres posibles tinacos.',
  'D3-02': 'La forma blanca podría ser una cubierta o un vehículo.',
  'D3-11': 'La planta ajustada sobre la aérea queda dentro del contorno visual de C18 y separada de C17. La manzana estadística INEGI de C18 cubre parte de la huella.',
  'D3-12': 'El relieve del visor se ajustó localmente bajo esta casa. La pendiente física de su desplante sigue sin medirse.',
  'D3-15': 'Hipótesis de uso: dos posibles tinacos.',
};

export function notaC18(id) {
  if (id === 'C18') {
    return 'La aérea muestra las cubiertas. R-001/P14 muestra el paño azul del edificio 124. En los otros 20 edificios las fachadas se estiman por tipología. La ladera carece de cotas medidas y el uso de las piezas de azotea es hipotético.';
  }
  if (!Object.hasOwn(formaVisible, id)) return '';
  if (id === 'C3-09') {
    return 'Aérea: ' + formaVisible[id] + ' R-001/P14 muestra el paño azul de Sufragio con dos ventanas oscuras, reja parcial al oriente y acceso con visera. Resto de fachadas y altura estimados (4.0 ± 0.7 m). ' + interpretacion[id];
  }
  const estimacion = 'Fachada estimada por tipología. Altura estimada de 4.0 ± 0.7 m.';
  return ['Aérea: ' + formaVisible[id], estimacion, interpretacion[id]].filter(Boolean).join(' ');
}
