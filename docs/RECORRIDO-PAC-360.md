# Amalaya · Caminata integrada y puntos 360

El portal principal y explorar.html abren Mapa PAC en la misma pestaña. Al cerrar, vuelve el foco al control de apertura y se recupera la estación. La vista del plano no inicia la descarga de la escena 3D.

## Cómo probar

Abrir `recorrido/sitios.html` en el build. En Caminar 3D, cambiar la luz en la esquina superior izquierda para comparar el mismo punto de partida. En equipos sin WebGL se usa la geometría móvil con cámara en perspectiva y un cálculo simplificado de iluminación. Recorrer avanza hasta el último punto de la ruta. Los enlaces de cruce aparecen cuando dos rutas comparten identificador. La distancia es en planta entre anclas, no distancia caminada ni deslinde.

La pestaña 360° elige la entrada por identificador exacto en `entradas-360.json`. Los enlaces se obtienen con la opción de inserción de [Google Maps](https://about.google/brand-resource-center/products-and-services/geo-guidelines/). Para 62 de 63 ubicaciones se comprobó el identificador original. Google redirige una, compartida por R-001 P08 y R-002 P10, a una panorámica a unos 4 m. Se indica como cercana y el modelo mantiene sus coordenadas. Los 66 pasos, incluidos los cruces, usan el rumbo de su propia ruta. El visor del recorrido existente sigue disponible. Las flechas del pie cambian la estación para comparar con el 3D. La navegación interna de Google no comunica su cámara al modelo. El botón Street View de cada paso abre su ID y ubicación de respaldo con [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Si un ID ya no existe, Google puede mostrar la imagen cercana disponible. No se importaron fotos nuevas de Google ni se retocaron las existentes.

## Identidad y comprobación

- [Historial de las cuatro rutas](https://github.com/yodesarrollo/amalaya-board/blob/359d27adc3e0f0743bec2a82284d73eda05b133c/public/recorrido/rutas.json) · blob e698e5d621305ca31d05976ceb430af01705f21a. El índice red.json intercala 29 pasos y conserva los 37 hitos por ID, coordenadas y clave. Los puntos con sufijo «a» son intermedios. El orden numérico indica el paso en esa vista. Las referencias de las fichas se mantienen en rutas.json.
- Las cuatro rutas suman 66 pasos y 63 IDs únicos. El PAC de referencia contiene 61. R-003 P01 y P02a son contexto exterior. Un ID compartido en el cruce con Serdán difiere unos 3 cm por redondeo entre las fuentes. Se resuelve por ID.
- La mediana de separación por Haversine baja de 20.25 m a 10.15 m. Quedan saltos de 25 m en R-001 P04a a P05 y 20.6 m en R-002 P08 a P09. En Obregón la cámara 3D vuelve al eje de calle para evitar una esquina. Ese punto de paso no se asignó a una foto.
- Mapa PAC usa el contorno del tablero, manzanas INEGI de diciembre de 2025 y ejes [OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL de septiembre de 2026. Interseca cada segmento con el polígono. Omite el acceso privado marcado, entradas para autos y pasillos de estacionamiento. Muestrea a intervalos de hasta 10 m antes de descartar duplicados a 4 m y sitios cercanos a una estación a 5 m. Las 1,165 consultas candidatas sobre esos ejes y 127 miradas de proyecto interiores son independientes. No equivalen a una medición de cobertura, ni se agregan a la cuenta de panorámicas.
- La vigencia de las tomas y la navegación entre ellas dependen de Google. Los 66 pasos del índice sí cargaron localmente con y sin WebGL a 440 × 956. La orientación nativa evita aplicar dos veces una corrección de horizonte. El perfil anterior del visor local permanece en `?nivel=legacy`. No se cambió ningún JPG.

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
```

El nuevo render de caminata agrega 2,591 bytes gzip en los archivos del motor de calle. El modelo binario permanece intacto. La capa de sitios se descarga bajo demanda. En una corrida en Chromium con render por software y vista táctil de 440 × 956, la preparación de la escena pasó de 3.91 s a 5.13 s. No se ha medido en iPhone físico. Las sombras son de presentación, sin calibración solar.
