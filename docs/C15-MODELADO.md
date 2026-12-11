# C15 · cuadra 30 · edificios 112–115 · modelado con aérea y fábrica de fachadas

Registro del 10 de noviembre de 2026. Versión aceptable a la realidad según la única foto disponible, la aérea; mismo ciclo que [C14](C14-MODELADO.md) y [C09](C09-MODELADO.md) con la [fábrica de fachadas](FABRICA-FACHADAS.md). Medidas visuales, no métricas.

## R2 · M8-51 · 10 de diciembre de 2026

Base de integración `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30`, posterior al PR #159 de C23. R1 se recuperó del paquete original y de su commit `4e5723e57cf4917ee1844925e2b1f78b6f2f2150`.

En 113/D2-22 las dos cubiertas triangulan sus contornos con los mismos extremos de junta en la retícula de 5 cm. En coordenadas locales (X, Y, Z) los extremos son (25.60, 4.05, 182.40) y (35.80, 4.05, 183.65) m. La junta mide 10.2763 m. El recorte exacto de los triángulos decodificados reproduce el encime R1 de 1377/10600 m² y obtiene 0 m² en R2. La arista aparece una vez en cada borde, en sentidos opuestos y con los mismos extremos. El patio de 114 conserva 20.70 m² de piso y el vacío sobre 0.50 m.

La comparación por vértices, sentido y RGB frente a la base limita todas las diferencias del modelo ligero al 113. El transporte móvil conserva la expansión exacta del binario canónico. Sus 1,132,652 bytes y 382,238 bytes con `node:zlib.gzipSync` respetan los límites de 1,164,500 y 390,750 bytes de esta revisión.

La verificación reproducible del activo compilado usa el servidor de previsualización local.

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
python3 scripts/pruebas-c15-cubiertas.py http://127.0.0.1:4173/amalaya-board/
node scripts/pruebas-c15-movil.mjs http://127.0.0.1:4173/amalaya-board/
```

El expediente R2 conserva el informe del corte, la comparación de triangulaciones a 4.05 m y los resultados de la caminata móvil. Las cifras de la sección siguiente documentan R1.

## R1 · Verificación de diciembre · M8-51

**Alcance de la entrega del Alfil.** Cuadra 30/C15, cuatro unidades del inventario, sobre `0835523d114b6c4b9576356f11a184b1d66b1cee` (PR #157). La mitad sur contiene otras cubiertas sin registro. El dictamen independiente y el recibo de publicación P6b corresponden a la integración posterior.

### Geometría de la revisión

Blender 4.3.2 conserva la geometría y el color de los triángulos de cada edificio exportados del mundo detallado. GDAL/GEOS proyecta en XZ cada cara, incluidos pisos y salientes, y mide contra la superficie de banqueta de C15 y el lindero de manzana INEGI `2603000013371009`. Las seis parejas tienen proyecciones disjuntas, lo que demuestra **0 m³ de intersección** a cualquier altura. La pareja más próxima es 113–114, a 0.0732 m. Los cuatro edificios tienen 0 m² proyectados fuera de la manzana y 0 m² sobre la banqueta.

| Edificio | Secciones | Triángulos del edificio | Huella a banqueta | Malla con salientes a banqueta | Vanos del modelo |
| --- | ---: | ---: | ---: | ---: | ---: |
| 112 / D2-21 | 4 | 1,788 | 0.307 m | 0.180 m | 7 |
| 113 / D2-22 | 2 | 884 | 2.201 m | 2.091 m | 4 |
| 114 / D2-23 | 1 | 716 | 0.297 m | 0.187 m | 4 |
| 115 / D2-24 | 1 | 452 | 4.470 m | 4.342 m | 2 |

Se corrigió en el 113 la junta oblicua entre las dos cubiertas. El redondeo de dos vértices causaba 0.02791 m² de encime interno. Al interpolarlos sobre el lado norte, el desplazamiento máximo fue de 3.21 mm y el encime resultante fue 0 m². En el 114 los 20.70 m² del patio conservan piso y quedan abiertos por encima de 0.50 m. Las cifras son distancias y áreas del modelo. El lindero corresponde a la manzana INEGI. La fuente aérea estima los contornos a ±1 m y el inventario original a ±3 m.

### Lectura fotográfica y cámaras

La [aérea Esri](../public/levantamiento/calco/referencia.webp) y el [montaje C15](../public/levantamiento/ajuste-visual/C15.jpg) muestran el mismo sector. Se comprobó la integridad de los siete archivos fuente y once archivos históricos con hash en la [ficha de noviembre](../public/levantamiento/evidence/C15/20261110-modelado/ficha.json). El censo de `public/recorrido/` cubre 63 JPG. De ellos, 39 tienen cámara georreferenciada, nueve se vinculan a otros tramos y quince carecen de ancla suficiente. La cámara georreferenciada más próxima está a 159.34 m de los cuatro edificios. Las tomas revisadas carecen de un frente atribuible a C15.

| Unidad | Lo que respalda la aérea | Estimaciones e hipótesis |
| --- | --- | --- |
| 112 | Cubierta blanca en L, junta diagonal, cubiertas rosada, clara y crema; jardín al sur. | Asociación de tres cubiertas al registro por contigüidad. Frente reconstruido por tipología. Función de una pieza de azotea hipotética. |
| 113 | Dos cubiertas claras, junta oblicua y jardín al poniente. | Frente de Felipe Salido por tipología. Se representan tres marcas de azotea como equipos de función hipotética. |
| 114 | Patio al interior del cuerpo, patio delantero y copa sobre el borde norte. | Contorno oculto estimado por continuidad. Acceso sobre Garmendia y uso del ala norte sin acreditación fotográfica. |
| 115 | Cubierta clara y jardín sobre Juan Álvarez. | Frente poniente por tipología. Seis marcas modeladas como equipos de función hipotética. |

Las alturas de las cuatro unidades son tipológicas, 4.0 ± 0.7 m. En las láminas del ZIP, una aérea de conjunto y cuatro recortes individuales usan la misma escala y orientación del render ortográfico. Las seis perspectivas de calle y esquina muestran la geometría estimada. La escena editable contiene **3,840 triángulos de edificios**, 77 de contexto vial, dos del plano de presentación y siete cámaras (una aérea, cuatro frontales y dos de esquina). Son 3,919 triángulos de malla en total.

### Vista ligera

| Activo | Triángulos globales | Bytes / techo | Gzip / techo | Margen gzip |
| --- | ---: | ---: | ---: | ---: |
| Base `0835523` | 57,681 | 1,153,620 / 1,154,000 | 386,543 / 387,000 | 457 B |
| Candidato M8-51 | 57,681 | 1,153,620 / 1,154,000 | 386,543 / 387,000 | 457 B |

Los umbrales corresponden a los 88 edificios de fábrica de esta revisión. El binario final tiene SHA-256 `773f79f3da14a6fb784b5c37fc3777bfd55f45009b95a2705990d0b317289a5a`. En el activo servido por HTTP, los 17 vanos conservan los 34 triángulos de sus paneles. Cada vano tiene al menos un píxel visible de primer impacto en alguna de cinco cámaras de calle archivadas a 440 × 956. Esta es una prueba de visibilidad de los paneles del modelo.

### Entrada, juntas y contexto urbano

La ficha general de C15 abre la caminata en Felipe Salido. En cada ficha individual, los dos accesos a «3D detallado» llevan a la calle correspondiente y conservan `cuadra=C15` y `edificio=D2-21` a `D2-24`. Cada llegada identifica el edificio y expone el grado de evidencia. Los puntos son cámaras de inspección del proyecto. Las pruebas de regresión incluyen C04, C20, C30 y el punto P111.

En las cinco vecindades del inventario (C09, C14, C16, C18 y C19) se probó un cruce virtual por vecina, de ida y vuelta. Las 4,908 muestras, espaciadas como máximo 2 cm, recorren banqueta, vial y banqueta sin colisión ni desvío. En 26 muestras el rayo central pasa por la separación de diseño entre superficies. En esos puntos la caminata usa su cota de respaldo de 0.08 m y hay soporte a ambos lados a 0.12 m a lo largo de la trayectoria. El mayor salto de cota en la prueba fue 0.055 m. Estas cinco trayectorias no constituyen un levantamiento de accesibilidad en calle.

Se contrastaron las ocho secciones con las 41 huellas de edificios del contexto OSM y las 14 de la plaza (46 IDs distintos al reunir ambos archivos). Ninguna intersecta un edificio de C15. La huella de contexto más próxima es `664499024` (ISC-58), a más de 182 m. El expediente incluye la inspección de la función de extrusión del visor y el resultado del cruce de polígonos.

### Reproducir

Desde el árbol candidato, con dependencias del proyecto, Blender 4.3.2 y Python con GDAL/GEOS:

```sh
npm ci
node scripts/preparar-paramento.mjs
npm run build
npm run pruebas
npm run verificar:publicacion
node scripts/pruebas-juntas-c15.mjs
blender -b -t 3 --python-exit-code 1 -P scripts/blender-c15.py -- --salida /tmp/c15
```

Para la prueba de píxeles, servir `dist` (por ejemplo, `python3 -m http.server 8080 --directory dist`) y ejecutar `node scripts/pruebas-c15-movil.mjs http://localhost:8080/`. El guion usa el binario HTTP y recupera las cámaras archivadas. El ZIP incluye el log de las pruebas, las mediciones, la escena editable, renders, comparativas y el procedimiento para aplicar la revisión Git.

## Registro de noviembre

### Fuentes

- Aérea Esri World Imagery, zoom 19, mosaico `calco/referencia.webp` (georreferenciado; 0.26 m/píxel) y recorte `ajuste-visual/C15.jpg`.
- Registros de inventario `evidence/D2-21…D2-24/20261006-01-cierre.json` (plantas ±3 m).
- Banqueta de C15 (`ajuste-visual/cuadras.json`): define la línea de fachada para detectar las caras a la calle.
- Sin foto de calle en el repositorio; el levantamiento desde la nube no alcanza Street View.

### Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 112/D2-21 esquina Felipe Salido–Juan Álvarez; 113/D2-22 centro del frente de Felipe Salido; 114/D2-23 esquina Felipe Salido–Garmendia; 115/D2-24 sobre Juan Álvarez, detrás de un jardín. Sólo aérea; sin foto de calle. |
| 2. Forma | Las plantas de inventario no coinciden con las cubiertas: cubren jardines y patios y dejan fuera partes de azotea. Cada cuerpo pasa a ser una sección trazada a ±1 m sobre la aérea (como 94/D2-20): 112 en cuatro (azotea blanca en L, cubierta rosada tras un muro diagonal, cubierta clara y anexo crema); 113 en dos (cuerpo sobre la calle y cuerpo posterior, separados por un pretil oblicuo); 114 en una, con un patio abierto de 6.9 × 3.0 m (sin colisión, piso del color medido) y el patio delantero libre; 115 en una, detrás del jardín de Juan Álvarez. Las plantas de inventario quedan como registro. |
| 3. Alturas | Tipológicas: 4.0 m en todas las secciones (mediana de los frentes de un nivel del centro con Street View; ningún registro dice «cuerpo bajo»); ±0.7 m. |
| 4. Fachada | Casa de un nivel en las cuatro caras a la calle (detectadas contra la banqueta) y en las dos que quedan a menos de 4 m (cubierta rosada y retranqueo de 112); barda con portón sobre Garmendia en 114; casa de un nivel en las caras visibles a través de patio o jardín (norte de 114, poniente de 115). Caras interiores lisas. 17 vanos. |
| 5. Material y azotea | Color de techo mediano medido por sección: azoteas blancas en #e6e2d6 como en C09 y C14, cubierta rosada #d4b8aa, clara #e3decc, anexo crema #dcd2b1 y 115 #e4e0d2. Color de muro estimado; pretiles; diez piezas en las posiciones vistas (una en 112, tres en 113, seis en 115), representadas como tinacos por hipótesis. |
| 6. Conjunto y ligero | Secciones dentro del lote y sin enciman; vecinos idénticos (firmas por edificio); 17 vanos alcanzados desde la calle; patio de 114 sin colisión; anclas de los cuatro registros sobre cubierta; vista ligera con LOD. |

Ficha con fuentes, trazado, frentes, colores medidos, límites y hashes: [ficha.json](../public/levantamiento/evidence/C15/20261110-modelado/ficha.json).

### Vista ligera

En la revisión de noviembre, la vista ligera quedó en 891,460 bytes / 293,480 gzip (antes 880,420 / 289,590), dentro del techo de 1 MB / 325 KB.

### Límites

- Sin foto de calle: vanos, puertas, colores de muro y alturas son tipológicos, no observaciones.
- Contornos a ±1 m. En 114 el borde norte del ala queda bajo la copa de un árbol y se estima 1.2 m al norte de la banda blanca visible, donde está también el ancla del registro.
- La cubierta rosada, la clara y el anexo crema se asignan a 112 por contigüidad con su planta de inventario; no se afirma propiedad ni división predial.
- En esta aérea el sol viene del este: las bandas oscuras sobre Felipe Salido son asfalto y arbolado y no se usan como sombra.
- La mitad sur de C15 (de Juan Álvarez a Garmendia, hasta Bavispe) muestra cubiertas fuera del inventario de octubre, que en esta cuadra registró sólo cuatro cuerpos. Se mantienen fuera del conteo de 139, igual que en C14, y quedan sin volumen hasta que el inventario les asigne registro.

### Siguiente paso de evidencia

Con una toma de calle de Felipe Salido, Juan Álvarez y Garmendia se sustituye la tipología por los vanos reales sin tocar volúmenes. Registrar en el inventario las cubiertas del sur permitiría completar la cuadra con el mismo ciclo.

### Comandos

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/exportar-escena-c08.mjs /tmp/escena-c15.json C15
python3 scripts/renderizar-evidencia-paramento.py /tmp/escena-c15.json /tmp/vistas-c15 public/levantamiento/evidence/C15/20261110-modelado/camaras.json
python3 herramientas/blender/render-revision.py /tmp/escena-c15.json public/levantamiento/evidence/C15/20261110-modelado/camaras.json /tmp/blender-c15
```
