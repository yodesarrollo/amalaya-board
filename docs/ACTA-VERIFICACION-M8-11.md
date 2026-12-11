# M8-11 · Acta de verificación en computadora y celular

Comprobación integral sobre el despliegue vivo de `https://yodesarrollo.github.io/amalaya-board/` correspondiente al corte **`c83563370d5dd0129de448c63f67a49540740922`** (PR #167, workflow *Publicar en GitHub Pages* run [`48859148266`](https://github.com/yodesarrollo/amalaya-board/actions/runs/48859148266) en estado `success`).

- **Corte auditado (`modelo-ligero.json`):** `version: d0717097b621` · `triangles: 67815` (`actualTriangles: 67791`) · `worldSha256: 8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`
- **Paquete móvil (`modelo-ligero-movil.bin`):** `sha256: 3b34dd76ccdb0df96fa2dc90fd985e607e54ab0ad317b568764d33394c230925` · **`1,120,025 / 1,199,500 bytes`** (`392,430 / 403,250 gzip`, `101` edificios de fábrica)
- **Entorno de comprobación:** Google Chrome `154.0.8037.57` en modo `--headless=new` con CDP (`1366×860` escritorio y `440×956` celular con emulación táctil; rasterizador SwiftShader WebGL para 3D/360 y corrida específica `--disable-gpu` para respaldo automático) + barrido HTTP/SHA-256 directo contra `origin/main`.

---

## 1. Barrido HTTP e integridad contra `main` (`c835633`)

Todas las entradas HTML y manifiestos publicados respondieron HTTP 200 y coincidieron byte por byte (`SHA-256` idéntico) con `origin/main`:

| Recurso vivo (`https://yodesarrollo.github.io/amalaya-board/...`) | HTTP | Tamaño (B) | Latencia HTTP (ms) | Cobertura / Paridad con `main` |
|---|---:|---:|---:|---|
| `/` (portal principal) | 200 | 3,262 | 341.3 | `sha256: 56bddd1ba154...` |
| `/explorar.html` | 200 | 1,501 | 256.3 | `sha256: 633c0360bb10...` |
| `/modelo-completo.html` | 200 | 4,358 | 222.4 | `sha256: 18acc1f4aaa8...` |
| `/seguimiento-3d.html` | 200 | 1,105 | 240.8 | `sha256: 74777bf1abc9...` |
| `/recorrido/` | 200 | 24,717 | 351.6 | `sha256: cedcd169a807...` |
| `/levantamiento/visor/` | 200 | 1,436 | 210.0 | `sha256: e00a3fdc516c...` |
| `levantamiento/modelo-ligero.json` | 200 | 32,637 | 189.4 | Paridad exacta (`2e508649f049...`) |
| `levantamiento/modelo-ligero-movil.bin?v=3b34dd76ccdb` | 200 | 1,120,025 | 6,537.6 | Paridad exacta (`3b34dd76ccdb...`) |
| `levantamiento/cuadras.json` | 200 | 65,289 | 309.0 | **33** cuadras · **139** inmuebles únicos · Paridad exacta (`ae35907f3c2d...`) |
| `levantamiento/cuadras/asignaciones.json` | 200 | 25,805 | 248.5 | **139** asignaciones · Paridad exacta (`201035b05137...`) |
| `levantamiento/identificadores-provisionales.json` | 200 | 2,699 | 232.1 | **141** IDs provisionales (`EB-SW` subdividido visualmente) · Paridad exacta (`832402154e0d...`) |
| `levantamiento/anclas-geometria-actual.json` | 200 | 1,069 | 219.5 | Paridad exacta (`d90fbe63f3ad...`) |
| `levantamiento/direcciones-referencias.json` | 200 | 16,863 | 282.8 | Paridad exacta (`7aeecf98ba0b...`) |
| `seguimiento-ligero.json` | 200 | 83,269 | 531.3 | **140** registros (`139` inventario + `PL-GA`) · Paridad exacta (`20c3c3cde722...`) |
| `seguimiento-3d.json` | 200 | 841,426 | 2,399.7 | **18** cuadras / **139** edificios · Paridad exacta (`5222692b6374...`) |
| `levantamiento/visor/data/amalaya-routes.json` | 200 | 7,329 | 356.2 | **4** rutas (`R-000`–`R-003`), **37** puntos (`points`) · Paridad exacta (`e492530715de...`) |
| `recorrido/rutas.json` | 200 | 6,307 | 257.2 | **4** rutas 360° · Paridad exacta (`23fff937e208...`) |
| `recorrido/puntos.json` | 200 | 1,880 | 301.8 | Paridad exacta (`233cc0ad10ca...`) |
| Panorámicas `recorrido/<id>.jpg` (`HEAD`) | 200 | 8,181,822 total | — | **39 / 39** panorámicas únicas activas |

---

## 2. Pruebas de navegador en computadora (`1366×860`) y celular (`440×956`)

| Caso probado (URL viva) | Viewport | Tiempo hasta listo (ms) | Desbordamiento X (`scrollWidth / innerWidth`) | Errores propios (JS/HTTP) | Errores externos / esperados | Resultado funcional observado |
|---|---|---:|---|---|---|---|
| `modelo-completo.html?identificar=1` | Escritorio (`1366×860`) | 8,292 | No (`1366 / 1366`) | `0` | `1` externo (`/favicon.ico` raíz del host, 404) | `#count = "139 registros"`, `#building` con `141` opciones, `#identification-list` con `33` cuadras y `141` etiquetas. Controles `#iso` (`tilt=0.8200`), `#rotate` (`yaw=0.4714`) y `#plan` verificados. Al enfocar `C25`, `C31`, `C32` y `C33` se actualiza `[data-detailed-walk]`. Enlace `.brand` apunta a `./`. |
| `modelo-completo.html?identificar=1` | Celular (`440×956`) | 2,884 | No (`440 / 440`) | `0` | `0` | Canvas ligero renderizado (`422` cubetas de color); `#building-panel` colapsa automáticamente en móvil (`open: false`); barra de herramientas completa visible sin desbordar. |
| `modelo-completo.html?identificar=1&cuadra=C32` | Celular (`440×956`) | 3,417 | No (`440 / 440`) | `0` | `0` | Abre enfocado en `C32` (`Cuadra 20 · Yañez / Calle Pino Suárez`), `#building-panel` desplegado, enlace directo `levantamiento/visor/?cuadra=C32&movement=walk&clean=1&embed=1`. |
| `recorrido/` (WebGL activo) | Escritorio (`1366×860`) | 4,409 | No (`1366 / 1366`) | `0` excepciones (`1` 404 esperado en `despues/`) | `0` | Panorama equirectangular renderizado (`R-001` punto 1/14), `4` rutas en `#selRuta`, flecha 3D `"Siguiente"`, brújula y regreso `../` activos. El 404 en `recorrido/despues/G5UapkZfu_gIeRoydqjPBw.jpg` es esperado y muestra `"Render en camino"`. |
| `recorrido/` (WebGL activo) | Celular (`440×956`) | 2,951 | No (`440 / 440`) | `0` excepciones (`1` 404 esperado en `despues/`) | `0` | Vista 360°, selector de ruta y deslizador *Antes / Después* adaptados sin desbordamiento horizontal. |
| `recorrido/` (`--disable-gpu`) | Celular (`440×956`) | 2,831 | No (`440 / 440`) | Fallback esperado sin GPU | `/favicon.ico` 404 | Activa automáticamente `panorama-ligero.js`: `"Panorama ligero · arrastra para mirar"`, `"Guerrero peatonal (1ª fase) · 1/14"` y botón Street View. |
| `levantamiento/visor/?cuadra=C32&movement=walk&clean=1` | Escritorio (`1366×860`) | 28,192 | No (`1366 / 1366`) | `0` | `0` | Escena 3D de calle (`c32-72`/`73` a la derecha, `c31` al frente), `#walk-load-state` oculto (`ready`), selector `← Sector Amalaya` / ruta / `Consultar 360 ↗` y barra `VOLAR · F`, `REINICIAR R`, `EVIDENCIA H`. |
| `levantamiento/visor/?route=R-001&waypoint=3&view=street&movement=walk&clean=1` | Celular (`440×956`, `scale=1`) | 26,643 | No (`440 / 440`) | `0` | `0` | Escena 3D sobre Obregón (`29.0759089, -110.9551769`) con trazo verde de ruta, cruceta táctil (`↑ ← ↓ →`), regreso `← Sector Amalaya`, `Consultar 360 ↗` y controles de modo vuelo/reinicio. |
| `levantamiento/visor/?cuadra=C32&movement=walk&clean=1` (`--disable-gpu`) | Celular (`440×956`) | 9,639 | No (`440 / 440`) | Alerta controlada de respaldo WebGL | `0` | `visor-loader.js` atrapa la falta de WebGL y presenta panel recuperable: `"Este navegador no puede iniciar la caminata 3D"` con acciones `Reintentar` y `Ver edificios`. |
| `/` (portal principal público) | Celular (`440×956`) | 2,121 | No (`440 / 440`) | `0` | `0` | Navegación móvil (`Mapa 3D`, `Por capas`, `Sistema`, `Red`, `Más`) sin errores ni desbordamientos. |
| `/` (portal principal público) | Escritorio (`1366×860`) | 3,693 | No (`1366 / 1366`) | `0` | `0` | Cabecera y pestañas completas visibles sin errores; el cajón `<aside>` cerrado permanece fuera de cuadro con `scrollWidth = 1366`. |
| `/explorar.html` | Celular (`440×956`) | 1,332 | No (`440 / 440`) | `0` | `0` | Layout vertical limpio (`Actual / Amalaya`, `Territorio / Caminar 3D / Puntos 360`) sin desbordamiento. |
| `/explorar.html` | Escritorio (`1366×860`) | 1,643 | Ver hallazgo menor | `0` | `1` externo (`/favicon.ico`, 404) | Contenido y pestañas visibles; ver nota de hallazgo menor abajo respecto a `.tour-progress > i`. |

---

## 3. Contraste contra criterios del piloto (`docs/recorrido-integrado.md`)

- **Presupuesto móvil cumplido:** `1,120,025 B` (`< 1,199,500 B`) y `392,430 B gzip` (`< 403,250 B`), manteniendo el `100 %` de los `101` edificios de fábrica en el modelo detallado y `33/33` cuadras en la vista ligera.
- **Cobertura de IDs e inmuebles:** `33/33` cuadras, `139/139` inmuebles de inventario, `140` registros en `seguimiento-ligero.json` (`139 + PL-GA`), `141` IDs provisionales en etiqueta visual, `4` rutas / `37` waypoints y `39/39` panorámicas 360° verificadas en vivo.
- **Navegación y regreso al mapa:** en `modelo-completo.html`, `.brand` regresa a `./`; en `recorrido/`, `← Tablero` apunta a `../`; en `levantamiento/visor/?clean=1`, `← Sector Amalaya` y `Consultar 360 ↗` enlazan los dos mundos; en ausencia de WebGL, tanto `recorrido/` como `levantamiento/visor/` degradan sin pantalla blanca hacia el visor 2D o vista ligera.

---

## 4. Hallazgos menores no bloqueantes

1. **Desbordamiento horizontal transitorio en `/explorar.html` escritorio (`scrollWidth = 6539` sobre `1366`):** antes de que terminen los estados iniciales de ruta en `RecorridoPortal.jsx:203`, la barra de progreso `.tour-progress > i` calcula un porcentaje mayor al `100 %` (`500 %`, ancho medido `6515 px`) al conservar `index = 4` antes de hidratar la ruta completa. En celular (`440×956`) dio `overflowX: false` (`440 / 440`). Queda registrado como deuda cosmética en `/explorar.html` fuera de `src/` de esta ola.
2. **Recursos externos / esperados:** `yodesarrollo.github.io/favicon.ico` responde `404` en la raíz del dominio de GitHub Pages (fuera de `/amalaya-board/`). En `recorrido/`, el GET a `recorrido/despues/<id>.jpg` responde `404` cuando la parada aún muestra `"Render en camino"` (comportamiento previsto en `public/recorrido/index.html`).

---

## 5. Inventario de evidencias archivadas (fuera de Git)

Carpeta local: `/home/direccion/yod-agent-world/tablero/trabajos/2026-12-11-m8-cierre-rey/ola7-verificacion/`

- Registros automatizados: `http-resultados-m8-11.json`, `resultados-ligeros-m8-11.json`, `resultados-visor-m8-11.json`, `resultados-extra-m8-11.json`.
- **15 capturas PNG verificadas:**
  - `01-modelo-completo-escritorio.png` (`1,463,869 B`, `f384687d88aecbbd161e1b5d756fd38c9a16b984193d6be283afc80d819a1f93`)
  - `02-modelo-completo-c32-volumen-escritorio.png` (`586,873 B`, `ccd4985cb530bfeb435521470b2bc59a9f957d49e8d2127fa6800c9cb7be6cbc`)
  - `03-modelo-completo-movil-440.png` (`2,288,625 B`, `b43f57ecf48c4b0ab605e4eb08970501e62014ebb83afc2a729d82756cab9a86`)
  - `04-modelo-completo-c32-movil-440.png` (`596,558 B`, `2d0e1c6d8c66685b6833ef46b1844adca0b4369719f6006cd9637309aa499fbc`)
  - `05-recorrido-360-escritorio.png` (`908,250 B`, `4ef06802bff6d94847d4cca151437a3f4cb0b427b561fad1d9325ce5ad89cb6e`)
  - `06-recorrido-360-movil-440.png` (`547,030 B`, `fe1168e5174d316c5ff25e9a4529d5f7a6239cb40eb12c0a549316b809ccf134`)
  - `07-visor-3d-c32-escritorio.png` (`186,194 B`, `5a887629cf71015c8219edb10597c39462192dd5d8302582395c8ec9fa160a46`)
  - `08-visor-3d-r001-movil-440.png` (`94,196 B`, `9c3dbf7eba94b42ff3058fd487fdf8ef1062160b8c09176384b4e91f59518e8c`)
  - `09-portal-movil-440.png` (`75,968 B`, `c669c3bb52557f13090f000034f6aaeffb5cd33cc7cd186dc373dbcd920b673e`)
  - `09b-portal-escritorio.png` (`239,892 B`, `806ce585e8c089595d5a3e7a380f1c7fc79270de38d1c72c584dc7e5e25f8ca9`)
  - `10-explorar-escritorio.png` (`58,346 B`, `68aa25edd11dc4519c689b70bdabaf8e8cef79690594825f9d00728f3e18f648`)
  - `10b-explorar-escritorio-listo.png` (`48,747 B`, `c642c8e2c7fe530190220f65c3380dfeb5f245fdb031957e0bbd07010c98e479`)
  - `11-explorar-movil-440.png` (`124,591 B`, `8b73238f274a792ea6800356df06dd915c1cc01716f356fa044558c9a35e2025`)
  - `12-visor-respaldo-sin-gpu.png` (`21,831 B`, `64b8e5c5f07034321282df3457ebd0377286043abb162544334b2c9c9b87f06b`)
  - `13-recorrido-sin-webgl-movil.png` (`377,989 B`, `08fdc5a0b3f17e0a80ff5ae83c5ce82a201940cbbf7c8800463f6e2306b7824f`)

## 6. Alcance y límites

- Los tiempos del visor 3D completo (`~26.6–28.2 s` en Chrome headless sobre software SwiftShader en Chromebook con `2.7 GB` de RAM y factor de escala móvil `scale=1` para evitar saturación de compositor) acreditan carga funcional, ausencia de errores y renderizado correcto; no equivalen a un benchmark de FPS sostenidos ni consumo térmico en teléfono físico con GPU real.
- El acceso autenticado privado de administración (`/`) depende de sesión Google/Apps Script real, fuera del alcance público estático verificado aquí.
