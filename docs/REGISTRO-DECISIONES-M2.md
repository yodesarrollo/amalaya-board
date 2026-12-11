# Registro de decisiones y accesos comprobados · Mesa Amalaya (`M2-03`)

> **Estado del documento:** **Cerrado al corte `2026-12-11`** tras resolver Dirección **`PM9-01 = Opción A`** y **`PM10-01 = Opción A`**. Consolida las decisiones cerradas de M8, M9 y M10 junto con la matriz verificada de accesos, roles y límites operativos sin exponer secretos.
>
> **Declaración explícita de seguridad:** Este documento **NO contiene contraseñas, códigos de acceso, ligas personales (`?t=`), tokens de usuario, llaves privadas OAuth, tokens de GitHub/Drive, IDs privados del Google Sheet operativo (`AMALAYA - Control`) ni secreto alguno**. Todas las credenciales y datos privados viven fuera de este repositorio público, dentro del Sheet privado y las Propiedades del Script de Google Apps Script.

Portada de la Mesa: [MESA-AMALAYA-M2.md](MESA-AMALAYA-M2.md) · Matriz de cruces: [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md).

---

## 1. Decisiones cerradas de Dirección (`M8`, `M9` y `M10`)

| Folio | Meta | Decisión cerrada y fecha | Fuente y trazabilidad verificada | Impacto operativo vigente |
|---|---|---|---|---|
| **`PM8-01`** | **M8** | **Confirmación del inventario GEO y alcance final de 33 cuadras / 139 inmuebles (`2026-12-04`).** Polígono fijado en `33` cuadras (`C01`–`C33`) y `139` inmuebles únicos (con `PL-GA` aparte para `140` en `seguimiento-ligero.json` y `141` claves provisionales en `identificadores-provisionales.json`). | `M8-08` ([MATRIZ-COBERTURA-M8.md](MATRIZ-COBERTURA-M8.md)) y `M8-12` ([ENTREGA-FINAL-M8.md](ENTREGA-FINAL-M8.md)). | Corte `55/55` en `main @ 9e7de06` (`m8-corte-final-2026-12-11`, `worldSha256: 8b559142...`). El levantamiento digital no sustituye topografía ni deslinde legal/catastral. |
| **`PM8-20`** | **M8** *(heredada)* | **Pantalla móvil de referencia `440 × 956 px` CSS (`2026-12-04`).** Verificación estándar en `1366 × 860 px` (escritorio) y `440 × 956 px` (móvil). | [ACTA-VERIFICACION-M8-11.md](ACTA-VERIFICACION-M8-11.md) y [DICTAMEN-LIVE-M9-06.md](DICTAMEN-LIVE-M9-06.md). | Criterio obligatorio en `M9-06`, `M9-10` y vista previa del editor `M10-05` (`0` overflow horizontal). |
| **`PM9-01`** | **M9** | **Opción A aprobada (`2026-12-11 15:03 -07:00`).** Concentrar la primera entrega del portal en navegación 3D escritorio/móvil, contrato de ficha por cuadra (`33/33`, `139`), verificación de los 5 perfiles (`admin`, `master`, `editor`, `visor`, `inversionista`) y seguimiento de un pendiente piloto en el circuito actual (`Tareas`/`Chinches` sobre `C10`/`E-001`), dejando la conexión automática externa del Observatorio (Celavii / respaldo compartido) anotada para decisión propia posterior. | `BOOK/Paradas!E22:F22`, [REGISTRO-OBSERVATORIO-M9-09.md](REGISTRO-OBSERVATORIO-M9-09.md), [PILOTO-PENDIENTE-M9-07.md](PILOTO-PENDIENTE-M9-07.md), [ACTA-PERMISOS-PORTAL-M9-08.md](ACTA-PERMISOS-PORTAL-M9-08.md). | Permitió implementar y verificar en simulador `M9-07` y `M9-08`, completar `M9-06`/`M9-10`/`M9-11` y mantener `Observatorio -> conexiones` en estado `pending`. |
| **`PM10-01`** | **M10** | **Opción A aprobada (`2026-12-11 15:03 -07:00`).** Arrancar v1 del editor únicamente con los `36` campos texto-plano y URLs bajo lista blanca de `portal-contenido-v1`, mantener `PortalInicio.jsx` en reserva (`obligatorio: false`) conservando entrada directa en `Mapa 3D`, aplicar separación estricta `revisor_id !== autor_id` en servidor con Alejandro Puebla como `admin` aprobador titular, y confirmar al redactor productivo nominal antes del despliegue Apps Script (`M10-11`). | `BOOK/Paradas!E23:F23`, [CATALOGO-EDITORIAL-M10-01.md](CATALOGO-EDITORIAL-M10-01.md), [ACUERDO-EDICION-PORTAL-M10-03.md](ACUERDO-EDICION-PORTAL-M10-03.md), [AUDITORIA-EDITOR-PORTAL-M10-09.md](AUDITORIA-EDITOR-PORTAL-M10-09.md). | Permitió construir `Portal_Revisiones` en `Code.gs` y `EditorPortal.jsx` / `portal-contenido-default.js` probados en VM + simulador, sin alterar el Apps Script productivo hasta `M10-11`. |

---

## 2. Hoja de accesos y límites operativos comprobados para Dirección

*Comprobado contra `src/config.js`, `src/api.js`, `src/datos.jsx`, `src/roles.js`, `src/portal-model.js`, `src/portal-contenido-default.js`, `src/portal-contenido-cliente.js`, `src/componentes/Acceso.jsx`, `apps-script/Code.gs`, `public/data.json`, `herramientas/simulador/boards/amalaya/board.mjs` y el recibo en vivo `pruebas-live-apps-script.json` (`2026-12-11T20:46:03Z`). **Cero contraseñas, tokens o secretos listados.***

### A. Puntos de entrada y servicios

| Superficie / servicio | Dirección / ubicación | Quién entra y qué ve | Comprobación y límites reales observados |
|---|---|---|---|
| **Portal público en GitHub Pages (`/` y visores 3D/360)** | [yodesarrollo.github.io/amalaya-board](https://yodesarrollo.github.io/amalaya-board/) (Base `/amalaya-board/`) | Cualquier visitante sin cuenta ve las `5` secciones públicas (`PUBLIC_SECTIONS`): `mapa`, `capas`, `seguimiento`, `observatorio`, `sistema`, más `/explorar.html`, `/modelo-completo.html`, `/levantamiento/visor/`, `/recorrido/` y `/seguimiento-3d.html`. | Careta estática (Vite + React). Si el Apps Script no responde o aún no tiene `portalContenidoPublico`, renderiza de inmediato `src/portal-contenido-default.js` sin errores. **No aloja datos privados del negocio, usuarios ni credenciales.** |
| **Modo Demostración (`public/data.json`)** | Archivo estático `public/data.json` (`cargarDemo()` en `src/api.js` / `verDemo()` en `src/datos.jsx`) | Maqueta marcada con `"demo": true` y datos 100% ficticios. | `scripts/pruebas-careta.mjs` verifica en cada corrida que `demo === true`, sin pestaña `Usuarios` ni datos reales. En `modo === 'demo'` **no se guarda nada**. |
| **Acceso personal ("Mi espacio" en `/`)** | Modal en `src/componentes/Acceso.jsx` conectado a `APPS_SCRIPT_URL` | Personas en pestaña privada `Usuarios` (`activo = si`) mediante Google, liga `?t=` o código personal. | Fail-closed: `datos.jsx` revalida en el servidor al arrancar y limpia `localStorage` si falla. La sesión caduca a los `30` días. |
| **Backend Google Apps Script (`APPS_SCRIPT_URL`)** | URL pública declarada en `src/config.js` | Puerta única de API (`POST` en `text/plain`). Sin credencial válida solo atiende `ping`, `peticiones` y (al desplegarse `M10-11`) `portalContenidoPublico` publicada. | **Prueba en vivo (`2026-12-11T20:46:03Z`):** `ping` (`2,705 ms`) y `peticiones` (`2,230 ms`, `0` rutas/paradas); `login`/`getAll`/`guardar` inválidos devuelven `ok: false`. Timeout `25 s`; arranque en frío `3–8 s`. **Nota de gobernanza:** las nuevas acciones `portal*` en `apps-script/Code.gs` requieren el despliegue web autorizado en `M10-11` para operar en producción; hasta entonces se prueban únicamente en VM y simulador. |
| **Tablero maestro `BOOK` (`Google Sheets`)** | [BOOK](https://docs.google.com/spreadsheets/d/1lVZPBCxvJ6oVtqih2dEyZXX2EdpWCJQTa7L8H6m1GGo/edit) | Dirección y coordinación de proyecto (`Metas`, `Tareas`, `Paradas`, `Expediente`, `Dictámenes`, `Entregas`, `Biblioteca`, `Armería`, `Bitácora`). | Requiere sesión Google autorizada; escrituras automatizadas centralizadas con `flock`. |
| **Simulador local de pruebas** | `herramientas/simulador/boards/amalaya/board.mjs` (`npm run simular`) | Pruebas automatizadas y revisión multi-rol con cuentas `SIMULADOR` (`U-001` admin), `EDITOR1` (`U-002`), `INVERSOR1` (`U-003`), `MASTER1` (`U-004`) y `VISOR1` (`U-005`). | Usa datos ficticios; nunca escribe al backend productivo ni al Sheet `"AMALAYA - Control"`. |

### B. Perfiles y permisos validados en servidor (`apps-script/Code.gs` + simulador)

| Rol / modo | Qué recibe del servidor | Qué puede escribir / ejecutar | Límites y protecciones fail-closed |
|---|---|---|---|
| **Público (sin sesión)** | `ping`, `peticiones` públicas, `portalContenidoPublico` (solo revisión `publicada`/`restaurada` más reciente) y vistas `PUBLIC_SECTIONS`. | Nada en el servidor (`ok: false` en acciones autenticadas; `ligaPorCorreo` con límite `20/h` global y `3/h` por correo). | Nunca recibe datos privados, borradores, `motivo_revision`, correos ni IDs de usuario. |
| **Demo (`demo`)** | `public/data.json` local. | Nada (sin `Plan`, sin `Editor del portal`, sin guardado). | Verificado por `scripts/pruebas-careta.mjs`. |
| **`inversionista`** | Únicamente insumos de `Reporte` (última versión congelada si existe) + enlace al Observatorio. | Ninguna escritura (`ESCRITURA_POR_ROL.inversionista = []`). | Relegado estrictamente a `<Reporte />` (`src/App.jsx:99`). Bloqueado de `portalListarRevisiones` y todas las acciones `portal*`. |
| **`visor`** | Todas las pestañas operativas de lectura (sin `Usuarios`, `Versiones` ni `Portal_Revisiones`). | Ninguna escritura tabular; puede clavar chinches (`usarChinche`). | Sin acceso a `Plan` (`puedeEditarRol`) ni a `Editor del portal` / `Portal_Revisiones`. |
| **`editor`** | Igual que `visor` + acceso autenticado a `portalListarRevisiones` y vista previa `?preview_revision=`. | Escribe tablas operativas (no `Config`, `Usuarios`, `Historial`, `Versiones`, `Chinches`, `Portal_Revisiones` directo) + `portalGuardarBorrador` y `portalEnviarRevision`. | No puede aprobar, rechazar, publicar ni restaurar portada (`portalAprobar`/`portalRechazar`/`portalPublicar`/`portalRestaurar` → `ok: false`). |
| **`master`** | Igual que `editor` + `Versiones` + gestión editorial. | Igual que `editor` + `congelarReporte`, `verVersion` y aprobar/rechazar/publicar/restaurar portada. | Anti-autoaprobación estricta (`revisor_id !== autor_id` sobre borradores propios); no ve ni edita `Usuarios` ni respaldos nocturnos. |
| **`admin`** | Todas las pestañas operativas (`Usuarios` con códigos enmascarados) + gestión editorial. | Igual que `master` + gestión de `Usuarios`, respaldos y acciones editoriales sobre borradores de otro autor. | `vetoUsuarios`, anti-autoaprobación en `Portal_Revisiones` y exclusión de `Historial`, `Versiones`, `Chinches` y `Portal_Revisiones` de edición directa por `guardar`/`crear`/`borrar`. |

---

## 3. Pendiente acotado para puesta en marcha productiva (`M10-11`)

1. Confirmar en `Usuarios` de `"AMALAYA - Control"` a la persona con rol `editor` que preparará borradores productivos.
2. Autorizar y publicar la nueva versión de `apps-script/Code.gs` en Google Apps Script para activar `Portal_Revisiones` en vivo y ejecutar la demostración final `M10-11` junto con `M2-04`.
