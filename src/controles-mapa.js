import { createContext, useContext } from 'react'

// Los visores independientes conservan sus controles cuando no hay tablero.
export const ControlesMapa = createContext(null)
export const useControlesMapa = () => useContext(ControlesMapa)
