# M8-42 · 21/C33 · Palacio Federal y anexo

Alfil R2 del 10 de diciembre de 2026. Base `fe15977cfa5bf575d7dbc934bcb30e4d2a8f6b30`.
Partida `c74d4c51628c14c9a38b3328ee47fd34772be576`, ZIP `M8-42-C33-Alfil.zip`
con SHA-256 `a84338350c2afb60ad2709986745e7e282ee00d4aa4ddcf091923b38fd7284b0`.

## 74 / A1-01 · Aquiles Serdán

El Palacio Federal ocupa el cuerpo principal de la manzana INEGI 2603000013352024.
La arista 4 abre al sur, sobre la explanada hacia Aquiles Serdán. Rosales bordea
al poniente y Pino Suárez al oriente. La foto de Bernardo Figueroa Ibarra, publicada
el 16 de octubre de 2011, y las dos postales muestran los dos registros de vanos,
la arcada de planta baja, la marquesina y el coronamiento entre pilastras. La postal
de Oficinas Federales da la esquina sur–poniente. El catálogo del CID atribuye
tentativamente la suya a la década de 1940.

- [Foto de calle, publicación de 2011](https://bernardofigueroa.blogspot.com/2011/10/el-centro-de-la-ciudad-de-hermosillo.html)
- [Oficinas Federales, publicación de 2012](https://www.mexicoenfotos.com/antiguas/sonora/hermosillo/oficinas-federales-MX13229838202547)
- [Palacio Federal, publicación de 2017](https://www.mexicoenfotos.com/antiguas/sonora/hermosillo/palacio-federal-MX14842725524980)
- [Postal EKC, registro CID 133161](https://cid-albertobeltran.cultura.gob.mx/catalogo-en-linea-fototeca/palacio-federal-2/)
- [Declaratoria federal 732/2017, RFI 26-5799-3](https://dof.gob.mx/nota_detalle_popup.php?codigo=5507660)

| Rasgo | Dimensión o solución estimada en el modelo |
|---|---|
| Frente y dos niveles | Arista de 37.12 m según la planta heredada. Losas nominales a 6.20 m, sin entrepisos interiores añadidos. Siete vanos superiores, cinco agrupados en el centro. |
| Arcada baja | Cinco arcos centrales de 2.10 m de ancho y 2.61 m de alto. Frente sur de 0.34 m de espesor, con rellenos hundidos. Dos ventanas bajas en los paños de esquina. |
| Marquesina | 21.45 m de ancho × 1.32 m de vuelo y 0.24 m de espesor, con cara inferior a unos 3.01 m sobre la escena. |
| Coronamiento | Banda central de 24.70 m. Altura superior modelada de 6.54 m y remates de pilastra a 6.80 m. |
| Retornos por Rosales y Pino Suárez | Se trazó el ritmo de dos registros a partir de ambas postales. Dimensiones, cancelería, colores, partes ocultas y prolongación del ritmo por continuidad siguen estimados. |

La reconstrucción usa las formas documentadas. La rotulación comercial, la
vegetación temporal y el estado de los accesos quedan fuera del modelado. La
planta de inventario conserva su incertidumbre nominal de ±3.5 m. El mosaico
Esri/Vantor de enero de 2024 arroja diferencias aparentes de cubierta de 8.05 m
NO, 5.86 m SO y 8.36 m SE (lectura ±0.8 m). El contorno de cubierta se mantiene
referido a la planta heredada en espera de control a nivel del suelo. Continúan
los dos remates y siete equipos interpretados en R1. Su función es desconocida.

## 75 / A1-04 · Plutarco Elías Calles

Se portó el mismo módulo R1 del anexo. La copa y la sombra ocultan su cubierta
en la aérea. Su planta procede del inventario con una incertidumbre nominal de
±3 m. Altura, cubierta y cinco vanos siguen estimados. El espacio entre ambos
cuerpos permanece abierto y mide 3.623 m en la proyección detallada.

- [Aérea y huellas del inventario](../public/levantamiento/evidence/C33/20261209-modelado/cotejo-aereo.jpg)
- [Ficha R2, fechas y cámaras](../public/levantamiento/evidence/C33/20261210-modelado/ficha.json)

## Revisión y reproducción

El frente sur conserva en ambos modelos las perforaciones y sus fondos, la
marquesina y el coronamiento. El recorrido normal de 74 conserva el punto
Rosales. En la URL del visor de 74, `punto=serdan` y `punto=esquina` abren otros
dos puntos sobre sus respectivos ejes de calzada. La ficha de 75 abre Plutarco
Elías Calles. Las láminas del ZIP cotejan el mismo frente y la esquina desde la
calle. Las posiciones de cámara son aproximadas.

```sh
node scripts/preparar-paramento.mjs
npm run pruebas
npm run build
python scripts/validar-c33-espacio.py --out ../espacio-c33.json
blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/blender-c33.py -- --salida ../blender-c33 --espacio ../espacio-c33.json
```

El validador de espacio usa Shapely. La escena de Blender 4.3.2 utiliza la malla
exportada del constructor del recorrido y se inspecciona con denoising desactivado.
La validación mide la envolvente de cada modelo frente al perímetro de la manzana,
los vecinos, las franjas de banqueta y las huellas OSM. Los valores son del modelo.
