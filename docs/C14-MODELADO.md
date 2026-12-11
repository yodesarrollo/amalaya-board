# C14 · cuadra 27 · edificios 90–94 · modelado con aérea y fábrica de fachadas

## M8-48 R3 · Revisión vigente

R3 adopta el límite del patio 2 validado en R2. La planta ajustada y la [ficha de 94/D2-20](../public/levantamiento/evidence/C14/20261210-m8-48-r3/ficha.json) registran el mismo anillo de **54,669 m²**. El patio 1 pasa a **122,190 m²** al retirar el cruce en el borde de 94-gris. En ambos visores quedan **0 m²** techados dentro de cada patio. Las dos cubiertas aéreas conservan su malla detallada y su silueta en la vista ligera. El ligero alinea cuatro vértices del borde a su retícula de 5 cm.

Las rejas y los remates de 90 y 91 quedan dentro del límite de banqueta. El vuelo frente al paño se limita a 8 cm. Se conservan 48 piezas en 16 ventanas representativas y los 46 paneles de vano. Las dimensiones describen el modelo digital. Los cinco edificios conservan los mismos 818 colisionadores.

«3D detallado» abre las cámaras virtuales de C14. El indicador del visor identifica la unidad activa y los controles de punto recorren las cinco cámaras locales. «Reiniciar» vuelve a la cámara C14 seleccionada. El enlace R-001 identifica el cambio a otro recorrido. C14 sigue sin panorama 360° atribuible en el expediente.

Base de integración `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30`. Las firmas de la geometría detallada y colisionadores de C22 y C23 coinciden con la base. También coinciden las 61,547 caras cuantizadas fuera de C14. El ZIP R3 documenta las pruebas del binario servido y de la navegación.

## Antecedentes de modelado

Cierre del 10 de noviembre de 2026. Versión aceptable a la realidad según lo que muestra la única foto disponible, la aérea. Medidas visuales, no métricas.

## Criterio del propietario

Alejandro Puebla (10-nov-2026, 18:36 HMO): «más que genérico, sea una versión aceptable a la realidad según las fotos, lo que muestre»; aprueba además el modelo ligero para celular. Para C14 no hay foto de calle en el repositorio y el levantamiento desde la nube no alcanza Street View: se modela lo que la aérea muestra y las fachadas se estiman por tipología, declarándolo en cada registro.

## Fuentes

- Aérea Esri World Imagery, zoom 19, mosaico `calco/referencia.webp` (georreferenciado; 0.26 m/píxel) y recorte `ajuste-visual/C14.jpg`.
- Registros de inventario `evidence/D2-16…D2-20/20261006-01-cierre.json` (plantas ±3 m).
- Banqueta de C14 (`ajuste-visual/cuadras.json`): define la línea de fachada para detectar las caras a la calle.

## Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 90/D2-16 esquina Felipe Salido–Mina; 91/D2-17 y 92/D2-18 frente de Felipe Salido; 93/D2-19 esquina Felipe Salido–Juan Álvarez; 94/D2-20 conjunto de Mina a Juan Álvarez sobre Bavispe. Sólo aérea; sin foto de calle. |
| 2. Forma | 90–93 conservan su planta de inventario. 94 pasa de un contorno que cubría el jardín arbolado a diez secciones trazadas a ±1 m sobre la aérea: techo rojo, ala noroeste en L, cuerpo suroeste, dos naves sobre Bavispe, cuerpo gris, bloque sureste, esquina sureste y dos cuerpos bajos hacia Juan Álvarez. El jardín y los patios quedan abiertos. |
| 3. Alturas | Tipológicas: 4.0 m en todos los cuerpos, la mediana de los frentes de un nivel del centro estimados con Street View (3.3–5.3 m); ±0.7 m. Ver la corrección abajo. |
| 4. Fachada | Fábrica de fachadas, tipología «casa de un nivel»: puerta de madera, ventanas con reja frontal y marco, remate y zoclo, sobre cada cara a la calle (detectadas contra la banqueta) y las caras visibles detrás de jardines. Las caras al jardín quedan lisas. 46 vanos. |
| 5. Material y azotea | Color de techo mediano medido en la aérea por sección (blancos, techo rojo, gris); color de muro estimado (sin foto). Pretiles, tinacos, ventilas y un calentador solar en las posiciones vistas en la aérea. Superficie mate. |
| 6. Conjunto y ligero | Colisiones por sección; vecinos idénticos (firmas por edificio); 46 vanos alcanzados desde la calle; vista ligera con LOD (muros y vanos planos, tapa de cubierta, sin losas ocultas). |

Ficha con fuentes, mediciones de sombra, límites y hashes: [ficha.json](../public/levantamiento/evidence/C14/20261110-modelado/ficha.json).

## Límites

- Sin foto de calle: vanos, puertas y colores de muro son estimaciones tipológicas, no observaciones.
- La aérea muestra cubiertas fuera del inventario (entre 91 y 92 y al sur de 92). Se mantienen fuera del conteo de 139, igual que en el inventario de octubre.
- Alturas tipológicas: la aérea no da una medida de altura confiable.
- Contornos de 94 a ±1 m; la planta de inventario de D2-20 se conserva como registro.

## Corrección de alturas (10-nov-2026)

La primera versión (PR #122) leyó la banda oscura al norte de los cuerpos, sobre Felipe Salido, como sombra y la calibró con la del 89: 4.8, 4.2, 4.2 y 3.8 m en 90–93, y 2.8 a 5.2 m en las secciones de 94. Esa banda es asfalto. En la franja exterior de 124 aristas de C14 y C09, sólo las caras al poniente tienen suelo oscuro (luminancia mediana 90; norte 163, oriente 171, sur 172): en esta aérea el sol viene del este. Las sombras al poniente tampoco sirven como medida (razones sombra/altura de 0.4 a 1.2 en once edificios con altura de Street View). Las alturas pasan a la tipología de 4.0 m y la ficha registra lo descartado.

## Siguiente paso de evidencia

Con una toma de calle de Felipe Salido, Mina, Bavispe y Juan Álvarez (Hermes, Codex o un recorrido a pie) se sustituye la tipología por los vanos reales sin tocar volúmenes.

## Comandos

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/exportar-escena-c08.mjs /tmp/escena-c14.json C14
python3 herramientas/blender/render-revision.py /tmp/escena-c14.json public/levantamiento/evidence/C14/20261110-modelado/camaras.json /tmp/vistas-c14
```

## Auditoría de diciembre · M8-48 · cuadra 27/C14

**Resultado para el Rey: cierre geométrico pendiente por D2-20.** Se verificaron las cinco unidades en la revisión `0835523d114b6c4b9576356f11a184b1d66b1cee`. Los centros de ambos patios quedan a cielo abierto y permiten estar a pie. Al comprobar el área completa, el contorno histórico del segundo patio cruza dos cubiertas visibles. Recortar estas cubiertas alteraría la lectura de la aérea. Para cerrar el punto hace falta conciliar los polígonos de inventario con los límites físicos de esos techos.

### Encaje por unidad

Las medidas son distancias horizontales en metros del modelo. La primera columna de distancia usa las plantas ajustadas y las secciones. La segunda incluye todos los triángulos de la unidad, también cornisas y remates. El lote corresponde a la manzana INEGI **2603000013371008**. La banqueta es la superficie ajustada del proyecto. Son referencias distintas.

| Edificio | Cuerpos | Triángulos detallados | Triángulos ligeros | Vanos con panel móvil | Planta a banqueta | Malla a banqueta |
|---|---:|---:|---:|---:|---:|---:|
| 90 · D2-16 | 1 | 1,068 | 83 | 6/6 | 0.120 m | 0.000 m |
| 91 · D2-17 | 1 | 696 | 58 | 4/4 | 0.120 m | 0.000 m |
| 92 · D2-18 | 1 | 412 | 59 | 2/2 | 1.248 m | 1.139 m |
| 93 · D2-19 | 1 | 1,192 | 72 | 7/7 | 0.897 m | 0.787 m |
| 94 · D2-20 | 10 | 5,896 | 829 | 27/27 | 0.225 m | 0.085 m |

Los diez pares de edificios tienen proyecciones disjuntas incluso con los salientes. Por tanto, su volumen común es **0 m³**. La separación menor entre proyecciones es **0.239 m**, entre 93 y 94. La proyección íntegra de cada malla queda dentro de la manzana. En 90 y 91, las piezas que sobresalen se proyectan sobre 0.0735 y 0.0241 m² de banqueta. Las piezas corresponden a las rejas tipológicas, entre 0.91 y 2.51 m sobre la superficie de banqueta. La planta de ambos conserva 0.120 m hasta el borde. En el 94 también se analizaron los 45 pares de secciones: tres comparten un borde y ninguna tiene área de planta común positiva. Estas mediciones describen la reconstrucción digital. [Mediciones, pares y coordenadas](evidencia/M8-48-C14/resultado.json)

### Patios de 94/D2-20

| Patio de inventario | Superficie | Proyección de malla por encima de 1 m | Abierto al cielo | Secciones que cruzan el contorno |
|---|---:|---:|---:|---|
| 1 | 122.33 m² | 0.14 m² | 99.89 % | Borde de `94-gris` |
| 2 | 89.15 m² | 34.48 m² | 61.32 % | `94-sureste` y `94-este` |

La prueba de fábrica sólo sondea centros si el módulo declara `b.holes`. El módulo 94 define diez secciones y sus dos patios están en la planta ajustada. Por ello el bucle histórico omite ambos patios en C14. Esta auditoría sí comprobó sus dos centroides y sus polígonos. La auditoría de diciembre recorta los triángulos a partir de 1 m de altura, une sus proyecciones y las intersecta con cada patio completo. En el ligero también se encuentran triángulos de cubierta a 4.05 m dentro de ambos polígonos. El primer cruce está en el borde de una pieza, por debajo de la precisión del calco. En el segundo se distingue cubierta clara en la aérea, además de la zona arbolada. El inventario de octubre estima sus plantas a ±3 m y el trazo de noviembre las secciones del 94 a ±1 m. [Patios y cubiertas sobre la aérea](evidencia/M8-48-C14/patios-sobre-aerea.jpg)

### Evidencia visual y alcance del ligero

El mosaico Esri, el recorte C14 y las cinco fichas de octubre coinciden con los siete SHA-256 registrados en noviembre. Coinciden también los diez archivos de revisión enumerados en la ficha histórica. La identidad 90–94 se comprobó en el registro de números y en la asignación a la manzana. [Fuentes y huellas SHA-256](evidencia/M8-48-C14/fuentes.json)

La aérea permite distinguir la posición relativa de los cuerpos, el color aparente de las cubiertas y el jardín del 94. Los vanos de las cinco unidades siguen siendo tipológicos. La altura de 4.0 ±0.7 m es estimada. La función de los 15 elementos de azotea de 94 es hipótesis. Las cinco vistas de frente del expediente son cámaras virtuales. El cotejo de recorridos se detalla en las comparativas del ZIP.

En el mundo detallado hay **9,264 triángulos** atribuibles a las cinco unidades. La auditoría del binario distribuido identificó **1,101 triángulos** propios, con los 46 paneles de vano completos. Las rejas tipológicas de la versión detallada suman 3,360 triángulos; el ligero suprime sus barrotes. Los 15 equipos conservan diez triángulos cada uno. La suite de LOD pasa con esta simplificación, que limita la lectura cercana en móvil. [Desglose por componente](evidencia/M8-48-C14/binario.json)

### Escena, navegación y presupuesto

La escena de Blender 4.3.2 contiene las cinco unidades, 22 triángulos de banqueta y dos del suelo de presentación: **9,288 triángulos en total**. Tiene **12 cámaras**: las seis de noviembre, una cenital ortográfica y un frente virtual por edificio. El ZIP incluye los doce renders y cinco comparativas de la aérea con la escena, una por unidad. Se revisaron los 63 JPG de `public/recorrido/`. De las cuatro rutas con posición, el punto más cercano está a 154.58 m del perímetro. Ningún panorama quedó atribuido con certeza a una fachada de C14. [Cámaras y encuadres](evidencia/M8-48-C14/camaras-blender.json)

La ficha de la base abría el recorrido general en vuelo. El parche dirige la selección de C14 y de sus unidades a una cámara virtual de la cuadra en modo caminar. El índice de colisiones del mundo admite avanzar el primer metro mirando al frente en los cinco puntos. Las copias de las dos capas OSM del visor coinciden con sus fuentes. Se comprobaron las 41 entradas de edificios o partes de `osm-context` y las 14 de `osm-plaza-hidalgo`: ninguna envolvente toca la manzana. [Puntos de entrada y descarte OSM](evidencia/M8-48-C14/entrada-osm.json)

Las tres suites pedidas pasaron. El binario ligero del sector pesa **1,153,620 de 1,154,000 bytes** (380 libres) y **386,543 de 387,000 bytes gzip** (457 libres). Contiene 57,681 triángulos entre escenarios, 57,657 de ellos en el actual. El ZIP conserva los registros de fábrica, LOD y vista ligera.

### Comprobación táctil a 440 × 956

Se sirvió la candidata local y su binario se identificó por SHA-256. En Chromium, al tocar las unidades 90–94, ambas entradas «3D detallado» de cada ficha conservaron su ID y pidieron modo caminar. La entrada general conservó C14. En las cinco cámaras, con las colisiones activas, la deriva inicial máxima fue **0.0066 m** y un toque de desplazamiento cambió la posición entre **0.366 y 1.089 m**. Durante esa medición se suspendió el dibujo WebGL. [Fichas y enlaces servidos](evidencia/M8-48-C14/fichas.json) · [Posición inicial y desplazamiento](evidencia/M8-48-C14/navegacion-sin-raster.json)

Las cinco capturas del visor ligero se guardaron a 440 × 956. Al pedir un fotograma del mundo detallado de 90, con la cámara, los materiales y la visibilidad originales, Chromium con SwiftShader cerró antes de recuperar los píxeles. Falta comprobar la imagen y la marcha con dibujo continuo en el visor detallado. [Registro del ensayo WebGL](evidencia/M8-48-C14/limite-WebGL.json)

### Estado de las comprobaciones generales

La regeneración del binario produjo el mismo SHA-256. Pasaron las regresiones de navegación, sector OSM, entrada desde el tablero, revisión de plantas y lámina. El verificador general de publicación se interrumpió con salida 137 después de la ronda 03; sus dos últimas comprobaciones, revisión de plantas y lámina, pasaron en procesos separados.

La suite global y la compilación de producción también terminaron con salida 137. En la repetición por componentes quedaron cinco controles sin aprobar: overlay de C10, fuentes de C10 y modelos 87, 88 y 89. El control de fuentes esperaba que su verificador hijo finalizara correctamente; éste terminó sin código normal de salida. Vite se interrumpió en la transformación de módulos, también al limitar la concurrencia. El expediente acredita las verificaciones locales descritas. La compilación de producción y la comprobación pública quedan pendientes.

### Reproducción sobre el parche

Desde la raíz del repositorio, instalar las dependencias fijadas por el proyecto. La auditoría geométrica usa Python 3 con Shapely 2 y Pillow; el generador de escena usa Blender 4.3.2 y Node. El comando de Blender ejecuta el exportador de las mallas, la medición geométrica, la creación de la escena y los renders.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/blender-c14.py -- --salida /tmp/C14
node scripts/auditar-ligero-c14.mjs > /tmp/C14/binario.json
node scripts/pruebas-entrada-c14.mjs > /tmp/C14/entrada-osm.json
node scripts/pruebas-fabrica.mjs
node --max-old-space-size=320 --max-semi-space-size=3 --optimize-for-size scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
```

## R2 · D2-20 · Conciliación del segundo patio

**Alternativa para Dirección.** El segundo patio del inventario tiene **89.15312900 m²**. Dentro de él, la malla del recorrido cubre **34.48391460 m²** a partir de 1 m de altura. Al descontar las dos piezas cubiertas, queda un polígono continuo de **54.66921440 m²** a cielo abierto (61.3206 %). El centroide histórico queda en esa superficie abierta. El inventario y las diez secciones de noviembre conservan sus coordenadas.

La aérea muestra dos porciones de cubierta clara asociadas a `94-sureste` y `94-este`. Su presencia orienta la conciliación. Los pequeños quiebres de los anillos reproducen muros y pretiles del modelo. La precisión visual de las huellas es de ±3 m en octubre y ±1 m en las secciones de noviembre. Los decimales documentan el cálculo digital. La ficha del 94 distingue la silueta y la sombra de los equipos de azotea de la hipótesis sobre su función. [Aérea con el contorno y los dos recortes](evidencia/M8-48-C14/patios-sobre-aerea.jpg)

### Superficie por pieza

| Sección | Planta de noviembre en el patio, m² | Cubierta de la malla, m² | Pretil adicional, m² | Muro adicional, m² | Recorte total, m² |
|---|---:|---:|---:|---:|---:|
| 94-sureste | 25.73822496 | 25.73821400 | 0.00000000 | 0.01621154 | 25.75442553 |
| 94-este | 8.57980922 | 8.57981506 | 0.09861955 | 0.05105445 | 8.72948906 |
| **Total** | **34.31803418** | **34.31802906** | **0.09861955** | **0.06726599** | **34.48391460** |

La primera columna usa las plantas bidimensionales de las secciones. Las restantes se obtienen de los triángulos reales del propietario `D2-20`; el techo usa vértices de precisión de malla. Las categorías se acumulan en el orden cubierta, pretil y muro, descontando la superficie ya contada. Las coincidencias con los anillos del patio se resolvieron en doble precisión. Los totales se calcularon antes del redondeo.

[Ver el recorte y el patio propuesto sobre la aérea](evidencia/M8-48-C14/patio2-r2.jpg)

### Anillos de la alternativa

Coordenadas locales del proyecto en metros, `[X hacia el este, Z hacia el sur]`. El segundo patio se identifica en `ajuste-visual/cuadras.json → planCorrections → D2-20 → holes[1]`. Se recortó cada triángulo del 94 a `y ≥ 1 m` antes de proyectarlo en XZ. La unión de esas proyecciones se intersectó con el patio. La alternativa abierta es la diferencia entre el patio y esa unión. Cada uno de los cuatro polígonos siguientes tiene un anillo exterior y cero interiores. El último vértice repite el primero. Las coordenadas tabuladas se presentan a seis decimales. El archivo vectorial conserva toda la precisión para reproducir el área. [Anillos y áreas de la R2](evidencia/M8-48-C14/patio2-r2.json)

**Contorno del inventario original**

```text
[-24.602000, 211.803000], [-22.777000, 218.304000], [-9.220000, 219.344000],
[-9.741000, 213.103000], [-24.602000, 211.803000]
```

**Recorte sobre 94-sureste**

```text
[-23.883272, 214.363246], [-22.777000, 218.304000], [-13.732383, 218.997841],
[-13.940000, 218.863755], [-17.600000, 216.500000], [-19.025000, 215.668750],
[-23.399594, 213.116904], [-23.384602, 213.044754], [-23.435759, 213.034125],
[-23.600000, 213.000000], [-23.626328, 213.045133], [-23.710852, 213.190033],
[-23.647203, 213.227161], [-23.856349, 214.233675], [-23.883272, 214.363246]
```

**Recorte sobre 94-este**

```text
[-15.024106, 217.218674], [-14.781889, 217.245375], [-14.430000, 217.641249],
[-13.186947, 219.039683], [-9.220000, 219.344000], [-9.365095, 217.605922],
[-14.694249, 217.012822], [-14.835570, 216.853836], [-14.874622, 216.888550],
[-15.000000, 217.000000], [-15.005725, 217.051935], [-15.024106, 217.218674]
```

**Alternativa abierta resultante**

```text
[-24.602000, 211.803000], [-23.883272, 214.363246], [-23.856349, 214.233675],
[-23.647203, 213.227161], [-23.710852, 213.190033], [-23.626328, 213.045133],
[-23.600000, 213.000000], [-23.435759, 213.034125], [-23.384602, 213.044754],
[-23.399594, 213.116904], [-19.025000, 215.668750], [-17.600000, 216.500000],
[-13.940000, 218.863755], [-13.732383, 218.997841], [-13.186947, 219.039683],
[-14.430000, 217.641249], [-14.781889, 217.245375], [-15.024106, 217.218674],
[-15.005725, 217.051935], [-15.000000, 217.000000], [-14.874622, 216.888550],
[-14.835570, 216.853836], [-14.694249, 217.012822], [-9.365095, 217.605922],
[-9.741000, 213.103000], [-24.602000, 211.803000]
```

### Reproducción del recorte

El cálculo usa la exportación detallada del recorrido asociada a `b4d43be`. El comprobador verifica la igualdad con el segundo hueco de la planta ajustada, la conservación del área y la atribución completa del recorte. El JSON guarda el SHA-256 de la exportación usada.

```sh
node scripts/exportar-mallas-c14.mjs /tmp/mallas-c14.json
python3 docs/evidencia/M8-48-C14/recortar-patio2.py /tmp/mallas-c14.json /tmp/patio2-r2.json
```

## R2 · Rejas en la vista ligera

Se conservó una ventana representativa por cada uno de los 16 paños con ventana en C14. La fábrica usa la ventana enrejada más cercana al eje del paño. El decimoséptimo paño con vanos sólo tiene puerta. La geometría ligera recupera dos montantes y un travesaño por ventana. Su cara de 7 cm conserva el trazo en la cuadrícula móvil de 5 cm. Las rejas corresponden a la tipología de noviembre y siguen siendo estimadas.

| Edificio | Ventanas con reja seleccionada | Piezas recuperadas | Triángulos ligeros R1 → R2 |
|---|---:|---:|---:|
| 90 · D2-16 | 2 | 6 | 83 → 85 |
| 91 · D2-17 | 1 | 3 | 58 → 58 |
| 92 · D2-18 | 1 | 3 | 59 → 61 |
| 93 · D2-19 | 2 | 6 | 72 → 74 |
| 94 · D2-20 | 10 | 30 | 829 → 837 |
| **Total** | **16** | **48** | **1,101 → 1,115** |

El cambio añade 96 triángulos de hierro y retira 82 caras posteriores de bandas adosadas al paño. El saldo es de 14 triángulos en el sector. En las cinco unidades se comprobaron los mismos 46 paneles, 9,264 triángulos de detalle y 818 cajas de colisión. Los diez pares de R1 y su medición de patios siguen describiendo la misma malla detallada. [Conteo por propietario y material](evidencia/M8-48-C14/binario-r2.json)

**Prueba en pantalla.** En Chromium 158 se sirvieron ambos binarios y se utilizó el rasterizador de la aplicación, con el mismo edificio, cámara y viewport de 440 × 956 en cada par. Con el encuadre de 15 m se distinguen las 48 piezas. Cada ventana muestra de 128 a 250 píxeles de metal por delante del panel. En el encuadre de 55 m las 16 conservan metal visible y en cinco se distinguen las tres piezas. Los metros describen el encuadre del visor. La lámina amplía 4× los píxeles originales para que se pueda revisar el cambio. [Comparativa por edificio](evidencia/M8-48-C14/rejas-r2.png) · [Cámaras y mediciones](evidencia/M8-48-C14/rejas-440x956-r2.json)

| Binario del sector | R1 | R2 | Techo vigente | Margen R2 |
|---|---:|---:|---:|---:|
| Bytes | 1,153,620 | 1,153,900 | 1,154,000 | **100** |
| Bytes gzip | 386,543 | 386,971 | 387,000 | **29** |

Pasaron las suites de fábrica, LOD y vista ligera, las pruebas de entrada C14 y navegación, las 61 invocaciones de la suite global `npm run pruebas`, el verificador de publicación y la compilación Vite de producción. El SHA-256 del binario compilado es `a25df35ccc7d99de2e3ad8f94e9698d207abf37909e3fb6c3902c127ce04fce3`. El ZIP contiene los registros y la comprobación byte a byte de los activos públicos en la compilación. Este corte se entrega al Rey para dictamen. El ajuste al contorno de inventario del patio 2 queda reservado a Dirección.

Para repetir la comparación de pantalla desde el checkout con la historia del bundle, instalar Playwright para Python, Pillow y Chromium. Se requiere `b4d43be` para servir la R1 junto a la candidata.

```sh
node scripts/auditar-ligero-c14.mjs --atribucion /tmp/ventanas-c14.json > /tmp/binario-c14.json
python3 scripts/pruebas-rejas-c14.py /tmp/ventanas-c14.json /tmp/rejas-c14
```
