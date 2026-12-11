# M8-44 · Cuadra 23/C12 · Pino Suárez y Rosales

Revisión del Alfil sobre `0835523d114b6c4b9576356f11a184b1d66b1cee` de `yodesarrollo/amalaya-board`. La manzana INEGI 2603000013371018 contiene 79/D1-03 y 80/D1-04. La unidad 81/C1-12 pertenece a C06 y sirve de control de regresión. El candidato se entrega para dictamen independiente.

## Revisión R2 del paño norte

Base `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30` con C22 y C23. Punto de partida de C12 `172e0f3c56886432569fc30807643a67f45873d4`. Las secciones siguientes conservan el expediente y las mediciones de R1.

El casco opaco de los dos paños acristalados de D1-03 se retranquea 0.10 m al exportar la vista ligera. El desplazamiento equivale a dos pasos de la rejilla de 0.05 m. Las cuatro franjas de vidrio, sus marcos, la malla detallada y las colisiones conservan sus firmas. Desde la cámara `CAM-79-norte`, los 16 rayos de control dan primero vidrio tanto en el recorrido detallado como en el binario canónico. La transferencia del visor móvil `delta-caras-v1` se expande a esos mismos bytes.

`node scripts/pruebas-c12-firmas.mjs` reproduce los rayos y las 19 firmas del visor ligero. El mismo comando con la URL de `levantamiento/` verifica los bytes HTTP. El ZIP R2 incluye las comparativas de cámara fija y las tomas identificadas en ambas direcciones hacia C05, C06, C10, C11 y C13.

## Encuentro vial de D1-03

El aviso de asignación describe bien el problema original. Repetí la intersección con los polígonos INEGI usando los seis vértices de `sheet-plan-data.js`. El 54.75 % de los 568.92 m² cae en C12 y el 12.75 % en C05. El mundo caminable ya aplicaba la corrección de seis anclajes de `ajuste-visual/cuadras.json`. La traza sigue la cubierta clara y libera el pavimento que la planta original incluía al noroeste.

La planta efectiva ocupa 333.10 m². El 100 % queda dentro del perímetro de suelo interpretado para C12 y el 0 % invade la manzana vecina. INEGI contiene el 94.33 % de la planta efectiva. La diferencia de 18.88 m² refleja dos límites con distinta finalidad. Conservamos la asignación original y documentamos su revisión. La escena usa la corrección una sola vez. [Encaje sobre la aérea](../public/levantamiento/evidence/C12/20261209-modelado/encaje-c12.jpg)

| Medida en el modelo | 79 · D1-03 | 80 · D1-04 |
|---|---:|---:|
| Planta efectiva | 333.10 m² | 244.88 m² |
| Distancia mínima desde la planta a la banqueta | 0.120 m | 0.126 m |
| Distancia mínima desde la malla completa a la banqueta | 0.120 m | 0.027 m |
| Distancia mínima desde la malla completa a la calzada | 0.527 m | 1.127 m |
| Proyección de la malla sobre banqueta / calzada | 0 / 0 m² | 0 / 0 m² |
| Triángulos del edificio en Blender 4.3.2 | 5,724 | 1,520 |

Las 139 huellas del inventario estuvieron disponibles. Cada unidad de C12 se cotejó con las otras 138. Ambas registraron 0 m² de intersección. Los vecinos más cercanos por huella son D1-08, a 11.594 m de 79, y D1-06, a 20.880 m de 80. [Resultados de planta y OSM](../public/levantamiento/evidence/C12/20261209-modelado/encaje-c12.json)

La distancia mínima entre las mallas completas es **21.468 m**. Sus proyecciones horizontales son disjuntas incluso con cornisas, jambas, bandas y rejas. Esto demuestra cero solapes volumétricos entre ambos edificios. Las superficies de suelo y las uniones constructivas internas se comprueban por separado. La banqueta es una superficie interpretada. Un retiro de 2.7 cm en la escena merece conservarse como dato de reproducción, pues la imagen carece de precisión para acreditar esa cota en campo. [Mediciones y cámaras](../public/levantamiento/evidence/C12/20261209-modelado/mediciones-c12.json)

## Fachadas y límites de evidencia

| Edificio | Qué se observa | Qué se estimó |
|---|---|---|
| 79 · Llantera de la glorieta | En marzo de 2025 se ven la esquina acristalada con montantes, las franjas azul y amarilla, el muro lateral claro y la reja en el vano oriental. | Altura nominal de 6.2 m, radios de la curva, subdivisión de vidrios y profundidad del vano. |
| 80 · Ala del estacionamiento | El norte muestra el portón y el panel azul en mayo de 2024. El oeste muestra un muro claro con juntas en enero de 2026. Al este se alcanzan a ver vanos altos en diciembre de 2023. | Altura nominal de 6.2 m y nueve módulos orientales. La barda oculta la parte baja. Las huellas de acabado visibles en el oeste carecen de relieve medido. El estacionamiento permanece abierto. |

En 80, la banda clara de la cubierta aparenta un desfase de unos 4–5 m al este respecto de la planta del inventario. Las fotos de norte y oeste sitúan el muro junto a la banqueta arbolada. Se conservaron los cuatro anclajes auditados. Para corregirlos haría falta ubicar el desplante, separado de la cubierta, la sombra y el posible paralaje. [Comparativa aérea de 80](../public/levantamiento/evidence/C12/20261209-modelado/80-cenital.jpg)

La referencia común es Esri World Imagery / Vantor, zoom 19. Los metadatos intersectan capturas del 13 y 16 de enero de 2024. Las vistas de calle provienen de seis fotos con posición, rumbo y fecha. Se revisaron 63 imágenes de `public/recorrido/`, de las cuales 39 tienen estación en los índices. Las comparaciones de calle usan poses aproximadas. Las diez cámaras de Blender incluyen seis de calle, dos cenitales, una isométrica y una de control de la reja este de 79. Esta última retrocede 9 m conservando el rumbo para ver el vano completo. La altura de ojo y el encuadre pueden diferir de la captura. [Fuentes y hashes](../public/levantamiento/evidence/C12/20261209-modelado/fuentes-c12.json)

| Unidad | Norte | Oeste | Este | Aérea |
|---|---|---|---|---|
| 79 | [Esquina acristalada](../public/levantamiento/evidence/C12/20261209-modelado/79-norte.jpg) | [Muro y fascia](../public/levantamiento/evidence/C12/20261209-modelado/79-oeste.jpg) | [Reja oriental](../public/levantamiento/evidence/C12/20261209-modelado/79-este.jpg) | [Cubierta](../public/levantamiento/evidence/C12/20261209-modelado/79-cenital.jpg) |
| 80 | [Portón y panel](../public/levantamiento/evidence/C12/20261209-modelado/80-norte.jpg) | [Muro longitudinal](../public/levantamiento/evidence/C12/20261209-modelado/80-oeste.jpg) | [Vanos altos](../public/levantamiento/evidence/C12/20261209-modelado/80-este.jpg) | [Ala y estacionamiento](../public/levantamiento/evidence/C12/20261209-modelado/80-cenital.jpg) |

## Integración y vista ligera

Los módulos `c12-79-data.js` y `c12-80-data.js` se registran una vez. Cada uno declara `fabrica`, `liteLod`, las fuentes y un registro `hypothesis` que distingue lo observado, estimado y pendiente. En celular se simplifican cubiertas y muros ciegos. Las caras con vanos conservan la geometría que da profundidad a la perfilería, las jambas y las rejas.

Se contrastaron con la base las firmas del recorrido por propietario. En 79, 80 y 81 coinciden respectivamente **13, 19 y 19 mallas**, y **132, 205 y 107 cajas de colisión**. En el binario se verifican coordenadas y color de 19 familias de rasgos. Entre ellas están 202 caras de la reja oriental de 79 y 80 caras de la reja del portón de 80. Se comprobó también qué queda delante de la cámara. En el raster de profundidad del binario servido a 440 × 956, la reja este de 79 ocupa 2,402 píxeles desde la cámara de control. En la toma norte de 80 se leen 1,066 píxeles de reja y 8,752 del panel azul. [Prueba de visibilidad](../public/levantamiento/evidence/C12/20261209-modelado/visibilidad-440x956.json)

Los 40 rayos de fachada de la fábrica alcanzan al propietario correcto. Los dos extractos OSM del tablero contienen 46 huellas de edificio únicas. Las más próximas están a 130.07 m de 79 y a 95.79 m de 80. Ambas unidades conservan su propio modelo.

| Binario de todo el tablero | Base 0835523 | M8-44 | Techo de M8-44 | Margen de M8-44 |
|---|---:|---:|---:|---:|
| Bytes | 1,153,620 | 1,145,020 | 1,161,000 | 15,980 |
| Bytes gzip con Node | 386,543 | 383,807 | 389,500 | 5,693 |

La vista ligera sirve 57,251 triángulos. El recorrido por edificio parte de la estación norte atribuida a cada uno, a 180° para 79 y a 150° para 80. En Chromium 158 con ventana táctil de 440 × 956 se probó el flujo completo desde la ficha C12. En ambos casos, «3D detallado» abrió la clave seleccionada, mostró la estación correspondiente y situó la cámara en la coordenada GPS registrada. El desplazamiento comprobado al caminar fue de 0.732 m en 79 y de 0.718 m en 80, con cero errores de JavaScript. [Recibo de navegación](../public/levantamiento/evidence/C12/20261209-modelado/movil.json)

## Reproducción

Desde un checkout con las dependencias del proyecto instaladas, estos comandos regeneran activos, pruebas y evidencias. El control de plantas usa Python con Shapely y Pillow. Blender requiere acceso a GDAL/OGR con GEOS y al ejecutable de Node.

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-vista-ligera.mjs
node scripts/pruebas-c12-firmas.mjs
node scripts/pruebas-board-walk-entry.mjs
python scripts/c12-encaje.py /tmp/C12-encaje
blender -b -t 3 --python-exit-code 1 -P scripts/blender-c12.py -- /tmp/C12-blender
npm run pruebas
npm run build
```

Con la carpeta de salida de producción servida por HTTP, el verificador de firmas admite la URL de la carpeta `/levantamiento/`. El ZIP contiene además la escena editable, renders, comprobaciones del navegador móvil y los dos formatos de traspaso Git. La recepción del candidato, el dictamen, la integración y la publicación se registran por revisión exacta.

### Alcance de la verificación final

Los dos visores públicos del repositorio se sirvieron por HTTP local. La pasada general terminó 56 de 64 comandos con salida 0. Siete procesos recibieron la señal de terminación 137 y la prueba de fuentes C10 quedó incompleta. Se corrigió la ubicación del expediente C12 al formato fechado con un manifiesto de 16 hashes. Se verificaron por separado el cuerpo del verificador de publicación y los cinco módulos que importa al final. Vite transformó 1,588 módulos y la memoria disponible impidió completar la compilación de producción. El ZIP conserva los registros completos.
