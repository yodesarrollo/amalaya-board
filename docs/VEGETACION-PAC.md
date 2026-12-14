# Amalaya · Vegetación a pie de calle

Las imágenes comparan el visor ligero con la misma posición, rumbo, inclinación y apertura. El último par muestra una jardinera del mobiliario propuesto. Las especies, ramas y dimensiones son interpretaciones gráficas. No se modificaron las panorámicas ni se añadieron fotos al recorrido.

![Copa de Leona Vicario, alineación de Jesús García, palma y jardinera](evidencia/pac-vegetacion.jpg)

## Abrir las mismas cámaras

| Cámara | GitHub Pages | GitLab Pages |
|---|---|---|
| S0046 · Parque Leona Vicario | [Copa y ramificación](https://yodesarrollo.github.io/amalaya-board/recorrido/comparar.html?grupo=cuadras&id=S0046&version=calle&vista=modelo&h=59&pitch=10&fov=44) | [Copa y ramificación](https://amalaya-board-746f2d.gitlab.io/amalaya-board/recorrido/comparar.html?grupo=cuadras&id=S0046&version=calle&vista=modelo&h=59&pitch=10&fov=44) |
| S0008 · Jesús García | [Hilera y sombras](https://yodesarrollo.github.io/amalaya-board/recorrido/comparar.html?grupo=sitios&id=S0008&version=calle&vista=modelo&h=23&pitch=12&fov=68) | [Hilera y sombras](https://amalaya-board-746f2d.gitlab.io/amalaya-board/recorrido/comparar.html?grupo=sitios&id=S0008&version=calle&vista=modelo&h=23&pitch=12&fov=68) |
| S0973 · Cancha | [Palma y arbustos](https://yodesarrollo.github.io/amalaya-board/recorrido/comparar.html?grupo=cuadras&id=S0973&version=calle&vista=modelo&h=349&pitch=9&fov=69) | [Palma y arbustos](https://amalaya-board-746f2d.gitlab.io/amalaya-board/recorrido/comparar.html?grupo=cuadras&id=S0973&version=calle&vista=modelo&h=349&pitch=9&fov=69) |
| S0247 · Propuesta | [Jardinera](https://yodesarrollo.github.io/amalaya-board/recorrido/comparar.html?grupo=sitios&id=S0247&version=propuesta&vista=modelo&h=110&pitch=-14&fov=49) | [Jardinera](https://amalaya-board-746f2d.gitlab.io/amalaya-board/recorrido/comparar.html?grupo=sitios&id=S0247&version=propuesta&vista=modelo&h=110&pitch=-14&fov=49) |

## Qué cambia

- Se dibujan ramillas y grupos de hojas mediante una textura de 128 × 128 generada en el dispositivo. El recorte deja pasar la vista y la luz. WebGL utiliza dos bytes de coordenadas por vértice de los lotes mixtos. La textura en memoria ocupa 64 KiB antes de sus reducciones.
- La calle conserva los emplazamientos y las cámaras. Se renovaron 32 ubicaciones con 39 copas del generador de arbolado. Siete módulos previos aportan otros 33 árboles, 7 palmas y 20 plantas bajas. El parque incluye además 2 palmas y 3 macizos.
- La propuesta mantiene sus 21 árboles y 13 jardineras. Sus triángulos totales pasan de 65 855 a 62 279 en detalle y de 30 867 a 31 555 en ligero.

## Peso y giro

Referencia móvil compartida por las revisiones #201 y #202. Se midió el archivo compilado de calle y se compararon los mismos encuadres en Chromium 138 sin WebGL. Las cifras de descarga corresponden al módulo, con gzip de nivel 9. La lámina de este documento queda fuera del portal.

| Medida | Antes | Después |
|---|---:|---:|
| Calle ligera sin comprimir | 482 603 B | 485 696 B |
| Calle ligera con gzip | 199 763 B | 201 695 B |
| Dibujo durante el giro, mediana | 19.1 ms | 20.5 ms |
| Dibujo durante el giro, percentil 90 | 39.1 ms | 39.1 ms |
| Del evento a la entrega del cuadro, mediana | 20.2 ms | 21.9 ms |

Prueba alternada en orden anterior, nueva, nueva, anterior. Ventana de 440 × 956 con resolución dinámica de 384 px en el lado largo durante el giro. En cada pasada se descartaron diez cuadros iniciales por cámara y se midieron 24 en S0046, S0970, S0008 y S0246 con la propuesta. Total de 192 cuadros por versión. Otras pruebas del proyecto corrían al mismo tiempo. En S0008 el percentil 90 de dibujo subió de 20.8 a 34.5 ms y en S0046 bajó de 66.7 a 50.5 ms. La medición depende del equipo y de la carga del sistema. No se ensayó en un teléfono físico.

Para comprobar las máscaras, las sombras y el presupuesto de geometría, ejecutar `node scripts/pruebas-follaje.mjs`. La prueba forma parte de `npm run pruebas`.
