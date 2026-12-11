# M9-04 · Corrección y prueba de navegación móvil 3D y desbordamientos

Registro de cambios y verificación para corregir los hallazgos de desbordamiento y recorte documentados en [`docs/ACTA-VERIFICACION-M8-11.md`](./ACTA-VERIFICACION-M8-11.md), y documentar los flujos de entrada/regreso al 3D en escritorio (`1366×860`) y móvil (`440×956`) para el dictamen `M9-06`.

---

## 1. Causas raíz identificadas

1. **Desbordamiento horizontal en `/explorar.html` escritorio (`scrollWidth = 6539` sobre `1366`, hallazgo 4.1 de `M8-11`):**
   - `src/componentes/RecorridoPortal.jsx:16-17` inicializa `routes` como arreglo vacío (`[]`) e `index` en `4`.
   - En la línea `203`, el ancho de `.tour-progress > i` se calculaba como `` `${((index+1)/(route?.puntos.length||1))*100}%` ``. Mientras `routes` estaba vacío (`route` indefinido), el denominador caía a `1` y generaba `((4 + 1) / 1) * 100 = 500%`.
   - En `src/recorrido.css:5`, `.tour-progress` no declaraba `overflow:hidden`, permitiendo que la barra interna al `500%` ensanchara el flujo horizontal (`6515 px` / `scrollWidth 6539`).

2. **Recorte de texto en respaldo 2D `recorrido/` sin WebGL en móvil `440 px` (hallazgo 4.2 de `M8-11`):**
   - Sin GPU (`--disable-gpu`), `public/recorrido/index.html:64-65` activa `./panorama-ligero.js` (`iniciarPanoramaLigero()`), que coloca `"Panorama ligero · arrastra para mirar"` en `#estado` (`.slider .est`, `panorama-ligero.js:32,44`).
   - En `public/recorrido/index.html:17-20`, `.slider` usa `display:flex`, `.slider .est` tenía `white-space:nowrap` y `.slider input` no tenía `min-width:0`. Aunque `body.portal .slider` (líneas `32-36`) ya envolvía y centraba la leyenda cuando el visor iba embebido con `?portal=1`, el bloque `@media (max-width:760px)` (línea `30`) para el visor independiente solo aplicaba `.slider{width:calc(100vw - 32px)}` sin `box-sizing:border-box` ni `flex-wrap:wrap`, provocando recorte en el borde derecho a `440 px` (`"arrastra par..."`).

---

## 2. Cambios exactos aplicados

| Archivo | Línea(s) | Cambio exacto | Efecto |
|---|---:|---|---|
| `src/componentes/RecorridoPortal.jsx` | `203` | `style={{width:\`\${route?.puntos.length ? Math.min(100, Math.max(0, ((index + 1) / route.puntos.length) * 100)) : 0}%\`}}` | Devuelve `0%` cuando `routes` aún está vacío y acota la barra estrictamente a `0–100%` (elimina el `500%`). |
| `src/recorrido.css` | `5` | `.tour-progress{height:2px;background:#403329;overflow:hidden}` | Contiene cualquier desbordamiento interno dentro de `.tour-progress`. |
| `public/recorrido/index.html` | `30` | Dentro de `@media (max-width:760px)`: `.slider{box-sizing:border-box;width:calc(100vw - 24px);flex-wrap:wrap;gap:7px}.slider input{min-width:0;width:80px}.slider .est{white-space:normal;width:100%;text-align:center}` | Evita el recorte lateral en `440 px` cuando `panorama-ligero.js` muestra leyendas largas sin GPU. |
| `scripts/pruebas-navegacion-movil-m9.mjs` | nuevo | Script Node (`node:assert/strict` + `node:vm`) de verificación estructural y de límites (`50` aserciones). | Automatiza la regresión de barra de progreso, CSS móvil y entradas al 3D. |
| `docs/PRUEBA-NAVEGACION-MOVIL-M9-04.md` | nuevo | Este documento de diagnóstico, cambios, conteo de clics y evidencia para `M9-06`. | Traza evidencia auditable de la ola `M9-04`. |

---

## 3. Conteo de clics al 3D y de regreso (`1366×860` y `440×956`)

### 3.1 Escritorio (`1366×860`)

| Flujo | Ruta y controles en código | Clics al 3D | Clics de regreso |
|---|---|---:|---:|
| Portal `/` → Vista 3D integrada | `usePortalNavigation.js:3` abre por defecto en `seccion='mapa'`; `Acceso.jsx:33` monta `<Mapa />` (`Mapa3D` + `RecorridoModelo`). `PortalShell.jsx:13` expone en `.portal-toolbar > nav`: `Mapa 3D`, `Por capas`, `Mapa del sistema`, `Observatorio`. | **0** (abre directo; **1** desde cualquier otra pestaña) | **1** (clic en `Por capas`, `Mapa del sistema` u `Observatorio`) |
| Portal `/` → `Recorrido 3D` (`explorar.html`) | `Acceso.jsx:33` + `PortalRecorrido.jsx:31-33` muestran `Recorrido 3D` en `.portal-public-header`; abre `<dialog className="portal-recorrido-dialog">` con `explorar.html?...&integrado=1` en vista `Territorio` (3D). | **1** (`Recorrido 3D`) | **1** (`← Volver al portal` en `PortalRecorrido.jsx:37-39`) |
| Portal `/` → `Caminar 3D` o `Puntos 360` en `explorar.html` | Tras abrir `Recorrido 3D`, `RecorridoPortal.jsx:187` expone `.tour-modes` (`Territorio`, `Caminar 3D`, `Puntos 360`). | **2** (`Recorrido 3D` → `Caminar 3D` / `Puntos 360`) | **1** (`← Volver al portal` del diálogo; o `Volver al portal` → `./` en `preview-recorrido.jsx:6` si se abrió directo) |
| Dentro de `Mapa` → `Caminar` / `Street View` | `RecorridoModelo.jsx:20-25,344-357` monta los 4 modos sobre el mapa (`Planta`, `3D`, `Caminar`, `Street View`). | **1** (`Caminar` o `Street View`) | **1** (`3D` o `Planta`) |
| `recorrido/` independiente o `modelo-completo.html` | `public/recorrido/index.html:40` (`← Tablero`, `href="../"`), `public/modelo-completo.html:13,15` (`3D detallado ↗` y `.brand` → `./`). | **1** | **1** |

### 3.2 Móvil (`440×956`)

| Flujo | Adaptación responsiva en código | Clics al 3D | Clics de regreso |
|---|---|---:|---:|
| Portal `/` → Vista 3D integrada (`Mapa 3D`) | `src/portal.css:8,20` (`@media(max-width:900px)`) oculta `.portal-toolbar>nav` y fija abajo `.portal-mobile-nav` (`PortalShell.jsx:13`) con `Mapa 3D`, `Por capas`, `Sistema`, `Red` y `Más`. | **0** (abre en `Mapa 3D`; **1** desde la barra inferior si se cambió de sección) | **1** (clic en `Por capas`, `Sistema` o `Red` en `.portal-mobile-nav`) |
| Portal `/` → `Recorrido 3D` (`explorar.html`) | En `src/brand.css:98-101` (`@media(max-width:560px)`), se oculta `.portal-brand-caption`, conservando visible `Recorrido 3D` (`.portal-recorrido-enlace`) en `.portal-public-header`. El diálogo abre a `100dvh` (`src/brand.css:87-91`). | **1** (`Recorrido 3D`) | **1** (`← Volver al portal` en `PortalRecorrido.jsx:37-39`) |
| Portal `/` → `Caminar 3D` o `Puntos 360` en `explorar.html` | `src/recorrido.css:2` (`@media(max-width:760px)`) acomoda `.tour-modes` a ancho completo (`width:100%`, `flex:1`) sin desbordamiento. En `preview-recorrido.jsx:6`, `.public-nav` envuelve enlaces (`recorrido.css:16`) dejando accesible `Volver al portal`. | **2** (`Recorrido 3D` → `Caminar 3D` / `Puntos 360`) | **1** (`← Volver al portal` en diálogo o `Volver al portal` en `.public-nav`) |
| `recorrido/` sin GPU (`panorama-ligero.js`) | `public/recorrido/index.html:30` ajusta `.slider` (`calc(100vw - 24px)`, `box-sizing:border-box`, `flex-wrap:wrap`), `input` (`min-width:0;width:80px`) y `.est` (`white-space:normal;width:100%;text-align:center`). | **—** (pantalla activa) | **1** (`← Tablero` en `public/recorrido/index.html:40`) |

---

## 4. Aislamiento de vista pública (`src/preview-recorrido.jsx`)

- `src/preview-recorrido.jsx:1-6` monta únicamente `<RecorridoPortal />`, barra `<nav className="public-nav">` (`Amalaya`, `Recintos y negocios ↗`, `Revisar cuadras`, `Volver al portal`) y pie `<footer className="public-footer">`.
- No importa `datos.jsx` ni invoca `usarDatos`, preservando el aislamiento entre la vista pública `/explorar.html` y el tablero autenticado.

---

## 5. Evidencia automatizada lista para dictamen `M9-06`

Comandos ejecutados secuencialmente tras la última edición sobre `/home/direccion/worktrees/m8-rey-verify` con `nice -n 19 ionice -c3`:

1. `node scripts/pruebas-navegacion-movil-m9.mjs` → **OK** (`50` aserciones verificadas; evalúa con `node:vm` la expresión real de `.tour-progress > i` en `RecorridoPortal.jsx`, valida `overflow:hidden` y `@media(max-width:760px)` en `src/recorrido.css`, valida las reglas móviles de `.slider` en `public/recorrido/index.html`, valida entradas escritorio/móvil en `PortalShell.jsx`, `Acceso.jsx` y `PortalRecorrido.jsx`, y verifica que `src/preview-recorrido.jsx` no importe `datos.jsx`).
2. `node scripts/pruebas-recorrido.mjs` → **OK** (`irA` conserva el render guardado sin error).
3. `node scripts/pruebas-portal.mjs` → **OK** (37 puntos de ruta, rumbos derivados/referencia, mensajes `recorrido360`, sincronización `amalaya:360-ready` y 4 modos en `RecorridoModelo.jsx`).
4. `node scripts/pruebas-careta.mjs` → **OK** (premisa `demo: true` sin datos reales ni `Usuarios`, contraste WCAG `4.5:1` / `3:1`, y `src/config.js` libre de IDs de infraestructura).

> **Alcance de verificación en esta etapa:** conforme a las restricciones de `M9-04` (sin `npm run build` ni Chrome local en esta máquina de 2.7 GB de RAM), la evidencia aquí registrada cubre código fuente, CSS, contratos de navegación y pruebas Node automatizadas; la comprobación visual/DOM en el despliegue compilado corresponde a `M9-06`.
