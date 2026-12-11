# Auditoría del backend editorial del portal principal · `M10-04 / M10-06 / M10-08 / M10-09`

**Fecha:** `2026-12-11`  
**Rama:** `m9-m10-m2/ola3-cierre-m9-y-editor-m10`  
**Documentos base:** [MATRIZ-CUENTAS-EDITOR-M10-02.md](./MATRIZ-CUENTAS-EDITOR-M10-02.md) · [ESQUEMA-PORTAL-CONTENIDO-V1.json](./ESQUEMA-PORTAL-CONTENIDO-V1.json) · [CATALOGO-EDITORIAL-M10-01.md](./CATALOGO-EDITORIAL-M10-01.md)

---

## 1. Alcance implementado y auditado en `apps-script/Code.gs`

1. **Nueva pestaña `TABS.Portal_Revisiones`** (`prefix: 'PR-'`, `keyField: 'id'`):
   - 14 columnas exactas: `id`, `version_seq`, `estado`, `contenido_json`, `contenido_sha256`, `autor_id`, `autor_nombre`, `creado_en`, `revisor_id`, `revisor_nombre`, `revisado_en`, `motivo_revision`, `publicado_en`, `restaurada_de_id`.
   - Excluida explícitamente de `ESCRITURA_POR_ROL.admin` (junto con `Historial`, `Versiones` y `Chinches`) y fuera de `PESTANAS_POR_ROL` para todos los roles (`admin`, `editor`, `master`, `visor`, `inversionista`).
   - Columnas blindadas con formato `'@'` en `blindarColumnas()`: `version_seq`, `contenido_json`, `contenido_sha256`, `autor_nombre`, `creado_en`, `revisor_nombre`, `revisado_en`, `motivo_revision`, `publicado_en`.
   - Inicialización perezosa segura `obtenerHojaSeguro('Portal_Revisiones', ...)` y limpieza de apóstrofe inicial en lectura (`limpiarApostrofePortal`) para `contenido_json` y `contenido_sha256`.

2. **Esquema estricto y canonización (`PORTAL_CONTENIDO_ESQUEMA_V1`):**
   - Definición autocontenida con los **36 campos** exactos de `docs/ESQUEMA-PORTAL-CONTENIDO-V1.json` (`texto_plano`, `imagen_url_permitida`, `lista_tarjetas_destacadas`, `lista_enlaces_destacados`, `lista_textos_planos`), incluyendo `maxLength`, `maxItems`, `itemMaxLength`, `obligatorio` y `subcampos`.
   - `validarYCanonizarContenidoPortal(entrada)`: rechaza objetos no planos, llaves desconocidas, `__proto__`, `constructor`, `prototype`, caracteres de control `[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]`, saltos de ruta `..` / `%2e%2e`, URLs fuera de `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)[^\s<>"'\\]*$`, imágenes fuera de `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)[a-zA-Z0-9_./-]+\.(webp|jpg|jpeg|png)$`, y payloads serializados mayores a `16384` bytes UTF-8 (`Utilities.newBlob(json).getBytes().length`).
   - `sha256HexPortal(texto)`: compatible con bytes con signo `[-128..127]` de Apps Script (`Utilities.computeDigest`) y bytes sin signo `[0..255]`.

3. **Puerta pública y 7 acciones autenticadas en `doPost(e)`:**
   - `portalContenidoPublico` (antes de `autenticar`, con `dentroDeLimite('portal_publico', 120, 300)`): busca la fila con mayor `Number(version_seq)` cuyo estado sea `'publicada'` o `'restaurada'`, verifica su integridad (`contenido_sha256` y esquema) y devuelve exclusivamente `{ ok: true, schemaVersion: 1, publicado: true, revision_id, version_seq, publicado_en, contenido_sha256, contenido }` o `{ ok: true, schemaVersion: 1, publicado: false, contenido: null }`. Jamás expone `autor_id`, `revisor_id`, `motivo_revision` ni borradores.
   - `portalListarRevisiones` (`admin`, `master`, `editor`): lista ordenada descendentemente por `version_seq` o detalle puntual por `body.id`.
   - `portalGuardarBorrador` (`admin`, `master`, `editor`, con `conCandado`): valida y canoniza `contenido`; bloquea edición de filas `publicada`/`restaurada`; al re-editar `en_revision`/`aprobada`/`rechazada` regresa a `'borrador'`, limpia `revisor_id`, `revisor_nombre`, `revisado_en`, `motivo_revision`, actualiza `autor_id`/`autor_nombre` y recalcula `contenido_sha256`; en filas nuevas asigna `PR-XXX` y `version_seq = maxSeq + 1`; aplica `sanitizarValor()` y registra en `Historial`.
   - `portalEnviarRevision` (`admin`, `master`, `editor`, con `conCandado`): exige `estado === 'borrador'`, coincidencia de `contenido_sha256` e integridad válida; pasa a `'en_revision'` y registra en `Historial`.
   - `portalAprobar` (`admin`, `master`, con `conCandado`): exige `estado === 'en_revision'`, `String(usuario.id) !== String(fila.autor_id)` (anti-autoaprobación), coincidencia exacta de `contenido_sha256` y esquema válido; pasa a `'aprobada'`, guarda `revisor_id`, `revisor_nombre`, `revisado_en`, `motivo_revision` (opcional sanitizado) y registra en `Historial`.
   - `portalRechazar` (`admin`, `master`, con `conCandado`): exige `estado === 'en_revision'`, `String(usuario.id) !== String(fila.autor_id)`, `motivo_revision` de `5` a `300` caracteres (validado vía `validarMotivoPortal` antes de `sanitizarValor`); pasa a `'rechazada'`, conserva intacta la portada publicada y registra en `Historial`.
   - `portalPublicar` (`admin`, `master`, con `conCandado`): exige `estado === 'aprobada'`, aprobación válida de segunda persona, `contenido_sha256` exacto y esquema válido; fija `estado = 'publicada'`, `publicado_en`, llama `subirVersion()` y registra en `Historial`.
   - `portalRestaurar` (`admin`, `master`, con `conCandado`): exige fila origen `publicada` o `'restaurada'` íntegra; **nunca modifica ni borra filas previas**; inserta una nueva fila `PR-XXX` con `version_seq = maxSeq + 1`, `estado = 'restaurada'`, `restaurada_de_id = origen.id`, `publicado_en`, `revisor_id`, `revisor_nombre`, llama `subirVersion()` y registra en `Historial`.

---

## 2. Casos verificados y resultados reales observados

### 2.1 `nice -n 19 ionice -c3 node scripts/pruebas-permisos-apps-script.mjs`
Resultado observado: **11/11 pruebas aprobadas** (`exit 0`):
- `doGet/ping/peticiones públicas sin credenciales no filtran datos privados`
- `Fail-closed en login, getAll, guardar, crear, borrar y acciones privilegiadas ante código vacío o inválido`
- `Freno de intentos en autenticar bloquea tras MAX_INTENTOS y recupera con otro prefijo`
- `Acceso con liga_token es equivalente al código y se rechaza tras revocarLiga`
- `accGetAll entrega exactamente las pestañas de PESTANAS_POR_ROL y nunca expone Usuarios sin admin ni credenciales en claro`
- `validarEscritura bloquea a visor e inversionista y protege Historial, Versiones y Chinches contra todo rol`
- `vetoUsuarios impide parchar códigos/ligas, degradar cuenta maestra, auto-degradarse o dejar cero admins`
- `congelarReporte y verVersion exclusivos de admin y master; inversionista lee snapshot congelado sin fugas`
- `nuevoCodigo, generarLiga, revocarLiga y respaldoAhora solo responden a admin`
- `subirArchivo, verArchivo y chinche respetan la jerarquía de roles`
- `Paridad exacta entre src/roles.js, src/portal-model.js y apps-script/Code.gs`

### 2.2 `nice -n 19 ionice -c3 node scripts/pruebas-editor-portal.mjs`
Resultado observado: **6/6 pruebas aprobadas** (`exit 0`):
1. **Paridad de esquema y anti-careta:** los 36 campos de `PORTAL_CONTENIDO_ESQUEMA_V1` coinciden 1:1 en `tipo`, `maxLength`, `maxItems`, `itemMaxLength`, `obligatorio` y `subcampos` con `docs/ESQUEMA-PORTAL-CONTENIDO-V1.json`; `valoresPorDefecto` pasan validación, generan SHA-256 idéntico con bytes con signo `[-128..127]`, bytes sin signo `[0..255]` y `node:crypto`, y no contienen datos prohibidos ni secretos.
2. **Lazy-init, blindaje `'@'` y freno público:** `portalContenidoPublico` sin pestaña previa crea `Portal_Revisiones`, congela fila 1, aplica `setNumberFormat('@')` en las 9 columnas configuradas, retorna `{ ok: true, schemaVersion: 1, publicado: false, contenido: null }` y activa el freno de `120` consultas en `300 s`.
3. **Fail-closed y bloqueo de CRUD genérico:** código vacío/inválido/inactivo, `visor` (`U-005`) e `inversionista` (`U-003`) son rechazados en las 7 acciones privadas `portal*`; `Portal_Revisiones` nunca se entrega en `getAll` y es bloqueada en `guardar`/`crear`/`borrar` incluso para `admin` (`U-001`).
4. **Validación anti-XSS / anti-inyección / UTF-8:** rechazo de llaves desconocidas, `__proto__` en raíz y subobjetos, `constructor`, `javascript:alert(1)`, `https://externo.invalid/`, `../`, `%2e%2e`, `//`, `data:`, extensiones de imagen no permitidas, caracteres de control `\x07` y `\u000B`, exceso de longitud/ítems, y payloads > `16384` bytes UTF-8 con caracteres multibyte (`€`) aun dentro de `maxLength` por campo.
5. **Ciclo editorial completo, anti-autoaprobación y restauración inmutable:**
   - `editor` (`U-002`) crea `PR-001` (`v1`), intenta aprobar/publicar/restaurar (rechazado), envía a revisión (`en_revision`), reedita (regresa a `borrador`, cambia `contenido_sha256`, `master` falla aprobar con hash viejo), reenvía, `master` (`U-004`) falla rechazo con motivo `< 5` o `> 300` chars y rechaza con `=SUM(A1)` (almacenado en Sheet e `Historial` como `"'=SUM(A1)"` mientras `portalContenidoPublico` sigue `publicado: false`), `editor` corrige y reenvía, `master` aprueba (`aprobada`), `editor` falla publicar, `master` publica (`publicada`) y `portalContenidoPublico` entrega `v1` completa sin metadatos privados.
   - Anti-autoaprobación: `master` (`U-004`) crea `PR-002` (`v2`) y no puede auto-aprobarlo ni auto-rechazarlo; `admin` (`U-001`) aprueba y publica `PR-002`; asimismo `admin` (`U-001`) crea `PR-004` y no puede auto-aprobarlo ni auto-rechazarlo.
   - Restauración inmutable: re-editar `PR-001`, `PR-002` o `PR-003` vía `portalGuardarBorrador` falla; `portalRestaurar` hacia `PR-001` crea `PR-003` (`version_seq: 3`, `estado: 'restaurada'`, `restaurada_de_id: 'PR-001'`), conserva `PR-001` y `PR-002` bit-a-bit intactas, y `portalContenidoPublico` sirve el contenido exacto de `PR-001`.
6. **Integridad ante alteración en hoja:** tolerancia segura de apóstrofe inicial en lectura para JSON/hash íntegros y rechazo fail-closed (`publicado: false` en lectura pública y error en `portalRestaurar`) ante alteración directa del JSON sin coincidencia de `contenido_sha256`.

---

## 3. Notas de despliegue seguro (pendiente de autorización en `M10-11`)

1. **Sin despliegue automático:** este trabajo deja el código y las pruebas verificadas en sandbox local; **no** se ha desplegado a Google Apps Script ni se ha modificado el Google Sheet productivo.
2. **Al desplegar `apps-script/Code.gs` (en `M10-11`, previa autorización):**
   - Copiar `apps-script/Code.gs` al proyecto Apps Script vinculado al Sheet privado `"AMALAYA - Control"`.
   - Ejecutar `setup()` o dejar que el lazy-init (`obtenerHojaSeguro('Portal_Revisiones')`) cree y blinde la pestaña `Portal_Revisiones` en el primer uso; si se crea manualmente, ejecutar `setup()` para asegurar encabezados, fila 1 congelada y formato `'@'`.
   - Publicar una **nueva versión** de la aplicación web en Apps Script (o mantener la URL `/exec` vigente al crear nueva versión de implementación, según corresponda) y comprobar con `pruebas-live-apps-script.mjs` + una llamada `portalContenidoPublico` (`{ ok: true, schemaVersion: 1, publicado: false, contenido: null }` antes de la primera publicación).
3. **Regla de cuentas reales:** antes de operar en producción, verificar en la pestaña privada `Usuarios` que la persona redactora (`editor`) y la persona revisora/publicadora (`master` o `admin`) tengan IDs distintos y cuentas activas (`activo = si`), respetando la regla de dos personas en servidor (`revisor_id !== autor_id`).
