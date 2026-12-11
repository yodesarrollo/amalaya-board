# M9-07 · Piloto de seguimiento de pendientes ligado a `E-001` ↔ `C10`

**Fecha:** `2026-12-11` · **Rama:** `m9-m10-m2/ola3-cierre-m9-y-editor-m10`  
**Decisión aplicable:** `PM9-01 = Opción A` (flujo piloto ejecutado en simulador local y contrato puro, **sin tocar** Google Sheets productivos `"AMALAYA - Control"`, `apps-script/Code.gs` ni `public/data.json`).

---

## 1. Qué se implementó

### 1.1 Correcciones menores de contrato (`src/ficha-cuadra.js` y `scripts/pruebas-contrato-ficha-cuadra.mjs`)
- **`src/ficha-cuadra.js` (`extraerCuadraDeTexto`):** se ajustó la expresión regular a `/\bcuadra\s*[:=]?\s*(c\s*0*\d{1,2})\b(?!\s*-)/i` para evitar falsos positivos en referencias compuestas como `"Cuadra C1-01"` que antes devolvían `C01`.
- **`src/ficha-cuadra.js` (`resolverVinculo3DEspacio`):** antes de interpretar `espacio.id` como cuadra, ahora exige `/^c\s*0*\d{1,2}$/i.test(String(espacio.id || '').trim())`, evitando que identificadores numéricos desnudos (`"10"` o `10`) resuelvan por accidente a `C10`.
- **`scripts/pruebas-contrato-ficha-cuadra.mjs`:** se agregaron regresiones explícitas para `{ id: 'E-099', nombre: 'Cuadra C1-01', notas: 'Cuadra C1-01' }`, `{ id: '10', nombre: 'Lote diez' }` y `{ id: 10, nombre: 'Lote diez' }` esperando `null`.

### 1.2 Vínculo piloto en datos del simulador (`herramientas/simulador/boards/amalaya/datos.mjs`)
- En `datos.Espacios`, la fila `E-001` (`Foro Amalaya`) incorpora `cuadra_id: 'C10'`, vinculando el piloto de seguimiento a la cuadra canónica `C10` del levantamiento 3D sin modificar `public/data.json`.
- Se añadió en `datos.Usuarios` la cuenta simulada `U-005` (`Visor de prueba`, rol `visor`, `codigo_enmascarado: '••••SIM5'`).

### 1.3 Servidor simulado y trazabilidad de pendientes (`herramientas/simulador/boards/amalaya/board.mjs`)
- Se exportó `resetSimulador()` para reiniciar determinísticamente `db`, `congeladas`, `caidaRed`, `escriturasPos`, `v` y `portalSeq` entre pruebas Node sin romper ninguna exportación consumida por `simular.mjs` (`base`, `CODIGO`, `locales`, `PUNTO_CON_RENDER`, `video`, `antes`, `servidor`, `rapido`, `guion`, `gifs`).
- En `crear` y `guardar` sobre `Tareas`:
  - Se conservan los campos `espacio_id`, `cuadra_id` y la información textual de la fila en `db.Tareas`.
  - Se registran automáticamente en `db.Historial` la creación (`campo: '(fila nueva)'`) con el resumen JSON de la fila y cada actualización de campo (`antes` → `despues`), manteniendo la detección de conflicto optimista (`esperado`).
- `chinche` valida roles autorizados (`admin`, `master`, `editor`, `visor`), rechaza `inversionista`, conserva idempotencia por `id` y nunca expone `Chinches` dentro de `getAll`.

### 1.4 Suite automatizada de flujo piloto (`scripts/pruebas-seguimiento-piloto-m9.mjs`)
Importa `servidor` y `resetSimulador` de `herramientas/simulador/boards/amalaya/board.mjs`, `resolverVinculo3DEspacio` de `src/ficha-cuadra.js`, y carga `public/levantamiento/cuadras.json` y `public/levantamiento/cuadras/asignaciones.json` para validar de punta a punta el flujo `M9-07`:
1. `EDITOR1` (`U-002`) consulta `getAll` y obtiene `E-001` (`Foro Amalaya`, `cuadra_id: 'C10'`).
2. `resolverVinculo3DEspacio(e001, { cuadras, asignaciones })` resuelve exactamente a `cuadraId: 'C10'`, `modo: 'cuadra'`, `urlModelo: '/amalaya-board/modelo-completo.html?cuadra=C10'`, `urlIdentificar: '/amalaya-board/modelo-completo.html?cuadra=C10&identificar=1'` y `urlCaminar: '/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1'`.
3. `EDITOR1` crea una tarea piloto en `Tareas` ligada a `espacio_id: 'E-001'` y `cuadra_id: 'C10'`.
4. Se verifica que `getAll` devuelva la tarea con `cuadra_id: 'C10'` y que `Historial` registre `(fila nueva)` con autor `Luis Puebla` y referencias `"espacio_id":"E-001"` y `"cuadra_id":"C10"`.
5. `EDITOR1` actualiza `hecho: 'si'` vía `guardar`, confirma la protección de conflicto con `esperado: { hecho: 'no' }`, y verifica la transición `no` → `si` en `Historial` y `getAll`.
6. `EDITOR1` clava una chinche de prueba (`CHN-PILOTO-M9-07`) vía `chinche`, verifica idempotencia (`repetida: true`) y confirma ausencia de `Chinches` en `getAll`.

---

## 2. Contrato de pendiente ligado a `C10` / `E-001` (sin tocar Sheets productivos)

| Campo / Elemento | Valor de contrato en piloto | Regla de operación (`PM9-01 = Opción A`) |
|---|---|---|
| Fila de `Espacios` | `id: "E-001"`, `nombre: "Foro Amalaya"`, `cuadra_id: "C10"` | Definido en `herramientas/simulador/boards/amalaya/datos.mjs`; `public/data.json` y el Sheet real no se alteran. |
| Vínculo 3D (`src/ficha-cuadra.js`) | `cuadraId: "C10"`, `urlModelo: "/amalaya-board/modelo-completo.html?cuadra=C10"` | Validado contra `cuadras.json` (`33/33`) y `asignaciones.json` (`139/139`). |
| Fila de `Tareas` | `{ id: "T-XXX", espacio_id: "E-001", cuadra_id: "C10", texto, responsable, fecha, hecho }` | `espacio_id` enlaza con `FichaEspacio.jsx` y `cuadra_id` ancla la cuadra canónica `C10`. |
| Bitácora (`Historial`) | `{ fecha, usuario, tab: "Tareas", llave, campo, antes, despues }` | Escrita únicamente por el servidor en `crear` y `guardar`. |
| Chinche de campo (`chinche`) | `{ id, pantalla: "seguimiento-3d", vista: "cuadra-C10", texto }` | Permitida para `admin`, `master`, `editor` y `visor`; aislada de `getAll`. |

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
