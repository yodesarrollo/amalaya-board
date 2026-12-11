# M8-21 · Acta de recuperación por versión

Ensayo real ejecutado en copias aisladas (`git worktree` temporales `/home/direccion/worktrees/m8-rollback-drill` y `/home/direccion/worktrees/m8-optb-drill`) partiendo del corte integrado en `main` (**`c83563370d5dd0129de448c63f67a49540740922`**, PR #167), retrocediendo al corte anterior recuperable de 30 cuadras (**`b68c1d3bce95bc9c65d70a71dc6f105f46bd9d91`**, PR #165) y restaurando hacia adelante hasta el corte vigente. Bitácora completa archivada en `/home/direccion/yod-agent-world/tablero/trabajos/2026-12-11-m8-cierre-rey/ola7-verificacion/m8-21-drill.log`.

---

## 1. Versiones identificadas y estado de etiquetas Git

| Corte | Etiqueta Git anotada | Estado de etiqueta | Commit SHA completo | Contenido | `worldSha256` | `version` ligera | Triángulos ligeros | Módulos fábrica / Paquete móvil |
|---|---|---|---|---|---|---|---|---|
| **Corte anterior recuperable** (PR #165 · Lote 4a) | `m8-corte-previo-30-cuadras` | **Creada y publicada en `origin`** (`21e91014482e...`) | `b68c1d3bce95bc9c65d70a71dc6f105f46bd9d91` | 30/33 cuadras (sin Lote 4b `C25/C31/C32`) | `93f6a56b97226fd48173ad5ef9b448f826a71569c0cade948d665ab292f47c14` | `f422390acee3` | 66,040 (`actualTriangles: 66016`) | `99` fábrica · `1,100,238 B` (`6b55afecc485...`) |
| **Corte completo 33/33** (PR #166 / PR #167 / cierre PR #168) | `m8-corte-final-2026-12-11` | **Se crea en `main` al fusionar PR #168** | Geometría base `c83563370d5dd0129de448c63f67a49540740922` (+ cierre documental PR #168) | 33/33 cuadras · 139 inmuebles · conciliación, bordes y actas | `8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912` | `d0717097b621` | 67,815 (`actualTriangles: 67791`) | `101` fábrica · `1,120,025 B` (`3b34dd76ccdb...`) |

---

## 2. Archivos e integridad verificada en la vuelta atrás (`b68c1d3`)

Al reconstruir el árbol en `/home/direccion/worktrees/m8-rollback-drill` con `HEAD === b68c1d3bce95bc9c65d70a71dc6f105f46bd9d91`:

- Los módulos nuevos de Lote 4b (`public/levantamiento/c25-*.js`, `public/levantamiento/c31-*.js`, `public/levantamiento/c32-*.js`) quedaron ausentes del árbol de archivos (`ls` confirmó inexistencia), probando aislamiento limpio respecto a `c835633`.
- Activos reconstruidos y sus huellas SHA-256 medidas:

| Archivo recuperado en `b68c1d3` | Tamaño (B) | SHA-256 medido en copia aislada | Comparación contra `c835633` |
|---|---:|---|---|
| `public/levantamiento/modelo-ligero.json` | 31,045 | `033faffc23828d2dc6645a9193e9085e5a989fe75db226f1325998af50f091b3` | Distinto (`32,637 B`, `2e508649...`) |
| `public/levantamiento/modelo-ligero-movil.bin` | 1,100,238 | `6b55afecc485f440aec5e00f2c313d38918853b2dded241acf6d753ed681c22c` | Distinto (`1,120,025 B`, `3b34dd76...`) |
| `public/levantamiento/modelo-ligero.bin` | 1,320,800 | `f422390acee31354b3611741e76cf62cc9bc460a1e7671ae200a587463cd414e` | Distinto (`1,356,300 B`, `d0717097...`) |
| `public/levantamiento/world.js` | 821,820 | `93f6a56b97226fd48173ad5ef9b448f826a71569c0cade948d665ab292f47c14` | Distinto (`821,820 B`, `8b559142...`) |
| `public/levantamiento/cuadras/asignaciones.json` | 25,805 | `04e6894520f21351c80b9d4554ce33725ad743d73783c2502b3f77badb91869c` | Distinto (`25,805 B`, `201035b0...`) |
| `public/levantamiento/cuadras.json` | 65,289 | `ae35907f3c2d34a8383b9dba51f5b68dc6e4d86fcf4d132b3b354b0126025a83` | Conservado idéntico (`33` cuadras) |
| `public/seguimiento-ligero.json` | 83,269 | `20c3c3cde722b208537e7fdace866e70902a7af82e733167cd7e61737a3e2479` | Conservado idéntico (`140` registros) |

---

## 3. Recibos de pruebas en retroceso (`b68c1d3`), restauración (`c835633`) y sincronización exacta

### En retroceso (`b68c1d3`)
1. `node scripts/pruebas-vista-ligera.mjs` → **PASS** (`Vista ligera: 1100238/1192500 bytes, 382686/400750 gzip, 99 edificios de fábrica`).
2. `node scripts/pruebas-cuadras.mjs` → **PASS** (`Cuadras: 33 identificada(s), 0 edificios por asignar, 1 espacio(s) público(s); 140 registros conservados`).
3. `node scripts/pruebas-identificacion.mjs` → **PASS** (`33 cuadras, 139 registros y 141 referencias visuales únicas con anclas en superficies del modelo`).
4. `node scripts/pruebas-respaldo-publico.mjs` → **PASS** (`Respaldo público: contexto liberado, panorama sin WebGL, visor automático, fichas/descargas y controles sin superposición comprobados`).
5. `npm run verificar:publicacion` → **PASS** (integridad de publicación, `OB-02`, `ISC-58`, `EB-SW`, `EB-NW/NE/SE`, `CH-YG-BBVA`, rondas `01–03`, revisión `01` y lámina `139` plantas).

### En retorno hacia adelante (`c835633`)
- `git checkout --detach c83563370d5dd0129de448c63f67a49540740922` restableció los 7 módulos `c31-*.js`/`c32-*.js`, `worldSha256: 8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`, `version: d0717097b621`, `triangles: 67815` y `modelo-ligero-movil.bin` (`1,120,025 B`, SHA-256 `3b34dd76ccdb...`).
- `node scripts/pruebas-vista-ligera.mjs` → **PASS** (`1120025/1199500 bytes, 392430/403250 gzip, 101 edificios de fábrica`).
- `node scripts/conciliar-cuadras-m8.mjs` → **PASS** (`{"pass":true,"cuadras":33,"docsModelado":33,"edificiosUnicos":139,"espacioPublico":["PL-GA"],"worldSha256":"8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912","matrizBytes":30675}`).

### Validación del comando exacto de `Opción B` (`git read-tree --reset -u`)
- Probado en `/home/direccion/worktrees/m8-optb-drill` sobre `c835633` ejecutando `git read-tree --reset -u m8-corte-previo-30-cuadras`:
  - `git diff --stat m8-corte-previo-30-cuadras` y `git diff --cached --stat m8-corte-previo-30-cuadras`: **vacíos** (cero diferencias de árbol o índice contra la etiqueta).
  - Eliminación efectiva confirmada de `c25-*.js`, `c31-*.js`, `c32-*.js`, `docs/MATRIZ-COBERTURA-M8.md`, `scripts/conciliar-cuadras-m8.mjs` y `scripts/pruebas-transiciones-m8.mjs`.
  - `node scripts/pruebas-vista-ligera.mjs` → **PASS** (`1100238/1192500 bytes, 382686/400750 gzip, 99 edificios de fábrica`).
- Limpieza confirmada: removidos los worktrees temporales `/home/direccion/worktrees/m8-rollback-drill` y `/home/direccion/worktrees/m8-optb-drill`; `git worktree list` limpio sin alterar `main`.

---

## 4. Procedimiento operativo para recuperar una versión sin reescribir historial

### Opción A · Inspeccionar o validar localmente sin alterar `main`
```bash
git fetch origin --tags
git worktree add --detach /home/direccion/worktrees/inspeccion-corte m8-corte-previo-30-cuadras
# Verificar archivos, abrir o correr pruebas dentro de esa carpeta y al terminar:
git worktree remove /home/direccion/worktrees/inspeccion-corte
```

### Opción B · Publicar una vuelta atrás exacta hacia GitHub Pages (vía PR)
Usar `git read-tree --reset -u` (en lugar de `git checkout <tag> -- .`) para eliminar limpiamente también los archivos agregados después del corte objetivo:
```bash
git fetch origin --tags
git checkout -b rollback/m8-a-corte-previo origin/main
git read-tree --reset -u m8-corte-previo-30-cuadras
git diff --stat m8-corte-previo-30-cuadras   # debe resultar vacío
git status --short                             # confirmar árbol limpio respecto al corte
```
1. Verificar integridad y presupuesto móvil con `node scripts/pruebas-vista-ligera.mjs` y `npm run verificar:publicacion`.
2. Hacer `git commit -m "Rollback temporal al corte m8-corte-previo-30-cuadras"` y abrir Pull Request a `main`: con el CI de `.github/workflows/deploy.yml` (`construir`) en verde, fusionar para que `publicar` redespliegue `https://yodesarrollo.github.io/amalaya-board/` sin `git push --force`.
3. Para volver al corte final completo repetir el flujo con la etiqueta `m8-corte-final-2026-12-11` (creada en `main` al cerrar PR #168).
