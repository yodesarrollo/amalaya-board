# Amalaya · entorno del mapa y la caminata

## Cómo verlo

En Mapa 3D, abrir Leyenda y elegir El Parián, Guerrero, Palacio de Gobierno, Catedral, Cuadra 26 o Cuadra 27. Encuadrar PAC devuelve la vista general. Los enlaces del tipo `?seccion=mapa&pac=todo&fachada=C39` usan la misma cámara de aproximación.

En Comparar, abrir el modelo mejorado de Callejón Velazco en `recorrido/comparar.html?grupo=sitios&id=S0598&vista=modelo&version=calle`. El selector Antes · #191 conserva la perspectiva anterior para comparar. Las vistas previas de otras versiones también siguen disponibles.

## Qué se representa

Se conservan el inventario de 139 unidades, sus identificadores, el binario móvil, los puntos 360° y las colisiones. El entorno es una capa de representación que se calcula al cargar la escena, con dos niveles de detalle y agrupación por cuadra. No crea nuevos registros de inmuebles o entradas transitables. Las dimensiones, ritmos de vanos, acabados y ornamentos son estimaciones visuales pendientes de cotejo desde la calle.

- Se reutilizan 314 cuerpos de las cuatro colecciones de expansión. Las 9 plazas se mantienen abiertas. Mercado y Catedral constan de varias piezas que se contabilizan por separado. En WebGL la caminata ya dibujaba Catedral, el mapa necesita incorporarla aparte. En el móvil se reemplaza su envolvente simplificada solo en la edición mejorada.
- El archivo cubiertas-estimadas.geojson añade 32 contornos interiores de azotea. Las imágenes de referencia, su atribución y sus huellas SHA-256 figuran en el archivo. La fecha de consulta de las ortofotos no certifica la fecha de captura.
- No se ocuparon los espacios libres por defecto. Se descartó el volumen de Banxico que se superponía a las unidades 26 y 27. Siguen pendientes los predios sin una huella segura y el contraste de cada fachada con su fotografía. La ortofoto no cubre todos los extremos del polígono.
- Las líneas de 11 huellas estimadas se retiran respecto de cinco ejes de servicio y del andador Guerrero. Los ajustes se calculan desde los ejes locales y no modifican la cartografía fuente. El paso de un visitante se verifica por separado de la anchura legal o física de la calle.

| Cuadra | Cubiertas nuevas | Referencia |
|---|---:|---|
| C12 | 1 | Ortofoto |
| C13 | 1 | Ortofoto |
| C25 | 3 | Ortofoto |
| C26 | 8 | Ortofoto |
| C27 | 12 | Ortofoto |
| C46 | 7 | Ortofoto |

## Reproducción

Ejecutar en la raíz con dependencias instaladas.

```sh
node scripts/generar-entorno-pac.mjs
node scripts/pruebas-entorno-pac.mjs
node scripts/pruebas-levantamiento-mapa.mjs
npm run build
npm run pruebas:pac-ui
```

El generador compara los datos deterministas con el archivo publicado. Al cambiar el trazado, regenerar con `--escribir`. Las pruebas detectan si se pierde una pieza, si la cota o las caras son inválidas, si queda una cámara dentro o a menos de dos metros de la planta, o si el peso supera el presupuesto. Esta distancia se mide contra el contorno, sin contar cornisas.

La comparación con #191 se hizo con cámaras idénticas y el modelo real del portal local. C26 y C27 muestran los volúmenes recuperados. C34 y C39 muestran huecos de fachada. C67 conserva el vacío interior. C65 recupera las torres y la cúpula en el mapa. El contraste comprueba que las mejoras se ven. La fidelidad individual de los inmuebles sigue en revisión.

## Revisión de imagen y carga del 14 de diciembre de 2026

En la leyenda de Mapa 3D también se puede escoger Palacio Municipal (C64), Mercado Municipal (C41), Cuadra 46 (C46) y Andador Juan Álvarez (C08). En C08, alternar Actual y Amalaya para comparar las calles y el mobiliario propuesto. Desde la leyenda se llega a [Comparar fachadas](../public/recorrido/comparar.html?grupo=fachadas&id=S1089&vista=doble&fuente=google). Luz anterior · #192 compara la iluminación sobre la misma geometría actual.

### Alcance de las nuevas vistas

El comparador ofrece otras 408 vistas fijas en puntos del registro de sitios con panorama fuera de la zona transitable. Se conservan las 687 cámaras de modelo del registro original, los 512 pares de referencia y los 1,165 sitios. El nuevo grupo utiliza esos puntos sin duplicar sitios y sin moverlos. No habilita caminar entre ellos. Los encuadres se calculan desde el ancla de cada sitio, con altura de cámara de 1.74 m en el modelo. La imagen de Google puede corresponder a una posición cercana y a una altura distinta.

El generador scripts/vistas-fachada-pac.mjs comprueba distancia a plantas y colisionadores, ángulo, distancia al frente y tres rayos en planta antes de proponer una vista. Validar ese cálculo no acredita la coincidencia de la foto. Se excluyen los puntos obstruidos. Para reproducir el listado se usa node scripts/vistas-fachada-pac.mjs y para regenerarlo se agrega --escribir.

### Forma y evidencia

- El archivo cubiertas-contexto.geojson suma 44 secciones de azotea de aproximadamente 2,938 m² en 13 cuadras. Se incorporaron una en C13, C18, C66, C67, C70 y C73, cuatro en C20, dos en C25, cuatro en C26, once en C27, doce en C46, tres en C55 y dos en C57. Esri World Imagery en las dos resoluciones locales es la referencia para su trazado interior. El archivo indica los límites de interpretación por cuadra y las huellas digitales de ambas fuentes. El total de 390 cuerpos de entorno incluye varias piezas de un mismo inmueble.
- En el Mercado se cotejó el acceso de Plutarco Elías Calles en Street View del sitio S1089 a 347°, inclinación de 10° y apertura de 88°. Se interpretaron la entrada ancha con reja, los tríos de arcos contiguos, los paneles, la balaustrada y el zócalo. Los tramos de los extremos siguen el ritmo por continuidad. La cota de 6.2 m corresponde al volumen previo. La referencia no certifica medidas ni la fecha de construcción. Se conservó el identificador del panorama, sin copiar imágenes nuevas.
- La ortofoto de ground-reference.jpg guía el hueco norte de C64, las bandas en las cubiertas de El Parián y los faldones del Mercado. El uso de las bandas, las alturas, el hueco del patio, los espesores y los vanos son aproximados. No se da por verificada la fachada norte desde S0178. Las pilastras y relieves de C67 y C65 son interpretaciones y se preservan los vacíos interiores.
- Los remates, toldos, estucos, vidrios, sombras y juntas se estiman por tipología. El mobiliario de propuesta se muestra bajo demanda al pulsar Amalaya. El mapa omite cinco apoyos próximos a elementos existentes y el tendido que perdería soporte. Los elementos del escenario de propuesta no certifican el estado actual.

### Control de peso y tiempo de respuesta

Los alzados se representan en el primer pase con materiales por vértice y colores en bytes. El núcleo se agrega sin duplicar el Mercado. Se agruparon dinteles y zócalos en paños continuos para conservar los límites de geometría y de peso de la revisión anterior. La capa de entorno pasa de 40,903 a 37,061 triángulos en la vista ligera, y de 177,355 a 189,283 en detalle. El archivo mapa-pac.js pasó de 693,189 a 716,506 bytes gzip en la compilación local. El binario móvil del levantamiento no se modifica.

Los perfiles de Chromium local con renderizado por software sirven para comparar cargas en el mismo equipo. No son tiempos garantizados de red ni de un dispositivo físico. En C27 con ventana de 1050 × 800 se vio primero el entorno y después el núcleo. La fase completa siguió en torno a cinco segundos. Las referencias visuales individuales pendientes se mantienen abiertas.

## Mercado, Jesús García y encuadres exteriores · 14 de diciembre de 2026

Desde Leyenda se puede elegir Mercado Municipal o Jesús García y abrir la comparación de la fachada elegida. También se puede entrar con `?seccion=mapa&pac=todo&fachada=C41` o `?seccion=mapa&pac=todo&fachada=C47`. El [comparativo del modelo](evidencia/pac-antes-despues.jpg) recoge las dos vistas y el nuevo encuadre lateral de Catedral.

### Referencias y límites

- En S1089 se conserva la cámara de Plutarco Elías Calles a 347°, +10° y apertura de 88°. La anchura proyectada del acceso del Mercado pasa de 307 a 151 píxeles en una vista de 1042 × 787. Se corrigieron su eje, la reja, arquerías y capotas. La cota de las jambas en el edificio real, los extremos y la profundidad de los toldos siguen pendientes de medición.
- Las cinco vistas S0008 a S0012 de Jesús García orientaron los alzados de C47-16 y C47-17, las cortinas metálicas, los vanos altos, el balcón y el paso de servicio. El arbolado, los apoyos y el tendido se sitúan aproximadamente. Los límites de las copas, los muebles, alturas y el frente norte de C47-18 requieren comprobación en campo. Se usó la referencia visual de Street View sin adjuntar imágenes de Google.
- Se conserva la posición de las 408 estaciones de fachada. Se ajustó el encuadre de 123, entre ellas S0353 en Catedral, para ver la torre lateral. Las otras cámaras del recorrido se validan con la prueba de separación respecto de las huellas. Las 687 cámaras transitables conservan al menos 2 m de margen frente a los cuerpos del entorno. El mínimo local fue de 2.009 m.
- Las vistas fijas reutilizan la cartografía local para 230 tramos de asfalto, 170 de sendero y 209 secciones de acera. Se descartan los cruces que invadirían construcciones o superficies ya modeladas. La sección vial y el tono de los acabados son estimaciones. Se conservan las 139 unidades inventariadas, los 390 cuerpos de contexto y el binario móvil.

### Comprobaciones

El barrido local de Chromium a 440 × 956 revisó los 408 identificadores en el visor 3D y en la mitad de modelo del comparador, sin cargar fotografías externas. Esta prueba detecta errores de dibujo y recortes. La concordancia fotográfica solo se revisó visualmente en los seis puntos citados.

La maqueta prepara las texturas en segundo plano cuando es posible, conserva un modo de respaldo y distribuye la carga de edificios en varios turnos. En una prueba táctil simulada a 440 × 956, el detalle completo de C41 pasó de 4.83 a 3.74 s y el bloqueo más largo de 1.55 a 0.40 s. Se conservaron las 22,071 colisiones del núcleo. Los tiempos varían con el equipo, la red y la vista. Con gzip, el paquete medido del mapa creció 6,742 bytes y la entrada de calle ligera 12,739 bytes frente a la revisión 193.

Para reproducir las comprobaciones de geometría y encuadre, ejecutar `npm run pruebas:pac`. Para comprobar el visor compilado, ejecutar `npm run build` y después `npm run pruebas:pac-ui` con Chromium disponible.
