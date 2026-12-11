# M8-09 · Acta de continuidad de calles, banquetas y transiciones

Verificación integral de continuidad peatonal, vial y de colisiones sobre `main` (`worldSha256`: `8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`), reproducible mediante `node scripts/pruebas-transiciones-m8.mjs`:

## Resultados verificados

| Rubro comprobado | Resultado observado | Evidencia / script |
|---|---|---|
| Cobertura de banquetas | **33 / 33** mallas `Ajuste visual · sidewalk · C01..C33` presentes | `scripts/pruebas-transiciones-m8.mjs` |
| Rutas oficiales (`R-000`–`R-003`) | **4 / 4** rutas (**37** puntos de panorama) con `0` bloqueos, `0` huecos de suelo y `0` tramos trabados con `moveSafely` | `public/levantamiento/visor/data/amalaya-routes.json` |
| Sonda histórica `M8-40` en `[-23, -96.8]` | Apoyo directo confirmado sobre `Ajuste visual · sidewalk · C30` en `y = 0.09 m` (`blocked: false`) | `scripts/pruebas-transiciones-m8.mjs` |
| Entradas directas Lote 4b | `C32-P01` (`[-127.2346, -86.52]`), `C25-B58` (`[69.736, -125.087]`) y `C25-B57` (`[117.165, -134.37]`) más recorrido de `48.3 m` en Serdán C25 sin colisión | `sector-visor.js`, `pruebas-transiciones-m8.mjs` |
| Espacio público `PL-GA` | Grupo `Plaza Hidalgo · PH-01` (`plazaPresent: true`) íntegro con entorno vial R-001/R-002/R-003 transitable | `evidence/PL-GA/20261006-01-cierre.json` |
| Red de transiciones inter-cuadra | **24 / 24** cruces continuos en caminata (`0` colisiones, `5` muestras de junta documentada de `0.02 m`, salto máximo vertical `0.065 m`) | `scripts/pruebas-transiciones-m8.mjs` |

## Red de transiciones inter-cuadra probadas (24)

- **Sector Lote 4b / Serdán / Centro-norte:** `C31↔C30` (`[-23, -105.4] → [-23, -96.3]`), `C31↔C25` (`[35, -155] → [44, -155]`), `C31↔C32` (`[-93.6, -136] → [-105, -136]`), `C32↔C01` (`[-111.636, -89.584] → [-109.594, -80.062]`), `C32↔C02` (`[-154.596, -81.413] → [-170.906, -67.545]`), `C32↔C30` (`[-99.955, -91.902] → [-86.421, -84.654]`), `C25↔C24` (`[151.112, -140.526] → [152.537, -133.397]`), y acera continua Serdán `C25` (`[69.736, -125.087] → [117.165, -134.37]`).
- **Sector Centro / Obregón / Chihuahua:** `C30↔C20` (`[25, 13.2] → [25, 21.0]`), `C20↔C22` (`[69.8, 16.7] → [74.2, 16.7]`), `C21↔C23` (`[116.6, 7.4] → [122.9, 6.9]`), `C23↔C24` (`[179.0, -44.6] → [179.1, -48.1]`), `C23↔C28` (`[182.7, 3.9] → [187.2, 3.4]`), `C24↔C26` (`[163.5, -135.6] → [157.9, -141.8]`), `C26↔C27` (`[232, -156.5] → [231.1, -149.3]`).
- **Sector Sur / Poniente:** `C04↔C05` (`[-206.8, 108.6] → [-193.6, 111]`), `C05↔C06` (`[-147.0, 111.6] → [-134.5, 107.6]`), `C06↔C08` (`[-99, 65] → [-95.3, 64]`), `C08↔C09` (`[-10, 71.3] → [-7, 76.8]`), `C09↔C10` (`[-51.1, 89.3] → [-56.7, 90.3]`), `C14↔C15` (`[-1, 241] → [4.1, 242.5]`), `C15↔C16` (`[37.1, 250] → [43.1, 249.9]`), `C16↔C17` (`[81, 259.1] → [85.1, 261]`), `C18↔C29` (`[167.7, 26.1] → [173.1, 25.3]`).
- Adicionalmente, las juntas específicas de `C15` y `C23` conservan sus pruebas independientes en `scripts/pruebas-juntas-c15.mjs` y `scripts/pruebas-c23-junta.mjs`.

## Restricciones y límites explícitos

- **Junta de `0.02 m` entre banqueta y vial:** `generar-ajuste-visual.py` conserva una separación de `0.02 m` entre guarnición/banqueta y calzada; la navegación en caminata mantiene `y = 0.08` sobre esos milímetros de transición cuando el rayo central cae exactamente en la costura.
- **Borde oriental `C25↔C26` sobre Guerrero:** condicionado al diseño sin extensión de paseo (borde poniente parcial de `43/266` muestras en `propuestas-sol-c25.md`); permanece explícitamente excluido de cruce peatonal automático.
- **Alcance de medición:** esta verificación digital comprueba continuidad geométrica y ausencia de colisiones en la escena 3D compilada; no certifica anchos libres, rampas, pendientes reales ni accesibilidad física en vía pública.
