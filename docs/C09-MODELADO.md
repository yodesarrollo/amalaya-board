# C09 · cuadra 28 · edificios 95–102 · modelado con aérea y fábrica de fachadas

## Diciembre de 2026 · M8-49 · 28/C09

Revisión de producción de las ocho unidades de Juan Álvarez / Mina. Base del parche y del bundle: `0835523d114b6c4b9576356f11a184b1d66b1cee`, árbol de [PR #157](https://github.com/yodesarrollo/amalaya-board/pull/157). El modelo conserva las ocho plantas y la superficie de agua `yardSurface` de 95. Las correcciones de esta revisión se concentran en la entrada peatonal y en cómo la ficha comunica qué se conoce de cada edificio.

### Medición de las mallas

Blender 4.3.2 recibió las caras del constructor de la caminata con propietario individual, incluidas las piezas de fachada que sobresalen de la planta. Se proyectaron los triángulos en coordenadas mundiales X/Z. Las 28 parejas tienen proyecciones disjuntas, lo que demuestra cero volumen compartido. Las ocho proyecciones están contenidas en el polígono INEGI de la manzana `2603000013371020`. La pareja más próxima es 98/99, a 0,929 m. La distancia más pequeña al límite INEGI es 1,000 m, redondeada al milímetro.

| Unidad | Rasgo de identificación y alcance del cotejo | Triángulos 3D | A banqueta desde la planta (m) | A banqueta desde la malla (m) |
|---|---|---:|---:|---:|
| 95 / D2-03 | Alberca azul rodeada por cubierta clara, esquina Sufragio–Mina. El patio y el agua quedan abiertos en el modelo. | 2.776 | 0,647 | 0,538 |
| 96 / D2-04 | Cubierta clara de esquina. La mancha oscura interior admite varias interpretaciones. Se conserva la cubierta. | 1.816 | 0,120 | **0,010** |
| 97 / D2-05 | Nave de techo claro sobre Juan Álvarez. Vanos y puerta estimados. | 852 | 0,583 | 0,464 |
| 98 / D2-06 | Cuerpo largo en Juan Álvarez. Hay elementos claros en el patio de inventario. Su borde y grado de cobertura física son inciertos. | 1.392 | 1,507 | 1,397 |
| 99 / D2-07 | Cubierta clara y zona oscura con vegetación hacia Mina. El borde del patio es aproximado. | 972 | 1,293 | 1,183 |
| 100 / D2-08 | Cubierta terrosa del cuerpo bajo de Mina. Barda y acceso estimados. | 260 | 2,702 | 2,592 |
| 101 / D2-09 | Cubierta interior gris verdosa. La posición de observación está en Mina. | 120 | 14,778 | 14,778 |
| 102 / D2-10 | Conjunto de Felipe Salido. La aérea respalda la presencia de piezas en la azotea. Su uso como cuatro tinacos y un calentador es hipótesis. El límite físico del patio es incierto. | 4.240 | 0,551 | 0,424 |
| **Ocho edificios** | **Geometría detallada atribuida a C09.** | **12.428** | | |

Las distancias son horizontales hasta la superficie de banqueta modelada. En 96, un detalle alto (3,82–4,04 m sobre el origen del modelo) reduce los 12 cm de la planta a **1 cm**. La superficie de intersección con la banqueta vale 0 m² en las ocho unidades. Ese centímetro está por debajo de la precisión de la fuente. El polígono INEGI delimita una manzana estadística. Los resultados sirven para revisar el encaje digital. La separación física, el ancho libre de paso y los linderos prediales requieren levantamiento.

### Fuentes, patios y fachadas

Se verificaron las huellas SHA-256 de las diez fuentes identificadas por archivo y los once adjuntos de la ficha histórica. El calco Esri se recuperó el 7 de octubre de 2026. El recorte y el calco proceden de la misma imagen. Los trazos de inventario tienen incertidumbre indicativa de ±3 m y el contorno del patio de 95, de ±1 m. Las alturas y los vanos son tipológicos. Se adoptaron 3,2 ±0,7 m en 100 y 4,0 ±0,7 m en las otras siete unidades. Materiales de fachada, distribución de vanos y función de equipos conservan su condición estimada o hipotética.

El ZIP incluye por unidad un cotejo cenital georreferenciado con el modelo. También incluye el índice de los **63** JPG de `public/recorrido/`. Las rutas vigentes ubican 39 estaciones y un registro anterior permite ubicar las 24 restantes. La más próxima al límite de la manzana es R-001/P08 en el registro histórico (49,24 m). En el índice vigente, es R-001/P04 (58,70 m). Las vistas hacia C09 muestran fachadas interpuestas. Quedan pendientes tomas peatonales atribuibles de frente y esquina en Mina, Sufragio Efectivo, Juan Álvarez y Felipe Salido. Para 101 se necesitaría una vista del interior de la cuadra.

En el techo norte de 95 se distinguen piezas pequeñas. La aérea no permite delimitar cada pieza ni estimar su elevación con una referencia fiable. El modelo conserva la azotea sin esos relieves individuales.

El patio declarado de 95 mide 78,72 m² en el modelo. Su lámina de agua ocupa 44,08 m² y el análisis vertical de las mallas de los ocho edificios y del contexto exportado da 0 m² sobre el agua. En el binario ligero se recuperan las dos caras superiores azules y la misma superficie. Los interiores de los patios de 95, 98, 99 y 102 quedan libres de cubierta en el ligero al descontar 20 cm perimetrales para aislar los encuentros de muro. La comprobación establece qué representa el modelo. En 98 y 102 la aérea deja dudas sobre el estado físico del patio.

### Entrada desde la ficha y huellas OSM

En la base, los accesos al 3D detallado de C09 heredaban el destino de vuelo R-001/P03. La revisión conserva la clave de la unidad en ambos controles de la ficha y abre la caminata con `cuadra=C09&edificio=D2-XX&movement=walk`. Se colocaron los puntos exteriores de revisión sobre los ejes de las calles del modelo: Mina para 95, 99, 100 y 101, Juan Álvarez para 96–98 y Felipe Salido para 102. El acceso general de la cuadra abre en el punto de 95. El 101 se localiza en planta y se aborda desde Mina porque su cuerpo es interior. Las fichas muestran qué rasgos se estimaron.

En el archivo OSM que usa el visor se revisaron las 41 huellas poligonales de edificio. Las ocho plantas y el polígono de C09 quedan fuera de esas huellas. La más próxima al límite es la del way 664499024, a 80,927 m. Se conserva el contexto OSM. El ZIP desglosa los resultados por unidad.

En Chromium a 440 × 956, las ocho fichas cargaron el binario ligero y mostraron sus dos enlaces de caminata con la clave individual. El ensayo de los ocho puntos de llegada y los 16 avances de dos metros sobre los ejes de calle terminó sin recolocaciones ni choques.

La instancia detallada sirvió 20.586 cajas de colisión. Con el radio del personaje de 0,23 m, los 277,383 m de banqueta de C09 admitieron el recorrido en ambos sentidos (3.704 posiciones por sentido). Los cuatro cruces tienen un eje transitable hasta la manzana opuesta. Dos cortes centrales sí chocan en la banqueta receptora: Mina/C10 con D2-01 y Juan Álvarez/C19 con D2-13. En ambos casos el corte al 20 % del frente permite cruzar en ambos sentidos. Los otros dos cruces probados son Sufragio hacia C08 y Felipe Salido hacia C14. Las rutas y coordenadas están en el informe de juntas.

En Chromium móvil se accionaron los dos controles del tablero y se verificaron ocho destinos con clave exacta. En la salida Vite se reprodujo la secuencia completa desde seguimiento hasta 95 y el desplazamiento táctil de 1,181 m. En la otra captura de 95 el gesto fue de 1,984 m; en 97, de 1,312 m. Para 102 se obtuvo la posición de la cámara sobre Felipe Salido. El informe del visor distingue por unidad el destino abierto, la cámara efectivamente cargada y el gesto observado. Se guardó la captura de la ficha de 95. Las imágenes de calle incluidas como renders proceden de Blender. El grafo servido contiene 35 mallas OSM/contextuales visibles y ninguna entra en la envolvente rectangular de C09.

El botón Atrás del navegador devolvió la ficha 97 con `D2-05` seleccionado y ambos enlaces intactos. La página de seguimiento, sus recursos usados en el ensayo, la ficha ligera, el visor y el binario coinciden por SHA-256 en la compilación con resolución estándar de dependencias.

### Estado de la verificación de diciembre

La escena se reabrió con Blender 4.3.2 y se comprobaron sus 24 renders. Pasaron las pruebas de fábrica, LOD, vista ligera, patios del binario servido y entrada caminable. El verificador de publicación superó todas las aserciones de su cuerpo principal y los cinco módulos finales, ejecutados por separado después de que el entorno interrumpió la ejecución en un proceso. El expediente corresponde a una revisión local de producción. El dictamen independiente y la comprobación de la versión desplegada (P6b) quedan pendientes.

Vite 5.4.21 generó las cinco entradas con el grafo estándar de 1.588 módulos. Se comprobó la igualdad por SHA-256 de los 1.983 archivos públicos entre el repositorio y la salida de compilación, incluidas las fuentes locales. El cotejo de esta salida se guarda en el ZIP.

La suite cubrió los **62 controles** de `npm run pruebas`. Pasaron 61 con su comando original. El control de fuentes C10 empleó el mismo verificador dividido por módulos: pasaron los dos escenarios válidos y las ocho mutaciones fallaron por el motivo esperado. El comando de suite en un solo proceso se interrumpió tras 28 controles (señal 9, código 137). También se interrumpió la invocación ordinaria `npm run build` al emitir los archivos. La compilación completa reproducida mediante la API de Vite con ocho lecturas simultáneas y recolección de memoria produjo las cinco páginas y 35 archivos compilados en 37,50 s. `pruebas/resultado-suite.json` y `pruebas/compilacion.md` precisan la ejecución y los recibos.

### Escena y presupuesto del visor

La escena `escena/C09.blend` contiene las ocho unidades con propietario individual, 12.428 triángulos de edificios y 8.675 de contexto. Sus 24 cámaras incluyen siete posiciones históricas, un nadir ortográfico registrado con la aérea y dos vistas de revisión por unidad. En 101 ambas vistas revisan el cuerpo interior. El ZIP guarda las cámaras, los renders, los comparativos aéreos y el cotejo noviembre–diciembre. Las cámaras de calle y esquina reproducen la arquitectura estimada en el modelo.

Las 12.428 caras de C09 se pudieron emparejar una a una con el GLB histórico a 1,5 mm de tolerancia por vértice. Las otras siete caras del GLB pertenecen a la banqueta.

El binario completo del tablero mantiene el SHA-256 de la base (`b985bc8c8c9ac8a3a8c593e74a26176132671ccee1b742d9fdb726bb0b33a93c`) y mide **1.153.620 bytes** frente a un límite de 1.154.000. Comprimido ocupa **386.543 bytes gzip** frente a 387.000. Quedan **380 bytes brutos y 457 bytes gzip**. Son 57.681 triángulos globales, incluidos 57.657 del estado actual. Para C09, el LOD representa 59 muros y 72 vanos mediante 262 caras simplificadas. Los paneles de los vanos sobreviven, pero la geometría individual de los barrotes tipológicos (5.856 triángulos del detallado) desaparece en el ligero. Los cinco cuerpos superiores modelados en 102 conservan 50 de sus 60 triángulos. Estas simplificaciones deben tenerse presentes al revisar la ficha en móvil. La función física de los equipos sigue abierta.

### Reproducción

Desde la raíz del repositorio, con las dependencias del proyecto instaladas, Blender 4.3.2 en el PATH y un Python con GDAL/OGR y GEOS:

```sh
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
node scripts/pruebas-c09-patios.mjs
node scripts/pruebas-board-walk-entry.mjs
blender -b -t 2 --python-exit-code 1 -P scripts/blender-c09.py -- /tmp/M8-49
```

La ejecución de Blender exporta las mallas del constructor y genera escena, renders, mediciones por edificio y las 28 comparaciones. La opción `--python-ogr` permite seleccionar otro intérprete con GDAL/OGR. Para comprobar un binario servido, pasar a `pruebas-c09-patios.mjs` la URL de la raíz del tablero con barra final. En el ZIP, `git/verificacion.json` identifica la revisión y el árbol recuperados por el parche y por el bundle.

## Antecedente del 10 de noviembre de 2026

Cierre de la revisión de noviembre. Versión aceptable a la realidad según la única foto disponible, la aérea; mismo ciclo que [C14](C14-MODELADO.md) con la [fábrica de fachadas](FABRICA-FACHADAS.md). Medidas visuales, no métricas.

### Seis pasos de noviembre

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 95/D2-03 esquina Sufragio–Mina; 96/D2-04 esquina Sufragio–Juan Álvarez; 97/D2-05 y 98/D2-06 sobre Juan Álvarez; 99/D2-07 y 100/D2-08 sobre Mina; 101/D2-09 interior; 102/D2-10 sobre Felipe Salido. Sólo aérea; sin foto de calle. |
| 2. Forma | Plantas de inventario. En 95 la aérea muestra una alberca en un patio central que la planta cubría: el patio se abre (±1 m) y la alberca queda como superficie de agua. |
| 3. Alturas | Tipológicas: 4.0 m (mediana de los frentes de un nivel del centro con Street View); 3.2 m en 100, que el inventario registra como cuerpo bajo. ±0.7 m. |
| 4. Fachada | Casa de un nivel en las caras a la calle y en las que quedan a menos de 4 m de la banqueta; barda con acceso en 100; 101 sin vanos. |
| 5. Material y azotea | Color de techo mediano medido en la aérea por edificio; color de muro estimado; pretiles; equipos visibles en 102, representados como cuatro tinacos y un calentador. La función es hipotética. |
| 6. Conjunto y ligero | Vecinos idénticos (firmas por edificio); vanos alcanzados desde la calle; patio de la alberca sin colisión. |

Ficha con fuentes, límites y hashes: [ficha.json](../public/levantamiento/evidence/C09/20261110-modelado/ficha.json).

### Vista ligera de noviembre

Con C09, el LOD del celular se extiende a los paquetes anteriores (cuadras 1–21 con trato parcial y 84–86, 88), salvo 76–83 y 87, cuyas firmas auditadas se conservan. La vista ligera queda en 880,420 bytes / 289,571 gzip (antes 983,200 / 318,283), con margen para las cuadras siguientes dentro del techo de 1 MB / 325 KB.

### Límites de la fuente de noviembre

- Sin foto de calle: vanos, puertas, colores de muro y alturas son tipológicos.
- En esta aérea el sol viene del este: las bandas oscuras sobre Sufragio Efectivo y Felipe Salido son asfalto y no se usan como sombra.
