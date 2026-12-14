# Revisión de diseño — KetoDuo (13/12/2026)

Hecha a mano, sin subagentes: primero la revisión de diseño (A) y después la evidencia medida (B), con `tools/shots.py` (16 pantallas × 390/1280 px × claro/oscuro, mediciones de toques, desbordes y contraste).

## Audit técnico

**Veredicto de integridad:** la app es claramente de este producto (la pareja, el plan de la nutri, la granja). No hay contenido decorativo engañoso. El desvío está en el sistema: colores de marca usados como texto sin su versión oscura y componentes que se armaron rápido (meal prep, misiones, avisos).

| Dimensión | Puntaje | Nota |
|---|---|---|
| Accesibilidad | 2/4 | Contrastes bajos en enlaces y avisos; tildes nativos de 13px en Recordatorios; foco visible OK; reduce-motion OK |
| Rendimiento | 3/4 | Sin imágenes pesadas; `stats()` se recalcula en cada render (ahora memorizado por render); granja en canvas OK |
| Temas | 3/4 | Claro y oscuro completos; algunos colores fijos (#fff6e2, #8ccbef) fuera de los tokens |
| Responsive | 2/4 | Segmentos que se cortan a 390px, "Guardar" partido en dos líneas, "PROTEÍNA" partida a mitad de palabra |
| Integridad | 3/4 | Saldo de monedas distinto en la tarjeta de la granja (quedaba el de gemas) |
| **Total** | **13/20** | Aceptable |

### Hallazgos
- **P1 · Tarjeta de la granja en Hoy**: mostraba el saldo viejo de gemas (15) y no las monedas (102). Arreglo: usar `coins()`. *(polish)*
- **P1 · "Importante hoy"**: unas 25 líneas del texto del plan antes de las comidas. Empuja lo que más se usa fuera de la pantalla todos los días. Arreglo: mostrar 3 líneas y "Leer todo". *(distill)*
- **P1 · Recordatorios**: tildes nativos de 13px, títulos y horas cortados ("10:00 A"). Arreglo: fila en dos niveles con un interruptor grande. *(adapt)*
- **P1 · Contraste**: enlaces azules sobre blanco 2,5:1; enlaces dorados sobre crema 2,0:1; botón "Borrar todos los datos" 3,9:1; etiqueta dorada del cartel de misión. Arreglo: tokens `--link` y `--gold-ink`. *(colorize/harden)*
- **P1 · Peso**: el botón "Guardar" se parte en "Guar / dar". *(layout)*
- **P2 · Tu día en números**: "PROTEÍNA" se corta en "PROTEÍN A". *(typeset)*
- **P2 · Segmentos**: en Compras se ve "Hel…" y en Más se esconde Recordatorios, Perfiles y Datos. Arreglo: segmentos de ancho parejo cuando son 3 o menos y grilla de 3 columnas en Más. *(adapt)*
- **P2 · Racha duplicada**: 🔥 en la barra de arriba y otra píldora "0 racha" en el resumen del día. *(distill)*
- **P2 · Cartel de misión**: usa una etiqueta encima del título. Arreglo: el título es "¡Misión cumplida!" y la misión va debajo. *(polish)*
- **P2 · Recordatorios**: dos botones dorados seguidos ("Activar avisos" y "Exportar al calendario"). El segundo pasa a secundario. *(layout)*
- **P2 · Agua**: vasos de 30px de ancho. Arreglo: grilla de 6 columnas a lo ancho. *(adapt)*
- **P2 · Heladera**: botón "+" sin texto. Arreglo: "Agregar". *(clarify)*
- **P3 · Granja de noche**: casi negra y vacía. Arreglo: luna, luciérnagas y ventanas encendidas. *(delight)*

## Critique de experiencia

**¿Es específica?** Sí. Los animalitos de la pareja, el duelo semanal, la misión del mes con nieve y la granja no sirven para otro producto sin cambios.

| Heurística de Nielsen | 0–4 |
|---|---|
| Estado del sistema | 3 (anillo del día, monedas, toasts) |
| Coincidencia con el mundo real | 3 (menú de la nutri tal cual; "tandas" puede costar) |
| Control y libertad | 3 (se destilda, hay "Usé" y "Nueva compra") |
| Consistencia | 2 (dos maneras de cambiar una comida: lápiz y "Comí otra cosa") |
| Prevención de errores | 3 |
| Reconocer antes que recordar | 3 |
| Flexibilidad y eficiencia | 3 (voz, tildar un toque) |
| Estética y minimalismo | 2 (Hoy es muy larga) |
| Recuperación de errores | 3 |
| Ayuda | 3 (chat con los documentos, guía) |
| **Total** | **28/40** |

**Carga cognitiva:** Hoy tiene 11 bloques. Lo diario (comidas, agua, hábitos) queda abajo de dos bloques de lectura (aviso del plan y duelo).

**Recorrido emocional:** el pico está bien puesto (misión cumplida con confeti). El valle es la primera pantalla de la mañana: un muro de texto antes de la primera acción.

**Lo que funciona:** tildar la comida en un toque con macros a la vista; el meal prep con "Para:" debajo de cada producto; la granja como recompensa compartida.

**Personas:**
- *Casey (súper, una mano)*: en el meal prep, los tildes de 30px junto a "Lo tengo" de 38px; está bien, porque el área de toque es de 44.
- *Jordan (primera vez)*: no sabe si usar el lápiz o "Comí otra cosa". Arreglo: el lápiz dice "Cambiar" y la hoja lo explica.
- *Sam (lector de pantalla)*: los vasos de agua tienen etiqueta. Los interruptores de Recordatorios no tenían etiqueta → se agrega.

## Lo que se hizo (14/12)
- **polish:** saldo de la granja; cartel de misión sin etiqueta encima del título; tildes de Más → Recetas pasados a interruptor.
- **distill:** "Importante hoy" plegado en 3 líneas; sin la racha repetida; el duelo baja junto a la dupla; Recordatorios en una sola tarjeta.
- **adapt / layout:** segmentos parejos (Compras, personas, meal prep) y grilla de 3 en Más; vasos de agua a lo ancho; "Guardar" en una línea; nombres largos con solo el nombre de pila en el selector; opciones del meal prep en dos filas ("Desde", "Para").
- **typeset:** etiquetas de números que no se parten ("Prot.", "Carbos").
- **colorize / extract:** tokens `--link`, `--gold-ink`, `--gold-soft`, `--on-gold`, `--sky`, `--bad-ink`; colores fijos reemplazados.
- **clarify:** "Cambiar" en el lápiz de cada comida; "Agregar" y "Agregar a la heladera" en vez de "+"; "Avisos"; "De la nutri"; tildes ("Verdulería"); sin "puntos" ni "XP"; la predicción ya no dice "para el hoy".
- **onboard:** pasos del cuestionario sin etiqueta tipo chip, con ejemplo en los números y sin flechitas del campo.
- **harden:** probado con nombres largos a 360 px; ideas de la heladera como chips en vez de enlaces de 16 px.
- **delight / animate:** granja de noche más clara, con luna y luciérnagas que titilan. El único momento con ceremonia sigue siendo la misión cumplida.
- **optimize:** la granja de noche se dibuja a unos 15 cuadros por segundo; las monedas se calculan una vez por pantalla.
- **bolder / quieter:** no hizo falta ninguno de los dos. La app tiene una voz clara (animalitos, serif de recetario, dorado de logro) y no grita: la mejora era de orden y no de volumen.

Medición final (`tools/shots.py`, 16 pantallas × 360/390/1280 px × claro/oscuro): sin desbordes, sin textos bajo 4,5:1 y sin controles chicos fuera de los tildes (que tienen área de toque de 44 px).
