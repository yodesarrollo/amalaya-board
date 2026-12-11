# C17 · cuadra 32 · edificio 118 · modelado con aérea y fábrica de fachadas

## Verificación del 10 de diciembre de 2026 · M8-53, Ola 5

**Cuadra 32/C17, Profesor Enrique Quijada / Felipe Salido.** Se cotejó el único edificio del inventario, **118/D3-18**, sobre `0835523d114b6c4b9576356f11a184b1d66b1cee` (PR #157). Las 880 caras del GLB de noviembre coinciden con las 880 caras actuales por posición Float32 y multiplicidad. Las cifras siguientes corresponden al mundo y al binario de diciembre.

### Evidencia arquitectónica

| Rasgo | Evidencia y alcance |
|---|---|
| Azotea clara y cuerpo alargado | La planta de la sección ocupa 55,55 m². En el mosaico Esri, la muestra interior de 599 píxeles tiene mediana RGB `#fcf7ec`. La planta histórica de inventario ocupa 73,96 m². |
| Borde oriental abierto | La muestra de 208 píxeles al oriente tiene mediana `#a69d86`. La proyección del modelo deja abierta esa franja rocosa. La cubierta angosta al norte queda fuera del inventario del 118. La posible medianera sigue siendo hipótesis. |
| Frentes poniente y norte | Se revisaron los 63 JPG panorámicos del directorio principal de `public/recorrido/`. Se proyectó el rumbo al 118 desde las 39 posiciones únicas indexadas y se examinaron los otros 24 JPG. La cámara más próxima, R-001/P09, queda a 176,13 m de la sección y mira hacia el 118 a través de otra fachada. Ninguna toma permite atribuirle vanos o herrería. |

El recorte `ajuste-visual/C17.jpg` y `calco/referencia.webp` proceden de la misma aérea, con muestreo local de 0,2607 × 0,2601 m/píxel. Las mediciones del modelo usan coordenadas locales. La tolerancia visual de la sección sigue siendo ±0,5 m. Las tres ventanas y la puerta al poniente, la ventana norte, el pretil, las rejas y los acabados son tipológicos. La altura de cuerpo sigue estimada en 4,0 ±0,7 m.

[Comparativa de aérea, trazo de sección y planta de Blender en la misma ventana de 22 × 22 m](../public/levantamiento/evidence/C17/20261210-m8-53/planta.jpg).

### Encaje y geometría

| Control | Resultado en el modelo |
|---|---|
| Manzana INEGI `2603000013371061` | Se proyectaron en XZ los 880 triángulos del 118, incluidas las caras verticales y los salientes. Toda la envolvente queda contenida en la manzana, a un mínimo de 1,276 m de su perímetro. Volumen fuera del prisma de la manzana: 0 m³. INEGI aporta aquí el límite de manzana. El expediente carece de deslinde predial individual. |
| Banqueta abierta | Tres tiras, 168 triángulos. Mínimo horizontal desde la sección de cuerpo: **0,309 m**. Mínimo incluyendo salientes: **0,191 m**. La distancia se mide entre las proyecciones completas de las mallas. El ancho libre de paso en sitio queda sin medir. |
| Solapes externos | **0 solapes volumétricos** con la banqueta y con el contexto revisado. La proyección del 118 con detalles suma 57,626 m². Contra los otros 7.072 triángulos del recorte hay separación horizontal positiva de al menos 1,276 m. La unidad consta de un solo cuerpo independiente. |
| Superposición de huellas | 0 contactos con las 46 huellas OSM distintas de los cuatro archivos de datos de ambos visores. La más próxima es la vía 664499024 a 206,797 m de la malla completa. Se cotejaron también 12 edificios vecinos con malla. El más cercano, D3-17, queda a 9,214 m. |
| Escena Blender 4.3.2 | 880 triángulos del edificio, 168 de banqueta y 7.072 de contexto, **8.120 en total**. Los 880 del propietario coinciden por posición y material con el recorrido fusionado. Seis cámaras históricas, una planta ortográfica norte arriba y dos cámaras ortográficas para contraste móvil. |

### Vista ligera y margen de carga

Se ejecutaron en la base y en la candidata `pruebas-fabrica.mjs`, `pruebas-lod-ligero.mjs` y `pruebas-vista-ligera.mjs`. Fábrica verificó una sección, una cara clasificada a calle, cinco vanos alcanzados por cinco rayos exteriores y 62 cajas de colisión propias. Estas cajas implementan la navegación de un edificio. El ensayo de solapes externos usa la malla y se informa arriba.

El 118 conserva **72 triángulos propios en el binario ligero**. De ellos, 18 corresponden a la sustitución de muros y vanos. Los 60 citados en noviembre expresan el incremento neto del binario global frente a su base de entonces. En un raster de profundidad a 440 × 956 se comprobaron, de manera individual, cuatro paneles al poniente y uno al norte, con **1.530 a 1.980 píxeles visibles por vano**. Los marcos y las barras de la malla detallada se simplifican a paneles en el ligero. Las cámaras móviles de Blender permiten ver esa diferencia con el mismo encuadre.

[Comparativa de los frentes poniente y norte a 440 × 956](../public/levantamiento/evidence/C17/20261210-m8-53/frentes-440x956.jpg).

| Binario global · Node v24.22.3 | Resultado | Techo exclusivo | Crecimiento que aún admite |
|---|---:|---:|---:|
| Triángulos totales | 57.681 | | |
| Bytes | 1.153.620 | 1.154.000 | 379 B |
| Bytes gzip | 386.543 | 387.000 | **456 B** |

La diferencia aritmética al techo gzip es 457 B. La prueba exige un valor estrictamente inferior. La regeneración reprodujo los bytes de la base. SHA-256 del binario: `b985bc8c8c9ac8a3a8c593e74a26176132671ccee1b742d9fdb726bb0b33a93c`.

### Entrada al recorrido

Desde «3D detallado» en C17, la revisión base enviaba al visitante a R-001 en vuelo. El enlace de la candidata especifica `cuadra=C17&edificio=D3-18&movement=walk&clean=1&embed=1`. Toma como ancla la cámara virtual frontal de noviembre sobre Profesor Enrique Quijada (29.0743520, −110.9537439), con rumbo 81,6°. La ficha indica que la fachada y la altura son estimadas. La prueba de navegación sitúa al visitante sin desplazamiento inicial y verifica un metro en cada uno de cuatro sentidos, con regreso al ancla, contra 20.585 colisionadores del mundo.

En Chromium 158 a 440 × 956 se probaron por separado la cabecera de la ficha de cuadra, sin seleccionar edificio, y el enlace secundario de la ficha individual. En ambos casos, el clic abrió en la misma pestaña la entrada del 118 con el HUD «CAMINAR · E 082°». Desde la ficha de cuadra, los controles táctiles recorrieron 1,70 m hacia delante y 1,72 m de vuelta. «Atrás» recuperó C17. Desde la ficha de edificio, se avanzaron 1,89 m y se retrocedieron 0,86 m. «Volver a la ficha de 118» recuperó C17/D3-18. Ambos recorridos finalizaron sin errores JavaScript. Se usó un servidor local, SwiftShader y emulación táctil con DPR 1.

[Registro de verificación de diciembre](../public/levantamiento/evidence/C17/20261210-m8-53/verificacion.json).

### Reproducir y completar la evidencia

Desde la raíz del repositorio, con las dependencias del proyecto, Blender 4.3.2 y Python 3 con Shapely 2.1.2:

```sh
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
node scripts/pruebas-entrada-c17.mjs
blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/blender-c17.py -- --salida /tmp/m8-53-blender
```

El ZIP del Alfil contiene los registros completos, scripts para repetir los cotejos, escena, renders y comparativas. Para sustituir la fachada tipológica hacen falta dos tomas de Profesor Enrique Quijada. La frontal al rumbo 81,6° debe documentar acceso, vanos, herrería y escala de altura. La oblicua desde 29.0744746, −110.9537480 al rumbo 152,2° debe mostrar el vano norte y la unión con el vecino. La producción queda identificada por commit y árbol para dictamen de la Reina e integración de Sol.

## Antecedentes de noviembre

Cierre del 10 de noviembre de 2026. Versión aceptable a la realidad según la única foto disponible, la aérea; mismo ciclo que [C14](C14-MODELADO.md) y [C09](C09-MODELADO.md) con la [fábrica de fachadas](FABRICA-FACHADAS.md). Medidas visuales, no métricas.

## Criterio del propietario

Alejandro Puebla (10-nov-2026, 18:36 HMO): «más que genérico, una versión aceptable a la realidad según las fotos». Para C17 no hay foto de calle en el repositorio: se modela lo que muestra la aérea y la fachada se estima por tipología, declarándolo en el registro.

## Fuentes

- Aérea Esri World Imagery, zoom 19, mosaico `calco/referencia.webp` (georreferenciado; 0.26 m/píxel) y recorte `ajuste-visual/C17.jpg`.
- Registro de inventario `evidence/D3-18/20261006-01-cierre.json` («Enrique Quijada · cuerpo oriental de borde sur», planta ±3 m).
- Banqueta de C17 (`ajuste-visual/cuadras.json`): tres tiras abiertas, sin anillo interior. La revisión de octubre describe una manzana irregular junto al cerro, con el oriente como colindancia natural y no como calle.

## Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 118/D3-18, único registro de C17, en la punta norte de la manzana, con la cara poniente sobre Profesor Enrique Quijada. Sólo aérea; sin foto de calle. |
| 2. Forma | La planta de inventario cubría al oriente una franja de terreno rocoso (oscura, mediana #a69d86) de hasta 2.6 m de ancho en el extremo sur. El cuerpo de azotea blanca se traza como una sección a ±0.5 m (55.6 m², frente a 74.0 m² del inventario) y la franja queda abierta; la planta de inventario se conserva como registro. Sin patios ni alberca. |
| 3. Altura | Tipológica: 4.0 m ±0.7 (el inventario no lo registra como cuerpo bajo). En esta aérea el sol viene del este: la banda oscura al poniente es calle y sombra, no una medida. |
| 4. Fachada | Casa de un nivel en la cara poniente, a la calle (cuatro módulos, puerta central), y en la norte, a 3.1 m en promedio de la banqueta (una ventana). Oriente, hacia el terreno, y sur, hacia el interior de la manzana, sin vanos. Cinco vanos. |
| 5. Material y azotea | Techo blanco (mediana #fcf7ec; color del modelo #e6e2d6, el de las azoteas blancas de C09 y C14); pretil; color de muro estimado. Sin tinacos ni equipos visibles: la mancha más oscura del techo tiene luminancia 210, frente a una mediana de 245. |
| 6. Conjunto y ligero | Vecinos idénticos (firmas por edificio); cinco vanos alcanzados desde fuera; colisiones a la altura de la sección (4.05 m); LOD en la vista ligera. |

Ficha con fuentes, mediciones, límites y hashes: [ficha.json](../public/levantamiento/evidence/C17/20261110-modelado/ficha.json). Archivo 3D descargable: [118-D3-18.glb](../public/levantamiento/evidence/C17/20261110-modelado/118-D3-18.glb).

## Caras a la calle en una banqueta abierta

`frentes-calle-lib.mjs` marca como calle sólo la arista poniente, tanto con las tiras de banqueta como línea de fachada (0.54 m, 6.1°) como con el límite de la manzana (1.62 m). La norte queda a 3.1 m de la banqueta y recibe fachada por la regla de menos de 4 m; oriente y sur quedan a más de 4 m.

La banqueta de C17 no tiene anillo interior (la de C18 tampoco). Por decisión del propietario (10-nov-2026), C17 no editó pruebas compartidas y esperó el arreglo de C18 (PR #129): `lineaDeFachada` toma las tiras como línea de fachada y `loteDeCuadra` la manzana INEGI como lote. Con él, `pruebas-fabrica.mjs` pasa con 118: una sección, una cara a la calle, cinco vanos alcanzados desde fuera y 62 colisiones a la altura de la sección.

## Vista ligera

Sobre main con C15, C19, C16, C18 y C08: 955,600 bytes / 319,430 gzip y 47,780 triángulos (antes 954,400 / 319,037 y 47,720). El 118 agrega 60 triángulos; la vista queda dentro del techo de 1 MB / 325 KB.

## Límites

- Sin foto de calle: vanos, puerta, color de muro y altura son tipológicos, no observados.
- Contorno a ±0.5 m sobre una aérea de 0.26 m/píxel; sin medición en sitio.
- Al norte, sobre la misma banqueta, la aérea muestra otra cubierta blanca angosta fuera del inventario de 139. Se mantiene fuera del conteo, como en C14.
- La cara norte puede colindar en su mitad poniente con esa cubierta; la ventana tipológica queda centrada (±0.5 m).
- El terreno del cerro no está modelado; el suelo gris de las vistas de Blender es un fondo de render.

## Siguiente paso de evidencia

Con una toma de calle de Profesor Enrique Quijada (Hermes, Codex o un recorrido a pie) se sustituyen los vanos tipológicos por los reales sin tocar el volumen.

## Comandos

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
python3 public/levantamiento/evidence/C17/20261110-modelado/medir-aerea.py /tmp/aerea-trazo.jpg
node scripts/exportar-escena-c08.mjs /tmp/escena-c17.json C17 --names
python3 scripts/renderizar-evidencia-paramento.py /tmp/escena-c17.json /tmp/vistas-c17 public/levantamiento/evidence/C17/20261110-modelado/camaras.json
python3 herramientas/blender/render-revision.py /tmp/escena-c17.json public/levantamiento/evidence/C17/20261110-modelado/camaras.json /tmp/blender-c17 --glb /tmp/118-D3-18.glb --poligono "97.9,188.9;103.5,188.4;103.4,199.9;99.7,201.0"
```
