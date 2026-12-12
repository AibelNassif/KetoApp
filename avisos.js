/* ===== KetoDuo · avisos push =====
   Cada celular se suscribe con sus recordatorios; el servidor los manda a la hora aunque la app esté cerrada.
   En iPhone solo funciona con la app agregada a la pantalla de inicio (iOS 16.4 o más). */
(function(){
if (!window.KETO_DATA) return;
const KEY = 'ketoduo_push';
const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iosNoApp = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
let state = localStorage.getItem(KEY) === '1' ? 'on' : 'off', busy = false, lastRems = '';

const toKey = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function api(path, body, method = 'POST'){
  const r = await fetch(path, {method, credentials: 'same-origin', headers: {'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined});
  const j = (r.headers.get('content-type') || '').includes('json') ? await r.json() : {error: 'Los avisos funcionan en la app publicada.'};
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`); return j;
}
async function currentSub(){ const reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); }
const payload = sub => ({sub: sub.toJSON(), who: deviceOwner(), rems: S.rem, tz: -new Date().getTimezoneOffset()});

window.pushOn = async function(){
  if (busy) return; busy = true; render();
  try {
    if (await Notification.requestPermission() !== 'granted') throw new Error('No diste permiso para avisos. Se cambia en Ajustes del celular → Notificaciones → KetoDuo.');
    const {key} = await api('/api/push/key', null, 'GET');
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: toKey(key)});
    const r = await api('/api/push/sub', payload(sub)); localStorage.setItem(KEY, '1'); state = 'on'; lastRems = JSON.stringify(S.rem);
    toast(`🔔 Listo: ${r.rems} recordatorios en este celular`);
  } catch(e){ toast(e.message); }
  busy = false; render();
};
window.pushOff = async function(){
  try { const sub = await currentSub(); if (sub){ await api('/api/push/sub', {sub: sub.toJSON()}, 'DELETE').catch(() => {}); await sub.unsubscribe(); } } catch(e){}
  localStorage.removeItem(KEY); state = 'off'; toast('Avisos apagados en este celular'); render();
};
window.pushTest = async function(){
  try { const sub = await currentSub(); if (!sub) throw new Error('Este celular no tiene avisos activos'); await api('/api/push/test', {sub: sub.toJSON()}); toast('Aviso de prueba enviado'); }
  catch(e){ toast(e.message); }
};
// si cambian los recordatorios, se actualizan en el servidor
async function pushRems(){
  if (state !== 'on' || !can) return; const now = JSON.stringify(S.rem); if (now === lastRems) return; lastRems = now;
  try { const sub = await currentSub(); if (sub) await api('/api/push/sub', payload(sub)); } catch(e){}
}
const prevAfter = window.afterSave; let t = 0;
window.afterSave = () => { prevAfter?.(); clearTimeout(t); t = setTimeout(pushRems, 1500); };
if (state === 'on') setTimeout(() => { lastRems = ''; pushRems(); }, 3000); // al abrir, por si cambió la zona horaria

// tarjeta en Más → Recordatorios
const _recor = moreRecor;
moreRecor = function(){
  // sin el botón viejo de avisos (solo con la app abierta): lo reemplaza esta tarjeta
  const html = _recor().replace(/<button class="btn" onclick="askNotif\(\)">[^<]*<\/button>|<span class="pill veg">🔔 Avisos activos<\/span>/, '')
    .replace('Con la app abierta (o instalada en la pantalla de inicio) te avisa a esa hora. Para que suenen siempre, aunque esté cerrada, exportalos al calendario del celu.', 'También podés exportarlos al calendario del celular.');
  let card;
  if (!can || iosNoApp) card = `<div class="banner">${iosNoApp ? 'Para que los recordatorios suenen con la app cerrada, primero agregala a la pantalla de inicio (Compartir → Agregar a inicio) y abrila desde ahí.' : 'Este navegador no permite avisos con la app cerrada. Podés exportarlos al calendario.'}</div>`;
  else if (state === 'on') card = `<div class="card"><h3>🔔 Avisos en este celular</h3><div class="small muted">Suenan a la hora aunque la app esté cerrada. Cada uno elige los suyos.</div>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><span class="pill veg">Activos</span><button class="btn sm" onclick="pushTest()">Probar aviso</button><button class="btn sm ghost" onclick="pushOff()">Apagar</button></div></div>`;
  else card = `<div class="card"><h3>🔔 Avisos en este celular</h3><div class="small muted">Activalos y los recordatorios de abajo te llegan a la hora, aunque la app esté cerrada.</div>
    <button class="btn pri" style="margin-top:10px" ${busy ? 'disabled' : ''} onclick="pushOn()">${busy ? 'Activando…' : 'Activar avisos'}</button></div>`;
  return card + html;
};
})();
