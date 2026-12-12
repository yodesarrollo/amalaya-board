# Dictamen transversal de Mesa · Recorrido piloto punta a punta (`M2-04`)

- **Folio:** `M2-04` (*Hacer el recorrido de una mejora de cuadra*)
- **Veredicto:** **`FAVORABLE`**
- **Fecha de emisión (UTC):** `2026-12-12T04:48:00Z`
- **Sitio auditado en producción:** [https://yodesarrollo.github.io/amalaya-board/](https://yodesarrollo.github.io/amalaya-board/)
- **Corte base de código y cierre auditado:** `main @ 30af6e426e74fa50d616028ed93623751b26641e` (PR #173) + parche de integración en `docs/cierre-m10-11-m2-04` (`src/datos.jsx` + `docs/ACTA-PUESTA-EN-MARCHA-M10-11.md`), sobre la línea base territorial `m8-corte-final-2026-12-11` (`9e7de0638ae300eca59154f309ca30ce01969275`, PR #168).

> **Declaración explícita de seguridad:** Este documento público **no contiene correos personales, contraseñas, códigos de acceso, ligas `?t=`, tokens, llaves privadas, rutas locales de equipo ni IDs de hojas o proyectos privados de Google**. Todas las credenciales y revisiones operan exclusivamente dentro del almacenamiento privado de Google Apps Script.

---

## 1. Criterio de auditoría y alcance verificado

El criterio objetivo de **`M2-04`** exige que una persona ajena recorra una mejora piloto **de folio a tablero, cambio 3D/portal, recibo publicado en GitHub Pages y ruta de reversión (`rollback`) siguiendo únicamente los folios y enlaces del repositorio**.

Esta auditoría independiente verifica de punta a punta:
1. La cadena documental y de decisiones de la **Mesa `M2`** (`M2-01`, `M2-02`, `M2-03`).
2. El piloto territorial sobre la **cuadra `25 / C10` (*Mina / Sufragio Efectivo*)** desde **M8** hasta su vínculo canónico en **M9** y **Ola 4**.
3. El ciclo completo en producción del **Editor del portal (`M10-11`)** con separación estricta de dos personas (`U-002` autor ↔ `U-001` revisor/publicador), integridad SHA-256 e historial inmutable (`PR-001 → PR-002`).
4. Las verificaciones en vivo de **M9 (`M9-10`)** y **Ola 4** (`PR #173`), la seguridad `fail-closed` de backend v8 y del parche síncrono en `src/datos.jsx`, y los mecanismos reales de reversión tanto editoriales como de backend y Git.

---

## 2. Trazabilidad punta a punta por folios reales (piloto `25 / C10` + ciclo `M10-11`)

### Paso 1 · Portada de coordinación, cruces y decisiones (`Mesa M2`)
| Folio | Documento en `docs/` | Qué aporta al recorrido |
|---|---|---|
| **`M2-01`** | [MESA-AMALAYA-M2.md](MESA-AMALAYA-M2.md) | Portada operativa que conecta el cierre de **M8 (`55/55`)** en `9e7de0638ae300eca59154f309ca30ce01969275` (`m8-corte-final-2026-12-11`), el tablero del portal (**M9**) y el editor (**M10**), asignando piezas y enlaces al código y Pages. |
| **`M2-02`** | [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md) | Fija los contratos verificables entre frentes: `M8 → M9` (`worldSha256`, `cuadras.json` `33/33`, `?cuadra=`), `M8 → M10` (rutas 3D protegidas), `M9 → M10` (`PORTAL_REVIEW_DATE = '11 diciembre 2026'`, roles server-side) y `M10 → M2/M9` (`Portal_Revisiones`). |
| **`M2-03`** | [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md) | Consolida las decisiones cerradas de Dirección: **`PM8-01`** (inventario `33/33` cuadras / `139` inmuebles), **`PM8-20`** (viewports `1366×860` y `440×956`), **`PM9-01 = Opción A`** y **`PM10-01 = Opción A`** (`36` campos texto-plano + `revisor_id !== autor_id` + `PortalInicio` en reserva). |

### Paso 2 · Territorio 3D piloto: cuadra `25 / C10` (`M8`)
1. **Antecedente técnico e histórico de `C10`:**
   - Entrega parcial documentada en [CUADRA-C10-EN-EQUIPO.md](CUADRA-C10-EN-EQUIPO.md), corrección de material `84` en [C10-MATERIAL84-CONTINUACION.md](C10-MATERIAL84-CONTINUACION.md) y primera pasada práctica en [C10-PRACTICO-PUBLICACION.md](C10-PRACTICO-PUBLICACION.md) (puntero activo en `public/levantamiento/evidence/C10/actual.json`, SHA-256 `b342a3cd0348658a02d3fa0ef5c7d11f2db6009e8ff2e4e6dc3b5dea6ae1cc74`).
2. **Conciliación oficial `M8-46` en el cierre `M8`:**
   - [C10-MODELADO.md](C10-MODELADO.md) registra la cuadra **`C10`** (`displayNumber: 25`, *Mina / Sufragio Efectivo*, CVEGEO `2603000013371019`) con **`6` inmuebles canónicos**: `D1-08` (`#83`), `D1-09` (`#84`), `D1-10` (`#85`), `D1-11` (`#86`), `D2-01` (`#87`) y `D2-02` (`#88`).
   - Los archivos públicos en `public/` coinciden con la conciliación: `public/levantamiento/cuadras.json` (`33` cuadras), `public/levantamiento/cuadras/asignaciones.json` (`139` edificios únicos, `0` huérfanos, `0` duplicados), `public/levantamiento/identificadores-provisionales.json` (`141` referencias) y `public/seguimiento-ligero.json` (`140` registros incluyendo `PL-GA`), con módulos `public/levantamiento/c10-84-data.js`..`c10-88-data.js` e imagen `public/levantamiento/cuadras/C10-inventario.jpg` presentes.
3. **Cierre y recibos de `M8` (`55/55`):**
   - [MATRIZ-COBERTURA-M8.md](MATRIZ-COBERTURA-M8.md) (`M8-08`), [CONTINUIDAD-BORDES-M8.md](CONTINUIDAD-BORDES-M8.md) (`M8-09`: `33/33` banquetas, `4/4` rutas / `37` puntos, `21/21` transiciones inter-cuadra incluyendo `C09↔C10`), [ACTA-VERIFICACION-M8-11.md](ACTA-VERIFICACION-M8-11.md) (`M8-11`), [ACTA-RECUPERACION-M8-21.md](ACTA-RECUPERACION-M8-21.md) (`M8-21`) y [ENTREGA-FINAL-M8.md](ENTREGA-FINAL-M8.md) (`M8-12`, `worldSha256: 8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`, paquete móvil `1,120,025 B`, SHA-256 `3b34dd76ccdb0df96fa2dc90fd985e607e54ab0ad317b568764d33394c230925`).

### Paso 3 · Conexión tablero ↔ 3D, seguimiento piloto y verificación en vivo (`M9` + `Ola 4`)
1. **Contrato puro Ficha ↔ Cuadra (`M9-05`):**
   - [CONTRATO-FICHA-CUADRA-M9-05.md](CONTRATO-FICHA-CUADRA-M9-05.md) y `src/ficha-cuadra.js` resuelven el piloto `C10` (`displayNumber: 25`) hacia las rutas públicas exactas:
     - Vista ligera de cuadra: [`https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C10`](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C10)
     - Recorrido a pie por cuadra: [`https://yodesarrollo.github.io/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1`](https://yodesarrollo.github.io/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1)
   - Desde PR #173 (`Ola 4`), `FichaEspacio.jsx` incorpora el selector editable `Cuadra 3D vinculada` (`cuadra_id`) y `Edificio 3D` (`edificio_id`) respaldado por `TABS.Espacios.headers` en `apps-script/Code.gs` (`d7364ca`).
2. **Seguimiento de pendiente piloto y matriz de roles (`M9-07` / `M9-08` / `M9-11`):**
   - [PILOTO-PENDIENTE-M9-07.md](PILOTO-PENDIENTE-M9-07.md) valida en simulador el ciclo completo `E-001 ↔ C10 → tarea en Tareas → Historial → guardar hecho=si → chinche` (`4/4` bloques, `887` aserciones).
   - [ACTA-PERMISOS-PORTAL-M9-08.md](ACTA-PERMISOS-PORTAL-M9-08.md) y [GUIA-OPERATIVA-PORTAL-M9-11.md](GUIA-OPERATIVA-PORTAL-M9-11.md) consolidan la operación de los 5 perfiles (`admin`, `master`, `editor`, `visor`, `inversionista`) y los 3 recorridos operativos en Pages.
3. **Recibos en vivo en GitHub Pages (`M9-10` y `Ola 4`):**
   - **M9 (`M9-10` · PR #171 `df7f3ca` / PR #172 `714b098`):** [ACTA-VERIFICACION-LIVE-M9-10.md](ACTA-VERIFICACION-LIVE-M9-10.md) confirma `0` errores propios y `0` desbordamientos horizontales en `/?seccion=sistema` (`1351/1366`), `/` móvil (`440/440`), `/explorar.html` escritorio y móvil, `/observatorio.html` (`25` tarjetas), `/recorrido/` sin GPU (`440/440`), `/modelo-completo.html?cuadra=C10`, `?cuadra=C25`, `?cuadra=C32` y `/levantamiento/visor/?cuadra=C10&movement=walk&clean=1`.
   - **Ola 4 (PR #173 `30af6e42`):** verificación en vivo en [`https://yodesarrollo.github.io/amalaya-board/`](https://yodesarrollo.github.io/amalaya-board/) y [`/capas/`](https://yodesarrollo.github.io/amalaya-board/capas/) el `2026-12-12T02:48:14.153Z`:
     - Portada pública escritorio (`1366×860`): botones `Peticiones a la ciudad` y `Ver demo` visibles, `scrollWidth 1366 <= 1366`, modo demo `Reporte` sin `NaN`/`Infinity`, móvil (`440×956`) con `scrollWidth 440 <= 440` y `0` errores propios.
     - `/capas/`: CAPEX dinámico de **`$0 MXN`** (inicial) → **`$11,123,000 MXN`** (`$55,615 MXN/m` en tramo `200 m`, `17/17`, `4 / 4` criterios NADBank) → **`$26,210,000 MXN`** (`$52,420 MXN/m` en `500 m`), con `scrollWidth 1351 <= 1366` (escritorio), `440 <= 440` (móvil) y `0` errores propios.

### Paso 4 · Puesta en marcha del editor productivo (`M10-11`), `Predios` (`P1-1`) y corrección en `src/datos.jsx`
1. **Despliegue de backend v8 y estructura productiva ([ACTA-PUESTA-EN-MARCHA-M10-11.md](ACTA-PUESTA-EN-MARCHA-M10-11.md)):**
   - Actualización productiva del servicio Apps Script a **versión `8`** el `2026-12-12T03:00:55.816Z` conservando el endpoint público existente en `src/config.js`, el manifiesto `appsscript`, `ChincheSecuencia`, las propiedades existentes y respaldo íntegro previo de la **versión `7`**.
   - `setup()` no destructivo confirmó **`18` pestañas** activas (incluidas `Portal_Revisiones` y `Predios`).
   - Comprobación en vivo `fail-closed`: `listarPredios` (sin código e inválido) y `portalListarRevisiones` (sin código) devolvieron `ok: false` sin filtrar filas privadas, mientras `portalContenidoPublico` anónimo devolvió `ok: true` bajo esquema v1 (`36` claves).
2. **Ciclo editorial completo en vivo (`PR-001 → PR-002`) sobre producción:**
   - **`PR-001 · v1` (`2026-12-12T04:15:37.263Z`):** creada y enviada a revisión (`en_revision`) por **`U-002`** (`alexpueblag`, rol `admin`) con huella SHA-256 `2ee75fc77162f68e3892c5ee944d910d9a5d264d8faf31c33cca67c05b9aace7` (`36` claves, `4,098` bytes).
   - **Bloqueo de autoaprobación en vivo:** en `Historial y versiones`, `U-002` visualizó botones **Aprobar** y **Rechazar** deshabilitados (`[disabled]`) por regla de dos personas.
   - **Aprobación (`2026-12-12T04:41:48.988Z`) y publicación (`2026-12-12T04:42:27.230Z`):** ejecutadas por segunda cuenta distinta **`U-001`** (`Administración Amalaya`, rol `admin`, satisfaciendo `revisor_id !== autor_id`). `portalContenidoPublico` sirvió `version_seq: 1`, `publicado: true`, `36` claves.
   - **Restauración inmutable (`PR-002 · v2`, `2026-12-12T04:43:09.320Z`):** ejecutada por **`U-001`** sobre `PR-001`, generando nueva fila `restaurada` con `restaurada_de_id: PR-001` e idéntico SHA-256 (`2ee75fc77162f68e3892c5ee944d910d9a5d264d8faf31c33cca67c05b9aace7`). Lectura pública final (`2026-12-12T04:43:36Z`): `ok: true`, `publicado: true`, `revision_id: PR-002`, `version_seq: 2`, `contenido_keys_count: 36`.
3. **Verificación `Predios y suelo` (`P1-1`) y auditoría de `src/datos.jsx`:**
   - Tanto `U-002` como `U-001` cargaron la **Calculadora Residual de Tierra y PAC** (`$16,244,889 MXN` tope inicial, `$13,537 MXN/m²`, `DSCR 1.43×`) y el padrón privado `C01–C33`.
   - Para eliminar la condición de carrera de un ciclo de render al entrar por `?seccion=predios`, `src/datos.jsx` asigna sincrónicamente `sesionRef.current = sesion` durante el render en `DatosProvider` (conservando el `useEffect` de respaldo). La auditoría confirma que este cambio **preserva todos los invariantes `fail-closed`**: limpia `sesionRef.current` a `null` de inmediato al cerrar o rechazar sesión, mantiene bloqueada toda mutación en modo `demo` (`codigo: null`) y no expone la referencia fuera del proveedor.

---

## 3. Rutas de reversión (`rollback`) comprobadas en sus tres capas

| Capa | Mecanismo verificado | Evidencia / Resultado |
|---|---|---|
| **1. Contenido editorial del portal (`Portal_Revisiones`)** | Acción **Restaurar esta versión** en `Editor del portal → Historial y versiones` (`portalRestaurar`). | **Probado en vivo (`M10-11`):** `PR-001 → PR-002` creó una revisión `restaurada` inmutable (`version_seq: 2`, `restaurada_de_id: PR-001`, SHA-256 `2ee75fc7...`) sin borrar ni alterar filas previas. |
| **2. Backend Google Apps Script** | Reversión de implementación hacia la **versión `7`** inmutable respaldada antes de publicar la **versión `8`**. | **Verificado en despliegue (`2026-12-12T03:00:55Z`):** respaldo completo previo de v7 conservado fuera del repositorio público; el endpoint público permanece estable al cambiar versión de implementación. |
| **3. Código y mundo 3D en Git / GitHub Pages** | Reversión limpia sin reescribir historial mediante `git revert` (sobre PRs de `main`) o retorno exacto a etiquetas anotadas **`m8-corte-final-2026-12-11`** (`9e7de0638ae300eca59154f309ca30ce01969275`) y **`m8-corte-previo-30-cuadras`** (`b68c1d3bce95bc9c65d70a71dc6f105f46bd9d91`) vía `git read-tree --reset -u` + PR. | **Verificado en `M8-21` ([ACTA-RECUPERACION-M8-21.md](ACTA-RECUPERACION-M8-21.md)):** comprobada vuelta atrás exacta a `b68c1d3` (`worldSha256: 93f6a56b...`, `66,040` triángulos) y retorno íntegro a `c835633` / `m8-corte-final-2026-12-11` (`worldSha256: 8b559142...`, `67,815` triángulos). |

---

## 4. Verificación automatizada ejecutada en auditoría

Todas las suites de contrato, seguridad, portal, finanzas, conciliación territorial y publicación corrieron en verde (`exit 0`):
- `scripts/pruebas-careta.mjs` (careta pública, contraste WCAG y ausencia de secretos en `src/config.js` / `public/data.json`).
- `scripts/pruebas-contrato-ficha-cuadra.mjs` (`33/33` cuadras, `139/139` edificios, pilotos `C10`/`C25`/`C32` y cero falsos positivos).
- `scripts/pruebas-seguimiento-piloto-m9.mjs` (`4/4` bloques, `887` aserciones sobre `E-001 ↔ C10`).
- `scripts/pruebas-permisos-apps-script.mjs` (`11/11` pruebas de aislamiento fail-closed y paridad `Code.gs` ↔ `src/`).
- `scripts/pruebas-editor-portal.mjs` (`6/6` pruebas del contrato `portal-contenido-v1`, anti-XSS, anti-autoaprobación y restauración inmutable).
- `scripts/pruebas-predios-residual.mjs` (`5/5` bloques de calculadora residual y `Predios` fail-closed).
- `scripts/conciliar-cuadras-m8.mjs`, `scripts/pruebas-transiciones-m8.mjs`, `scripts/verificar-publicacion.mjs`, `scripts/pruebas-navegacion-movil-m9.mjs`, `scripts/pruebas-portal-shell.mjs`, `scripts/pruebas-capas-presupuesto.mjs`, `scripts/pruebas-unificacion-financiera.mjs`, `scripts/pruebas-observatorio.mjs`, `scripts/pruebas-diagnostico.mjs` y `scripts/pruebas-portal.mjs`.

---

## 5. Observaciones operativas no bloqueantes y conclusión de cierre

1. **Integración del parche `src/datos.jsx` y actas finales:** incorporados mediante este PR de cierre a `main` (`src/datos.jsx`, `docs/ACTA-PUESTA-EN-MARCHA-M10-11.md` y este dictamen `docs/DICTAMEN-MESA-M2-04.md`) para activar la corrección síncrona en `?seccion=predios` en GitHub Pages.
2. **Operación nominal de redacción:** el ciclo en vivo `M10-11` comprobó la separación estricta `revisor_id !== autor_id` entre dos administradores activos (`U-002` y `U-001`). Si Dirección desea delegar borradores cotidianos sin permisos de administrador, basta dar de alta una cuenta dedicada con rol `editor` en la pestaña privada `Usuarios`.
3. **Dictamen final:** Con la trazabilidad verificada de extremo a extremo sobre el piloto **`25 / C10`**, el despliegue productivo v8, la demostración en vivo **`PR-001 → PR-002`** y las tres capas de reversión probadas, se emite dictamen **`FAVORABLE`** para cerrar **`M2-04`** y dar por cumplida la coordinación de la **Mesa `M2`** junto con **`M8`**, **`M9`** y **`M10`**.
