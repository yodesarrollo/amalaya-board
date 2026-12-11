# M9-08 · Acta de permisos multi-rol y espejo editorial `Portal_Revisiones` en simulador

**Fecha:** `2026-12-11` · **Rama:** `m9-m10-m2/ola3-cierre-m9-y-editor-m10`  
**Referencias:** [`apps-script/Code.gs`](../apps-script/Code.gs) · [`docs/MATRIZ-PERFILES-ACCESOS-M9-02.md`](./MATRIZ-PERFILES-ACCESOS-M9-02.md) · [`docs/MATRIZ-CUENTAS-EDITOR-M10-02.md`](./MATRIZ-CUENTAS-EDITOR-M10-02.md) · [`docs/ESQUEMA-PORTAL-CONTENIDO-V1.json`](./ESQUEMA-PORTAL-CONTENIDO-V1.json)

> **Alcance (`PM9-01 = Opción A`):** toda la verificación de matriz multi-rol y flujo editorial se realizó contra el simulador local (`herramientas/simulador/boards/amalaya/`) y el sandbox VM de `apps-script/Code.gs`, **sin modificar** Google Sheets productivos, `apps-script/Code.gs` ni `public/data.json`.

---

## 1. Cuentas simuladas y matriz de permisos en `board.mjs` / `datos.mjs`

### 1.1 Cuentas (`QUIENES` en `board.mjs` y `Usuarios` en `datos.mjs`)
- `SIMULADOR` → `{ id: 'U-001', rol: 'admin', nombre: 'Alejandro Puebla' }`
- `EDITOR1` → `{ id: 'U-002', rol: 'editor', nombre: 'Luis Puebla' }`
- `INVERSOR1` → `{ id: 'U-003', rol: 'inversionista', nombre: 'Inversionista de prueba' }`
- `MASTER1` → `{ id: 'U-004', rol: 'master', nombre: 'Máster de prueba' }`
- `VISOR1` → `{ id: 'U-005', rol: 'visor', nombre: 'Visor de prueba' }` (agregada a `datos.Usuarios` con `codigo_enmascarado: '••••SIM5'`, `activo: 'si'`, `tiene_liga: 'no'`).

### 1.2 Reglas fail-closed implementadas en `servidor(accion, b)`
1. **Autenticación (`Object.hasOwn(QUIENES, codigo)`):** códigos vacíos, desconocidos o propiedades de prototipo (`__proto__`, `constructor`, `toString`) reciben `{ ok: false, error: 'El código no es válido. Revísalo o pide uno nuevo.' }` sin `datos`, `codigo` ni `liga`.
2. **`getAll` (`PESTANAS_POR_ROL`):**
   - `admin`: 15 pestañas (`Config`, `Usuarios` enmascarada con `maestra`/`yo` y sin `codigo_acceso`/`liga_token`, 11 operativas, `Historial`, `Versiones`). Nunca incluye `Chinches` ni `Portal_Revisiones`.
   - `master`: 14 pestañas (excluye `Usuarios`, `Chinches` y `Portal_Revisiones`).
   - `editor` y `visor`: 13 pestañas (excluyen `Usuarios`, `Versiones`, `Chinches` y `Portal_Revisiones`).
   - `inversionista`: 7 pestañas (`Config`, `Espacios`, `Factores`, `Finanzas_Lineas`, `Escenarios`, `Rutas`, `Paradas`) o la última versión congelada (`congelada`). Nunca recibe `Usuarios`, `Versiones`, `Tareas`, `Metas`, `Objetivos`, `Conocimientos`, `Archivos`, `Historial`, `Chinches` ni `Portal_Revisiones`.
3. **`guardar` / `crear` / `borrar` (`ESCRITURA_POR_ROL`):**
   - Rechaza totalmente a `visor` e `inversionista`.
   - Rechaza a todos los roles (incluido `admin`) en `Portal_Revisiones`, `Historial`, `Versiones` y `Chinches`.
   - Rechaza a `editor` y `master` en `Config` y `Usuarios`.
   - `admin` conserva `vetoUsuarios` y redacción de secretos en `Historial`.
4. **Acciones privilegiadas y operativas:**
   - `chinche`: permitida a `admin`, `master`, `editor` y `visor`; rechazada a `inversionista`.
   - `congelarReporte` y `verVersion`: exclusivas de `admin` y `master`.
   - `nuevoCodigo`, `generarLiga`, `revocarLiga`, `respaldoAhora` e `instalarRespaldo`: exclusivas de `admin`.
   - `verArchivo` (`render360`): permitida a `admin`, `master`, `editor` y `visor`; rechazada a `inversionista`. `subirArchivo`: rechazada a `visor` e `inversionista`.

---

## 2. Espejo completo de `Portal_Revisiones` y 8 acciones `portal*`

En `herramientas/simulador/boards/amalaya/board.mjs` se inicializa `db.Portal_Revisiones = []` (reiniciable mediante `resetSimulador()`) y se validan todos los contenidos contra `docs/ESQUEMA-PORTAL-CONTENIDO-V1.json` (leído una sola vez al cargar el módulo con `readFileSync`), exigiendo llaves cerradas, longitudes máximas, rechazo de caracteres de control ASCII y marcado HTML, listas blancas de URLs/imágenes (`patronUrlPermitida` / `patronImagenPermitida`) sin `..` ni esquemas prohibidos, tamaño máximo de `16384` bytes UTF-8 y digest SHA-256 calculado con `node:crypto`.

| Acción | Roles permitidos | Reglas verificadas |
|---|---|---|
| `portalContenidoPublico` | Pública (sin código) | Si no hay filas publicadas devuelve `{ ok: true, publicado: false, contenido: null }`. Si existe fila `publicada` o `restaurada`, devuelve la de mayor `version_seq` verificando integridad SHA-256 y esquema, sin campos privados (`autor_id`, `autor_nombre`, `revisor_id`, `revisor_nombre`, `motivo_revision`, `correo`). |
| `portalListarRevisiones` | `editor`, `master`, `admin` | Rechaza `visor`, `inversionista` y códigos inválidos. |
| `portalGuardarBorrador` | `editor`, `master`, `admin` | Crea o actualiza a `borrador` calculando `contenido_sha256`; rechaza editar filas `publicada` o `restaurada`; al re-editar `en_revision`/`aprobada`/`rechazada` limpia datos de revisión previa. |
| `portalEnviarRevision` | `editor`, `master`, `admin` | Exige estado `borrador` y coincidencia exacta de `contenido_sha256`. |
| `portalAprobar` | `master`, `admin` | Rechaza `editor`, `visor` e `inversionista`; exige `en_revision`, `revisor_id !== autor_id` (anti-autoaprobación), `contenido_sha256` exacto y esquema válido. |
| `portalRechazar` | `master`, `admin` | Rechaza `editor`, `visor` e `inversionista`; exige `en_revision`, `revisor_id !== autor_id` y `motivo_revision` entre `5` y `300` caracteres. |
| `portalPublicar` | `master`, `admin` | Rechaza `editor`, `visor` e `inversionista`; exige estado `aprobada`, `contenido_sha256` exacto y anota en `Historial`. |
| `portalRestaurar` | `master`, `admin` | Exige origen `publicada` o `restaurada`; crea nueva fila `restaurada` con `version_seq` creciente y `restaurada_de_id` sin modificar ni borrar filas previas, y registra el evento en `Historial`. |

---

## 3. Verificación ejecutada y salida real observada

Comandos ejecutados secuencialmente en `/home/direccion/worktrees/m8-rey-verify`:

```bash
nice -n 19 ionice -c3 node scripts/pruebas-contrato-ficha-cuadra.mjs
nice -n 19 ionice -c3 node scripts/pruebas-seguimiento-piloto-m9.mjs
nice -n 19 ionice -c3 node scripts/pruebas-permisos-apps-script.mjs
```

Salida real observada:

```text
Contrato Ficha ↔ Cuadra OK: 33/33 cuadras, 139/139 edificios, pilotos C10/C25/C32 y cero falsos positivos.
  ✓ M9-07 · Flujo completo: E-001 → vínculo C10 → crear tarea → Historial → guardar hecho=si → chinche
  ✓ M9-08 · Fail-closed ante credenciales inválidas y separación exacta de PESTANAS_POR_ROL en 5 roles
  ✓ M9-08 · ESCRITURA_POR_ROL, congelarReporte, verVersion, chinche y acciones exclusivas de admin
  ✓ M9-08 · Espejo Portal_Revisiones: 8 acciones portal*, validación ESQUEMA v1, anti-autoaprobación y restauración inmutable

Resultado piloto M9-07/M9-08: 4/4 bloques aprobados (887 aserciones verificadas).
  ✓ doGet/ping/peticiones públicas sin credenciales no filtran datos privados
  ✓ Fail-closed en login, getAll, guardar, crear, borrar y acciones privilegiadas ante código vacío o inválido
  ✓ Freno de intentos en autenticar bloquea tras MAX_INTENTOS y recupera con otro prefijo
  ✓ Acceso con liga_token es equivalente al código y se rechaza tras revocarLiga
  ✓ accGetAll entrega exactamente las pestañas de PESTANAS_POR_ROL y nunca expone Usuarios sin admin ni credenciales en claro
  ✓ validarEscritura bloquea a visor e inversionista y protege Historial, Versiones y Chinches contra todo rol
  ✓ vetoUsuarios impide parchar códigos/ligas, degradar cuenta maestra, auto-degradarse o dejar cero admins
  ✓ congelarReporte y verVersion exclusivos de admin y master; inversionista lee snapshot congelado sin fugas
  ✓ nuevoCodigo, generarLiga, revocarLiga y respaldoAhora solo responden a admin
  ✓ subirArchivo, verArchivo y chinche respetan la jerarquía de roles
  ✓ Paridad exacta entre src/roles.js, src/portal-model.js y apps-script/Code.gs

Resultado: 11/11 pruebas aprobadas.
```
