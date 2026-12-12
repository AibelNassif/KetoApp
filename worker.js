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

async function gate(request, env) {
  const next = () => new URL(request.url).pathname === '/api/sync' && request.method === 'POST' ? sync(request, env) : env.ASSETS.fetch(request);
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

export default { fetch: (request, env) => gate(request, env) };
