# Rendimiento y navegación del piloto PAC

La unidad de comparación es R-001, P14, paso 26, con la cámara en 29.0760528, −110.9528858 y rumbo 215,5°. La esquina de referencia corresponde al edificio 124, C3-09 de la cuadra C18. La cámara también abarca parte de C22. Se conserva la perspectiva de cada motor al comparar sus dos versiones. Una imagen de WebGL y una del motor ligero no tienen la misma óptica. Esta prueba mide la implementación y deja la coincidencia con la calle para la revisión visual.

## Cómo reproducir

Usar una compilación independiente de cada versión. La base es [82f05ac, integración de la propuesta #185](https://github.com/yodesarrollo/amalaya-board/commit/82f05ac183d02df30d3e1fe22fd7a42f5d284d64). El visor agrupado de la base tuvo la firma SHA-256 abreviada 751223a7e978 y el módulo móvil 6eaaf20cc903. Ambos coincidieron al empaquetarlos de nuevo desde ese commit. Las pruebas requieren las dependencias de Playwright y pngjs del simulador y un Chromium con SwiftShader.

Desde la raíz del repositorio, indicar en CHROMIUM el ejecutable de Chromium y en BASE el directorio de la compilación de 82f05ac. Ejecutar los siguientes comandos después de compilar la versión de trabajo.

```sh
BASE_DIST="$BASE" VUELTAS=3 node scripts/rendimiento-pac.mjs dist /tmp/pac/despues
BASE_PAC=/tmp/pac/despues/base PREVIA=185 node scripts/rendimiento-pac.mjs dist /tmp/pac/despues/previa
node scripts/rendimiento-pac-rutas.mjs "$BASE" /tmp/pac/antes
node scripts/rendimiento-pac-rutas.mjs dist /tmp/pac/despues
node scripts/rendimiento-pac-comparar.mjs dist /tmp/pac/despues
```

## Criterios de medición

- El ensayo aislado abre los motores compilados en un contenedor local de 440 × 956 píxeles CSS, DPR 1, sin la propuesta urbana, en Chromium con entrada táctil. El contenedor no forma parte del recuento de bytes. Los recursos se miden sin compresión y sin demoras artificiales. Cada carga usa un contexto nuevo. Con BASE_DIST, el protocolo pac-2 alterna tanto el orden de los motores como el de las dos compilaciones en una sola sesión de Chromium. Se guarda la base en el subdirectorio `base`.
- Se mide el reloj desde la apertura hasta el primer dibujo posterior a la orden del piloto. En el motor ligero se observa la escritura de píxeles y en WebGL, una orden de dibujo posterior al mensaje de navegación. Se espera también el refinamiento de la imagen móvil en reposo. Estos tiempos no incluyen la presentación física de los píxeles en una pantalla.
- Cada sesión envía doce cambios de rumbo de 30° y regresa a P14 tras pasar por P13. Se registra la respuesta de cada giro, sin transformarla en fps sostenidos. La memoria corresponde al heap usado de JavaScript después de solicitar la recolección de basura. El uso de GPU y la memoria total del dispositivo no se miden.
- En la primera vuelta se conservan capturas PNG y firmas SHA-256 de la toma inicial, P13, el regreso a P14 y los cuatro rumbos cardinales. La prueba comprueba que las cuatro vistas difieran, que el traslado cambie la imagen y que los cuadros tengan detalle. Una coincidencia de firmas prueba igualdad de píxeles en ese entorno. Con BASE_PAC también cuenta píxeles distintos y la diferencia máxima de canal de 0 a 255.
- La prueba de rutas pulsa los controles de la aplicación real, con WebGL desactivado y movimiento reducido. Comprueba la ruta y el punto de la URL, el estado de la propuesta, el dibujo en reposo y la descarga única del modelo. El tamaño del lienzo descuenta las barras de navegación. Se conserva una firma por estado sin guardar imágenes de terceros.
- El ensayo de apertura del comparador alterna la versión compilada y una variante con la única omisión de las precargas de HTML y JavaScript. Añade 160 ms por solicitud local. Se registra cuándo ambos paneles han dibujado y se comprueban las firmas, las peticiones únicas y el área visible. No se solicita una página externa.

Los archivos de resultados se llaman `medicion.json`, `rutas.json` y `comparador.json`. Las muestras se conservan individualmente. El equipo de ejecución es compartido y la dispersión de tres cargas no permite atribuir pequeñas diferencias a una causa ni extrapolar a un teléfono físico.

## Coste de descarga

El empaquetador comprueba que ambas entradas incorporen las fachadas de C24, los hitos, las superficies, la luminaria de P14 y el paisaje. WebGL conserva el archivo de cotas del cerro y el móvil añade su malla simplificada. El JSON de geometría, el binario de 1 120 025 bytes y las cotas del cerro mantuvieron sus firmas.

| Recurso sin compresión | #185, bytes | Integrado, bytes | Variación, bytes |
|---|---:|---:|---:|
| Módulo móvil | 41 040 | 123 231 | +82 191 |
| Control de cámara móvil | 4 750 | 4 845 | +95 |
| Entrada WebGL | 1 989 554 | 2 033 246 | +43 692 |
| Total ligero | 1 198 452 | 1 280 738 | +82 286 |
| Total WebGL | 3 551 204 | 3 594 896 | +43 692 |

El comparador carga únicamente el motor móvil. El paquete procesa 3 170 colores de paleta en vez de convertir cadenas para cada una de las 67 791 caras de partida. Durante la compilación se comprueba la reconstrucción de los 306 cantos con 612 referencias de vértice frente al cálculo espacial completo. Con esto se evita repetir esa búsqueda en cada teléfono. El refinamiento por inactividad espera 140 ms a partir del primer dibujo para que se pueda atender un nuevo gesto.

## Piloto en ambos motores

Las siguientes cifras son las medianas de tres aperturas y de 36 órdenes de giro por motor y versión. Las pruebas alternaron los dos directorios de compilación en la misma sesión de Chromium 141.0.7390.0. Las firmas de la entrega medida fueron 770b398bb844 para el motor móvil, eb9370a3de2e para WebGL y 0c62b4bee1d8 para las cámaras.

| Motor | Primer dibujo #185, ms | Actual, ms | Giro #185, ms | Actual, ms | Heap inicial #185, MiB | Actual, MiB |
|---|---:|---:|---:|---:|---:|---:|
| Ligero | 275,7 | 445,6 | 22,4 | 29,3 | 23,79 | 28,72 |
| WebGL | 5 681,4 | 5 483,0 | 100,7 | 82,2 | 33,58 | 34,01 |

| Motor | A P13 #185, ms | Actual, ms | Regreso #185, ms | Actual, ms | Heap final #185, MiB | Actual, MiB |
|---|---:|---:|---:|---:|---:|---:|
| Ligero | 28,6 | 31,2 | 24,7 | 34,1 | 23,83 | 28,77 |
| WebGL | 31,1 | 30,2 | 24,3 | 30,3 | 47,86 | 48,26 |

El motor ligero necesitó 169,9 ms más hasta el primer dibujo, 6,9 ms más por giro y 4,93 MiB adicionales al arrancar. La mediana de WebGL fue 198,4 ms menor al abrir. Las mediciones usan renderizado por software y la última pareja WebGL coincidió con parte de la auditoría visual en el mismo equipo. La diferencia entre tres aperturas no establece una mejora sostenida. Faltan pruebas en un teléfono físico.

En ambos motores, el regreso desde P13 al piloto produjo la misma imagen de partida. La opción de modelo anterior reprodujo las 14 capturas de #185 sin diferencias de píxeles. Esto comprueba la reversibilidad en los encuadres ensayados.

## Apertura del comparador

El control es el comparador nuevo sin precarga. La versión #185 todavía no contenía esta página. La prueba se ejecutó a 440 × 956, con una demora local de 160 ms por solicitud y sin caché compartida entre cargas.

| Variante | Tres aperturas hasta dibujar ambas vistas, ms | Mediana, ms | Solicitudes por apertura |
|---|---:|---:|---:|
| Sin precarga | 1 889 / 1 571 / 1 928 | 1 889 | 12 |
| Con precarga | 1 187 / 1 110 / 1 264 | 1 187 | 12 |

En el enlace que abre exclusivamente la foto del archivo de P14 se verificó la ausencia de descargas del modelo. Tras girar 15°, entrar al modelo y pasar a dos vistas, se conservó el rumbo de 230,5°, con inclinación cero y campo horizontal de 80°. Se pidió una vez cada archivo del motor, su registro de geometría y su binario.

## Navegación y regresiones

Los 66 pasos de las cuatro rutas, con 63 identificadores únicos, dibujaron 132 cuadros en reposo a través de la interfaz móvil. Activar la propuesta alteró la imagen en los 66 pasos. El navegador descargó una sola vez la entrada móvil y su binario. Estas comprobaciones técnicas no acreditan la fidelidad de las vistas.

En la compilación medida pasaron la verificación de publicación local, las pruebas PAC y las de apertura desde el mapa y el recorrido. Se comprobó la transición S0246 → S0247 a 440 × 956 y 320 × 700 sin WebGL, así como P096 hacia el norte a 1280 × 800 con WebGL. La prueba de carga detectó las dos respuestas HTML que simulaban fallas en el módulo y en los datos. El ensayo del proveedor externo verificó únicamente la construcción de la dirección de inserción y el manejo de la interfaz.
