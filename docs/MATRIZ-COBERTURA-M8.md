# M8-08 · Matriz de cobertura y conciliación de 33 cuadras

Corte verificado contra `main` (`worldSha256`: `8b55914225fb4f32b49034c8ebf5e8b622a0afecc5fa09c8e590d7a3eac99912`):

- **Cobertura de cuadras:** **33 / 33** (`C01`–`C33`, **33 / 33** documentos `C*-MODELADO.md`).
- **Cobertura de unidades:** **139 / 139** inmuebles únicos asignados (**0** sin asignar, **0** duplicados) + **1** espacio público independiente (`PL-GA`, **140** registros en `seguimiento-ligero.json`) + **2** frentes visuales desglosados de `EB-SW` (`EB-SW-CLUB`, `EB-SW-COLEGIO`, **141** claves en `identificadores-provisionales.json`).
- **Modelo ligero y móvil:** versión `d0717097b621`, 67815 triángulos (delta-caras-v1), SHA-256 móvil `3b34dd76ccdb0df96fa2dc90fd985e607e54ab0ad317b568764d33394c230925`.
- **Reproducibilidad:** `node scripts/conciliar-cuadras-m8.mjs`.

## Cuadras del inventario (33 / 33)

| Núm. | Cuadra | Folio M8 | Vialidades de referencia | CVEGEO INEGI | Unidades | Ficha | Visor público | Dictamen |
|---|---|---|---|---|---:|---|---|---|
| 01 | C08 | M8-22 | Surfragio Efectivo / Calle Obregón | `2603000013352019` | 5 | [C08-MODELADO.md](C08-MODELADO.md) | [Visor C08](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C08) | Aprobada en main |
| 02 | C07 | M8-23 | Calle Obregón / Centro | `2603000013352021` | 1 | [C07-MODELADO.md](C07-MODELADO.md) | [Visor C07](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C07) | Aprobada en main |
| 03 | C01 | M8-24 | Banco y estacionamiento · sector B1 | `2603000013352005` | 3 | [C01-MODELADO.md](C01-MODELADO.md) | [Visor C01](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C01) | Aprobada en main |
| 04 | C02 | M8-25 | Calle Pino Suárez / Calle Rosales | `2603000013352023` | 4 | [C02-MODELADO.md](C02-MODELADO.md) | [Visor C02](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C02) | Aprobada en main |
| 05 | C05 | M8-26 | Calle Rosales / Pino Suarez | `2603000013352022` | 7 | [C05-MODELADO.md](C05-MODELADO.md) | [Visor C05](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C05) | Aprobada en main |
| 06 | C04 | M8-27 | Calle Pedro Moreno / Calle Rosales | `2603000013032042` | 5 | [C04-MODELADO.md](C04-MODELADO.md) | [Visor C04](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C04) | Aprobada en main |
| 07 | C03 | M8-28 | Calle Rosales / Calle Pedro Moreno | `2603000013032031` | 2 | [C03-MODELADO.md](C03-MODELADO.md) | [Visor C03](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C03) | Aprobada en main |
| 08 | C30 | M8-29 | Calle Obregón / Serdán | `2603000013352004` | 7 | [C30-MODELADO.md](C30-MODELADO.md) | [Visor C30](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C30) | Aprobada en main |
| 09 | C20 | M8-30 | Surfragio Efectivo / Calle Obregón | `2603000013352018` | 5 | [C20-MODELADO.md](C20-MODELADO.md) | [Visor C20](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C20) | Aprobada en main |
| 10 | C21 | M8-31 | Chihuahua / Garmendia | `2603000013352016` | 3 | [C21-MODELADO.md](C21-MODELADO.md) | [Visor C21](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C21) | Aprobada en main |
| 11 | C22 | M8-32 | Surfragio Efectivo / Calle Obregón | `2603000013352037` | 4 | [C22-MODELADO.md](C22-MODELADO.md) | [Visor C22](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C22) | Aprobada en main |
| 12 | C23 | M8-33 | Chihuahua / Calle Obregón | `2603000013352015` | 4 | [C23-MODELADO.md](C23-MODELADO.md) | [Visor C23](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C23) | Aprobada en main |
| 13 | C28 | M8-34 | Chihuahua / No Releccion | `2603000013352014` | 1 | [C28-MODELADO.md](C28-MODELADO.md) | [Visor C28](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C28) | Aprobada en main |
| 14 | C29 | M8-35 | Angel Flores / No Releccion | `2603000013371029` | 2 | [C29-MODELADO.md](C29-MODELADO.md) | [Visor C29](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C29) | Aprobada en main |
| 15 | C27 | M8-36 | Chihuahua / Serdán | `2603000013352013` | 2 | [C27-MODELADO.md](C27-MODELADO.md) | [Visor C27](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C27) | Aprobada en main |
| 16 | C26 | M8-37 | Serdán / Plutarco Elias Calles | `2603000013352012` | 1 | [C26-MODELADO.md](C26-MODELADO.md) | [Visor C26](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C26) | Aprobada en main |
| 17 | C25 | M8-38 | Plutarco Elías Calles / Serdán | `2603000013352002` | 2 | [C25-MODELADO.md](C25-MODELADO.md) | [Visor C25](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C25) | Aprobada en main |
| 18 | C24 | M8-39 | Serdán / Chihuahua | `2603000013352003` | 7 | [C24-MODELADO.md](C24-MODELADO.md) | [Visor C24](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C24) | Aprobada en main |
| 19 | C31 | M8-40 | Serdán / Plutarco Elías Calles | `2603000013352001` | 6 | [C31-MODELADO.md](C31-MODELADO.md) | [Visor C31](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C31) | Aprobada en main |
| 20 | C32 | M8-41 | Yañez / Calle Pino Suárez | `2603000013352006` | 2 | [C32-MODELADO.md](C32-MODELADO.md) | [Visor C32](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C32) | Aprobada en main |
| 21 | C33 | M8-42 | Calle Rosales / Calle Pino Suárez | `2603000013352024` | 2 | [C33-MODELADO.md](C33-MODELADO.md) | [Visor C33](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C33) | Aprobada en main |
| 22 | C13 | M8-43 | Calle Pedro Moreno / Calle Rosales | `2603000013047046` | 3 | [C13-MODELADO.md](C13-MODELADO.md) | [Visor C13](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C13) | Aprobada en main |
| 23 | C12 | M8-44 | Pino Suarez / Calle Rosales | `2603000013371018` | 2 | [C12-MODELADO.md](C12-MODELADO.md) | [Visor C12](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C12) | Aprobada en main |
| 24 | C06 | M8-45 | Centro / Surfragio Efectivo | `2603000013352020` | 2 | [C06-MODELADO.md](C06-MODELADO.md) | [Visor C06](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C06) | Aprobada en main |
| 25 | C10 | M8-46 | Mina / Surfragio Efectivo | `2603000013371019` | 6 | [C10-MODELADO.md](C10-MODELADO.md) | [Visor C10](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C10) | Aprobada en main |
| 26 | C11 | M8-47 | Felipe Salido / Bavispe | `2603000013371007` | 1 | [C11-MODELADO.md](C11-MODELADO.md) | [Visor C11](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C11) | Aprobada en main |
| 27 | C14 | M8-48 | Juan Álvarez / Bavispe | `2603000013371008` | 5 | [C14-MODELADO.md](C14-MODELADO.md) | [Visor C14](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C14) | Aprobada en main |
| 28 | C09 | M8-49 | Juan Álvarez / Mina | `2603000013371020` | 8 | [C09-MODELADO.md](C09-MODELADO.md) | [Visor C09](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C09) | Aprobada en main |
| 29 | C19 | M8-50 | Garmendia / Juan Álvarez | `2603000013371021` | 9 | [C19-MODELADO.md](C19-MODELADO.md) | [Visor C19](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C19) | Aprobada en main |
| 30 | C15 | M8-51 | Garmendia / Juan Álvarez | `2603000013371009` | 4 | [C15-MODELADO.md](C15-MODELADO.md) | [Visor C15](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C15) | Aprobada en main |
| 31 | C16 | M8-52 | Profesor Enrique Quijada / Garmendia | `2603000013371010` | 2 | [C16-MODELADO.md](C16-MODELADO.md) | [Visor C16](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C16) | Aprobada en main |
| 32 | C17 | M8-53 | Profesor Enrique Quijada / Felipe Salido | `2603000013371061` | 1 | [C17-MODELADO.md](C17-MODELADO.md) | [Visor C17](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C17) | Aprobada en main |
| 33 | C18 | M8-54 | Pie del cerro · franja irregular | `2603000013371069` | 21 | [C18-MODELADO.md](C18-MODELADO.md) | [Visor C18](https://yodesarrollo.github.io/amalaya-board/modelo-completo.html?cuadra=C18) | Aprobada en main |

## Unidades por cuadra (139 / 139)

<!-- TABLA_UNIDADES_INICIO -->
| # | ID estable | Cuadra | Nombre / referencia | Estado técnico y alcance |
|---:|---|---|---|---|
| 1 | `C2-01` | C08 (01) | Obregón–Juan Álvarez · cubierta nororiental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 2 | `C2-02` | C08 (01) | Juan Álvarez · nave del estacionamiento | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 3 | `C2-03` | C08 (01) | El Imparcial · cubierta interior transversal | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 4 | `OB-01` | C08 (01) | Cubierta de estacionamiento | Planta: done; Fachada: blocked; QA: done; Pertenencia INEGI validada |
| 5 | `OB-02` | C08 (01) | Fachada gris de siete vanos y rejas | Planta: done; Fachada: blocked; QA: blocked; Pertenencia INEGI validada |
| 6 | `C1-11` | C07 (02) | Obregón–Yáñez · cuerpo sureste del cruce | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 7 | `B1-05` | C01 (03) | Serdán–Yáñez · cubierta bancaria occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 8 | `B1-06` | C01 (03) | Serdán–Yáñez · cubierta bancaria oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 9 | `B1-07` | C01 (03) | Yáñez–Obregón · cubierta noroeste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 10 | `B1-01` | C02 (04) | Rosales–Serdán · conjunto de cubierta norte | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 11 | `B1-02` | C02 (04) | Rosales · cubierta intermedia | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 12 | `B1-03` | C02 (04) | Rosales–Obregón · cuerpo suroeste | Recinto abierto tras demolición (planta histórica conservada); Pertenencia INEGI validada |
| 13 | `B1-04` | C02 (04) | Yáñez · cuerpo intermedio oeste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 14 | `C1-01` | C05 (05) | Obregón · cubierta sur occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 15 | `C1-02` | C05 (05) | Obregón · cubierta sur oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 16 | `C1-03` | C05 (05) | Rosales–Yáñez · cuerpo interior central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 17 | `C1-04` | C05 (05) | Yáñez · nave intermedia | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 18 | `C1-05` | C05 (05) | Rosales · cubierta intermedia occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 19 | `C1-06` | C05 (05) | Rosales–Sufragio · cuerpo meridional | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 20 | `C1-07` | C05 (05) | Yáñez–Sufragio · nave oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 21 | `C1-08` | C04 (06) | Rosales oeste · cubierta longitudinal | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 22 | `C1-09` | C04 (06) | Rosales oeste · cuerpo del frente norte | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 23 | `C1-10` | C04 (06) | Rosales oeste · cuerpo intermedio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 24 | `D1-01` | C04 (06) | Rosales oeste · cuerpo de cubierta quebrada | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 25 | `D1-02` | C04 (06) | Rosales–Paliza · cuerpo noroccidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 26 | `B1-08` | C03 (07) | Rosales oeste · cuerpo blanco del borde | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 27 | `B1-09` | C03 (07) | Rosales oeste · anexo del borde | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 28 | `A2-05` | C30 (08) | Serdán sur · cubierta central contigua a Biblioteca | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 29 | `A2-06` | C30 (08) | Serdán–Garmendia · cubierta occidental de esquina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 30 | `B2-01` | C30 (08) | Garmendia · cubierta norte junto al jardín | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 31 | `B2-02` | C30 (08) | Garmendia · cuerpo bajo del jardín | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 32 | `CH-YG-BBVA` | C30 (08) | BBVA Bancomer · referencia cartográfica | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 33 | `CH-YG-BIB` | C30 (08) | Biblioteca Gerardo Cornejo Murrieta | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 34 | `ISC-58` | C30 (08) | Instituto Sonorense de Cultura · Obregón #58 | Planta: done; Fachada: blocked; QA: blocked; Pertenencia INEGI validada |
| 35 | `C2-04` | C20 (09) | Juan Álvarez–Obregón · cuerpo de esquina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 36 | `C2-05` | C20 (09) | Juan Álvarez · cuerpo posterior | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 37 | `C2-06` | C20 (09) | Obregón sur · cuerpo central con patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 38 | `C2-07` | C20 (09) | Obregón sur · cuerpo oriental con patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 39 | `C2-08` | C20 (09) | Sufragio norte · cubierta posterior central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 40 | `B3-01` | C21 (10) | Chihuahua · cuerpo norte intermedio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 41 | `EB-NW` | C21 (10) | Volumen provisional · Garmendia × Chihuahua | Planta: done; Fachada: blocked; QA: blocked; Pertenencia INEGI validada |
| 42 | `EB-SW` | C21 (10) | Conjunto de esquina · Barra Hidalgo / Club Obregón | Planta: done; Fachada: blocked; QA: blocked; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 43 | `C3-01` | C22 (11) | Obregón sur · cuerpo contiguo a OB-21 | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 44 | `C3-02` | C22 (11) | Obregón sur · cuerpo intermedio oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 45 | `C3-03` | C22 (11) | Obregón–Abasolo · cuerpo suroeste del cruce | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 46 | `OB-21` | C22 (11) | Obregón 21 · cuerpo provisional ya presente en el modelo | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 47 | `B3-02` | C23 (12) | De Ayón · conjunto occidental del Colegio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 48 | `B3-03` | C23 (12) | Obregón · ala baja norte del Colegio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 49 | `EB-NE` | C23 (12) | Volumen provisional · Abasolo × Chihuahua | Recinto abierto documentado (sin cubierta inventada); Pertenencia INEGI validada |
| 50 | `EB-SE` | C23 (12) | Volumen provisional · Abasolo × Obregón | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 51 | `B3-05` | C28 (13) | Obregón–Abasolo · cuerpo del borde oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 52 | `C3-10` | C29 (14) | Abasolo–Obregón · cuerpo del borde este | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 53 | `C3-11` | C29 (14) | Abasolo–Elvira Murillo · cuerpo posterior | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 54 | `A3-09` | C27 (15) | Serdán–Abasolo · cuerpo del borde este | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 55 | `B3-04` | C27 (15) | Chihuahua–Abasolo · cuerpo del borde noreste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 56 | `A3-02` | C26 (16) | Serdán norte · cubierta del borde oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 57 | `A3-01` | C25 (17) | Serdán norte · cuerpo oriental contiguo | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 58 | `SER-HSBC` | C25 (17) | HSBC · etiqueta cartográfica cercana | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 59 | `A3-03` | C24 (18) | Serdán sur · cuerpo contiguo a Fontes | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 60 | `A3-04` | C24 (18) | Serdán sur · cubierta intermedia oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 61 | `A3-05` | C24 (18) | Serdán sur · cubierta estrecha poniente | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 62 | `A3-06` | C24 (18) | Serdán–Abasolo · cubierta central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 63 | `A3-07` | C24 (18) | Serdán–Abasolo · cubierta de esquina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 64 | `A3-08` | C24 (18) | Chihuahua–Abasolo · cuerpo norte con patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 65 | `CH-GA-OXXO` | C24 (18) | OXXO · frente exacto por confirmar | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 66 | `A2-01` | C31 (19) | Serdán · cubiertas posteriores a Santander | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 67 | `A2-02` | C31 (19) | Serdán · cuerpo intermedio occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 68 | `A2-03` | C31 (19) | Serdán · cuerpo intermedio central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 69 | `A2-04` | C31 (19) | Garmendia · cuerpo rojo posterior | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 70 | `SER-BLEY` | C31 (19) | Edificio Bley · “Mueblería México” | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 71 | `SER-SANT` | C31 (19) | Serdán · huella OSM 499759073 (referencia Santander) | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 72 | `A1-02` | C32 (20) | Yáñez–Serdán · cubierta de gran claro | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 73 | `A1-03` | C32 (20) | Yáñez · anexo norte del solar | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 74 | `A1-01` | C33 (21) | Rosales–Serdán · cuerpo blanco oeste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 75 | `A1-04` | C33 (21) | Rosales · anexo del extremo norte | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 76 | `D1-05` | C13 (22) | Paliza sur · cuerpo blanco de esquina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 77 | `D1-06` | C13 (22) | Rosales oeste · ala de cubierta roja | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 78 | `D1-07` | C13 (22) | Rosales oeste · nave del borde sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 79 | `D1-03` | C12 (23) | Rosales–Yáñez · cuerpo de la glorieta | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 80 | `D1-04` | C12 (23) | Yáñez · ala longitudinal del estacionamiento | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 81 | `C1-12` | C06 (24) | Callejón del Centro · cuerpo occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 82 | `C1-13` | C06 (24) | Callejón del Centro · cuerpo oriental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 83 | `D1-08` | C10 (25) | Sufragio–Yáñez · cuerpo de esquina sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 84 | `D1-09` | C10 (25) | Sufragio sur · nave occidental de Mina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 85 | `D1-10` | C10 (25) | Felipe Salido · conjunto occidental de patios | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 86 | `D1-11` | C10 (25) | Felipe Salido · cuerpo rojo central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 87 | `D2-01` | C10 (25) | Mina oeste · nave de gran claro | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 88 | `D2-02` | C10 (25) | Felipe Salido norte · cuerpo blanco de Mina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 89 | `D1-12` | C11 (26) | Yáñez–Bavispe · conjunto del borde sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 90 | `D2-16` | C14 (27) | Felipe Salido sur · esquina de Mina | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 91 | `D2-17` | C14 (27) | Felipe Salido sur · cuerpo occidental intermedio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 92 | `D2-18` | C14 (27) | Felipe Salido sur · cuerpo oriental intermedio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 93 | `D2-19` | C14 (27) | Felipe Salido–Juan Álvarez · cuerpo suroeste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 94 | `D2-20` | C14 (27) | Mina–Bavispe · conjunto conectado del borde sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 95 | `D2-03` | C09 (28) | Sufragio–Mina · conjunto nororiental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 96 | `D2-04` | C09 (28) | Sufragio–Juan Álvarez · cuerpo noroccidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 97 | `D2-05` | C09 (28) | Juan Álvarez oeste · nave central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 98 | `D2-06` | C09 (28) | Juan Álvarez oeste · cuerpo con patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 99 | `D2-07` | C09 (28) | Mina este · cuerpo central con patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 100 | `D2-08` | C09 (28) | Mina este · cuerpo interior bajo | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 101 | `D2-09` | C09 (28) | Mina–Juan Álvarez · cubierta interior | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 102 | `D2-10` | C09 (28) | Felipe Salido norte · conjunto entre Mina y Juan Álvarez | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 103 | `C2-09` | C19 (29) | Sufragio–Juan Álvarez · cuerpo sureste | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 104 | `C2-10` | C19 (29) | Sufragio sur · cuerpo intermedio occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 105 | `C2-11` | C19 (29) | Sufragio sur · cuerpo intermedio central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 106 | `C2-12` | C19 (29) | Sufragio–Garmendia · conjunto con patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 107 | `D2-11` | C19 (29) | Juan Álvarez este · cuerpo septentrional | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 108 | `D2-12` | C19 (29) | Juan Álvarez este · cuerpo en L | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 109 | `D2-13` | C19 (29) | Juan Álvarez este · cuerpo central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 110 | `D2-14` | C19 (29) | Juan Álvarez este · cuerpo meridional | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 111 | `D2-15` | C19 (29) | Juan Álvarez · anexo oriental del solar | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 112 | `D2-21` | C15 (30) | Felipe Salido–Juan Álvarez · cuerpo sureste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 113 | `D2-22` | C15 (30) | Felipe Salido sur · cuerpo central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 114 | `D2-23` | C15 (30) | Felipe Salido–Garmendia · cuerpo suroeste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 115 | `D2-24` | C15 (30) | Juan Álvarez este · cuerpo del borde sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 116 | `D3-16` | C16 (31) | Garmendia–Felipe Salido · casa de patio | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 117 | `D3-17` | C16 (31) | Felipe Salido–Enrique Quijada · cuerpo occidental | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 118 | `D3-18` | C17 (32) | Enrique Quijada · cuerpo oriental de borde sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 119 | `C3-04` | C18 (33) | Sufragio sur · cuerpo occidental junto al cerro | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 120 | `C3-05` | C18 (33) | Sufragio sur · cubierta occidental intermedia | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 121 | `C3-06` | C18 (33) | Sufragio sur · cubierta central oeste | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 122 | `C3-07` | C18 (33) | Sufragio sur · cubierta central este | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 123 | `C3-08` | C18 (33) | Sufragio sur · cubierta oriental intermedia | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 124 | `C3-09` | C18 (33) | Sufragio–Abasolo · cuerpo junto al cerro | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 125 | `D3-01` | C18 (33) | Garmendia · cubierta norte al pie del cerro | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 126 | `D3-02` | C18 (33) | Garmendia · cuerpo junto al acceso norte | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 127 | `D3-03` | C18 (33) | Garmendia · cubierta del frente central | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 128 | `D3-04` | C18 (33) | Garmendia · cuerpo central oeste | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 129 | `D3-05` | C18 (33) | Garmendia · cubierta junto a terraza | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 130 | `D3-06` | C18 (33) | Garmendia–Felipe Salido · cuerpo oeste en L | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 131 | `D3-07` | C18 (33) | Pie del cerro · cubierta central este | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 132 | `D3-08` | C18 (33) | Pie del cerro · cuerpo central sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 133 | `D3-09` | C18 (33) | Pie del cerro · cuerpo sur de terraza | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 134 | `D3-10` | C18 (33) | Felipe Salido · cubierta este superior | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 135 | `D3-11` | C18 (33) | Felipe Salido · cubierta pequeña de giro | Planta: done; Fachada: pending; QA: pending; Huella con revisión geométrica marcada (<85% manzana INEGI) |
| 136 | `D3-12` | C18 (33) | Felipe Salido · primer cuerpo de ladera | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 137 | `D3-13` | C18 (33) | Felipe Salido · segundo cuerpo de ladera | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 138 | `D3-14` | C18 (33) | Felipe Salido · tercer cuerpo de ladera | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
| 139 | `D3-15` | C18 (33) | Felipe Salido · cuerpo que cruza borde sur | Planta: done; Fachada: pending; QA: pending; Pertenencia INEGI validada |
<!-- TABLA_UNIDADES_FIN -->

## Espacio público independiente (1 / 1)

<!-- ESPACIO_PUBLICO -->
| ID | Tipo | Nombre | Cobertura y estado |
|---|---|---|---|
| `PL-GA` | Espacio público | Borde de Plaza Hidalgo · Garmendia, Obregón–Chihuahua | Integrado en escena (`Plaza Hidalgo · PH-01`) sin contarse entre los 139 edificios |

## Exclusiones y límites de alcance

- **`B1-03` (Cuadra 03 / C01):** solar abierto tras demolición; se conserva la lámina de suelo y la evidencia histórica (`evidence/B1-03/20261006-01-cierre.json`) sin volumen edificado.
- **`EB-NE` (Cuadra 12 / C23):** esquina documentada como recinto abierto con mampostería y rejas visibles (`openLots`), sin cubierta sólida genérica inventada y con fecha de captura pendiente.
- **`PL-GA` (Plaza Hidalgo):** espacio público independiente; no incrementa el conteo de 139 inmuebles.
- **Desglose visual de `EB-SW` (`C21`):** `EB-SW-CLUB` y `EB-SW-COLEGIO` comparten el registro padre `42/EB-SW` en `identificadores-provisionales.json` (`141` entradas nominales vs `139` edificios).
- **Límites generales de medición:** cotas verticales, vanos, colores y polígonos provienen de interpretación visual sobre panorámicas 360° y fotografía aérea; no constituyen deslinde predial, levantamiento topográfico ni certificación física de accesibilidad.
