# Cámaras del PAC y alcance de la comprobación

Base de trabajo `82f05ac183d02df30d3e1fe22fd7a42f5d284d64`. El [registro de cámaras](../public/recorrido/camaras-pac.json) enlaza la red, el mapa y las fichas de 139 unidades en 33 cuadras. El [comparador](../public/recorrido/comparar.html) consume ese mismo registro. Cada encuadre es reproducible. La vigencia de las imágenes de Google y la correspondencia arquitectónica requieren comprobación visual.

## Dos lecturas de «cuadra 18, punto 14»

| Referencia | Ancla WGS84 | Encuadre | Evidencia |
|---|---|---|---|
| [C18 · R-001/P14](../public/recorrido/comparar.html?grupo=pilotos&id=R-001%2FP14) | 29.0760528, −110.9528858 | 215.5° | [Cuadra técnica C18](C18-MODELADO.md), ordinal 33. Foto de diciembre de 2023, estación de la calle frente a la cuadra. |
| [C24 · P014](../public/recorrido/comparar.html?grupo=pilotos&id=P014) | 29.0769133, −110.9532557 | 90° | [Cuadra visible 18](C24-MODELADO.md). El punto está dentro del polígono de C24. Tiene cámara 3D libre y carece de un panorama asignado. |

La distancia en planta entre las dos anclas es 102.02 m en la proyección del modelo. Se conservan ambas. R-001/P14 es el hito 14 de [rutas.json](../public/recorrido/rutas.json) y el paso 26 de [red.json](../public/recorrido/red.json) tras intercalar posiciones. El paso 14 de la red ampliada es P07a. La clave de cámara se forma con ruta y clave del hito. El número de fila, el número de edificio y el ordinal visible de una cuadra tienen significados distintos.

### Frente de 124 · C3-09

El panorama histórico es `ywXPe_aoOm7HUa9l5NTdfg`. En el modelo está en X 177.808, Z 6.9011. El rumbo de ruta de 85.144° sigue la calle. El encuadre de 215.5° apunta al centro del sector de 208° a 223° documentado en la ficha. El 3D usa un ojo de 1.74 m sobre el plano de referencia, inclinación 0°, horizonte nivelado y apertura horizontal de 80°. Estos son parámetros de representación. Se desconoce la altura física del equipo de captura.

| Prueba | Primer impacto del modelo anterior | Primer impacto al activar la revisión arquitectónica |
|---|---|---|
| Estación a 215.5° | 45 · C3-03 en C22 a 11.77 m | 124 · C3-09 en C18 a 27.13 m |
| [Inspección de 124 a 213.07°](../public/recorrido/comparar.html?grupo=edificios&id=U124) | C3-09 a 25.99 m | C3-09 a 25.99 m |

El cambio de oclusión corresponde al ajuste visual estimado del torreón de C22. La obra física sigue sin medición. La cámara permanece fija entre las dos versiones en cada prueba. El comparador redondea el rumbo de inspección a 213.1°.

Se mantienen aparte el [acceso de la ficha](../public/levantamiento/c18-caminata.js), en X 173.440 y Z 19.285, rumbo 232°, a 13.13 m de P14, y la [lámina histórica](evidencia/C18-20261210/124-foto-y-modelo.jpg). En esa lámina la foto y el modelo usan 207°, inclinación y giro lateral de 0°, campo horizontal de 70° y 780 × 490 píxeles. La altura de Blender era una estimación de 2.5 m. Véanse [reproyección](../scripts/comparar-aerea-c18.py) y [cámara de Blender](../scripts/blender-c18.py).

## Alcance del catálogo

| Grupo | Encuadres | Modelo e ID | Solo ID | Solo 3D | Sin ambos recursos | ID distintos | ID con 3D |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rutas | 66 | 66 | 0 | 0 | 0 | 63 | 63 |
| Sitios de calle | 1,165 | 446 | 545 | 88 | 86 | 838 | 382 |
| Miradas | 127 | 0 | 0 | 87 | 40 | 0 | 0 |
| Total | 1,358 | 512 | 545 | 175 | 126 | 901 | 445 |

- El ID de una toma permite solicitarla. El proveedor puede retirar la foto o redirigirla. Las [condiciones del índice de sitios](RECORRIDO-PAC-360.md) describen las consultas de exteriores a 12 m. Varias anclas pueden remitir a una misma foto. Las coordenadas del sitio son las del proyecto y pueden diferir del centro de la cámara real.
- Cada paso de ruta conserva el campo `archivo` con el ID original y `pano` con el ID de consulta. R-001/P08 y R-002/P10 comparten una sustitución próxima de unos 4 m, sin desplazar la cámara 3D. R-003/P01 y R-003/P02a son contexto exterior. La navegación muestra 63 IDs de ruta incluyendo una sustitución. El recuento de 901 no suma dos veces el original y su reemplazo.
- El PAC contiene 127 de 128 miradas de origen. P031 queda fuera del anillo. Se comprueban los IDs para evitar corrimientos a partir de P032. Se conservan 74 rumbos de apertura revisados y sus rumbos originales.
- En los [pasos validados](../public/recorrido/pasos-pac.json), seis sitios usan una posición alternativa señalada entre 0.25 y 4.25 m. Solo S0766 tiene además un ID de panorama. Los sitios sin acceso llevan `modelo: null` y el motivo de la restricción.
- Los 63 JPG de la red son de 2048 × 1024 y carecen de una fecha EXIF. Se acreditó el mes en seis ID, presentes en siete pasos de ruta. Para P14 se comprobó directamente la fecha visible en Google Maps. Las demás fechas proceden de fichas de evidencia. El campo `fecha` queda vacío cuando falta respaldo específico. El archivo utiliza la orientación nativa. El ajuste histórico de [roll.json](../public/recorrido/roll.json) pertenece al perfil anterior.
- El apartado `fuentesHistoricas` conserva 55 ID fechados, seis compartidos con la navegación y 49 adicionales procedentes de registros de campo anteriores. Los punteros después de `#` localizan las filas de evidencia originales, incluidas sus poses cuando se conocen. Se mantienen fuera de la red los ID adicionales. El registro no presupone que sigan disponibles ni que una toma de otra fecha equivalga a la actual.

## Comprobación por unidad y por dirección

La membresía procede de [cuadras.json](../public/levantamiento/cuadras.json) y los números de [identificadores provisionales](../public/levantamiento/identificadores-provisionales.json). Los números 140 y 141 son segmentos de EB-SW. El inventario incluye dos recintos abiertos, 12/B1-03 y 49/EB-NE. La cámara S1051 de 12 apunta al suelo a −4.734° porque la versión vigente deja abierto el predio. Se conserva una sola ficha por unidad.

| Bloque comprobado, según ordinal visible | Unidades | Toma principal citada en la ficha | Con alternativa | Encuadres |
|---|---:|---:|---:|---:|
| C18 · 33 | 21 | 1 | 21 | 63 |
| C24 · 18 | 7 | 6 | 7 | 21 |
| 1–8 | 34 | 6 | 34 | 102 |
| 9–16 | 22 | 15 | 22 | 66 |
| 17 y 19–24 | 19 | 6 | 19 | 57 |
| 25–32 | 36 | 0 | 35 | 105 |
| Total | 139 | 34 | 138 | 414 |

La [prueba reproducible](../scripts/camaras-pac.mjs) empieza con los dos pilotos. Genera un corte horizontal de la escena a la cota del ojo, con caras de contexto y obstáculos. En las 687 cámaras 3D barre 720 direcciones cada 0.5° con alcance máximo de 185 m. Así se obtienen 494,640 rayos de selección. La franja continua más amplia de cada unidad ofrece un centro candidato. En 124 se elige explícitamente la ventana oriental para poder contrastar ambas versiones.

La selección prioriza fuentes citadas por la unidad, ID de panorama, ausencia de sustitución y de desplazamiento, amplitud del frente aparente y cercanía. Se retienen hasta tres candidatos con ID distintos. **Los 414 encuadres alcanzan primero la unidad correcta en las dos versiones de la malla mediante Raycaster de Three.js.** El registro de 118/D3-18 solo tiene una vista entre los candidatos comprobados. Las fichas de 35 unidades citan algún panorama local. Para 53/C3-11 las referencias citadas no ofrecieron un impacto frontal comprobable en este barrido y se dejó una candidata de sitio. Una línea visual en el modelo no demuestra que el frente se vea en la foto.

### Correcciones al comprobar la malla móvil

El primer corte de la escena detallada dejaba siete centros ocluidos en la versión móvil. El campo `ajusteDesde` conserva el intento anterior. Se corrigieron los ángulos sin cambiar el ID ni la posición.

| Unidad | Estación | Rumbo corregido | Inclinación corregida |
|---|---|---:|---:|
| 136 | S0202 | 161.5° | +1° |
| 136 | S0307 y S0308 | 162.5° | +0.8° |
| 139 | S0202 | 158.7° | +1.5° |
| 139 | S0308 | 160.2° | +1.3° |
| 16 | S0963 | 119.5° | +2° |
| 16 | S0966 | 243.1° | +0.5° |

En 136 y 139 la elevación evita intersecciones prematuras con el cerro. Los dos cambios en vistas alternativas de 16 permiten ver el frente entre los predios vecinos. La comprobación se repitió en la malla móvil, con cada pose exacta y también redondeada a décimas. Los 414 rayos centrales llegaron a la unidad asignada en la versión de partida y en la mejorada. La prueba comprueba el centro de cada encuadre. El ancho y los extremos visibles siguen pendientes de cotejo con la realidad.

En [64/A3-08](../public/recorrido/comparar.html?grupo=edificios&id=U64) se corrigió la atribución del cuerpo original mediante el nombre completo de su planta. Las tres cámaras miran a la ubicación real del modelo, lejos de la copia desplazada por una transformación repetida. R-002/P02 y P01a apuntan a 0° desde Chihuahua. S0137 apunta a 270° desde Abasolo. La malla móvil arroja 5.07 m al volumen original y 4.95 m al frente repuesto en P02. Es una diferencia geométrica del modelo, sin precisión topográfica.

### Comprobación en ocho direcciones

La segunda comprobación toma ocho rumbos por cámara de 3D, de 0° a 315° cada 45°. Se verifican 5,496 rayos en el modelo anterior y otros 5,496 en el revisado. Se sustituyeron ocho predicciones del corte para P036 por los resultados de la malla 3D. El cambio de visibilidad afecta a 13 rumbos. Cuatro se explican por el torreón de C22. Otros nueve se relacionan con los dos paños recolocados de 64 en C24.

| Cámara | Rumbo | Anterior | Revisado |
|---|---:|---:|---:|
| R-001/P14 | 225° | 45 | 123 |
| S0143 | 225° | 45 | 124 |
| S0454 | 45° | 45 | 51 |
| S0455 | 0° | 45 | 50 |
| S0036 | 315° | 64 | Sin atribución |
| S0124 y S0125 | 45° | 64 | Sin atribución |
| S0199 | 135° | 64 | Sin atribución |
| P036 | 45° | 54 | 64 |
| P036 | 90° | 55 | 64 |
| P036 | 135° | 51 | 64 |
| P036 | 180° | 49 | 64 |
| P036 | 225° | 47 | 64 |

Los campos `octantes` y `octantesMejora` expresan los números de unidad. Un valor nulo indica que el rayo no alcanzó una unidad atribuible. El segundo campo se omite cuando la secuencia es idéntica. Estas pruebas aíslan la arquitectura sin la propuesta de mobiliario. No equivalen a una revisión visual de los panoramas, una certificación del estado actual ni una medición de fidelidad.

## Reproducir

Desde la raíz del repositorio, con las dependencias instaladas y las capas de arquitectura presentes, ejecutar en este orden.

```sh
node scripts/camaras-pac.mjs
node scripts/pruebas-red-pac.mjs
node scripts/pruebas-gestos360.mjs
```

El primer comando calcula el registro, compara byte por byte y falla si hay diferencias. Antes de actualizarlo se revisan las causas. Para regenerarlo deliberadamente se usa `node scripts/camaras-pac.mjs --escribir`. Los SHA-256 identifican los JSON de entrada. El resumen del archivo fotográfico se calcula por orden de ID, concatenando el ID, dos puntos, el SHA-256 hexadecimal del JPG y el salto de línea por cada elemento. No se descargan panoramas ni se usan credenciales.
