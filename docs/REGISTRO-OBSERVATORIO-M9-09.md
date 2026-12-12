# M9-09 · Registro y auditoría del Observatorio de comunicación

Auditoría verificada en disco sobre el corte base `main @ 9e7de06` contra [public/observatorio/publicaciones.json](../public/observatorio/publicaciones.json), [src/observatorio.jsx](../src/observatorio.jsx), [src/observatorio-model.js](../src/observatorio-model.js), [src/portal-model.js](../src/portal-model.js), [docs/observatorio/README.md](observatorio/README.md), [docs/observatorio/portadas.md](observatorio/portadas.md) y [scripts/pruebas-observatorio.mjs](../scripts/pruebas-observatorio.mjs).

> **Principio operativo vigente:** el Observatorio funciona hoy como un módulo **100 % público/estático con captura manual local por dispositivo**. No escribe al Google Sheet privado `"AMALAYA - Control"`, no modifica `public/data.json` ni `apps-script/Code.gs`, y **ninguna conexión compartida o fuente automática externa se implementa ni activa sin decisión previa de Dirección en `PM9-01`**.

---

## 1. Integración actual en el portal y puntos de acceso

- **Entrada autónoma:** [observatorio.html](../observatorio.html) (punto de entrada propio en [vite.config.js](../vite.config.js)) monta [src/observatorio.jsx](../src/observatorio.jsx) sobre el archivo estático público.
- **Dentro del portal (`?seccion=observatorio`):** aparece en `SECTIONS` ([src/portal-model.js](../src/portal-model.js)) y `PUBLIC_SECTIONS` para los modos `público`, `demo`, `visor`, `editor`, `master` y `admin`. Tanto [Acceso.jsx](../src/componentes/Acceso.jsx) como [App.jsx](../src/App.jsx) lo montan mediante `PortalFrame` ([PortalShell.jsx](../src/componentes/PortalShell.jsx)), que embebe `observatorio.html?integrado=1` en un `<iframe>`.
- **Rol `inversionista`:** `availableSections()` ([src/portal-model.js](../src/portal-model.js)) restringe su tablero únicamente a `reporte`, pero [Encabezado.jsx](../src/componentes/Encabezado.jsx) le muestra un enlace directo a `/amalaya-board/observatorio.html`.
- **Nodos en `AREAS` ([src/portal-model.js](../src/portal-model.js)):**
  - `observatorio`: `status: 'solid'` (*Base funcional*), leyenda `data: 'Métricas sociales por capturar'`, conectado con `conexiones` y `reporte`.
  - `conexiones` (*Fuentes automáticas*): `status: 'pending'` (*Por conectar*), leyenda `data: 'Sin sincronización automática activa'`, con `inside: ['Celavii u otra fuente por conectar', 'Sincronización compartida', 'Actualización periódica']`.

---

## 2. Estado real del corpus, modelo de red y métricas

### 2.1 Cifras auditadas del corpus (`public/observatorio/publicaciones.json`)

| Indicador verificado | Valor real en disco | Evidencia / comportamiento en código |
|---|---|---|
| Fecha de corte (`updatedAt`) | **`"2026-10-20"`** | Leído por `src/observatorio.jsx` (`Corte 2026-10-20`) desde `public/observatorio/publicaciones.json`. |
| Total de publicaciones | **`25`** | `publications.length === 25`, con `id` único y `url` `https://` válida (`scripts/pruebas-observatorio.mjs`). |
| Distribución por `platform` | `Prensa` (`18`), `Sitio oficial` (`3`), `Facebook` (`2`), `LinkedIn` (`1`), `Newsletter` (`1`) | Alimenta el selector de plataforma y filtros de cronología/seguimiento en `src/observatorio.jsx`. |
| Cobertura de fechas (`date`) | **`16`** fechadas (`2026-05-12` a `2026-10-17`) · **`9`** con `date: null` | Las `9` sin fecha (`punto-taller`, `borchi-linkedin`, `borchi-newsletter`, `colson-feudal`, `fb-post`, `fb-video`, `ncr-programa`, `nh-programa`, `punto-oficial`) quedan al final en `ordered()`. |
| Portadas recuperadas | **`14`** locales en [public/observatorio/portadas/](../public/observatorio/portadas/) · **`11`** con `image: null` | Sin imagen sintética sustituta: `2` enlaces de Facebook no recuperados (`fb-post`, `fb-video`), `5` bloqueos HTTP `406`, `1` bloqueo HTTP `403` (`punto-taller`) y `3` sitios sin imagen destacada recuperable ([observatorio/portadas.md](observatorio/portadas.md)). |
| Relaciones en modelo (`buildGraph`) | **`172`** relaciones (aristas) y **`97`** nodos | Verificadas contra `publicationId` real por `scripts/pruebas-observatorio.mjs` usando `buildGraph(publications)`. |
| Publicaciones con métricas | **`0 / 25`** (`hasMetrics(p) === false` en todas) | `views`, `likes`, `comments`, `shares` y `observedAt` están todas en **`null`**; ninguna trae `metricHistory` en el JSON base. |

### 2.2 Desglose de las `172` relaciones en `src/observatorio-model.js`

Con la configuración por defecto de `buildGraph(publications)` (`{ topics: true, accounts: true }`), el corpus de `25` publicaciones produce **`97` nodos** (`1` proyecto `project:amalaya`, `25` publicaciones, `15` medios, `16` nodos de cuenta `cuenta:<platform>:<account>`, `24` actores canónicos y `16` temas) y **`172` relaciones**:

| Tipo de relación (arista) | Etiqueta en grafo | Cantidad | Regla de origen en `src/observatorio-model.js` |
|---|---|---:|---|
| `proyecto -> publicacion` | `trata de` | `25` | Una por cada publicación registrada hacia `project:amalaya`. |
| `medio -> publicacion` | `publica` | `25` | Una por publicación según `p.medium`. |
| `cuenta -> publicacion` | `cuenta de publicación` | `25` | Una por publicación con `p.account` no vacío (todas las `25` actuales). |
| `publicacion -> actor` | Rol en `relations[]` o `menciona` | `52` | Una por cada actor listado en `p.actors`, normalizado en el grafo con `actorName()`. |
| `publicacion -> tema` | `aborda` | `45` | Una por cada etiqueta única en `p.topics`. |
| **Total del grafo completo** | — | **`172`** | Trazabilidad obligatoria: cada arista conserva `publicationId`. |

- **Estado inicial en interfaz (`src/observatorio.jsx`):** el componente `Graph` inicia con `topics = true` y `accounts = false`, por lo que al entrar sin activar la casilla *"Cuentas"* dibuja `81` nodos y `147` relaciones (`172 - 25`). Al activar *"Cuentas"* despliega los `97` nodos y `172` relaciones.
- **Normalización de alias (`actorName()`):** en la vista del grafo se unifican variantes verificadas (`Eter Ayvar` → `Etel Ayvar`; `Chito Díaz`, `Carlos Díaz` y `Carlos Díaz Romero` → `Carlos «Chito» Díaz Romero`), preservando el texto original en los datos fuente y manteniendo explícitamente separados a **Florencio Díaz Romero** y **Carlos Díaz Romero** ([observatorio/README.md](observatorio/README.md) y `scripts/pruebas-observatorio.mjs`).
- **Regla de no inferencia:** tanto el grafo como la pestaña *"Seguimiento"* aclaran que el recuento de conexiones no equivale a influencia ni alianza, y que **`null` no es cero** (`engagement()` devuelve `null` salvo que `views > 0` y existan `likes`, `comments` y `shares`, evitando declarar viralidad sin una base comparable).

---

## 3. Qué persiste hoy y dónde

| Capa | Ubicación / mecanismo | Qué contiene y quién lo ve | Límites y protecciones verificadas |
|---|---|---|---|
| **1. Base pública en GitHub Pages** | [public/observatorio/publicaciones.json](../public/observatorio/publicaciones.json) y [public/observatorio/portadas/](../public/observatorio/portadas/) | Las `25` publicaciones base y `14` portadas `.webp`. Visible para todos los visitantes sin sesión o con sesión. | Solo lectura en el navegador (`fetch` en `src/observatorio.jsx`). Cero datos privados del Sheet, cero credenciales y cero cambios en `public/data.json`. |
| **2. Almacenamiento local del navegador** | `localStorage['amalaya.observatorio.v1']` (`STORAGE = 'amalaya.observatorio.v1'`) | Altas manuales (`PublicationForm`), ediciones de fichas y capturas fechadas de métricas (`Detail` → `metrics` y `metricHistory[]`). | **Persiste solo en el dispositivo y navegador actual.** Se fusiona en memoria mediante `mergePublications(seed, local)` deduplicando por URL canónica (`canonical()`, sin hash ni `utm_*`, `fbclid`, `gclid`, `outputType`), conservando hasta `100` capturas fechadas por publicación. Otros usuarios/equipos no ven estas capturas y borrar datos del navegador las elimina si no se exportan. |
| **3. Exportación e importación JSON** | `exportData()` e `importFile()` (`src/observatorio.jsx`) + `parseImport()` / `validatePublication()` (`src/observatorio-model.js`) | Respaldo portable `amalaya-observatorio.json` (`schemaVersion: 1`, `exportedAt`, `updatedAt`, `publications`) con base + capturas locales. | Acepta JSON ≤ `5 MB` y hasta `1,000` registros; exige `title` y `url` `http:`/`https:` (`safeUrl()`), fecha `YYYY-MM-DD` o `null`, métricas `>= 0` o `null` y recorte de longitudes; rechaza `javascript:` y entradas nulas. |
| **4. Exportación CSV con sanitización anti-fórmula** | `exportCSV()` en la pestaña *"Seguimiento"* (`src/observatorio.jsx`) | Genera `amalaya-publicaciones.csv` con BOM UTF-8 (`\uFEFF`) sobre la selección `filtered` (`15` columnas de ficha + métricas). | Escapa comillas dobles (`""`) y antepone apóstrofe (`'`) a todo valor que inicie con `=`, `+`, `-` o `@` (`String(v).replace(/^[=+@-]/, "'$&")`), neutralizando inyección de fórmulas en hojas de cálculo. |

---

## 4. Conexiones pendientes y bloqueadas a decisión de Dirección (`PM9-01`)

> **Regla estricta de parada:** **nada se implementa, conecta ni sincroniza automáticamente sin aprobación previa de Dirección en `PM9-01`** (ver [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md)). Mientras `PM9-01` siga abierta, el Observatorio conserva el aviso `"Fuentes automáticas pendientes"` en [src/observatorio.jsx](../src/observatorio.jsx) y `status: 'pending'` en el área `conexiones` de [src/portal-model.js](../src/portal-model.js).

Las dos integraciones pendientes que dependen de resolución explícita en **`PM9-01`** son:

1. **Persistencia compartida en Google Sheet / `apps-script/Code.gs` para métricas editoriales y capturas:**
   - Hoy cualquier captura manual de métricas (`0/25` en el corte público) o publicación añadida vive aislada en `localStorage['amalaya.observatorio.v1']`.
   - Queda pendiente que Dirección decida en `PM9-01` si la primera entrega del portal (`M9`) mantiene el esquema actual estático + local (Opción A recomendada en [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md), dejando la conexión compartida para decisión posterior) o si se diseña una pestaña/flujo específico en `"AMALAYA - Control"` bajo `apps-script/Code.gs` (Opción B, definiendo esquema, roles de escritura en `ESCRITURA_POR_ROL`, blindaje `blindarColumnas()` / `sanitizarValor()` y sincronización con la careta pública).
2. **Posible fuente automática externa (`Celavii` u otra fuente autorizada, marcada `status: 'pending'` en `src/portal-model.js`):**
   - El nodo `conexiones` de [src/portal-model.js](../src/portal-model.js) registra explícitamente `status: 'pending'`, `data: 'Sin sincronización automática activa'` y menciona `Celavii u otra fuente por conectar`.
   - Su eventual habilitación exige aprobación previa de Dirección en `PM9-01` (definiendo fuente oficial autorizada, almacenamiento compartido y responsable operativo) y, como advierte [docs/observatorio/README.md](observatorio/README.md), contar primero con una conexión operativa probada mediante un adaptador en servidor (nunca API keys en el navegador) que normalice al contrato de [src/observatorio-model.js](../src/observatorio-model.js), conserve IDs/canonización de URL e historial fechado (`metricHistory[]`), guarde procedencia por registro y mantenga `null` para métricas no observadas.

---

## 5. Guardián automatizado y cobertura verificable (`scripts/pruebas-observatorio.mjs`)

El guardián actual del módulo es [scripts/pruebas-observatorio.mjs](../scripts/pruebas-observatorio.mjs), integrado también en el comando `pruebas` de [package.json](../package.json):

```bash
nice -n 19 ionice -c3 node scripts/pruebas-observatorio.mjs
```

### Cobertura verificada en cada ejecución

1. **Integridad del corpus público:** lee `public/observatorio/publicaciones.json` con `parseImport()`, verifica que existan registros (`25`), que no haya `id` duplicados y que todas las URLs comiencen con `https://`.
2. **Presencia de portadas en disco:** comprueba que toda portada local referenciada exista físicamente en `public/observatorio/portadas/`.
3. **Métricas base en `null` (`0/25`):** valida `hasMetrics(p) === false` en las `25` publicaciones del archivo público y confirma que `engagement()` devuelva `null` cuando faltan datos (incluyendo `comments: null` aunque existan otras cifras), `0` cuando hay `views > 0` con ceros reales, y que `validatePublication()` convierta negativos en `null` preservando `0`.
4. **Ordenamiento y deduplicación:** verifica `ordered()` en orden `'old'` y `'new'` (manteniendo `date: null` al final en ambos sentidos) y `mergePublications()` fusionando URLs equivalentes tras retirar `utm_source`.
5. **Historial acumulado sin sobrescritura:** confirma la preservación cronológica de múltiples snapshots en `metricHistory` y que una re-fusión de la ficha base sin métricas no borre el historial capturado.
6. **Seguridad de importación:** verifica `safeUrl('javascript:alert(1)') === ''` y que `parseImport()` lance error ante URLs `javascript:` o elementos `null`.
7. **Integridad del grafo (`172` relaciones) y alias:** comprueba que todas las aristas de `buildGraph(pubs)` apunten a nodos existentes y a un `publicationId` válido del corpus, y que `actorName()` normalice `Eter Ayvar` → `Etel Ayvar` manteniendo separados a `Florencio Díaz Romero` y `Carlos Díaz Romero`.

### Pruebas complementarias relacionadas

- [scripts/pruebas-diagnostico.mjs](../scripts/pruebas-diagnostico.mjs): verifica que la ausencia de evidencia pública en el mapa diagnóstico no se convierta en cero (`score === null`), además de validar escala, conexiones y rechazo de URLs `javascript:`.
- [scripts/pruebas-careta.mjs](../scripts/pruebas-careta.mjs): verifica la premisa de careta pública (`public/data.json` con `demo: true`, sin `Usuarios` ni `codigo_acceso`, contraste WCAG `4.5:1` y `src/config.js` sin IDs de Sheets ni Drive).
- Referencias cruzadas de Meta M9 y M2: [BIBLIOTECA-PORTAL-M9-01.md](BIBLIOTECA-PORTAL-M9-01.md) · [MATRIZ-PERFILES-ACCESOS-M9-02.md](MATRIZ-PERFILES-ACCESOS-M9-02.md) · [MESA-AMALAYA-M2.md](MESA-AMALAYA-M2.md) · [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md) · [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md).

---

## 6. Actualización de corte (11 dic 2026)

- **Corte ampliado (`25 → 37` fuentes verificadas):** se incorporan `https://amalayasonora.com/`, 2 notas de prensa adicionales de mayo (*Para los de a Pie* y *Entorno Informativo*), cobertura de En El NORO 8ª edición (`noro.mx` + Luma), 4 episodios verificados en YouTube (*Amiga date cuenta*, *En Contexto* EP S2 con Dr. Luis Puebla y Chito Díaz, y 2 episodios en *NORO Community Radio*) con sus 2 fichas en `noro-radio.webflow.io`, y el perfil oficial `@amalayatierrasonora` declarado en el sitio web oficial (`enlace sin acceso` anónimo).
- **Métricas observadas y fechadas (`4/37`):** los 4 registros de YouTube incluyen conteo de vistas observado con `observedAt` en ISO-8601 y `metricHistory[]`; likes/comentarios/compartidos no verificados permanecen en `null` (`null ≠ 0`).
- **Normalización de actor:** `actorName()` unifica `Luis Puebla`, `Luis Fernando Puebla` y `Luis Fernando Puebla Corella`.
- **Persistencia:** se mantiene almacenamiento estático + `localStorage` local hasta la conexión compartida en Sheet / Apps Script definida en `PM9-01`.
