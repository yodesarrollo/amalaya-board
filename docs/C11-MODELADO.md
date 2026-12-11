# M8-47 R2 · 26/C11 · 89/D1-12

**Felipe Salido / Bavispe, Hermosillo.** Revisión de producción Alfil sobre `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30`. Se portó el trabajo de `6257e095a5364b70d235d79b9a44f31946657d57` desde el ZIP R1 cotejado por SHA-256.

## Calle

El panorama del 11 Bavispe registra el paño sur, a 18,92 m de la esquina suroeste sobre la arista 5 efectiva. Se modelaron la jaula baja con base a nivel del desplante y retornos laterales, el marco oscuro continuo, los remates de los barrotes, la reja alta de barras horizontales con siete aros y los dos nichos a la altura de la ventana baja. El pequeño orificio alto queda al oriente del eje. Se desplazaron los módulos contiguos estimados hacia fuera del tramo observado. El conjunto conserva 72 vanos físicos y la altura provisional de 6,2 m. Las cotas de herrería, los acabados y los frentes fuera de la toma son estimados. [Google Street View, diciembre de 2023](https://www.google.com/maps/@?api=1&map_action=pano&pano=wCAjZTaNz6Qt4POhDordqw&viewpoint=29.0740423%2C-110.9557832&heading=0&pitch=0&fov=90)

Se redujeron el vuelo de rejas estimadas en poniente y el de los remates exteriores. La envolvente R2 deja 0 m² sobre la banqueta y una separación horizontal mínima de 0,020 m en las mallas del modelo. El botón de la cuadra y del edificio abre el mismo punto de Bavispe en el recorrido.

## Cubierta y patios

El mosaico Esri/Vantor conserva su georreferencia. Los controles B, C y D identifican la esquina suroeste y los dos quiebres al norte. Sus diferencias respecto al plano efectivo son 0,18 m, 0,09 m y 0,29 m. El control A registra 2,31 m en el canto noroeste visible de cubierta. La lámina conserva ese desfase. En los metadatos del mosaico figuran dos fechas de enero de 2024 para el área. [Mosaico y metadatos](../public/levantamiento/calco/cuadras-2d.json)

| Patio | Área del modelo | Lectura |
| --- | ---: | --- |
| Mayor | 274,66 m² | Anillo conservado. |
| Menor R1 | 76,41 m² | El anillo atraviesa cubierta clara al norte y sombra. |
| Menor R2 | 38,59 m² | Anillo de seis vértices sobre la abertura oscura y su quiebre oriental. Perímetro estimado de 25,59 m. |

El anillo menor R2 recorre, en X/Z del modelo, `(-92.9, 196.8)`, `(-85.9, 196.4)`, `(-85.6, 198.8)`, `(-84.9, 199.2)`, `(-84.7, 201.4)` y `(-92.5, 202.1)`. El punto de cubierta clara que caía dentro del hueco R1 queda cubierto en R2. Los sondeos de la abertura quedan libres en detalle y la proyección de cubierta sobre el patio menor da 0 m² en el binario a 5 cm. El recinto oriental se identifica en la lámina con pertenencia indeterminada. El área y el perímetro de patios corresponden a interpretación visual.

## Verificación

| Control | R2 |
| --- | --- |
| Vanos y contexto | 72 rayos de calle. 0 solapes de malla con los 9 vecinos. 0 intersecciones en 648 508 pares de cajas entre el 89 y el recorte. |
| C10 y P113 | 270,727 m por sentido al punto de Bavispe. El barrido de radio 0,23 m pasa en ida y vuelta con las cajas del visor servido. |
| Móvil | Chromium 158 a 440 × 956. 10 gestos en 74,89 s con WebGL 2 activo. Las piezas de ambas rejas se verificaron por primer impacto en los bytes del binario canónico. |
| Transporte móvil | 1 133 761 B crudos y 382 763 B con `node:zlib.gzipSync`. La expansión preserva triángulos, orientación y color del binario canónico. |
| Blender | 4.3.2, Cycles CPU, escena abierta de nuevo con 8 cámaras y 8 868 triángulos del 89. Se cotejó la foto con una cámara virtual de pose aproximada, compartiendo posición horizontal con el panorama. |
| Integración | El delta del binario canónico se limita a C11. C22 y C23 conservan sus archivos de geometría de la base. |

## Repetición

Desde la raíz del repositorio, instala dependencias con `npm ci`. Para generar la geometría a una carpeta de trabajo existente:

```sh
node scripts/exportar-c11-revision.mjs "$salida/mallas-c11.json"
blender -b -t 2 --python-exit-code 1 -P scripts/blender-c11.py -- "$salida/mallas-c11.json" "$salida/blender" --vistas=bavispe-cotejo,esquina,suroeste,cenital
npm run pruebas
npm run build
python3 scripts/auditar-c11-ligero.py "$salida/lod" --mallas "$salida/mallas-c11.json"
python3 scripts/c11-solapes.py "$salida/mallas-c11.json" "$salida/solapes.json"
node scripts/c11-juntas-marcha.mjs "$salida/mallas-c11.json" "$salida/marcha-ida-vuelta.json"
```

Python requiere NumPy, Pillow y Shapely 2. Blender usa GDAL/GEOS de su Python. La entrega contiene la fotografía, los orígenes, las comparativas de calle, esquina y aérea, los registros de pruebas y el comando de reproducción de la marcha completa.
