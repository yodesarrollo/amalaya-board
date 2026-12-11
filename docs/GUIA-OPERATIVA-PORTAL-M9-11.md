# Guía operativa del Portal Amalaya · `M9-11`

**Corte operativo:** `2026-12-11` · **Estado:** `PM9-01 = Opción A` · **Portal publicado:** [`https://yodesarrollo.github.io/amalaya-board/`](https://yodesarrollo.github.io/amalaya-board/)  
**Para quién es:** Dirección, operación de recintos, revisión de cuadras, inversionistas y visitantes. No requiere conocimientos técnicos.

---

## Cómo usar esta guía

Este documento reúne los **3 recorridos completos** del portal conectado tras el cierre de M8 (`33` cuadras / `139` inmuebles):

1. **Entrar al Mapa 3D y volver al portal en ≤ 2 clics** (computadora y celular `440 × 956`).
2. **Abrir la ficha de un espacio y saltar directo a su cuadra o edificio 3D.**
3. **Crear y dar seguimiento a un pendiente piloto ligado a un inmueble** respetando permisos por rol.

> **Alcance de la información (`PM9-01 = Opción A`):** la primera entrega opera el circuito de territorio, fichas por cuadra, `Tareas`/`Chinches` y los 5 perfiles del tablero (`admin`, `master`, `editor`, `visor`, `inversionista`). El **Observatorio** conserva sus `25` publicaciones históricas en static JSON y captura local en navegador (`localStorage`); la conexión automática externa (Celavii) queda en estado **`Por conectar`** para una etapa posterior. Ver [REGISTRO-OBSERVATORIO-M9-09.md](REGISTRO-OBSERVATORIO-M9-09.md) y [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md).

---

## Recorrido 1 · Entrar al 3D y volver (≤ 2 clics)

### En computadora o celular (`440 px`)
1. Abre [`https://yodesarrollo.github.io/amalaya-board/`](https://yodesarrollo.github.io/amalaya-board/).
2. **Clic 1 · Entrar al 3D:**
   - En la esquina superior derecha toca **"Recorrido 3D"** (abre el diálogo integrado sobre el recorrido conectado), **o bien** abre directo **`/?seccion=mapa`** (que carga el visor interactivo), **o bien** abre [`/explorar.html`](https://yodesarrollo.github.io/amalaya-board/explorar.html).
3. Dentro de **`Recorrido 3D`**:
   - Alterna entre **"Territorio"**, **"Caminar 3D"** y **"Puntos 360"**.
   - Cambia entre **"Actual"** (levantamiento en desarrollo) y **"Amalaya"** (ensayo conceptual de sombra y estancia).
   - Si tu conexión o equipo es lento, toca **"Vista ligera (opcional)"** para cargar el modelo de volumen optimizado (`modelo-completo.html`).
4. **Clic 2 · Volver al portal:**
   - Toca **"Volver al portal"** (o la `×` / tecla `Esc`).

---

## Recorrido 2 · Ir de una Ficha de Espacio a su Cuadra/Edificio 3D

1. Entra al tablero con **"Mi espacio"** (Google, liga o código personal) en la vista **Territorio (`Mapa 3D`)**.
2. Selecciona un espacio (por ejemplo, **Foro Amalaya · `E-001`**) tocando su marcador en el mapa o buscándolo en **Espacios**.
3. En la ficha lateral verás la tarjeta **"Levantamiento 3D"** ([CONTRATO-FICHA-CUADRA-M9-05.md](CONTRATO-FICHA-CUADRA-M9-05.md)):
   - Si la fila tiene `cuadra_id` (`C01`–`C33`) o `edificio_id` (del inventario canon de `139` edificios únicos), aparece el enlace exacto:
     - **"Ver cuadra C10 en 3D ↗"** → [`modelo-completo.html?cuadra=C10`](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C10)
     - **"Caminar en cuadra C10 ↗"** → [`levantamiento/visor/?cuadra=C10&movement=walk&clean=1`](https://yodesarrollo.github.io/amalaya-board/levantamiento/visor/?cuadra=C10&movement=walk&clean=1)
4. Cada cambio visual en el 3D usa **exactamente el mismo ID** que `cuadras.json` (`33/33`) y `asignaciones.json` (`139/139`), sin adivinar por cercanía. Si una fila antigua de `Espacios` aún no tiene clave capturada, la ficha indica explícitamente que falta asignarla.

---

## Recorrido 3 · Seguir un pendiente piloto y cuidar permisos (`PM9-01`)

### Cómo se registra y da seguimiento a un pendiente
1. Abre la ficha del espacio piloto (ej. `E-001` ligado a `C10`) y entra a la pestaña **"Tareas"** (requiere sesión `editor`, `master` o `admin`).
2. Captura el pendiente con responsable y fecha (o lígalo también en **"Plan de acción"** para asociarlo a un objetivo del distrito).
3. Al marcarlo como resuelto (`hecho`), el servidor registra automáticamente en **`Historial`** quién hizo el cambio, qué campo cambió y la hora exacta.
4. Si necesitas señalar algo visual directo sobre el mapa o una vista 3D, toca la pastilla **"📌 Pendientes de cambio"** (accesible para `admin`, `master`, `editor` y `visor`), redacta o dicta tu nota y se registra en `Chinches`.

### Qué puede hacer cada rol en el servidor (`Code.gs`)

| Perfil | Territorio / Levantamiento | Ficha y Tareas (`guardar`) | Reporte / Congelar versiones | `Usuarios` y Respaldos | Editor del Portal (`M10`) |
|---|---|---|---|---|---|
| **Público (sin sesión)** | Solo vistas públicas | No | No | No | Solo lectura publicada + fallback |
| **`inversionista`** | Solo enlace Observatorio | No | Solo último Reporte congelado | No | No |
| **`visor`** | Lectura | No (sí puede clavar chinches `📌`) | Lectura de Reporte | No | No |
| **`editor`** | Lectura + edición operativa | Sí (crea/edita tareas, espacios, finanzas) | Ve Reporte (no congela) | No | Borrador + enviar a revisión |
| **`master`** | Lectura + edición operativa | Sí | Ve y **congela** Reporte | No | Igual que `editor` + aprueba/rechaza/publica/restaura borradores de otros |
| **`admin`** | Total | Total | Total + historial | Sí (enmascarado) + respaldos | Igual que `master` (`revisor_id !== autor_id`) |

---

## Referencias cruzadas con M2, M8 y M10

- **Mesa Amalaya (`M2`):** [MESA-AMALAYA-M2.md](MESA-AMALAYA-M2.md) · [MATRIZ-CRUCES-M2.md](MATRIZ-CRUCES-M2.md) · [REGISTRO-DECISIONES-M2.md](REGISTRO-DECISIONES-M2.md)
- **Contratos técnicos de M9:** [MAPA-MODULOS-M9-03.md](MAPA-MODULOS-M9-03.md) · [CONTRATO-FICHA-CUADRA-M9-05.md](CONTRATO-FICHA-CUADRA-M9-05.md) · [PILOTO-PENDIENTE-M9-07.md](PILOTO-PENDIENTE-M9-07.md) · [ACTA-PERMISOS-PORTAL-M9-08.md](ACTA-PERMISOS-PORTAL-M9-08.md) · [REGISTRO-OBSERVATORIO-M9-09.md](REGISTRO-OBSERVATORIO-M9-09.md)
- **Editor del portal (`M10`):** [ACUERDO-EDICION-PORTAL-M10-03.md](ACUERDO-EDICION-PORTAL-M10-03.md) · [MANUAL-EDITOR-PORTAL-M10-10.md](MANUAL-EDITOR-PORTAL-M10-10.md)
