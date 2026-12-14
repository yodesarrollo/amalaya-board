# Arquitectura del recorrido PAC

Base de comparación `82f05ac183d02df30d3e1fe22fd7a42f5d284d64`, binario ligero `d0717097b621` de 67 791 triángulos. El módulo de presentación se ejecuta en la vista mejorada. La vista previa conserva el modelo anterior. Ninguna de las cotas de este documento procede de un levantamiento de campo.

## Alcance comprobado

El cruce de `cuadras.json` e `identificadores-provisionales.json` produce 139 unidades únicas en 33 cuadras. Se modificaron 71 unidades en 21 cuadras. El resto conserva la geometría de partida. El CSV generado por las pruebas separa unidad, número, cuadra y alcance.

| Intervención | Unidades | Resultado geométrico |
|---|---:|---|
| Vanos rectangulares | 70 | 156 paños y 457 vanos, incluidos 28 paños y 71 vanos de C18 |
| C18/124 y C22/45 | Incluidas arriba | Reja, retorno azul y ajuste visual reversible del torreón |
| C24/64 | 1 adicional | Cinco vanos en Chihuahua y retorno estimado sobre Abasolo |
| C41 y C65 | Fuera de las 139 | Volúmenes de referencia de Mercado Municipal y Catedral Metropolitana |

Los 457 vanos recuperan en la malla ligera jambas, antepechos y dinteles con el retranqueo de 0,125 m de la malla detallada. Se exigió coincidencia del paramento, del cierre y de sus cuatro esquinas en la misma unidad. El motor WebGL conserva la geometría de estos vanos y modula el sombreado de sus aristas interiores. Se excluyeron portales especiales, arcos, solapes, extremos dudosos y triángulos ambiguos.

Cinco rayos por abertura, lanzados a un centímetro del muro, alcanzaron el plano esperado en ambos motores. En el móvil tampoco apareció geometría interpuesta en el hueco en esos 2 285 sondeos. El desvío máximo contra la profundidad de diseño en WebGL fue inferior a 0,000008 m. Estas precisiones describen la conversión entre mallas. La correspondencia fotográfica exige una comprobación independiente desde la calle.

## Piloto C18 y torreón de C22

En R-001/P14, panorama `ywXPe_aoOm7HUa9l5NTdfg`, se conservan latitud 29,0760528 y longitud −110,9528858. La comparación frontal usa rumbo 215,5°, inclinación 0°, campo horizontal 80° y ojo del modelo a 1,74 m. El frente de 124, unidad C3-09, muestra dos ventanas protegidas y puerta con visera. La segunda reja adapta el patrón existente a la ventana poniente. Se estima la continuidad del azul sobre el retorno. Se conserva pendiente identificar la unidad ocre que asoma detrás de la esquina.

La esquina de 45, unidad C3-03, ocultaba la ventana poniente, la puerta, la visera y el centro del frente de 124. Se conservó su encuentro con la medianera en X 165,6 y Z 12,72 y el intervalo vertical de 0,05 a 5,65. El ajuste de presentación curva el cuerpo y distingue la losa volada, las aberturas y el coronamiento pétreo. Los seis arcos ciegos siguen la ficha `c22-45-data.js`. Los murales se indican por color. La envolvente visual nueva queda dentro de la anterior y la colisión original puede detener al visitante antes de llegar al muro visible.

La hipótesis de planta se obtuvo con dos lecturas de tangencia en panoramas locales de 2 048 columnas. En P13 se usó `c_zMMTJvaks8XyIRT6mJCQ`. P14 corresponde al identificador de arriba.

| Cámara | Columna inicial anterior | Cuerpo observado y calculado | Coronamiento observado y calculado |
|---|---:|---:|---:|
| P13 | 1881,49 | 1939 y 1939,00 | 1920 y 1920,22 |
| P14 | 201,02 | 276 y 276,00 | 251 y 251,14 |

Para repetir el ajuste, la normal de imagen en planta es `n = (cos β, sen β)`, con `β = 2π·columna/2048`. Se toma el centro `C = (165,6 + 3,5·sx, 12,72 + 2,39·sz)`. Se resuelve en ambas estaciones de origen O la condición de tangencia `n·(O−C) = 2,39·hypot(sx·nx, sz·nz)`, por separado para cuerpo y remate. Los factores aproximados son 0,69034 y 0,43718 para el cuerpo y 0,78035 y 0,63129 para el remate. Los dos pares de columnas sirvieron para ajustar la curva. Su reproducción verifica el cálculo sin aportar una medición independiente de planta.

Los cinco rayos hacia ambos vanos, puerta, visera y centro alcanzan ahora C3-09 primero. La cota del torreón queda **pendiente de campo**. El control visual de P14 encontró alrededor de +7,3° de elevación en el remate. En P13, sobre la columna 0, la fila aproximada 305 da 36,4° frente a 38,3° del modelo. El arranque se observa en torno a −32,5° frente a −18,8° del modelo. Hay que contrastar altura de cámara, distancia al muro y rasante antes de trasladar cualquiera de estos residuos a una altura de obra.

## C24/64, Chihuahua 66

El grupo de cada frente aplicaba dos veces la transformación espacial. La agrupación de geometría ya guardaba posiciones mundiales. Se corrigió la segunda aplicación tanto en Chihuahua como en Abasolo sin desplazar la planta física de A3-08, su patio abierto o la cubierta. Referencias de `c24-64-data.js` en R-002/P02 y P01a, además de la vista lateral. Los dos portones, la puerta y las dos ventanas altas se observan en Chihuahua. Las dimensiones son estimadas. La cara de Abasolo permanece tipológica.

En WebGL se cotejaron 1 204 triángulos entre las versiones agrupada y sin agrupar, incluidos 840 de mallas compartidas. El error máximo por coordenada fue 0,000015 m. En móvil se retiraron 364 caras desplazadas y se reconstruyeron 368 antes del redondeo de exportación. Los cinco cierres coinciden entre motores con tolerancia de 0,0001 m. Las lamas y rejas ligeras usan el ancho de visualización del exportador.

El margen mínimo de las mallas corregidas hasta el borde interior de la banqueta C24 fue 0,525 m según la cartografía del modelo. No hubo cruces con cajas de terceros. Los contactos con cajas propias corresponden al relieve sobre el casco nativo cerrado. Las 22 071 cajas de navegación conservan el mismo resumen SHA-256. También se revisaron los otros grupos estructurales con transformaciones activas de A3-02 y B3-02 sin hallar otra traslación doble.

## Perfil urbano y relieve

Se reutilizan los polígonos y alturas estimadas de `public/expansion-pac/ola-a-mercado.geojson` y `ola-c-poniente.geojson`. En móvil se añadieron dos cuerpos del Mercado con 38 triángulos y cuatro de Catedral con 94. WebGL conserva su Catedral y añade el Mercado si falta. Queda pendiente la restitución de fachadas, columnas y ornamentos con fotografías y posiciones verificadas de ambos hitos.

El Cerro de la Campana usa 4 792 triángulos de la superficie Terrarium del visor, referencia INEGI 2016, incluido el ajuste junto a 136/D3-12. El empaquetado conserva las coordenadas del modelo dentro de 0,000501 m. Sólo las caras del cerro superan el recorte habitual de 185 m del visor ligero. La neblina y el tono de roca son interpretativos.

## Reproducir desde la raíz

```sh
node scripts/arquitectura-pac-datos.mjs
node scripts/arquitectura-pac-hitos.mjs
node scripts/arquitectura-pac-cerro.mjs
node scripts/arquitectura-pac-c24.mjs
node scripts/arquitectura-pac-pruebas.mjs /tmp/pac-arquitectura
node scripts/arquitectura-pac-vanos.mjs /tmp/pac-arquitectura
node scripts/arquitectura-pac-c24-pruebas.mjs /tmp/pac-arquitectura
```

Los cuatro primeros comandos contrastan los archivos generados. La opción `--escribir` los regenera a partir de las fuentes del repositorio. Los tres últimos producen `arquitectura.json`, `unidades.csv`, `vanos.json` y `C24-64.json`. Con una revisión nueva del binario hay que volver a comprobar la atribución de caras antes de autorizar el reemplazo en el visor.

## Tareas que requieren otra toma

| Responsable | Referencia | Pendiente y verificación |
|---|---|---|
| A1 y A2 | R-001/P13 y P14 | Verificar centro óptico, huella y altura del torreón. Repetir tangencias, remate y los cinco rayos |
| A2 | R-001/P14, sector 225–229° | Identificar el paño ocre contra ortofoto y otra vista oblicua antes de asignarle color |
| A2 | R-002/P03 y P03a, 315° y 45° | Ubicar barda y lindero del solar, luego comparar ambos sentidos |
| A2 | R-002/P07a, 45° y P08, 225° | Contrastar la puerta del frente verde y el cerramiento de dos vanos del frente rosa |
| A2 | R-003/P01, 45° y P03 a P05 | Identificar plantas y documentar cotas de Boletín Oficial y papelería con balcones antes de sustituir volúmenes |
| A2 y auditoría | C41 y C65 | Confirmar referencias frontales de los hitos y cotejar el detalle en la misma cámara |

La incidencia del portón de 16/C1-03 debe distinguir la cerca de Obregón de la cubierta situada al fondo del patio. La separación se documenta en `c05-16-data.js`, vistas N1 y N2. El dictamen visual por dirección corresponde a la auditoría independiente.

### Anclas complementarias en Garmendia

La ficha `c21-41-data.js` registra tres ventanas sobre la arista 3 de la esquina verde 41/EB-NW y deja sin resolver el límite con 42. La distancia de 4,146 m entre las mallas es una discontinuidad del modelo. La continuidad de la fachada en la fotografía no basta para repartir ese espacio entre predios.

En R-002/P07a, archivo `tNYb-MC3X0rg9R1waYcY6Q`, se distinguen un vano parcial de esquina, una ventana, la puerta flanqueada por marcos claros y otra ventana. Hay un barandal azul delante. R-002/P08, archivo `uBq2wouFEgN5EkwgS-KpnQ`, confirma la secuencia en escorzo. Los centros de lectura manual siguientes son aproximados y están en columnas de la imagen local de 2 048 píxeles. Se usa el rumbo nominal de archivo, con la columna 1 024 hacia el norte.

| Rasgo | P07a | P08 |
|---|---:|---:|
| Ventana al norte de la puerta | 1226 | 1070 |
| Centro de puerta | 1380 | 1098 |
| Ventana al sur de la puerta | 1584 | 1140 |
| Cambio de verde a azul | 1716 | 1180 |

Con las poses actuales y el paño heredado, el eje de la puerta proyecta a aproximadamente 7,14 y 6,56 m desde la esquina norte de la arista. El cambio de color proyecta a 14,13 y 12,15 m. Son intersecciones de rayos con una hipótesis geométrica. El desacuerdo obliga a contrastar pose, lindero y alineación de fachada antes de abrir la puerta, asignar la unión con la casa azul o colocar el barandal. A1 y A2 deben repetir las dos vistas con ese límite verificado.

En la esquina opuesta, el eje de P08 a 225° atraviesa el vano aparente hasta C2-07, a unos 56 m en el modelo. A 210° y 240° se encuentra ISC-58 a unos 7 y 15 m respectivamente. La atribución del cierre se debe verificar en los paños cercanos. El impacto lejano no identifica al dueño de la fachada rosa.
