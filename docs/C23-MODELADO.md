# M8-33 · Cuadra 12 / C23 · Chihuahua / Calle Obregón

Documentación de conciliación de la cuadra `12/C23` (CVEGEO `2603000013352015`), folio **M8-33**:

## Unidades y módulos integrados

- **47/B3-02 (`c23-47-fachada.js` + `paramento-data.js`):** fachada histórica y volumen de inventario integrados sin colisión invasiva.
- **48/B3-03 (`c23-48-data.js`):** modelo detallado (`48-oriente` hasta `[151.35, 0.791]`), fuera de la huella de `50/EB-SE` con junta bilateral probada.
- **49/EB-NE (`c23-49-data.js` + `openLots` en `cuadra-detail-data.js`):** esquina noreste documentada como recinto abierto con muro de mampostería y rejas visibles (`recorrido-R002-P01-P02`), sin cubierta sólida inventada.
- **50/EB-SE (`c23-50-data.js` + `paramento-data.js`):** esquina sureste conservando sus `125` colisiones propias y junta separada respecto a `48/B3-03` (`[151.568, 0.776]`).

## Acceso, verificación y límites

- Botón «3D detallado» en `public/levantamiento/modelo-completo.js`: usa el enlace dedicado de C23 (`data-c23-walk`).
- Junta bilateral `48/50`, no traslape de huellas, profundidades R7 y `125` colisiones de `EB-SE` verificadas en `scripts/pruebas-c23-junta.mjs`.
- Límites: fecha de captura en `EB-NE` sin confirmar y cotas geométricas obtenidas por lectura visual sin levantamiento topográfico físico.
