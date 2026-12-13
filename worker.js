import { pushApi, runReminders } from './push.mjs';
// Candado de KetoDuo (Cloudflare Worker con archivos estáticos): pide una clave una sola vez por dispositivo.
// La clave se configura en Cloudflare como secreto CLAVE (nunca en el repo).
// Protege todo (los sprites no se pueden redistribuir) salvo el ícono y el manifest,
// que el iPhone baja sin cookies al "Agregar a inicio".
const PUBLIC = /^\/(manifest\.webmanifest|icon(-\d+)?\.(png|svg)|favicon\.ico)$/;
const COOKIE = 'kd';

async function token(clave) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ketoduo:' + clave));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function page(error) {
  return new Response(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f4f7fb"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="KetoDuo"><link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-180.png"><title>KetoDuo</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f7fb;color:#24324a;font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
form{width:min(340px,88vw);text-align:center}h1{font:700 28px "Iowan Old Style","Palatino Linotype",Georgia,serif;margin:8px 0 4px}
p{color:#5b6880;margin:0 0 20px}input{width:100%;box-sizing:border-box;font:inherit;padding:14px 16px;border-radius:16px;border:1px solid #cfd8e6;background:#fff;color:inherit;text-align:center}
button{margin-top:12px;width:100%;font:inherit;font-weight:800;padding:14px;border:0;border-radius:999px;background:#24324a;color:#fff}
.err{color:#b3261e;font-weight:600;margin-top:12px}.ill{font-size:56px}</style></head>
<body><form method="post" action="/__entrar"><div class="ill">🐻🐼</div><h1>KetoDuo</h1>
<p>Escribí la clave una sola vez en este celular.</p>
<input name="clave" type="password" autocomplete="current-password" aria-label="Clave" required autofocus>
<button>Entrar</button>${error ? '<div class="err">Esa clave no es. Probá de nuevo.</div>' : ''}</form></body></html>`,
    { status: error ? 401 : 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// Sincronización: cada dato es una entrada (ruta → valor) con la hora en que se cambió.
// Gana el cambio más nuevo; seq numera las escrituras para que cada celular pida solo lo nuevo.
const UPSERT = `INSERT INTO entries (p, v, t, seq) VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(seq), 0) + 1 FROM entries))
  ON CONFLICT(p) DO UPDATE SET v = excluded.v, t = excluded.t, seq = excluded.seq WHERE excluded.t > entries.t`;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function sync(request, env) {
  if (!env.DB) return json({ error: 'sin base de datos' }, 500);
  let body; try { body = await request.json(); } catch { return json({ error: 'json inválido' }, 400); }
  const cursor = Number.isInteger(body.cursor) && body.cursor > 0 ? body.cursor : 0;
  const changes = (Array.isArray(body.changes) ? body.changes : []).filter(c =>
    typeof c?.p === 'string' && c.p.length <= 400 && Number.isFinite(c.t) && c.t > 0 && c.t < Date.now() + 864e5);
  if (changes.length > 5000) return json({ error: 'demasiados cambios' }, 413);
  for (let i = 0; i < changes.length; i += 50)
    await env.DB.batch(changes.slice(i, i + 50).map(c => env.DB.prepare(UPSERT).bind(c.p, JSON.stringify(c.v ?? null), Math.floor(c.t))));
  const { results } = await env.DB.prepare('SELECT p, v, t, seq FROM entries WHERE seq > ?1 ORDER BY seq LIMIT 3000').bind(cursor).all();
  return json({
    cursor: results.length ? results[results.length - 1].seq : cursor,
    more: results.length === 3000,
    entries: results.map(r => ({ p: r.p, v: JSON.parse(r.v), t: r.t })),
  });
}

// ---------- consultas con IA: responde solo con los documentos cargados ----------
const DOC_MAX = 300000, DOCS_TOTAL = 600000;
const RULES = `Sos el asistente de KetoDuo, una app que usan Aibel (keto carnívora) y Brenda (keto vegetariana) para seguir un plan keto de una nutricionista.
Respondé en español rioplatense, claro y corto (en general 2 a 6 oraciones o una lista breve).
Reglas:
- Basate SOLO en los documentos de abajo. Si la respuesta no está ahí, decilo ("eso no lo dicen tus documentos") y sugerí consultarlo con la nutricionista. No inventes datos, cantidades ni reglas.
- Cuando uses algo de un documento, nombrá de cuál salió entre corchetes, por ejemplo [Guía del plan].
- Si un documento contradice a otro, priorizá lo que dice el plan de la nutricionista y avisá la diferencia.
- Para "¿puedo comer X?": respondé sí / no / con moderación según los documentos, y por qué. Tené en cuenta si la persona es vegetariana.
- No des diagnósticos ni indicaciones médicas; ante síntomas o medicación, que consulte a su médico o nutricionista.`;

async function docsText(env){
  const { results } = await env.DB.prepare('SELECT id, title, text FROM docs ORDER BY id').all();
  return results.map(d => `<documento titulo="${d.title.replace(/"/g, "'")}">\n${d.text}\n</documento>`).join('\n\n');
}
async function docsApi(request, env){
  const url = new URL(request.url);
  if (request.method === 'GET'){
    const { results } = await env.DB.prepare('SELECT id, title, LENGTH(text) AS chars, added FROM docs ORDER BY id').all();
    return json({ docs: results });
  }
  if (request.method === 'DELETE'){ await env.DB.prepare('DELETE FROM docs WHERE id = ?1').bind(+url.searchParams.get('id')).run(); return json({ ok: true }); }
  if (request.method === 'POST'){
    let b; try { b = await request.json(); } catch { return json({ error: 'json inválido' }, 400); }
    const title = String(b.title || '').trim().slice(0, 120), text = String(b.text || '').replace(/\s+\n/g, '\n').trim();
    if (!title || text.length < 20) return json({ error: 'Falta el título o el texto' }, 400);
    if (text.length > DOC_MAX) return json({ error: `El documento es muy largo (${text.length} caracteres; máximo ${DOC_MAX}). Partilo en dos.` }, 413);
    const { results } = await env.DB.prepare('SELECT COALESCE(SUM(LENGTH(text)), 0) AS n FROM docs WHERE title <> ?1').bind(title).all();
    if (results[0].n + text.length > DOCS_TOTAL) return json({ error: 'No entra: entre todos los documentos superan el máximo. Borrá alguno.' }, 413);
    await env.DB.batch([env.DB.prepare('DELETE FROM docs WHERE title = ?1').bind(title),
      env.DB.prepare('INSERT INTO docs (title, text, added) VALUES (?1, ?2, ?3)').bind(title, text, Date.now())]);
    return json({ ok: true });
  }
  return json({ error: 'método' }, 405);
}
// Gemini (gratis en Google AI Studio). El modelo se puede cambiar con la variable GEMINI_MODEL.
const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash'];
async function askGemini(env, system, msgs){
  const models = env.GEMINI_MODEL ? [env.GEMINI_MODEL] : GEMINI_MODELS;
  let last = 'sin respuesta';
  for (const m of models){
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST',
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] },
        contents: msgs.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })),
        generationConfig: { maxOutputTokens: 4096, temperature: 0.3 } }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 404){ last = d.error?.message || `modelo ${m} no disponible`; continue; } // probá el siguiente
    if (r.status === 429) throw new Error('Se llegó al límite gratis de consultas por ahora. Probá en un rato.');
    if (!r.ok) throw new Error(d.error?.message || `Error de la IA (${r.status})`);
    const text = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!text) throw new Error(d.promptFeedback?.blockReason ? 'La IA no quiso responder esa pregunta.' : 'La IA no devolvió respuesta.');
    return text;
  }
  throw new Error(last);
}
// anotar comida por voz o texto: Gemini devuelve alimentos y gramos (y macros si no está en la lista)
async function ateParse(request, env){
  if (!env.GEMINI_API_KEY) return json({ error: 'Falta configurar el secreto GEMINI_API_KEY en Cloudflare.' }, 500);
  let b; try { b = await request.json(); } catch { return json({ error: 'json inválido' }, 400); }
  const text = String(b.text || '').slice(0, 2000), audio = b.audio && typeof b.audio.data === 'string' && b.audio.data.length < 6e6 ? b.audio : null;
  if (!text && !audio) return json({ error: 'No llegó ni audio ni texto' }, 400);
  const foods = (Array.isArray(b.foods) ? b.foods : []).slice(0, 400).map(x => String(x).slice(0, 60));
  const prompt = `La persona (${b.diet === 'veg' ? 'vegetariana' : 'come carne'}) cuenta lo que comió en ${String(b.meal || 'una comida').toLowerCase()}. ${audio ? 'Está en el audio.' : `Escribió: "${text}"`}
Devolvé cada alimento por separado con la cantidad que comió, estimada en gramos si no la dice (1 huevo = 50 g, 1 feta de jamón o queso = 20 g, 1 cucharada = 15 g, una porción de carne = 200 g, una taza de café = 240 g).
En "food" poné EXACTAMENTE uno de los nombres de esta lista si hay un equivalente; si no hay, dejalo vacío y estimá kcal, proteína, grasa y carbohidratos netos para esa cantidad.
No agregues alimentos que no mencionó. En "transcript" poné lo que dijo, en castellano.
Lista: ${foods.join(' | ')}`;
  const parts = audio ? [{ inlineData: { mimeType: audio.mime || 'audio/wav', data: audio.data } }, { text: prompt }] : [{ text: prompt }];
  const schema = { type: 'OBJECT', properties: { transcript: { type: 'STRING' }, items: { type: 'ARRAY', items: { type: 'OBJECT',
    properties: { name: { type: 'STRING' }, food: { type: 'STRING' }, grams: { type: 'NUMBER' }, kcal: { type: 'NUMBER' }, protein: { type: 'NUMBER' }, fat: { type: 'NUMBER' }, netCarbs: { type: 'NUMBER' } },
    required: ['name', 'grams'] } } }, required: ['items'] };
  const models = env.GEMINI_MODEL ? [env.GEMINI_MODEL] : GEMINI_MODELS;
  for (const m of models){
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST',
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, maxOutputTokens: 4096, responseMimeType: 'application/json', responseSchema: schema } }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 404) continue;
    if (r.status === 429) return json({ error: 'Se llegó al límite gratis de la IA por ahora. Probá en un rato o anotalo a mano.' }, 429);
    if (!r.ok) return json({ error: d.error?.message || `Error de la IA (${r.status})` }, 502);
    const raw = (d.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    try { const o = JSON.parse(raw); return json({ transcript: String(o.transcript || ''), items: (o.items || []).slice(0, 20) }); }
    catch { return json({ error: 'No entendí la respuesta de la IA. Probá de nuevo.' }, 502); }
  }
  return json({ error: 'Ningún modelo de Gemini disponible' }, 502);
}

async function chat(request, env){
  if (!env.GEMINI_API_KEY) return json({ error: 'Falta configurar el secreto GEMINI_API_KEY en Cloudflare.' }, 500);
  let b; try { b = await request.json(); } catch { return json({ error: 'json inválido' }, 400); }
  const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-12)
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json({ error: 'sin pregunta' }, 400);
  const docs = await docsText(env);
  const system = [RULES,
    docs ? `Documentos:\n\n${docs}` : 'Todavía no hay documentos cargados: respondé que primero hay que cargar los documentos en Más → Consultas.',
    `Quién pregunta y su día:\n${String(b.context || '').slice(0, 4000)}`].join('\n\n');
  try { return json({ text: await askGemini(env, system, msgs) }); }
  catch(e){ return json({ error: e.message }, 502); }
}

async function gate(request, env) {
  const next = async () => { const p = new URL(request.url).pathname;
    if (p === '/api/sync' && request.method === 'POST') return sync(request, env);
    if (p === '/api/chat' && request.method === 'POST') return chat(request, env);
    if (p === '/api/ate' && request.method === 'POST') return ateParse(request, env);
    if (p === '/api/docs') return docsApi(request, env);
    if (p === '/api/recetas-key'){ const row = env.DB ? await env.DB.prepare("SELECT v FROM config WHERE k = 'recetas_key'").first() : null; return json(row ? { key: row.v } : { error: 'sin clave' }, row ? 200 : 404); }
    if (p.startsWith('/api/push/')) return pushApi(request, env);
    return env.ASSETS.fetch(request); };
  const url = new URL(request.url);
  if (PUBLIC.test(url.pathname)) return next();
  if (!env.CLAVE) return new Response('Falta configurar el secreto CLAVE en Cloudflare.', { status: 500 });
  const t = await token(env.CLAVE);
  const has = (request.headers.get('Cookie') || '').split(/;\s*/).includes(`${COOKIE}=${t}`);
  if (has) return next();
  if (request.method === 'POST' && url.pathname === '/__entrar') {
    const f = await request.formData();
    if (f.get('clave') === env.CLAVE) return new Response(null, { status: 303, headers: {
      Location: '/', 'Set-Cookie': `${COOKIE}=${t}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
    await new Promise(r => setTimeout(r, 800)); // frena intentos a ciegas
    return page(true);
  }
  if (url.pathname.startsWith('/api/')) return json({ error: 'sin sesión' }, 401);
  return page(false);
}

export default {
  fetch: (request, env) => gate(request, env),
  // recordatorios: Cloudflare llama esto cada 5 minutos (triggers.crons en wrangler.jsonc)
  scheduled: (event, env, ctx) => ctx.waitUntil(runReminders(env, event.scheduledTime)),
};
