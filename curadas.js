/* ===== KetoDuo · recetas revisadas a mano =====
   Las 100 recetas del plan, reescritas con ingredientes, cantidades y pasos completos. Como son material de la nutricionista,
   en el repo van cifradas (recetas.enc); la clave está en la base de Cloudflare y solo la reciben los celulares con la clave de la app. */
(function(){
if (!window.KETO_DATA) return;
const KEY = 'ketoduo_recetas';
function apply(list){
  let n = 0;
  const stages = [...new Set(RECIPES.flatMap(r => r.s))].sort();
  list.forEach(c => {
    if (c.x && !RECIPES.some(x => x.id === c.i))   // recetas que el plan tiene fuera del recetario (p. ej. el licuado de chía de la guía)
      RECIPES.unshift({id: c.i, t0: c.o, t: c.t, s: stages, b: c.sec.flatMap(s => s.ing).join('\n')});
    const r = RECIPES.find(x => x.id === c.i); if (!r || r.t0 !== c.o) return; r.cur = c; r.t = c.t; r.veg = c.veg; n++; });
  return n;
}
let cached = null; try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(e){}
if (cached?.list) apply(cached.list);
window.recipeById = id => RECIPES.find(r => r.id === id && r.cur);
const unb64 = s => Uint8Array.from(atob(s.trim()), c => c.charCodeAt(0));
async function refresh(){
  try {
    const enc = await (await fetch('recetas.enc', {credentials: 'same-origin', cache: 'no-cache'})).text();
    if (cached?.enc === enc.slice(0, 64)) return;
    const kr = await fetch('/api/recetas-key', {credentials: 'same-origin'}); if (!kr.ok) return;
    const key = await crypto.subtle.importKey('raw', unb64((await kr.json()).key), 'AES-GCM', false, ['decrypt']);
    const raw = unb64(enc), pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: raw.slice(0, 12)}, key, raw.slice(12));
    const list = JSON.parse(new TextDecoder().decode(pt));
    try { localStorage.setItem(KEY, JSON.stringify({enc: enc.slice(0, 64), list})); } catch(e){}
    cached = {list}; if (apply(list) && typeof render === 'function') render();
  } catch(e){ /* sin conexión o en la vista previa: quedan las recetas originales */ }
}
setTimeout(refresh, 800);
})();
