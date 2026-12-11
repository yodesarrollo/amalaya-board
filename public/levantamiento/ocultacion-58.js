// Ensayo para Sol. Llamar después de ensamblar el paramento de la escena detallada.
export function prepararVisibilidadSerHsbc(escena) {
  const contexto = escena.children.find(objeto =>
    objeto.name === 'Hermosillo · contexto OSM a escala y hitos distantes procedurales');
  const duplicados = contexto?.children.filter(objeto =>
    objeto.name === 'Banco HSBC · masa de contexto OpenStreetMap; altura interpretada') ?? [];
  let paramentoPresente = false;
  escena.traverse(objeto => {
    if (objeto.visible && objeto.userData.buildingId === 'SER-HSBC') paramentoPresente = true;
  });
  if (!paramentoPresente || duplicados.length !== 1) return false;
  duplicados[0].visible = false;
  return true;
}
