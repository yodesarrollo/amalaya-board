# Acta de verificación en vivo · M9-10

- **Fecha UTC:** 2026-12-11T23:15:10.411Z
- **Sitio auditado:** https://yodesarrollo.github.io/amalaya-board/
- **Despliegue de origen:** PR #171 (`b7ab86f`, CI `48894879917` -> `success`) · merge en `main` (`df7f3ca`) · GitHub Pages (`48895491965` -> `success`).
- **Herramienta:** Chrome headless vía `verificar_live_m9.mjs m9-10` (Chromium con `--use-gl=angle --use-angle=swiftshader-webgl`, más corrida específica sin GPU para validar el respaldo panorámico ligero).

## Resultados por vista y viewport

| Vista | Viewport / Modo | Overflow | Resultado observado | Errores propios / red |
| --- | --- | --- | --- | --- |
| `/?seccion=sistema` | `1366×860` escritorio | `1351 / 1366` | Muestra fecha vigente `11 diciembre 2026` (`20 de octubre de 2026` ausente), fallback fail-closed de contenido público operativo (`PORTAL_CONTENIDO_DEFAULT`) aun antes de publicar `Code.gs`. | `0` errores propios (`console`, `exceptions`, `http`, `networkFailed`). |
| `/` | `440×956` móvil | `440 / 440` | Cabecera responsiva (`white-space: normal`), CTA `Recorrido 3D` apunta a `/amalaya-board/explorar.html?ruta=R-001&punto=Apyr0uKeZr_XWmfLfLeBjQ&version=actual`. | `0` errores propios. |
| `/explorar.html` | `1366×860` escritorio | `1366 / 1366` | Carga sin desbordamiento horizontal ni errores JS/HTTP propios. | `0` errores propios. |
| `/explorar.html` | `440×956` móvil | `440 / 440` | Carga sin desbordamiento horizontal ni errores JS/HTTP propios. | `0` errores propios. |
| `/observatorio.html` | `1366×860` escritorio | `1351 / 1366` | Renderiza `25` tarjetas `.publication` (`25 Publicaciones y enlaces`, `24 Actores mencionados`, `15 Medios / fuentes`, `0 Con métricas capturadas`). | `0` errores propios (solo 404 externo de `/favicon.ico` raíz). |
| `/recorrido/` | `440×956` sin GPU (`--disable-gpu`) | `440 / 440` | Activa respaldo `"Panorama ligero · arrastra para mirar"` en `"Guerrero peatonal (1ª fase) · 1/14"`; caja `.slider .est` contenida (`left: 27`, `right: 413`, `bottom: 930` dentro de `440×956`). | Errores WebGL esperados por `--disable-gpu`; `0` excepciones; 1 recurso 404 preexistente en `recorrido/despues/G5UapkZfu_gIeRoydqjPBw.jpg` (par comparativo antes/después). |
| `/modelo-completo.html?cuadra=C10` | `1366×860` | — | Cargó `Amalaya · Vista ligera`. | `0` errores propios. |
| `/modelo-completo.html?cuadra=C25` | `1366×860` | — | Cargó `Amalaya · Vista ligera`. | `0` errores propios. |
| `/modelo-completo.html?cuadra=C32` | `1366×860` | — | Cargó `Amalaya · Vista ligera`. | `0` errores propios. |
| `/levantamiento/visor/?cuadra=C10&movement=walk&clean=1` | `1366×860` | — | Cargó `Hidalgo 3D — levantamiento urbano georreferenciado`. | `0` errores propios. |

## Conclusión de cierre M9

- El portal público (`/`), `/?seccion=sistema`, `/observatorio.html`, `/explorar.html`, las vistas de cuadra (`C10`, `C25`, `C32`), `/levantamiento/visor/` y el respaldo móvil sin GPU de `/recorrido/` operan publicados sin regresión visual ni excepciones JS.
- Queda cerrado el requisito de verificación en vivo `M9-10` tras despliegue de PR #171. Quedan registrados como deuda menor preexistente: agregar icono raíz o ruta relativa de favicon donde falte y verificar si el panorama comparativo `despues/G5UapkZfu_gIeRoydqjPBw.jpg` requiere activo o exclusión en el manifiesto del recorrido.
