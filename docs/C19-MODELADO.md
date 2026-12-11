# C19 · Cuadra 29 · Verificación de diciembre · M8-50

**Producción geométrica verificada para nueve edificios, 22 cuerpos y 60 vanos.** El cierre de integración sigue abierto por la caminata WebGL de extremo a extremo y la compilación global. Se comprobó la revisión candidata de Ola 5 sobre `0835523d114b6c4b9576356f11a184b1d66b1cee` (PR #157). La escena detallada y el binario móvil se auditaron por separado. El paquete es el parte de producción para revisión e integración.

## Encaje de 103 y correcciones en los vecinos

La planta de inventario de octubre de **103/C2-09** ocupaba 109.0160 m². De ellos, 21.7832 m² quedaban fuera de la manzana INEGI `2603000013371021` y 2.2349 m² sobre la banqueta modelada. Esto explica el 80.0183 % de encaje y la marca de revisión que conserva `cuadras/asignaciones.json`. El retrazo de noviembre ya solucionaba el desborde. Su cuerpo tiene 118.5375 m² y se separa 0.149675 m de la banqueta. Al incluir rejas, pretiles y remates, quedan **0.008675 m a la banqueta y 0.393371 m al límite INEGI**. La revisión de diciembre conserva la geometría de 103. Estas distancias pertenecen al modelo, cuya fuente aérea tiene una incertidumbre de trazado aproximada de ±1 m para las unidades retrazadas y ±3 m para las tres plantas de inventario.

La malla base tenía un cruce de proyecciones de 0.01413 m² entre 104 y 105. Las rejas de 109 y 110 invadían en proyección 0.04830 m² y 0.02415 m² de banqueta. Se abrió una junta técnica de 0.10 m en el borde poniente de 105 siguiendo sus líneas de frente y fondo. En las caras de 109 y 110 que daban sobre la banqueta se retranquearon 0.04 m las rejas y sus travesaños. En 109 también se ajustó el remate superior para mantenerlo dentro al cuantizar el LOD en celdas de 0.05 m. La foto no permite medir esas juntas o perfiles.

**Resultado de la malla detallada.** Los 36 pares de edificios tienen proyecciones sin área común. Ninguna malla de C19 sale de la manzana ni pisa la superficie de banqueta. El cálculo une las proyecciones X/Z de todos los triángulos visibles por propietario, incluidos los salientes. Una proyección disjunta descarta volumen compartido a cualquier altura. La banqueta se mide contra su superficie y huecos en `ajuste-visual/cuadras.json`. El límite INEGI procede de `cuadras.json` y representa la manzana completa.

| Unidad | Cuerpos | Vanos | Triángulos detallados | Triángulos móviles | Cuerpo a banqueta (m) | Malla a banqueta (m) | Malla a INEGI (m) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 103 / C2-09 | 1 | 7 | 1,256 | 94 | 0.1497 | 0.0087 | 0.3934 |
| 104 / C2-10 | 1 | 2 | 380 | 50 | 0.3395 | 0.1993 | 1.2992 |
| 105 / C2-11 | 1 | 1 | 196 | 44 | 0.3378 | 0.2278 | 1.3274 |
| 106 / C2-12 | 11 | 30 | 5,972 | 785 | 0.3354 | 0.1944 | 1.2939 |
| 107 / D2-11 | 3 | 5 | 1,016 | 124 | 0.3682 | 0.2558 | 0.9491 |
| 108 / D2-12 | 2 | 5 | 992 | 146 | 0.3001 | 0.1591 | 0.3703 |
| 109 / D2-13 | 1 | 3 | 596 | 61 | 0.1200 | 0.0100 | 0.2404 |
| 110 / D2-14 | 1 | 4 | 696 | 67 | 0.1200 | 0.0100 | 0.2400 |
| 111 / D2-15 | 1 | 3 | 540 | 56 | 8.5046 | 8.5046 | 9.3324 |

**Comprobación sobre el binario móvil.** Las 1,427 caras atribuidas a C19 se decodificaron en coordenadas reales de archivo. Sus proyecciones caben dentro de INEGI, evitan la banqueta y quedan separadas en los 36 pares. El menor margen móvil a banqueta es 0.010890 m (110). En 103 es 0.030767 m y en 109 es 0.026186 m. En el modelo detallado el par más próximo es 103–104 (0.037900 m). En el binario es 104–105 (0.063246 m).

La suma de C19 es **11,644 triángulos detallados y 1,427 móviles**. El conteo de la escena excluye los 29,199 triángulos de contexto. Los intervalos por unidad del binario se obtuvieron instrumentando la escritura del generador y comprobando igualdad byte por byte con el archivo servido. El nivel ligero representa los vanos tipológicos con paneles. Las rejas y los espesores se inspeccionan en el recorrido detallado.

## Evidencia arquitectónica

Se cotejaron el mosaico georreferenciado `calco/referencia.webp`, su recorte `ajuste-visual/C19.jpg`, la superficie de banqueta y el inventario individual. El paquete contiene nueve comparativas con el mismo encuadre y norte arriba. En cada una se distinguen la fotografía original, la fotografía con el trazo y el render ortográfico final. Se revisaron 63 JPEG de `public/recorrido`. De ellos, 39 tienen posición en `rutas.json` o `puntos.json`; los 24 restantes carecen de ancla en esos índices. Ninguna toma permitió atribuir con certeza el frente de una unidad de C19.

| Fuente o rasgo | Alcance verificado |
|---|---|
| Aérea | Colores y quiebres de cubierta, jardín, carril, explanada y patios de 106–108. Los recortes y sus hashes constan en el índice de comparativas. |
| Alturas y fachadas | Un nivel, 4.0 ±0.7 m, vanos, puertas, rejas y colores de muro son estimaciones tipológicas. Los nueve registros del visor lo indican. |
| Cubiertas de 104 y 105 | Su continuidad se modela como hipótesis. Una toma oblicua permitiría distinguir losa y patio techado. |
| Equipos de 106, 107 y 108 | Se observan 15, 1 y 3 puntos oscuros. La forma se representa como tinaco. Su función es hipótesis. Los 19 cuerpos conservan tapa en el binario móvil. |
| 109, 110 y 111 | Se conservan las plantas de inventario. La vegetación y las sombras limitan el cotejo de bordes, particularmente en el extremo poniente de 111. |

Las **18 cámaras** comprenden seis perspectivas de calle, tres aéreas históricas y nueve ortográficas individuales. Las de calle sirven para inspeccionar el modelo. Se puede verificar la fachada real con tomas desde Sufragio Efectivo (103–106), Juan Álvarez (103 y 107–110), Garmendia (106) y la explanada sur para el anexo 111.

## Recorrido y pruebas

- **Patios y azoteas.** Cinco sondeos en cada uno de ocho espacios abiertos dan 40 puntos sin cubierta. Diez controles positivos alcanzan cubierta a 4.05 m. Se verificaron cinco puntos en cada uno de los 19 equipos. La prueba trabaja con la capa actual del binario cuantizado. La lámina `evidencia/pruebas/C19-sondeos-aerea.jpg` sitúa los sondeos en la foto.
- **Ficha y caminata.** El enlace «3D detallado» conserva `cuadra=C19`, el ID exacto de edificio y el modo caminable. En las nueve entradas el motor de colisiones permitió un metro en cada uno de los cuatro sentidos, sin deriva al aparecer. El rayo frontal alcanza el edificio solicitado en 9/9 entradas. Para 111, el primer impacto desde Felipe Salido es su fachada sur a 34.11 m. Las nueve reconstrucciones frontales de diagnóstico en `evidencia/visor/frentes/` utilizan las poses de entrada y la malla final. El centro de las nueve vistas alcanza el propietario correcto. Estas imágenes se renderizaron en CPU. Se cotejaron 41 huellas OSM contra las secciones de los nueve propietarios.
- **Celular.** Chromium emulado en Linux a 440 × 956 abrió 9/9 fichas y verificó los dos enlaces al ID correcto. 0/9 caminatas acreditadas de extremo a extremo en WebGL. El proceso de render se interrumpió antes del acuse world-ready y antes de medir un desplazamiento táctil. El expediente conserva la fase, el estado HTTP y los hashes en `evidencia/visor/diagnostico-navegacion.json`. La ejecución fue local. Quedan pendientes el dictamen independiente y la comprobación del despliegue en la etapa de integración.
- **Presupuesto.** El modelo global contiene 57,677 triángulos (57,653 de la capa actual), ocupa **1,153,540 B** de 1,154,000 B y **386,531 B gzip** de 387,000 B. Las diferencias son 460 y 469 B. Frente a la base, el archivo disminuye 80 B en crudo y 12 B gzip, con cuatro triángulos menos. Los 56,250 registros de triángulos ajenos a C19 conservan exactamente su contenido y su orden. El límite es estricto. SHA-256 del binario `d5d02056ec2ce0ee1b21c81132af59ed354c27304174c3a38dbe5bfd3439e487`.
- **Reproducción.** Se acreditaron 56 de las 62 baterías de la suite general entre la corrida inicial y los reintentos aislados. Quedaron pendientes material84, overlay-c10, fuentes-c10 y modelo87/88/89. La compilación de Vite transformó los 1,588 módulos y el sistema terminó el proceso con SIGKILL (137) antes de emitir la distribución completa. Los logs y el desglose por unidad están en `evidencia/pruebas/` del ZIP. Se ejecutaron `pruebas-fabrica.mjs`, `pruebas-lod-ligero.mjs` y `pruebas-vista-ligera.mjs`. El paquete incluye la escena, los renders, las comparativas, los resultados geométricos completos y los dos medios de restauración Git.

## Reproducir el candidato

Desde el checkout del candidato, con Node y las dependencias del lockfile, Blender 4.3.2, GDAL/OGR con GEOS, NumPy, Pillow y Playwright/Chromium para la prueba de navegador:

```sh
npm ci
npm run build
npm run pruebas
mkdir -p /tmp/auditoria-c19
node scripts/exportar-c19.mjs /tmp/auditoria-c19/escena.json
blender -b -t 4 --factory-startup --python-exit-code 1 -P scripts/blender-c19.py -- --exportado /tmp/auditoria-c19/escena.json --salida /tmp/auditoria-c19/blender --python /usr/bin/python3
python3 scripts/atribuir-c19-ligero.py /tmp/auditoria-c19/rangos.json
/usr/bin/python3 scripts/medir-c19.py public/levantamiento/modelo-ligero.bin /tmp/auditoria-c19/encaje-movil.json --rangos-binario /tmp/auditoria-c19/rangos.json
/usr/bin/python3 scripts/pruebas-c19-entradas.py /tmp/auditoria-c19/escena.json /tmp/auditoria-c19/entradas-osm.json
python3 scripts/comparativas-c19.py /tmp/auditoria-c19/escena.json /tmp/auditoria-c19/blender /tmp/auditoria-c19/comparativas
```

## Registro histórico del 10 de noviembre de 2026

Cierre del 10 de noviembre de 2026. Versión aceptable a la realidad según la única foto disponible, la aérea; mismo ciclo que [C14](C14-MODELADO.md), [C09](C09-MODELADO.md) y [C15](C15-MODELADO.md) con la [fábrica de fachadas](FABRICA-FACHADAS.md). Medidas visuales, no métricas.

## Fuentes

- Aérea Esri World Imagery, zoom 19, mosaico `calco/referencia.webp` (georreferenciado; 0.26 m/píxel) y recorte `ajuste-visual/C19.jpg`.
- Registros de inventario `evidence/C2-09…C2-12` y `evidence/D2-11…D2-15/20261006-01-cierre.json` (plantas ±3 m, trazadas sobre otra imagen satelital de fecha no verificada).
- Banqueta de C19 (`ajuste-visual/cuadras.json`): define la línea de fachada para detectar las caras a la calle.
- Sin foto de calle en el repositorio (ni panorama del recorrido dentro de C19); el levantamiento desde la nube no alcanza Street View.

## Seis pasos

| Paso | Resultado |
|---|---|
| 1. Identidad y evidencia | 103/C2-09 esquina Sufragio Efectivo–Juan Álvarez; 104/C2-10 y 105/C2-11 frente de Sufragio Efectivo; 106/C2-12 conjunto de Sufragio Efectivo a Garmendia; 107/D2-11, 108/D2-12, 109/D2-13 y 110/D2-14 sobre Juan Álvarez; 111/D2-15 anexo interior detrás de 110. Sólo aérea; sin foto de calle. |
| 2. Forma | En los frentes de Sufragio Efectivo y de Juan Álvarez la planta de inventario difiere 2–5 m de la aérea: cubría el jardín (104), el carril de estacionamiento con autos (105) y los patios de 106, y dejaba fuera azoteas (103 hacia el oriente, el tramo de 107 junto a la esquina, el bloque oriental de 108). Esos seis registros pasan a secciones trazadas a ±1 m sobre la aérea (como 94/D2-20): 103 en una, 104 y 105 en la franja de muros de Sufragio, 106 en once cuerpos alrededor del patio central, 107 en tres y 108 en dos. Patio central, patio oscuro, pozo de luz, carril de estacionamiento, jardín y explanada sur quedan abiertos. 109, 110 y 111 coinciden con la aérea dentro de ±3 m y conservan su planta. Las plantas de inventario quedan como registro. |
| 3. Alturas | Tipológicas: 4.0 m en todas las secciones (mediana de los frentes de un nivel del centro con Street View; ningún registro dice «cuerpo bajo»); ±0.7 m. |
| 4. Fachada | Casa de un nivel en las caras a la calle (detectadas contra la banqueta: Sufragio Efectivo, Juan Álvarez y Garmendia); barda con portón en 105 y donde la lámina gris de 106 llega a Garmendia; casa de un nivel en las caras visibles desde un espacio abierto (106 hacia el carril de estacionamiento; cara sur de 110 y 111 hacia el estacionamiento). Caras a patios y jardines, lisas. 60 vanos. |
| 5. Material y azotea | Color de techo mediano medido por sección: azoteas blancas en #e6e2d6 como en C09, C14 y C15; 104 #9a967a (moteado), 105 #403929 (oscuro), techo rojo #dda390, ala oriente #dadad1, lámina gris verdosa #a0b1a1, lámina azulada #cfd6ce, nave suroeste #deddcf, cubierta gris de 107 #c3bdab, 109 #c5c6b8, 110 #7e8074 y 111 #e1dcd0. Color de muro estimado; pretiles en las azoteas planas (no en techo rojo, láminas ni el cuarto del patio); 19 tinacos en los puntos oscuros vistos (15 en 106, 1 en 107, 3 en 108). |
| 6. Conjunto y ligero | Secciones dentro del lote y sin enciman; vecinos idénticos (firmas por edificio); 60 vanos alcanzados desde fuera; anclas de los nueve registros sobre cubierta; vista ligera con LOD. |

Ficha con fuentes, trazado, frentes, equipos, anclas, límites y hashes: [ficha.json](../public/levantamiento/evidence/C19/20261110-modelado/ficha.json).

## Anclas de etiqueta

El ancla de inventario de 104/C2-10 caía sobre el jardín y la de 105/C2-11 sobre un auto estacionado en el carril. Para que la etiqueta quede sobre su cubierta, `anclas-geometria-actual.json` registra para esos dos IDs el centroide de su sección (mecanismo de «geometría vigente por ID»); la asignación a la cuadra no cambia. `scripts/pruebas-identificacion.mjs` lo comprueba.

## Vista ligera

Con C19, la vista ligera queda en 916,400 bytes / 303,199 gzip (antes 891,460 / 293,480), dentro del techo de 1 MB / 325 KB.

## Límites

- Sin foto de calle: vanos, puertas, colores de muro y alturas son tipológicos, no observaciones.
- Contornos a ±1 m. En 104 y 105 la aérea muestra muros con divisiones; no distingue si el interior es losa o patio techado: se modela cubierta continua con el color medido.
- Las secciones de 106, 107 y 108 se asignan a su registro por contigüidad con su planta de inventario; no se afirma propiedad ni división predial.
- En esta aérea el sol viene del este: las bandas oscuras sobre Sufragio Efectivo son asfalto y arbolado y no se usan como sombra.
- La aérea muestra un cobertizo en el jardín, al oriente de 108–109, y bardas en el terreno abierto al sur de 106, fuera del inventario de octubre: se mantienen fuera del conteo de 139.

## Siguiente paso de evidencia

Con una toma de calle de Sufragio Efectivo, Juan Álvarez y Garmendia se sustituye la tipología por los vanos reales sin tocar volúmenes; una vista de 104 y 105 confirmaría si su interior está techado.

## Comandos

```sh
node scripts/preparar-paramento.mjs
node scripts/generar-vista-ligera.mjs
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/exportar-escena-c08.mjs /tmp/escena-c19.json C19
python3 scripts/renderizar-evidencia-paramento.py /tmp/escena-c19.json /tmp/vistas-c19 public/levantamiento/evidence/C19/20261110-modelado/camaras.json
python3 herramientas/blender/render-revision.py /tmp/escena-c19.json public/levantamiento/evidence/C19/20261110-modelado/camaras-blender.json /tmp/blender-c19
```
