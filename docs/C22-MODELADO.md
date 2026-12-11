# M8-32 · Cuadra 11 / C22 · Sufragio Efectivo / Calle Obregón

Documentación de conciliación de la cuadra `11/C22` (CVEGEO `2603000013352037`), folio **M8-32**:

## Unidades y módulos integrados

- **43/C3-01 (`c22-43-data.js`):** módulo de edificio registrado en `CUADRA_DETAILS` con vista ligera automática (`liteLod`).
- **44/C3-02 (`c22-44-data.js`):** módulo de edificio en múltiples muros y vanos con vista ligera verificada en `scripts/pruebas-lod-ligero.mjs`.
- **45/C3-03 (`c22-45-data.js`):** módulo de esquina/frente con vista ligera verificada y paquete de fábrica completo.
- **46/OB-21 (`paramento-data.js`):** frente histórico conservado del paquete de paramento sobre Obregón.

## Acceso, verificación y límites

- Botón «3D detallado» en `public/levantamiento/modelo-completo.js`: abre `levantamiento/visor/?route=R-001&waypoint=12&heading=180&movement=walk&clean=1`.
- Presupuesto de cara/malla y vanos reales vs vista ligera comprobados en `scripts/pruebas-lod-ligero.mjs` y `scripts/pruebas-fabrica.mjs`.
- Límites: cotas, proporciones y colores son aproximaciones visuales basadas en panorámicas R-001/R-002 y aérea sin medición física de obra.
