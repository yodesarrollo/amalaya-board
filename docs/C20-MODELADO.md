# M8-30 · Cuadra 9 / C20 · Sufragio Efectivo / Calle Obregón

Documentación de conciliación de la cuadra `9/C20` (CVEGEO `2603000013352018`), folio **M8-30**:

## Unidades y módulos integrados

- **35/C2-04 (`c20-35-data.js`):** frente modelado sobre Obregón con frontones, rejas y abanico verificados tanto en caminata 3D como a `440×956` en la vista ligera.
- **36/C2-05 (`c20-36-data.js`):** módulo de cuadra integrado con `liteLod`.
- **37/C2-06 (`c20-37-data.js`):** módulo de cuadra integrado sustituyendo el cuerpo aproximado anterior.
- **38/C2-07 (`c20-38-data.js`):** módulo de cuadra integrado con continuidad sobre Obregón.
- **39/C2-08 (`c20-39-data.js`):** módulo de cuadra integrado dentro del bloque C20.
- Integración en `public/levantamiento/cuadra-detail-data.js` conservando colisionadores propios sin dueño previo mediante `preserveUnownedColliders: true`.

## Acceso, verificación y límites

- Botón «3D detallado» en `public/levantamiento/modelo-completo.js`: abre `levantamiento/visor/?route=R-001&waypoint=5&movement=walk&clean=1&embed=1&character=sonora`.
- Exposición de rasgos (`fronton1`, `fronton2`, `rejas`, `abanico` de `35/C2-04` a `440×956`) validada en `scripts/pruebas-lod-ligero.mjs`.
- Límites: cotas de vanos, carpinterías y alturas provienen de lectura visual de panorámicas R-001/R-002 y aérea sin levantamiento físico en sitio.
