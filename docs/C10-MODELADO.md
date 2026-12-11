# M8-46 · Cuadra 25 / C10 · Mina / Sufragio Efectivo

Documentación de conciliación de la cuadra `25/C10` (CVEGEO `2603000013371019`), folio **M8-46**:

## Unidades y módulos integrados

- **83/D1-08 (`cuadra-detail-data.js`):** registro volumétrico provisional de dos frentes (`83-esquina-arcos` y `83-frente-naranja`, segunda parte de `tanda78-83-20261028`, alturas nominales `5.5 m` / `5.1 m`, exclusión explícita de `SIN_LOD`).
- **84/D1-09 (`c10-84-data.js`):** envolvente histórica preservada con sus revisiones propias.
- **85/D1-10 (`c10-85-data.js`):** primera pasada práctica de tres paños ciegos, zócalo y remate por superposición somera sin alterar huellas ni colisiones.
- **86/D1-11 (`c10-86-data.js`):** primera pasada práctica integrada en sucesión posterior a `85`.
- **87/D2-01 (`c10-87-data.js`):** envolvente superficial (`facadeOverlayOnly: true`, excluida de `SIN_LOD`), altura `6.2 m`, verificada cara a cara en binario ligero.
- **88/D2-02 (`c10-88-data.js`):** módulo sucesor `85→86→87→88` integrado y sellado en cadena de generaciones.

## Evidencia, pruebas y límites

- Documentos complementarios: [C10-PRACTICO-PUBLICACION.md](C10-PRACTICO-PUBLICACION.md), [CUADRA-C10-EN-EQUIPO.md](CUADRA-C10-EN-EQUIPO.md) y [OLA-C10-20261029.md](OLA-C10-20261029.md).
- Generación técnica activa registrada en `public/levantamiento/evidence/C10/actual.json`.
- Verificaciones dedicadas: `scripts/pruebas-c10-patio.mjs`, `scripts/pruebas-modelo87.mjs`, `scripts/pruebas-modelo88.mjs`, `scripts/pruebas-ligero87.mjs` y `scripts/pruebas-referencias87.mjs`.
- Límites: hipótesis prácticas de primera pasada conservadora con alturas nominales; no certifican levantamiento topográfico, accesibilidad ni aprobación estética definitiva por fachada.
