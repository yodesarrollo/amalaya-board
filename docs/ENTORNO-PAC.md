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
