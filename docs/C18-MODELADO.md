# C18 · Cuadra 33 · Pie del cerro · Edificios 119–139

## M8-54 R2 · Encuentro C18–C17

Sobre `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30` se incorporó R1 (`73179dd7598ee7e8968e6148d85ed76191aac47a`). La aérea Esri/Vantor z19 permite reconocer la cubierta blanca de 135/D3-11 en el giro de Felipe Salido. El registro visual justifica desplazar su planta 0.650 m al este y 0.600 m al norte dentro de la incertidumbre de inventario (±3 m). La traslación conserva la cubierta, los pretiles, la altura y los colores. Los cuatro vértices XZ de R2 son (100.597, 166.996), (105.029, 170.117), (101.901, 173.237) y (98.251, 170.117). [Aérea y proyecciones de R1 y R2](evidencia/C18-20261210-R2/135-encaje-C17-antes-despues.jpg).

| 135/D3-11 frente a C17 | Cruce R1 | Cruce R2 | Separación mínima R2 |
|---|---:|---:|---:|
| Planta | 0.233570 m² | 0 m² | 0.276095 m |
| Malla del recorrido con salientes | 0.329776 m² | 0 m² | 0.166095 m |
| Malla de `modelo-ligero.bin` | — | 0 m² | 0.194948 m |

El contorno visual de C17 coincide con la manzana INEGI `2603000013371061` en el mismo sistema XZ. La planta está dentro del contorno visual de C18. La manzana INEGI de C18 `2603000013371069` contiene 12.076264 m² de los 21.150749 m² de planta. Los 9.074485 m² restantes corresponden a la diferencia entre el contorno de la cuadra y el límite estadístico y quedan fuera de la manzana C17. La ubicación y la escala de la aérea sustentan el encaje en el modelo.

El cruce proyecta todas las caras exportadas por `scripts/exportar-mallas-c18.mjs` y las caras decodificadas a 5 cm de `modelo-ligero.bin`. Los 672 pares de edificio y cuadra ajena tienen 0 m² de cruce en planta y en ambas mallas. Los 210 pares internos mantienen separación positiva. [Matriz de cruces](evidencia/C18-20261210-R2/cruces-cuadras.csv).

Las otras 20 unidades conservan sus geometrías y colisionadores de R1. El paño norte de 124/C3-09 conserva sus dos ventanas, acceso, reja y visera vistos en R-001/P14. Sus dos patios de 30.80 m² y 13.32 m² quedan abiertos en ambos modelos. El relieve corregido bajo 136/D3-12 conserva 0.050 m de separación mínima garantizada. [Cotejo geométrico R1–R2](evidencia/C18-20261210-R2/cotejo-r1-r2.json).

## Antecedente R1 · Verificación del 10 de diciembre de 2026

Revisión técnica sobre `0835523d114b6c4b9576356f11a184b1d66b1cee`. El acta de noviembre se conserva como antecedente. Esta revisión corresponde al candidato del Alfil para dictamen de la Ola 5. Las mediciones usan metros del modelo y la huella dibujada en cada revisión.

### Huellas, terreno y banqueta

Se midieron los 210 pares sobre la proyección horizontal de todas las caras transformadas al mundo, incluidas las caras verticales. Todos tienen distancia positiva. El mínimo es **0.091171 m** entre 120/C3-05 y 121/C3-06. Los 21 edificios caben en el contorno visual de C18. Ocho plantas rebasan parcialmente el polígono estadístico INEGI `2603000013371069`. La planta del inventario y la geometría de noviembre tienen revisiones distintas.

| Unidad | En INEGI según inventario | En INEGI en la malla actual¹ | Planta a banqueta | Malla al borde visual del cerro |
|---|---:|---:|---:|---:|
| 119 / C3-04 | 76.4274% | 99.9803% | 0.250 m | 17.070 m |
| 126 / D3-02 | 84.2292% | 84.2292% | 0.887 m | 16.885 m |
| 128 / D3-04 | 78.9409% | 78.9409% | 0.120 m | 22.808 m |
| 133 / D3-09 | 68.9416% | 74.7029% | 0.120 m | 23.480 m |
| 135 / D3-11 | 36.4564% | 36.4564% | 0.120 m | 12.127 m |
| 136 / D3-12 | 100.0000% | 100.0000% | 2.648 m | 2.279 m |

¹ Se calcula el porcentaje con la planta fittedPlan del edificio. La cuarta columna mide la distancia al pavimento de las dos franjas abiertas de banqueta. La última mide las aristas 2–6 de C18-L01 al pie de la ladera. La superficie tridimensional del cerro se comprueba aparte.

**135/D3-11.** La planta mide 21.150749 m². Dentro de la manzana INEGI hay 7.710798 m². Fuera quedan 13.439951 m², de los cuales 0.233570 m² tocan la manzana vecina `2603000013371061`. El contorno visual contiene la huella completa. Su costado más próximo al cerro queda a 12.127082 m de ese borde dibujado. El frente de calle queda a 0.196265 m del límite visual. La aérea confirma una cubierta clara en el giro de Felipe Salido; la separación con la cubierta contigua conserva la incertidumbre del inventario (±3 m). Vértices XZ locales: (99.947, 167.596), (104.379, 170.717), (101.251, 173.837), (97.601, 170.717). [Comparativa aérea de 134 a 136](evidencia/C18-20261210/cubiertas-134-136.jpg).

**136/D3-12.** La caminata dibuja una malla de terreno con muestras Terrarium/INEGI en cuadrícula de 15 m, calibrada al punto de cima OSM. En la base, la superficie alcanzaba 2.862 m bajo la proyección del edificio, que empieza a 0.050 m de altura. La corrección local mantiene la huella de la casa y los datos de elevación de origen. En la proyección de su malla la cota máxima final es 0.000000 m y la separación vertical mínima garantizada es **0.050 m**. El modelo interpola la superficie hasta empatar con el cerro existente a 0.80 m de los muros. En el modelo base una cara del terreno corta material de la casa a lo largo de 9.013 m. Tras la corrección, 4,691 caras originales del cerro conservan sus vértices y nueve se subdividen. Las 1,776 comprobaciones de continuidad quedan bajo 0.0001 m. Las 21 unidades pasan la prueba frente al relieve y al suelo regional tanto con el DEM como con el relieve radial de respaldo. El nivel de desplante y la pendiente físicos requieren levantamiento. [Corte y render desde la misma cámara](evidencia/C18-20261210/136-comparacion-ladera.jpg).

**Banqueta abierta.** Dos franjas, sin anillo interior, suman 310.127 m². La distancia horizontal mínima desde las plantas es **0.120 m**; desde los colisionadores, **0.119993 m**. La proyección de 7 fachadas alcanza la banqueta. La marquesina de 124 aporta 0.045431 m² sobre esa proyección, entre cotas 2.251 y 2.549 m. La distancia horizontal a toda la malla es por tanto **0 m**. En los voladizos, las piezas están entre 1.00 y 2.60 m de altura, sobre un pavimento a 0.090 m. La distancia euclidiana mínima de toda la geometría al pavimento es **0.029992–0.029994 m**. El mínimo horizontal a calzada es 0.208997 m. [Mediciones por unidad y los 210 pares](evidencia/C18-20261210/encaje.json).

### Fotografía y alcance de la restitución

La revisión de `calco/referencia.webp`, `ajuste-visual/C18.jpg` y los 63 panoramas de `public/recorrido/` permitió localizar un frente parcial de **124/C3-09** en **R-001/P14**. La cámara está en 29.0760528, −110.9528858. La arista norte de 124 ocupa aproximadamente 208–223°. La foto muestra un paño azul, dos ventanas oscuras y una entrada intermedia con visera inclinada. El frente blanco vecino de 52/C3-10 y la esquina ayudan a ubicarlo. Sólo parte del paño dispone de visual directa según las huellas de inventario; la extensión, la separación de vanos y sus medidas son estimadas. Se conserva el acabado tipológico en las caras restantes. [Fotografía, antes y después desde P14 y vista frontal](evidencia/C18-20261210/124-foto-y-modelo.jpg).

Para las otras 20 unidades la revisión no confirmó una fachada atribuible. El índice permite ubicar 39 de los 63 panoramas mediante puntos o rutas. Los 24 restantes tienen ajuste de nivelación sin una posición verificable en esos índices. La observación desde P13 queda interceptada por C3-03 en el modelo. Las vistas de calle renderizadas se identifican como perspectivas del modelo.

En el binario final, la reja oriental de 124 conserva diez triángulos de barrotes y cuatro de travesaños. La visera conserva doce triángulos. La prueba frontal de visibilidad a 440 × 956 confirma sus píxeles; en la vista panorámica P14 el vecino C22 ocluye parte del paño.

Las siete láminas de cubiertas del ZIP muestran la aérea original, la misma ventana con la huella y la banqueta, y la malla ortográfica. Los dos patios de 124 siguen abiertos. La fábrica verifica 28 frentes de calle y 71 de 71 vanos mediante rayos sobre el modelo. El cambio de cuatro vanos tipológicos a tres en el paño norte de 124 explica la diferencia con los 72 del historial. Se conservan doce piezas visibles en cinco azoteas. Las fichas distinguen su posición observada, la forma representada y la hipótesis de uso como tinaco o calentador. Las alturas de las 21 casas son tipológicas (4.0 ± 0.7 m).

### Escena, acceso y carga móvil

Blender 4.3.2 reabrió la escena y contó **14,004 triángulos de edificio**, **34,417 triángulos con contexto** y **13 cámaras**. La correspondencia con el recorrido detallado se verificó como multiconjunto de triángulos por coordenadas Float32 y color. El visor ligero tiene **1,623 triángulos atribuibles a C18**. Estas tres cifras tienen denominadores distintos.

| Unidad | Detalle recorrible | Binario ligero | Aporte marginal al gzip global |
|---|---:|---:|---:|
| 119 / C3-04 | 1,944 | 193 | 1,606 B |
| 120 / C3-05 | 916 | 76 | 622 B |
| 121 / C3-06 | 696 | 56 | 445 B |
| 122 / C3-07 | 872 | 110 | 868 B |
| 123 / C3-08 | 848 | 112 | 862 B |
| 124 / C3-09 | 2,472 | 273 | 2,276 B |
| 125 / D3-01 | 660 | 81 | 692 B |
| 126 / D3-02 | 380 | 44 | 370 B |
| 127 / D3-03 | 380 | 44 | 364 B |
| 128 / D3-04 | 380 | 48 | 419 B |
| 129 / D3-05 | 380 | 44 | 377 B |
| 130 / D3-06 | 1,480 | 125 | 1,160 B |
| 131 / D3-07 | 120 | 34 | 246 B |
| 132 / D3-08 | 120 | 34 | 234 B |
| 133 / D3-09 | 460 | 51 | 405 B |
| 134 / D3-10 | 120 | 34 | 247 B |
| 135 / D3-11 | 380 | 44 | 350 B |
| 136 / D3-12 | 120 | 34 | 251 B |
| 137 / D3-13 | 424 | 57 | 474 B |
| 138 / D3-14 | 436 | 57 | 485 B |
| 139 / D3-15 | 416 | 72 | 621 B |

**Presupuesto global.** El binario completo servido mide **1,153,500 / 1,154,000 bytes**, con un margen de 500 bytes. Comprimido con gzip mide **386,559 / 387,000 bytes**, con **441 bytes libres**. C18 aporta 32,460 bytes crudos; gzip aislado ocupa 12,791 bytes. Al retirar las caras C18 del flujo global, el gzip se reduce en 12,528 bytes. Los marginales individuales dependen del diccionario de compresión y no se suman para obtener el del grupo. SHA-256 del binario: `3b1ed6fc106a93976e8610cbf0db790ce61ca1e17acdd381489cabba060a6ea8`. [Detalle por edificio, equipo y malla](evidencia/C18-20261210/aporte-ligero.json).

**Ficha → caminata.** Las 21 fichas conservan la clave de unidad al pulsar «3D detallado». Se comprobaron los 21 puntos de entrada en el eje de Sufragio Efectivo, Garmendia o Felipe Salido y los movimientos laterales con colisionadores del mundo. Para las cuatro casas interiores se entra desde la vía próxima; el rayo central de cada cámara alcanza primero la unidad seleccionada entre las 21, aunque puede haber oclusión parcial en la calle. La prueba táctil reproduce llegada y movimiento con Chromium, viewport CSS 440 × 956. 21 de 21 entradas llegaron a la unidad seleccionada y respondieron a movimiento lateral táctil (mínimo 0.355 m, desviación inicial máxima 0.006 m). Se contrastaron las 21 envolventes con 41 registros OSM del contexto y 14 de la plaza, incluidas sus copias servidas por el visor. Las 1,155 comparaciones descartan duplicados de edificio en esas dos capas.

### Estado y reproducción

Pasaron las pruebas canónicas de fábrica, LOD y vista ligera. La prueba de ficha, la de navegación y el verificador de publicación pasaron en el candidato. Vite completó la compilación de producción y se cotejaron nueve archivos de salida, incluidos el binario y el visor de caminata. El ZIP contiene los registros de ejecución.

El paquete incluye parche binario y bundle incremental con prerrequisito `0835523`, escena y cámaras, mediciones por edificio, comparativas y registros de prueba. Para repetir los cálculos desde la revisión, véase el procedimiento adjunto al ZIP. El dictamen independiente, la integración y la comprobación de publicación quedan pendientes en el circuito de la Ola 5.

## Antecedente conservado · 10 de noviembre de 2026

Cierre del 10 de noviembre de 2026. Versión aceptable a la realidad según la única foto disponible, la aérea; mismo ciclo que [C09](C09-MODELADO.md) y [C14](C14-MODELADO.md) con la [fábrica de fachadas](FABRICA-FACHADAS.md). Medidas visuales, no métricas.

### Criterio y fuentes

Alejandro Puebla (10-nov-2026): «más que genérico, una versión aceptable a la realidad según las fotos». No hay foto de calle de C18 en el repositorio (`evidence/`, `public/recorrido/` ni `HEIGHT_REVIEWS` de `paramento-data.js`): se modela lo que muestra la aérea Esri z19 (`calco/referencia.webp`, recorte `ajuste-visual/C18.jpg`) y las fachadas se estiman por tipología, declarándolo en cada ficha (`hypothesis`). Calles: Sufragio Efectivo, Garmendia, Felipe Salido y Profesor Enrique Quijada; el inventario llama Abasolo a la calle oriente de 124/C3-09.

### Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 119/C3-04 esquina Sufragio–Garmendia; 120–123/C3-05…C3-08 frente de Sufragio; 124/C3-09 esquina Sufragio–Abasolo; 125–129/D3-01…D3-05 Garmendia; 130/D3-06 esquina Garmendia–Felipe Salido; 131/D3-07, 132/D3-08 y 134/D3-10 interiores al pie del cerro; 133/D3-09 y 135–139/D3-11…D3-15 Felipe Salido (136/D3-12 en la ladera, detrás de 137). Sólo aérea. |
| 2. Forma | En el frente de Sufragio las plantas de inventario (±3 m) quedaban 3–4 m detrás de la banqueta y cubrían el arbolado del fondo: 119–124 se retrazan a ±1 m sobre las azoteas, con la fachada 0.25 m dentro de la banqueta. 119 es una L con jardín al poniente; el patio de inventario caía sobre su cubierta y se retira. 120 rodea un patio con plantas abierto al sur; 123 deja abierto un terreno gris sin techar; 124 une el cuerpo de esquina y el cuerpo sur con dos patios abiertos y deja abierta la franja arbolada. 125/D3-01 se retraza sobre su azotea en cuña, unos 5 m detrás de la banqueta (la de inventario caía sobre el arbolado). Las otras 14 conservan su planta de inventario. |
| 3. Alturas | Tipológicas: 4.0 m en los 21 (ninguno registrado como cuerpo bajo en el inventario); ±0.7 m. En esta aérea el sol viene del este: las bandas oscuras al norte son asfalto y las del poniente, junto a Garmendia, son sombra o arbolado; no se usan como medida. |
| 4. Fachada | Casa de un nivel en las caras a la calle y en las que quedan a menos de 4 m de la banqueta, más las caras visibles detrás de jardines (ala sur de 119, poniente de 125). Muro ciego en ocho retornos cortos a la calle (130, 133, 137, 138, 139). 131, 132, 134 y 136 sin vanos: ninguna cara a menos de 4 m. 72 vanos. |
| 5. Material y azotea | Color de techo mediano medido en la aérea por edificio (blancos con tope `#e8`; donde el árbol o la sombra tapan casi toda la planta, color de lo visible); color de muro estimado; pretiles; 10 tinacos y 2 calentadores solares en posiciones vistas. Superficie mate. |
| 6. Conjunto y ligero | Vecinos idénticos (firmas por edificio); 72 vanos alcanzados desde la calle; patios de 124 sin colisión; sin encime con banquetas, calzada ni otros edificios; LOD en la vista ligera; mismas cámaras antes y después, vistas de Blender y GLB de la cuadra. |

Ficha con fuentes, mediciones, límites y hashes: [ficha.json](../public/levantamiento/evidence/C18/20261110-modelado/ficha.json). Trazo sobre la aérea: [aerea-trazo.jpg](../public/levantamiento/evidence/C18/20261110-modelado/aerea-trazo.jpg). Archivo 3D: [C18-119-139.glb](../public/levantamiento/evidence/C18/20261110-modelado/C18-119-139.glb).

### Terreno: pendiente

C18 es la franja al pie del cerro: el terreno sube hacia el cerro y a lo largo de Felipe Salido hacia el sureste. La pendiente se anota como pendiente, sin medir: la aérea no da cotas. Los 21 edificios quedan sobre el nivel actual del suelo del mundo; no se inventan terrazas, taludes ni escalonamientos. Cada ficha lo registra en `hypothesis.terrain`.

### Banqueta abierta

La banqueta de C18 es una franja abierta, sin anillo interior (igual que la de C17 y otras doce cuadras). `lineaDeFachada` de `scripts/frentes-calle-lib.mjs` sólo leía anillos interiores, así que `pruebas-fabrica` fallaba en cualquier edificio de C18 o C17; el chat de C17 dejó su integración para después de este arreglo. Cambio mínimo y compatible:

- `lineaDeFachada`: si la banqueta no tiene anillo interior, el contorno de las franjas hace de línea de fachada (el lado de la guarnición queda más lejos de los lotes).
- `loteDeCuadra` (nueva): lote para revisar secciones; el mayor anillo interior, como antes, o, con banqueta abierta, el límite de manzana INEGI de `cuadras.json` (límite de inventario, no guarnición medida). `pruebas-fabrica.mjs` sólo cambia esa línea.

Las cuadras con anillo interior no cambian. Con el arreglo, la rama de C17 (118/D3-18, una sección) pasa `pruebas-fabrica`. C18 no usa secciones: plantas retrazadas (`points`) y patios (`holes`).

### Vista ligera

C18 suma 25,460 bytes y 11,693 en gzip a la vista ligera: sobre main@73f9658 pasa de 924,060 a 949,520 bytes y de 305,831 a 317,524 en gzip (47,476 triángulos), dentro del techo de 1 MB / 325 KB.

### Límites

- Sin foto de calle: vanos, puertas, colores de muro y alturas son tipológicos.
- Plantas retrazadas a ±1 m sobre la aérea en 119–125; las demás, de inventario a ±3 m. Los registros de inventario se conservan sin cambio.
- 126/D3-02, 129/D3-05, 131/D3-07, 132/D3-08, 133/D3-09 y 138/D3-14 quedan en buena parte bajo árboles o sombra en la aérea: se conserva su planta de inventario y el color de techo es el de lo visible.
- Las azoteas blancas al oriente de 127–129 están fuera del inventario y quedan fuera del conteo de 139, como en C14.
- Pendiente no medida; el suelo del modelo es el nivel actual del mundo.
- El suelo gris de las vistas de Blender es un fondo de render, no geometría del modelo.

### Comandos

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/exportar-escena-c08.mjs /tmp/escena-c18.json C18
python3 scripts/renderizar-evidencia-paramento.py /tmp/escena-c18.json /tmp/vistas-c18 public/levantamiento/evidence/C18/20261110-modelado/camaras.json
python3 herramientas/blender/render-revision.py /tmp/escena-c18.json public/levantamiento/evidence/C18/20261110-modelado/camaras-blender.json /tmp/blender-c18 --glb /tmp/C18-119-139.glb --poligono "$(cat public/levantamiento/evidence/C18/20261110-modelado/poligono-glb.txt)"
```
