# KetoDuo · Roadmap

## ✅ v2 (inspirado en Foodvisor, keto.app, Duolingo y Zero)
- Cuestionario inicial por secciones (perfil, cuerpo, hábitos), con barra de progreso, IMC, meta de peso con feedback y predicción de fecha.
- Pantalla para activar recordatorios y tema claro (con opción oscura).
- Misiones: 3 diarias con cofre y cuenta regresiva, especiales semanales y misión mensual de equipo con escena del oso y la panda.
- Gemas 💎 y tienda: comodín de racha (se usa solo, máx. 2) y regalo de +30 XP para la dupla.
- "¿Cómo quedaste?" después de cada comida (hambre / bien / muy lleno) y tip personal según lo que te hace picar.
- Compras armadas desde los menús de los próximos 7 días, agrupadas por góndola, con "Lo tengo" y la heladera integrada.
- Meal prep: preparaciones que se repiten en la semana y cuáles comparten los dos.
- Calendario del mes con días cumplidos de cada uno y función misteriosa (receta sorpresa al volver 2 días).

## ✅ v3 · La granja
- Granja pixel art compartida: arranca pelada, con un refugio chico, un balde y un montoncito de pasto, y una potrilla (Canela).
- Los caballos crecen con los días cumplidos de cualquiera de los dos: potrillo → joven (5 días) → adulto (14).
- De día andan sueltos, pastan y van al bebedero y al comedero; de noche (20 a 7 h) duermen en el establo con Z Z Z.
- El bebedero se llena con el agua que toman y el comedero con las comidas que tildan.
- Mercado con gemas: 4 caballos más (tordillo, moro, bayo, overo), 3 niveles de agua, comida y establo, diversión (pelota, salto, picadero) y decoración (flores, árboles, cerco, gallinas, laguna, farol, veleta).

## 🔴 Próximo
1. ~~**Sincronizar los dos celulares**~~ Hecho: Worker de Cloudflare + D1 (sync.js, /api/sync). Para probar en la compu: `node tools/devserver.mjs <repo> 8790 /tmp/kd.db` (clave "prueba").
2. Avisos con la app cerrada (web push en iPhone 16.4+ con la app agregada a inicio; requiere el mismo servidor).
3. Etapa 5 carnívora (falta el PDF).

## 🟡 Después
- Diario: energía, ánimo, síntomas de keto flu; cetonas/glucosa/GKI si compran medidor.
- Ayuno con fases visuales e historial.
- Semáforo "¿Es keto?" con permitidos/prohibidos de la nutri y alternativas.
- Recetas: porciones x2, favoritas, foto propia, modo cocinar con timers.
- Peso: tendencia suavizada, cintura, fotos de progreso (solo en el celu).
- Resumen del domingo y tarjeta para compartir.
- Desafío de Fiestas con comodines extra.
- Foto del plato con IA (requiere API).


## Hecho el 11/12 (noche)
- Publicación: Cloudflare Worker `ketoapp` (clave CLAVE) + D1 `ketoduo`; GitHub Action llama al Deploy Hook (secreto CF_DEPLOY_HOOK) en cada push.
- Sincronización (sync.js), registro de lo que se comió (foods.js, 237 alimentos), macros estimadas del plan (plan-macros.js), consultas con Gemini (chat.js, secreto GEMINI_API_KEY), lista semanal para cocinar.
- Prueba completa: `node tools/devserver.mjs <repo> 8790 /tmp/qa.db &` y `python3 tools/qa.py`.

- Avisos push (push.mjs + avisos.js): cron cada 5 min en el Worker, claves VAPID en D1 (tabla config), suscripciones en `subs`.

## Pendiente
- Probar los avisos en los iPhone (Más → Recordatorios → Activar avisos → Probar aviso).
- Repo público + GitHub Pages activo: pasar a privado y apagar Pages (licencias CraftPix / Cozy Fae).
- Falta el PDF de la etapa 5 carnívora (hoy usa la vegetariana).
- Autor y licencia del sample "Cozy Farm 16x16".
