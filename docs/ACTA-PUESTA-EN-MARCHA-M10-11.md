# Acta de puesta en marcha y verificación en vivo · M10-11

> **Declaración explícita de seguridad:** Este documento público **no contiene correos personales, contraseñas, códigos de acceso, ligas `?t=`, tokens, llaves privadas ni IDs de hojas o proyectos privados de Google**. Todas las credenciales y revisiones viven únicamente en el almacenamiento privado de Google Apps Script.

- **Meta / Folio:** `M10` · `M10-11` (*Demostrar el ciclo de edición con Dirección*).
- **Fecha de cierre en vivo (UTC):** `2026-12-12T04:43:36Z` (`2026-12-11 21:43 -07:00`, Hermosillo).
- **Sitio auditado en producción:** [https://yodesarrollo.github.io/amalaya-board/](https://yodesarrollo.github.io/amalaya-board/) (base publicada sobre `main` `30af6e4` tras PR #171 y PR #173).
- **Backend productivo (`APPS_SCRIPT_URL` en `src/config.js`):** actualizado a **versión `8`** de producción manteniendo el endpoint público existente, el manifiesto `appsscript`, la lógica `ChincheSecuencia`, las Propiedades del Script, los respaldos diarios y un respaldo completo previo de la **versión `7`** para reversión inmediata.

---

## 1. Preparación de producción (`AMALAYA - Control` + Apps Script v8)

| Comprobación | Resultado observado | Evidencia / detalle técnico |
| --- | --- | --- |
| **Despliegue Apps Script v8** | **Exitoso** | Código productivo actualizado a versión `8` conservando `appsscript`, `ChincheSecuencia` y propiedades existentes (`v7` respaldada). |
| **Inicialización no destructiva (`setup`)** | **Exitoso** | `18` pestañas activas; nuevas pestañas `Portal_Revisiones` y `Predios` creadas sin alterar ninguna fila existente. |
| **Cuentas activas con regla de 2 personas** | **Verificado** | Dos administradores distintos activos (`U-002` autor y `U-001` revisor), satisfaciendo `revisor_id !== autor_id`. |
| **Protección `fail-closed` anónima / inválida** | **Exitoso (`ok: false`)** | `listarPredios` (sin código e inválido) y `portalListarRevisiones` (sin código) rechazan con `ok: false` (`0` filas privadas); adicionalmente la ruta `chinches` con token inválido devolvió en vivo `ok: false` (`"No autorizado."`). |
| **Público `peticiones` y `portalContenidoPublico`** | **Exitoso (`ok: true`)** | `ping` (`ok: true`), `peticiones` (`ok: true`) y `portalContenidoPublico` (`ok: true`, sirviendo esquema v1). |

---

## 2. Demostración guiada del ciclo editorial completo en vivo (`PR-001 → PR-002`)

Ejecutado directamente en sesión real de navegador sobre [yodesarrollo.github.io/amalaya-board](https://yodesarrollo.github.io/amalaya-board/) con cuentas reales autenticadas por Google Sign-In:

| Etapa del flujo | Actor / ID | Estado observado | Marca de tiempo UTC / Verificación |
| --- | --- | --- | --- |
| **1. Guardado y envío a revisión (`PR-001 · v1`)** | `U-002` (`alexpueblag`, `admin`) | `en_revision` | `2026-12-12T04:15:37.263Z` · SHA-256 `2ee75fc77162f68e3892c5ee944d910d9a5d264d8faf31c33cca67c05b9aace7` (`36` claves, `4,098` bytes). Vista previa desktop verificada. |
| **2. Bloqueo de autoaprobación en vivo** | `U-002` (`alexpueblag`) | **Bloqueado (`[disabled]`)** | En pestaña `Historial y versiones (1)`, los botones **Aprobar** y **Rechazar** permanecieron deshabilitados para `U-002` con aviso explícito de regla de dos personas. |
| **3. Aprobación por segunda persona (`PR-001`)** | `U-001` (`Administración Amalaya`, `admin`) | `aprobada` | `2026-12-12T04:41:48.988Z` · Verificado `revisor_id = U-001 !== autor_id = U-002`. |
| **4. Publicación y lectura pública (`PR-001`)** | `U-001` (`Administración Amalaya`) | `publicada` | `2026-12-12T04:42:27.230Z` · API `portalContenidoPublico` devolvió en vivo `ok: true`, `publicado: true`, `version_seq: 1`, `36` claves. |
| **5. Restauración inmutable (`PR-002 · v2`)** | `U-001` (`Administración Amalaya`) | `restaurada` | `2026-12-12T04:43:09.320Z` · `restaurada_de_id: PR-001`, SHA-256 idéntico (`2ee75fc7...`), historial mostrando `Historial y versiones (2)`. |
| **6. Verificación final de salida pública (`v2`)** | Visitante anónimo (`portalContenidoPublico`) | `ok: true`, `publicado: true` | `2026-12-12T04:43:36Z` · Sirve `revision_id: PR-002`, `version_seq: 2`, `contenido_keys_count: 36`. |

---

## 3. Verificación en vivo de `Predios y suelo` (`P1-1`) y corrección puntual detectada

Durante la prueba en vivo con `?seccion=predios`:
1. Ambos administradores (`U-002` y `U-001`) cargaron correctamente la **Calculadora Residual de Tierra y PAC ("Sistema Walmart")** (`$16,244,889 MXN` de tope inicial, `$13,537 MXN/m²`, `DSCR 1.43×`) y el **Padrón privado `C01–C33`**.
2. Al iniciar sesión con Google estando ya posicionado en `?seccion=predios`, se observó una condición de carrera de un ciclo de render donde `sesionRef.current` en `src/datos.jsx` se actualizaba en `useEffect` padre después del `useEffect` inicial de `Predios.jsx` (mostrando aviso transitorio hasta pulsar `Reintentar`).
3. **Corrección aplicada en `src/datos.jsx`:** asignación síncrona `sesionRef.current = sesion` durante el render en `DatosProvider`, garantizando que cualquier vista hija lea de inmediato el código de sesión tras el inicio de sesión.

---

## 4. Reversión y continuidad operativa

- **Reversión editorial instantánea (< 5 s):** desde `Editor del portal → Historial y versiones → Restaurar esta versión` sobre cualquier revisión `publicada` o `restaurada` previa (comprobado en vivo con `PR-001 → PR-002`).
- **Reversión de código Apps Script:** restauración inmediata hacia la versión `7` inmutable en el historial de implementaciones.
- **Estado final `M10-11`:** todos los requisitos de demostración, separación de roles, trazabilidad SHA-256, historial inmutable y respaldo han quedado verificados en producción.
