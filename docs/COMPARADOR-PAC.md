# Verificación del recorrido PAC

Base común de GitHub y GitLab `82f05ac183d02df30d3e1fe22fd7a42f5d284d64`. El piloto geográfico es la unidad 124 de C18 vista hacia el sur desde la última estación de la ruta Guerrero. La cuadra 18 del tablero, C24, se conserva separada de la clave C18. El punto P014 de miradas carece de una panorámica confirmada.

## Uso en el portal

1. En el mapa PAC, elige una posición y pulsa **Comparar**. Desde la calle o desde la vista 360° se conserva el identificador y el grupo de recorrido.
2. Gira cualquiera de los paneles del archivo, o utiliza los controles de rumbo, inclinación y campo horizontal. En Street View en línea, mueve el modelo o los controles comunes. El marco de Google es de otro origen y su giro interno no regresa al portal. **Centrar** recupera la misma toma. La inserción se solicita por ID, sin sustituir por otra foto al faltar un identificador.
3. Prueba **Alternar**, **Comparar**, **Anterior · #185**, **Modelo mejorado** y **Propuesta urbana**. Esta última sirve para explorar diseño y queda fuera de la calificación visual. La altura virtual es estimada. El paso entre sitios distantes se identifica como salto.
4. En **139 unidades** elige un registro y cambia entre sus cámaras. La dirección de cada una se calcula contra la malla, su visibilidad fotográfica se verifica por separado. Un mismo edificio puede contar con varias direcciones. Puedes copiar el enlace para repetir el punto y sus ángulos.
5. En **Revisar**, conserva evidencia y exporta el registro del navegador antes de borrar datos locales. La aplicación evita calificar una vista sin pareja y pide confirmación visual para Google en línea. El dictamen publicado es independiente de esas notas locales. El enlace **Informe de las 33 cuadras** muestra los resultados de la revisión, los responsables y las diferencias abiertas.

## Puntos reproducibles

- [P14 de Guerrero](../public/recorrido/comparar.html?id=R-001%2FP14&h=215.5&pitch=0&fov=80) · Incluye el frente de C3-09 y la esquina estimada C3-03.
- [P014 de miradas](../public/recorrido/comparar.html?id=P014) · Conservar gris mientras falte evidencia.
- [Segunda dirección de la unidad 124](../public/recorrido/comparar.html?id=U124&toma=1) · El índice de toma empieza en cero.
- [Dictamen reproducible](../public/recorrido/auditoria-pac.json) · El SHA-256 de la entrada móvil compilada identifica el modelo revisado.

## Comprobación local

Ejecutar desde la raíz del repositorio con Node y Python 3. Para cambiar la geometría, revisar el archivo de calibración correspondiente antes de regenerarlo. La compilación no debe borrar las decisiones de revisión.

```sh
npm ci
npm run pruebas
python3 scripts/pruebas-puente.py
npm run verificar:publicacion
npm run build
node scripts/validar-informe-pac.mjs dist
npm --prefix herramientas/simulador ci --no-audit --no-fund
npm run pruebas:pac-ui
node scripts/laminas-pac.mjs dist tmp/pac/laminas
```

Las pruebas de navegador requieren Chromium de Playwright o una ruta válida en CHROMIUM y CHROMIUM_PATH. La validación contra dist detecta un motor distinto del que recibió la auditoría. Tras modificar el motor se necesita una nueva revisión del mismo encuadre y actualizar la evidencia. El generador de láminas solo lee el modelo. Los archivos WebP del informe representan las cámaras del proyecto, sin fotografías de terceros.

El archivo de ruta ya presente en el portal se consulta sin modificar sus imágenes. Las nuevas ubicaciones remiten al visor oficial de Google. Las pruebas sin conexión simulan la dirección de la inserción, sin utilizar una clave real. No sirven para certificar que la imagen se vea en el dominio desplegado.

## Evidencia complementaria

- [Cámaras](CAMARAS-PAC.md)
- [Arquitectura](ARQUITECTURA-PAC.md)
- [Superficies](SUELO-PAC.md)
- [Paisajismo](PAISAJISMO-PAC.md)
- [Rendimiento](RENDIMIENTO-PAC.md)
