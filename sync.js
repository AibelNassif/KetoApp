/* ===== KetoDuo · sincronización entre los dos celulares =====
   El estado S se parte en entradas (ruta → valor). Cada cambio lleva la hora en que se hizo y gana el más nuevo.
   Lo que es de este celular (pestaña, tema, a quién estás mirando, recordatorios) no se sincroniza. */
(function(){
if (!window.KETO_DATA) return;
const KEY = 'ketoduo_sync', API = '/api/sync';
// hasta qué profundidad se parte cada parte del estado (más profundo = menos choques entre los dos)
const DEPTH = {profiles:2, log:3, weights:2, overrides:2, shop:3, fridge:1, seenAch:2, fast:2, gems:2, freeze:2, frozen:3, claimed:2, onb:2, pantry:2, gifts:2, granja:2, mx:2};
const PERSON_KEYS = new Set(['profiles','weights','seenAch','fast','gems','freeze','frozen','onb']), PREFIX_KEYS = new Set(['log','claimed','overrides']);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

function flatten(){
  const out = {};
  const walk = (v, path, rem) => { // rem: cuántos niveles más se parten
    if (isObj(v) && rem > 0) Object.entries(v).forEach(([k,x]) => walk(x, [...path, k], rem - 1));
    else if (v !== undefined) out[JSON.stringify(path)] = JSON.stringify(v);
  };
  Object.keys(DEPTH).forEach(k => S[k] !== undefined && walk(S[k], [k], DEPTH[k] - 1));
  return out;
}
function setPath(path, v){
  let o = S; for (let i = 0; i < path.length - 1; i++){ if (!isObj(o[path[i]])) o[path[i]] = {}; o = o[path[i]]; }
  const last = path[path.length - 1];
  if (v === null || v === undefined) delete o[last]; else o[last] = v;
}
const personOf = path => PERSON_KEYS.has(path[0]) ? path[1] : PREFIX_KEYS.has(path[0]) ? String(path[1]).split('|')[0] : null;

// estado de sincronización guardado en este celular
let st; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(e){}
if (!st){ // primera vez: lo propio cuenta como nuevo; lo demás, como viejo, para no pisar los datos del otro
  const mine = window.deviceOwner?.(), now = Date.now(), snap = flatten(), t = {}, dirty = {};
  Object.keys(snap).forEach(p => { t[p] = mine && personOf(JSON.parse(p)) === mine ? now : 1; dirty[p] = 1; });
  st = {cursor: 0, snap, t, dirty, last: 0};
}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e){} };
persist();

// cada vez que la app guarda, se anotan las entradas que cambiaron
window.afterSave = () => {
  const now = Date.now(), cur = flatten();
  Object.entries(cur).forEach(([p,j]) => { if (st.snap[p] !== j){ st.snap[p] = j; st.t[p] = Math.max(now, (st.t[p]||0) + 1); st.dirty[p] = 1; } });
  Object.keys(st.snap).forEach(p => { if (!(p in cur)){ delete st.snap[p]; st.t[p] = Math.max(now, (st.t[p]||0) + 1); st.dirty[p] = 1; } });
  persist(); if (Object.keys(st.dirty).length) schedule(1200);
};

let busy = false, timer = 0, status = 'idle';
function schedule(ms){ clearTimeout(timer); timer = setTimeout(run, ms); }
async function run(){
  if (busy){ schedule(800); return; } busy = true;
  try {
    let more = true;
    while (more){
      const sent = Object.keys(st.dirty).map(p => ({p, v: p in st.snap ? JSON.parse(st.snap[p]) : null, t: st.t[p]}));
      const r = await fetch(API, {method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body: JSON.stringify({cursor: st.cursor, changes: sent})});
      if (!r.ok || !(r.headers.get('content-type')||'').includes('json')){ status = r.status === 401 ? 'login' : 'off'; break; }
      const res = await r.json();
      sent.forEach(c => { if (st.t[c.p] === c.t) delete st.dirty[c.p]; });
      let changed = false;
      res.entries.forEach(e => {
        if ((st.t[e.p]||0) > e.t) return; // lo de este celular es más nuevo: se manda en la próxima vuelta
        const j = e.v === null ? undefined : JSON.stringify(e.v);
        st.t[e.p] = e.t; delete st.dirty[e.p];
        if (st.snap[e.p] === j) return;
        if (j === undefined) delete st.snap[e.p]; else st.snap[e.p] = j;
        setPath(JSON.parse(e.p), e.v); changed = true;
      });
      st.cursor = res.cursor; st.last = Date.now(); status = 'ok'; more = res.more; persist();
      if (changed){ try { localStorage.setItem('ketoduo', JSON.stringify(S)); } catch(e){}
        const a = document.activeElement; if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render(); }
    }
  } catch(e){ status = 'off'; }
  busy = false;
  if (Object.keys(st.dirty).length && status === 'ok') schedule(1500);
}
window.syncNow = () => run();
window.syncInfo = () => ({status, last: st.last, pending: Object.keys(st.dirty).length});

run();
setInterval(() => { if (document.visibilityState === 'visible') run(); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
addEventListener('online', run);

// estado visible en Más → Datos
const _md = window.moreDatos || (typeof moreDatos === 'function' ? moreDatos : null);
if (_md){
  const label = () => { const i = syncInfo(), ago = i.last ? Math.round((Date.now() - i.last)/60000) : null;
    return i.status === 'ok' || (i.status === 'idle' && i.last) ? `Sincronizado ${ago < 1 ? 'recién' : `hace ${ago} min`}${i.pending ? ` · ${i.pending} cambios por mandar` : ''}`
      : i.status === 'login' ? 'Sin sesión: volvé a abrir la app y poné la clave' : 'Sin conexión: se sincroniza cuando vuelva'; };
  moreDatos = function(){ return `<div class="card"><h3>🔄 Sincronización</h3><div class="row"><div class="grow small muted">${label()}</div><button class="btn sm" onclick="syncNow().then(render)">Sincronizar</button></div></div>` + _md.apply(this, arguments); };
}
})();
