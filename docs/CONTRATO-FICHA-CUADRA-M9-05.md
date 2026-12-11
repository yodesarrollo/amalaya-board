# M9-05 · Contrato `FichaEspacio` ↔ `cuadras.json` / `asignaciones.json` / Visores 3D

Contrato puro y verificable que enlaza las filas de `Espacios` mostradas en [`FichaEspacio.jsx`](../src/componentes/FichaEspacio.jsx) con los identificadores canónicos de cuadra (`C01`–`C33`), los edificios asignados en el levantamiento M8 (`139` registros) y los visores públicos 3D (`modelo-completo.html` y `levantamiento/visor/`), **sin modificar** `datos.jsx`, `apps-script/Code.gs`, `PESTANAS` ni el esquema productivo del Sheet `"AMALAYA - Control"`.

---

## 1. Fuentes de verdad y separación de responsabilidades

| Capa | Archivo | Contenido y alcance real |
|---|---|---|
| Contrato puro | [`src/ficha-cuadra.js`](../src/ficha-cuadra.js) | Módulo ESM sin dependencias de React, `datos.jsx` ni `config.js`. Normaliza IDs, construye URLs y resuelve vínculos 3D sin inventar asignaciones. |
| Interfaz de ficha | [`src/componentes/FichaEspacio.jsx`](../src/componentes/FichaEspacio.jsx) | Renderiza enlace(s) discreto(s) `target="_blank" rel="noreferrer"` mediante `resolverVinculo3DEspacio(espacio)` o el respaldo `"Identificar en 3D"` (`?identificar=1`). |
| Catálogo de cuadras | [`public/levantamiento/cuadras.json`](../public/levantamiento/cuadras.json) | `33 / 33` cuadras físicas (`C01`–`C33`), cada una con `id` canónico, `displayNumber` visual, `cvegeo` INEGI único y `buildingIds`. |
| Asignación de edificios | [`public/levantamiento/cuadras/asignaciones.json`](../public/levantamiento/cuadras/asignaciones.json) | `139` edificios únicos (`buildingId` + `cvegeo`), `0` duplicados y `0` huérfanos fuera de las `33` cuadras. |
| Números provisionales | [`public/levantamiento/identificadores-provisionales.json`](../public/levantamiento/identificadores-provisionales.json) | `141` referencias visuales (`139` edificios + `EB-SW-CLUB` y `EB-SW-COLEGIO` como frentes de `EB-SW`). |
| Visor 3D ligero | [`public/modelo-completo.html`](../public/modelo-completo.html) + [`public/levantamiento/modelo-completo.js`](../public/levantamiento/modelo-completo.js) | Lee `?cuadra=Cxx`, `?edificio=<id>`, `?identificar=1` y `?vista=volumen`. |
| Visor 3D caminar | [`public/levantamiento/visor/index.html`](../public/levantamiento/visor/index.html) + [`public/levantamiento/sector-visor.js`](../public/levantamiento/sector-visor.js) | Lee `?cuadra=Cxx&movement=walk&clean=1` (y opcionalmente `&edificio=<id>`). |

> **Advertencia sobre `id` canónico vs. `displayNumber`:** en `cuadras.json`, el identificador estable es `id` (`C01`–`C33`) y difiere del número visual `displayNumber` mostrado en los rótulos (`C10` tiene `displayNumber: 25`, `C25` tiene `displayNumber: 17` y `C32` tiene `displayNumber: 20`). Toda URL y todo campo estructurado del contrato usa el **`id` canónico (`C01`–`C33`)**.

---

## 2. API pública de `src/ficha-cuadra.js`

### 2.1 `normalizarIdCuadra(valor)`
Acepta valores explícitos de cuadra (`'c10'`, `'C10'`, `'Cuadra C10'`, `'cuadra 10'`, `'10'`, `10`) y devuelve el identificador canónico `'C01'`..`'C33'`, o `null` si:
- Está fuera del rango `1..33` (`0`, `'C00'`, `34`, `'C34'`, `-1`, decimales).
- Pertenece a otro prefijo del tablero o del levantamiento (`'E-001'`, `'C-10'`, `'C1-01'`).
- No corresponde a una forma inequívoca de ID de cuadra.

### 2.2 Constructores de URL (base por defecto `'/amalaya-board/'`)
- **`urlIdentificar3D(base)`** → `/amalaya-board/modelo-completo.html?identificar=1`
- **`urlVisorCuadra(cuadraId, opts)`** → `/amalaya-board/modelo-completo.html?cuadra=C10`  
  Soporta `opts` como `{ base, edificio, identificar, vista, embed }` (si `cuadraId` es `null`/`''` y `identificar` es verdadero, genera `?identificar=1`; si `cuadraId` es inválido, devuelve `null`).
- **`urlVisorEdificio(edificioId, cuadraId, base)`** → `/amalaya-board/modelo-completo.html?edificio=D1-08` (o `?edificio=D1-08&cuadra=C10` si hay `cuadraId` válida).
- **`urlCaminarCuadra(cuadraId, base)`** → `/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1` (devuelve `null` si `cuadraId` no normaliza a `C01`–`C33`).

### 2.3 `resolverVinculo3DEspacio(espacio, catalogo)`
Recibe una fila `espacio` y un catálogo opcional `{ cuadras, asignaciones, base }`. Devuelve:

```json
{
  "cuadraId": "C10",
  "edificioId": "D1-08",
  "modo": "edificio",
  "urlModelo": "/amalaya-board/modelo-completo.html?edificio=D1-08&cuadra=C10",
  "urlIdentificar": "/amalaya-board/modelo-completo.html?edificio=D1-08&cuadra=C10&identificar=1",
  "urlCaminar": "/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1"
}
```

o `null` cuando la fila no aporta ninguna coincidencia real.

#### Orden de resolución y reglas anti-falsos-positivos
1. **Campos explícitos de cuadra:** `cuadra_id`, `cuadraId`, `cuadra` → validados con `normalizarIdCuadra()`.
2. **Campos explícitos de edificio/inmueble:** `edificio_id`, `edificioId`, `inmueble_id`, `inmuebleId`, `edificio`, `inmueble` → validados contra `asignaciones`/`cuadras` si hay catálogo, o contra el patrón canónico excluyendo prefijos de hoja (`E-*`, `F-*`, `L-*`, `R-*`, `P-*`, `T-*`, `M-*`, `O-*`, `C-*`, `U-*`, `A-*`, `ESC-*`).
3. **Clave INEGI / catastral:** `cvegeo`, `clave_catastral`, `claveCatastral` → solo resuelve cuando se entrega `cuadras` en `catalogo` y coincide exactamente con un `cvegeo` de las `33` cuadras.
4. **Identificador de fila (`espacio.id`):** solo coincide si el propio `id` es `C01`–`C33` o un `buildingId` canónico (`OB-*`, `ISC-*`, `EB-*`, `CH-*`, `SER-*`, `[ABCD][1-3]-*`). Nunca confunde `E-001`..`E-999` con edificios ni cuadras.
5. **Etiqueta explícita en texto (`nombre`, `nota`, `notas`):** únicamente acepta menciones explícitas con prefijo canónico (`Cuadra C10`, `cuadra: C25`, `edificio: SER-HSBC`). Texto libre como `"Foro 10"`, `"Local 2"` o `"Cuadra 10"` (sin `C`, ambiguo frente a `displayNumber`) **no** genera vínculo.
6. **Cruce en catálogo y control de contradicciones:** si solo se conoce `edificioId` y existe catálogo, se infiere su `cuadraId` real desde `cuadras.json` / `asignaciones.json`. Si la fila declara una `cuadra_id` incompatible con la cuadra real de `edificio_id` en el catálogo, conserva `cuadraId` y descarta el `edificioId` incompatible.

---

## 3. Ejemplos verificados con los pilotos `C10`, `C25` y `C32`

| Piloto (`cuadras.json`) | `cvegeo` | Edificios en `asignaciones.json` (números prov.) | Entrada de ejemplo en `Espacios` | Resultado resuelto (`resolverVinculo3DEspacio`) |
|---|---|---|---|---|
| **`C10`** (`displayNumber: 25`, *Mina / Surfragio Efectivo*) | `2603000013371019` | `D1-08` (#83), `D1-09` (#84), `D1-10` (#85), `D1-11` (#86), `D2-01` (#87), `D2-02` (#88) | `{ id: "E-101", cuadra_id: "c10" }` | `cuadraId: "C10"`, `modo: "cuadra"`<br>`urlModelo`: `/amalaya-board/modelo-completo.html?cuadra=C10`<br>`urlCaminar`: `/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1` |
| **`C10`** (vía inmueble con catálogo) | `2603000013371019` | `D1-08` (#83) | `{ id: "E-102", edificio_id: "D1-08" }` | `cuadraId: "C10"`, `edificioId: "D1-08"`, `modo: "edificio"`<br>`urlModelo`: `/amalaya-board/modelo-completo.html?edificio=D1-08&cuadra=C10`<br>`urlCaminar`: `/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1` |
| **`C25`** (`displayNumber: 17`, *Plutarco Elías Calles / Serdán*) | `2603000013352002` | `SER-HSBC` (#58), `A3-01` (#57) | `{ id: "E-201", inmueble_id: "SER-HSBC" }` | `cuadraId: "C25"`, `edificioId: "SER-HSBC"`, `modo: "edificio"`<br>`urlModelo`: `/amalaya-board/modelo-completo.html?edificio=SER-HSBC&cuadra=C25`<br>`urlCaminar`: `/amalaya-board/levantamiento/visor/?cuadra=C25&movement=walk&clean=1` |
| **`C32`** (`displayNumber: 20`, *Yañez / Calle Pino Suárez*) | `2603000013352006` | `A1-02` (#72), `A1-03` (#73) | `{ id: "E-301", clave_catastral: "2603000013352006" }` | `cuadraId: "C32"`, `edificioId: null`, `modo: "cuadra"`<br>`urlModelo`: `/amalaya-board/modelo-completo.html?cuadra=C32`<br>`urlCaminar`: `/amalaya-board/levantamiento/visor/?cuadra=C32&movement=walk&clean=1` |

---

## 4. Comportamiento en `FichaEspacio.jsx` y límites reales cuando falta ID en el Sheet

Hoy el esquema base de `Espacios` en `apps-script/Code.gs` y en la maqueta [`public/data.json`](../public/data.json) (`E-001`..`E-004`) tiene columnas `id, nombre, tipo, estado_desarrollo, descripcion, m2, pos_x, pos_y, ancho, alto, notas` y **no incluye todavía** `cuadra_id` ni `edificio_id`.

Por esa limitación real:
1. **`FichaEspacio.jsx` no inventa vínculos por proximidad, nombre ni zona de la lámina:** llama a `resolverVinculo3DEspacio(espacio)` y, si devuelve `null` (caso actual de filas sin `cuadra_id`/`edificio_id`/`nota` explícita), muestra **únicamente** el enlace discreto `"Identificar en 3D"` hacia `/amalaya-board/modelo-completo.html?identificar=1` (`target="_blank" rel="noreferrer"`), para que la persona pueda consultar las `33` cuadras y `141` referencias provisionales sin asumir una asignación no validada.
2. **Solo `edificio_id` sin `cuadra_id` en el Sheet:** sin cargar el catálogo estático en la ficha, `resolverVinculo3DEspacio(espacio)` devuelve `edificioId`, `cuadraId: null`, `urlModelo: '/amalaya-board/modelo-completo.html?edificio=...'` y `urlCaminar: null` (no se fabrica un enlace de caminata por cuadra hasta que la fila declare `cuadra_id` o se cruce con `asignaciones.json`).
3. **Activación directa desde el Sheet:** en cuanto una fila de `Espacios` incorpore `cuadra_id` / `edificio_id` (o etiqueta explícita `Cuadra Cxx` en `notas`), `FichaEspacio` habilitará automáticamente los botones directos (`Ver cuadra Cxx en 3D` / `Ver <edificio> en 3D` y `Caminar Cxx`) sin cambios en `PESTANAS`, `datos.jsx` ni Apps Script.
4. **Cobertura de caminata en `levantamiento/visor/`:** `urlCaminarCuadra(cuadraId)` construye siempre el contrato uniforme `?cuadra=Cxx&movement=walk&clean=1`. El visor detallado activa rutas dedicadas para las cuadras con entrada registrada en `sector-visor.js` (p. ej. `C32`) y conserva el arranque georreferenciado seguro en el resto cuando aún no existe punto de entrada dedicado por cuadra.

---

## 5. Verificación automatizada

Suite dedicada en [`scripts/pruebas-contrato-ficha-cuadra.mjs`](../scripts/pruebas-contrato-ficha-cuadra.mjs):

```bash
nice -n 19 ionice -c3 node scripts/pruebas-contrato-ficha-cuadra.mjs
```

Valida `33/33` cuadras (`C01`–`C33`), `139/139` edificios únicos sin duplicados ni huérfanos en `asignaciones.json`, `141` identificadores provisionales, ausencia de imports a `datos.jsx`/`config.js` en `src/ficha-cuadra.js`, resolución exacta de los pilotos `C10`/`C25`/`C32` y rechazo estricto de falsos positivos sobre `public/data.json` y entradas ambiguas.
