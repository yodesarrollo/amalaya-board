# Catálogo editorial del portal principal · `M10-01`

**Fecha:** `2026-12-11` · **Corte base:** `main @ 9e7de06` (`m8-corte-final-2026-12-11`)  
**Frente:** `M10 · Editor del portal principal` (Ola 1 · Diseño y contrato previo a `PM10-01`)  
**Esquema JSON asociado:** [ESQUEMA-PORTAL-CONTENIDO-V1.json](./ESQUEMA-PORTAL-CONTENIDO-V1.json)

---

## 1. Propósito y estado actual en el repositorio

Actualmente el portal público y las cabeceras del tablero (`Acceso.jsx`, `Encabezado.jsx`, `PortalShell.jsx`, `PortalInicio.jsx`, `portal-model.js`, `explorar.html`, `index.html`, `public/brand/`) tienen todos sus textos, avisos, enlaces destacados y rutas de apoyo fijos en el código fuente. No existe aún un editor ni una capa de contenido dinámico aprobado.

Este catálogo audita elemento por elemento la portada, la barra de navegación, el recorrido público, las pantallas de arranque/acceso y los activos de marca vigentes hoy en disco, y separa estrictamente:

- **Grupo A · Editables autorizables en `portal-contenido-v1`**: textos planos de cabecera/subtítulo público, avisos editoriales y notas de alcance, tarjeta *hero* de territorio (condicionada a si Dirección habilita `PortalInicio.jsx`), tarjetas/enlaces destacados bajo lista blanca de rutas, y líneas editoriales de ayuda.
- **Grupo B · Protegidos / No editables**: URLs de backend (`APPS_SCRIPT_URL`), lógica de autenticación y credenciales, definiciones de roles (`ROLES`, `PESTANAS_POR_ROL`, `ESCRITURA_POR_ROL`), modelos financieros, activos 3D compilados (`worldSha256`), HTML/CSS/JS arbitrario, scripts externos e identidad visual protegida por `scripts/pruebas-careta.mjs` y `scripts/verificar-publicacion.mjs`.

> **Nota arquitectónica observada en disco:** `src/componentes/PortalInicio.jsx` existe en el repositorio, pero actualmente **no está montado** en `src/App.jsx` ni en `src/componentes/Acceso.jsx` (ambos entran directamente a `'mapa'` vía `src/usePortalNavigation.js:3`, y `src/portal.css:18` documenta `/* Corrección: el mapa vuelve a ser el espacio principal, sin portada ni lateral. */`). Sus textos se catalogan completos con `obligatorio: false` para que Dirección decida en `PM10-01` si se mantienen en reserva o se habilitan en Ola 3+.

---

## 2. Inventario exhaustivo campo por campo (estado vigente hoy)

### 2.1 Cabecera pública, acceso personal y pantalla de espera

| Archivo y línea / componente | Elemento / campo | Valor vigente hoy | Dueño actual | Propuesta en v1 |
|---|---|---|---|---|
| `src/componentes/MarcaAmalaya.jsx:2` | Logo de marca (`img`) | `src="${BASE}brand/logo-amalaya-tierra-sonora.webp"`, `alt="Amalaya Tierra Sonora"` | Dirección / Identidad (`public/brand/origen.json`) | **Grupo B** (Protegido) |
| `src/componentes/Acceso.jsx:33` (`.portal-brand-caption strong`) | Subtítulo principal de cabecera | `"Tablero del proyecto"` | Dirección / Desarrollo web | **Grupo A** → `cabecera_subtitulo_titulo` |
| `src/componentes/Acceso.jsx:33` (`.portal-brand-caption small`) | Subtítulo de ubicación en cabecera | `"Hermosillo · Sonora"` | Dirección / Desarrollo web | **Grupo A** → `cabecera_subtitulo_ubicacion` |
| `src/componentes/PortalRecorrido.jsx:32,36` | Etiqueta de acceso y título del diálogo 3D | `"Recorrido 3D"` (enlaza a `${BASE}explorar.html`) | Desarrollo web / M9 | **Grupo A** → `cabecera_boton_recorrido` (texto; URL destino en Grupo B) |
| `src/componentes/Acceso.jsx:33` (`.portal-login-button span`) | Texto del botón de ingreso | `"Mi espacio"` | Desarrollo web | **Grupo A** → `cabecera_boton_acceso` |
| `src/componentes/Acceso.jsx:33` (`.portal-login-sheet .portal-eyebrow`) | Sobretítulo de hoja de acceso | `"Acceso personal"` | Dirección / Seguridad | **Grupo A** → `acceso_eyebrow` |
| `src/componentes/Acceso.jsx:33` (`.portal-login-sheet h2`) | Título de hoja de acceso | `"Tu espacio de trabajo."` | Dirección / Desarrollo web | **Grupo A** → `acceso_titulo` |
| `src/componentes/Acceso.jsx:33` (`.portal-login-intro`) | Párrafo introductorio de acceso | `"Retoma el proyecto con tus herramientas, tus permisos y la información de tu equipo."` | Dirección / Desarrollo web | **Grupo A** → `acceso_intro` |
| `src/componentes/Acceso.jsx:33` (`.portal-login-privacy`) | Aviso de privacidad y manejo de código/liga | `"La información de trabajo conserva sus permisos. Tu liga y tu código son personales; no los compartas."` | Seguridad / Apps Script | **Grupo A** → `acceso_aviso_privacidad` |
| `src/componentes/Acceso.jsx:33` (tabs, inputs, handlers) | Pestañas `"Google o correo"`, `"Tengo un código"`, `"o recibe tu liga personal"`, `"Correo de acceso"`, `"Recibir mi liga"`, `"Tu código de acceso"`, `"Entrar al tablero"`, `"Peticiones a la ciudad"`, `entrar()`, `entrarConGoogle()`, `apiCall('ligaPorCorreo')`, `cargarPeticionesPublicas()` | Textos operativos y lógica auth | Seguridad / Backend `Code.gs` | **Grupo B** (Protegido; ligado a flujo auth fail-closed) |
| `src/componentes/BotonGoogle.jsx:8-69` | Script GIS `https://accounts.google.com/gsi/client` y mensajes de estado Google | `"Preparando Google…"`, `"Continuar con Google"`, `"La entrada con Google se activa pronto..."`, `"Google no respondió..."` | Seguridad / Backend `Code.gs` | **Grupo B** (Protegido) |
| `src/componentes/InicioPendiente.jsx:12-17` | Pantalla transitoria mientras revalida sesión | `"Comprobando tu sesión…"`, `"Estamos conectando tu espacio de trabajo."`, enlace `/amalaya-board/explorar.html?ligero=1&integrado=1` (`"Abrir recorrido público →"`), `"Puedes explorar Amalaya sin esperar a la comprobación."` | Seguridad / Arranque (`App.jsx:110`) | **Grupo B** (Protegido; render previo a hidratación) |

### 2.2 Cabecera autenticada (`Encabezado.jsx`) y estado global (`App.jsx`)

| Archivo y línea / componente | Elemento / campo | Valor vigente hoy | Dueño actual | Propuesta en v1 |
|---|---|---|---|---|
| `src/componentes/Encabezado.jsx:26` | Botón de marca `onInicio` | `<MarcaAmalaya/>`, `aria-label="Inicio de Amalaya"` | Dirección / Identidad | **Grupo B** (Protegido) |
| `src/componentes/Encabezado.jsx:27,36` | Pastilla demo y botón reintento offline | `"Demostración"`, `"Sin conexión · copia de {haceCuanto(copiaTs)} · Reintentar"` | Estado de sesión (`datos.jsx`) | **Grupo B** (Protegido; integridad de estado offline) |
| `src/componentes/Encabezado.jsx:43` | Enlace exclusivo para rol `inversionista` | `<a href="/amalaya-board/observatorio.html">Observatorio</a>` | Control de acceso por rol | **Grupo B** (Protegido; condicionado a `sesion?.rol === 'inversionista'`) |
| `src/componentes/Encabezado.jsx:45-88` | Indicadores y acciones de cuenta | `EstadoGuardado`, `"Actualizar"`, `sesion?.nombre`, `NOMBRE_ROL[sesion?.rol]`, botón `"Accesos"` (`esAdmin`), botón `"Salir"`, banner `errorSync` con enlace `/amalaya-board/explorar.html?forzar3d=1&integrado=1` | Seguridad / `Usuarios.jsx` | **Grupo B** (Protegido) |
| `src/App.jsx:80` | Aislamiento de vista `inversionista` | Render exclusivo `<Encabezado /><main><Reporte /></main>` | Seguridad / `Code.gs` | **Grupo B** (Protegido) |
| `src/App.jsx:101` (`.portal-demo-note`) | Nota al pie en modo demostración | `"Demostración: los datos de negocio son ficticios y no se guardan cambios. El Observatorio y el seguimiento conservan sus fuentes públicas."` | Dirección / Legal-Alcance | **Grupo A** → `aviso_demo` |

### 2.3 Barra de navegación y marco del portal (`PortalShell.jsx`, `portal-model.js`)

| Archivo y línea / componente | Elemento / campo | Valor vigente hoy | Dueño actual | Propuesta en v1 |
|---|---|---|---|---|
| `src/componentes/PortalShell.jsx:13` (`.portal-toolbar nav`) | 4 botones fijos de barra escritorio | `mapa` (`"Mapa 3D"`), `capas` (`"Por capas"`), `sistema` (`"Mapa del sistema"`), `observatorio` (`"Observatorio"`) + botón `"Herramientas"` | Navegación core / M9 | **Grupo B** (Protegido en v1: controla navegación primaria y pruebas `board.mjs`) |
| `src/componentes/PortalShell.jsx:13` (`.portal-mobile-nav`) | 4 botones barra móvil + `"Más"` | `Mapa 3D`, `Por capas`, `Sistema`, `Red`, `Más` | Navegación móvil / M9 | **Grupo B** (Protegido en v1; ver contrato responsive M9) |
| `src/componentes/PortalShell.jsx:13` (`.portal-menu-sheet`) | Cajón `"Todas las áreas"` | Eyebrow `"Herramientas del tablero"`, título `"Todas las áreas"`, buscador `"Buscar por lo que quieres hacer…"`, `"Entrar a mi espacio de trabajo"` | Navegación / `portal-model.js` | **Grupo B** (Protegido en v1) |
| `src/componentes/PortalShell.jsx:15` (`PortalFrame`) | Cabeceras y URLs de `iframe` integrados (`capas`, `observatorio`, `seguimiento`, `mapa`) | `capas`: `"Amalaya por capas"` (`capas/index.html?integrado=1`); `observatorio`: `"Observatorio de comunicación"` (`observatorio.html?integrado=1`); `seguimiento`: `"Seguimiento del levantamiento"` (`seguimiento-3d.html`); `mapa`: `"Explorar el territorio"` (`explorar.html?forzar3d=1&integrado=1`) | Módulos 3D / Observatorio / Capas | **Grupo B** (Protegido en v1; rutas de `iframe` acopladas a `portal.css:19` por `title="Explorar el territorio"`) |
| `src/portal-model.js:3-15` (`SECTIONS`) | Inventario de 11 secciones (`mapa`, `capas`, `modelos`, `seguimiento`, `recintos`, `finanzas`, `reporte`, `plan`, `observatorio`, `sistema`, `ayuda`) | IDs, grupos (`Explorar`, `Desarrollar`, `Coordinar`, `Entender`), íconos, etiquetas y descripciones | Arquitectura del tablero / M9 | **Grupo B** (Protegido; `pruebas-portal-shell.mjs` valida su estructura y contratos) |
| `src/portal-model.js:16-22` | `PUBLIC_SECTIONS`, `availableSections()`, `resolveSection()` | Lista `['mapa','capas','seguimiento','observatorio','sistema']`, regla `inversionista → ['reporte']`, filtro de `plan`/`finanzas`/`recintos`/`modelos` | Seguridad / Control de vistas | **Grupo B** (Protegido; no editable) |
| `src/portal-model.js:23-41` | `STATUS`, `AREAS` (10 áreas), `ROADMAP` (4 pasos) | Descripciones funcionales, estados `solid`/`partial`/`pending`, dependencias y coordenadas SVG | M9 (`SistemaPortal`) | **Grupo B** (Protegido en v1; migración de contenido de `SistemaPortal` se coordina en M9-03) |

### 2.4 Portada `PortalInicio.jsx` (reservada / no montada hoy)

| Archivo y línea / componente | Elemento / campo | Valor vigente hoy | Dueño actual | Propuesta en v1 |
|---|---|---|---|---|
| `src/componentes/PortalInicio.jsx:8` (`.portal-welcome`) | Eyebrow y texto ubicación pública | `"Amalaya · Tierra Sonora"` / `"Centro de Hermosillo"` | Dirección / Portada | **Grupo A** (si `PM10-01` habilita) → `inicio_bienvenida_eyebrow`, `inicio_ubicacion_publica` |
| `src/componentes/PortalInicio.jsx:8` (`.portal-hero-copy`) | Kicker, título hero y descripción | `"Tu punto de partida"` / `"Un distrito. Todo conectado."` / `"Explora el territorio, da forma al proyecto y sigue la conversación. Cada herramienta tiene un lugar; cada decisión, su contexto."` | Dirección / Portada | **Grupo A** (si `PM10-01` habilita) → `inicio_hero_kicker`, `inicio_hero_titulo`, `inicio_hero_descripcion` |
| `src/componentes/PortalInicio.jsx:8` (`.portal-hero-actions`) | Botones principales del hero | `"Explorar territorio"` (`go('mapa')`) y `"Entender el tablero"` (`go('sistema')`) | Dirección / Portada | **Grupo A** (etiquetas) → `inicio_hero_cta_primario`, `inicio_hero_cta_secundario` (acciones de destino protegidas) |
| `src/componentes/PortalInicio.jsx:8` (`.portal-territory-preview`) | Tarjeta hero de territorio (etiqueta, imagen, alt, título, descargo) | `"01 / Territorio"`, `"/amalaya-board/lamina-zona-nucleo.jpg"`, `"Lámina conceptual de la zona núcleo de Amalaya"`, `"Centro histórico, Hermosillo"`, `"Visión conceptual · no representa obra ejecutada"` | Dirección / Territorio | **Grupo A** (si `PM10-01` habilita) → `inicio_hero_tarjeta_etiqueta`, `inicio_hero_tarjeta_imagen_url` (lista blanca imágenes locales), `inicio_hero_tarjeta_imagen_alt`, `inicio_hero_tarjeta_titulo`, `inicio_hero_tarjeta_descargo` |
| `src/componentes/PortalInicio.jsx:8` (`.portal-feature-row`) | Tarjetas destacadas (Observatorio / Mapa del sistema) | Card 1: `"La conversación pública"` / `"Observatorio"` / `"Portadas, publicaciones y relaciones con evidencia."`; Card 2: `"La vista completa"` / `"Mapa del sistema"` / `"Qué existe, cómo se conecta y cuál es el siguiente paso."` | Dirección / Portada | **Grupo A** → `tarjetas_destacadas` (lista blanca URLs) |
| `src/componentes/PortalInicio.jsx:8` (`.portal-directory`, `.portal-access-note`, `.portal-home-footer`) | Nota de acceso público y pie | `"Las áreas de trabajo conservan el acceso personal. Puedes explorar el territorio, el Observatorio y el mapa del sistema sin entrar."` / `"Amalaya · Territorio, cultura y comunidad."` | Dirección / Portada | **Grupo A** → `inicio_acceso_nota`, `inicio_pie_texto` |

### 2.5 Mapa del sistema (`SistemaPortal.jsx`), Recorrido público (`explorar.html`, `preview-recorrido.jsx`, `RecorridoPortal.jsx`), arranque (`index.html`), ayudas (`AyudaPantalla.jsx`) y marca (`public/brand/`)

| Archivo y línea / componente | Elemento / campo | Valor vigente hoy | Dueño actual | Propuesta en v1 |
|---|---|---|---|---|
| `src/componentes/SistemaPortal.jsx:14` | Cabecera de mapa del sistema | Eyebrow `"El tablero, visto desde la raíz"`, H1 `"Así se conecta Amalaya."`, P `"Diez áreas, una misma visión. Selecciona una para entender su función, sus dependencias y el trabajo que sigue."` | Dirección / M9 | **Grupo A** → `sistema_cabecera_eyebrow`, `sistema_cabecera_titulo`, `sistema_cabecera_descripcion` |
| `src/componentes/SistemaPortal.jsx:14` | Fecha de revisión funcional (hoy obsoleta) | `"Revisión funcional"` / `"20 octubre 2026"` | M9 / M10 editorial | **Grupo A** → `sistema_fecha_revision` (nota: brecha M9 pendiente también en `M9-03`) |
| `src/componentes/SistemaPortal.jsx:14` (`.portal-explainer`) | Aviso metodológico de semáforo | `"El color evalúa la herramienta, no la aprobación del proyecto. Verde: base funcional. Naranja: trabajo por completar. Rojo: conexión pendiente. La información de cada área se evalúa por separado; no se han auditado aquí los datos privados ni se asigna un porcentaje global."` | Dirección / M9 | **Grupo A** → `sistema_nota_alcance` |
| `src/componentes/RecorridoPortal.jsx:179` | Encabezado del recorrido público (`!board`) | Kicker `"HERMOSILLO, SONORA · DISTRITO CULTURAL Y MUSICAL"`, H1 `"Aquí empieza Amalaya."`, P `"La memoria del centro. El pulso de lo que viene. Recorre sus calles y descubre el proyecto desde el mismo lugar."` | Dirección / Recorrido público | **Grupo A** → `recorrido_kicker`, `recorrido_titulo`, `recorrido_subtitulo` |
| `src/componentes/RecorridoPortal.jsx:211` (`.tour-note`) | Nota de alcance de propuesta 3D | `"Hoy puedes explorar el levantamiento y un ensayo de sombra en Plaza Hidalgo. Las fachadas son provisionales y la transformación completa se incorporará con el proyecto aprobado."` | Dirección / Levantamiento 3D | **Grupo A** → `recorrido_nota_alcance` |
| `src/componentes/RecorridoPortal.jsx:180,191-193,203,212` | Contadores (`04 recorridos`, `37 puntos`), URLs de `iframe` (`modelo-completo.html`, `levantamiento/visor/`, `recorrido/`), `PLAN` (`recorrido-state.js`) | Contadores y rutas vinculadas a geometría/panoramas auditados | M8 / Levantamiento 3D | **Grupo B** (Protegido; `pruebas-portal.mjs` y `verificar-publicacion.mjs` validan `37` puntos y rutas) |
| `index.html:5-15` (script `?seccion=capas`) y `index.html:18-31` (`<meta description>`, `<title>`, `#boot-screen` y enlace inicial) | Script `?seccion=capas`, título `"Amalaya · Board"`, pantalla estática `#boot-screen` y enlaces `"Abrir recorrido 3D →"` (`/amalaya-board/explorar.html?ligero=1&integrado=1`) y `"Abrir el corte por capas →"` (`/amalaya-board/capas/index.html`) | Desarrollo web / Vite | `<head>`, script (`index.html:5-15`) y `#boot-screen` (`index.html:18-31`, HTML estático previo a React) en **Grupo B**; en `M10-07`, el consumo dinámico de `enlaces_destacados` (**Grupo A**) aplica a los componentes React salvo ajuste explícito post-montaje |
| `explorar.html:1` | Documento HTML estático del recorrido público | `<title>Amalaya · Recorre el corazón de Hermosillo</title>`, `<meta name="description" ...>`, `/brand/recorrido-publico.css`, `/src/preview-recorrido.jsx` | Desarrollo web / Vite | **Grupo B** (HTML estático compilado en build) |
| `src/preview-recorrido.jsx:6` | Barra `public-nav` y `public-footer` de `explorar.html` | Enlaces `./explorar.html`, `./?seccion=recintos`, `./seguimiento-3d.html`, `./` y pie `"AMALAYA · El corazón acústico de Hermosillo"` + atribución OpenStreetMap | Desarrollo web / Legal OSM | Pie OSM en **Grupo B**; enlaces destacados modelados en **Grupo A** (`enlaces_destacados`) |
| `src/componentes/AyudaPantalla.jsx:14-71` | `AYUDA_PANTALLA` (`recintos`, `mapa`, `finanzas`, `reporte`, `plan`, `ayuda`) | Textos de ayuda contextual por pantalla y GIFs (`public/ayuda/*.gif`) | Dirección / Documentación | Subconjunto editorial público (`ayuda_editorial_mapa`, `ayuda_editorial_portal`) en **Grupo A**; ayudas de módulos privados (`finanzas`, `recintos`, `reporte`, `plan`) e IDs/GIFs en **Grupo B** |
| `public/brand/*` (`origen.json`, `brand.css`, `recorrido-publico.css`, `modelo-publico.css`, `logo-*.webp`, `hermosillo-oficial.webp`, `*.woff2`, `OFL-*.txt`) | Activos oficiales de marca, fuentes auto-hospedadas y CSS | Fuente `https://amalayasonora.com/`, paleta oficial (`#C85025`, `#2C2925`, `#FDFAF6`, `#F4F0E6`, `#110F0D`), logos `.webp` con SHA-256 en `origen.json`, fuentes `Cinzel` y `Montserrat` | Identidad oficial Amalaya | **Grupo B** (Protegido; integridad visual y licencias OFL) |

---

## 3. Clasificación de permisos propuesta para `portal-contenido-v1`

### 3.1 Grupo A · Editables autorizables (36 campos en `ESQUEMA-PORTAL-CONTENIDO-V1.json`)

1. **Cabecera y acceso público (8 campos):** `cabecera_subtitulo_titulo`, `cabecera_subtitulo_ubicacion`, `cabecera_boton_recorrido`, `cabecera_boton_acceso`, `acceso_eyebrow`, `acceso_titulo`, `acceso_intro`, `acceso_aviso_privacidad`.
2. **Avisos editoriales y notas de alcance (10 campos):** `aviso_demo`, `sistema_cabecera_eyebrow`, `sistema_cabecera_titulo`, `sistema_cabecera_descripcion`, `sistema_fecha_revision`, `sistema_nota_alcance`, `recorrido_kicker`, `recorrido_titulo`, `recorrido_subtitulo`, `recorrido_nota_alcance`.
3. **Portada `PortalInicio` — condicionada a habilitación en `PM10-01` (14 campos opcionales):** `inicio_bienvenida_eyebrow`, `inicio_ubicacion_publica`, `inicio_hero_kicker`, `inicio_hero_titulo`, `inicio_hero_descripcion`, `inicio_hero_cta_primario`, `inicio_hero_cta_secundario`, `inicio_hero_tarjeta_etiqueta`, `inicio_hero_tarjeta_imagen_url`, `inicio_hero_tarjeta_imagen_alt`, `inicio_hero_tarjeta_titulo`, `inicio_hero_tarjeta_descargo`, `inicio_acceso_nota`, `inicio_pie_texto`.
4. **Tarjetas y enlaces destacados permitidos (2 colecciones acotadas):** `tarjetas_destacadas` (máx. 4) y `enlaces_destacados` (máx. 6), con validación obligatoria de URLs contra la lista blanca:
   `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)`
5. **Ayuda editorial pública (2 campos):** `ayuda_editorial_mapa` (lista máx. 8 líneas) y `ayuda_editorial_portal`.

### 3.2 Grupo B · Protegidos / No editables (fuera del editor por diseño)

Queda **estrictamente prohibido** editar o exponer desde `portal-contenido-v1`:

1. **Infraestructura y endpoints (`src/config.js`):** `APPS_SCRIPT_URL`, `BASE`, `TIMEOUT_MS`, `REFRESH_MS`, `LLAVE_SESION`, `LLAVE_DATOS`, y cualquier ID de Google Sheet o carpeta de Drive (`scripts/pruebas-careta.mjs:110-115`).
2. **Lógica de autenticación y control de acceso:** `Acceso.jsx` (flujos de código, liga y Google), `BotonGoogle.jsx`, `datos.jsx`, `api.js` y `apps-script/Code.gs` (`autenticar`, `accGoogle`, `accLigaPorCorreo`, `CUENTAS_MAESTRAS`, `vetoUsuarios`, pestaña `Usuarios`).
3. **Roles y permisos (`src/roles.js`, `src/portal-model.js`, `Code.gs`):** `ROLES`, `NOMBRE_ROL`, `puedeEditarRol`, `puedeCongelarRol`, `PUBLIC_SECTIONS`, `availableSections`, `resolveSection`, `PESTANAS_POR_ROL`, `ESCRITURA_POR_ROL` y aislamiento de `inversionista` (`App.jsx:80`).
4. **Modelos financieros y datos de negocio:** pestañas `Finanzas_Lineas`, `Factores`, `Escenarios`, `Config`, `Espacios`, `Tareas`, `Versiones`, componentes `Financiero.jsx`, `Recintos.jsx`, `Reporte.jsx`, y maqueta `public/data.json` (verificada por `scripts/pruebas-careta.mjs:27-54`).
5. **Activos 3D compilados y trazabilidad geométrica:** `worldSha256`, `BASE_WORLD_SHA256`, `BASE_VISOR_SHA256`, `VERSION_LEVANTAMIENTO`, `VERSION_CAMINATA`, `public/levantamiento/world.js`, `public/levantamiento/visor/`, `public/levantamiento/*provenance.json`, `public/seguimiento-3d.json`, y verificaciones de `scripts/verificar-publicacion.mjs`.
6. **HTML, CSS, estilos en línea y JS arbitrario:** hojas `src/portal.css`, `src/brand.css`, `src/index.css`, `public/brand/*.css`, paleta WCAG 4.5:1 verificada en `scripts/pruebas-careta.mjs:57-106`, etiquetas `<script>`, `<style>`, `<iframe>` externos, o inyección DOM (`dangerouslySetInnerHTML`, `innerHTML`).
7. **Scripts externos y activos de marca:** `https://accounts.google.com/gsi/client`, Google Fonts en `index.html`, `public/chinche.js`, logos `.webp`, fuentes `.woff2` y `public/brand/origen.json`.

---

## 4. Política explícita de validación y saneamiento anti-XSS

Para proteger la careta pública y cumplir con `scripts/pruebas-careta.mjs` y `scripts/verificar-publicacion.mjs`, todo dato que entre o salga de `portal-contenido-v1` aplicará defensa en profundidad en **tres capas** (editor cliente, servidor `Code.gs` y renderizador público):

1. **Renderizado exclusivo como nodo de texto React:**
   - Todo campo editorial se renderiza únicamente como `{contenido.campo}` dentro de JSX.
   - Queda prohibido el uso de `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` y parsers de Markdown/HTML.
   - Si alguien redacta `<script>alert(1)</script>` o `<img onerror=...>`, o bien es rechazado en validación o, ante cualquier evento, React lo escapa como texto inerte y nunca ejecuta código.

2. **Validación estricta de esquema, tipos y longitudes (`ESQUEMA-PORTAL-CONTENIDO-V1.json`):**
   - **Lista cerrada de llaves:** cualquier llave no declarada en `campos` provoca rechazo completo del payload (fail-closed; no se aceptan propiedades extra ni prototipos como `__proto__` o `constructor`).
   - **Longitudes máximas y recorte:** cada campo aplica `trim()` y verifica `1 <= len <= maxLength` (si `obligatorio: true`) o `0 <= len <= maxLength` (si `obligatorio: false`), más un tope global de payload JSON de `16,384` bytes.
   - **Caracteres prohibidos:** rechazo de caracteres de control ASCII (`\u0000–\u0008`, `\u000B`, `\u000C`, `\u000E–\u001F`, `\u007F`).
   - **Anti-inyección de fórmulas en Google Sheets:** en `apps-script/Code.gs`, la pestaña `Portal_Revisiones` aplica formato texto `'@'` en `blindarColumnas()` y valida/normaliza el JSON serializado con `sanitizarValor()` al escribir celdas de texto (`motivo_revision`, `autor_nombre`, `revisor_nombre`, etc.) para impedir ejecución de fórmulas (`=`, `+`, `-`, `@`).

3. **Lista blanca estricta de URLs e imágenes:**
   - Toda URL de enlace o tarjeta debe coincidir con la expresión regular:
     `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)[^\s<>"'\\]*$`
   - Toda imagen editable (`inicio_hero_tarjeta_imagen_url`) debe coincidir con:
     `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)[a-zA-Z0-9_./-]+\.(webp|jpg|jpeg|png)$`
   - Se rechazan explícitamente: `javascript:`, `data:`, `vbscript:`, `file:`, URLs relativas de protocolo `//`, `http://`, cualquier dominio externo (incluyendo `http(s)` de terceros), saltos de ruta `..`, espacios en blanco, comillas y delimitadores `< > \`.

4. **Cumplimiento con la premisa de `pruebas-careta.mjs`:**
   - El editor no puede alterar colores ni tipografías (`pruebas-careta.mjs:57-106`), garantizando contraste WCAG ≥ 4.5:1 en todo momento.
   - El JSON público publicado nunca debe incluir `codigo_acceso`, `liga_token`, correos, pestaña `Usuarios`, ni datos privados de predios o inversionistas (`pruebas-careta.mjs:34-48`).
   - Ante cualquier error de carga, red o validación en cliente, el portal cae automáticamente a `src/portal-contenido-default.js` (Ola 3+) sin romper el render ni bloquear `Recorrido 3D` o `Mi espacio`.

---

## 5. Checklist de aprobación para Dirección (`PM10-01`)

Para habilitar `M10-03` (acuerdo de edición) e iniciar la implementación de código en Ola 3+, Dirección debe decidir explícitamente:

- [ ] **Alcance de campos Grupo A:** confirmar los 36 campos propuestos en `ESQUEMA-PORTAL-CONTENIDO-V1.json` (o indicar cuáles se excluyen/recortan en v1).
- [ ] **Estado de `PortalInicio.jsx`:** decidir si el portal público sigue entrando directo a `Mapa` (dejando los 14 campos `inicio_*` en reserva) o si se habilita `PortalInicio.jsx` como portada de entrada en Ola 3+.
- [ ] **Confirmación de lista blanca de URLs:** ratificar que en v1 sólo se permiten enlaces internos/oficiales bajo `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)` (cero enlaces externos arbitrarios).
- [ ] **Designación de responsables editoriales (regla de dos personas):**
  - Persona(s) designada(s) para **redacción** (rol `editor`).
  - Persona(s) designada(s) para **revisión, aprobación/rechazo, publicación y restauración** (rol `master` o `admin`, **distinta** a quien redacta).
- [ ] **Política de respaldo y vigencia:** confirmar que toda versión publicada conserva respaldo estático automático en `src/portal-contenido-default.js` y que cualquier corrección posterior crea una nueva revisión o restauración sin borrar historial.
