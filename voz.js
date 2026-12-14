/* ===== KetoDuo · contar lo que comiste con la voz (o escribiéndolo) =====
   Graba, pasa el audio a WAV 16 kHz en el celular, Gemini lo interpreta en alimentos y gramos,
   y antes de guardar se muestra todo para corregir. */
(function(){
if (!window.KETO_DATA) return;
let rec = null, chunks = [], t0 = 0, tick = 0, review = null, busy = '';
const canRec = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

window.vozButtons = () => review ? '' : `<div class="row" style="gap:8px;margin:10px 0 4px">
  ${canRec ? `<button class="btn ${rec ? 'pri' : ''}" style="flex:1" onclick="${rec ? 'vozStop()' : 'vozStart()'}">${rec ? `⏹ Listo (${Math.floor((Date.now() - t0) / 1000)} s)` : '🎤 Contalo con la voz'}</button>` : ''}
  <button class="btn" style="flex:1" onclick="vozText()">⌨️ Escribilo</button></div>
  ${busy ? `<div class="small muted" style="margin:6px 2px">${esc(busy)}</div>` : ''}`;
window.vozReview = () => {
  if (!review) return '';
  return `<div class="card" style="margin:10px 0"><b>¿Esto comiste?</b>${review.transcript ? `<div class="small muted" style="margin:4px 0 8px">“${esc(review.transcript)}”</div>` : ''}
    <div class="list">${review.items.map((it, i) => `<div class="it"><input type="checkbox" ${it.on ? 'checked' : ''} aria-label="Incluir ${esc(it.n)}" onchange="vozToggle(${i})" style="width:22px;height:22px">
      <div class="grow"><b>${esc(it.n)}</b>${it.ai ? ' <span class="pill" style="font-size:11px">estimado por IA</span>' : ''}<div class="small muted">${it.k != null ? `${it.k} kcal · ${fmtG(it.c)} g netos` : 'sin datos'}</div></div>
      <input type="number" inputmode="numeric" value="${it.g}" aria-label="Gramos de ${esc(it.n)}" onchange="vozGrams(${i},this.value)" style="width:76px;text-align:right"><span class="small muted">g</span></div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn ghost" onclick="vozCancel()">Descartar</button><span class="grow"></span><button class="btn pri" onclick="vozSave()">Agregar</button></div></div>`;
};

window.vozStart = async function(){
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    chunks = []; rec = new MediaRecorder(stream); rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); vozSend(new Blob(chunks, {type: rec.mimeType || 'audio/mp4'})); };
    rec.start(); t0 = Date.now(); clearInterval(tick); tick = setInterval(() => { if (Date.now() - t0 > 60000) vozStop(); else drawAte(); }, 1000); drawAte();
  } catch(e){ rec = null; toast('No pude usar el micrófono. Revisá el permiso en Ajustes, o escribilo.'); drawAte(); }
};
window.vozStop = () => { clearInterval(tick); if (rec && rec.state !== 'inactive') rec.stop(); };

// audio → WAV mono 16 kHz (Gemini no siempre acepta el formato que graba el iPhone)
async function toWav(blob){
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
  const ab = await blob.arrayBuffer(), buf = await new Promise((ok, ko) => { const p = ac.decodeAudioData(ab, ok, ko); if (p && p.then) p.then(ok, ko); });
  ac.close?.();
  const rate = 16000, len = Math.ceil(buf.duration * rate), off = new OfflineAudioContext(1, len, rate);
  const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
  const pcm = (await off.startRendering()).getChannelData(0), out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const w = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, pcm.length * 2, true);
  pcm.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
  return new Uint8Array(out.buffer);
}
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };

async function vozSend(blob){
  rec = null; busy = 'Escuchando lo que dijiste…'; drawAte();
  let audio;
  try { audio = {mime: 'audio/wav', data: b64(await toWav(blob))}; }
  catch(e){ audio = {mime: (blob.type || 'audio/mp4').split(';')[0], data: b64(new Uint8Array(await blob.arrayBuffer()))}; }
  ask({audio});
}
window.vozText = () => askSheet({title:'¿Qué comiste?', note:'Contalo como le dirías a alguien: “dos huevos revueltos con una feta de queso y un café con crema”.', type:'textarea', ok:'Interpretar',
  onOk: v => { const ml = ateMl; openAte(ml); if (v.trim()){ busy = 'Interpretando…'; drawAte(); ask({text: v.trim()}); } }});

async function ask(payload){
  try {
    const r = await fetch('/api/ate', {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({...payload, meal: ateMl, diet: P(S.me).diet, foods: FOODS.map(x => x.n)})});
    const j = (r.headers.get('content-type') || '').includes('json') ? await r.json() : {error: 'Esto funciona en la app publicada.'};
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    if (!j.items?.length) throw new Error('No encontré alimentos en lo que dijiste. Probá de nuevo o escribilo.');
    review = {transcript: j.transcript, items: j.items.map(toItem)};
  } catch(e){ toast(e.message); }
  busy = ''; if (ateMl) drawAte();
}
function toItem(x){
  const g = Math.max(1, Math.round(+x.grams || 0)), f = FOODS.find(o => fnorm(o.n) === fnorm(x.food || '')) || FOODS.find(o => fnorm(o.n) === fnorm(x.name || ''));
  if (f) return {...foodItem(f, g), on: true, base: {k: f.k, p: f.p, f: f.f, c: f.c, per: 100}};
  const k = Math.round(+x.kcal || 0), it = {n: String(x.name || 'Comida').slice(0, 60), g, k: x.kcal == null ? null : k, p: r1(+x.protein || 0), f: r1(+x.fat || 0), c: r1(+x.netCarbs || 0), ai: true, on: true};
  it.base = it.k != null ? {k: it.k, p: it.p, f: it.f, c: it.c, per: g} : null; return it;
}
const scale = (it, g) => { if (!it.base) return {...it, g}; const m = g / it.base.per; return {...it, g, k: Math.round(it.base.k * m), p: r1(it.base.p * m), f: r1(it.base.f * m), c: r1(it.base.c * m)}; };
/* comidas cambiadas con ✏️: la IA estima sus macros una vez por texto y quedan guardadas (sincronizadas) en S.mx */
const mxBusy = new Set(), mxFail = {};
window.mxNeed = txt => {
  const h = planHash(txt);
  if (mxFail[h] >= 2) return 'No pude calcular las calorías de esta comida.';
  if (mxBusy.has(h)) return 'Calculando calorías…';
  mxBusy.add(h);
  fetch('/api/ate', {method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({text: txt, meal: 'una comida', diet: P(S.me).diet, foods: FOODS.map(x => x.n)})})
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(j => { const items = (j.items || []).map(toItem); if (!items.length) throw 0;
      const t = sumItems(items); S.mx ||= {};
      S.mx[h] = {k: Math.round(t.k), p: r1(t.p), f: r1(t.f), c: r1(t.c), ai: true, n: items.map(i => `${i.n} ${i.g} g`).join(' · ').slice(0, 300)};
      save(); })
    .catch(() => { mxFail[h] = (mxFail[h] || 0) + 1; })
    .finally(() => { mxBusy.delete(h); render(); });
  return 'Calculando calorías…';
};
window.vozReset = () => { review = null; busy = ''; if (rec) vozStop(); };
window.vozToggle = i => { review.items[i].on = !review.items[i].on; };
window.vozGrams = (i, v) => { const g = Math.max(1, Math.round(+v || 0)); review.items[i] = scale(review.items[i], g); drawAte(); };
window.vozCancel = () => { review = null; drawAte(); };
window.vozSave = () => {
  const items = ateList(), first = !items.length, add = review.items.filter(x => x.on).map(({on, base, ...x}) => ({...x, base}));
  items.push(...add); L(S.me, viewDate).meals[ateMl] = false; save(); review = null;
  if (first && add.length) toast(`+${Math.round(10/PTS)} 🪙 · anotado`); drawAte();
};
// editar la cantidad de algo ya anotado
window.ateEdit = ix => {
  const it = ateList()[ix], ml = ateMl;
  askSheet({title: it.n, note: 'Cantidad en gramos. Se recalculan calorías y carbos.', type: 'number', value: String(it.g || ''), ok: 'Guardar', onOk: v => {
    const g = Math.max(1, Math.round(+v || 0)), f = FOODS.find(o => o.n === it.n);
    const base = it.base || (f ? {k: f.k, p: f.p, f: f.f, c: f.c, per: 100} : (it.k != null && it.g ? {k: it.k, p: it.p, f: it.f, c: it.c, per: it.g} : null));
    const L_ = L(S.me, viewDate); L_.ate[ml][ix] = scale({...it, base}, g); save(); openAte(ml); }});
};
})();
