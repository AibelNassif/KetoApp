/* ===== KetoDuo · Meal prep semanal =====
   Como la lista de compras de la nutri: las comidas de los próximos días, qué cocinar en tandas
   y todos los ingredientes juntos con cantidades, por negocio (verdulería, carnicería, supermercado, dietética). */
(function(){
S.mp ??= {from: 1, n: 7};

// platos con receta: cada receta es un plato; las recetas dobles ("Café bomba y licuado de cacao") son dos
function porciones(por){
  const s = String(por || '').toLowerCase(), n = (s.match(/\d+/) || [])[0];
  let m = s.match(/(\d+)(?: a \d+)? \w+ \(la porci[oó]n es de (\d+)/); if (m) return Math.max(1, Math.floor(+m[1] / +m[2]));
  if ((m = s.match(/unas? (\d+) porciones/))) return +m[1];
  if ((m = s.match(/\((\d+) porci[oó]n/))) return +m[1];
  if ((m = s.match(/^(\d+)(?: [ao] \d+)? porciones/))) return +m[1];
  if ((m = s.match(/(\d+)(?: a \d+)? (muffins|hamburguesas|bolitas|rodajas)/))) return Math.max(1, Math.floor(+m[1] / 2));
  if (/varias porciones de (\d+) g/.test(s) && n) return Math.floor(+n / +s.match(/porciones de (\d+) g/)[1]);
  if (/\d+ ml/.test(s) && n) return Math.max(1, Math.floor(+n / 250));
  return 1;
}
let DISHES = null, dishKey = '';
// como norm() pero conserva los números ("Ensalada 1000")
const dnorm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ');
function dishes(){
  const key = RECIPES.length + ':' + RECIPES.filter(r => r.cur).length; if (DISHES && key === dishKey) return DISHES;
  const seen = new Set(); DISHES = [];
  const add = (name, r, ing, por) => { const n = dnorm(name.replace(/\(.*?\)/g, '')).trim().replace(/\s+/g, ' ');
    if (!n || seen.has(n) || !ing.length) return; seen.add(n);
    const words = n.split(' ').filter(w => (w.length > 2 || /\d/.test(w)) && !STOP.has(w)).slice(0, 4);
    if (words.length) DISHES.push({name, r, ing, rinde: porciones(por), words}); };
  RECIPES.forEach(r => { const p = parseRecipe(r), secs = p.sections;
    if (secs.length > 1 && secs.every(s => s.title && s.por)) secs.forEach(s => add(s.title, r, s.ing, s.por));
    else add(p.title || r.t, r, secs.flatMap(s => s.ing), p.por); });
  dishKey = key; return DISHES;
}
// misma palabra, admitiendo plural y singular ("zapallitos verdes" = "zapallito verde")
const same = (t, w) => w.length <= 5 ? t === w || t === w + 's' || t === w + 'es' || w === t + 's'
  : t.startsWith(w.slice(0, -1)) && t.length <= w.length + 2 || w.startsWith(t.slice(0, -1)) && w.length <= t.length + 2 && t.length > 5;
// platos que nombra un texto del menú: todas sus palabras, cerca una de otra
function dishesIn(text){
  const toks = dnorm(text).split(/\s+/).filter(Boolean), cand = [];
  dishes().forEach(d => {
    const pos = d.words.map(w => toks.findIndex(t => same(t, w))), hit = d.words.filter((w, i) => pos[i] >= 0), at = pos.filter(i => i >= 0);
    if (pos[0] < 0) return;
    const full = hit.length === d.words.length, partial = !full && d.words.length >= 4 && hit.length >= 3;
    if (!full && !partial) return;
    if (Math.max(...at) - Math.min(...at) > d.words.length + 3) return;
    cand.push({d, hit, full});
  });
  cand.sort((a, b) => b.full - a.full || b.hit.length - a.hit.length);
  const used = new Set(), out = [];
  cand.forEach(f => { if (f.hit.every(w => used.has(w))) return;
    if (!f.full && out.some(o => o.full && o.d.words[0] === f.d.words[0])) return;
    f.hit.forEach(w => used.add(w)); out.push(f); });
  return out;
}
// lo que queda del texto sin los nombres de los platos (para no contar "omelet" como huevos si la receta ya los trae)
function rest(text, hits){
  const ws = hits.flatMap(f => f.hit);
  return String(text).replace(/\(?\s*(ver )?receta\s*\)?/ig, ' ').split(/(\s+|[.,:;+()\/])/)
    .map(p => { const n = dnorm(p).trim(); return n && ws.some(w => same(n, w)) ? ' ' : p; }).join('');
}
function days(k){
  const out = [], st = P(k).stage, base = dayOf(k), off = Math.max(1 - base, 0), from = S.mp.from;
  for (let i = from; i < from + S.mp.n; i++){ let d = Math.max(base, 1) + i, s = st; while (d > 14){ s++; d -= 14; } if (s > 6) break;
    out.push({...mealsFor(k, s, d), stage: s, day: d, date: addDays(todayISO(), off + i)}); }
  return out;
}
const ORDER = [['🥬 Verdulería', /Verdulería/], ['🥩 Carnicería y pescadería', /Carnicería|Pescadería/], ['🛒 Supermercado', /Fiambrería|Granja|Almacén/], ['🌰 Dietética', /Dietética/]];
// toda la semana: comidas por día, platos a cocinar y lista de compras
function week(ks){
  const meals = [], cook = new Map(), buy = new Map();
  const addBuy = (items, k, src, mult = 1) => { const veg = P(k).diet === 'veg';
    items.forEach(({p, q, est}, name) => { if (veg && (/Carnicería|Pescadería/.test(p.sec) || /^Jamón/.test(name))) return;
      const e = buy.get(name) || {sec: p.sec, name, kind: p.kind, qty: 0, est: false, n: 0, who: new Set(), src: new Set()};
      e.qty += q * mult; e.n++; e.est ||= est; e.who.add(k); if (src) e.src.add(src); buy.set(name, e); }); };
  ks.forEach(k => days(k).forEach(({meals: ms, date, stage, day}) => {
    const log = S.log[`${k}|${date}`];
    Object.entries(ms).forEach(([ml, txt]) => {
      if (date === todayISO() && (log?.meals?.[ml] || log?.ate?.[ml]?.length)) return;   // lo de hoy que ya comió no cuenta
      const hits = dishesIn(txt);
      meals.push({k, date, ml, txt, hits});
      hits.forEach(({d}) => { const c = cook.get(d.name) || {d, uses: 0, when: []}; c.uses++; c.when.push({k, date, ml}); cook.set(d.name, c); });
      addBuy(sqExtract(rest(txt, hits)), k, null);
    });
  }));
  // cada plato se cocina en tandas: una tanda rinde d.rinde porciones
  cook.forEach(c => { c.tandas = Math.ceil(c.uses / c.d.rinde);
    const ks2 = new Set(c.when.map(w => w.k));
    ks2.forEach(k => addBuy(sqExtract(c.d.ing.join('. ')), k, c.d.name, c.tandas * c.when.filter(w => w.k === k).length / c.uses)); });
  return {meals, cook: [...cook.values()].sort((a, b) => b.uses - a.uses || a.d.name.localeCompare(b.d.name)), buy: [...buy.values()]};
}
window.mpWeek = week;

const MLN = {DESAYUNO: 'Desayuno', ALMUERZO: 'Almuerzo', MERIENDA: 'Merienda', 'MERIENDA/CENA': 'Merienda/cena', CENA: 'Cena'};
const dayName = iso => { const s = fmtDate(iso).replace(/\.$/, ''); return iso === todayISO() ? 'Hoy · ' + s : iso === addDays(todayISO(), 1) ? 'Mañana · ' + s : s[0].toUpperCase() + s.slice(1); };
window.mealPrep = function(){
  const ks = shopFor === 'both' ? ['a', 'b'] : [shopFor], W = week(ks);
  const fr = S.fridge.map(f => norm(f.name));
  const inFridge = n => fr.some(f => norm(n).split(/[ \/]/).some(w => w.length > 3 && f.includes(w)));
  const dates = [...new Set(W.meals.map(m => m.date))].sort();
  const first = dates[0], last = dates[dates.length - 1];
  let h = `<div class="seg fit">${[['both', '👫 Los dos'], ['a', P('a').emoji + ' ' + P('a').name.split(' ')[0]], ['b', P('b').emoji + ' ' + P('b').name.split(' ')[0]]].map(([id, t]) => `<button class="${shopFor === id ? 'on' : ''}" onclick="shopFor='${id}';render()">${esc(t)}</button>`).join('')}</div>
  <div class="card"><h3>🥡 Meal prep semanal</h3>
    <div class="small muted">${first ? `Del ${esc(fmtDate(first).replace(/\.$/, ''))} al ${esc(fmtDate(last).replace(/\.$/, ''))}` : 'No hay comidas en este rango'}${ks.length > 1 ? ', para los dos' : ''}.</div>
    <div class="mp-opts"><span class="small muted">Desde</span><div class="seg fit">${[[0, 'Hoy'], [1, 'Mañana']].map(([v, t]) => `<button class="${S.mp.from === v ? 'on' : ''}" aria-pressed="${S.mp.from === v}" onclick="S.mp.from=${v};save();render()">${t}</button>`).join('')}</div>
      <span class="small muted">Para</span><div class="seg fit">${[3, 5, 7].map(v => `<button class="${S.mp.n === v ? 'on' : ''}" aria-pressed="${S.mp.n === v}" onclick="S.mp.n=${v};save();render()">${v} días</button>`).join('')}</div></div></div>`;

  // 1. las comidas, día por día
  h += `<div class="card"><h3>📅 Las comidas</h3>${dates.map((d, i) => `<details class="mpday" ${i === 0 ? 'open' : ''}><summary><b>${esc(dayName(d))}</b></summary>
    ${ks.map(k => { const ms = W.meals.filter(m => m.k === k && m.date === d); if (!ms.length) return '';
      return `${ks.length > 1 ? `<div class="lbl" style="margin:10px 0 2px">${esc(P(k).emoji + ' ' + P(k).name)}</div>` : ''}<div class="list">${ms.map(m => `<div class="it" style="align-items:flex-start"><div class="grow"><div class="small muted">${MLN[m.ml] || m.ml}</div><div class="small">${esc(m.txt)}</div>
        ${m.hits.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${m.hits.map(f => `<button class="chip" onclick="openRecipe(${f.d.r.id})">📖 ${esc(f.d.name)}</button>`).join('')}</div>` : ''}</div></div>`).join('')}</div>`; }).join('')}
    </details>`).join('') || '<div class="muted small">No quedan comidas en este rango.</div>'}</div>`;

  // 2. qué cocinar el día de meal prep
  const whenTxt = c => ks.map(k => { const w = c.when.filter(x => x.k === k); return w.length ? `${P(k).emoji} ${w.map(x => fmtDate(x.date).split(' ')[0].replace(/[.,]/g, '')).join(', ')}` : ''; }).filter(Boolean).join(' · ');
  h += `<div class="card"><h3>👩‍🍳 Para cocinar</h3><div class="small muted" style="margin-bottom:6px">Las preparaciones con receta de estos días. Las que se repiten conviene hacerlas juntas y guardarlas en la heladera o el freezer.</div>
    <div class="list">${W.cook.map(c => `<div class="it"><div class="grow" role="button" tabindex="0" style="cursor:pointer" onclick="openRecipe(${c.d.r.id})"><b>${esc(c.d.name)}</b>
      <div class="small">${c.uses} ${c.uses > 1 ? 'porciones' : 'porción'}${c.d.rinde > 1 ? ` · ${c.tandas} ${c.tandas > 1 ? 'tandas' : 'tanda'} (cada una rinde ${c.d.rinde})` : ''}</div><div class="small muted">${esc(whenTxt(c))}</div></div>
      <button class="btn sm ghost" onclick="openRecipe(${c.d.r.id})">Receta</button></div>`).join('') || '<div class="muted small">Estos días no hay preparaciones con receta.</div>'}</div></div>`;

  // 3. lista de compras de la semana, por negocio
  const items = W.buy.filter(i => i.kind !== 'x'), despensa = W.buy.filter(i => i.kind === 'x');
  let total = 0, done = 0, lists = '';
  ORDER.forEach(([sec, re]) => { const list = items.filter(i => re.test(i.sec)).sort((x, y) => y.n - x.n || x.name.localeCompare(y.name)); if (!list.length) return;
    lists += `<div class="card"><h3>${sec}</h3><div class="list">${list.map(i => { const id = 'm:' + i.name, on = S.shop.checked[id], have = S.pantry[i.name] || inFridge(i.name);
      if (!have){ total++; if (on) done++; }
      const src = [...i.src]; const para = src.length ? `Para: ${src.slice(0, 3).join(', ')}${src.length > 3 ? ` y ${src.length - 3} más` : ''}${i.n > i.src.size ? ' y el menú' : ''}` : `En ${i.n} ${i.n > 1 ? 'comidas' : 'comida'} del menú`;
      return `<div class="it ${on || have ? 'done' : ''}"><button class="chk ${on ? 'on' : ''}" role="checkbox" aria-checked="${!!on}" aria-label="${esc(i.name)} en el carrito" onclick="toggleShop('${esc(id)}','${esc(i.name)}')">${on ? '✓' : ''}</button>
        <div class="grow"><b>${esc(i.name)}</b> <span style="font-variant-numeric:tabular-nums">· ${esc(sqBuy(i))}</span><div class="small muted">${esc(para)}${have ? ' · en casa' : ''}</div></div>
        ${ks.length > 1 && i.who.size === 1 ? `<span class="pill ${P([...i.who][0]).diet}">${esc(P([...i.who][0]).emoji)}</span>` : ''}
        <button class="btn sm ghost" onclick="togglePantry('${esc(i.name)}')">${S.pantry[i.name] ? '↩︎' : 'Lo tengo'}</button></div>`; }).join('')}</div></div>`; });
  h += `<h2 class="serif" style="font-size:22px;margin:18px 4px 4px">🛒 Lista de compras</h2>
    <div class="card"><div class="row"><div class="grow"><b>${done}/${total}</b> en el carrito<div class="bar" style="margin-top:6px"><i style="width:${total ? done / total * 100 : 0}%"></i></div></div><button class="btn sm" onclick="resetShop()">Nueva compra</button></div>
    <div class="small muted" style="margin-top:8px">Todo lo de estos días sumado: los menús y las recetas, calculando las tandas. “≈” es una cantidad estimada porque el menú no la dice.</div></div>` + lists;
  if (despensa.length) h += `<div class="card"><h3>🧂 Revisá que tengas</h3><div class="small">${despensa.map(i => esc(i.name)).join(' · ')}</div></div>`;
  $('#view').innerHTML = h;
};
})();
