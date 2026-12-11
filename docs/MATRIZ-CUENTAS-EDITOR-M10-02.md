# Arquitectura editorial, máquina de estados y matriz de cuentas · `M10-02`

**Fecha:** `2026-12-11` · **Corte base:** `main @ 9e7de06` (`m8-corte-final-2026-12-11`)  
**Frente:** `M10 · Editor del portal principal` (Ola 1 · Diseño previo a `PM10-01`)  
**Documentos relacionados:** [CATALOGO-EDITORIAL-M10-01.md](./CATALOGO-EDITORIAL-M10-01.md) · [ESQUEMA-PORTAL-CONTENIDO-V1.json](./ESQUEMA-PORTAL-CONTENIDO-V1.json)

---

## 1. Infraestructura base auditada (estado actual)

El backend en `apps-script/Code.gs` y el cliente en `src/api.js`, `src/datos.jsx` y `src/roles.js` ya operan bajo un modelo **fail-closed** verificado en producción (recibo `pruebas-live-apps-script.json` del `2026-12-11T20:46:03Z`):

- **`ping` (sin código):** HTTP 200, `{ ok: true, servicio: "amalaya-board", google_client_id_present: true }` (`2705.4 ms`).
- **`peticiones` (sin código):** HTTP 200, `{ ok: true, rutasCount: 0, paradasCount: 0 }` (`2230.0 ms`).
- **Fail-closed (`failClosedLogin`, `failClosedGetAll`, `failClosedGuardar` sin credencial válida):** HTTP 200 con `{ ok: false, error: "El código no es válido. Revísalo o pide uno nuevo." }` y `hasDatos: false`.
- **Roles existentes (`src/roles.js:8-15` y `apps-script/Code.gs:153-171`):** `admin`, `master`, `editor`, `visor`, `inversionista`.
- **Premisa pública (`scripts/pruebas-careta.mjs` y `scripts/verificar-publicacion.mjs`):**
  - El repositorio público lleva la careta (`public/data.json` con `demo: true`, sin `Usuarios`, sin `codigo_acceso`, sin datos reales prohibidos; `src/config.js` sin IDs de Google Sheets ni carpetas de Drive; paleta WCAG 4.5:1 preservada).
  - El portal público independiente no importa el proveedor de negocio (`scripts/verificar-publicacion.mjs:259` verifica explícitamente que `src/preview-recorrido.jsx` no incluya `datos.jsx`).

---

## 2. Esquema de la nueva pestaña `Portal_Revisiones` en `apps-script/Code.gs`

Para soportar borradores, revisión entre dos personas, publicación y restauración con trazabilidad completa sin infraestructura externa, se agregará en Ola 3 (`M10-04`) la definición `TABS.Portal_Revisiones` en `apps-script/Code.gs`:

```javascript
Portal_Revisiones: {
  keyField: 'id',
  headers: [
    'id',
    'version_seq',
    'estado',
    'contenido_json',
    'contenido_sha256',
    'autor_id',
    'autor_nombre',
    'creado_en',
    'revisor_id',
    'revisor_nombre',
    'revisado_en',
    'motivo_revision',
    'publicado_en',
    'restaurada_de_id',
  ],
  prefix: 'PR-',
}
```

### 2.1 Contrato de columnas

| # | Columna | Tipo / formato | Regla en servidor |
|---:|---|---|---|
| 1 | `id` | Texto `PR-001`, `PR-002`… | Generado en servidor con `siguienteNumero` bajo `LockService` (`conCandado`). |
| 2 | `version_seq` | Entero secuencial (`1`, `2`, `3`…) | Monotónico creciente asignado en servidor al crear o restaurar una fila. |
| 3 | `estado` | Enumeración cerrada | Solo `borrador`, `en_revision`, `aprobada`, `rechazada`, `publicada`, `restaurada`. |
| 4 | `contenido_json` | JSON canónico stringificado | Validado contra `ESQUEMA-PORTAL-CONTENIDO-V1.json` (máx. 16,384 bytes). |
| 5 | `contenido_sha256` | Hexadecimal SHA-256 (64 chars) | Calculado en servidor con `Utilities.computeDigest(SHA_256, contenido_json)`. |
| 6 | `autor_id` | ID de `Usuarios` (`U-XXX`) | Derivado de `usuario.id` autenticado (nunca confiado del cliente). |
| 7 | `autor_nombre` | Texto plano | Derivado de `usuario.nombre` autenticado. |
| 8 | `creado_en` | ISO-8601 UTC | Escrito por servidor al crear o actualizar borrador. |
| 9 | `revisor_id` | ID de `Usuarios` (`U-XXX`) o vacío | Escrito al aprobar/rechazar; debe cumplir `revisor_id !== autor_id`. |
| 10 | `revisor_nombre` | Texto plano o vacío | Derivado de `usuario.nombre` revisor. |
| 11 | `revisado_en` | ISO-8601 UTC o vacío | Escrito por servidor en `portalAprobar` / `portalRechazar`. |
| 12 | `motivo_revision` | Texto plano (0–300 chars) | Obligatorio (mín. 5 chars) en `portalRechazar`; sanitizado con `sanitizarValor()`. |
| 13 | `publicado_en` | ISO-8601 UTC o vacío | Escrito por servidor en `portalPublicar` o `portalRestaurar`. |
| 14 | `restaurada_de_id` | ID origen (`PR-XXX`) o vacío | Solo poblado por `portalRestaurar` apuntando a la fila publicada/restaurada origen. |

### 2.2 Blindaje de hoja y exclusión de escritura genérica

1. **`blindarColumnas()` y `sanitizarValor()`:** agregar todas las columnas de texto/hash/JSON (`version_seq`, `contenido_json`, `contenido_sha256`, `autor_nombre`, `creado_en`, `revisor_nombre`, `revisado_en`, `motivo_revision`, `publicado_en`) con formato `@` en `blindarColumnas()` para evitar reinterpretación de fechas o ejecución de fórmulas en Sheets, y aplicar `sanitizarValor()` a todas las columnas de texto de `Portal_Revisiones` al escribir filas.
2. **Fuera de `ESCRITURA_POR_ROL`:** igual que `Historial`, `Versiones` y `Chinches` (`Code.gs:165-166`), `Portal_Revisiones` queda **excluida de `accGuardar`, `accCrear` y `accBorrar`**. Ningún rol (ni siquiera `admin`) puede alterar filas vía `guardar`/`crear`/`borrar`.
3. **Fuera de `PESTANAS_POR_ROL` de lectura masiva:** `visor` e `inversionista` no reciben `Portal_Revisiones` en `getAll`. La lectura autenticada pasa por `portalListarRevisiones` restringida a `['admin', 'master', 'editor']`.

---

## 3. Máquina de estados y reglas fail-closed en servidor

### 3.1 Diagrama de transiciones válidas

```mermaid
stateDiagram-v2
    [*] --> borrador : portalGuardarBorrador (nueva fila)
    borrador --> borrador : portalGuardarBorrador (re-edición)
    borrador --> en_revision : portalEnviarRevision
    en_revision --> borrador : portalGuardarBorrador (invalida revisión previa)
    en_revision --> aprobada : portalAprobar (master/admin != autor_id + sha256)
    en_revision --> rechazada : portalRechazar (master/admin != autor_id + motivo)
    aprobada --> borrador : portalGuardarBorrador (CADUCA aprobación previa)
    rechazada --> borrador : portalGuardarBorrador (limpia rechazo previo)
    aprobada --> publicada : portalPublicar (master/admin + sha256)
    publicada --> restaurada : portalRestaurar (crea NUEVA fila con restaurada_de_id)
    restaurada --> restaurada : portalRestaurar (crea NUEVA fila con restaurada_de_id)
```

> **Inmutabilidad del historial publicado:** las filas en estado `publicada` o `restaurada` **nunca** se editan ni borran. La versión pública activa es siempre la fila con el mayor `version_seq` cuyo `estado` sea `'publicada'` o `'restaurada'`.

### 3.2 Tabla de acciones (`Code.gs`), permisos y validaciones fail-closed

| Acción (`doPost`) | Roles permitidos | Estado origen requerido | Estado destino | Reglas fail-closed obligatorias en servidor |
|---|---|---|---|---|
| `portalContenidoPublico` | Anónimo (pública, sin código) | `publicada` o `restaurada` (mayor `version_seq`) | — (solo lectura) | Límite `dentroDeLimite('portal_publico', 120, 300)`. Entrega **únicamente** `{ ok: true, schemaVersion: 1, revision_id, version_seq, publicado_en, contenido_sha256, contenido }`. Si no hay fila publicada: `{ ok: true, publicado: false, contenido: null }`. Cero correos, IDs de usuario, borradores o motivos. |
| `portalListarRevisiones` | `editor`, `master`, `admin` | Cualquiera | — (solo lectura) | Rechaza `visor`, `inversionista` o código inválido (`403`/fail-closed). Permite cargar `?preview_revision=<id>` solo con sesión autorizada. |
| `portalGuardarBorrador` | `editor`, `master`, `admin` | Nueva fila o `borrador`, `en_revision`, `aprobada`, `rechazada` | `borrador` | Valida todo `contenido` contra `ESQUEMA-PORTAL-CONTENIDO-V1.json` (llaves cerradas, longitudes, sin caracteres de control, URLs en lista blanca). **Rechaza editar filas `publicada` o `restaurada`**. Si re-edita `en_revision`/`aprobada`/`rechazada`, limpia `revisor_id`, `revisor_nombre`, `revisado_en`, `motivo_revision`, actualiza `autor_id`/`autor_nombre` al usuario actual y recalcula `contenido_sha256`. |
| `portalEnviarRevision` | `editor`, `master`, `admin` | `borrador` | `en_revision` | Verifica `contenido_sha256` enviado === `fila.contenido_sha256` almacenado. Rechaza borradores vacíos o de otros estados. |
| `portalAprobar` | `master`, `admin` | `en_revision` | `aprobada` | **Rechaza `editor`, `visor`, `inversionista`**. **Anti-autoaprobación:** exige `String(usuario.id) !== String(fila.autor_id)`. Exige coincidencia exacta de `contenido_sha256`. Re-valida esquema antes de aprobar. |
| `portalRechazar` | `master`, `admin` | `en_revision` | `rechazada` | **Rechaza `editor`, `visor`, `inversionista`**. Exige `String(usuario.id) !== String(fila.autor_id)` y `motivo_revision.trim().length >= 5` (máx. 300). No altera la versión publicada. |
| `portalPublicar` | `master`, `admin` | `aprobada` | `publicada` | **Rechaza `editor`, `visor`, `inversionista`**. Rechaza cualquier estado distinto de `aprobada`. Verifica `contenido_sha256` exacto y esquema válido. Escribe `publicado_en` y registra evento en `Historial`. |
| `portalRestaurar` | `master`, `admin` | Origen `publicada` o `restaurada` | Nueva fila `restaurada` | **Rechaza `editor`, `visor`, `inversionista`**. Nunca modifica la fila origen ni borra filas intermedias. Crea una fila nueva (`PR-XXX`, `version_seq + 1`, `estado = 'restaurada'`, `restaurada_de_id = origen.id`, `publicado_en = ahora`) validando integridad de `contenido_sha256` e historial en `Historial`. |

### 3.3 Fallback estático en frontend (`src/portal-contenido-default.js`)

1. **Archivo base inmutable en repo (`src/portal-contenido-default.js`, Ola 3 / `M10-07`):** contendrá `PORTAL_CONTENIDO_DEFAULT` sincronizado 1:1 con `valoresPorDefecto` de `ESQUEMA-PORTAL-CONTENIDO-V1.json`, más la función pura de validación cliente `validarContenidoPortal(payload)`.
2. **Arranque instantáneo sin parpadeo ni pantalla rota:** el portal pinta de inmediato con `PORTAL_CONTENIDO_DEFAULT` y consulta `portalContenidoPublico` en segundo plano (solo si `BACKEND_LISTO`).
3. **Fail-closed en cliente:**
   - Si falla la red, expira `TIMEOUT_MS`, responde HTML en vez de JSON, `ok !== true`, `publicado !== true`, o `validarContenidoPortal(r.contenido)` detecta un campo inválido/URL fuera de lista blanca: se descarta silenciosamente la respuesta remota y permanece activo `PORTAL_CONTENIDO_DEFAULT`.
   - **Regla de aislamiento (`verificar-publicacion.mjs:259`):** el módulo `src/portal-contenido-default.js` (y cualquier hook/cargador usado por `Acceso.jsx` o `preview-recorrido.jsx`) **no importará `src/datos.jsx`**, evitando arrastrar el proveedor de negocio privado hacia pantallas públicas.

---

## 4. Matriz de cuentas de prueba en simulador y entorno aislado

### 4.1 Diagnóstico de credenciales simuladas hoy en `board.mjs` y `datos.mjs`

Al auditar `herramientas/simulador/boards/amalaya/board.mjs:11-15` y `herramientas/simulador/boards/amalaya/datos.mjs:13-17` se observa:

- `SIMULADOR` existe en `board.mjs:12`: `{ id: 'U-001', rol: 'admin', nombre: 'Alejandro Puebla' }`.
- `EDITOR1` existe en `board.mjs:13`: `{ rol: 'editor', nombre: 'Luis Puebla' }` — **hallazgo:** en `board.mjs` le falta `id: 'U-002'` (sí presente en `datos.mjs:15`), dato indispensable en Ola 3 para evaluar la regla `revisor_id !== autor_id`.
- `INVERSOR1` existe en `board.mjs:14`: `{ rol: 'inversionista', nombre: 'Inversionista de prueba' }` (en `datos.mjs:17` es `U-003`).
- `datos.mjs:16` ya declara `{ id: 'U-004', nombre: 'Máster de prueba', correo: 'master@ejemplo.mx', rol: 'master', ... }`, pero `QUIENES` en `board.mjs` aún no expone código `MASTER1` ni cuenta simulada `VISOR1`.

> **Regla de no contaminación:** en Ola 1 no se modifican `board.mjs`, `Code.gs` ni Google Sheets reales, y **ninguna clave o liga productiva** se incluye en este documento ni en el código.

### 4.2 Matriz de pruebas por cuenta (espejo simulador Ola 3+ y `scripts/pruebas-editor-portal.mjs`)

| Cuenta simulada (código de prueba) | ID / Rol en simulador | Función en flujo editorial | Operaciones PERMITIDAS (esperado `ok: true`) | Operaciones RECHAZADAS en servidor (esperado `ok: false`) |
|---|---|---|---|---|
| **`EDITOR1`** *(redactora)* | `U-002` · `editor` | Redactar contenido y mandar a revisión | `portalGuardarBorrador`, `portalListarRevisiones`, `portalEnviarRevision`, abrir `?preview_revision=<id>` | `portalAprobar`, `portalRechazar`, `portalPublicar`, `portalRestaurar`, escribir en `Portal_Revisiones` vía `guardar`/`crear`/`borrar` |
| **`MASTER1`** *(revisora / publicadora principal)* | `U-004` · `master` *(por alta en `board.mjs` en Ola 3)* | Revisar borradores de `EDITOR1`, aprobar/rechazar, publicar y restaurar | `portalListarRevisiones`, `portalAprobar` (si `autor_id !== 'U-004'`), `portalRechazar` (con motivo, si `autor_id !== 'U-004'`), `portalPublicar` (si `estado === 'aprobada'`), `portalRestaurar`, y `portalGuardarBorrador`/`portalEnviarRevision` propios | Auto-aprobar o auto-rechazar un borrador propio (`autor_id === 'U-004'`), publicar sin `aprobada`, aprobar con `contenido_sha256` obsoleto tras reedición |
| **`SIMULADOR`** *(admin / segundo revisor)* | `U-001` · `admin` | Administración, revisión cruzada y contingencia | Mismas capacidades editoriales que `master` sobre borradores de otro autor (`autor_id !== 'U-001'`) | Auto-aprobar borrador con `autor_id === 'U-001'`, modificar filas vía `guardar`/`crear`/`borrar` en `Portal_Revisiones` |
| **`VISOR1`** *(sin permiso editorial)* | `U-005` · `visor` *(por alta en simulador)* | Verificar exclusión de roles de solo lectura del tablero | Ver portada pública ya publicada (`portalContenidoPublico`) y secciones de lectura | `portalListarRevisiones`, vista previa de borradores, `portalGuardarBorrador`, `portalEnviarRevision`, `portalAprobar`, `portalRechazar`, `portalPublicar`, `portalRestaurar` |
| **`INVERSOR1`** *(sin permiso editorial)* | `U-003` · `inversionista` | Verificar aislamiento de vista `Reporte` (`App.jsx:80`) | Ver únicamente `<Reporte />` congelado (`PESTANAS_POR_ROL.inversionista`) | Cualquier acción `portal*` autenticada y acceso a vista previa de borradores |
| **Anónimo / código inválido** (`""`, `"INVALIDO"`) | Sin sesión | Visitante público de careta | `ping`, `peticiones`, `portalContenidoPublico` (solo JSON público publicado, con fallback a `src/portal-contenido-default.js`) | Todas las acciones autenticadas (`{ ok: false, error: "El código no es válido. Revísalo o pide uno nuevo." }`, replicando `failClosedLogin` / `failClosedGetAll` / `failClosedGuardar` de `pruebas-live-apps-script.json`) |

### 4.3 Casos de verificación obligatorios vinculados a pruebas existentes

1. **Paridad con `pruebas-live-apps-script.json`:** toda prueba en entorno aislado (`board.mjs` + VM Node de `Code.gs`) debe reproducir el mismo rechazo fail-closed para credenciales vacías/inválidas en las 7 acciones privadas nuevas (`portal*`).
2. **Paridad con `scripts/pruebas-careta.mjs`:** verificar automáticamente que ni `src/portal-contenido-default.js` ni los fixtures de `Portal_Revisiones` en el repo contengan datos prohibidos (`pruebas-careta.mjs:41-44`), pestaña `Usuarios`, `codigo_acceso`, ni URLs fuera de lista blanca.
3. **Paridad con `scripts/verificar-publicacion.mjs`:**
   - Ningún campo publicado introduce `<script>`, `<iframe`, atributos `on*=` ni esquemas `javascript:`/`data:`.
   - `src/preview-recorrido.jsx` sigue sin importar `datos.jsx`.
   - El editor no toca archivos 3D ni altera `worldSha256`.
4. **Ciclo completo en `M10-09` (`scripts/pruebas-editor-portal.mjs`):**
   - `EDITOR1` crea borrador → intenta publicar (rechazado) → intenta aprobar (rechazado) → envía a revisión (`en_revision`).
   - `EDITOR1` edita de nuevo el borrador → vuelve a `borrador` y caduca cualquier revisión previa.
   - `EDITOR1` reenvía a revisión → `MASTER1` intenta aprobar con `sha256` viejo (rechazado) → aprueba con `sha256` vigente (`aprobada`).
   - Prueba negativa anti-autoaprobación: `MASTER1` crea borrador propio e intenta `portalAprobar` (rechazado por `revisor_id === autor_id`).
   - `MASTER1` publica (`publicada`) → `portalContenidoPublico` sin código entrega la nueva versión sin metadatos privados.
   - `MASTER1` restaura una versión publicada previa (`portalRestaurar`) → crea fila nueva con `restaurada_de_id`, conserva la anterior intacta en historial y `portalContenidoPublico` sirve la versión restaurada.
   - Caída simulada de red/backend → frontend muestra instantáneamente `src/portal-contenido-default.js` sin error ni pantalla rota.

---

## 5. Pendiente explícito de decisión `PM10-01` (bloquea `M10-03`)

Las tarjetas **`M10-01`** y **`M10-02`** quedan cerradas como diseño y contrato en Ola 1. El paso a **`M10-03`** (`docs/ACUERDO-EDICION-PORTAL-M10-03.md`) y la implementación productiva (`M10-04`..`M10-11`) permanecen **bloqueados hasta que Dirección resuelva `PM10-01`**:

1. **Campos aprobados en `portal-contenido-v1`:** confirmar qué subconjunto de los 36 campos de [ESQUEMA-PORTAL-CONTENIDO-V1.json](./ESQUEMA-PORTAL-CONTENIDO-V1.json) queda habilitado desde el primer despliegue y si `PortalInicio.jsx` permanece desactivado o se monta en portada.
2. **Nombramiento nominal de personas responsables:**
   - ¿Quién(es) fungirá(n) como **persona redactora** (`editor`)?
   - ¿Quién(es) fungirá(n) como **persona revisora y publicadora** (`master` o `admin`, obligatoriamente distinta a la redactora)?
3. **Confirmación de alcance v1:** validar que no se requieren medios externos ni edición de estilos CSS en esta versión (estrictamente texto plano + rutas en lista blanca).
