# M9-02 · Matriz de perfiles, permisos, enmascaramiento y pruebas fail-closed

Auditoría verificada contra `src/roles.js`, `src/portal-model.js`, `src/App.jsx`, `src/datos.jsx`, `src/componentes/Acceso.jsx`, `src/componentes/Encabezado.jsx`, `src/componentes/Usuarios.jsx`, `src/componentes/Reporte.jsx`, `src/componentes/Financiero.jsx` y `apps-script/Code.gs`.

> **Principio rector:** la interfaz (`src/roles.js`, `src/portal-model.js`) únicamente oculta controles; la seguridad real vive en el servidor (`apps-script/Code.gs`), que valida código/liga en cada `doPost` en modo **fail-closed** (`{ok:false}` y cero datos ante credencial vacía, inválida o inactiva).

---

## 1. Matriz maestra de los 7 perfiles / modos

| Perfil / Modo | Cómo inicia sesión | Secciones UI visibles (`portal-model.js` / `App.jsx`) | Pestañas entregadas por servidor (`PESTANAS_POR_ROL` en `Code.gs`) | Pestañas escribibles (`ESCRITURA_POR_ROL` en `Code.gs`) | Acciones exclusivas o especiales permitidas | Enmascaramiento y restricciones aplicadas |
|---|---|---|---|---|---|---|
| **`público`** | Sin sesión (`!sesion` en `Acceso.jsx`) | **5** (`PUBLIC_SECTIONS`): `mapa`, `capas`, `seguimiento`, `observatorio`, `sistema` + modal *Peticiones a la ciudad* + visor `explorar.html` | **0 privadas.** Solo acciones públicas sin credencial: `ping` (entrega `google_client_id`), `peticiones` (`Rutas` y `Paradas` filtradas) | **0** (ninguna) | `ping`, `peticiones`, `ligaPorCorreo` (respuesta siempre genérica), `google` (valida `id_token`) | Nunca recibe `Espacios`, `Finanzas_Lineas`, `Tareas`, `Usuarios` ni archivos privados. En `Observatorio` solo guarda en `localStorage` local. |
| **`demo`** | `verDemo()` (`datos.jsx:243` → `public/data.json`, `demo: true`)* | **10** (todas menos `plan`, porque `puedeEditarRol('demo') === false` y `Metas` no existe en `data.json`; `modelos` visible si `VITE_BIBLIOTECA_3D=true`) | **0 de Apps Script.** Lee únicamente `public/data.json` (10 pestañas sintéticas: `Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`, `Tareas`, `Conocimientos`, `Archivos`; sin `Usuarios`) | **0** (`datos.jsx` bloquea `editarFila`, `crearFila`, `borrarFila` y `subirArchivo`; nunca envía escrituras al backend) | Navegación de demostración con pastilla *"Demostración"* | Sin `Usuarios`, sin `Chinche`, sin `Actualizar`, sin `EstadoGuardado`, sin `congelarReporte`. (*Nota M9-01: `Acceso.jsx` hoy no expone botón que invoque `verDemo()`*). |
| **`inversionista`** | Código, liga `?t=` o Google en `Usuarios` (`rol: inversionista`, `activo: si`) | **1 única vista:** `reporte` (`App.jsx:80` + `portal-model.js:19`) + enlace directo a `observatorio.html` en `Encabezado.jsx:43` | **7** (`Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`). Si existe versión en `Versiones`, recibe la **última versión congelada** (`congelada`) | **0** (`[]`) | Solo lectura del Reporte (`login`, `getAll`) | **Nunca** recibe `Usuarios`, `Tareas`, `Metas`, `Objetivos`, `Conocimientos`, `Archivos`, `Historial`, `Versiones` ni `Chinches`. Rechazado en `chinche`, `subirArchivo`, `verArchivo` y `congelarReporte`. |
| **`visor`** | Código, liga `?t=` o Google (`rol: visor`, `activo: si`) | **10** (todas menos `plan`, ya que `puedeEditarRol('visor') === false`; `modelos` visible con flag) | **13** (`Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`, `Tareas`, `Metas`, `Objetivos`, `Conocimientos`, `Archivos`, `Historial`) | **0** (`[]`) | `login`, `getAll`, **`chinche`** (clavar pendientes), **`verArchivo` solo para `tipo === 'render360'`** | **Nunca** recibe `Usuarios`, `Versiones` ni `Chinches`. Rechazado al escribir en cualquier pestaña, subir archivos, ver documentos privados (`tipo !== 'render360'`) o congelar reportes. |
| **`editor`** | Código, liga `?t=` o Google (`rol: editor`, `activo: si`) | **11** (`SECTIONS` completo: `mapa`, `capas`, `modelos`, `seguimiento`, `recintos`, `finanzas`, `reporte`, `plan`, `observatorio`, `sistema`, `ayuda`) | **13** (idénticas a `visor`) | **11 operativas:** `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`, `Tareas`, `Metas`, `Objetivos`, `Conocimientos`, `Archivos` | `guardar`, `crear`, `borrar` (en 11 pestañas), `subirArchivo`, `verArchivo` (`documento` y `render360`), `chinche`, `chincheSecuencia` (solo suya) | **Nunca** recibe `Usuarios` ni `Versiones`. Rechazado al escribir en `Config`, `Usuarios`, `Historial`, `Versiones` o `Chinches`, y rechazado en `congelarReporte`, `verVersion`, `nuevoCodigo`, `generarLiga`, `revocarLiga` y respaldos. |
| **`master`** | Código, liga `?t=` o Google (`rol: master`, `activo: si`) | **11** (`SECTIONS` completo) + controles *"Versiones / Congelar esta versión"* en `Reporte.jsx` | **14** (las 13 de `editor` + **`Versiones`**) | **11 operativas** (idénticas a `editor`) | Todo lo de `editor` + **`congelarReporte`**, **`verVersion`** (`Reporte.jsx`), `chincheSecuencia` (cualquier dueño) | **Nunca** recibe ni escribe `Usuarios`, ni escribe en `Config`, `Historial`, `Versiones` o `Chinches`. Rechazado en `nuevoCodigo`, `generarLiga`, `revocarLiga`, `respaldoAhora` e `instalarRespaldo`. |
| **`admin`** | Código, liga `?t=` o Google (`rol: admin`, `activo: si`; cuentas en `CUENTAS_MAESTRAS` se auto-restauran al entrar por Google) | **11** (`SECTIONS` completo) + botón engrane ⚙️ *"Accesos"* (`Usuarios.jsx`) + edición de `Parametros` (`Config`) en `Financiero.jsx` + `Versiones` en `Reporte.jsx` | **15** (las 14 de `master` + **`Usuarios` enmascarados**; nunca `Chinches`) | **13:** `Config`, `Usuarios` + las 11 operativas (**nunca** `Historial`, `Versiones` ni `Chinches`) | Todo lo de `master` + **`nuevoCodigo`**, **`generarLiga`**, **`revocarLiga`**, **`respaldoAhora`**, **`instalarRespaldo`** | `Usuarios` viaja **enmascarado** (`codigo_enmascarado`, `tiene_liga`) sin secretos planos. Protegido por `vetoUsuarios`: no puede escribir `codigo_acceso`/`liga_token` vía `guardar`, ni apagar/degradar cuentas maestras, a sí mismo o al último admin activo. |

---

## 2. Cobertura exacta de pestañas del Sheet (`TABS` en `apps-script/Code.gs:46-145`)

| Pestaña en Sheet (`TABS`) | `admin` (Lee / Escribe) | `master` (Lee / Escribe) | `editor` (Lee / Escribe) | `visor` (Lee / Escribe) | `inversionista` (Lee / Escribe) | Notas de control en servidor |
|---|---|---|---|---|---|---|
| `Config` | Lee / **Escribe** | Lee / No | Lee / No | Lee / No | Lee / No | Solo `admin` modifica parámetros globales (`Financiero.jsx:661`). |
| `Usuarios` | **Enmascarada** / **Escribe*** | **No** / No | **No** / No | **No** / No | **No** / No | `*` Sujeta a `vetoUsuarios`; `codigo_acceso` y `liga_token` nunca se parchan por `guardar`. |
| `Espacios` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | Lee / No | Polígono, tipo, estado y m². |
| `Factores` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | Lee / No | Insumos del cálculo financiero (`Reporte` y `Finanzas`). |
| `Finanzas_Lineas` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | Lee / No | Líneas de ingreso/costo; valores sanitizados anti-fórmula. |
| `Escenarios` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | Lee / No | Escenarios activos por espacio. |
| `Rutas` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | Lee / No | También alimenta endpoint público `peticiones` (solo `id, nombre, color`). |
| `Paradas` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | Lee / No | También alimenta `peticiones` (`id, ruta_id, nombre, elementos, fotos`). |
| `Tareas` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | **No** / No | Pendientes privados del equipo (nunca llegan al inversionista). |
| `Metas` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | **No** / No | Requerida por `PlanAccion` junto a `puedeEditarRol(role)`. |
| `Objetivos` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | **No** / No | Parte del mini MOAC. |
| `Conocimientos` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | **No** / No | Alimenta fichas y borradores JSON de `Recintos.jsx`. |
| `Archivos` | Lee / **Escribe** | Lee / **Escribe** | Lee / **Escribe** | Lee / No | **No** / No | `file_id` de Drive; documentos privados solo vía `verArchivo`. |
| `Historial` | Lee (últ. 300) / **No** | Lee (últ. 300) / **No** | Lee (últ. 300) / **No** | Lee (últ. 300) / **No** | **No** / No | **Solo escritura interna del servidor** (`anotarHistorial`). |
| `Versiones` | Lee / **No** | Lee / **No** | **No** / No | **No** / No | **No** / No | **Solo escritura interna** vía `congelarReporte` (`admin`/`master`). |
| `Chinches` | **No** / **No** | **No** / **No** | **No** / **No** | **No** / **No** | **No** / No | **Solo escritura interna** vía `action: 'chinche'` y puente GitHub (`CHINCHES_TOKEN`). |

---

## 3. Enmascaramiento, acciones exclusivas y defensas antifallo

1. **Enmascaramiento en `accGetAll` (`Code.gs:520-531, 538-541`):**
   - `enmascarar(codigo)` devuelve `'••••'` si la longitud es `<= 4`, o `'••••' + codigo.slice(-4)` en caso contrario.
   - Para el rol `admin`, cada fila de `Usuarios` reemplaza los secretos reales por `{ id, nombre, correo, rol, codigo_enmascarado, activo, tiene_liga, ultimo_acceso, maestra, yo }`. Ni `codigo_acceso` ni `liga_token` viajan jamás en `getAll`.
   - `nuevoCodigo` (`Code.gs:858-877`) y `generarLiga` (`Code.gs:885-902`) generan el valor aleatorio con `Utilities.computeDigest(SHA_256, uuid+uuid)` y lo devuelven **una sola vez** al admin que lo solicitó; después solo es visible enmascarado (`••••XXXX` o `tiene_liga: 'si'`).
2. **Redacción en `Historial` (`Code.gs:689-700`):**
   - `CAMPOS_SECRETOS = ['codigo_acceso', 'liga_token']`. Tanto `textoHistorial()` como `resumenFila()` sustituyen estos campos por `'••••'` (o `''` si están vacíos), evitando fugas al crear o borrar usuarios.
3. **Blindaje de cuentas (`vetoUsuarios`, `Code.gs:1003-1036`):**
   - Prohíbe modificar `codigo_acceso` o `liga_token` mediante `guardar`.
   - Protege correos listados en la propiedad del script `CUENTAS_MAESTRAS`: impide apagarlos, degradarlos, cambiarles el correo o borrarlos desde el tablero.
   - Impide que un `admin` se quite su propio acceso/rol y bloquea desactivar o degradar al último `admin` activo.
4. **Autenticación y frenos (`autenticar`, `Code.gs:442-489`):**
   - Exige longitud mínima `4`, compara `codigo_acceso` y `liga_token` con `comparacionConstante()` y requiere `activo === 'si'`.
   - Aplica tope de **20 intentos / 5 min** global y **8 intentos / 5 min** por prefijo de 2 caracteres (`MAX_INTENTOS`).
   - Límite de borrados: `25/hora` por usuario; subidas: `30/hora`; congelar reporte: `10/hora`; chinches: `60/hora`; peticiones públicas: `60/5min`.
5. **Paridad con `src/roles.js` y `src/portal-model.js`:**
   - `ROLES = ['admin', 'master', 'editor', 'visor', 'inversionista']` coincide exactamente con las llaves de `PESTANAS_POR_ROL` y `ESCRITURA_POR_ROL`.
   - `puedeEditarRol(rol)` (`admin`, `master`, `editor`) coincide exactamente con tener pestañas en `ESCRITURA_POR_ROL` (`> 0`).
   - `puedeCongelarRol(rol)` (`admin`, `master`) coincide exactamente con `accCongelarReporte`, `accVerVersion` y lectura de `Versiones`.

---

## 4. Recibo de verificación en vivo read-only (`APPS_SCRIPT_URL`)

Fuente verificada: `/home/direccion/yod-agent-world/tablero/trabajos/2026-12-11-amalaya-m2-m9-m10/pruebas-live-apps-script.json`.

- **Fecha UTC de ejecución:** `2026-12-11T20:46:03Z`
- **Endpoint auditado (`src/config.js`):** `https://script.google.com/macros/s/AKfycbwPFp0H11JHSdsnNjldul7vdvLmOnMx8BjV9JDjdJfU5AMf0OUCdcJpcWUjSQVweuon/exec`
- **Declaración de seguridad:** corrida **100 % read-only / negativa**; **cero uso de claves, tokens o ligas reales** y **cero escrituras** sobre el Google Sheet productivo `"AMALAYA - Control"`.

| Prueba ejecutada en vivo | HTTP | Latencia (ms) | Respuesta observada | Dictamen |
|---|---:|---:|---|---|
| `ping` | `200` | `2,705.4` | `{"ok": true, "servicio": "amalaya-board", "google_client_id_present": true}` | Backend vivo y Google Sign-In configurado. |
| `peticiones` (pública) | `200` | `2,230.0` | `{"ok": true, "rutasCount": 0, "paradasCount": 0}` | Endpoint público operativo; devuelve 0 rutas y 0 paradas hoy en Sheet productivo (brecha registrada para `M9-03` / `M9-07`). |
| `login` sin código válido (`failClosedLogin`) | `200` | `2,971.8` | `{"ok": false, "error": "El código no es válido. Revísalo o pide uno nuevo."}` | Rechazo **fail-closed** confirmado. |
| `getAll` sin código válido (`failClosedGetAll`) | `200` | `2,571.7` | `{"ok": false, "hasDatos": false, "error": "El código no es válido. Revísalo o pide uno nuevo."}` | Rechazo **fail-closed** sin filtrar `datos`. |
| `guardar` sin código válido (`failClosedGuardar`) | `200` | `4,317.6` | `{"ok": false, "error": "El código no es válido. Revísalo o pide uno nuevo."}` | Rechazo **fail-closed** sin mutación en Sheet. |

---

## 5. Documentación de la suite automatizada reproducible (`scripts/pruebas-permisos-apps-script.mjs`)

La suite [scripts/pruebas-permisos-apps-script.mjs](../scripts/pruebas-permisos-apps-script.mjs) ejecuta `apps-script/Code.gs` dentro de un contexto aislado `node:vm` usando stubs ligeros en memoria (`SpreadsheetApp`, `PropertiesService`, `LockService`, `Utilities`, `CacheService`, `ContentService`, `DriveApp`, `MailApp`, `ScriptApp`, `Session`, `UrlFetchApp`, `Logger`), **sin acceso a red, sin hoja productiva y sin secretos reales**.

### Comando de ejecución

```bash
nice -n 19 ionice -c3 node scripts/pruebas-permisos-apps-script.mjs
```

### Casos cubiertos (11/11 aprobados en verificación)

1. **`doGet` / `ping` / `peticiones` públicas:** confirman que sin credencial no viajan `datos`, `Espacios`, `Usuarios` ni `Finanzas_Lineas`, y `peticiones` solo expone los campos permitidos de `Rutas` y `Paradas`.
2. **Autenticación fail-closed:** verifica rechazo (`ok: false`, sin `datos`/`codigo`/`liga`) en `login`, `getAll`, `guardar`, `crear`, `borrar`, `congelarReporte`, `nuevoCodigo`, `generarLiga`, `revocarLiga` y `respaldoAhora` ante código vacío, corto (`< 4`), inexistente o usuario `activo='no'`.
3. **Freno de intentos en `autenticar`:** valida bloqueo tras 8 intentos fallidos por prefijo sin afectar a otro prefijo válido, y bloqueo tras 20 intentos globales.
4. **Equivalencia y revocación de `liga_token`:** verifica inicio con `liga_token` y rechazo inmediato tras `revocarLiga`.
5. **`accGetAll` por rol y enmascaramiento de `Usuarios`:** valida exactamente `PESTANAS_POR_ROL` para los 5 roles; confirma que `inversionista` recibe solo 7 pestañas, `editor`/`master`/`visor` nunca reciben `Usuarios`, `admin` recibe `Usuarios` enmascarados (`••••1XYZ`, sin `codigo_acceso` ni `liga_token` planos en toda la respuesta) y contrato `sinCambios: true`.
6. **`validarEscritura` (`guardar`/`crear`/`borrar`):** verifica rechazo total a `visor` e `inversionista`; rechazo a `editor`/`master` en `Config` y `Usuarios`; rechazo a **todos** los roles (incluido `admin`) al intentar escribir en `Historial`, `Versiones` o `Chinches`.
7. **`vetoUsuarios` y redacción en `Historial`:** confirma bloqueo contra parcheo de `codigo_acceso`/`liga_token`, protección de `CUENTAS_MAESTRAS`, bloqueo de auto-degradación, regla de último `admin` activo, enmascaramiento `'••••'` para códigos `<= 4` caracteres y cero credenciales planas en `Historial`.
8. **`congelarReporte` y `verVersion`:** confirma acceso exclusivo de `admin`/`master`, rechazo a `editor`/`visor`/`inversionista` y entrega de la versión congelada al `inversionista` con únicamente 7 pestañas.
9. **Acciones exclusivas de `admin`:** verifica que `nuevoCodigo`, `generarLiga`, `revocarLiga` y `respaldoAhora` rechacen a `master`, `editor`, `visor` e `inversionista`, y que `nuevoCodigo` invalide de inmediato la clave anterior.
10. **`subirArchivo`, `verArchivo` y `chinche`:** valida que `visor` no suba archivos ni abra documentos privados (`tipo !== 'render360'`), sí abra `render360` y clave chinches, mientras `inversionista` queda rechazado en todos ellos.
11. **Paridad frontend-backend (`src/roles.js` + `src/portal-model.js` ↔ `apps-script/Code.gs`):** verifica coincidencia exacta de los 5 roles, `puedeEditarRol`, `puedeCongelarRol`, `availableSections` con respuestas reales de `accGetAll`, modo `demo` (`public/data.json`) y `PUBLIC_SECTIONS`.
