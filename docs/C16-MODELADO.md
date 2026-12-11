# C16 · cuadra 31 · edificios 116–117 · modelado con aérea y fábrica de fachadas

## Auditoría de diciembre · M8-52

Ola 5, cuadra 31/C16. Se revisaron 116/D3-16 y 117/D3-17 sobre `0835523d114b6c4b9576356f11a184b1d66b1cee` (PR #157). La comparación usa el modelo que construye el recorrido, el binario que entrega la ficha ligera y la manzana INEGI `2603000013371010`.

### Encaje en planta y patio

| Medición digital | 116 · D3-16 | 117 · D3-17 |
|---|---:|---:|
| Triángulos de las mallas detalladas del edificio, con accesorios | 1,804 | 1,336 |
| Del cuerpo principal más próximo a la banqueta | 0.558 m | 0.318 m |
| De cualquier pieza, incluidos salientes, a la banqueta modelada | 0.448 m | 0.187 m |
| De cualquier pieza al límite exterior INEGI | 1.547 m | 1.287 m |
| Superficie proyectada fuera de la manzana / sobre la banqueta | 0 / 0 m² | 0 / 0 m² |

Entre las dos unidades hay **0.733 m** de separación mínima en planta. Al proyectar todos sus triángulos sobre el plano horizontal, la intersección queda vacía. Por tanto el volumen común es **0 m³**. La cubierta norte y el cuerpo medio del 117 comparten un borde de 7.60 m, con 0 m² de superficie común entre sus plantas. INEGI dibuja la manzana completa. Estas distancias corresponden a coordenadas del modelo, con trazados por aérea de ±1 m y una planta de inventario con incertidumbre de ±3 m.

El patio del 116 abarca **25.630 m²**. La proyección de todas las caras por encima del piso, desde la cota +0.10 m, conserva la abertura al cielo. El centro también está libre de colisión a +1.50 m. En los bordes, las cajas rectangulares de navegación ocupan **0.896 m²** del patio a esa altura. Esta precisión acota la frase «patio sin colisión» del cierre histórico.

### Qué acredita cada fuente

| Unidad | Observado en la aérea | Estimado en el modelo | Hipótesis |
|---|---|---|---|
| 116 · D3-16 | Cubierta clara, patio con vegetación, dos objetos oscuros y tres pequeños grises. | Contorno del patio ±1 m. Nueve vanos tipológicos en Garmendia y la cara visible desde Felipe Salido. Altura 4.0 ±0.7 m. | Dos objetos se representan como tinacos y tres como ventilas. |
| 117 · D3-17 | Cubierta blanca en L, cuerpo beige, losa gris y cinco objetos oscuros. Vegetación al poniente y al sureste. | Tres plantas trazadas a ±1 m. Cinco vanos tipológicos hacia Enrique Quijada y Felipe Salido. Altura 4.0 ±0.7 m. | Los cinco objetos se representan como tinacos. La zona bajo las copas queda indeterminada. |

Se contrastaron el mosaico georreferenciado, el recorte C16 y el archivo local de recorrido. De las 63 panorámicas JPG, 39 tienen posición identificable en los índices; las otras 24 carecen de ese enlace y de GPS en EXIF. Entre las cámaras identificadas, las más cercanas a cada unidad fueron R-001/P07 (162.7 m al 116) y R-001/P09 (163.9 m al 117). Las vistas revisadas no permiten atribuir detalles de fachada. Las imágenes a nivel de calle de la escena son cámaras virtuales de revisión. Las dos fichas visibles distinguen lo observado, las medidas estimadas y la función hipotética de los equipos.

### Escena de Blender

La escena reabierta en Blender 4.3.2 tiene **10 cámaras y 10,000 triángulos**. De estos, 3,140 corresponden a los dos edificios, 18 a la banqueta y 6,842 al contexto. Las siete cámaras históricas mantienen su pose; las tres ortográficas con el norte arriba cubren el conjunto y cada edificio. Las mallas se extraen del constructor del mundo con sus transformaciones y propietario. La escena conserva también las geometrías de contexto necesarias para revisar oclusiones.

### Visor, rendimiento y procedencia

La ficha de 116 abre la cámara de Garmendia (80°), la de 117 abre Enrique Quijada (282°) y la ficha de cuadra abre Felipe Salido (186°). El enlace «3D detallado» conserva la clave de C16 y, al elegir un edificio, su identificador exacto. Antes, C16 heredaba la entrada general. Las dos fichas se abrieron en Chromium a 440 × 956. Se verificaron ambas claves, las leyendas y el hash de los bytes servidos. [Ficha 116](../public/levantamiento/evidence/C16/20261210-modelado/D3-16-ligero.jpg) · [Ficha 117](../public/levantamiento/evidence/C16/20261210-modelado/D3-17-ligero.jpg) · [Recibo de las dos fichas](../public/levantamiento/evidence/C16/20261210-modelado/fichas-ligeras.json).

| Prueba | Resultado |
|---|---|
| Fábrica · 88 edificios | En 116, 9 de 9 vanos alcanzados por rayos desde la calle. En 117, 5 de 5. |
| LOD · 94 edificios con LOD | El binario retiene 223 triángulos para 116 y 240 para 117. Muros y paneles de vano suman 48 y 46, respectivamente. |
| Vista ligera · binario completo | 1,153,620 bytes, con techo estricto de 1,154,000. Gzip 386,543 bytes, con techo estricto de 387,000. El crecimiento admisible es 379 bytes crudos o 456 bytes gzip, cada uno dentro de su límite. |
| Patio en la vista ligera | Sobre los 25.630 m² declarados hay 0 m² cubiertos desde +1 m en la capa del mundo actual. |
| Equivalencia de geometría | Las 3,140 caras detalladas coinciden con el recorrido fusionado por vértices, orientación, material y multiplicidad. Binario ligero idéntico byte por byte al de la base. |
| OSM | Cero cruces de área entre las plantas de C16 y las huellas de las dos fuentes OSM del visor, con copias servidas comprobadas. La huella de contexto más próxima queda a 186.663 m. |
| Acceso con colisión | Los tres arranques quedan libres y se puede caminar un metro a ambos lados de cada punto en la prueba de navegación. |

La comparación completa del presupuesto desglosa las categorías de triángulos y el área de patio cubierta en el binario. [Recibo de vista ligera](../public/levantamiento/evidence/C16/20261210-modelado/vista-ligera.json).

La clasificación de equipos cambió en las fichas. La comparación de los dos módulos contra la base confirma que se conservaron sus parámetros físicos, incluidos el hueco y la superficie del patio de 116, las tres secciones de 117 y los catorce vanos.

### Calidad de entrega

Los **62 comandos de la suite del proyecto** terminaron con código cero, incluido el nuevo control de las tres entradas. El verificador de publicación pasó sobre el árbol del visor candidato. Se compararon dos compilaciones de producción de Vite 5.4.21 y coincidieron los **2,037 archivos** por SHA-256. Para controlar la memoria se limitaron a cuatro las operaciones de archivo simultáneas de Rollup. Estos resultados son locales. El ZIP conserva comandos, códigos de salida y registros de las repeticiones.

Desde cada ficha se abrió el visor completo en WebKitGTK 2.54.3 con una ventana de **440 × 956**, el mismo JavaScript servido y sus colisionadores. En 116 se vio la fachada de Garmendia a 80° y el desplazamiento lateral fue de aproximadamente 0.72 m. En 117 se vio la fachada de Profesor Enrique Quijada a 282° y el desplazamiento fue de aproximadamente 0.17 m. La tecla D accionó el movimiento y WebGL conservó el contexto en ambas secuencias. Las cuatro capturas y el recibo se incluyen en `evidencia/visor/alternativo/` del ZIP.

Chromium 158 mostró las dos fichas ligeras, sus leyendas y sus enlaces correctos. En una revisión previa del visor llegó a caminar 4.01 m desde 116 y perdió WebGL al capturar. En la revisión final llegó al enlace de 117, pero terminó antes de validar el primer fotograma del mundo completo. La secuencia estable de fachada y caminata corresponde a WebKitGTK de escritorio con viewport móvil. La comprobación en un iPhone físico queda pendiente.

### Archivos y reproducción

Las láminas muestran la misma extensión en foto y modelo, las panorámicas orientadas hacia la cuadra y el antes/después del modelo con cámara fija. [Foto, trazo y modelo](../public/levantamiento/evidence/C16/20261210-modelado/planta-foto-trazo-modelo.jpg) · [Cobertura a nivel de calle](../public/levantamiento/evidence/C16/20261210-modelado/cobertura-calle.jpg) · [Tres frentes en noviembre y diciembre](../public/levantamiento/evidence/C16/20261210-modelado/fachadas-noviembre-diciembre.jpg).

Las mediciones se pueden consultar por edificio o reproducir desde la raíz del repositorio. Se requiere el entorno Node del proyecto, Blender 4.3.2 y un intérprete Python con Shapely 2. [Geometría](../public/levantamiento/evidence/C16/20261210-modelado/geometria.json) · [Escena reabierta](../public/levantamiento/evidence/C16/20261210-modelado/escena.json) · [Índice de fuentes](../public/levantamiento/evidence/C16/20261210-modelado/fuentes.json) · [Cruces OSM](../public/levantamiento/evidence/C16/20261210-modelado/huellas-osm.json).

```sh
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
node scripts/pruebas-c16-entrada.mjs
node --max-old-space-size=384 --max-semi-space-size=8 scripts/exportar-mallas-c16.mjs /tmp/mallas-c16.json --comprobar-recorrido
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/blender-c16.py -- --salida /tmp/c16 --mallas /tmp/mallas-c16.json --python python3
```

La entrega del Alfil queda identificada en el bundle incremental. El dictamen P1–P6a y el recibo de integración y publicación corresponden a las etapas siguientes de Ola 5.

## Antecedente del 10 de noviembre de 2026

Cierre del 10 de noviembre de 2026. Versión aceptable a la realidad según la única foto disponible, la aérea; mismo ciclo que [C14](C14-MODELADO.md) y [C09](C09-MODELADO.md) con la [fábrica de fachadas](FABRICA-FACHADAS.md). Medidas visuales, no métricas. Se trabajó en paralelo con C15 y C19, sólo con archivos propios.

## Fuentes

- Aérea Esri World Imagery z19, mosaico `calco/referencia.webp` (georreferenciado, 0.26 m/píxel), y recorte `ajuste-visual/C16.jpg`. No hay foto de calle de C16 en el repositorio.
- Plantas de inventario `evidence/D3-16/20261006-01-cierre.json` («casa de patio») y `evidence/D3-17/20261006-01-cierre.json` («cuerpo occidental»), ±3 m.
- Banqueta de C16 (`ajuste-visual/cuadras.json`): línea de fachada para detectar las caras a la calle.

## Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 116/D3-16 esquina Garmendia–Felipe Salido; 117/D3-17 hacia la esquina Felipe Salido–Enrique Quijada. Sólo aérea; sin foto de calle. |
| 2. Forma | 116 conserva su planta de inventario; su patio con vegetación se traza a ±1 m sobre la aérea (el hueco de inventario quedaba corrido) y lleva piso verde medido. 117 pasa de un contorno que cubría árboles al poniente y una copa al sureste a tres secciones trazadas a ±1 m: azotea blanca en L, cuerpo beige y losa gris. Árboles y patios quedan abiertos. |
| 3. Alturas | Tipológicas: 4.0 m en todos los cuerpos (mediana de los frentes de un nivel del centro con Street View); el inventario no registra cuerpo bajo. Antes, 6.2 m provisionales. ±0.7 m. |
| 4. Fachada | Casa de un nivel en las caras a la calle y en las que quedan a menos de 4 m de la banqueta: 116 en Garmendia y en su cara norte, visible desde Felipe Salido; 117 en Enrique Quijada y en la cara norte de la azotea. 14 vanos. Caras interiores lisas. |
| 5. Material y azotea | Color de techo mediano medido por cuerpo (blancos, beige #ccc6b2, losa gris #c1c9bf); color de muro estimado; pretiles; 7 tinacos y 3 equipos pequeños en las posiciones vistas. |
| 6. Conjunto y ligero | Vecinos idénticos (firmas por edificio); vanos alcanzados desde la calle; patio sin colisión; secciones dentro del lote y sin enciman; vista ligera con LOD. |

Ficha con fuentes, mediciones, límites y hashes: [ficha.json](../public/levantamiento/evidence/C16/20261110-modelado/ficha.json). Archivo 3D descargable: [C16-116-117.glb](../public/levantamiento/evidence/C16/20261110-modelado/C16-116-117.glb).

## Vista ligera

Con C16, ya con C15 y C19, queda en 924,060 bytes / 305,831 gzip (46,203 triángulos), dentro del techo de 1 MB / 325 KB.

## Límites

- Sin foto de calle: vanos, puertas, colores de muro y alturas son tipológicos.
- La planta de inventario de 116 queda unos 2.5 m al sur del borde norte de la cubierta; su cara norte se trata como visible desde Felipe Salido (4.8 m de la banqueta).
- La franja tostada al poniente de 116 no se separa como cuerpo propio; la losa gris de 117 se lee como cubierta, igual que en el inventario.
- El resto de la manzana (cubiertas al sur) queda fuera del conteo de 139, igual que en el inventario de octubre.
- En esta aérea el sol viene del este: las bandas oscuras sobre Felipe Salido y Garmendia son asfalto o sombra al poniente y no se usan como medida.

## Comandos

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/exportar-escena-c08.mjs /tmp/escena-c16.json C16 --names
python3 scripts/renderizar-evidencia-paramento.py /tmp/escena-c16.json /tmp/vistas-tablero-c16 public/levantamiento/evidence/C16/20261110-modelado/camaras.json
python3 herramientas/blender/render-revision.py /tmp/escena-c16.json public/levantamiento/evidence/C16/20261110-modelado/camaras.json /tmp/vistas-c16 --glb /tmp/C16-116-117.glb --poligono "61.0,176.4;73.0,178.5;84.0,176.6;89.1,176.6;90.4,183.8;89.0,184.0;88.4,188.4;86.8,191.5;82.6,192.0;81.4,195.6;81.0,197.8;75.1,197.8;74.6,196.5;56.1,194.9;57.4,187.6"
```
