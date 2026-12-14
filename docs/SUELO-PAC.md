# Piso y guarniciones del recorrido PAC

Revisión A3 R4 sobre `82f05ac`. Las pruebas cubren dos motores, la geometría modelada de 33 cuadras y un conjunto de tomas de control. Queda pendiente el dictamen visual independiente de campo.

## Piloto C18 y primer plano C22

La [ruta R-001](../public/recorrido/rutas.json) sitúa P14 en 29.0760528, −110.9528858. En el modelo corresponde a X 177.80796, Z 6.90109. La vista a 215.5° abarca el [frente norte de 124/C3-09](C18-MODELADO.md) en C18. El primer plano corresponde a la banqueta C22. P14 es una posición de la ruta y se distingue de la puerta de entrada del edificio.

La [panorámica P14](../public/recorrido/ywXPe_aoOm7HUa9l5NTdfg.jpg) muestra una tapa circular y una luminaria. En [P13](../public/recorrido/c_zMMTJvaks8XyIRT6mJCQ.jpg) se reconoce la misma luminaria. Su [posición estimada por A4](../public/levantamiento/poste-p14.js) aporta el control de distancia para dibujar la tapa. En la panorámica local de 2048 × 1024, el pie aparece cerca de la fila 604 y el centro de la tapa cerca del píxel (88, 636), con semiancho aparente de 31 píxeles. El azimut de este centro es aproximadamente 195.47°. El ensayo usa las tangentes de ambos ángulos de depresión relativos a la fila 512, suponiendo un piso local nivelado. Una fila de diferencia en el pie mueve el centro estimado unos 5 cm en esta proyección. El error absoluto de registro de los panoramas y la cota real se desconocen.

El [acabado de la tapa](../public/levantamiento/suelo-pac.js) se registra como estimado. Usa centro de dibujo X 176.56, Z 11.416 y radio gráfico 0.445 m. Se representa sobre la cara existente sin crear volumen ni colisionadores. La prueba verifica el centro, un anillo interior y el contorno con 384 muestras por motor. La luminaria se incorpora una sola vez sobre el plano de referencia, entre las dos franjas de la banqueta. Una transición de color representa el pavimento claro observado. Las cotas originales se conservan y la unión física de la explanada queda pendiente de medición.

## Extensión y límites

| Elemento | Intervención | Límites |
| --- | --- | --- |
| Banquetas | Se buscan bordes exteriores paralelos y cercanos al vial. Se añade exclusivamente el canto vertical bajo la cara original. | Se conservan anchos, niveles, colisiones y separaciones horizontales del modelo. Los tramos sin pareja, menores de 0.50 m y los huecos no se prolongan por inferencia. |
| C08 | Se reutilizan las 17 aristas de guarnición originales en detalle y su simplificación móvil. En el andador se dibujan hiladas alternas según su eje. | La textura y las dimensiones de las piezas son aproximaciones. La rampa original conserva sus alturas. |
| Guerrero, R-001 P04–P06 | El pavimento central de piezas oscuras visible en las tres vistas se interpreta sobre la malla de calzada. Se conservan los márgenes lisos. | Posición lateral, ancho, extensión y módulo gráficos. El tratamiento pierde intensidad en los extremos del tramo. |
| Tumbado, R-002 P03–P04 | La franja de terreno suelto que se ve al norte se representa con grano y tono terroso sobre la banqueta C24 y su fondo inmediato. | El límite de material es estimado. Se conserva el relieve existente. La barda y el mural corresponden a arquitectura. |
| Tumbado, Serdán y fondo de calle | En [WebGL](../public/levantamiento/luz-calle.js) la ortofoto conserva su referencia geográfica y atribución. Cerca del peatón se reduce la emisión y se incorporan el grano y las sombras del suelo. | El mapa y la versión anterior conservan la ortofoto de origen. El motor ligero usa su plano de fondo. |
| Infraestructura propuesta | Se reutilizan las geometrías de [piso urbano](../public/levantamiento/urbano-piso.js) y su conmutador. | 20 cruces, 36 rebajes, 11 líneas de alto, 15 tramos de carril y 25 tapas son propuestas. La tapa observada de P14 se trata aparte. |

La presencia de automóviles estacionados no determina por sí sola el rayado de cajones. Se difirió el trazo de estacionamiento sin marcas y dimensiones verificadas. Falta comprobar en campo la inclinación de las rampas, los niveles, el ancho libre y la continuidad. El control de apoyo en la malla no acredita accesibilidad.

## Reproducción

Desde la raíz del repositorio, con dependencias instaladas, ejecutar en este orden.

```sh
node scripts/suelo-pac.mjs --piloto
node scripts/suelo-pac.mjs
node scripts/ubicaciones-piso.mjs
```

La [prueba de suelo](../scripts/suelo-pac.mjs) incorpora los recortes activos de paramento en C20, C21, C22, C23 y C30 y decodifica el binario móvil servido. C23 contiene un triángulo casi colineal. Usar el mismo umbral de área que el exportador ligero evita duplicar un canto de 0.616 m. Hay 20 cantos en C18 y 5 en C22. En el conjunto se emparejaron 306 aristas por coordenadas en la cuadrícula móvil de 5 cm, 612 triángulos por motor. Se añadió una sola malla para esos cantos y una para la luminaria en WebGL. La escala, la orientación de las juntas y el desgaste son de presentación.

Se comprobaron las 36 zonas de pendiente de las rampas propuestas contra los cantos añadidos. El [verificador de piso](../scripts/ubicaciones-piso.mjs) midió 7,380 apoyos de rebaje por motor y 57,390 muestras de las demás marcas en detalle y 20,040 en móvil. Los resultados se refieren a la versión del modelo indicada arriba.

Para revisar las mismas direcciones a 440 × 956, usar `luz=previa` y `luz=calle` sin entorno, con idéntico motor y cámara en cada par. En P14 revisar 215.5° y bajar la vista para centrar la tapa. Otras tomas de control en metros locales X, Z y rumbo son Tumbado (127.732, −45.12, 264°), Serdán (103.314, −125.152, 80°), Guerrero (25.4, 16.4, 85°) y el andador de Juan Álvarez (−15, 27, 170°). El campo visual y la altura de los dos motores pueden diferir. La revisión de materiales de estos encuadres no equivale a una verificación fotográfica de cada cuadra.
