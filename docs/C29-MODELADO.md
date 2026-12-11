# C29 · Cuadra 14 · edificios 52 y 53

M8-35, pareja P07 de la Ola 5. Base de integración R2 `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30` (PR #159). La entrega original se generó sobre `b403a7ea2fc06ed7b89e1c26f1e025f5c7347b7c` (PR #155). La ficha de Ángel Flores y No Reelección, clave INEGI `2603000013371029`, asigna a C29 dos unidades. Las denominaciones «Abasolo–Obregón» y «Abasolo–Elvira Murillo» proceden del inventario de edificios. Las aristas se numeran desde cero en el orden de la **planta efectiva**. [Ficha de cuadra](../public/levantamiento/cuadras.json) · [Plantas de inventario](../public/levantamiento/sheet-plan-data.js)

## Seis pasos

| Paso | 52 · C3-10 · cuerpo del borde este | 53 · C3-11 · cuerpo posterior |
|---|---|---|
| 1. Identidad y evidencia | Las estaciones R-001/P13 y P14 permiten asociar al frente norte una ventana enrejada y una puerta oscura. La aérea permite leer parte de la cubierta. La ficha de inventario identifica el patio. | La aérea permite atribuir la cubierta al cuerpo posterior. En P12 y P13 se interponen otros cuerpos. En P14 el 52 oculta al 53. |
| 2. Forma | Se conservan cuatro vértices exteriores y el hueco del patio de 34.2381 m². Superficie neta de planta de 282.7868 m². | La corrección de planta ya registrada en el tablero recorta el extremo que invadía la calle. Cinco vértices, 114.4066 m² y ningún hueco de inventario. |
| 3. Alturas | Muro de 4.80 m y pretil simplificado. La presencia y proporción de los vanos orientan la estimación. Cota de inventario de 6.20 m. | Muro de 4.00 m estimado por tipología de un nivel. Cota de inventario de 6.20 m. El modelo prescinde de pretil por falta de una vista que permita identificarlo. |
| 4. Fachada | La arista 0 mira al norte. Lleva los dos vanos identificados en las fotos. La reja usa cinco barrotes y tres travesaños como aproximación visual. La arista 3, al oeste, queda como paño provisional. | Las aristas 2 (oeste) y 3 (sur) dan a la calle según el contorno de la banqueta. Se representan como paños lisos estimados. Distribución de vanos, accesos y acabado pendientes de una foto atribuible. |
| 5. Material y azotea | Paño claro y puerta oscura en las fotos. El tono de cubierta procede de la zona visible en la aérea. La vegetación impide cotejar por completo el perímetro del patio y el resto de la cubierta. | Cubierta gris terrosa según el parche visible en la aérea. El color de la fachada es provisional. |
| 6. Conjunto y ligero | El patio permanece abierto. Los dos vanos son del modelo detallado. El módulo usa `liteLod`, `keepGrilles` y `keepDetails` para conservar la reja y los marcos en la simplificación. | Una cámara peatonal desde el oeste permite comprobar la cara del modelo que P14 oculta. `liteLod` conserva el volumen con la planta ajustada. La cámara ilustra la hipótesis de fachada. |

Las medidas se expresan en metros locales del modelo. Las cotas de 4.80 y 4.00 m, las dimensiones de los vanos, el pretil y los materiales carecen de levantamiento métrico. La cubierta del 53 se modela con el color de la imagen. Las manchas y sombras de ambas azoteas carecen de identificación suficiente para colocar equipos.

## Fuente y alcance de cada vista

| Fuente | Qué permite revisar |
|---|---|
| [Inventario de C29](../public/levantamiento/cuadras/C29-inventario.jpg), [planta y banqueta sobre la aérea](../public/levantamiento/ajuste-visual/C29.jpg), [mosaico Esri/Vantor](../public/levantamiento/calco/referencia.webp) | Contornos, patio y tonos de las cubiertas. El mosaico corresponde a zoom 19 y se descargó el 7 de octubre de 2026. Dos registros de adquisición intersectan la zona, los días 13 y 16 de enero de 2024. Se desconoce cuál corresponde a cada píxel. |
| [R-001/P12](../public/recorrido/5FAUCdPN0bi6PQuYj_IQOA.jpg), [P13](../public/recorrido/c_zMMTJvaks8XyIRT6mJCQ.jpg), [P14](../public/recorrido/ywXPe_aoOm7HUa9l5NTdfg.jpg) y [estaciones de la ruta](../public/recorrido/rutas.json) | Reconocimiento de la ventana y la puerta del 52 en P13/P14. La camioneta tapa parte de la puerta. El remate visible sobre el paño crema es irregular y su cota y correspondencia con la cubierta quedan abiertas. El modelo lo aproxima con un pretil uniforme. El módulo aproxima los dos tonos del muro con un solo acabado. Las estaciones carecen de fecha de captura confirmada. El lateral oeste del 52 y las fachadas del 53 permanecen estimados. |
| [Ajuste visual de las plantas](../public/levantamiento/ajuste-visual/cuadras.json) y [detector de frentes](../scripts/frentes-calle-lib.mjs) | La banda abierta de C29 suministra la línea de frente. El contorno de manzana INEGI sirve como límite para las pruebas de encaje. |

El cotejo de P14 usa la estación de la ruta, rumbo nominal 169°, campo horizontal 54°, inclinación −4° y ojo estimado a 2.50 m. La comparación comprueba la disposición relativa de los vanos. La cámara de Blender del 52 se coloca frente a los vanos. Su pose es aproximada y difiere de las estaciones P13/P14. Entre las estaciones registradas de R-000 a R-003, las tres más cercanas al lado oeste del 53 son P14, P13 y P12, aproximadamente a 48, 49 y 58 m del punto de referencia. Las tres miradas desde el norte o noroeste encuentran obstrucciones. La cámara de revisión del 53 está en la banqueta modelada de C18, frente a la arista oeste de C3-11. El origen local de referencia es `(174.354543, 56.908327)` en el plano XZ, con altura de ojo de 1.68 m y rumbo de 72.37°. Para cotejar en campo la distribución de vanos y el acabado hace falta una toma de ese lado que abarque ambos extremos del paño. La toma debe permitir distinguir el cuerpo del 53 del delantero.

## Huella, patio y encaje

| Unidad y planta | Vértices exteriores | Superficie neta (m²) | Área fuera de la manzana INEGI (m²) | Área sobre banqueta C29 (m²) |
|---|---:|---:|---:|---:|
| 52 · inventario y planta efectiva | 4 | 282.7868 | 0 | 0 |
| 53 · inventario histórico | 4 | 119.8663 | 3.1203 | 0.9523 |
| 53 · planta efectiva | 5 | 114.4066 | 0 | 0 |

Ambos registros de octubre declaran una incertidumbre de ±3 m en el trazo visual de la planta. [Registro original del 52](../public/levantamiento/evidence/C3-10/20261006-01-cierre.json) · [Registro original del 53](../public/levantamiento/evidence/C3-11/20261006-01-cierre.json)

El vacío del 52 se hereda del campo `holes` de su entrada en `SHEET_PLANS`. El 53 hereda `planCorrections` de C3-11. Copiar las cuatro coordenadas antiguas en el módulo del 53 volvería a introducir la invasión de banqueta. Las plantas de 52 y 53 tienen 0 m² de solape entre sí y dejan una separación mínima de 2.71253 m. La distancia mínima entre cada planta efectiva y la banqueta modelada es de 0.120 m. El módulo del 52 activa `keepPlanColliders` para conservar las 128 cajas inscritas de la planta y ajustar su altura al modelo. Se intersectó la unión de todas las cajas con el polígono completo del patio, incluida la orilla. El solape resultó de 0 m². También se comprobó que las cajas de ambos cuerpos quedan dentro de la manzana y fuera de la banda de banqueta. Estos valores describen el encaje digital respecto de la manzana y de la banda dibujada. Un deslinde de predios o una medida del paso peatonal requerirían otras fuentes.

El detector evalúa cinco muestras por arista, cercanía media de hasta 2.6 m, paralelismo de hasta 25° y orientación de la normal. Obtiene los siguientes frentes en la geometría del tablero. [Algoritmo](../scripts/frentes-calle-lib.mjs)

| Unidad | Arista | Longitud (m) | Distancia media a la banda (m) | Desviación angular |
|---|---:|---:|---:|---:|
| 52 | 0 | 16.32 | 1.52 | 6.4° |
| 52 | 3 | 21.47 | 0.42 | 2.8° |
| 53 | 2 | 9.72 | 0.27 | 2.5° |
| 53 | 3 | 7.61 | 0.58 | 0.0° |

## Integración y verificación local

Ejecutar desde la raíz de un worktree de `amalaya-board` con las dependencias del `package-lock.json` instaladas (`npm ci` en una copia limpia). El registro incorpora ambos módulos junto a C28. Cada unidad tiene una sola entrada en `CUADRA_DETAILS`. [Registro](../public/levantamiento/cuadra-detail-data.js) · [52](../public/levantamiento/c29-52-data.js) · [53](../public/levantamiento/c29-53-data.js)

El archivo de registro entregado ya contiene estas líneas. Para una incorporación manual, colocar las dos importaciones inmediatamente después de la de `C28_51` y la llamada a `push` después de `CUADRA_DETAILS.push(C28_51);`.

```js
import {C29_52} from './c29-52-data.js?v=1211f2467b61';
import {C29_53} from './c29-53-data.js?v=51d6873963fd';
```

```js
CUADRA_DETAILS.push(C29_52,C29_53);
```

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
blender -b --factory-startup --python-exit-code 1 --python scripts/blender-c29.py -- --salida /tmp/c29-blender --render
```

El primer comando actualiza los hashes de los módulos, su cadena de importación y el acceso al visor detallado. El segundo escribe el binario `public/levantamiento/modelo-ligero.bin`, su índice `modelo-ligero.json` y `public/seguimiento-ligero.json`. Las tres pruebas comprueban el contrato de fábrica, la simplificación y el presupuesto de la vista ligera. Para comprobar el resto del tablero en la misma revisión se pueden ejecutar `npm run pruebas` y `npm run build`. [Fábrica de fachadas](FABRICA-FACHADAS.md) · [Precedente C30](C30-MODELADO.md)

El script usa el ejecutable Node del worktree para importar al entorno Python de Blender las mallas y plantas efectivas del paramento. Blender guarda `C29.blend`, `geometria.json` y cuatro vistas en el directorio de salida. `52-frente-norte.png` muestra los vanos, `53-frente-oeste.png` muestra la fachada estimada, `C29-aerea.png` permite inspeccionar la abertura del patio y `C29-esquina.png` permite revisar ambos cuerpos en conjunto. Para repetir sólo la construcción y los controles geométricos, omitir `--render`. [Script de Blender](../scripts/blender-c29.py)

## Entrada táctil de C29

El enlace «3D detallado» lleva C29 y el ID del edificio seleccionado. `C3-10` empieza frente al norte del 52 con rumbo de modelo 167.11°. `C3-11` empieza frente al oeste del 53 con rumbo de modelo 72.37°. El visor busca un punto de paso libre y permite volver al mismo edificio en la vista ligera. Ambas posiciones son cámaras de inspección de la escena.

## Resultados históricos de la entrega original

| Comprobación | Resultado del candidato |
|---|---|
| Blender 4.3.2 y patio del 52 | Los cinco rayos verticales atravesaron la abertura. La intersección numérica de los triángulos de cubierta con el polígono del patio fue de 0.00006 m², dentro de la tolerancia de 0.001 m². |
| Alturas geométricas | Cubierta superior del 52 a 4.85 m y coronación del pretil a 5.06 m. Cubierta superior del 53 a 4.05 m. Son cotas de las mallas en la escena. |
| Fábrica y colisiones | Dos frentes de calle por unidad. Dos vanos alcanzados por rayos en el 52 y ningún vano atribuido en el 53. El recorrido conserva 128 cajas de colisión propias en el 52 y 57 en el 53. La unión de las cajas del 52 deja libres los 34.2381 m² de patio. |
| Visor móvil | El navegador obtuvo el binario por HTTP 200. Con pantalla de 440 × 956 píxeles CSS, los cinco barrotes y tres travesaños del 52 conservaron 33 triángulos en total. Cada elemento ocupó entre 25 y 218 píxeles en el raster nativo. En el encuadre ortográfico oeste del 53, los dos triángulos del paño ocuparon 43 500 píxeles nativos. |
| Tamaño y vecinos | Binario de 1 133 120 bytes y 381 413 bytes con gzip. Los límites vigentes eran 1 143 500 y 383 250 bytes, respectivamente. El cotejo por propietario de la escena identificó 2 204 mallas y 20 249 cajas de colisión ajenas idénticas a la base. |

La versión del binario servido es `6e6dd97fbd03`. Se sirvieron 56 656 triángulos. Las capturas a 440 × 956 y el registro por elemento se entregan en `pruebas/movil/`, y los resultados de Blender, en `pruebas/blender/`. Las cámaras peatonales de Blender y los encuadres ortográficos del visor ligero tienen proyecciones distintas. El conteo móvil proviene del raster del visor con el mismo estado de cámara.
