/* ===== KetoDuo v2 =====
   Onboarding por secciones, tema claro, gemas, misiones (diarias, especiales y mensual de equipo),
   comodín de racha, saciedad por comida, compras desde el menú, meal prep, calendario y función misteriosa. */
(function(){
if (!window.KETO_DATA) return;

/* ---- estado nuevo ---- */
S.theme ??= 'light'; S.gems ??= {a:0,b:0}; S.freeze ??= {a:0,b:0}; S.frozen ??= {a:{},b:{}};
S.claimed ??= {}; S.onb ??= {}; S.pantry ??= {}; S.shopMode ??= 'menu'; S.gifts ??= {};
const paintTheme = () => { document.documentElement.dataset.theme = S.theme; document.querySelector('meta[name=theme-color]')?.setAttribute('content', S.theme === 'dark' ? '#14110f' : '#f4f7fb'); };
paintTheme();
const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const GEM = '💎';

/* ---- racha con comodín ---- */
const ok = (k,d) => dayScore(k,d).pct >= 70 || !!S.frozen[k]?.[d];
const _stats = stats;
stats = function(k){
  const s = _stats(k);
  let streak = 0, d = todayISO(); if (!ok(k,d)) d = addDays(d,-1);
  while (ok(k,d)){ streak++; d = addDays(d,-1); }
  const dates = allDates(k); let best = 0, run = 0;
  if (dates.length){ let c = dates[0]; while (c <= todayISO()){ if (ok(k,c)){ run++; best = Math.max(best,run); } else run = 0; c = addDays(c,1); } }
  const gifts = Object.entries(S.gifts).filter(([key]) => key.startsWith(k+'|')).reduce((a,[,n]) => a+n, 0);
  s.xp += gifts*30; s.streak = streak; s.best = Math.max(best, s.best);
  s.lvl = Math.floor(Math.sqrt(s.xp/60))+1; const lo=(s.lvl-1)**2*60, hi=s.lvl**2*60;
  s.lvlPct = Math.round((s.xp-lo)/(hi-lo)*100); s.toNext = hi-s.xp;
  return s;
};
function autoFreeze(k){ // si ayer no cumplió y tiene comodín, lo usa solo (como Duolingo)
  const y = addDays(todayISO(),-1), y2 = addDays(y,-1);
  if (!ok(k,y) && ok(k,y2) && S.freeze[k] > 0 && allDates(k).length){
    S.freeze[k]--; (S.frozen[k] ||= {})[y] = true; save();
    toast(`🧊 ${P(k).name}: un comodín salvó tu racha de ayer`);
  }
}

/* ---- misiones ---- */
const hash = s => [...s].reduce((a,c) => (a*31 + c.charCodeAt(0))|0, 7);
const DAILY = [
  {id:'racha', t:'Prolongá tu racha', goal:1, v:(k,d)=>ok(k,d)?1:0},
  {id:'com3', t:'Tildá 3 comidas', goal:3, v:(k,d)=>dayScore(k,d).mealsDone||0},
  {id:'agua2', t:'Tomá 2 litros de agua', goal:8, v:(k,d)=>peekL(k,d)?.water||0},
  {id:'elec', t:'Tomá los electrolitos', goal:1, v:(k,d)=>peekL(k,d)?.h.agua_e?1:0},
  {id:'chia', t:'Licuado de chía', goal:1, v:(k,d)=>peekL(k,d)?.h.chia?1:0},
  {id:'aliento', t:'Mandale un aliento a tu dupla', goal:1, v:(k,d)=>peekL(k,d)?.sent?1:0},
  {id:'feel', t:'Contá cómo quedaste en 2 comidas', goal:2, v:(k,d)=>Object.keys(peekL(k,d)?.feel||{}).length},
  {id:'medit', t:'Hacé la meditación del día', goal:1, v:(k,d)=>peekL(k,d)?.h.medit?1:0},
];
const dailyFor = (k,d) => { const pool = [...DAILY]; const out = [DAILY[0]]; pool.shift();
  let h = Math.abs(hash(d+k)); while (out.length < 3){ out.push(pool.splice(h % pool.length,1)[0]); h = Math.floor(h/7)+3; } return out; };
const weekStart = d => addDays(d, -((new Date(d+'T12:00:00').getDay()+6)%7));
const SPECIAL = [
  {id:'peso2', t:'Registrá tu peso 2 veces esta semana', goal:2, v:k=>(S.weights[k]||[]).filter(w=>w.d>=weekStart(todayISO())).length},
  {id:'full5', t:'Completá 5 días esta semana', goal:5, v:k=>{let n=0;for(let i=0;i<7;i++){const d=addDays(weekStart(todayISO()),i); if(d<=todayISO()&&dayScore(k,d).full)n++;}return n;}},
  {id:'ayuno', t:'Cumplí un ayuno esta semana', goal:1, v:k=>{for(let i=0;i<7;i++){if(peekL(k,addDays(weekStart(todayISO()),i))?.h.fast)return 1;}return 0;}},
  {id:'equipo3', t:'3 días en equipo esta semana', goal:3, v:k=>{let n=0;for(let i=0;i<7;i++){const d=addDays(weekStart(todayISO()),i); if(dayScore('a',d).full&&dayScore('b',d).full)n++;}return n;}},
];
const ckey = (k,scope,id) => `${k}|${scope}|${id}`;
function claim(k, scope, id, gems){ const key = ckey(k,scope,id); if (S.claimed[key]) return;
  S.claimed[key] = todayISO(); S.gems[k] = (S.gems[k]||0) + gems; save(); toast(`🎁 +${gems} ${GEM}`); confetti(); render(); }
function monthCount(mo){ return Object.values(S.claimed).filter(d => d.slice(0,7)===mo).length; }
const MONTH_GOAL = 60;

VIEWS.misiones = function(){
  const k = S.me, t = todayISO(), mo = t.slice(0,7), mi = +t.slice(5,7)-1;
  const end = new Date(+t.slice(0,4), mi+1, 0).getDate(), left = end - +t.slice(8,10) + 1;
  const done = monthCount(mo); const hrs = 24 - new Date().getHours();
  const deco = mi===11||mi<2 ? ['🎄','⛄'] : mi<5 ? ['🍂','🌳'] : mi<8 ? ['🌲','❄️'] : ['🌷','🌳'];
  let h = `<div class="mm"><div class="scene">${mi===11||mi<=1?'<div class="snow"></div>':''}
    <div class="head"><h2>Misión de ${MONTHS[mi][0].toUpperCase()+MONTHS[mi].slice(1)}</h2><div class="left">⏱ Quedan ${left} días</div></div>
    <div class="deco" style="left:14px">${deco[0]}</div><div class="deco" style="right:14px">${deco[1]}</div>
    <div class="pals">${esc(P('a').emoji)}${esc(P('b').emoji)}</div></div>
    <div class="goal"><b>Entre los dos, completen ${MONTH_GOAL} misiones</b><div class="mbar"><i style="width:${Math.min(done/MONTH_GOAL*100,100)}%;${done?'min-width:26px':''}"></i><span>${done} / ${MONTH_GOAL}</span></div>
    ${done>=MONTH_GOAL?`<button class="btn pri" style="margin-top:10px" onclick="claimMonth()">🏆 Reclamar premio del mes</button>`:''}</div></div>`;
  h += `<div class="card"><div class="row"><b class="grow">MISIONES DIARIAS · ${esc(P(k).name)}</b><span class="muted small">⏱ ${hrs} h</span></div>`;
  dailyFor(k,t).forEach(m => { const v = Math.min(m.v(k,t), m.goal), key = ckey(k,t,m.id), got = S.claimed[key];
    h += misRow(m.t, v, m.goal, got, `claim('${k}','${t}','${m.id}',5)`, 5, m.id==='chia' && window.recipeById?.(100) ? `<button class="linkbtn" onclick="openRecipe(100)">Ver cómo se hace</button>` : ''); });
  h += `</div><div class="card"><b>MISIONES ESPECIALES</b><div class="small muted">Se renuevan cada lunes</div>`;
  const wk = weekStart(t);
  SPECIAL.forEach(m => { const v = Math.min(m.v(k), m.goal), got = S.claimed[ckey(k,'w'+wk,m.id)];
    h += misRow(m.t, v, m.goal, got, `claim('${k}','w${wk}','${m.id}',15)`, 15); });
  h += `</div>` + storeCard(k);
  $('#view').innerHTML = h;
};
function misRow(t, v, goal, got, fn, gems, extra=''){
  const ready = v>=goal && !got;
  return `<div class="mis"><div class="grow"><b>${esc(t)}</b>${extra}<div class="mbar"><i style="width:${Math.min(v/goal*100,100)}%;${v?'min-width:20px':''}"></i><span>${v} / ${goal}</span></div></div>
    <button class="chest ${got?'done':ready?'ready':''}" ${ready?`onclick="${fn}"`:'disabled'} title="${gems} gemas">${got?'✅':'🎁'}</button></div>`;
}
window.claim = claim;
window.claimMonth = function(){ const mo = todayISO().slice(0,7); ['a','b'].forEach(k => { const key = ckey(k,'m'+mo,'mes'); if (!S.claimed[key]){ S.claimed[key] = todayISO(); S.gems[k] += 50; } }); save(); toast('🏆 +50 💎 para cada uno'); confetti(); render(); };

/* ---- tienda de gemas ---- */
function storeCard(k){
  const o = other(k);
  return `<div class="card store"><h3>${GEM} Tienda <span class="pill" style="margin-left:auto">${S.gems[k]||0} ${GEM}</span></h3><div class="list">
    <div class="it"><div class="grow"><b>🧊 Comodín de racha</b><div class="small muted">Si un día no llegás, se usa solo y la racha sigue. Tenés ${S.freeze[k]||0}/2.</div></div><button class="btn sm pri" ${S.gems[k]>=30&&S.freeze[k]<2?'':'disabled'} onclick="buyFreeze('${k}')">30 ${GEM}</button></div>
    <div class="it"><div class="grow"><b>🎁 Regalo para ${esc(P(o).name)}</b><div class="small muted">Le suma +30 XP hoy. Ideal para empatar el duelo… o no.</div></div><button class="btn sm pri" ${S.gems[k]>=20?'':'disabled'} onclick="gift('${k}')">20 ${GEM}</button></div>
  </div></div>`;
}
window.buyFreeze = k => { if (S.gems[k]<30) return; S.gems[k]-=30; S.freeze[k]=(S.freeze[k]||0)+1; save(); toast('🧊 Comodín equipado'); render(); };
window.gift = k => { if (S.gems[k]<20) return; S.gems[k]-=20; const key = other(k)+'|'+todayISO(); S.gifts[key]=(S.gifts[key]||0)+1; save(); toast(`🎁 Regalo enviado a ${P(other(k)).name}`); confetti(); render(); };

/* ---- recetas: coincidencia más estricta (evita que "Ensalada 1000" matchee cualquier ensalada) ---- */
findRecipes = function(text, stage){
  const t = norm(text), raw = text.toLowerCase(), seen = new Map();
  const esc_ = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  RECIPES.forEach(r => { const w = norm(r.t).split(/\s+/).filter(x=>x.length>2 && !STOP.has(x)).slice(0,3);
    if (!w.length) return;
    let hit;
    if (w.length < 2 || /\d/.test(r.t)) hit = raw.includes(r.t.toLowerCase().replace(/[:.]+$/,''));
    else hit = new RegExp(w.map(x => esc_(x.slice(0, Math.max(4, x.length-1)))).join('\\w*(?:\\s+\\S+){0,2}?\\s+')).test(t);
    if (!hit) return;
    const key = norm(r.t).slice(0, 18), prev = seen.get(key);
    if (!prev || (stage && !prev.s.includes(stage) && r.s.includes(stage))) seen.set(key, r); });
  return [...seen.values()].slice(0,3);
};

/* ---- navegación: Misiones entra, Heladera pasa a Compras ---- */
TABS.splice(0, TABS.length, ['hoy','🔥','Hoy'],['plan','📅','Plan'],['misiones','🎯','Misiones'],['compras','🛒','Compras'],['logros','🏅','Logros'],['mas','☰','Más']);
if (S.tab === 'heladera'){ S.tab = 'compras'; S.shopMode = 'heladera'; }

/* ---- HOY: barra de gemas/racha, saciedad, misterio, tip personal ---- */
const _hoy = VIEWS.hoy;
VIEWS.hoy = function(){
  _hoy();
  const k = S.me, st = stats(k), v = $('#view');
  v.insertAdjacentHTML('afterbegin', `<div class="statbar"><span class="gem">${GEM} ${S.gems[k]||0}</span>
    <span class="freeze">${S.freeze[k]?'🧊×'+S.freeze[k]:''}</span>
    <button class="btn sm ghost" onclick="go('misiones')">🎯 Misiones</button>
    <span class="fire ${st.streak?'on':''}">🔥 ${st.streak}</span></div>`);
  v.querySelectorAll('.meal').forEach(el => {
    const ml = el.querySelector('.lbl')?.textContent; const l = peekL(k, viewDate); if (!ml || !(l?.meals[ml] || l?.ate?.[ml]?.length)) return;
    const f = l.feel?.[ml];
    el.querySelector('.grow').insertAdjacentHTML('beforeend', `<div class="feel"><span class="small muted">¿Cómo quedaste?</span>
      ${[['😕',1,'Con hambre'],['🙂',2,'Bien'],['😮‍💨',3,'Muy lleno']].map(([e,n,t])=>`<button title="${t}" aria-label="${t}" aria-pressed="${f===n}" class="${f===n?'on':''}" onclick="setFeel('${ml}',${n})">${e}</button>`).join('')}</div>`);
  });
  const p = P(k);
  if (p.trigger) v.insertAdjacentHTML('beforeend', `<div class="card"><h3>🧠 Tu tip</h3><div class="small">${esc(TIPS[p.trigger]||'')}</div></div>`);
  if (window.farmTeaser) v.insertAdjacentHTML('beforeend', farmTeaser(k));
};
window.setFeel = (ml, n) => { const l = L(S.me, viewDate); (l.feel ||= {})[ml] = n; save(); render(); };
const _cheer = cheer;
cheer = function(k){ L(other(k)).sent = true; _cheer(k); };
const TIPS = {
  aburrimiento:'Cuando aparezca el aburrimiento, antes de picar: un vaso de agua o un té y 10 minutos de otra cosa. Si el hambre sigue, es hambre de verdad.',
  hambre:'Si llegás con mucha hambre, adelantá la próxima comida del plan en vez de picar, y revisá que estés comiendo las grasas indicadas.',
  ver:'Dejá a la vista solo lo apto (almendras porcionadas, huevos duros) y guardá lo tentador fuera de la vista.',
  estres:'Ante el estrés, probá la respiración del plan: 10 respiraciones lentas antes de ir a la heladera.',
  emociones:'Anotá qué sentís en la comida (abajo, en "¿Cómo quedaste?"). Ver el patrón ayuda a separar hambre de emoción.'
};
function mystery(k){
  const days = new Set(allDates(k).filter(d => Object.values(peekL(k,d)?.meals||{}).some(Boolean))).size;
  if (days < 2) return `<div class="card lock"><div class="tile">🌱</div><h3 style="justify-content:center;margin-top:16px">Función misteriosa</h3><div class="muted small">Volvé mañana y tildá una comida para desbloquearla.</div></div>`;
  const pool = RECIPES.filter(r => P(k).diet==='carn' || r.veg); const r = pool[Math.abs(hash(todayISO()+k)) % pool.length];
  return `<div class="card"><h3>🎰 Receta sorpresa del día</h3><div class="row"><div class="grow"><b>${esc(r.t)}</b><div class="small muted">Desbloqueada por volver 2 días. Cambia cada día.</div></div><button class="btn sm pri" onclick="openRecipe(${r.id})">Ver</button></div></div>`;
}

/* ---- PLAN: meal prep de la semana ---- */
const _plan = VIEWS.plan;
VIEWS.plan = function(){
  _plan();
  const map = new Map(), MLN = {DESAYUNO:'desayuno', ALMUERZO:'almuerzo', MERIENDA:'merienda', 'MERIENDA/CENA':'merienda/cena', CENA:'cena'};
  ['a','b'].forEach(k => next7(k).forEach(({meals, stage, date}) => Object.entries(meals).forEach(([ml, txt]) => {
    const rs = findRecipes(txt, stage);
    const add = (id, name, r) => { const e = map.get(id) || {id, name, r, when:[]}; e.when.push({k, date, ml}); map.set(id, e); };
    if (rs.length) rs.forEach(r => add('r'+r.id, r.t, r));
    else String(txt).split(/(?<=\))\s*|[.+]\s+/).filter(s => /ver receta|\(receta\)/i.test(s)).forEach(s => {
      const n = s.replace(/\(?\s*(ver )?receta\s*\)?/ig, '').replace(/[.:,\s]+$/, '').trim(); if (n.length > 3) add('t'+norm(n), n, null); }); })));
  const list = [...map.values()].sort((x,y) => y.when.length - x.when.length || x.when[0].date.localeCompare(y.when[0].date));
  const whenTxt = e => ['a','b'].map(k => { const w = e.when.filter(x => x.k === k); if (!w.length) return '';
    return `${esc(P(k).emoji+' '+P(k).name)}: ${w.map(x => `${fmtDate(x.date).replace(/\.$/,'')} (${MLN[x.ml]||x.ml.toLowerCase()})`).join(', ')}`; }).filter(Boolean).join('<br>');
  $('#view').insertAdjacentHTML('beforeend', `<div class="card"><h3>🍳 Para cocinar esta semana</h3>
    <div class="small muted" style="margin-bottom:6px">Las preparaciones de sus menús de los próximos 7 días, según la etapa de cada uno. Las que se repiten conviene cocinarlas juntas.</div><div class="list">
    ${list.map(e=>`<div class="it"><div class="grow" ${e.r ? `onclick="openRecipe(${e.r.id})"` : ''}><b>${esc(e.name)}</b>${e.when.length>1?` <span class="pill">${e.when.length} veces</span>`:''}<div class="small muted">${whenTxt(e)}</div>${e.r ? '' : '<div class="small muted">No encontré la receta en el recetario.</div>'}</div>${e.r ? `<button class="btn sm" aria-label="Agregar ingredientes de ${esc(e.name)} a compras" onclick="addRecipeToShop(${e.r.id})">🛒</button>` : ''}</div>`).join('') || '<div class="muted small">Esta semana no hay preparaciones con receta.</div>'}
    </div><button class="btn" style="margin-top:12px;width:100%" onclick="S.shopMode='menu';go('compras')">🛒 Ver qué comprar para esta semana</button></div>`);
};
function next7(k){ const out = [], st = P(k).stage, d0 = Math.max(dayOf(k),1);
  for (let i=0;i<7;i++){ let d = d0+i, s = st; if (d > 14){ s = st + 1; d -= 14; } if (s > 6) break;
    out.push({...mealsFor(k, s, d), stage:s, day:d, date: addDays(todayISO(), Math.max(1-dayOf(k),0) + i)}); } return out; }
window.next7 = next7;

/* ---- COMPRAS: desde el menú · listas de la nutri · heladera ---- */
const ING = [
  ['🥩 Carnicería','Carne de vaca',/vaca|bife(?! de pollo)|asado|cuadril|peceto|lomo|colita|costillitas asadas/],['🥩 Carnicería','Carne picada',/picada|molida|hamburguesa(?!s? veget)|hamburguesa casera/],
  ['🥩 Carnicería','Pollo',/pollo|pechuga/],['🥩 Carnicería','Cerdo',/cerdo|costeleta|costillas de cerdo|bondiola/],['🐟 Pescadería','Pescado / merluza',/pescado|merluza/],
  ['🧀 Fiambrería y lácteos','Jamón',/jam[oó]n/],['🧀 Fiambrería y lácteos','Quesos',/queso|provoleta|mozzarella|tybo|parmesano|roquefort|brie|ricota/],
  ['🧀 Fiambrería y lácteos','Crema de leche',/crema(?! de cacao)|bulletproof|capuccino|cappuccino/],['🧀 Fiambrería y lácteos','Manteca / ghee',/manteca|ghee|bulletproof/],
  ['🧀 Fiambrería y lácteos','Yogur griego',/yogur/],['🥚 Granja','Huevos',/huevo|omelet|tortilla|budin|bud[ií]n|pan nube|pan keto|pan de lino|muffin|souffl/],
  ['🥬 Verdulería','Tomate',/tomate|cherry|napolitana|pizza/],['🥬 Verdulería','Lechuga / rúcula / hojas',/lechuga|r[uú]cula|hojas verdes|ensalada 1000/],['🥬 Verdulería','Espinaca',/espinaca/],
  ['🥬 Verdulería','Cebolla / verdeo / puerro',/cebolla|verdeo|puerro/],['🥬 Verdulería','Morrón / pimiento',/morr[oó]n|pimiento/],['🥬 Verdulería','Zapallito / zucchini',/zapallito|zucchini|zuccini|zuchini/],
  ['🥬 Verdulería','Berenjena',/berenjena/],['🥬 Verdulería','Brócoli',/br[oó]coli/],['🥬 Verdulería','Coliflor',/coliflor/],['🥬 Verdulería','Repollo',/repollo|ensalada col/],
  ['🥬 Verdulería','Palta',/palta/],['🥬 Verdulería','Pepino',/pepino/],['🥬 Verdulería','Champiñones / hongos',/champi|hongos/],['🥬 Verdulería','Limón',/lim[oó]n/],
  ['🥬 Verdulería','Jengibre y menta',/jengibre|menta/],['🥬 Verdulería','Frutas permitidas',/frutilla|ar[aá]ndano|kiwi|durazno|manzana/],
  ['🌰 Dietética','Almendras',/almendra/],['🌰 Dietética','Nueces',/nuez|nueces/],['🌰 Dietética','Chía',/ch[ií]a/],['🌰 Dietética','Harina de lino / almendras',/lino|harina de almendras|pan keto|budin|bud[ií]n|muffin/],
  ['🌰 Dietética','Coco rallado / aceite de coco',/coco|coquitos|cokitos/],['🛒 Almacén','Café',/caf[eé]|bulletproof|capuccino|cappuccino/],['🛒 Almacén','Cacao amargo',/cacao|chocolat|brownie/],
  ['🛒 Almacén','Aceitunas',/aceituna/],['🛒 Almacén','Mayonesa',/mayonesa/],['🛒 Almacén','Gelatina light',/gelatina/],['🛒 Almacén','Atún',/at[uú]n/],['🛒 Almacén','Tofu',/tofu/],['🛒 Almacén','Aceite de oliva',/oliva/],
];
function menuList(ks){
  const res = new Map();
  ks.forEach(k => next7(k).forEach(({meals}) => Object.values(meals).forEach(txt => { const t = norm(txt).replace(/\s+/g,' '); const raw = txt.toLowerCase();
    ING.forEach(([sec,name,re]) => { if (re.test(raw) || re.test(t)){ const e = res.get(name) || {sec,name,n:0,who:new Set()}; e.n++; e.who.add(k); res.set(name,e); } }); })));
  return [...res.values()];
}
const _compras = VIEWS.compras, _heladera = VIEWS.heladera;
VIEWS.compras = function(){
  const m = S.shopMode;
  if (m === 'nutri') _compras(); else if (m === 'heladera') _heladera(); else menuShop();
  $('#view').insertAdjacentHTML('afterbegin', `<div class="seg" style="margin:4px 0 6px">${[['menu','🍽️ Desde el menú'],['nutri','📋 Listas de la nutri'],['heladera','🧊 Heladera']].map(([id,t])=>`<button class="${m===id?'on':''}" onclick="S.shopMode='${id}';save();render()">${t}</button>`).join('')}</div>`);
};
function menuShop(){
  const ks = shopFor==='both' ? ['a','b'] : [shopFor];
  const items = sqWeek(ks); const fr = S.fridge.map(f => norm(f.name));
  const inFridge = n => fr.some(f => norm(n).split(/[ \/]/).some(w => w.length>3 && f.includes(w)));
  const ORDER = ['🥩 Carnicería','🐟 Pescadería','🧀 Fiambrería y lácteos','🥚 Granja','🥬 Verdulería','🌰 Dietética','🛒 Almacén'];
  const bySec = {}; ORDER.forEach(s => bySec[s] = []); items.forEach(i => (bySec[i.sec] ||= []).push(i)); Object.keys(bySec).forEach(s => { if (!bySec[s].length) delete bySec[s]; });
  let total = 0, done = 0;
  let h = `<div class="seg">${[['both','👫 Los dos'],['a',P('a').emoji+' '+P('a').name],['b',P('b').emoji+' '+P('b').name]].map(([id,t])=>`<button class="${shopFor===id?'on':''}" onclick="shopFor='${id}';render()">${esc(t)}</button>`).join('')}</div>
    <div class="card small muted">Cantidades sumadas de los menús y recetas de los próximos 7 días${ks.length>1?' de los dos':''}. "≈" es estimado: el menú no dice cuánto. "Lo tengo" lo saca de la lista.</div>`;
  Object.entries(bySec).forEach(([sec, list]) => {
    h += `<div class="card"><h3>${esc(sec)}</h3><div class="list">`;
    list.sort((x,y)=>y.n-x.n).forEach(i => { const id = 'm:'+i.name, on = S.shop.checked[id], have = S.pantry[i.name] || inFridge(i.name);
      if (!have){ total++; if (on) done++; }
      h += `<div class="it ${on||have?'done':''}"><button class="chk ${on?'on':''}" role="checkbox" aria-checked="${on}" aria-label="${esc(i.name)} en el carrito" onclick="toggleShop('${esc(id)}','${esc(i.name)}')">${on?'✓':''}</button>
        <div class="grow"><b>${esc(i.name)}</b><div class="small" style="font-variant-numeric:tabular-nums">${esc(sqBuy(i))}</div><div class="small muted">${i.n} ${i.n>1?'comidas':'comida'}${have?' · en casa':''}</div></div>
        ${shopFor==='both'&&i.who.size===1?`<span class="pill ${P([...i.who][0]).diet}">${esc(P([...i.who][0]).emoji)}</span>`:''}
        <button class="btn sm ghost" onclick="togglePantry('${esc(i.name)}')">${S.pantry[i.name]?'↩︎':'Lo tengo'}</button></div>`; });
    h += `</div></div>`; });
  h = `<div class="card"><div class="row"><div class="grow"><b>${done}/${total}</b> en el carrito<div class="bar" style="margin-top:6px"><i style="width:${total?done/total*100:0}%"></i></div></div><button class="btn sm" onclick="resetShop()">Nueva compra</button></div></div>` + h;
  $('#view').innerHTML = h;
}
window.togglePantry = n => { S.pantry[n] = !S.pantry[n]; save(); render(); };

/* ---- LOGROS: calendario del mes + predicción ---- */
const _logros = VIEWS.logros;
VIEWS.logros = function(){
  _logros();
  const t = todayISO(), y = +t.slice(0,4), mi = +t.slice(5,7)-1, first = new Date(y,mi,1), days = new Date(y,mi+1,0).getDate(), pad = (first.getDay()+6)%7;
  let cal = ['L','M','M','J','V','S','D'].map(d=>`<b>${d}</b>`).join('') + '<i style="visibility:hidden"></i>'.repeat(pad);
  for (let d=1; d<=days; d++){ const iso = `${y}-${String(mi+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    cal += `<i class="${iso===t?'today':''}">${d}<u>${['a','b'].map(k=>`<s style="background:${ok(k,iso)?(S.frozen[k]?.[iso]?'var(--blue)':`var(--${P(k).diet})`):'transparent'}"></s>`).join('')}</u></i>`; }
  const pred = predict(S.me);
  $('#view').insertAdjacentHTML('afterbegin', `<div class="card"><h3>📆 ${MONTHS[mi][0].toUpperCase()+MONTHS[mi].slice(1)} ${y}</h3><div class="cal">${cal}</div>
    <div class="small muted" style="margin-top:8px">Puntito de color = día cumplido (🐻/🐼). Azul = salvado con comodín.</div></div>
    ${pred?`<div class="card"><h3>🔮 Predicción de ${esc(P(S.me).name)}</h3><div class="serif" style="font-size:22px">${pred.kg} kg para el ${pred.date}</div><div class="small muted">${pred.how} Es una estimación, no una promesa: cada cuerpo responde distinto.</div></div>`:''}`);
};
function predict(k){
  const p = P(k), w = S.weights[k]||[]; if (!p.goalKg || !w.length) return null;
  const cur = w[w.length-1].kg; if (cur <= p.goalKg) return {kg:p.goalKg, date:'hoy 🎉', how:'¡Ya llegaste a tu meta!'};
  let rate = 0.5, how = 'Calculado a 0,5 kg por semana, un ritmo sostenible.';
  if (w.length >= 3){ const days = diffDays(w[w.length-1].d, w[0].d); const lost = w[0].kg - cur;
    if (days >= 14 && lost > 0){ rate = Math.min(Math.max(lost/days*7, 0.2), 1); how = `Según tu ritmo real (${rate.toFixed(2).replace('.',',')} kg/semana).`; } }
  const weeks = (cur - p.goalKg)/rate; const d = addDays(todayISO(), Math.ceil(weeks*7));
  return {kg:p.goalKg, date:new Date(d+'T12:00:00').toLocaleDateString('es-AR',{day:'numeric',month:'long'}), how};
}

/* ---- MÁS → Perfiles: tema y repetir cuestionario ---- */
const _perfil = morePerfil;
morePerfil = function(){
  return `<div class="card"><h3>🎨 Apariencia</h3><div class="seg"><button class="${S.theme==='light'?'on':''}" onclick="setTheme('light')">☀️ Claro</button><button class="${S.theme==='dark'?'on':''}" onclick="setTheme('dark')">🌙 Oscuro</button></div></div>`
    + _perfil() + `<div class="card"><button class="btn" onclick="startOnb('${S.me}')">📝 Repetir cuestionario de ${esc(P(S.me).name)}</button></div>`;
};
window.setTheme = t => { S.theme = t; paintTheme(); save(); render(); };

/* ---- ONBOARDING por secciones ---- */
let ob = null;
const SECS = ['Tu perfil','Tu cuerpo','Tus hábitos','Listo'];
function steps(k){ const p = P(k); return [
  {sec:0, q:'¿Quién sos?', type:'pick', key:'who', opts:[['a',P('a').emoji+' '+P('a').name],['b',P('b').emoji+' '+P('b').name]], skip:true},
  {sec:0, q:'¿Cómo te llamamos?', type:'text', key:'name', val:()=>p.name},
  {sec:0, q:'¿Qué dieta seguís?', type:'pick', key:'diet', opts:[['carn','🥩 Keto carnívora'],['veg','🥑 Keto vegetariana']], val:()=>p.diet},
  {sec:0, q:'¿En qué etapa del plan estás?', type:'pick', key:'stage', opts:[1,2,3,4,5,6].map(n=>[n,'Etapa '+n]), val:()=>p.stage},
  {sec:0, q:'¿Qué día empezaste (o empezás) esta etapa?', type:'date', key:'start', val:()=>p.start},
  {sec:1, q:'¿Cuánto medís?', type:'num', key:'height', unit:'cm', val:()=>p.height||''},
  {sec:1, q:'¿Cuánto pesás hoy?', type:'num', key:'kg', unit:'kg', val:()=>(S.weights[k]||[]).slice(-1)[0]?.kg||'', after:'bmi'},
  {sec:1, q:'¿Cuál sería tu peso ideal?', type:'num', key:'goalKg', unit:'kg', val:()=>p.goalKg||'', after:'goal'},
  {sec:2, q:'¿Qué comida te cuesta más?', type:'pick', key:'hard', opts:[['DESAYUNO','Desayuno'],['ALMUERZO','Almuerzo'],['MERIENDA','Merienda'],['CENA','Cena']], val:()=>p.hard},
  {sec:2, q:'¿Qué te hace querer picar entre horas?', type:'pick', key:'trigger', opts:[['aburrimiento','Aburrimiento'],['hambre','Hambre'],['ver','Ver comida'],['estres','Estrés'],['emociones','Emociones fuertes']], val:()=>p.trigger},
  {sec:2, q:'¿Qué te motiva?', type:'pick', key:'motiv', opts:[['salud','Sentirme mejor y con energía'],['peso','Bajar de peso'],['forma','Estar en forma'],['dupla','Acompañar a mi dupla']], val:()=>p.motiv},
  {sec:3, type:'notif'}, {sec:3, type:'ready'},
]; }
window.startOnb = function(k){ ob = {k, i: deviceOwner() ? 1 : 0, ans:{}}; drawOnb(); };
function drawOnb(){
  const k = ob.k, st = steps(k), s = st[ob.i], p = P(k);
  let el = $('#ob'); if (!el){ el = document.createElement('div'); el.id='ob'; el.className='ob'; document.body.appendChild(el); }
  const secIdx = s.sec; const inSec = st.filter(x=>x.sec===secIdx), pos = inSec.indexOf(s);
  const prog = SECS.map((_,i)=>`<i><b style="width:${i<secIdx?100:i===secIdx?(pos+1)/inSec.length*100:0}%"></b></i>`).join('');
  const val = ob.ans[s.key] ?? (s.val ? s.val() : undefined);
  let body = '', can = true;
  if (s.type==='pick'){ body = s.opts.map(([v,t])=>`<button class="opt ${String(val)===String(v)?'on':''}" onclick="obSet('${s.key}','${v}',true)">${esc(t)}</button>`).join(''); can = val!==undefined && val!==''; }
  else if (s.type==='text'||s.type==='num'||s.type==='date'){
    body = `<input class="big-in" style="width:100%" id="obIn" type="${s.type==='num'?'number':s.type}" ${s.type==='num'?'step="0.1" inputmode="decimal"':''} value="${esc(val??'')}" oninput="obSet('${s.key}',this.value)">${s.unit?`<div class="muted" style="text-align:center;margin-top:6px">${s.unit}</div>`:''}`;
    body += `<div id="obAfter">${afterNote(s.after, k)}</div>`; can = String(val??'').trim()!=='';
  }
  else if (s.type==='notif'){ body = `<div class="hero-ill">🔔</div><h1 style="text-align:center">Los que activan los recordatorios cumplen más días</h1><p class="lead" style="text-align:center">Te avisamos del agua, los electrolitos y la chía. En iPhone conviene además exportarlos al calendario (Más → Recordatorios).</p>`; }
  else if (s.type==='ready'){ const pr = predict(k);
    body = `<div class="hero-ill">${esc(p.emoji)}</div><h1 style="text-align:center">¡Listo, ${esc(p.name)}!</h1><p class="lead" style="text-align:center">Etapa ${p.stage} · ${p.diet==='veg'?'vegetariana':'carnívora'} · día ${Math.min(Math.max(dayOf(k),1),14)} de 14</p>
      ${pr?`<div class="note"><b>🔮 ${pr.kg} kg para el ${pr.date}</b><span class="small muted">${pr.how}</span></div>`:''}
      <div class="note"><b>🎯 Tus misiones te esperan</b><span class="small muted">Cada día hay 3 misiones con cofre de gemas. Con gemas comprás comodines de racha y regalos para tu dupla.</span></div>`; }
  el.innerHTML = `<div class="in"><div><span class="tag">${SECS[secIdx]}</span></div><div class="prog">${prog}</div>
    ${s.q?`<h1>${esc(s.q)}</h1>`:''}${body}
    <div class="foot">${ob.i>0?`<button class="back" onclick="obNav(-1)">←</button>`:''}
    ${s.type==='notif'?`<button class="go" style="background:var(--bg2);color:var(--ink)" onclick="obNav(1)">Ahora no</button><button class="go" onclick="askNotif();obNav(1)">Habilitar</button>`
      : s.type==='ready'?`<button class="go" onclick="obFinish()">Empezar</button>` : `<button class="go" id="obGo" ${can?'':'disabled'} onclick="obNav(1)">Siguiente</button>`}</div></div>`;
  const inp = $('#obIn'); if (inp){ inp.focus(); }
}
function afterNote(type, k){
  const p = P(k), h = +(ob.ans.height ?? p.height), kg = +(ob.ans.kg ?? (S.weights[k]||[]).slice(-1)[0]?.kg), g = +(ob.ans.goalKg ?? p.goalKg);
  if (type==='bmi' && h && kg){ const bmi = kg/((h/100)**2); const pos = Math.min(Math.max((bmi-12)/(40-12),0),1)*100;
    const lab = bmi<18.5?'Bajo peso':bmi<25?'Saludable':bmi<30?'Sobrepeso':'Obesidad';
    return `<div class="bmi"><i style="left:${pos}%"></i></div><div class="row small muted"><span class="grow">IMC ${bmi.toFixed(1).replace('.',',')}</span><b>${lab}</b></div>`; }
  if (type==='goal' && kg && g){ const pct = (kg-g)/kg*100;
    const [t,d] = pct<=0 ? ['Mantener','Objetivo de mantenimiento: el plan te ayuda a sostenerlo.'] : pct<=10 ? ['Realista','Un objetivo seguro y alcanzable, con beneficios notables para la salud.'] : pct<=20 ? ['Ambicioso','Se puede, con paciencia. Vamos por etapas.'] : ['Muy exigente','Conviene charlarlo con la nutricionista y fijar metas intermedias.'];
    return `<div class="note"><b>${pct>0?`Pérdida de peso: ${pct.toFixed(0)}% · `:''}${t}</b><span class="small muted">${d}</span></div>`; }
  return '';
}
window.obSet = function(key, v, advance){
  ob.ans[key] = v;
  if (key==='who'){ ob.k = v; S.me = v; }
  const btn = $('#obGo'); if (btn) btn.disabled = String(v).trim()==='';
  const af = $('#obAfter'); const s = steps(ob.k)[ob.i]; if (af && s.after) af.innerHTML = afterNote(s.after, ob.k);
  if (advance){ drawOnb(); setTimeout(()=>obNav(1), 180); }
};
window.obNav = function(d){
  const st = steps(ob.k); const s = st[ob.i];
  if (d>0 && s.key && ob.ans[s.key]!==undefined) applyAns(s.key, ob.ans[s.key]);
  ob.i = Math.min(Math.max(ob.i+d, 0), st.length-1); drawOnb();
};
function applyAns(key, v){
  const k = ob.k, p = P(k);
  if (key==='name') p.name = v.trim() || p.name;
  else if (key==='diet') p.diet = v;
  else if (key==='stage') p.stage = +v;
  else if (key==='start') p.start = v;
  else if (key==='height') p.height = +v;
  else if (key==='goalKg') p.goalKg = +v;
  else if (key==='kg'){ const w = S.weights[k] ||= []; const t = todayISO(); const e = w.find(x=>x.d===t); if (e) e.kg = +v; else w.push({d:t, kg:+v}); w.sort((a,b)=>a.d.localeCompare(b.d)); }
  else if (['hard','trigger','motiv'].includes(key)) p[key] = v;
  if (key==='hard' && !S.rem.some(r=>r.hard===k)) S.rem.push({id:uid(), t:`${p.name}: ojo con ${v.toLowerCase()}, seguí el plan`, h:{DESAYUNO:'08:30',ALMUERZO:'12:30',MERIENDA:'16:30',CENA:'20:00'}[v], on:true, hard:k});
  save();
}
window.obFinish = function(){ try { localStorage.setItem('ketoduo_dev', ob.k); } catch(e){} S.me = ob.k; S.onb[ob.k] = todayISO(); save(); $('#ob')?.remove();
  const o = other(ob.k); ob = null; render(); confetti();
  /* cada uno arma su perfil desde su propio celular */ };

/* ---- arranque ---- */
// celulares que ya habían hecho el onboarding antes de la sincronización
if (!deviceOwner()){ const done = ['a','b'].filter(k => S.onb[k]); if (done.length === 1) try { localStorage.setItem('ketoduo_dev', done[0]); } catch(e){} }
(deviceOwner() ? [deviceOwner()] : ['a','b']).forEach(autoFreeze); // cada celular cuida solo su racha
render();
if (!deviceOwner()) startOnb(S.me);
})();
