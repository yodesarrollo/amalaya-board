# Dictamen de verificación en vivo M9 · Corte previo a Ola 3 (`M9-06`)

**Fecha UTC:** `2026-12-11T22:25:13Z` (segunda toma ajustada `22:36:35Z`)  
**Sitio auditado:** [`https://yodesarrollo.github.io/amalaya-board/`](https://yodesarrollo.github.io/amalaya-board/) (`main @ 540aff36`, despliegue Pages de PR #170)  
**Viewports comprobados:** Escritorio `1366 × 860 px` y Celular `440 × 956 px` (`PM8-20`)  
**Veredicto:** **FAVORABLE** — Correcciones de `M9-03`, `M9-04` y `M9-05` comprobadas en producción; habilita cierre formal de `M9-06` e integración de Ola 3.

---

## 1. Matriz de resultados comprobados en GitHub Pages

| Superficie / Ruta | Viewport / Modo | Medición / Comportamiento observado | Resultado |
|---|---|---|---|
| `/?seccion=sistema` (Mapa de herramientas) | Escritorio `1366 × 860` | `scrollWidth = 1351 <= 1366` (`0` overflow); fecha funcional visible `"11 diciembre 2026"` (`has11Dic2026: true`, `hasObsoleta20Oct: false`); semáforo `10 / 4 Base funcional / 5 Por completar / 1 Por conectar`; `0` errores JS/HTTP propios. | **APROBADO (`M9-03`)** |
| `/` (Portal principal público) | Celular `440 × 956` | `scrollWidth = 440 <= 440` (`0` overflow); botón `"Recorrido 3D"` enlaza directo a `/amalaya-board/explorar.html?ruta=R-001&punto=Apyr0uKeZr_XWmfLfLeBjQ&version=actual` (≤ 2 clics iday vuelta); `0` errores propios. | **APROBADO (`M9-04`)** |
| `/explorar.html` | Escritorio `1366 × 860` | `scrollWidth = 1366 <= 1366` (`0` overflow; resuelto desborde `.tour-progress > i` de `M8-11`); `0` errores JS/HTTP propios (solo 404 genérico de host raíz `yodesarrollo.github.io/favicon.ico`). | **APROBADO (`M9-04`)** |
| `/explorar.html` | Celular `440 × 956` | `scrollWidth = 440 <= 440` (`0` overflow); `.tour-progress > i` en `35.7143%`; escena 3D WebGL interactiva con pines de ruta visibles en captura `m9-06-explorar-440.png`; `0` errores propios. | **APROBADO (`M9-04`)** |
| `/recorrido/` (modo respaldo sin GPU/WebGL) | Celular `440 × 956` (`--disable-gpu`) | `scrollWidth = 440 <= 440`; cajón `.slider .est` encajado íntegramente en pantalla (`left: 27`, `right: 413`, `bottom: 930` dentro de `440 × 956`), leyenda `"Panorama ligero · arrastra para mirar"` y controles `"ANTES / DESPUÉS"` legibles sin recorte en captura `m9-06-recorrido-sin-gpu-440.png`; `0` errores propios. | **APROBADO (`M9-04`)** |
| `/modelo-completo.html?cuadra=C10`, `?cuadra=C25`, `?cuadra=C32` | Escritorio `1366 × 860` | Carga `Amalaya · Vista ligera` con **`0` errores HTTP/consola propios**. | **APROBADO (`M9-05`)** |
| `/levantamiento/visor/?cuadra=C10&movement=walk&clean=1` | Escritorio `1366 × 860` | Carga `Hidalgo 3D — levantamiento urbano georreferenciado` con **`0` errores HTTP/consola propios**. | **APROBADO (`M9-05`)** |
| `/observatorio.html` + `/observatorio/publicaciones.json` | Escritorio `1366 × 860` | `scrollWidth = 1351 <= 1366`, `0` errores propios; `publicaciones.json` validado vía HTTP 200 (`36,075` bytes, `updatedAt: 2026-10-20`). *Nota de prueba:* el selector `.empty-state` del runner coincidió durante el estado inicial `"Abriendo el archivo de publicaciones…"` antes de finalizar el `fetch`; ajustado `waitFor` al selector `.publication` para el dictamen post-Ola 3 (`M9-10`). | **OBSERVADO / SIN ERRORES PROPIOS** |

---

## 2. Conclusión y habilitación de siguientes pasos

1. Quedan confirmadas en producción las correcciones móviles y de escritorio (`M9-04`), la actualización de fecha funcional y dependencias (`M9-03`) y la apertura HTTP 200 sin errores de los enlaces canónicos por cuadra `C10`/`C25`/`C32` (`M9-05`).
2. Queda habilitado el cierre de **`M9-06`** tras la integración completa de Ola 3 y la corrida post-despliegue **`M9-10`**.
