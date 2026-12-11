# Mesa de producción Amalaya · Meta M2 (`M2-01`)

Portada operativa de coordinación para Dirección y el equipo de Amalaya. Conecta el cierre del mundo 3D (**M8**), el tablero operativo del portal (**M9**) y el editor de portada y navegación (**M10**) bajo el **Plan v2**.

- **Corte base en `origin/main`:** `9e7de0638ae300eca59154f309ca30ce01969275` (`m8-corte-final-2026-12-11`, **M8 cerrada 55/55**)
- **Rama de integración actual:** `m2-m9-m10/ola1-fundamentos`
- **Publicación en GitHub Pages (`main @ 9e7de06`):** [https://yodesarrollo.github.io/amalaya-board/](https://yodesarrollo.github.io/amalaya-board/) (GitHub Actions run `48865391480` · `success`)
- **Fecha de actualización:** `2026-12-11`

---

## 1. Enlaces maestros de la Mesa

| Recurso | Para qué sirve | Enlace / identificador |
|---|---|---|
| **Tablero maestro (`BOOK`)** | Fuente de control de `Metas`, `Tareas`, `Biblioteca`, `Armería`, `Paradas`, `Expediente por tarjetón` y `Bitácora` | [Abrir BOOK](https://docs.google.com/spreadsheets/d/1lVZPBCxvJ6oVtqih2dEyZXX2EdpWCJQTa7L8H6m1GGo/edit) (`1lVZPBCxvJ6oVtqih2dEyZXX2EdpWCJQTa7L8H6m1GGo`) |
| **Hoja `Amalaya · Plan 2026`** | Vista ejecutiva de las 3 metas y sus 26 tarjetas activas (`M2` fila `5` y `13–16`; `M9` filas `49–59`; `M10` filas `70–80`) | [Abrir Amalaya · Plan 2026](https://docs.google.com/spreadsheets/d/1lVZPBCxvJ6oVtqih2dEyZXX2EdpWCJQTa7L8H6m1GGo/edit#gid=2026112911) (`gid=2026112911`) |
| **Buzón Claude ↔ ChatGPT** | Bitácora histórica de coordinación: alta original de M2 en fila `654` (`CG-AJEDREZ-ALTAS-AMALAYA-EMD-20261124`), recibos de cuadras en filas `568–590` y referencia Plan v1 (`CG-AMALAYA-TRES-METAS-20261129`) | [Abrir Buzón](https://docs.google.com/spreadsheets/d/1CMTPUu1rrjDTsS81gk4RB2Sjs3f6kZZJFvlEM_fEw4A/edit#gid=1719039622) (`1CMTPUu1rrjDTsS81gk4RB2Sjs3f6kZZJFvlEM_fEw4A`) |
| **Repositorio público** | Código fuente del portal, pruebas automatizadas y flujo de despliegue | [yodesarrollo/amalaya-board](https://github.com/yodesarrollo/amalaya-board) |
| **Portal publicado (Pages)** | Entrada pública al territorio, Observatorio, Mapa del sistema y acceso personal | [yodesarrollo.github.io/amalaya-board](https://yodesarrollo.github.io/amalaya-board/) |

### Documentos de la Mesa M2 en este repositorio

1. **Portada operativa (`M2-01`):** este documento (`docs/MESA-AMALAYA-M2.md`).
2. **Matriz de cruces externos (`M2-02` · borrador vivo en Ola 1):** [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md).
3. **Registro de decisiones y hoja de accesos (`M2-03` · borrador vivo en Ola 1):** [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md).
4. **Dictamen transversal punta a punta (`M2-04` · Ola 3):** `docs/DICTAMEN-MESA-M2-04.md` *(pendiente de cierre tras `M8-12`, `M9-11` y `M10-11`)*.

---

## 2. Estado de las tres metas conectadas

| Meta | Nombre | Estado actual | Corte / avance real | Primera acción viva y paradas |
|---|---|---|---|---|
| **M8** | `Amalaya · Mundo 3D completo` | **Cerrada (`Terminado` · 55/55 folios)** | `main @ 9e7de0638ae300eca59154f309ca30ce01969275` · tag final `m8-corte-final-2026-12-11` · tag previo recuperable `m8-corte-previo-30-cuadras` (`b68c1d3`) · Pages run `48865391480` | Meta entregada. Sus límites de levantamiento y 2 hallazgos menores UI pasan como entrada a `M9-04`. |
| **M9** | `Amalaya · Tablero del portal` | **En proceso (`Plan v2` · 11 folios, 8 olas)** | **Ola 1 entregada (`M9-01` + `M9-02`)** con [BIBLIOTECA-PORTAL-M9-01.md](BIBLIOTECA-PORTAL-M9-01.md), [MATRIZ-PERFILES-ACCESOS-M9-02.md](MATRIZ-PERFILES-ACCESOS-M9-02.md) y `scripts/pruebas-permisos-apps-script.mjs` | **Siguiente (`M9-03`):** actualizar `portal-model.js` y `SistemaPortal.jsx` tras M8 `55/55`. **Parada `PM9-01`:** sólo afecta `M9-07+`. |
| **M10** | `Amalaya · Editor del portal principal` | **En proceso (`Plan v2` · 11 folios, 10 olas)** | **Ola 1 entregada (`M10-01` + `M10-02`)** con [CATALOGO-EDITORIAL-M10-01.md](CATALOGO-EDITORIAL-M10-01.md), [ESQUEMA-PORTAL-CONTENIDO-V1.json](ESQUEMA-PORTAL-CONTENIDO-V1.json) y [MATRIZ-CUENTAS-EDITOR-M10-02.md](MATRIZ-CUENTAS-EDITOR-M10-02.md) | **Siguiente (`M10-03`):** **bloqueada por parada `PM10-01`** (campos autorizados y dupla redactor/aprobador). |

---

## 3. Detalle operativo por meta

### A. Meta M8 · `Amalaya · Mundo 3D completo` (Cerrada · 55/55)

- **Cobertura verificada:** `33 / 33` cuadras (`C01`–`C33`), `139 / 139` inmuebles únicos del inventario (`0` sin asignar, `0` duplicados), `1` espacio público independiente (`PL-GA`, Plaza Hidalgo, sumando `140` registros en `seguimiento-ligero.json`), `141` claves provisionales visuales (`EB-SW` subdividido visualmente), `4 / 4` rutas (`R-000`–`R-003`, `37` puntos) y `39 / 39` panorámicas 360° verificadas con HTTP 200.
- **Huellas del corte vigente:** `worldSha256: 8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`, manifest `version: d0717097b621`, paquete móvil `modelo-ligero-movil.bin` de `1,120,025 / 1,199,500 B` (`392,430 / 403,250 B gzip`, SHA-256 `3b34dd76ccdb0df96fa2dc90fd985e607e54ab0ad317b568764d33394c230925`) y `67,815` triángulos (`actualTriangles: 67,791`, `101` módulos de fábrica).
- **Recuperación probada:** el corte anterior de 30 cuadras permanece etiquetado en `origin` como `m8-corte-previo-30-cuadras` (`b68c1d3bce95bc9c65d70a71dc6f105f46bd9d91`, PR #165), con ensayo real de vuelta atrás (`git read-tree --reset -u`) y retorno hacia adelante documentado.
- **Índice oficial de entrega y actas de M8:**
  - [ENTREGA-FINAL-M8.md](ENTREGA-FINAL-M8.md) (`M8-12` · accesos directos al 3D, cortes y límites)
  - [MATRIZ-COBERTURA-M8.md](MATRIZ-COBERTURA-M8.md) (`M8-08` · conciliación `33/33` cuadras y `139/139` unidades)
  - [CONTINUIDAD-BORDES-M8.md](CONTINUIDAD-BORDES-M8.md) (`M8-09` · `33/33` banquetas, `4/4` rutas y `21/21` transiciones inter-cuadra)
  - [ACTA-VERIFICACION-M8-11.md](ACTA-VERIFICACION-M8-11.md) (`M8-11` · pruebas HTTP/SHA-256 y navegador en `1366×860` y `440×956`)
  - [ACTA-RECUPERACION-M8-21.md](ACTA-RECUPERACION-M8-21.md) (`M8-21` · procedimiento de recuperación por versión sin reescribir historial)

### B. Meta M9 · `Amalaya · Tablero del portal` (Plan v2 activo · 11 folios)

- **Qué logra:** ordenar los 11 módulos del portal (`src/portal-model.js`) y las 10 `AREAS`, actualizar `SistemaPortal.jsx` (retirando la fecha obsoleta `20 octubre 2026` y reflejando el cierre `33/33` de M8), garantizar entrada y retorno al 3D en `≤ 2` clics en computadora y celular (`440×956`), corregir los dos hallazgos UI heredados de `M8-11` (`RecorridoPortal.jsx:17,203` en `/explorar.html` escritorio y `public/recorrido/panorama-ligero.js` en `440 px` sin GPU), cerrar el contrato único de ficha ↔ 3D (`FichaEspacio.jsx` ↔ `cuadras.json` / `seguimiento-3d.json`) y validar permisos multi-rol y seguimiento de un pendiente ligado a cuadra.
- **Ola 1 entregada en esta integración:**
  - `M9-01` (**Bibliotecario**): catalogó los 11 módulos, 10 `AREAS`, `PortalInicio.jsx` (hoy no montado en `App.jsx`/`Acceso.jsx`), fuentes reales y brechas → [BIBLIOTECA-PORTAL-M9-01.md](BIBLIOTECA-PORTAL-M9-01.md).
  - `M9-02` (**Armero**): documentó los 7 modos de acceso (`público`, `demo`, `inversionista`, `visor`, `editor`, `master`, `admin`), integró [scripts/pruebas-permisos-apps-script.mjs](../scripts/pruebas-permisos-apps-script.mjs) (11/11 en VM sobre `apps-script/Code.gs`) al script `pruebas` y registró el recibo live read-only fail-closed contra `APPS_SCRIPT_URL` → [MATRIZ-PERFILES-ACCESOS-M9-02.md](MATRIZ-PERFILES-ACCESOS-M9-02.md).
- **Nota de parada `PM9-01`:** Dirección define qué conexiones y perfiles entran en la primera entrega del portal (por ejemplo, si la sincronización automática externa del Observatorio/Celavii queda fuera de esta entrega). **Sólo bloquea `M9-07` y en cadena `M9-08`, `M9-10`, `M9-11`;** las tarjetas `M9-01`..`M9-06` y `M9-09` avanzan sin esperar.

### C. Meta M10 · `Amalaya · Editor del portal principal` (Plan v2 activo · 11 folios)

- **Qué logra:** permitir que una persona autorizada (`editor`) redacte y guarde borradores de portada y navegación bajo el contrato JSON estricto **`portal-contenido-v1`** (texto plano y URLs relativas/`https://` permitidas, cero HTML/JS arbitrario), que una segunda cuenta distinta (`master`/`admin`) previsualice (`?preview_revision=<id>`) y apruebe o rechace por `contenido_sha256` exacto, y que la publicación y restauración histórica queden registradas en la nueva pestaña inmutable **`Portal_Revisiones`** de `apps-script/Code.gs` con respaldo estático garantizado (`src/portal-contenido-default.js`) si el servidor falla.
- **Ola 1 entregada en esta integración:**
  - `M10-01` (**Bibliotecario**): inventarió 36 campos editables y bloques protegidos de `Acceso.jsx`, `PortalShell.jsx`, `Encabezado.jsx`, `PortalInicio.jsx`, `SistemaPortal.jsx`, `explorar.html` y `public/brand/` con validación texto-plano anti-XSS → [CATALOGO-EDITORIAL-M10-01.md](CATALOGO-EDITORIAL-M10-01.md) y [ESQUEMA-PORTAL-CONTENIDO-V1.json](ESQUEMA-PORTAL-CONTENIDO-V1.json).
  - `M10-02` (**Armero**): especificó `Portal_Revisiones` en `Code.gs`, la máquina de estados `borrador → en_revision → aprobada/rechazada → publicada/restaurada`, el fallback estático `src/portal-contenido-default.js` y la matriz de cuentas de prueba en `herramientas/simulador/boards/amalaya/board.mjs` → [MATRIZ-CUENTAS-EDITOR-M10-02.md](MATRIZ-CUENTAS-EDITOR-M10-02.md).
- **Nota de parada `PM10-01`:** Dirección debe aprobar la lista de campos editables de `portal-contenido-v1` y designar personas distintas para redactar (`editor`) y aprobar/publicar (`master` o `admin`). Permite cerrar ya `M10-01` y `M10-02`, y **es requisito obligatorio para abrir `M10-03` y las olas `M10-04`..`M10-11`**.

---

## 4. Roles de revisión y seguimiento en la Mesa

| Pieza / rol | Responsabilidad en M2, M9 y M10 | Tarjetas clave |
|---|---|---|
| **Rey** | Ordena el tablero (`BOOK`), despeja dependencias y paradas, integra en Git/PR y entrega cierres oficiales a Dirección | `M2-01`, `M8-12`, `M9-11`, `M10-03`, `M10-11` |
| **Bibliotecario** | Fija fuentes oficiales, vigencia, inventario de módulos y campos, decisiones y manuales operativos | `M2-03`, `M8-01`, `M9-01`, `M9-09`, `M10-01`, `M10-10` |
| **Armero** | Verifica herramientas, endpoints, permisos en `apps-script/Code.gs`, simulador y accesos comprobados sin secretos | `M2-03` (apoyo), `M8-02`, `M9-02`, `M10-02` |
| **Alfil** | Concilia contratos técnicos entre módulos, fichas, esquemas, vistas previas y publicación fail-safe | `M2-02`, `M8-08/09`, `M9-03`, `M9-05`, `M10-05`, `M10-07` |
| **Peón** | Implementa correcciones de interfaz, flujos en simulador/Apps Script, borradores, aprobaciones y restauración | `M9-04`, `M9-07`, `M10-04`, `M10-06`, `M10-08` |
| **Reina** | Dictamina de forma independiente al productor (con capturas `1366×860` / `440×956` y suites en CI) antes de cerrar etapas | `M2-04`, `M8-11`, `M9-06`, `M9-08`, `M9-10`, `M10-09` |

---

## 5. Tablero resumido de tarjetas de Meta M2

| Folio | Ola | Pieza | Necesita | Entregable en `docs/` | Estado actual (Plan v2) |
|---|---|---|---|---|---|
| **M2-01** | 1 | Rey | `M8-12` cerrada (`55/55` en `main @ 9e7de06`) | [MESA-AMALAYA-M2.md](MESA-AMALAYA-M2.md) | **Cierre de Ola 1 (este corte)** |
| **M2-02** | 2 | Alfil | `M2-01`; cierre requiere acuerdos `M8-12`, `M9-04`, `M10-03` | [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md) | **Borrador vivo (entra en Ola 2)** · cierre espera `M9-04` y `M10-03` |
| **M2-03** | 2 | Bibliotecario (+ Armero) | `M2-01`; cierre tras `PM9-01` y `PM10-01` | [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md) | **Borrador vivo (entra en Ola 2)** · cierre espera `PM9-01` y `PM10-01` |
| **M2-04** | 3 | Reina | `M2-02`, `M2-03`, `M8-12` (cerrada), `M9-11`, `M10-11` | `docs/DICTAMEN-MESA-M2-04.md` | **En espera (Ola 3)** |
