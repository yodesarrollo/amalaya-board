# Acuerdo editorial del portal principal · `M10-03`

**Fecha:** `2026-12-11` · **Corte base:** `main @ 540aff36` (`m8-corte-final-2026-12-11`)  
**Decisión rectora:** **`PM10-01 = Opción A`** (aprobada por Dirección el `2026-12-11 15:03 -07:00`, registrada en `BOOK/Paradas!E23:F23`)  
**Documentos base:** [CATALOGO-EDITORIAL-M10-01.md](CATALOGO-EDITORIAL-M10-01.md) · [ESQUEMA-PORTAL-CONTENIDO-V1.json](ESQUEMA-PORTAL-CONTENIDO-V1.json) · [MATRIZ-CUENTAS-EDITOR-M10-02.md](MATRIZ-CUENTAS-EDITOR-M10-02.md) · [MAPA-MODULOS-M9-03.md](MAPA-MODULOS-M9-03.md)

---

## 1. Qué aprobó Dirección en `PM10-01` (Opción A)

1. **Alcance estricto de `portal-contenido-v1` (`36` campos):**
   - Sólo se habilitan textos planos, una URL de imagen de tarjeta permitida y dos colecciones acotadas (`tarjetas_destacadas` máx. 4, `enlaces_destacados` máx. 6) de portada, cabecera, acceso, Mapa del sistema, encabezado del Recorrido 3D y ayuda editorial pública.
   - Quedan **protegidos fuera del editor (Grupo B)**: endpoints (`src/config.js`), lógica de autenticación y pestaña `Usuarios`, roles/permisos server-side (`PESTANAS_POR_ROL`, `ESCRITURA_POR_ROL`), aislamiento de `inversionista`, modelos financieros, datos privados de negocio, activos 3D compilados (`worldSha256`), HTML/CSS/JS arbitrario, paleta WCAG y enlaces externos ajenos a la lista blanca `^(/amalaya-board/|\./|https://yodesarrollo\.github\.io/amalaya-board/)`.
2. **Flujo de entrada pública (`PortalInicio.jsx` en reserva):**
   - El portal continúa entrando directamente en **`Mapa 3D`** (`mapa`) para no alterar el recorrido actual ni el contrato de navegación.
   - Los `14` campos `inicio_*` de [`PortalInicio.jsx`](../src/componentes/PortalInicio.jsx) se mantienen dentro del esquema (`obligatorio: false`) en el grupo **"Portada en reserva"**, validados y editables desde ya en caso de que Dirección decida activar esa vista en una iteración futura.
3. **Respaldo automático fail-closed:**
   - Si el backend de Google Apps Script no está desplegado, falla la red o el JSON recibido incumple el esquema v1, el portal carga de inmediato [`src/portal-contenido-default.js`](../src/portal-contenido-default.js) sin errores ni bloqueo visual.

---

## 2. Separación de responsabilidades y cuentas editoriales (`revisor_id !== autor_id`)

| Función editorial | Rol requerido en servidor (`Code.gs`) | Titular en producción | Estado de confirmación | Cobertura en pruebas aisladas (`board.mjs` + VM) |
|---|---|---|---|---|
| **Redacción y envío a revisión** (`portalGuardarBorrador`, `portalEnviarRevision`) | `editor` *(y `master`/`admin` en borradores propios, sin poder autoaprobarlos)* | **Por nombrar explícitamente por Dirección antes de `M10-11`** *(en la resolución de `PM10-01` del 11-dic no se asignó nombre nominal en la hoja productiva)* | **Pendiente de alta/confirmación en `M10-11`** | Verificado en sandbox y simulador con **`EDITOR1`** (`U-002`, rol `editor`) |
| **Revisión, aprobación/rechazo, publicación y restauración** (`portalAprobar`, `portalRechazar`, `portalPublicar`, `portalRestaurar`) | `master` o `admin` distinto al autor (`String(usuario.id) !== String(fila.autor_id)`) | **Alejandro Puebla (`admin` titular)** *(o cuenta `master` designada por Dirección distinta de quien redactó)* | **Titular aprobador confirmado** | Verificado con **`MASTER1`** (`U-004`, rol `master`) y **`SIMULADOR`** (`U-001`, rol `admin`), incluyendo rechazo obligatorio de autoaprobación |
| **Lectura de tablero sin edición editorial** | `visor` | Solo lectura en tablero general | Excluido de `Portal_Revisiones` (`ok: false`) | Verificado con **`VISOR1`** (`U-005`, rol `visor`) |
| **Inversionistas** | `inversionista` | Únicamente `<Reporte />` congelado (`src/App.jsx:99`) | Excluido de `Portal_Revisiones` (`ok: false`) | Verificado con **`INVERSOR1`** (`U-003`, rol `inversionista`) |
| **Visitante público** | Anónimo | Portada publicada (`portalContenidoPublico`) o fallback estático | Sólo campos públicos validados; cero metadatos privados | Verificado anónimo en VM y Pages live |

> **Regla de seguridad para despliegue productivo (`M10-11`):** los cambios en [`apps-script/Code.gs`](../apps-script/Code.gs) y el simulador se implementan y auditan primero en la rama de trabajo y sandbox VM sin modificar ni re-desplegar el Apps Script ni el Google Sheet `"AMALAYA - Control"` hasta que Dirección:
> 1. Confirme a la persona productiva para el rol `editor` en la pestaña `Usuarios` de `"AMALAYA - Control"`.
> 2. Autorice y ejecute el despliegue web de la nueva versión de `apps-script/Code.gs` y la prueba guiada final (**`M10-11`**).

---

## 3. Contrato técnico acordado para Ola 3 (`M10-04`..`M10-10`)

- **Tabla en servidor:** `Portal_Revisiones` (`14` columnas blindadas en `blindarColumnas()` con formato `'@'`, prefijo `PR-`, excluida de `guardar`/`crear`/`borrar` y `getAll`).
- **Integridad criptográfica:** cada cambio recalcula `contenido_sha256` en servidor; si un borrador `en_revision` o `aprobada` se vuelve a guardar, regresa a `borrador`, limpia `revisor_*` / `motivo_revision` e invalida cualquier aprobación previa.
- **Historial inmutable:** `publicada` y `restaurada` nunca se editan ni borran; `portalRestaurar` crea una fila nueva con `version_seq` creciente y `restaurada_de_id` apuntando a la versión elegida.
- **Trazabilidad en `BOOK`:** cierre de `M10-03` habilita el avance inmediato de `M10-04`..`M10-10`, dejando únicamente **`M10-11`** (aceptación productiva en vivo) en espera del clic de Dirección y confirmación nominal del redactor.
