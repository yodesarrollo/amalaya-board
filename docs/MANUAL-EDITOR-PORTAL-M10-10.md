# Manual del Editor del Portal Principal · `M10-10`

**Dirigido a:** Dirección (`admin`), revisores (`master`) y equipo de redacción (`editor`).  
**Nivel:** Paso a paso, sin tecnicismos.  
**Importante:** Los cambios de portada **no salen al público al instante**. Primero se guardan como borrador, otra persona distinta los revisa y aprueba, y sólo entonces se publican. Si algo no convence después, puedes volver a una versión anterior con un clic.

---

## 1. Qué puedes cambiar (y qué queda protegido)

Puedes editar únicamente **textos e enlaces seguros** autorizados del portal (`portal-contenido-v1`):
- **Cabecera y entrada:** subtítulo del proyecto, ciudad/ubicación, etiqueta del botón `Recorrido 3D`, botón `Mi espacio` y textos de la ventana de acceso.
- **Mapa del sistema:** sobretítulo, título, descripción, fecha de revisión funcional y nota explicativa del semáforo.
- **Recorrido 3D público:** sobretítulo, título principal, subtítulo y nota de alcance.
- **Tarjetas y enlaces destacados:** hasta `4` tarjetas y `6` enlaces dentro de `/amalaya-board/`.
- **Ayuda pública:** líneas editoriales visibles en la ayuda del mapa y portada.
- **Portada en reserva (`PortalInicio`):** los `14` textos e imagen local conceptual quedan listos para editarse desde ahora, aunque la entrada principal sigue abriendo directo en el **Mapa 3D** según acuerdo `PM10-01`.

**Qué NO se puede tocar desde aquí (protegido):** datos financieros, predios, usuarios/códigos/ligas, permisos de roles, modelos 3D ni código HTML/scripts. Tampoco puedes pegar enlaces a páginas externas ajenas al portal.

---

## 2. Paso a paso · Cómo preparar y guardar un borrador (`editor`, `master` o `admin`)

1. Entra al tablero en `https://yodesarrollo.github.io/amalaya-board/` con **Mi espacio** (Google, liga o código personal).
2. En la barra superior derecha, toca el botón **"Editor del portal"** (sólo aparece para perfiles `editor`, `master` y `admin`).
3. En la pestaña **"Editar borrador"**:
   - Elige el bloque que quieres ajustar (por ejemplo, **Cabecera y acceso** o **Recorrido 3D público**).
   - Escribe el texto nuevo cuidando el límite de caracteres mostrado en cada caja.
4. Toca **"Guardar borrador"**.
   - El tablero asigna un número de revisión (`PR-001`, `PR-002`…), guarda tu nombre, fecha y huella digital de integridad, **sin modificar todavía la portada pública que ven los visitantes**.
5. Si ya habías enviado ese borrador a revisión o estaba aprobado y lo vuelves a editar y guardar, el sistema lo regresa automáticamente a **borrador** para que nadie publique un texto sin revisar el cambio nuevo.

---

## 3. Paso a paso · Cómo ver la Vista previa en computadora y celular

1. En **"Editor del portal"**, abre la revisión guardada y cambia a la pestaña **"Vista previa"** (o toca **"Ver en el portal real"**).
2. Arriba del portal aparecerá una banda bien visible que dice **"Vista previa no publicada · PR-XXX"**.
   - Lo que ves ahí **sólo lo ves tú en esta sesión** (`?preview_revision=PR-XXX`), el público sigue viendo la versión oficial.
3. Usa el selector **"Escritorio (1366 px)"** y **"Celular (440 px)"** dentro del editor para comprobar que los títulos y botones no se corten ni desborden.
4. Para volver a ver lo que ve el público real, toca **"Volver al portal publicado"**.

---

## 4. Paso a paso · Enviar a revisión, aprobar, rechazar y publicar

> **Regla obligatoria de dos personas:** Quien redactó el borrador (`autor_id`) **no puede aprobarlo ni rechazarlo**, aunque sea `master` o `admin`. El servidor rechaza cualquier intento de autoaprobación.

### A) Quien redacta (`editor` o redactor)
1. Revisa que tu borrador no tenga avisos en rojo y luce bien en la vista previa.
2. Toca **"Enviar a revisión"**. El estado cambia a **`en_revision`**.

### B) Quien revisa y publica (`master` o `admin` distinto al autor)
1. Abre **"Editor del portal"** → pestaña **"Historial y versiones"** (o abre la revisión **`en_revision`**).
2. Abre su **Vista previa** en computadora y celular.
3. Elige una de las dos opciones:
   - **Si necesita correcciones:** escribe el motivo (mínimo 5 letras, ej. *"Acortar título del recorrido para celular"*) y toca **"Rechazar"**. La revisión pasa a **`rechazada`** sin tocar el portal público. Quien redacta puede editarla de nuevo y reenviarla.
   - **Si está lista:** toca **"Aprobar"**. La revisión queda en estado **`aprobada`**, amarrada exactamente a ese texto (por su firma digital SHA-256).
4. Para que salga al público: sobre la revisión **`aprobada`**, toca **"Publicar"** y luego **"Confirmar publicación"**.
   - El estado cambia a **`publicada`** y cualquier visitante que abra el portal verá la nueva versión.

---

## 5. Cómo volver atrás (Restaurar una versión anterior)

Si ya publicaste una versión y prefieres regresar a una anterior:

1. Entra a **"Editor del portal"** → **"Historial y versiones"**.
2. Ubica cualquier versión anterior con estado **`publicada`** o **`restaurada`**.
3. Toca **"Restaurar esta versión"** y confirma el aviso.
4. **Qué hace el sistema:**
   - **No borra ni sobreescribe** ninguna versión previa del historial.
   - Crea una revisión nueva (`PR-XXX+1`) con estado **`restaurada`**, anotando tu nombre, la hora exacta y el campo **`restaurada_de_id`** apuntando a la versión original.
   - A partir de ese momento, la portada pública muestra exactamente el contenido restaurado.

---

## 6. Qué pasa si se cae Google Apps Script o el internet

El portal conserva un **respaldo seguro dentro del código (`PORTAL_CONTENIDO_DEFAULT`)**: si el servidor tarda, pierde conexión o devuelve un dato inesperado, el sitio muestra de inmediato los textos oficiales de respaldo sin pantalla en blanco ni mensajes de error para tus visitantes.

---

## 7. Responsables vigentes (`PM10-01`)

- **Aprobador / publicador titular (`admin`):** Alejandro Puebla *(u otra cuenta `master` distinta a quien redactó)*.
- **Redactor productivo nominal (`editor`):** por confirmar nombre en `Usuarios` durante la puesta en marcha **`M10-11`**.
- **Cuentas de prueba verificadas en simulador y VM (`M10-09`):** `EDITOR1` (`U-002`) ↔ `MASTER1` (`U-004`) / `SIMULADOR` (`U-001`). Ver [ACUERDO-EDICION-PORTAL-M10-03.md](ACUERDO-EDICION-PORTAL-M10-03.md).
