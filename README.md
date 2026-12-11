# KetoDuo 🐻 vs 🐼

App web (PWA) para que Aibel (oso grizzly, keto carnívoro) y Brenda (panda, keto vegetariana) sigan su plan keto, compitiendo y ayudándose.

## Instalar en el celu
- **iPhone (Safari):** abrir el link → Compartir → *Agregar a inicio*.
- **Android (Chrome):** menú ⋮ → *Instalar app*.
- La primera vez pide el archivo `plan-keto.json` (no está en el repo porque es el material pago de la nutricionista). Se carga una vez por celular.

## Qué hace
Hoy (menú, agua, hábitos, saciedad, ayuno) · Plan (6 etapas × 14 días, editable, meal prep) · Misiones (diarias, semanales, mensual de equipo, gemas y tienda) · Compras (desde el menú de 7 días, listas de la nutri, heladera) · Logros (XP, niveles, rachas con comodín, calendario, predicción, peso) · Más (recetas, guía, recordatorios, perfiles, tema, respaldo). Ver ROADMAP.md.

`tools/parse.py` + `tools/build.py` generan `plan-keto.json` desde los PDFs.
