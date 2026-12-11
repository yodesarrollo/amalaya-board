# C28 · cuadra 13 · edificio 51 · modelado con foto de calle y aérea

Registro del 10 de noviembre de 2026. Versión aceptable a la realidad según las fotos: el panorama R-001 punto 14 ve de frente rasante la esquina Obregón–Abasolo, y la aérea da cubiertas, terraza y equipos. Mismo ciclo que [C07](C07-MODELADO.md) (foto del recorrido + aérea) con la [fábrica de fachadas](FABRICA-FACHADAS.md) donde no hay foto. Medidas visuales, no métricas.

## M8-34 · revisión de diciembre sobre `b403a7e`

13/C28 lleva el rótulo de inventario «Chihuahua / No Reelección». La unidad 51/B3-05 está en la esquina de **Abasolo (poniente) y Obregón (sur)**. R-001/P14 muestra el portal en escorzo desde Obregón. R-002/P01 sitúa el frente desde el norte, parcialmente oculto. Las fotos permiten reconocer formas. Las alturas, profundidades y posiciones en fachada siguen siendo estimaciones.

### Planta y alturas del modelo

La planta de inventario, en metros locales `[x,z]`, es `[[188.85,-20.027],[207.882,-22.368],[211.01,-3.645],[190.153,-1.044]]`. Las cuatro plantas que se construyen se leen del módulo de B3-05 y se contrastan con los vértices de la ficha. En el mundo del visor, X crece al este, Z al sur e Y hacia arriba. En Blender se usa `(X,-Z,Y)`.

| Clave en el código | Altura nominal | Planta del modelo | Distancia mínima de la planta al anillo de banqueta |
|---|---:|---:|---:|
| `51-esquina` | 4.30 m | 307.0523 m² | 0.253 m |
| `51-cuarto` | 6.50 m | 12.4800 m² | 3.453 m |
| `51-obregon` | 3.60 m | 52.9125 m² | 0.257 m |
| `51-blanco` | 4.00 m | 195.7100 m² | 2.133 m |

Las seis parejas de plantas comparten **0 m² de interior**. Sí comparten bordes. La unión ocupa 568.1548 m² dentro del hueco del anillo C28 definido en `ajuste-visual/cuadras.json`. La intersección con la superficie de banqueta es 0 m² para cada sección. Al incluir los relieves de la fachada, el margen mínimo de la malla sobre el límite interior es 0.112919 m. El archivo de Blender reúne 2 608 triángulos del propietario B3-05 y ocho cámaras. Estas distancias corresponden a los polígonos digitales y miden separación hasta la banqueta modelada. Los anchos peatonales y los linderos físicos siguen sin levantamiento.

El cuarto ocupa de origen una escotadura de 3.90 × 3.20 m en la planta gris. El modelo lo extruye desde la base y sobresale 2.20 m respecto a la cubierta contigua. Sobre la cubierta gris ocupa 27.456 m³ de los 81.12 m³ de su envolvente completa. La sección independiente evita contar dos veces el volumen inferior. La altura 4.00 m del cuerpo blanco se tomó por tipología. Los 4.30 y 3.60 m de los frentes son estimaciones fotográficas. La ficha de noviembre indica ±0.40 m. Las tres formas oscuras de la azotea son visibles en la aérea. Su representación como tinacos es una hipótesis funcional.

### Entrada a pie y contexto urbano

El botón «3D detallado» de C28 en `modelo-completo.js` abre `?cuadra=C28&route=R-001&waypoint=14&movement=walk&heading=40&clean=1&embed=1&character=sonora`. La estación del recorrido es P14 (29.0760528, −110.9528858). P01, al norte, queda en 29.0765385, −110.9528710. Las coordenadas corresponden al personaje en primera persona. La cámara en tercera persona se sitúa detrás de él.

La inspección de los 41 polígonos de edificios OSM del contexto del visor descartó duplicados sobre B3-05 y los accesos examinados. El visor y el generador de navegación ya admiten esta combinación de parámetros. P14 y P01 están libres en el índice de colisiones. La recta que los une toca una colisión de la unidad vecina `EB-SE/almacen-esquina`. La prueba de regresión llega en ambos sentidos por un trazado que pasa 5 m más al oriente. Ese desplazamiento pertenece a una ruta de ensayo en el modelo.

### Comprobación y alcance

El módulo de B3-05 ajusta las jambas y el dintel de piedra para que el muro no interrumpa el portal al generarse los vanos. La puerta conserva la hoja azul, un paño oscuro y cinco barrotes representativos. Las dos ventanas atribuidas a P14 conservan marco claro y reja tanto en la caminata como en el binario móvil. Las dimensiones de la piedra, los espesores y la cantidad de barras son decisiones estimadas del modelo.

| Comprobación sobre el candidato | Resultado |
|---|---|
| Corte del portal en la malla detallada a 2.93 m de cota de modelo | Dintel visible 2.10 de 2.10 m. En la base, 1.01 de 2.10 m. |
| Fábrica | Cuatro secciones, once vanos, once rayos desde fuera y 293 cajas de colisión de B3-05. |
| Vista ligera | 56 556 triángulos en el conjunto. 1 131 120 bytes en crudo y 380 728 gzip, con topes de 1 136 500 y 380 750. |
| Visibilidad de la fachada | 498 rayos al binario verifican dintel, hoja y paño. Otros 60 verifican los marcos, barrotes y claros de las dos ventanas. |
| Resto del binario | Las 56 152 caras completamente exteriores al rectángulo XZ `[186,-25]–[211,3]` coinciden con la base en geometría, color y escenario. |
| Navegación | Se abrió la ficha de C28 en Chromium a 440 × 956, se pulsó «3D detallado» y se comprobó en primera persona la entrada exacta de P14 y el desplazamiento. |

El modelo detallado conserva las medianeras. La versión ligera omite siete caras totalmente tapadas por los cuerpos colindantes y conserva la cara superior de la terraza. Esto permite mantener el portal y ambos marcos en el presupuesto vigente. La vista ligera tiene 19 muros LOD registrados para B3-05 y 11 vanos. El margen comprimido es de 22 bytes. Al combinar el cambio con otra cuadra debe repetirse la generación del binario y la prueba de presupuesto. La nota visible de la ficha distingue las alturas estimadas y el uso hipotético de los tres equipos.

El panorama también muestra una placa y luminarias. El modelo no individualiza esos accesorios ni los cables de la terraza y representa la piedra mediante color plano. Para fijar el detalle fino del portal y de Obregón se requieren tomas frontales cercanas. Para certificar alturas o anchos se requiere levantamiento.

La foto de P14 respalda la continuidad de la piedra por encima de la puerta azul, la zona oscura enrejada superior y dos ventanas altas. La tercera ventana se extrapola en el tramo oculto. En Obregón, la toma rasante sustenta el volumen beige y su remate, pero no una medida ni un inventario exacto de vanos. Conservar el cotejo visual y el dictamen independiente al integrar en la revisión final.

## Fuentes

- Panorama Street View de la ruta R-001 (Obregón), punto 14 (`public/recorrido/ywXPe_aoOm7HUa9l5NTdfg.jpg`), al poniente de Abasolo: frente de Abasolo y esquina. Orientación del visor (u=0.5 = norte) y horizonte corregido con `roll.json`.
- Panorama de la ruta R-002, punto 1 (`TMvGKzSUcJSVhkTRRxjHIA.jpg`), en Abasolo al norte: el frente visto de lejos, tapado en parte por los edificios del norte de la cuadra.
- Aérea Esri World Imagery, zoom 19 (`calco/referencia.webp`, 0.26 m/píxel) y recorte `ajuste-visual/C28.jpg`.
- Registro de inventario `evidence/B3-05/20261006-01-cierre.json` («Obregón–Abasolo · cuerpo del borde oriental», planta ±3 m) y calzada AB-E de Abasolo (`street-round.json`): Abasolo al poniente y Obregón al sur.

## Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 51/B3-05, único registro de la cuadra 13, en la esquina Obregón–Abasolo. Dos panoramas del recorrido y aérea. |
| 2. Forma | La planta de inventario era una caja de 6.2 m corrida 2–3 m al noreste. Pasa a cuatro secciones a ±1 m: la esquina gris, con su frente a Abasolo sobre la línea de lote (la foto pone la esquina en el vértice del lote); el cuerpo beige de Obregón, en la franja junto a la banqueta; el cuerpo blanco del norte y el oriente, hasta la franja oscura de x≈211 que lo separa del vecino; y el cuarto gris de la azotea. La planta de inventario queda como registro. |
| 3. Alturas | Medidas por ángulo en la foto con la cámara a 2.5 m: remate de la esquina a ≈4.3 m (9.0° a 11.2 m) y del cuerpo beige a ≈3.6 m (4.5° a 14.1 m), ±0.4 m; cuarto de azotea ≈2.2 m sobre la cubierta (6.5 m). El cuerpo blanco no se ve desde la calle: 4.0 m por tipología. |
| 4. Fachada | Observado en Abasolo: portal de piedra con puerta azul clara cerca de la esquina, dos ventanas altas de marco blanco con reja y remate claro, en las mismas columnas que la foto desde su cámara. Por continuidad: una tercera ventana donde el muro con mural de enfrente tapa la foto. Obregón: casa de un nivel en beige (la foto la ve rasante). Muro ciego del cuerpo blanco detrás del beige. 11 vanos. |
| 5. Material y azotea | Muro gris pizarra, puerta, marcos y piedra estimados a pleno sol desde la foto a la sombra; terraza con piso de terracota medido (#c39579) y seis macetas; cubiertas blancas en #e6e2d6 y franja beige #ccc4b1; tres equipos representados como tinacos, con función hipotética. |
| 6. Conjunto y ligero | Secciones dentro del lote; vecinos idénticos por firma de triángulos; vanos alcanzados desde la calle; ancla del registro sobre la cubierta de la esquina; LOD en la vista ligera; foto frente al modelo desde la misma cámara; mismas cámaras de calle antes y después; vistas de Blender y GLB. |

Ficha con fuentes, alturas, trazado, frentes, colores medidos, límites y hashes: [ficha.json](../public/levantamiento/evidence/C28/20261110-modelado/ficha.json).

## Vista ligera · registro de noviembre

Con el 51, la vista ligera queda en 994,660 bytes / 337,316 gzip (antes 987,300 / 334,959 en main b50f486, ya con las cuadras 1–8, 10, 18 y 29–33), bajo el techo por edificio de fábrica (84 edificios: 1,140,000 bytes / 382,000 gzip).

## Límites

- Posiciones de los vanos a ±1 m: el frente de Abasolo se ve en ángulo rasante; la tercera ventana es por continuidad.
- La fachada de Obregón sólo se ve rasante; sus vanos son tipológicos. El gris de la esquina dobla ~1 m sobre Obregón y luego sigue el cuerpo beige.
- La cubierta de la esquina queda bajo los árboles de Abasolo; se toma blanca como su parte visible.
- El cuerpo blanco del norte y el oriente no se ve desde la calle (altura tipológica).
- El resto de la cuadra C28, al oriente y al norte, no está en el inventario de 139 y queda sin volumen.
- En esta aérea el sol viene del este; las franjas oscuras no se usan como medida.

## Siguiente paso de evidencia

Una toma frontal de Obregón confirmaría los vanos del cuerpo beige y si el cuerpo blanco tiene un segundo nivel.

## Reproducir el candidato de diciembre

Desde la raíz del worktree con las dependencias de `package-lock.json` disponibles:

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-seguimiento-3d.mjs
node scripts/generar-vista-ligera.mjs
python3 scripts/blender-c28.py --exigir-portal --json /tmp/c28-python.json
blender -b --factory-startup --python-exit-code 1 -P scripts/blender-c28.py -- --exigir-portal --blend /tmp/c28.blend --json /tmp/c28-blender.json
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
node scripts/pruebas-board-walk-entry.mjs
```

El script usa Node para leer el módulo y compilar las mallas reales de B3-05 en la fábrica del tablero. Python valida plantas, alturas, vanos y cotas de cubierta. Blender genera la escena de inspección con la banqueta y las ocho cámaras del expediente. Para reproducir la comparación fotográfica, seleccionar `foto-r001-14`. La escena de inspección contiene la unidad y su banqueta. Para comprobar las oclusiones por edificios vecinos, usar el visor completo.

## Comandos del registro de noviembre

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/exportar-escena-c08.mjs /tmp/escena-c28.json C28
python3 scripts/renderizar-evidencia-paramento.py /tmp/escena-c28.json /tmp/vistas-c28 public/levantamiento/evidence/C28/20261110-modelado/camaras.json
python3 herramientas/blender/render-revision.py /tmp/escena-c28.json public/levantamiento/evidence/C28/20261110-modelado/camaras.json /tmp/blender-c28
```
