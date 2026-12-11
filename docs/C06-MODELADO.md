# C06 · Centro y Sufragio Efectivo · M8-45 R2

Cuadra 24 de la Ola 5. La revisión R2 parte de `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30` y porta el trabajo validado de R1 `92b06b477cd896aea5abbc1b9b966de100ad94a4`. El dictamen utiliza la numeración de la tarjeta. El selector y la caminata utilizan la clave de planta.

| Clave | Tarjeta | Tablero histórico | Rasgos de identificación |
|---|---:|---:|---|
| [C1-12](../public/levantamiento/c06-82-data.js) | 82 | 81 | Cuerpo bajo al callejón norte, cerchas metálicas y patio abierto hacia Sufragio Efectivo |
| [C1-13](../public/levantamiento/c06-83-data.js) | 83 | 82 | Esquina suroriental curva, vanos con herrería al sur, tres arcos al este y barandal superior |

## Cambios de R2

- **C1-12, norte.** La fotografía de diciembre de 2023 muestra dos paños en la ventana, una caja adosada oscura y un conducto vertical. Se añadió un parteluz al vano existente y se modelaron la caja y el conducto sobre el muro. Sus cotas son estimadas. La función de la caja sigue por confirmar.
- **C1-13, este.** Se añadieron impostas en relieve en las jambas de los arcos observados y tres escalones en el remate de la pilastra. Su sección y vuelo son estimados.
- **C1-13, oeste.** Se aplicó gris al paño ciego que mira al patio de C1-12 desde la fotografía sur. El giro y la fachada sur conservan el turquesa. El valor RGB representa un tono aproximado.

Las fotos de calle datan de diciembre de 2023 y marzo de 2025. Las comparativas históricas mantienen sus [fuentes y cámaras](../public/levantamiento/evidence/C06/20261209-modelado/fuentes-y-camaras.json). El [encaje sobre aérea](../public/levantamiento/evidence/C06/20261209-modelado/C06-encaje.png) usa una planta interpretada con incertidumbre de ±3 m. Las láminas R2 del ZIP cotejan las fotografías con R1 y R2 desde cámaras de modelo fijas. Las poses de las fotografías son aproximadas.

## Modelo, patio y recorrido

Los dos edificios conservan las plantas ajustadas y las 221 cajas de colisión de R1, 107 de C1-12 y 114 de C1-13. Los relieves nuevos pertenecen a la malla visual. El patio sur de C1-12 sigue abierto y el recorrido de prueba pasa bajo la cubierta metálica. Las alturas nominales del cuerpo norte y de la cubierta son 3,3 y 3,6 m. C1-13 conserva su altura nominal de 6,2 m, la cubierta continua y el barandal.

La vista ligera conserva los detalles norte de C1-12 y los relieves este de C1-13. El archivo móvil de páginas delta se decodifica a los mismos bytes que `modelo-ligero.bin`. **3D detallado** abre la caminata en la estación sur de la unidad seleccionada. Las medidas provienen de mallas, colisionadores y cámaras del modelo.

## Reproducción

Desde un checkout del commit R2, con las dependencias de Node del lockfile y Blender 4.3.2 con GDAL/OGR y GEOS disponibles para su Python:

```sh
npm ci
node scripts/preparar-paramento.mjs
npm run pruebas
node scripts/pruebas-c1-13-enjambre.mjs --detalles
node scripts/pruebas-fabrica.mjs
node scripts/pruebas-lod-ligero.mjs
node scripts/pruebas-vista-ligera.mjs
npm run build
blender -b -t 4 --python-exit-code 1 -P scripts/blender-c06.py -- /tmp/c06-r2
```

Blender abre de nuevo su archivo generado y coteja vértices, materiales, propietarios y cámaras contra la exportación del mundo. El render CPU de evidencia usa Cycles sin reducción de ruido. Para inspeccionar las entradas sobre `npm run preview`, abrir `/modelo-completo.html?cuadra=C06&edificio=C1-12` y `/modelo-completo.html?cuadra=C06&edificio=C1-13`. Los recibos, medidas, láminas y comandos de la entrega se incluyen en el ZIP de R2.
