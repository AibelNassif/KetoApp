# KetoDuo 🐻 vs 🐼

App web (PWA) para que Aibel (oso grizzly, keto carnívoro) y Brenda (panda, keto vegetariana) sigan su plan keto, compitiendo y ayudándose.

## Instalar en el celu
- **iPhone (Safari):** abrir el link → Compartir → *Agregar a inicio*.
- **Android (Chrome):** menú ⋮ → *Instalar app*.
- La primera vez pide el archivo `plan-keto.json` (no está en el repo porque es el material pago de la nutricionista). Se carga una vez por celular.

## Qué hace
Hoy (menú del día, agua, hábitos, ayuno) · Plan (6 etapas × 14 días, los dos lado a lado, editable) · Compras (combinadas, pasan a la heladera) · Heladera (vencimientos, ideas de recetas) · Logros (XP, niveles, rachas, duelo semanal, equipo, alientos, peso) · Más (recetas, guía, recordatorios + calendario .ics, perfiles, respaldo).

`tools/parse.py` + `tools/build.py` generan `plan-keto.json` desde los PDFs.
