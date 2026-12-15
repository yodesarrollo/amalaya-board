import { createContext, useContext } from 'react'

// Los visores independientes conservan sus controles cuando no hay tablero.
export const ControlesMapa = createContext(null)
export const useControlesMapa = () => useContext(ControlesMapa)

// Una invitación a la vista aérea abre el mismo tablero. Los enlaces de
// espacio e inventario mantienen su encuadre y escenario originales.
export function escenarioDeEntrada() {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location?.search)
  return q.get('propuesta') === 'amalaya' && !q.has('espacio') && !q.has('pac') ? 'amalaya' : 'actual'
}
