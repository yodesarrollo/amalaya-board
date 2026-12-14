# Paisajismo y equipamiento propuesto para PAC

**Revisión A4 · 14 de diciembre de 2026 · base 82f05ac.** La ambientación de esta capa es una propuesta de diseño. La vista actual empieza con la capa desactivada. El interruptor de propuesta existente controla también sus colisionadores.

## Piloto en Sufragio Efectivo

[R-001/P14](C18-MODELADO.md) corresponde al paño azul de 124/C3-09. Para el control se empleó la posición de referencia 29.0760528, −110.9528858, convertida a X 177.808, Z 6.901 del modelo, con rumbo de revisión de 215.5°. La [cámara de la caminata](../public/levantamiento/c18-caminata.js) está en X 173.440, Z 19.285 con rumbo 232°. Se mantuvieron separadas.

En un sector de control de ±35° hasta 20 m aparecen las bases propuestas de cuatro bolardos (índices 210, 221, 242 y 244), a distancias horizontales del modelo de 9.31, 10.36, 17.58 y 18.10 m. El sector se eligió para detectar posibles oclusiones. El cálculo angular no comprueba visibilidad. **GRIS para correspondencia de estos objetos con la calle** hasta contar con evidencia del mismo frente, ancla y dimensiones verificadas. La evidencia del paño azul no documenta por sí misma estos bolardos.

## Cambios de dibujo

- Las 21 copas tienen bifurcaciones y bordes irregulares con dos portes inspirados en mezquite y palo verde. Seis muestran floración amarilla en ambos niveles. Las 13 jardineras conservan sus rosetas de agave.
- Cinco de los 39 postes incorporan un transformador ilustrativo con ménsula y conexiones. Los 21 tendidos mantienen sus extremos y flecha. Las piezas eléctricas carecen de validación de ingeniería.
- De las 111 luminarias, 18 reciben una placa de información sin nombres de calles ni indicaciones de tránsito. Se conservan las canastillas en otros apoyos.
- Las ocho bancas tienen remates de madera en los apoyabrazos de detalle completo y un travesaño bajo el asiento móvil. Se simplificaron los perfiles de los 116 bolardos con banda ámbar. Las 99 rejillas siguen sin cambios.

Las variantes se eligen mediante la semilla de cada apoyo. Las especies, la floración, el equipamiento y sus dimensiones son decisiones de diseño. Los 407 [sitios](../public/levantamiento/urbano-sitios.js) conservan posición y orientación. El [constructor](../public/levantamiento/urbano.js) mantiene los lotes espaciales y un material compartido, sin texturas adicionales. Se conserva el recorte móvil a 100 m. No se añadió instanciación GPU al contrato de triángulos de los dos visores.

## Prueba reproducible desde el repositorio

```sh
node scripts/paisajismo-pac.mjs
node scripts/ubicaciones-urbanas.mjs
node scripts/pruebas-entorno.mjs
```

El primer control comprueba el sector piloto, la repetibilidad por semilla, la envolvente de copas y la coincidencia de variantes entre niveles. El segundo regenera en memoria los sitios con 33 superficies, compara su huella digital y contrasta vértices de las dos variantes con los volúmenes del modelo. El tercero valida geometría, material, navegación y activación de colisionadores.

| Medida de la capa en la prueba A4 | Base 82f05ac | Revisión |
|---|---:|---:|
| Triángulos completos, límite inferior a 70 000 | 65 861 | 65 855 |
| Triángulos móviles antes del recorte, límite inferior a 35 000 | 31 032 | 30 867 |
| Lotes del modelo completo | 56 | 56 |
| Obstáculos propuestos | 308 | 308 |

Los tres controles pasaron con 621 posiciones de navegación, 452 tramos y 66 anclas de rutas. El validador obtuvo márgenes de cámara y paso de 1.146 y 0.605 m del modelo. El resultado cubre las comprobaciones programadas, sin certificar accesibilidad, fidelidad fotográfica ni rendimiento en dispositivo. El recuento de la capa incluye el piso y puede cambiar con otras entregas. Solo árboles, jardineras y mobiliario suman 59 117 y 27 683 triángulos en los dos niveles.

## Corrección P14 · luminaria de la explanada de C22

**Observado en el primer plano de R-001/P13 y P14.** Fuste metálico gris, horquilla superior y luminaria circular. En P14 se distingue además el pedestal cuadrado. La [lámina de fachada](evidencia/C18-20261210/124-foto-y-modelo.jpg) corta la corona. Las dos panorámicas completas del recorrido permitieron inspeccionarla. La luminaria aparece delante del paño azul en perspectiva y pertenece al primer plano de la explanada del otro lado de la calle. El cable visible se deja pendiente de identificar el segundo apoyo.

**Estimación de posición.** Se tomaron columnas del fuste cerca del ecuador de las panorámicas originales, sin rectificar el horizonte, y se trazaron dos semirrectas desde las posiciones de [la ruta](../public/recorrido/red.json). Para la columna c el rumbo es (180° + 360° × c / 2048) módulo 360°. La dirección local XZ es (seno del rumbo, −coseno del rumbo).

| Estación | Panorama | Columna | Rumbo aproximado |
|---|---|---:|---:|
| P13 | c_zMMTJvaks8XyIRT6mJCQ | 1731 | 124.28° |
| P14 | ywXPe_aoOm7HUa9l5NTdfg | 179 | 211.46° |

Las dos líneas se cruzan en X 174.436, Z 12.411, en metros locales. Los tres decimales sirven para reproducir el dibujo. Al desplazar ambas columnas ±2 píxeles el cruce cambia hasta 0.067 m. Este ensayo solo considera la lectura de columnas. No incluye errores de posición, orientación, cosido ni nivelación de los panoramas. No hay levantamiento topográfico del apoyo. El fuste y la altura total de dibujo de 6.219 m son estimados. La base descansa a Y −0.025 en WebGL y 0 en móvil, cotas de la superficie central del modelo. El acabado de la explanada y la tapa se resuelven en [suelo PAC](../public/levantamiento/suelo-pac.js).

**Aplicación.** La [luminaria observada](../public/levantamiento/poste-p14.js) se añade una sola vez en la calle revisada, independientemente del interruptor de la propuesta. La versión previa conserva la escena anterior. Sus 296 triángulos completos y 196 móviles son independientes del presupuesto de la capa propuesta. Se comprobó que no hay un apoyo propuesto a menos de un metro. No se añadió un colisionador a la navegación libre. El margen calculado desde el perímetro conservador del pedestal hasta las guías de paso es 4.936 m.

**Control.** Ejecutar `node scripts/paisajismo-pac-p14.mjs` y `node scripts/suelo-pac.mjs`. En Chromium local se generaron 12 capturas del motor ligero, dos tamaños por estación (440 × 956 y 1120 × 700) y tres estados (previa, calle y calle con propuesta). La apertura horizontal compartida fue 80°, inclinación 0°, rumbos 215.5° para P14 y 124.28° para P13. En P14 móvil se distinguen un único fuste, su base y la corona en los dos estados revisados. En la vista apaisada de P14 la corona queda fuera del cuadro. La correspondencia métrica y el dictamen independiente quedan pendientes.
