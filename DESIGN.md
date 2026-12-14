# KetoDuo — sistema de diseño

Sale del código (index.html `<style>`, v2.css). Si algo de acá y el código no coinciden, manda el código y se corrige este archivo.

## Dirección
Cálida, casera y de juego, pero **ordenada como una app de salud**: tarjetas blancas sobre un fondo azul grisáceo muy claro, un dorado de "logro", y los dos colores de la pareja (terracota carnívoro, verde vegetariano). La personalidad está en los detalles: los animalitos, la granja pixel art, los títulos con serif de libro de cocina. Los números van con cifras tabulares.

## Temas
- **Claro** (por defecto): la app se usa de día, en la cocina y en el súper.
- **Oscuro**: para la noche. Paleta marrón cálida, no gris.
Se elige en Más → Perfiles → Apariencia.

## Tokens (CSS custom properties)
| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | #f4f7fb | #14110f | fondo de la app |
| `--bg2` | #eef3f9 | #1d1916 | superficies secundarias, campos, chips |
| `--card` | #ffffff | #241f1b | tarjetas, hojas |
| `--line` | #e2e8f0 | #3a322b | bordes y separadores |
| `--ink` | #24324a | #f4ece2 | texto principal, botón de segmento activo |
| `--mute` | #5b6880 | #a89a8a | texto secundario (≥4.5:1 sobre card) |
| `--carn` | #d9663f | #e0603f | Aibel / carnívoro |
| `--veg` | #4fae5b | #7fb56a | Brenda / vegetariana |
| `--gold` | #e8a21a | #f2b544 | logro, monedas, botón principal (fondo) |
| `--gold-ink` | #8a5a00 | #f2b544 | dorado como **texto** |
| `--gold-soft` | #fff6e2 | #2e2414 | fondo de algo logrado o destacado (hábito hecho, aviso) |
| `--on-gold` | #1d1404 | #1d1404 | texto sobre dorado |
| `--sky` | #8ccbef | #8ccbef | progreso de misiones y del cuestionario |
| `--blue` | #5aa9e6 | #6fb3d9 | agua, foco |
| `--link` | #1f6fae | #8cc8ea | enlaces de texto |
| `--bad-ink` | #b3261e | #ff8a8a | texto de acciones que borran |
| `--bad` | #d64545 | #e5484d | error, vencido, acciones que borran |
| `--r` | 18px | | radio de tarjeta |

Regla: un color de marca nunca va como texto sobre blanco sin su versión oscura (`--gold-ink`, `.pill.veg` #2e7d3a, `.pill.carn` #b04a22).

## Tipografía
- **Texto**: system-ui (-apple-system / Segoe UI / Roboto), 15px/1.45. Campos a 16px para que el iPhone no haga zoom.
- **Títulos de pantalla y recetas**: serif de libro ("Iowan Old Style", Palatino, Georgia) 700. Clase `.serif` o `h2`.
- **Títulos de tarjeta** (`.card h3`): 16px 750 sans, con un emoji adelante.
- **Etiquetas** (`.lbl`): 11px 800, mayúsculas con espaciado .08em. Solo para nombrar comidas y columnas, nunca encima de un título.
- **Datos**: `font-variant-numeric: tabular-nums`.

## Espaciado y forma
- Tarjeta: padding 14px, separación 12px. Dentro de un grupo: 6–10px; entre grupos: 12–18px.
- Radios: 18 tarjeta · 12 botón y campo · 999 píldora y chip · 22–24 hoja y cartel.
- Sombra (solo claro): `0 2px 10px rgba(36,50,74,.05)` en tarjetas. Los carteles: `0 18px 48px rgba(20,26,38,.28)`.

## Componentes
- **Botones**: `.btn` (44px de alto), `.btn.pri` (dorado, acción principal, una por tarjeta), `.btn.sm` (38px con área de toque extendida a 52), `.btn.ghost`, `.linkbtn` (enlace de texto subrayado).
- **Segmentos** `.seg`: pestañas horizontales que se desplazan. Activo = tinta.
- **Tildes** `.chk`: 30px visibles, área de toque 44px. Activo dorado o el color de la persona.
- **Listas** `.list .it`: fila con separador superior.
- **Píldoras** `.pill` (estado, solo lectura) y **chips** `.chip` (acción chica, por ejemplo abrir una receta).
- **Hoja** `#sheet`: abajo, para formularios cortos y recetas. **Cartel** `.mdone`: solo para celebrar una misión cumplida.
- **Toast**: confirmación breve de algo que se anotó.
- **Barras**: `.bar` (progreso fino) y `.mbar` (misiones, con número adentro).

## Íconos
Emoji como sistema de íconos, a propósito: la app es personal y lúdica, y la granja es pixel art. Un emoji por concepto y siempre el mismo (🪙 monedas, 🔥 racha, 💧 agua, 🎯 misiones, 🥡 meal prep, 📖 receta).

## Movimiento
- Un solo momento con ceremonia: el cartel de misión cumplida (sube con ease-out) con confeti.
- Transiciones de 0,2–0,4 s en barras y toasts. Todo se apaga con `prefers-reduced-motion`.

## Textos
Vos rioplatense. Los botones dicen qué hacen ("Ver el meal prep de la semana", "Lo tengo"). Los errores dicen qué pasó y qué hacer. Se dice siempre "monedas", "misiones", "racha", "meal prep", "comida" y "receta".
