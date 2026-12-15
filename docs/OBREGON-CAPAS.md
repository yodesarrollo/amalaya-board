# Obregón · Estudio de calle por capas

[Probar la calle](../public/recorrido/obregon/index.html) · [Corte de referencia](../public/capas/index.html)

El piloto parte del frente 21 que aparece en la lámina 03 de *Amalaya, atributos y croquis* (21 de octubre de 2026). Las láminas 04 a 11 definen un paseo continuo, sombra alternada, arte, tecnología y vida comercial. La imagen urbana retoma de *Foro Amalaya*, de PG / Puebla Arquitectos (agosto de 2026, láminas 1, 2 y 7), la piedra cálida, los tonos de tierra, las jardineras de descanso, los faroles oscuros y las guirnaldas. Las fachadas siguen siendo las de la malla de Obregón. Los murales y la gráfica del piloto son interpretaciones nuevas.

## Qué probar

1. En P10, alternar **Actual 360°** y **Amalaya 3D**. Girar, acercar y usar **Comparar**. El divisor controla cuánto se ve de cada vista. La posición, el giro y la apertura se comparten.
2. Retroceder a P09a para observar la alternancia de copas y los claros. Activar **Solo sombra** y retirar **Paneles fotovoltaicos** para estudiar el efecto de los árboles solos. La banca tiene su propio control.
3. Recuperar **Todas** y alternar **Atardecer** y **Faroles y guirnaldas**. Ajustar el fondo de la leyenda o cerrarla. El botón de enlace conserva el encuadre y la combinación de capas.
4. En **Ver corte**, revisar la selección en la sección gráfica. El enlace de Obregón reabre el tramo con las capas elegidas. Si se llega desde el corte sin una selección se muestra la propuesta completa.

## Alcance del ensayo

- Seis estaciones existentes de R-001, P09 a P11a. Se usa el archivo panorámico del recorrido. La fecha no está confirmada. Street View se abre por separado. El encuadre es comparable y no tiene calibración fotogramétrica.
- Marco local del estudio en la malla móvil, con origen P10 aproximado en (106.96, 11.57), giro de 0.065 rad y proyección del visor existente. Se revisaron las secciones en las seis estaciones. La franja de paso queda libre en el eje y se evita colocar apoyos sobre la entrada lateral norte.
- Hipótesis de 76 m de largo por 10.6 m de plataforma, con cubierta nominal de 6.4 m de ancho (60 % antes de descontar los claros). El porcentaje describe el ancho de un módulo completo, no la captación solar ni el área neta cubierta.
- Las 17 familias proceden de `public/capas/model.js`. La propuesta reutiliza las cámaras, fotos, Three.js y binario móvil. No altera las calles originales, las imágenes, el catastro ni el presupuesto. La geometría, sombras y luz son ilustrativas. Los equipos de servicio son representaciones visuales. No se certifican permisos, generación, accesibilidad, hidráulica ni gálibos.
- El 3D requiere WebGL. Si falla, siguen disponibles el archivo 360° y el corte por capas.

## Verificación

Tras compilar con `npm run build`, ejecutar `node scripts/pruebas-obregon.mjs` con Playwright disponible para el simulador y CHROMIUM_PATH apuntando a Chromium. La prueba ejercita la selección independiente, opacidad de la leyenda, cambio de modo, seis posiciones, persistencia, corte y regreso. Revisar visualmente la primera vista y P09a en 440 × 956 y escritorio antes de publicar.
