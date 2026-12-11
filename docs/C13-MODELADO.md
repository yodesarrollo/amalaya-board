# M8-43 R2 · 22/C13 · Pedro Moreno y Rosales

La cuadra corresponde a la manzana INEGI 2603000013047046. La producción R2 se aplica a la base `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30`, posterior a la integración de C22 y C23. Las claves D1 identifican las mismas plantas en el inventario, el recorrido y la escena Blender.

| Tarjeta | Etiqueta del visor | Clave | Correcciones R2 |
|---|---|---|---|
| 78 | 76 | D1-05 | Paño verdoso posterior en la cubierta, roleos en el remate superior de las cuatro rejas de Paliza y perfil de dinteles. La caminata parte en la calzada digitalizada de Doctor Paliza. |
| 79 | 77 | D1-06 | Tres paños bajos con retranqueo y apoyos bajo la celosía oriental. Murete, pilares y reja de Rosales en una línea exterior independiente. |
| 80 | 78 | D1-07 | Hoja poniente con estrías verticales, franja superior y manija derecha. Alero a dos aguas con cabios y encuentro del murete. Rumbo inicial de 40° hacia la puerta y el hastial. |

## Fotografías y alcance geométrico

| Clave | Evidencia | Estimaciones e incertidumbre |
|---|---|---|
| D1-05 | Cinco tomas de calle de 2023 y 2026 y ortofoto. La toma norte muestra cuatro ventanas, puerta de madera, roleos, pilastras, cornisa y balaustrada. | El cuerpo mide 5,15 m nominales. La cota, el contorno y el material del paño posterior se aproximan a partir de la ortofoto. La parte oculta del reverso sigue sin identificar. |
| D1-06 | Tres tomas. La toma de Rosales de enero de 2026 muestra celosía, sus montantes y el contraste de la planta baja detrás de la reja. | El cuerpo mide 6,20 m nominales. Se estiman posiciones, profundidades y despiece detrás del cerco. La cara sur y el material de cubierta permanecen indeterminados. |
| D1-07 | Dos tomas. La de Pedro Moreno de diciembre de 2023 documenta el testero, la hoja y el alero. La aérea muestra el patio suroeste. | Los cuerpos miden 3,10, 3,50 y 4,00 m en el modelo. Vuelo y cabios estimados. La atribución de la banda rojiza oriental y de los apoyos tras la vegetación queda abierta. Falta una foto equivalente a la oblicua virtual. |

La planta heredada tiene una incertidumbre de ±3 m. Las mediciones corresponden al modelo local. La fecha de captura por píxel de la ortofoto queda indeterminada. Las fichas registran los diez JPEG históricos, su fecha, lado y SHA-256. [D1-05](../public/levantamiento/evidence/D1-05/20261028-seis-pasos.json) · [D1-06](../public/levantamiento/evidence/D1-06/20261028-seis-pasos.json) · [D1-07](../public/levantamiento/evidence/D1-07/20261028-seis-pasos.json) · [Ortofoto](../public/levantamiento/calco/referencia.webp)

## Recorrido y reproducción

En la ficha de cada edificio, «3D detallado» abre `cuadra=C13&edificio=<clave>`. Las estaciones están en la calzada del modelo. La llegada de Paliza se desplazó a `x=-200, z=146` en metros locales aproximados. Las estaciones de Rosales y Pedro Moreno conservan la posición de referencia. En Pedro Moreno se verifica que ambas jambas y la cumbrera se proyectan dentro del ancho móvil. Las tres estaciones mantienen paso lateral libre. Las láminas y las capturas de llegada y marcha de 440 × 956 se incluyen en el paquete R2.

La vista ligera retiene las caras hacia la calle de las rejas, celosía y estrías. Los alzados rasterizados permiten comprobar los roleos, las perforaciones de celosía y el sentido del relieve de la puerta. La prueba de presupuesto mide la transferencia móvil con `node:zlib.gzipSync`. Los encajes se comprueban en XZ con todas las caras y las cajas de navegación. El patio suroeste de D1-07 conserva 163,3 m² libres en proyección. Las dos extracciones OpenStreetMap archivadas no aportan huellas que intersecten C13. [Prueba del ligero](../scripts/pruebas-c13-ligero.mjs) · [Prueba de entradas](../scripts/pruebas-board-walk-entry.mjs)

Desde la raíz del repositorio, con las dependencias del lockfile instaladas:

```sh
node scripts/preparar-paramento.mjs
npm run pruebas
node scripts/pruebas-c13-ligero.mjs
npm run build
```

Para reconstruir la escena con Blender 4.3.2 y el módulo Python GDAL/OGR con GEOS:

```sh
node --max-old-space-size=360 scripts/exportar-blender-c13.mjs /tmp/c13-geometria.json
blender -b -t 2 --disable-autoexec --python-exit-code 1 -P scripts/blender-c13.py -- /tmp/c13-revision /tmp/c13-geometria.json
```

La escena conserva doce cámaras de revisión. Los renders se generan en Cycles CPU a 960 × 640. Las cámaras fotográficas son aproximadas y las vistas cenitales tienen el norte arriba. La [ficha R1](../public/levantamiento/evidence/C13/20261209-modelado/ficha.json) conserva el registro histórico de la entrega del 9 de diciembre.
