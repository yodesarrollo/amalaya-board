# Amalaya · Caminata integrada y puntos 360

El portal principal y explorar.html abren Mapa PAC en la misma pestaña. Al cerrar, vuelve el foco al control de apertura y se recupera la estación. La vista del plano no inicia la descarga de la escena 3D.

## Cómo probar

Abrir `recorrido/sitios.html` en el build. En Caminar 3D, cambiar la luz en la esquina superior izquierda para comparar el mismo punto de partida. En equipos sin WebGL se usa la geometría móvil con cámara en perspectiva y un cálculo simplificado de iluminación. Recorrer avanza hasta el último punto de la ruta. Los enlaces de cruce aparecen cuando dos rutas comparten identificador. La distancia es en planta entre anclas, no distancia caminada ni deslinde.

La pestaña 360° elige la entrada por identificador exacto en `entradas-360.json`. Los enlaces se obtienen con la opción de inserción de [Google Maps](https://about.google/brand-resource-center/products-and-services/geo-guidelines/). Para 62 de 63 ubicaciones se comprobó el identificador original. Google redirige una, compartida por R-001 P08 y R-002 P10, a una panorámica a unos 4 m. Se indica como cercana y el modelo mantiene sus coordenadas. Los 66 pasos, incluidos los cruces, usan el rumbo de su propia ruta. El visor del recorrido existente sigue disponible. Las flechas del pie cambian la estación para comparar con el 3D. La navegación interna de Google no comunica su cámara al modelo. El botón Street View de cada paso abre su ID y ubicación de respaldo con [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Si un ID ya no existe, Google puede mostrar la imagen cercana disponible. No se importaron fotos nuevas de Google ni se retocaron las existentes.

## Identidad y comprobación

- [Historial de las cuatro rutas](https://github.com/yodesarrollo/amalaya-board/blob/359d27adc3e0f0743bec2a82284d73eda05b133c/public/recorrido/rutas.json) · blob e698e5d621305ca31d05976ceb430af01705f21a. El índice red.json intercala 29 pasos y conserva los 37 hitos por ID, coordenadas y clave. Los puntos con sufijo «a» son intermedios. El orden numérico indica el paso en esa vista. Las referencias de las fichas se mantienen en rutas.json.
- Las cuatro rutas suman 66 pasos y 63 IDs únicos. El PAC de referencia contiene 61. R-003 P01 y P02a son contexto exterior. Un ID compartido en el cruce con Serdán difiere unos 3 cm por redondeo entre las fuentes. Se resuelve por ID.
- La mediana de separación por Haversine baja de 20.25 m a 10.15 m. Quedan saltos de 25 m en R-001 P04a a P05 y 20.6 m en R-002 P08 a P09. En Obregón la cámara 3D vuelve al eje de calle para evitar una esquina. Ese punto de paso no se asignó a una foto.
- Mapa PAC usa el contorno del tablero, manzanas INEGI de diciembre de 2025 y ejes [OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL de septiembre de 2026. Interseca cada segmento con el polígono. Omite el acceso privado marcado, entradas para autos y pasillos de estacionamiento. Muestrea a intervalos de hasta 10 m antes de descartar duplicados a 4 m y sitios cercanos a una estación a 5 m. Las 1,165 consultas sobre los ejes y las 127 miradas del proyecto son independientes de las cuatro rutas.
- La vigencia de las tomas y la navegación entre ellas dependen de Google. Los 66 pasos del índice sí cargaron localmente con y sin WebGL a 440 × 956. La orientación nativa evita aplicar dos veces una corrección de horizonte. El perfil anterior del visor local permanece en `?nivel=legacy`. No se cambió ningún JPG.

## Sitios por calle · 13 de diciembre de 2026

En Mapa PAC, elegir «Sitios por calle». En la calle Juan Álvarez, S0246 permite comparar el modelo y la vista de Google. En 360° las flechas avanzan a otra toma identificada. Se omiten duplicados consecutivos, se avisa al cambiar de calle o saltar más de 25 m y se conserva el sitio al cambiar de vista. El filtro de calle permite acotar la secuencia. Una toma cercana puede servir a más de un sitio.

Se consultaron [metadatos oficiales](https://developers.google.com/maps/documentation/streetview/metadata) de exteriores en un radio de 12 m. Se comparó la distancia local WGS84 y se descartaron las respuestas fuera del anillo PAC. De 1,165 sitios, 991 tuvieron correspondencia y 174 quedaron sin confirmar. El archivo `panoramas-pac.json` conserva exclusivamente la relación de sitio e [identificador de panorama](https://developers.google.com/maps/documentation/streetview/policies), con 838 identificadores distintos. La diferencia de posición entre sitio y cámara, el radio, la densidad de muestreo y las actualizaciones de Google impiden interpretar esta cifra como un inventario de todas las fotos existentes. Los ID pueden cambiar. [Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map) recurre a la posición si un ID deja de resolver. El archivo de sitios consultado tiene SHA-256 `4a104e394556d5bddde6bd6a320003da65f462f71d0f4772c99aead4b865fcf8`.

La publicación genera `recorrido/embed-web.json` con AMALAYA_MAPS_EMBED, clave de navegador restringida a Embed y los dos dominios del portal. Sin esta configuración, las rutas conservan sus inserciones y los sitios ofrecen un enlace externo. La clave temporal de metadatos se retiró y no forma parte del portal.

## Límites del 3D

El índice `pasos-pac.json` valida 22,071 obstáculos. De los sitios, 528 están libres, 6 admiten una cámara señalizada a menos de 5 m sobre el mismo eje, 5 quedan obstruidos y 626 quedan fuera del modelo. Hay 452 tramos entre vecinos transitables en ambos sentidos y 87 miradas con cámara de 127. La reproducción automática se detiene en discontinuidades. El 3D usa 74 rumbos de apertura revisados en móvil para evitar muros inmediatos o calles sin horizonte construido. Los rumbos de Google y los puntos originales se conservan. El contexto de algunas zonas periféricas sigue siendo distante o incompleto.

Las juntas de banquetas y los acabados son aproximaciones visuales. La corrección de iluminación conserva la malla y los materiales originales en el modo de comparación. La vista ligera arranca si no hay WebGL, si se indica ahorro de datos o como respaldo mientras carga el detalle. Un giro manual conserva la vista y deja disponible la opción de pasar al modelo detallado.

## Reproducir

Desde la raíz del tablero, después de instalar las dependencias con npm ci, ejecutar

```sh
node scripts/generar-red-pac.mjs
node scripts/pruebas-red-pac.mjs
node scripts/pruebas-gestos360.mjs
node scripts/prueba-luz-calle.mjs
npm run pruebas
npm run build
npm run verificar:publicacion
# Con Playwright y Chromium disponibles
node scripts/pruebas-pac-ui.mjs dist
node scripts/pruebas-sitios-3d.mjs dist
node scripts/pruebas-carga-visor.mjs dist
```

La primera versión del empaquetado agrupó 163 módulos del visor. En Chromium 440 × 956 sin caché, render por software y 160 ms de demora por solicitud, la preparación pasó de 10.91 s a 6.56 s y de 176 a 13 solicitudes con contenedor y ortofoto. El modelo binario se conserva. Esta prueba local no mide el desempeño de un iPhone físico.

## Entorno propuesto · 13 de diciembre de 2026

En el Mapa PAC, abre Caminar 3D y pulsa **Entorno propuesto** para comparar el mismo encuadre. La selección se conserva en el enlace con `paisaje=0` al apagar la capa. La opción Modelo anterior la desactiva. En el recorrido principal se muestra con la versión Amalaya y se oculta en Actual. El acabado de las calzadas forma parte de la luz de calle.

- [Andador de Juan Álvarez](../public/recorrido/sitios.html?vista=3d&p=S0246) con árboles, jardineras y bancas. [Cruce de Guerrero](../public/recorrido/sitios.html?vista=3d&r=R-001&p=oPeLVib1XctGRnpbg4mQDA) con paso peatonal y luminarias.
- Las ubicaciones y dimensiones son propuestas de visualización sobre el modelo. No acreditan existencia en campo, proyecto ejecutivo ni cumplimiento de accesibilidad. Se conservan las banquetas, fachadas, cotas, fotos, 22,071 colisionadores de base y las entradas de Street View. Las rampas son geometría visual. Los 308 obstáculos temporales sólo intervienen con el entorno activo.
- Se distribuyen 21 árboles, 13 jardineras, 8 bancas, 111 farolas, 39 postes eléctricos, 116 bolardos y 99 rejillas. Hay 21 tramos de tendido, 20 cruces con 36 rampas donde hay apoyo, 11 líneas de alto, 15 tramos con líneas de carril y 25 tapas. La colocación depende del espacio libre. No se asignó mobiliario en C17 por falta de margen.
- La versión completa agrupa 65,861 triángulos por celdas de 64 m con un material compartido. El visor de baja memoria genera sólo las piezas próximas, dentro de 100 m, y actualiza el conjunto al recorrer 28 m. Ambas versiones utilizan los mismos anclajes y semillas. El empaquetado conserva una sola entrada por motor.
- Para comprobar las ubicaciones, ejecutar `node scripts/generar-vista-ligera.mjs`, `node scripts/ubicaciones-piso.mjs`, `node scripts/ubicaciones-urbanas.mjs` y `node scripts/pruebas-entorno.mjs` en ese orden, incluido en `npm run pruebas`. Los dos generadores de ubicaciones sólo escriben con `--escribir`. Se revisan apoyos, vértices, 621 vistas habilitadas, 452 enlaces y los 66 pasos originales.
