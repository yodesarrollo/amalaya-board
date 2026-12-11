# Entrega final · Meta M8 (`Amalaya · Mundo 3D completo`)

Documento de cierre e índice operativo para Dirección sobre el polígono **Amalaya (33 cuadras · 139 inmuebles de inventario + Plaza Hidalgo `PL-GA`)**, publicado en GitHub Pages desde la rama `main` de `yodesarrollo/amalaya-board`.

---

## 1. Accesos directos al mundo publicado

- **Tablero y mapa operativo:** [https://yodesarrollo.github.io/amalaya-board/](https://yodesarrollo.github.io/amalaya-board/)
- **Vista ligera completa del conjunto (escritorio y celular):** [https://yodesarrollo.github.io/amalaya-board/modelo-completo.html](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html)
- **Identificación por cuadra y números provisionales (1–141):** [https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?identificar=1](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?identificar=1)
- **Visor 3D detallado a nivel de calle:** [https://yodesarrollo.github.io/amalaya-board/levantamiento/visor/](https://yodesarrollo.github.io/amalaya-board/levantamiento/visor/)
- **Recorrido 360° de las 4 rutas (39 panorámicas activas):** [https://yodesarrollo.github.io/amalaya-board/recorrido/](https://yodesarrollo.github.io/amalaya-board/recorrido/)
- **Exploración pública integrada:** [https://yodesarrollo.github.io/amalaya-board/explorar.html](https://yodesarrollo.github.io/amalaya-board/explorar.html)
- **Seguimiento por bloque:** [https://yodesarrollo.github.io/amalaya-board/seguimiento-3d.html](https://yodesarrollo.github.io/amalaya-board/seguimiento-3d.html)

---

## 2. Identificación del corte vigente y versión anterior recuperable

| Parámetro | Corte final completo (33/33 cuadras) | Versión anterior recuperable (30/33 cuadras) |
|---|---|---|
| **Etiqueta Git anotada** | `m8-corte-final-2026-12-11` *(por etiquetar en `main` tras aprobar y fusionar PR #168)* | `m8-corte-previo-30-cuadras` *(publicada en `origin`, objeto `21e91014482e...`)* |
| **Commit de geometría / base** | `c83563370d5dd0129de448c63f67a49540740922` (PR #167) + cierre documental PR #168 | `b68c1d3bce95bc9c65d70a71dc6f105f46bd9d91` (PR #165) |
| **Manifest `version`** | `d0717097b621` | `f422390acee3` |
| **`worldSha256` (`world.js`)** | `8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912` | `93f6a56b97226fd48173ad5ef9b448f826a71569c0cade948d665ab292f47c14` |
| **Paquete móvil (`modelo-ligero-movil.bin`)** | `1,120,025 / 1,199,500 B` (`392,430 / 403,250 B gzip`) · `sha256: 3b34dd76ccdb...` | `1,100,238 / 1,192,500 B` (`382,686 / 400,750 B gzip`) · `sha256: 6b55afecc485...` |
| **Triángulos vista ligera** | `67,815` (`actualTriangles: 67,791`) · `101` módulos fábrica | `66,040` (`actualTriangles: 66,016`) · `99` módulos fábrica |

---

## 3. Índice de recibos, auditorías y recuperación

1. **Cobertura completa por cuadra y por inmueble (`M8-08` · 33/33 `C01..C33-MODELADO.md`, visores por cuadra y 139/139 inmuebles):**
   → [MATRIZ-COBERTURA-M8.md](MATRIZ-COBERTURA-M8.md) (reproducible con `node scripts/conciliar-cuadras-m8.mjs`)
2. **Continuidad de calles, banquetas, rutas y transiciones (`M8-09` · 33/33 banquetas, 4/4 rutas / 37 puntos, 21 cruces inter-cuadra):**
   → [CONTINUIDAD-BORDES-M8.md](CONTINUIDAD-BORDES-M8.md) (reproducible con `node scripts/pruebas-transiciones-m8.mjs`)
3. **Verificación real en computadora y celular (`M8-11` · escritorio `1366×860`, móvil `440×956`, 15 capturas y respaldo sin WebGL):**
   → [ACTA-VERIFICACION-M8-11.md](ACTA-VERIFICACION-M8-11.md)
4. **Ensayo y procedimiento paso a paso de recuperación por versión (`M8-21` · vuelta atrás a `m8-corte-previo-30-cuadras` / `b68c1d3` y restauración):**
   → [ACTA-RECUPERACION-M8-21.md](ACTA-RECUPERACION-M8-21.md)

---

## 4. Recuento final de cumplimiento

- **Cuadras integradas:** **33 / 33** (`C01`–`C33`), todas con documento `docs/C*-MODELADO.md`, malla de banqueta `Ajuste visual · sidewalk · C01..C33` y visor por parámetro `?cuadra=`.
- **Inmuebles e identificadores:** **139 / 139** inmuebles únicos del inventario (`cuadras.json` / `asignaciones.json` / `seguimiento-3d.json`), **140** registros en `seguimiento-ligero.json` (incluye espacio público `PL-GA`) y **141** identificadores provisionales visuales (incluye frentes de `EB-SW`).
- **Rutas y panorámicas:** **4 / 4** rutas (`R-000`–`R-003`), **37 / 37** puntos en `amalaya-routes.json`, **39 / 39** panorámicas únicas `.jpg` verificadas con HTTP 200 en `/recorrido/`.
- **Cadena de integración y CI en GitHub Actions:**
  - PR #165 (`b68c1d3`, run [`48849924623`](https://github.com/yodesarrollo/amalaya-board/actions/runs/48849924623)): Lote 4a (`C24`, `C26`, `C27`, `C33` → 30/33 cuadras).
  - PR #166 (`984a9c0`, run [`48854761563`](https://github.com/yodesarrollo/amalaya-board/actions/runs/48854761563)): Lote 4b (`C25`, `C31`, `C32` → 33/33 cuadras / 139 inmuebles).
  - PR #167 (`c835633`, run [`48859148266`](https://github.com/yodesarrollo/amalaya-board/actions/runs/48859148266)): Ola 6 (`M8-08` conciliación + `M8-09` bordes y transiciones).
  - PR #168 *(cierre documental en integración)*: documentación de Ola 7/8 (`M8-11`, `M8-21`, `M8-12`) para completar la entrega de los 55 folios de Meta M8 y etiquetar `m8-corte-final-2026-12-11` al fusionar en `main`.

---

## 5. Documentación de límites y consideraciones

- **Alcance geométrico del levantamiento:** Las envolventes, patios y banquetas provienen de ortofoto, cartografía de referencia y panorámicas Street View disponibles; constituyen un levantamiento digital provisional y no sustituyen levantamiento topográfico ni deslinde legal/catastral.
- **Límites documentados de continuidad:** Se conserva la junta técnica de `0.02 m` entre guarnición/banqueta y calzada en `generar-ajuste-visual.py`, y el borde oriental `C25↔C26` sobre Guerrero permanece sin extensión de paseo según registro de [C25-MODELADO.md](C25-MODELADO.md) y [CONTINUIDAD-BORDES-M8.md](CONTINUIDAD-BORDES-M8.md).
- **Límites observados en visor web:** Los tiempos medidos del visor 3D completo corresponden a Chromium headless con rasterizador SwiftShader (`26.6–28.2 s`), sin sustituir pruebas de rendimiento sostenido en teléfonos físicos reales; en `/explorar.html` escritorio el desbordamiento por `.tour-progress > i` (`scrollWidth: 6539`) seguía presente al corte `1,643 ms` mientras continuaba inicializando rutas/mapa (sin afectar `modelo-completo.html`, `/`, `/levantamiento/visor/`, `recorrido/` WebGL ni celular `440×956`); en `recorrido/ --disable-gpu` a `440 px` el texto inferior queda recortado en el borde derecho; `/recorrido/despues/<id>.jpg` devuelve HTTP 404 controlado mostrando `"Render en camino"` donde aún no hay render futuro asignado.
