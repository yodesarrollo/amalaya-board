# Padrón Maestro de Direcciones y Negocios Consolidados — PAC Amalaya (80 cuadras)

Generado: 2026-12-15  
Archivo de datos: `public/datos/unidades-pac.json` (803 KB)

## Cobertura real alcanzada (sin números inventados)

| Indicador | Conteo real |
| --- | ---: |
| Cuadras cubiertas (`C01`–`C80`) | **80 / 80** |
| Unidades lógicas totales | **497** (139 Zona Núcleo + 358 Entorno PAC) |
| Cuerpos del modelo 3D vinculados | **139** Núcleo + **387** Entorno (0 huérfanos) |
| Unidades con número exterior real | **292 / 497** (58.8%) |
| Confianza `confirmada_multifuente` | **71** |
| Confianza `referencia_fuente_unica` | **221** |
| Solo esquina / referencia de frente sin número | **205** |
| Unidades con notas/discrepancias detectadas | **133** |
| Unidades con vista 360° total | **497 / 497** (100% · 467 recorrido PAC + 30 Street View directo C34–C37) |
| Inmuebles con negocios/locales mapeados | **200** (**458** establecimientos) |
| Negocios `comprobado_foto` (verificados con foto) | **95** |
| Negocios `consolidado_multifuente` (2+ fuentes) | **14** |
| Negocios `registrado_denue` (INEGI DENUE Nov 2026) | **349** |

## Fuentes trianguladas

1. **INEGI DENUE Noviembre 2026** (ajustado espacialmente dentro de cada manzana `<= 5 m` y polígono de edificio `<= 15 m`; `519` establecimientos enlazados).
2. **INEGI Marco Geoestadístico** (`26fm` Frentes de Manzana para los 80 `cvegeo`).
3. **Esri ArcGIS World Geocoder** (`PointAddress` deduplicado 1:1 por predio + `POI`).
4. **OpenStreetMap** (traza vial y comercios del Centro de Hermosillo).
5. **Google Maps, Google Street View y evidencia fotográfica real** del levantamiento Amalaya (`datos-fuente/verificacion-google-maps-pac.json` y `datos-fuente/negocios-comprobados-pac.json`).
6. **Referencias documentales previas del proyecto** (`public/levantamiento/direcciones-referencias.json`).

## Negocios comprobados visualmente mediante fotografía (95)

| Cuadra | Unidad | Dirección | Negocio / institución | Evidencia |
| --- | --- | --- | --- | --- |
| C01 | `PAC-C01-02` | Aquiles Serdán 7 | **Farmacias del Ahorro · Serdán / Pino Suárez** | street_view_pac · 360° S0980 |
| C01 | `PAC-C01-03` | Aquiles Serdán 143 | **Scotiabank** | street_view_pac · 360° S0977 |
| C02 | `PAC-C02-02` | Rosales 111 | **Huupa Coffee** | google_maps_foto · 360° S1114 |
| C04 | `PAC-C04-01` | Blvd. Hidalgo · Root Beer Hits | **Root Beer Hits** | foto_repo (`levantamiento/evidence/paramento-ronda2-20261008/H02-foto.jpg`) · 360° S0381 |
| C05 | `PAC-C05-01` | Obregón y Rosales | **Pachos Burros** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-N1-oKG8-184.jpg`) · 360° S0963 |
| C05 | `PAC-C05-01` | Obregón y Rosales | **Su Super Burro** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W1-uVxg-112.jpg`) · 360° S0963 |
| C05 | `PAC-C05-02` | Obregón 75 | **Bar La Verbena** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-E1-3cKC-224.jpg`) · 360° S0958 |
| C05 | `PAC-C05-02` | Obregón 75 | **Enquetucchi · Carne Asada y Mariscos** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-N2-oKG8-150.jpg`) · 360° S0966 |
| C05 | `PAC-C05-02` | Obregón 75 | **Espuma Artesanal Taproom** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-N3-SlP1-172.jpg`) · 360° S0966 |
| C05 | `PAC-C05-04` | Pino Suárez 106 | **By Lord Black** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-E3-2sN0-262.jpg`) · 360° S0958 |
| C05 | `PAC-C05-05` | Rosales 115 | **La Terraza de Enquetucchi** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W3-zkr1-080.jpg`) · 360° S0871 |
| C05 | `PAC-C05-06` | Rosales 115-2 | **Iglesia Misericordia y Verdad** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W7-HnAl-070.jpg`) · 360° S0871 |
| C05 | `PAC-C05-06` | Rosales 115-2 | **TLM Limpieza y Mantenimiento** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-W6-6lgT-082.jpg`) · 360° S1061 |
| C05 | `PAC-C05-07` | Sufragio Efectivo 117-C | **JM Automotriz** | foto_repo (`levantamiento/evidence/C05/20261110-modelado/foto-E7-R5MD-262.jpg`) · 360° S0876 |
| C07 | `PAC-C07-01` | Obregón 64–67 | **Farmacente** | google_maps_foto · 360° S0162 |
| C08 | `PAC-C08-03` | Juan Álvarez 19 | **Centro Delta · Oficinas y Eventos** | foto_repo (`levantamiento/evidence/c08-cierre-20261008/c08-se-foto.jpg`) · 360° S0432 |
| C12 | `PAC-C12-01` | Pino Suárez · Órbita Anticafé | **Órbita Anticafé** | google_maps_foto · 360° S0809 |
| C13 | `PAC-C13-04` | Esc. José Lafontaine · Pedro Moreno 35 | **Escuela Primaria Profr. José Lafontaine** | foto_repo (`levantamiento/evidence/D1-05/d105-oeste-202312.jpg`) · 360° S0349 |
| C19 | `PAC-C19-04` | Sufragio Efectivo 39–45 | **El Mentidero** | google_maps_foto · 360° S0306 |
| C20 | `PAC-C20-05` | Obregón 55–59 | **La Casona Obregón 55** | foto_repo (`recorrido/133OIriRrcYkbV0Y2VCPng.jpg`) · 360° S0166 |
| C20 | `PAC-C20-08` | Obregón 49 | **La Casa 43** | foto_repo (`recorrido/mxEvNEtgLgOSxKsRFwCiHg.jpg`) · 360° S0441 |
| C21 | `PAC-C21-04` | Obregón 22 | **Cervecería La Barra Hidalgo** | foto_repo (`levantamiento/evidence/C21/20261110-modelado/foto-vs-modelo.jpg`) · 360° S0333 |
| C21 | `PAC-C21-04` | Obregón 22 | **Club Social y Deportivo Obregón** | foto_repo (`levantamiento/evidence/paramento-20261007/P09-foto.jpg`) · 360° S0313 |
| C21 | `PAC-C21-04` | Obregón 22 | **El Colegio de Sonora · Posgrado** | foto_repo (`levantamiento/evidence/paramento-20261007/W02-foto.jpg`) · 360° S0450 |
| C22 | `PAC-C22-02` | No Reelección 19–21 | **Kamy Sushi House** | foto_repo (`recorrido/MtTpU1NWETczZgzdClblwg.jpg`) · 360° S0148 |
| C23 | `PAC-C23-04` | No Reelección 28 | **Banco de Ropa de Hermosillo IAP** | foto_repo (`recorrido/c_zMMTJvaks8XyIRT6mJCQ.jpg`) · 360° S0142 |
| C24 | `PAC-C24-02` | Aquiles Serdán 105 | **Gorditas Doña María** | foto_repo (`recorrido/tpv4y1ErCEndgDHFQBOV6w.jpg`) · 360° S0026 |
| C24 | `PAC-C24-02` | Aquiles Serdán 105 | **OXXO Manglar** | google_maps_foto · 360° S0026 |
| C24 | `PAC-C24-02` | Aquiles Serdán 105 | **Restaurante Mei Wei Express** | foto_repo (`recorrido/tpv4y1ErCEndgDHFQBOV6w.jpg`) · 360° S0026 |
| C24 | `PAC-C24-02` | Aquiles Serdán 105 | **Turqueza Bisutería** | foto_repo (`recorrido/hLX5pkq4RdjBOs5Vqpw-Fw.jpg`) · 360° S0026 |
| C24 | `PAC-C24-04` | Aquiles Serdán 93 | **Súper del Norte Express** | foto_repo (`recorrido/TgahlLYkg_dqqZBDqpEYNQ.jpg`) · 360° S0026 |
| C24 | `PAC-C24-05` | Aquiles Serdán 81 | **Farmacias Benavides · Sucursal Serdán** | foto_repo (`recorrido/Qr8oDbAjuVbJnIJg-alGgQ.jpg`) · 360° S0133 |
| C24 | `PAC-C24-06` | Abasolo 24 | **Bar La Central Gandarita** | google_maps_foto · 360° S0136 |
| C24 | `PAC-C24-07` | C24 · Serdán y Garmendia | **OXXO Serdán y Garmendia** | foto_repo (`recorrido/Cf-Fao4eemggYJRuetSx3w.jpg`) · 360° S0027 |
| C25 | `PAC-C25-05` | M. Á. Figueroa 166 | **Restaurante Las Humaredas** | google_maps_foto · 360° S0041 |
| C25 | `PAC-C25-07` | Aquiles Serdán 98 | **Finlag** | foto_repo (`recorrido/h7Ur5HsLG4Jz2V7_ePx7zQ.jpg`) · 360° S0026 |
| C25 | `PAC-C25-07` | Aquiles Serdán 98 | **Helados Mamba** | foto_repo (`recorrido/Qr8oDbAjuVbJnIJg-alGgQ.jpg`) · 360° S0026 |
| C25 | `PAC-C25-07` | Aquiles Serdán 98 | **Woolworth / Banorte Serdán** | foto_repo (`recorrido/h7Ur5HsLG4Jz2V7_ePx7zQ.jpg`) · 360° S0026 |
| C25 | `PAC-C25-08` | Aquiles Serdán 112 | **Fantasías Miguel Hermosillo** | foto_repo (`levantamiento/evidence/C24/20261110-modelado/foto-modelo.jpg`) · 360° S0027 |
| C26 | `PAC-C26-04` | Aquiles Serdán 54 | **Cetec Hermosillo Sonora** | google_maps_foto · 360° S0020 |
| C27 | `PAC-C27-18` | Aquiles Serdán 39 | **Casa Arias** | google_maps_foto · 360° S1156 |
| C27 | `PAC-C27-18` | Aquiles Serdán 39 | **Citibanamex · Sucursal Hermosillo** | foto_repo (`recorrido/Qr8oDbAjuVbJnIJg-alGgQ.jpg`) · 360° S1156 |
| C27 | `PAC-C27-30` | Aquiles Serdán 71 | **La Michoacana** | street_view_pac · 360° S0020 |
| C30 | `PAC-C30-01` | Aquiles Serdán 119–123 | **Senda 2000 / Ferretería y Novedades (123 Serdán)** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-serdan-centro-20261008.jpg`) · 360° S0773 |
| C30 | `PAC-C30-02` | Aquiles Serdán 119 | **Farmacias Guadalajara · Sucursal Serdán** | foto_repo (`levantamiento/evidence/C30/20261110-modelado/panorama-r000-p1-235.jpg`) · 360° S0773 |
| C30 | `PAC-C30-04` | Garmendia 186 | **Casa Garmendia · Café y Churrería** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-garmendia-sur-20261008.jpg`) · 360° S0333 |
| C30 | `PAC-C30-05` | Aquiles Serdán 141 | **Banco BBVA · Sucursal Serdán** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-yanez-banco-20261008.jpg`) · 360° S0976 |
| C30 | `PAC-C30-06` | Aquiles Serdán 127 | **Biblioteca Gerardo Cornejo Murrieta (ColSon)** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-serdan-biblioteca-20261008.jpg`) · 360° S0773 |
| C30 | `PAC-C30-07` | Obregón 58 | **Instituto Sonorense de Cultura (ISC)** | foto_repo (`levantamiento/evidence/c30-cierre-20261008/c30-obregon-isc-20261008.jpg`) · 360° S0166 |
| C31 | `PAC-C31-05` | Aquiles Serdán 122 | **Mueblería México (Edificio Bley)** | foto_repo (`recorrido/jq7F20HIPyBLBgfSjH6baQ.jpg`) · 360° S0976 |
| C31 | `PAC-C31-06` | Yáñez 29 | **Banco Santander · Sucursal Serdán** | google_maps_foto · 360° S0976 |
| C33 | `PAC-C33-01` | Palacio Federal · Pino Suárez 160 | **Palacio Federal / Correos de México** | foto_repo · 360° S0985 |
| C34 | `PAC-C34-01` | Guerrero 72 | **Coppel Guerrero** | google_maps_foto |
| C34 | `PAC-C34-01` | Guerrero 72 | **Karesh** | google_street_view |
| C34 | `PAC-C34-01` | Guerrero 72 | **Ke & Company** | google_street_view |
| C34 | `PAC-C34-03` | Dr. Noriega 82 | **Mariscos El Charro** | google_maps_foto |
| C35 | `PAC-C35-01` | Dr. Noriega 68–70 | **Dportenis Dr. Noriega** | google_street_view |
| C35 | `PAC-C35-03` | Dr. Noriega 68 | **Hotel Washington** | google_maps_foto |
| C36 | `PAC-C36-01` | Morelia 70–74 | **Sala de Belleza María del Carmen** | google_street_view |
| C36 | `PAC-C36-02` | Guerrero 99-A | **El Rey · Uniformes, Disfraces y Más** | google_maps_foto |
| C36 | `PAC-C36-04` | Guerrero 91 | **La Lagunilla de Hermosillo** | google_maps_foto |
| C36 | `PAC-C36-06` | Morelia 64 | **Maxilana · Morelia** | google_maps_foto |
| C37 | `PAC-C37-01` | Guerrero 84 | **Comercial Zazueta (Matriz Centro)** | google_maps_foto |
| C37 | `PAC-C37-08` | Guerrero 96–102 | **Huarachería Ureña** | google_street_view |
| C38 | `PAC-C38-04` | Monterrey 39 | **Chinaloa** | google_maps_foto · 360° S0464 |
| C38 | `PAC-C38-04` | Monterrey 39 | **Ópticas Ver de Verdad · Hermosillo 1** | google_maps_foto · 360° S0464 |
| C39 | `PAC-C39-02` | Morelia 81 | **Edificio El Parián / Centro de Ventas Telcel** | street_view_pac · 360° S0464 |
| C40 | `PAC-C40-01` | Elías Calles 22 | **Coppel Canada Matamoros** | street_view_pac · 360° S0196 |
| C41 | `PAC-C41-03` | Mercado Municipal No. 1 | **Mercado Municipal No. 1 José María Pino Suárez** | street_view_pac · 360° S1089 |
| C41 | `PAC-C41-04` | Monterrey 150-A | **Telas Parisina · Hermosillo** | google_maps_foto · 360° S0464 |
| C41 | `PAC-C41-05` | Elías Calles 74 | **Modatelas · Hermosillo II** | google_maps_foto · 360° S0072 |
| C42 | `PAC-C42-02` | Esc. Leona Vicario · Yáñez 12 | **Escuela Primaria Leona Vicario** | street_view_pac · 360° S0054 |
| C43 | `PAC-C43-02` | García Morales 157–159 | **Cerrajería Mosler** | street_view_pac · 360° S0054 |
| C44 | `PAC-C44-01` | Parque Leona Vicario | **Parque Leona Vicario** | google_maps_foto · 360° S0048 |
| C46 | `PAC-C46-14` | Benito Juárez 165 | **La Gran Casona HMO** | google_maps_foto · 360° S1142 |
| C46 | `PAC-C46-23` | Aquiles Serdán 20–24 | **Banco del Bienestar · Sucursal Hermosillo** | google_maps_foto · 360° S1148 |
| C53 | `PAC-C53-11` | Rosales 116–119 | **Carne Mart** | google_maps_foto · 360° S1036 |
| C53 | `PAC-C53-11` | Rosales 116–119 | **Hotel San Alberto** | street_view_pac · 360° S1036 |
| C54 | `PAC-C54-03` | Cineteca Sonora · Dr. Pesqueira 4 | **Cineteca Sonora** | street_view_pac · 360° S0938 |
| C55 | `PAC-C55-12` | Obregón 132–136 | **Colibrí Café Bistro** | google_maps_foto · 360° S0844 |
| C56 | `PAC-C56-03` | Dr. Aguilar 15 | **Mulato Café** | google_maps_foto · 360° S0218 |
| C57 | `PAC-C57-01` | C57 · Blvd. Hidalgo | **ISSSTESON Oficinas Generales** | google_maps_foto · 360° S0843 |
| C58 | `PAC-C58-01` | Blvd. Hidalgo 35 | **SIDUR** | google_maps_foto · 360° S0215 |
| C64 | `PAC-C64-01` | Palacio Municipal · Hidalgo 14 | **Palacio Municipal de Hermosillo** | street_view_pac · 360° S0369 |
| C65 | `PAC-C65-01` | Catedral Metropolitana · Plaza Zaragoza | **Catedral Metropolitana de Hermosillo** | google_maps_foto · 360° S0509 |
| C65 | `PAC-C65-02` | Plaza Zaragoza · Kiosco | **Kiosco · Plaza Zaragoza** | street_view_pac · 360° S0493 |
| C67 | `PAC-C67-01` | Palacio de Gobierno · Comonfort 294 | **Palacio de Gobierno del Estado de Sonora** | google_maps_foto · 360° S0606 |
| C69 | `PAC-C69-01` | Dr. Hoeffer 18–22 | **Museo de Culturas Populares e Indígenas** | street_view_pac · 360° S0620 |
| C69 | `PAC-C69-02` | Dr. Hoeffer 19 | **La Terraza Allende** | google_maps_foto · 360° S0623 |
| C70 | `PAC-C70-01` | Dr. Paliza 22 | **OXXO Palacios HMO** | google_maps_foto · 360° S1164 |
| C70 | `PAC-C70-02` | Comonfort 4 | **Bendita Patria Café** | street_view_pac · 360° S0927 |
| C74 | `PAC-C74-04` | Pino Suárez 151 | **Hotel Suites Kino** | foto_repo (`levantamiento/evidence/D1-04/80-oeste-202601.jpg`) · 360° S0303 |
| C76 | `PAC-C76-01` | Congreso del Estado · Allende 32–36 | **Congreso del Estado** | street_view_pac · 360° S0792 |
| C77 | `PAC-C77-01` | Auditorio Cívico · Tehuantepec y Pedro Moreno | **Auditorio Cívico del Estado** | google_maps_foto · 360° S0859 |
| C80 | `PAC-C80-01` | Supremo Tribunal · Allende 32 | **Poder Judicial / Supremo Tribunal de Justicia del Estado** | google_maps_foto · 360° S0400 |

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
