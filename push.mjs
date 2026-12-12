// Avisos push (Web Push con VAPID y cifrado aes128gcm, RFC 8291/8292) hechos con WebCrypto, sin librerías.
// Las claves VAPID se generan solas la primera vez y quedan en la base (tabla config).
const te = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; a.forEach(x => { out.set(x, o); o += x.length; }); return out; };

async function hmac(key, data){ const k = await crypto.subtle.importKey('raw', key, {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
async function hkdf(salt, ikm, info, len){ const prk = await hmac(salt, ikm); return (await hmac(prk, cat(info, new Uint8Array([1])))).slice(0, len); }

export async function vapidKeys(env){
  const row = await env.DB.prepare("SELECT v FROM config WHERE k = 'vapid'").first();
  if (row) return JSON.parse(row.v);
  const kp = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey), pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const v = {jwk, pub: b64u(pub)};
  await env.DB.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('vapid', ?1)").bind(JSON.stringify(v)).run();
  return JSON.parse((await env.DB.prepare("SELECT v FROM config WHERE k = 'vapid'").first()).v);
}

async function vapidHeader(env, endpoint, subject){
  const {jwk, pub} = await vapidKeys(env);
  const key = await crypto.subtle.importKey('jwk', jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const head = b64u(te.encode(JSON.stringify({typ: 'JWT', alg: 'ES256'})));
  const body = b64u(te.encode(JSON.stringify({aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject})));
  const sig = await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, te.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${pub}`;
}

// cifra el mensaje para una suscripción (aes128gcm, un solo registro)
export async function encrypt(sub, text, salt = crypto.getRandomValues(new Uint8Array(16)), asKeys = null){
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const as = asKeys || await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, {name: 'ECDH', namedCurve: 'P-256'}, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: uaKey}, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(te.encode('WebPush: info\0'), ua, asPub), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: nonce}, k, cat(te.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

export async function sendPush(env, sub, msg, subject){
  const r = await fetch(sub.endpoint, {method: 'POST', headers: {
    'Authorization': await vapidHeader(env, sub.endpoint, subject), 'Content-Encoding': 'aes128gcm',
    'Content-Type': 'application/octet-stream', 'TTL': '3600', 'Urgency': 'normal'}, body: await encrypt(sub, JSON.stringify(msg))});
  return r.status;
}

const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});

// /api/push/key · /api/push/sub · /api/push/test
export async function pushApi(request, env){
  const p = new URL(request.url).pathname;
  if (p === '/api/push/key') return json({key: (await vapidKeys(env)).pub});
  let b; try { b = await request.json(); } catch { return json({error: 'json inválido'}, 400); }
  const sub = b.sub; if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth || !/^https:\/\//.test(sub.endpoint)) return json({error: 'suscripción inválida'}, 400);
  if (p === '/api/push/sub' && request.method === 'POST'){
    const rems = (Array.isArray(b.rems) ? b.rems : []).filter(r => /^\d\d:\d\d$/.test(r?.h)).slice(0, 40)
      .map(r => ({id: String(r.id).slice(0, 40), t: String(r.t || '').slice(0, 80), h: r.h, on: !!r.on, dow: Number.isInteger(r.dow) ? r.dow : null}));
    const tz = Number.isFinite(b.tz) ? Math.max(-840, Math.min(840, Math.round(b.tz))) : -180;
    await env.DB.prepare(`INSERT INTO subs (endpoint, who, sub, rems, tz, subject, updated, last) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, '[]')
      ON CONFLICT(endpoint) DO UPDATE SET who = excluded.who, sub = excluded.sub, rems = excluded.rems, tz = excluded.tz, subject = excluded.subject, updated = excluded.updated`)
      .bind(sub.endpoint, String(b.who || '').slice(0, 2), JSON.stringify(sub), JSON.stringify(rems), tz, new URL(request.url).origin, Date.now()).run();
    return json({ok: true, rems: rems.filter(r => r.on).length});
  }
  if (p === '/api/push/sub' && request.method === 'DELETE'){ await env.DB.prepare('DELETE FROM subs WHERE endpoint = ?1').bind(sub.endpoint).run(); return json({ok: true}); }
  if (p === '/api/push/test' && request.method === 'POST'){
    const st = await sendPush(env, sub, {title: 'KetoDuo', body: 'Así te van a llegar los recordatorios 🥑', tag: 'prueba'}, new URL(request.url).origin);
    return st < 300 ? json({ok: true}) : json({error: `El servicio de avisos respondió ${st}`}, 502);
  }
  return json({error: 'ruta'}, 404);
}

// cada 5 minutos: manda los recordatorios cuya hora (en la zona de cada celular) cayó en los últimos 10 minutos
export async function runReminders(env, now = Date.now()){
  const {results} = await env.DB.prepare('SELECT endpoint, sub, rems, tz, subject, last FROM subs').all();
  let sent = 0;
  for (const row of results){
    const local = new Date(now + row.tz * 60000), day = local.toISOString().slice(0, 10), dow = local.getUTCDay();
    const nowMin = local.getUTCHours() * 60 + local.getUTCMinutes();
    const last = JSON.parse(row.last || '[]'), due = JSON.parse(row.rems || '[]').filter(r => {
      if (!r.on || (r.dow != null && r.dow !== dow)) return false;
      const [h, m] = r.h.split(':').map(Number), diff = nowMin - (h * 60 + m);
      return diff >= 0 && diff < 10 && !last.includes(`${day}|${r.id}|${r.h}`); });
    for (const r of due){
      const st = await sendPush(env, JSON.parse(row.sub), {title: 'KetoDuo', body: r.t, tag: r.id}, row.subject || 'https://ketoduo.app');
      if (st === 404 || st === 410){ await env.DB.prepare('DELETE FROM subs WHERE endpoint = ?1').bind(row.endpoint).run(); break; }
      if (st < 300){ sent++; last.push(`${day}|${r.id}|${r.h}`); }
    }
    if (due.length) await env.DB.prepare('UPDATE subs SET last = ?1 WHERE endpoint = ?2').bind(JSON.stringify(last.slice(-60)), row.endpoint).run();
  }
  return sent;
}
