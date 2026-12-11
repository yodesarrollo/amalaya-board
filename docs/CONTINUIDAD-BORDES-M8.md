# M8-09 · Acta de continuidad de calles, banquetas y transiciones

Verificación integral de continuidad peatonal, vial y de colisiones sobre `main` (`worldSha256`: `8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`), reproducible mediante `node scripts/pruebas-transiciones-m8.mjs`:

## Resultados verificados

| Rubro comprobado | Resultado observado | Evidencia / script |
|---|---|---|
| Cobertura de banquetas | **33 / 33** mallas `Ajuste visual · sidewalk · C01..C33` presentes | `scripts/pruebas-transiciones-m8.mjs` |
| Rutas oficiales (`R-000`–`R-003`) | **4 / 4** rutas (**37** puntos por `lng/lat`, **33** tramos consecutivos recorridos con `moveSafely`) con `0` bloqueos, `0` huecos de suelo y `Number.isFinite` en todas las muestras | `public/levantamiento/visor/data/amalaya-routes.json` |
| Sonda histórica `M8-40` en `[-23, -96.8]` | Apoyo directo confirmado sobre `Ajuste visual · sidewalk · C30` en `y = 0.09 m` (`blocked: false`) | `scripts/pruebas-transiciones-m8.mjs` |
| Entradas directas Lote 4b | `C32-P01` (`[-127.2346, -86.52]`), `C25-B58` (`[69.736, -125.087]`) y `C25-B57` (`[117.165, -134.37]`) sobre sus banquetas `C32`/`C25` sin colisión | `sector-visor.js`, `pruebas-transiciones-m8.mjs` |
| Recorrido longitudinal intra-cuadra `C25` | **1** recorrido continuo sobre acera Serdán `C25` (`[69.736, -125.087] → [117.165, -134.37]`, `48.3 m`, origen y destino sobre `sidewalk · C25`, `0` colisiones) | `scripts/pruebas-transiciones-m8.mjs` |
| Espacio público `PL-GA` | Grupo `Plaza Hidalgo · PH-01` (`plazaPresent: true`) íntegro con entorno vial R-001/R-002/R-003 transitable | `evidence/PL-GA/20261006-01-cierre.json` |
| Red de cruces inter-cuadra | **21 / 21** transiciones entre cuadras vecinas verificando superficie real origen (`sidewalk · Cfrom`) → destino (`sidewalk · Cto`), `0` colisiones, `5` muestras de junta documentada de `0.02 m`, salto vertical máximo `0.065 m` | `scripts/pruebas-transiciones-m8.mjs` |

## Red de transiciones inter-cuadra probadas (21)

- **Sector Lote 4b / Serdán / Centro-norte (7):** `C31↔C30` (`[-23, -105.4] → [-23, -96.3]`), `C31↔C25` (`[40.009, -125.68] → [47.955, -129.252]`), `C31↔C32` (`[-96.565, -157.336] → [-107.904, -157.192]`), `C32↔C01` (`[-103.163, -91.473] → [-101.304, -81.912]`), `C32↔C02` (`[-154.596, -81.413] → [-170.906, -67.545]`), `C32↔C30` (`[-99.955, -91.902] → [-86.421, -84.654]`), `C25↔C24` (`[133.714, -137.487] → [136.781, -129.882]`).
- **Sector Centro / Obregón / Chihuahua (5):** `C30↔C20` (`[19.239, 13.974] → [15.375, 21.581]`), `C20↔C22` (`[73.996, 35.267] → [78.163, 35.377]`), `C24↔C26` (`[169.459, -136.412] → [170.107, -144.577]`), `C26↔C27` (`[210.666, -152.635] → [210.479, -144.77]`), `C27↔C28` (`[246.891, -50.213] → [255.697, -46.008]`).
- **Sector Sur / Poniente (9):** `C04↔C05` (`[-203.455, 133.847] → [-190.114, 131.047]`), `C05↔C06` (`[-148.666, 103.049] → [-134.129, 102.816]`), `C06↔C08` (`[-96.813, 94.294] → [-92.167, 95.035]`), `C08↔C09` (`[-37.475, 78.381] → [-32.295, 84.685]`), `C09↔C10` (`[-54.422, 145.439] → [-63.14, 149.582]`), `C14↔C15` (`[-1.353, 218.944] → [4.955, 219.955]`), `C15↔C16` (`[40.105, 224.189] → [49.047, 223.159]`), `C16↔C17` (`[83.565, 246.264] → [87.712, 246.477]`), `C18↔C29` (`[170.462, 39.397] → [176.642, 36.466]`).
- Adicionalmente, las juntas específicas de `C15` y `C23` conservan sus pruebas independientes en `scripts/pruebas-juntas-c15.mjs` y `scripts/pruebas-c23-junta.mjs`.

## Restricciones y límites explícitos

- **Junta de `0.02 m` entre banqueta y vial:** `generar-ajuste-visual.py` conserva una separación de `0.02 m` entre guarnición/banqueta y calzada; la navegación en caminata mantiene `y = 0.08` sobre esos milímetros de transición cuando el rayo central cae exactamente en la costura.
- **Borde oriental `C25↔C26` sobre Guerrero:** condicionado sin extensión de paseo (borde evaluado en el paquete R2 `228a86a` de `M8-38`, documentado en [C25-MODELADO.md](C25-MODELADO.md) y `public/levantamiento/cuadras.json`); permanece explícitamente excluido de cruce peatonal automático.
- **Alcance de medición:** esta verificación digital comprueba continuidad geométrica y ausencia de colisiones en la escena 3D compilada; no certifica anchos libres, rampas, pendientes reales ni accesibilidad física en vía pública.
