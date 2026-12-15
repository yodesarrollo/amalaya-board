# Padrón Maestro de Direcciones y Negocios Consolidados — PAC Amalaya (80 cuadras)

Generado: 2026-12-14  
Archivo de datos: `public/datos/unidades-pac.json` (794 KB)

## Cobertura real alcanzada (sin números inventados)

| Indicador | Conteo real |
| --- | ---: |
| Cuadras cubiertas (`C01`–`C80`) | **80 / 80** |
| Unidades lógicas totales | **497** (139 Zona Núcleo + 358 Entorno PAC) |
| Cuerpos del modelo 3D vinculados | **139** Núcleo + **387** Entorno (0 huérfanos) |
| Unidades con número exterior real | **300 / 497** (60.4%) |
| Confianza `confirmada_multifuente` | **70** |
| Confianza `referencia_fuente_unica` | **230** |
| Solo esquina / referencia de frente sin número | **197** |
| Unidades con notas/discrepancias detectadas | **133** |
| Unidades con vista 360° (`pano_id`) | **464** |
| Inmuebles con negocios/locales mapeados | **200** (**500** establecimientos) |
| Negocios `comprobado_foto` (verificados con foto) | **37** |
| Negocios `consolidado_multifuente` (2+ fuentes) | **43** |
| Negocios `registrado_denue` (INEGI DENUE Nov 2026) | **420** |

## Fuentes trianguladas

1. **INEGI DENUE Noviembre 2026** (ajustado espacialmente dentro de cada manzana `<= 5 m` y polígono de edificio `<= 15 m`; `519` establecimientos enlazados).
2. **INEGI Marco Geoestadístico** (`26fm` Frentes de Manzana para los 80 `cvegeo`).
3. **Esri ArcGIS World Geocoder** (`PointAddress` deduplicado 1:1 por predio + `POI`).
4. **OpenStreetMap** (traza vial y comercios del Centro de Hermosillo).
5. **Google Maps, Google Street View y evidencia fotográfica real** del levantamiento Amalaya (`datos-fuente/verificacion-google-maps-pac.json` y `datos-fuente/negocios-comprobados-pac.json`).
6. **Referencias documentales previas del proyecto** (`public/levantamiento/direcciones-referencias.json`).

## Negocios comprobados visualmente mediante fotografía (37)

| Cuadra | Unidad | Dirección | Negocio / institución | Evidencia |
| --- | --- | --- | --- | --- |
| C02 | `PAC-C02-02` | Rosales 111 | **Huupa Coffee** | google_maps_foto · 360° S1114 |
| C04 | `PAC-C04-01` | Blvd. Hidalgo · Root Beer Hits | **Root Beer Hits** | foto_repo (`levantamiento/evidence/paramento-ronda2-20261008/H02-foto.jpg`) · 360° S0381 |
| C05 | `PAC-C05-01` | Obregón 75 | **Pachos Burros** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-N1-oKG8-184.jpg`) · 360° S0963 |
| C05 | `PAC-C05-01` | Obregón 75 | **Su Super Burro** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W1-uVxg-112.jpg`) · 360° S0963 |
| C05 | `PAC-C05-02` | Obregón 75 | **Bar La Verbena** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-E1-3cKC-224.jpg`) · 360° S0958 |
| C05 | `PAC-C05-02` | Obregón 75 | **Espuma Artesanal Taproom** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-N3-SlP1-172.jpg`) · 360° S0966 |
| C05 | `PAC-C05-06` | Rosales 115-2 | **Iglesia Misericordia y Verdad** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W7-HnAl-070.jpg`) · 360° S0871 |
| C05 | `PAC-C05-06` | Rosales 115-2 | **TLM Limpieza y Mantenimiento** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W6-6lgT-082.jpg`) · 360° S1061 |
| C05 | `PAC-C05-07` | Sufragio Efectivo 117-C | **JM Automotriz** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-E7-R5MD-262.jpg`) · 360° S0876 |
| C08 | `PAC-C08-03` | Juan Álvarez 19 | **Centro Delta · Oficinas y Eventos** | foto_repo (`levantamiento/evidence/c08-cierre-20261008/c08-se-foto.jpg`) · 360° S0432 |
| C12 | `PAC-C12-01` | Pino Suárez · Órbita Anticafé | **Órbita Anticafé** | google_maps_foto · 360° S0809 |
| C20 | `PAC-C20-05` | Obregón 55–59 | **La Casona Obregón 55** | foto_repo (`levantamiento/evidence/C2-04/20261006-01-cierre.png`) · 360° S0166 |
| C21 | `PAC-C21-04` | Obregón 22 | **Cervecería La Barra Hidalgo** | foto_repo (`levantamiento/evidence/C21/20261110-modelado/foto-vs-modelo.jpg`) · 360° S0333 |
| C21 | `PAC-C21-04` | Obregón 22 | **Club Social y Deportivo Obregón** | foto_repo (`levantamiento/evidence/paramento-20261007/P09-foto.jpg`) · 360° S0313 |
| C21 | `PAC-C21-04` | Obregón 22 | **El Colegio de Sonora · Posgrado** | foto_repo (`levantamiento/evidence/paramento-20261007/W02-foto.jpg`) · 360° S0450 |
| C24 | `PAC-C24-04` | Aquiles Serdán 93 | **Súper del Norte Express** | foto_repo (`levantamiento/evidence/C24/20261110-modelado/foto-modelo.jpg`) · 360° S0026 |
| C24 | `PAC-C24-07` | Aquiles Serdán 1 | **OXXO Serdán y Garmendia** | foto_repo (`levantamiento/evidence/CH-GA-OXXO/02-avance-calzada.png`) · 360° S0027 |
| C25 | `PAC-C25-07` | Aquiles Serdán 98 | **Woolworth / Banorte Serdán** | foto_repo (`levantamiento/evidence/A3-01/20261006-01-cierre.png`) · 360° S0026 |
| C25 | `PAC-C25-08` | Aquiles Serdán 112 | **Fantasías Miguel Hermosillo** | foto_repo (`levantamiento/evidence/C24/20261110-modelado/foto-modelo.jpg`) · 360° S0027 |
| C30 | `PAC-C30-02` | Aquiles Serdán 119 | **Farmacias Guadalajara · Sucursal Serdán** | foto_repo (`levantamiento/evidence/C30/20261110-modelado/panorama-r000-p1-235.jpg`) · 360° S0773 |
| C30 | `PAC-C30-04` | Garmendia 186 | **Casa Garmendia · Café y Churrería** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-garmendia-sur-20261008.jpg`) · 360° S0333 |
| C30 | `PAC-C30-05` | Aquiles Serdán 141 | **Banco BBVA · Sucursal Serdán** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-yanez-banco-20261008.jpg`) · 360° S0976 |
| C30 | `PAC-C30-06` | Aquiles Serdán 127 | **Biblioteca Gerardo Cornejo Murrieta (ColSon)** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-serdan-biblioteca-20261008.jpg`) · 360° S0773 |
| C30 | `PAC-C30-07` | Obregón 58 | **Instituto Sonorense de Cultura (ISC)** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-obregon-isc-20261008.jpg`) · 360° S0166 |
| C31 | `PAC-C31-05` | Aquiles Serdán 122 | **Mueblería México (Edificio Bley)** | foto_repo (`levantamiento/evidence/SER-BLEY/02-avance-calzada.png`) |
| C33 | `PAC-C33-01` | Pino Suárez 160 | **Palacio Federal / Correos de México** | foto_repo · 360° S0985 |
| C34 | `PAC-C34-03` | Dr. Noriega 82 | **Mariscos El Charro** | google_maps_foto |
| C35 | `PAC-C35-03` | Dr. Noriega 68 | **Hotel Washington** | google_maps_foto |
| C36 | `PAC-C36-02` | Guerrero 99-A | **El Rey · Uniformes, Disfraces y Más** | google_maps_foto |
| C36 | `PAC-C36-04` | Guerrero 91 | **La Lagunilla de Hermosillo** | google_maps_foto |
| C37 | `PAC-C37-01` | Guerrero 84 | **Comercial Zazueta (Matriz Centro)** | google_maps_foto |
| C38 | `PAC-C38-04` | Monterrey 39 | **Chinaloa** | google_maps_foto · 360° S0464 |
| C39 | `PAC-C39-02` | Morelia 81 | **Edificio El Parián / Centro de Ventas Telcel** | street_view_pac · 360° S0464 |
| C41 | `PAC-C41-03` | Monterrey 35 | **Mercado Municipal No. 1 José María Pino Suárez** | street_view_pac · 360° S1089 |
| C41 | `PAC-C41-04` | Monterrey 150-A | **Telas Parisina · Hermosillo** | google_maps_foto · 360° S0464 |
| C41 | `PAC-C41-05` | Elías Calles 74 | **Modatelas · Hermosillo II** | google_maps_foto · 360° S0072 |
| C70 | `PAC-C70-01` | Dr. Paliza 22 | **OXXO Palacios HMO** | google_maps_foto · 360° S1164 |

## Fase 2 — Cómo conciliar cuando llegue el padrón de Catastro

Los IDs internos `unidad_id` (`PAC-C30-06`, etc.) y `modelo_ids` (`ISC-58`, `EB-SW`, etc.) son estables y nunca se sobreescriben. Cuando recibas el archivo de Catastro (JSON, GeoJSON o CSV con columnas como `clave_catastral`, `calle`, `numero_exterior`, `cuadra_id`, `lng`, `lat`):

1. Previsualizar cambios sin modificar el padrón:
```bash
node scripts/conciliar-catastro-pac.mjs --entrada ruta/catastro.csv --dry-run
```
2. Aplicar oficialmente (promueve la dirección catastral, preserva la anterior en `catastro.alias_anteriores` y soporta cruces 1:1, 1:N subdividido y N:1 fusionado):
```bash
node scripts/conciliar-catastro-pac.mjs --entrada ruta/catastro.csv --aplicar
```
