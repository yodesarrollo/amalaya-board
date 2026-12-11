# Registro de decisiones y accesos comprobados · Mesa Amalaya (`M2-03`)

> **Estado del documento:** **Borrador vivo (Ola 1)**. Consolida las decisiones cerradas de Dirección (`PM8-01`, `PM8-20`), las paradas abiertas esperando decisión (`PM9-01`, `PM10-01`) y la hoja operativa de accesos, roles y límites técnicos comprobados en repositorio y en vivo. El cierre definitivo de `M2-03` ocurrirá al resolverse `PM9-01` y `PM10-01`.
>
> **Declaración explícita de seguridad:** Este documento **NO contiene contraseñas, códigos de acceso, ligas personales (`?t=`), tokens de usuario, llaves privadas OAuth, tokens de GitHub/Drive, IDs privados del Google Sheet operativo (`AMALAYA - Control`) ni secreto alguno**. Todas las credenciales y datos privados viven fuera de este repositorio público, dentro del Sheet privado y las Propiedades del Script de Google Apps Script.

Portada de la Mesa: [MESA-AMALAYA-M2.md](MESA-AMALAYA-M2.md) · Matriz de cruces: [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md).

---

## 1. Decisiones ya cerradas de Dirección

| Folio | Meta | Decisión cerrada | Fuente y trazabilidad verificada | Impacto operativo vigente |
|---|---|---|---|---|
| **`PM8-01`** | **M8** | **Confirmación del inventario GEO y alcance final de 33 cuadras / 139 inmuebles.** Se fijó el polígono operativo en **33 cuadras (`C01`–`C33`)** y **139 inmuebles únicos** del inventario (con `PL-GA`, Plaza Hidalgo, como espacio público independiente para `140` registros en `seguimiento-ligero.json` y `141` claves provisionales visuales en `identificadores-provisionales.json`), vinculados al Marco Geoestadístico INEGI (edición diciembre de 2025). | Conciliado en `M8-08` ([MATRIZ-COBERTURA-M8.md](MATRIZ-COBERTURA-M8.md)) y entregado en `M8-12` ([ENTREGA-FINAL-M8.md](ENTREGA-FINAL-M8.md)) sobre `public/levantamiento/cuadras.json` y `cuadras/asignaciones.json` (`node scripts/conciliar-cuadras-m8.mjs`). | Corte cerrado `55/55` en `main @ 9e7de0638ae300eca59154f309ca30ce01969275` (`m8-corte-final-2026-12-11`, `worldSha256: 8b559142...`). El levantamiento es digital provisional y no sustituye topografía ni deslinde legal/catastral. |
| **`PM8-20`** | **M8** *(heredada a M9/M10)* | **Pantalla móvil de referencia `440 × 956 px` CSS.** Se adoptó el viewport táctil de **`440 × 956 px`** junto al formato de escritorio **`1366 × 860 px`** como criterio estándar de verificación visual y funcional del visor, fichas y portal en GitHub Pages. | Verificado en las actas por cuadra (`C09`, `C11`–`C14`, `C18`–`C19`, `C28`–`C29`) y consolidado en `M8-11` ([ACTA-VERIFICACION-M8-11.md](ACTA-VERIFICACION-M8-11.md)) sobre `https://yodesarrollo.github.io/amalaya-board/`. | Obligatorio para aceptar correcciones de navegación móvil (`M9-04`, `M9-06`), verificación en vivo (`M9-10`) y vista previa del editor (`M10-05`), exigiendo `0` desbordamiento horizontal y controles legibles sin recortes. |

---

## 2. Decisiones abiertas esperando a Dirección

### `PM9-01` · Conexiones y perfiles para la primera entrega del portal (**Meta M9**)

- **Estado:** **Abierta (esperando a Dirección)**.
- **Qué bloquea y qué NO bloquea:** Permite ejecutar ya `M9-01`, `M9-02`, `M9-03`, `M9-04`, `M9-05`, `M9-06` y `M9-09`. **Bloquea únicamente el arranque de `M9-07`** (flujo de seguimiento de pendiente ligado a cuadra en simulador) y, en cadena, `M9-08`, `M9-10` y `M9-11`.
- **Qué se decide:** Confirmar qué conexiones y perfiles operativos deben pasar y quedar probados en la primera entrega del tablero del portal (`M9`). En particular, si la primera entrega se concentra en el circuito ya existente (`Territorio`, fichas por cuadra, `Tareas`/`Chinches` y los 5 roles de `Code.gs`) o si se integra desde ya alguna conexión automática externa (como la fuente Celavii del Observatorio, actualmente marcada como `status: 'pending'` en `src/portal-model.js`).
- **Opciones presentadas a Dirección:**
  1. **Opción A *(Recomendada)*:** Cerrar primero la navegación móvil/escritorio al 3D, el contrato único de ficha por cuadra (`33` cuadras / `139` IDs), la verificación de los perfiles existentes (`admin`, `master`, `editor`, `visor`, `inversionista`) y el flujo de seguimiento de un pendiente piloto en el circuito actual (`Tareas`/`Chinches`), manteniendo cualquier conexión automática externa del Observatorio anotada para decisión propia posterior.
  2. **Opción B:** Incorporar una conexión adicional en esta primera entrega de `M9`, definiendo previamente fuente oficial autorizada, almacenamiento compartido y persona responsable antes de abrir `M9-07`.
- **Impacto tras responder:** Desbloquea `M9-07` (Peón) y permite completar las pruebas multi-rol (`M9-08`) y la guía operativa final (`M9-11`).

### `PM10-01` · Campos editables y dupla redactor / aprobador (**Meta M10**)

- **Estado:** **Abierta (esperando a Dirección)**.
- **Qué bloquea y qué NO bloquea:** Permite cerrar `M10-01` (catálogo editorial y esquema `portal-contenido-v1`) y `M10-02` (diseño de `Portal_Revisiones` y cuentas de prueba) en Ola 1. **Bloquea `M10-03` y toda la cadena `M10-04`..`M10-11`.**
- **Qué se decide:**
  1. Confirmar qué campos exactos de portada y navegación podrán editarse en la primera versión (`portal-contenido-v1`, sólo texto plano y URLs seguras) y cuáles quedan protegidos en código.
  2. Designar a **dos personas distintas** con roles separados en servidor (`revisor_id !== autor_id`): una persona **redactora** (`editor`) que prepara borradores y una persona **revisora / aprobadora** (`master` o `admin`) que aprueba, publica y, en su caso, restaura versiones anteriores.
- **Opciones presentadas a Dirección:**
  1. **Opción A *(Recomendada)*:** Arrancar la versión 1 únicamente con textos, imágenes y enlaces autorizados de portada y navegación (bajo esquema estricto sin HTML/JS ni datos privados) y con dupla confirmada redactor (`editor`) + aprobador distinto (`master`/`admin`) antes de construir la interfaz y endpoints en `M10-04`.
  2. **Opción B:** Ampliar la lista inicial de campos editables hacia secciones internas adicionales del portal, validando previamente dueño, fuente y permisos de cada sección añadida.
- **Impacto tras responder:** Permite a Rey cerrar `M10-03` (`docs/ACUERDO-EDICION-PORTAL-M10-03.md`) y liberar la implementación de `Portal_Revisiones` (`M10-04`..`M10-11`).

---

## 3. Hoja de accesos y límites operativos comprobados para Dirección

*Comprobado contra `src/config.js`, `src/api.js`, `src/datos.jsx`, `src/roles.js`, `src/portal-model.js`, `src/componentes/Acceso.jsx`, `src/componentes/BotonGoogle.jsx`, `apps-script/Code.gs`, `public/data.json`, `herramientas/simulador/boards/amalaya/board.mjs` y el recibo en vivo `pruebas-live-apps-script.json` (`2026-12-11T20:46:03Z`). **Cero contraseñas, tokens o secretos listados.***

### A. Puntos de entrada y servicios

| Superficie / servicio | Dirección / ubicación | Quién entra y qué ve | Comprobación y límites reales observados |
|---|---|---|---|
| **Portal público en GitHub Pages (`/` y visores 3D/360)** | [yodesarrollo.github.io/amalaya-board](https://yodesarrollo.github.io/amalaya-board/) (Base `/amalaya-board/`) | Cualquier visitante sin cuenta ve las `5` secciones públicas (`PUBLIC_SECTIONS`): `mapa`, `capas`, `seguimiento`, `observatorio`, `sistema`, más `/explorar.html`, `/modelo-completo.html`, `/levantamiento/visor/`, `/recorrido/` y `/seguimiento-3d.html`. | Despliegue en `main @ 9e7de06` (run `48865391480`). Es la careta estática (Vite + React): **no aloja datos del negocio, usuarios ni credenciales**. |
| **Modo Demostración (`public/data.json`)** | Archivo estático `public/data.json` (`cargarDemo()` en `src/api.js` / `verDemo()` en `src/datos.jsx`) | Maqueta marcada con `"demo": true` y datos 100% ficticios (incluye `Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`, `Tareas`, `Conocimientos`, `Archivos`). | `scripts/pruebas-careta.mjs` verifica en cada corrida que `demo === true`, sin pestaña `Usuarios` ni datos reales. En `modo === 'demo'` **no se guarda nada** (`editarFila` y chinches bloqueadas). *Nota actual:* `verDemo` vive en `DatosProvider` (`src/datos.jsx:243`), pero `Acceso.jsx` expone hoy directamente las `5` vistas públicas y el botón "Mi espacio". |
| **Acceso personal ("Mi espacio" en `/`)** | Modal en `src/componentes/Acceso.jsx` conectado a `APPS_SCRIPT_URL` | Personas dadas de alta en la pestaña privada `Usuarios` (`activo = si`) mediante **3 vías equivalentes**: **1) Google** (`BotonGoogle.jsx` → `google`), **2) Liga personal** (`?t=<token>` → `ligaPorCorreo` / `login`) o **3) Código personal** (`Tengo un código` → `login`). | Fail-closed: `datos.jsx` revalida el código contra el servidor al arrancar; si el servidor lo rechaza, borra `amalaya_sesion` y `amalaya_datos` de `localStorage`. La sesión local caduca a los `30` días (`SESION_DIAS`). La URL limpia `?t=` inmediatamente con `history.replaceState`. Sin cuenta nueva automática. |
| **Backend Google Apps Script (`APPS_SCRIPT_URL`)** | `https://script.google.com/macros/s/AKfycbwPFp0H11JHSdsnNjldul7vdvLmOnMx8BjV9JDjdJfU5AMf0OUCdcJpcWUjSQVweuon/exec` (`src/config.js`) | Puerta única de API (`POST` en `text/plain`). URL pública por diseño: sin código/token válido responde fail-closed y entrega cero datos privados. | **Prueba en vivo (`2026-12-11T20:46:03Z`):** `ping` OK (`200`, `2,705 ms`, `google_client_id_present: true`); `peticiones` OK (`200`, `2,230 ms`), devolvió **`0` rutas y `0` paradas** (`rutasCount: 0`, `paradasCount: 0`); `login`, `getAll` y `guardar` sin código válido devolvieron `ok: false` (`"El código no es válido. Revísalo o pide uno nuevo."`). Timeout `25 s`; arranque en frío `3–8 s`; auto-refresh cada `10 min`; máximo `300` filas recientes de `Historial` en `getAll`. |
| **Tablero maestro `BOOK` (`Google Sheets`)** | [BOOK](https://docs.google.com/spreadsheets/d/1lVZPBCxvJ6oVtqih2dEyZXX2EdpWCJQTa7L8H6m1GGo/edit) y [Amalaya · Plan 2026](https://docs.google.com/spreadsheets/d/1lVZPBCxvJ6oVtqih2dEyZXX2EdpWCJQTa7L8H6m1GGo/edit#gid=2026112911) | Dirección y coordinación de proyecto (`Metas`, `Tareas`, `Biblioteca`, `Armería`, `Paradas`, `Expediente por tarjetón`, `Bitácora`). | Requiere sesión Google con acceso al libro. El Rey centraliza escrituras automatizadas con bloqueo (`tablero.lock`) para evitar colisiones. |
| **Buzón Claude ↔ ChatGPT (`Google Sheets`)** | [Buzón](https://docs.google.com/spreadsheets/d/1CMTPUu1rrjDTsS81gk4RB2Sjs3f6kZZJFvlEM_fEw4A/edit#gid=1719039622) | Bitácora entre asistentes y recibos históricos de cuadras/metas. | Requiere permiso sobre la hoja; sólo se actualiza por fila asignada según protocolo. |
| **Simulador local de pruebas** | `herramientas/simulador/boards/amalaya/board.mjs` (`npm run simular`) | Pruebas automatizadas y revisión local sin tocar el Sheet operativo `AMALAYA - Control`. | Usa datos ficticios y cuentas simuladas de prueba; nunca escribe al backend productivo. |

### B. Perfiles y permisos validados en servidor (`apps-script/Code.gs`)

El filtrado real ocurre **en el servidor** (`PESTANAS_POR_ROL` y `ESCRITURA_POR_ROL` en `apps-script/Code.gs:153-171`); la interfaz (`src/roles.js` y `src/portal-model.js`) únicamente refleja lo entregado por el backend:

| Rol / modo | Qué recibe del servidor | Qué puede escribir / ejecutar | Límites y protecciones de seguridad |
|---|---|---|---|
| **Público (sin sesión)** | `ping`, `peticiones` públicas (sólo `id/nombre/color` de `Rutas` y `Paradas`) y vistas estáticas de Pages (`PUBLIC_SECTIONS`). | Nada en el servidor (`ok: false` en cualquier acción autenticada; `ligaPorCorreo` responde siempre mensaje genérico con límite `20/h` global y `3/h` por correo). | Nunca recibe datos privados, correos ni usuarios. Hoy `peticiones` devuelve `0` rutas/paradas en la instancia en vivo probada. |
| **Demo (`demo`)** | `public/data.json` local (datos ficticios). | Nada (sólo lectura en memoria local; sin sección `Plan`). | Verificado por `scripts/pruebas-careta.mjs` antes de cada publicación. |
| **`inversionista`** | Únicamente insumos de `Reporte` (`Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`), tomando la **última versión congelada** si existe (`ultimaVersion()`). | Ninguna escritura (`ESCRITURA_POR_ROL.inversionista = []`). | `App.jsx` sólo le renderiza `<Reporte />` + enlace al Observatorio. No ve `Tareas`, `Plan`, `Finanzas`, `Recintos`, `Historial` ni `Usuarios`. |
| **`visor`** | `Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`, `Tareas`, `Metas`, `Objetivos`, `Conocimientos`, `Archivos`, `Historial` (últimos 300). | Ninguna escritura en tablas (`ESCRITURA_POR_ROL.visor = []`); puede clavar chinches si está activo (`usarChinche`). | Sin acceso a `Plan` (`puedeEditarRol`), `Usuarios`, `Versiones` ni respaldos. |
| **`editor`** | Mismas pestañas que `visor`. | Escribe en `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`, `Tareas`, `Metas`, `Objetivos`, `Conocimientos`, `Archivos`. | No ve `Usuarios`, no congela `Versiones`, no modifica `Historial` ni `Chinches` directo. |
| **`master`** | Mismas pestañas que `editor` + `Versiones`. | Mismas escrituras que `editor` + congelar/ver versiones del Reporte (`congelarReporte`, `verVersion`). | No ve ni administra `Usuarios` ni respaldos nocturnos. |
| **`admin`** | Todas las pestañas (`Usuarios` incluido). | Todas las tablas editables + gestión de accesos (`nuevoCodigo`, `generarLiga`, `revocarLiga`) y respaldos (`respaldoAhora`, `instalarRespaldo`). | En `Usuarios`, los códigos viajan **enmascarados** (`••••1234`); un código/liga nuevo se muestra una sola vez al generarse. `vetoUsuarios` impide modificar códigos por parche, apagar/degradar cuentas `CUENTAS_MAESTRAS`, auto-quitarse el acceso o dejar cero admins activos. `Historial`, `Versiones` y `Chinches` quedan blindados contra edición directa. |

### C. Límites conocidos a tener presentes en Dirección

1. **Peticiones públicas en vivo:** en la comprobación del `2026-12-11T20:46:03Z`, `peticiones` respondió `ok: true` con `0` rutas y `0` paradas (`pruebas-live-apps-script.json`); si Dirección desea mostrar rutas/paradas públicas en ese modal, deben existir filas cargadas en el Sheet privado conectado a esa implementación.
2. **Freno anti-fuerza bruta:** tras `20` intentos inválidos globales o `8` con el mismo prefijo en `5` minutos, `autenticar()` rechaza temporalmente las entradas (`Code.gs:478-489`).
3. **Alcance del inventario 3D y editor:** la geometría 3D de M8 es un levantamiento digital provisional; el editor `M10` está en fase de definición (`M10-01/02` en Ola 1) y **no permite aún editar portada en producción** hasta completar `PM10-01` y `M10-03`..`M10-11`.
