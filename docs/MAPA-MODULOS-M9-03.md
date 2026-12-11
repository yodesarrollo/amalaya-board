# Mapa de módulos, fuentes y vigencia del portal · `M9-03`

**Fecha de revisión funcional (`PORTAL_REVIEW_DATE`):** `11 diciembre 2026`  
**Corte base integrado:** `m8-corte-final-2026-12-11` (**M8 cerrada 55/55**)  
**Archivos de código actualizados:** [`src/portal-model.js`](../src/portal-model.js) · [`src/componentes/SistemaPortal.jsx`](../src/componentes/SistemaPortal.jsx) · [`src/diagnostico-model.js`](../src/diagnostico-model.js)  
**Catálogo base de referencia:** [BIBLIOTECA-PORTAL-M9-01.md](BIBLIOTECA-PORTAL-M9-01.md)

---

## 1. Cambios aplicados frente a la revisión anterior (`20 octubre 2026`)

1. **`PORTAL_REVIEW_DATE = '11 diciembre 2026'` en `src/portal-model.js`:** sustituye la fecha fija obsoleta `20 octubre 2026` que mostraba `SistemaPortal.jsx:14` y queda enlazada al corte real `m8-corte-final-2026-12-11`.
2. **Procedencia explícita por área (`area.source`):** cada una de las `10` fichas de `AREAS` declara su origen real (Pages estático, Apps Script maestro por rol, Drive `Versiones` o `localStorage` local) y `SistemaPortal.jsx` la muestra debajo de `Información`.
3. **Reflejo exacto del cierre M8 `33/33` cuadras:** las áreas `territorio`, `evidencia`, `documentos` y el eje `territorio` en `src/diagnostico-model.js` (`DIAGNOSTIC_DATE = '2026-12-11'`) reflejan las `33` cuadras y `139` inmuebles únicos del levantamiento digital provisional, manteniendo la advertencia explícita de que **no sustituye topografía de obra ni diseño aprobado** y conservando en `null` las evaluaciones financieras y de ejecución física sin evidencia pública (`finanzas`, `ejecucion`).

---

## 2. Convivencia entre `cuadras.json` (`33/33`) y `seguimiento-3d.json`

- **Fuente canónica de cobertura territorial M8:** [`public/levantamiento/cuadras.json`](../public/levantamiento/cuadras.json) (`33/33` cuadras `C01`–`C33`, `totalPhysicalBlocks: 33`), [`public/levantamiento/cuadras/asignaciones.json`](../public/levantamiento/cuadras/asignaciones.json) (`139` edificios únicos), [`public/levantamiento/seguimiento-ligero.json`](../public/levantamiento/seguimiento-ligero.json) (`140` registros: `139` edificios + espacio público `PL-GA`) e [`public/levantamiento/identificadores-provisionales.json`](../public/levantamiento/identificadores-provisionales.json) (`141` claves numéricas: `139` registros del modelo más los segmentos visuales `42`, `140` y `141` de `EB-SW`, sin incluir `PL-GA`).
- **Matriz histórica de estimación por frente (`NO alterada`):** [`public/seguimiento-3d.json`](../public/seguimiento-3d.json) conserva sus `18` bloques de estimación horaria (`81–152 h`) y fecha histórica `2026-10-07` porque `scripts/pruebas-seguimiento-3d.mjs:32-33` y `scripts/pruebas-calzadas-lote50.mjs` custodian explícitamente esas sumatorias históricas y la advertencia de alcance de lote. No inventar ni reescribir bloques históricos allí; cualquier avance nuevo de obra o validación en sitio se enlaza vía el inventario canónico `33/33` (`M9-05`) o vía `Tareas`/`Chinches` (`M9-07`).

---

## 3. Mapa resumido de las 11 secciones y 10 áreas vigentes

| ID área (`AREAS`) | Sección (`?seccion=`) | Estado | Fuente real comprobada | Vigencia / límite operativo |
|---|---|---|---|---|
| `territorio` | `mapa` | `partial` | Pages estático (`cuadras.json`, `world.js`, `rutas.json`) + Apps Script (`Espacios`, `Rutas`, `Paradas`) | Levantamiento M8 `33/33` completo en digital; falta validación de campo y `peticiones` en vivo hoy devolvió `0` filas. |
| `evidencia` | `seguimiento` | `partial` | `cuadras.json` (`33/33`), `seguimiento-ligero.json` (`140` entradas con `PL-GA`) y `seguimiento-3d.json` + `localStorage`/`IndexedDB` | Conciliación digital cerrada; avance físico de obra y chinches por nodo sujetos a `PM9-01` / `M9-07`. |
| `documentos` | `mapa` | `solid` | Apps Script (`Espacios`, `Factores`, `Archivos`, `Conocimientos`) + `ficha-cuadra.js` (`M9-05`) | Permisos auditados en VM (`Code.gs`); falta capturar la clave de cuadra/edificio en filas antiguas de `Espacios` sin ese campo. |
| `recintos` | `recintos` | `partial` | Apps Script (`Conocimientos`, `Espacios`, `Config`) o `demo` (`public/data.json`) | Supuestos de trabajo sin aprobación de socios. |
| `finanzas` | `finanzas` | `partial` | Apps Script (`Finanzas_Lineas`, `Factores`, `Escenarios`, `Config`) o `demo` | Motor operativo; falta confirmación documental de insumos con socios (`Config` solo `admin`). |
| `reporte` | `reporte` | `solid` | Apps Script + Drive (`Versiones` congeladas para `admin`/`master` e `inversionista`) | Aislamiento estricto probado para `inversionista` (`7` pestañas, snapshot congelado). |
| `plan` | `plan` | `partial` | Apps Script (`Metas`, `Objetivos`, `Tareas`, `Rutas`, `Paradas`) sólo `editor`/`master`/`admin` | Vinculación de pendiente piloto a cuadra lista para diseño, ejecución sujeta a `PM9-01` (`M9-07`). |
| `observatorio` | `observatorio` | `solid` | `public/observatorio/publicaciones.json` (`25` fuentes) + `localStorage['amalaya.observatorio.v1']` | `0/25` métricas capturadas; cambios viven sólo en el navegador local salvo exportación JSON/CSV (`M9-09`). |
| `equipo` | `ayuda` | `solid` | Apps Script servidor (`autenticar`, `PESTANAS_POR_ROL`, `ESCRITURA_POR_ROL`, `vetoUsuarios`) | `11/11` pruebas de seguridad VM + recibo live fail-closed (`2026-12-11T20:46:03Z`). |
| `conexiones` | `observatorio` | `pending` | Sin fuente automática conectada (`pending`) | Propuesta futura (Celavii / respaldo compartido); sujeta a `PM9-01`. |

> Nota sobre `PortalInicio.jsx` y módulos para `M10-03`: como se verificó en `M9-01` y `M10-01`, [`src/componentes/PortalInicio.jsx`](../src/componentes/PortalInicio.jsx) existe en repositorio pero permanece sin montar (entrada directa en `mapa`). Su eventual activación queda expresamente dentro de la decisión **`PM10-01`**.
