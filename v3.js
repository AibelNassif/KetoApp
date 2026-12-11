/* ===== KetoDuo v3: la Granja =====
   Granja pixel art compartida. Los caballos crecen con los días cumplidos (potrillo → joven → adulto),
   pastan de día y duermen en el establo de noche. Todo se mejora con gemas en el Mercado. */
(function(){
if (!window.KETO_DATA) return;
const W = 144, H = 120;

/* ---------- estado ---------- */
S.farm ??= {created: todayISO(), horses: [{id:'h1', name:'Canela', coat:'alazan', born: todayISO()}], own: {water:1, food:1, stable:1}};
S.misTab ??= 'mis';
let farmView = 'farm', mktCat = 'Caballos', forceNight = null, raf = 0;

/* ---------- pelajes ---------- */
const COATS = {
  alazan:   {n:'Alazán',   b:'#b8673a', s:'#8f4b28', m:'#f3d08f', h:'#4d2816'},
  tordillo: {n:'Tordillo', b:'#e2e6ee', s:'#b4bac8', m:'#5c6174', h:'#43475a', dap:'#c9cfdb'},
  moro:     {n:'Moro',     b:'#4a4860', s:'#34334a', m:'#1e1d2a', h:'#141320', sock:'#ece9f3'},
  bayo:     {n:'Bayo',     b:'#ebc77f', s:'#c9a058', m:'#7c4b28', h:'#56331d'},
  overo:    {n:'Overo',    b:'#93502e', s:'#743c21', m:'#2f1d15', h:'#20140e', spot:'#f5f0e6'},
};
const NAMES = ['Luna','Tormenta','Pampa','Bombón','Estrella','Trueno','Mora','Chispa'];
const STAGES = [
  {n:'Potrillo', min:0,  bw:7,  bh:3, L:5, hw:3, nw:1},
  {n:'Joven',    min:5,  bw:9,  bh:4, L:5, hw:4, nw:2},
  {n:'Adulto',   min:14, bw:12, bh:5, L:6, hw:5, nw:2},
];
const careCache = {};
function careDays(h){
  const key = h.id + todayISO(); if (careCache[key] != null) return careCache[key];
  let n = 0, d = h.born; const t = todayISO();
  while (d <= t){ if (dayScore('a',d).pct >= 70 || dayScore('b',d).pct >= 70 || S.frozen?.a?.[d] || S.frozen?.b?.[d]) n++; d = addDays(d,1); }
  return careCache[key] = n;
}
function stageOf(h){ const c = careDays(h); let i = 0; STAGES.forEach((s,j) => { if (c >= s.min) i = j; }); return {i, c, s:STAGES[i], next:STAGES[i+1]}; }

/* ---------- sprite del caballo (generado en píxeles, mirando a la derecha) ---------- */
function horsePixels(st, coat, frame, graze){
  const {bw, bh, L, hw, nw} = st, P = [], put = (x,y,c) => P.push([x,y,c]);
  const bx = 2, by = -L - bh;
  for (let x=0; x<bw; x++) for (let y=0; y<bh; y++){
    if ((x===0||x===bw-1) && y===0) continue;                       // esquinas redondeadas
    let c = y===bh-1 ? coat.s : coat.b;
    if (coat.spot && (((x*5+y*3)%7===0) || (x>=bw/2-1 && x<=bw/2 && y<bh-1))) c = coat.spot;
    if (coat.dap && (x+y*2)%4===0 && y<bh-1) c = coat.dap;
    put(bx+x, by+y, c);
  }
  const legs = bw > 8 ? [bx, bx+2, bx+bw-3, bx+bw-1] : [bx, bx+1, bx+bw-2, bx+bw-1];
  legs.forEach((lx,i) => { const sw = frame ? (i%2 ? 1 : -1) : 0;
    for (let y=0; y<L; y++){ const low = y >= L-2;
      const c = y===L-1 ? coat.h : (coat.sock && low ? coat.sock : (i===1||i===2 ? coat.s : coat.b));
      put(lx + (low ? sw : 0), -L+y, c); } });
  put(bx-1, by, coat.m); put(bx-1, by+1, coat.m); put(bx-2, by+2, coat.m); if (bh>3) put(bx-2, by+3, coat.m);   // cola
  const fx = bx + bw - 1;
  if (!graze){
    const nh = bh;
    for (let i=1; i<=nh; i++){ const nx = fx + ((i+1)>>1); put(nx, by-i+1, coat.b); if (nw > 1) put(nx-1, by-i+1, coat.b); put(nx-nw, by-i+1, coat.m); }
    const hx = fx + ((nh+1)>>1), hy = by - nh;
    for (let x=0; x<hw; x++){ put(hx+x, hy, coat.b); put(hx+x, hy+1, x>=hw-1 ? coat.s : coat.b); }
    if (hw > 4) put(hx+hw-1, hy+1, '#2a1d16');
    put(hx, hy-1, coat.s); if (nw > 1) put(hx+1, hy-1, coat.s); put(hx+1, hy, '#1b1410'); put(hx-1, hy, coat.m); put(hx-1, hy+1, coat.m);
  } else {
    let nx = fx + 1, ny = by;
    while (ny < -2){ put(nx, ny, coat.b); if (nw > 1) put(nx-1, ny, coat.m); ny++; if ((ny-by)%2===0) nx++; }
    const hx = nx + (frame ? 1 : 0);
    for (let x=0; x<hw; x++){ put(hx+x-1, -2, coat.b); put(hx+x-1, -1, x>=hw-1 ? coat.s : coat.b); }
    put(hx-1, -3, coat.s); put(hx, -2, '#1b1410');
  }
  return P;
}
function drawHorse(ctx, x, y, h, frame, flip, graze){
  const st = stageOf(h).s, coat = COATS[h.coat] || COATS.alazan;
  const cx = 2 + st.bw/2;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(Math.round(x-st.bw/2-1), Math.round(y), st.bw+3, 1);
  horsePixels(st, coat, frame, graze).forEach(([lx,ly,c]) => {
    ctx.fillStyle = c; ctx.fillRect(Math.round(x + (flip ? -(lx-cx) : (lx-cx))), Math.round(y + ly), 1, 1); });
}

/* ---------- utilidades de dibujo ---------- */
function rng(seed){ let s = seed >>> 0; return () => (s = (s*1664525 + 1013904223) >>> 0) / 4294967296; }
const R = (c,x,y,w,h,col) => { c.fillStyle = col; c.fillRect(x,y,w,h); };
function ellipse(c, cx, cy, rx, ry, col){ c.fillStyle = col;
  for (let y=-ry; y<=ry; y++){ const w = Math.round(rx*Math.sqrt(1-(y*y)/(ry*ry))); c.fillRect(cx-w, cy+y, w*2+1, 1); } }
const own = id => S.farm.own[id];

/* ---------- capa fija: pasto, estructuras y decoraciones ---------- */
let bg = null;
function buildBg(){
  bg = document.createElement('canvas'); bg.width = W; bg.height = H; const c = bg.getContext('2d');
  R(c,0,0,W,H,'#79c25a'); const r = rng(42);
  for (let i=0;i<520;i++){ const x=r()*W|0, y=r()*H|0; R(c,x,y,1,1, r()<.5?'#6ab14d':'#8bd06a'); }
  for (let i=0;i<70;i++){ const x=r()*W|0, y=r()*H|0; R(c,x,y,1,2,'#5fa544'); R(c,x+1,y+1,1,1,'#5fa544'); }
  if (own('arena')) { ellipse(c,80,90,20,9,'#e3c98f'); ellipse(c,80,90,18,7,'#ecd6a3'); for(let i=0;i<30;i++) R(c,62+r()*36|0,84+r()*12|0,1,1,'#d6b878'); }
  if (own('pond')) { ellipse(c,20,100,13,6,'#3d7fbf'); ellipse(c,20,100,11,4,'#5aa3dd'); R(c,14,98,4,1,'#bfe4fb'); R(c,24,101,3,1,'#bfe4fb'); }
  if (own('flowers')) { const f = rng(7); for (let i=0;i<26;i++){ const x=8+f()*128|0, y=50+f()*64|0; const col=['#f4d35e','#f28fad','#ffffff','#b58cf0'][i%4]; R(c,x,y,1,1,col); R(c,x,y+1,1,1,'#4f9a3a'); } }
  if (own('fence')) { for (let x=1;x<W-1;x+=5){ R(c,x,1,2,4,'#8a5a32'); R(c,x,H-5,2,4,'#8a5a32'); } R(c,0,2,W,1,'#a8713f'); R(c,0,H-3,W,1,'#a8713f');
    for (let y=1;y<H-1;y+=5){ R(c,1,y,2,3,'#8a5a32'); R(c,W-3,y,2,3,'#8a5a32'); } R(c,1,0,1,H,'#a8713f'); R(c,W-2,0,1,H,'#a8713f'); }
  if (own('trees')) [[128,10],[8,62],[132,62],[60,8]].forEach(([x,y]) => { R(c,x-1,y+5,3,5,'#6b4426'); ellipse(c,x,y,6,5,'#3f8f3a'); ellipse(c,x-1,y-1,4,3,'#57a84a'); R(c,x-3,y-3,2,1,'#7cc465'); });
  drawStable(c); drawWater(c,0); drawFood(c,0);
  if (own('jump')) { R(c,52,60,1,7,'#f2f2f2'); R(c,66,60,1,7,'#f2f2f2'); for (let x=52;x<=66;x++) R(c,x,62,1,1, (x>>1)%2?'#e04f4f':'#ffffff'); R(c,52,67,1,1,'#555'); R(c,66,67,1,1,'#555'); }
  if (own('lamp')) { R(c,40,22,1,12,'#333a44'); R(c,39,20,3,3,'#f6d36b'); R(c,39,19,3,1,'#333a44'); }
}
function drawStable(c){
  const lv = own('stable');
  if (lv === 1){ // refugio chico
    R(c,8,14,22,14,'#a8713f'); for (let x=8;x<30;x+=3) R(c,x,14,1,14,'#8e5d33');
    for (let i=0;i<8;i++) R(c,6+i,13-i,26-i*2,1,'#7a4a2a'); R(c,6,13,26,1,'#5c371f');
    R(c,16,19,6,9,'#3a2416'); R(c,16,19,6,1,'#5c371f');
  } else if (lv === 2){ // establo de madera
    R(c,6,12,32,18,'#b47a45'); for (let x=6;x<38;x+=3) R(c,x,12,1,18,'#99653a');
    for (let i=0;i<9;i++) R(c,4+i*1,11-i,36-i*2,1, i%2?'#6e4327':'#7d4d2d');
    R(c,10,19,7,11,'#3a2416'); R(c,24,19,7,11,'#3a2416'); R(c,10,19,7,1,'#e8d8b8'); R(c,24,19,7,1,'#e8d8b8');
    R(c,19,14,3,3,'#3a2416'); R(c,20,15,1,1,'#f6d36b');
  } else { // granero rojo
    R(c,4,12,40,22,'#c2413b'); for (let x=4;x<44;x+=3) R(c,x,12,1,22,'#a83631');
    for (let i=0;i<11;i++) R(c,2+i,11-i,44-i*2,1, i%2?'#3d4b63':'#4a5a76');
    R(c,15,20,18,14,'#efe6d4'); R(c,16,21,16,13,'#9b2f2a');
    for (let k=0;k<12;k++){ R(c,16+k*16/12|0,21+k|0,1,1,'#efe6d4'); R(c,31-(k*16/12|0),21+k|0,1,1,'#efe6d4'); }
    R(c,21,5,6,4,'#efe6d4'); R(c,22,6,4,2,'#3a2416');
  }
  if (own('vane')){ const top = lv===3 ? 0 : lv===2 ? 2 : 5; const x = lv===3 ? 24 : lv===2 ? 21 : 19;
    R(c,x,top+1,1,4,'#333a44'); R(c,x-2,top+1,5,1,'#333a44'); R(c,x-1,top,3,1,'#f0b429'); }
}
const WX = 108, WY = 30, FX = 108, FY = 44;
function drawWater(c, lvl){
  const lv = own('water');
  if (lv === 1){ R(c,WX,WY,4,5,'#8b929e'); R(c,WX,WY,4,1,'#b4bac4'); if (lvl>0) R(c,WX+1,WY+1,2,1,'#5aa3dd'); }
  else if (lv === 2){ R(c,WX-4,WY,14,5,'#8e5d33'); R(c,WX-3,WY+1,12,2,'#3a2416'); R(c,WX-3,WY+1,Math.round(12*lvl),2,'#5aa3dd'); R(c,WX-4,WY+5,1,1,'#5c371f'); R(c,WX+9,WY+5,1,1,'#5c371f'); }
  else { R(c,WX-5,WY,16,6,'#9aa1ab'); R(c,WX-4,WY+1,14,3,'#2e3d52'); R(c,WX-4,WY+1,Math.round(14*lvl),3,'#5aa3dd'); R(c,WX+11,WY-6,2,9,'#5c6470'); R(c,WX+8,WY-6,4,1,'#5c6470'); if (lvl>0) R(c,WX+8,WY-5,1,2,'#9fd3f5'); }
}
function drawFood(c, lvl){
  const lv = own('food'), hay = '#e9c64f', dk = '#c9a33a';
  if (lv === 1){ const n = Math.round(6*lvl); if (n){ R(c,FX,FY+2,n,2,hay); R(c,FX+1,FY+1,Math.max(n-2,1),1,dk); } else R(c,FX,FY+3,6,1,'#9c8a4a'); }
  else if (lv === 2){ R(c,FX-3,FY,12,6,'#8e5d33'); R(c,FX-2,FY+1,10,3,'#3a2416'); R(c,FX-2,FY+1,Math.round(10*lvl),3,hay); }
  else { R(c,FX-4,FY,14,6,'#8e5d33'); R(c,FX-3,FY+1,12,3,'#3a2416'); R(c,FX-3,FY+1,Math.round(12*lvl),3,hay);
    R(c,FX+12,FY-2,8,6,hay); R(c,FX+12,FY-2,8,1,dk); R(c,FX+12,FY+1,8,1,dk); R(c,FX+15,FY-2,1,6,'#b0582f'); }
}

/* ---------- niveles de agua y comida = lo que cumplieron hoy los dos ---------- */
function levels(){ const t = todayISO(); let w = 0, f = 0;
  ['a','b'].forEach(k => { const l = peekL(k,t); w += Math.min((l?.water||0)/WATER_GOAL, 1);
    const s = dayScore(k,t); f += s.mealN ? (s.mealsDone||0)/s.mealN : 0; });
  return {w: w/2, f: f/2}; }
function isNight(){ if (forceNight != null) return forceNight; const h = new Date().getHours(); return h >= 20 || h < 7; }
function dusk(){ const h = new Date().getHours(); return forceNight==null && (h === 19 || h === 7); }

/* ---------- animación ---------- */
const actors = {}; let hearts = [], chickens = null;
function actor(h){
  if (!actors[h.id]){ const r = Math.random; actors[h.id] = {x: 40 + r()*80, y: 60 + r()*45, tx:0, ty:0, mode:'graze', t: 1 + r()*3, flip: r()<.5, f:0, ft:0}; }
  return actors[h.id];
}
function pickTarget(a){
  const r = Math.random(), lv = levels();
  if (r < .15 && lv.w > 0){ a.tx = WX - 4 + Math.random()*4; a.ty = WY + 12; }
  else if (r < .3 && lv.f > 0){ a.tx = FX - 2 + Math.random()*4; a.ty = FY + 12; }
  else { a.tx = 14 + Math.random()*116; a.ty = 54 + Math.random()*58; }
}
function step(dt){
  S.farm.horses.forEach(h => { const a = actor(h); a.t -= dt; a.ft += dt;
    if (a.mode === 'walk'){
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx,dy), sp = 7 + stageOf(h).i*1.5;
      if (d < 1){ a.mode = Math.random() < .7 ? 'graze' : 'idle'; a.t = 2 + Math.random()*5; }
      else { a.x += dx/d*sp*dt; a.y += dy/d*sp*dt; a.flip = dx < 0; if (a.ft > .22){ a.f ^= 1; a.ft = 0; } }
    } else {
      if (a.mode === 'graze' && a.ft > .5){ a.f ^= 1; a.ft = 0; }
      if (a.t <= 0){ pickTarget(a); a.mode = 'walk'; a.f = 0; }
    } });
  if (own('chickens')){ chickens ??= [0,1,2].map(i => ({x:50+i*8, y:46+i*3, t:Math.random()*2, vx:0, vy:0}));
    chickens.forEach(k => { k.t -= dt; if (k.t <= 0){ k.vx = (Math.random()-.5)*8; k.vy = (Math.random()-.5)*5; k.t = .6 + Math.random()*2; }
      k.x = Math.min(Math.max(k.x + k.vx*dt, 46), 96); k.y = Math.min(Math.max(k.y + k.vy*dt, 40), 58); }); }
  hearts = hearts.filter(hh => (hh.t -= dt) > 0);
}
let zt = 0;
function draw(ctx){
  const lv = levels(), night = isNight();
  ctx.drawImage(bg, 0, 0); drawWater(ctx, lv.w); drawFood(ctx, lv.f);
  if (!night){
    if (own('ball')) { R(ctx,95,99,3,3,'#e04f4f'); R(ctx,95,99,1,1,'#fff'); }
    if (chickens) chickens.forEach(k => { R(ctx,k.x|0,k.y|0,3,2,'#ffffff'); R(ctx,(k.x|0)+2,(k.y|0)-1,1,1,'#ffffff'); R(ctx,(k.x|0)+3,(k.y|0)-1,1,1,'#f0a030'); R(ctx,(k.x|0)+2,(k.y|0)-2,1,1,'#e04040'); });
    S.farm.horses.map(h => [h, actor(h)]).sort((p,q) => p[1].y - q[1].y)
      .forEach(([h,a]) => drawHorse(ctx, a.x, a.y, h, a.f, a.flip, a.mode === 'graze'));
    hearts.forEach(hh => { const y = hh.y - (1.2 - hh.t)*8; ctx.fillStyle = '#ff5d7a';
      [[0,0],[2,0],[-1,1],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[1,3]].forEach(([x,yy]) => ctx.fillRect((hh.x|0)+x-1, (y|0)+yy, 1, 1)); });
  }
  if (dusk()){ ctx.fillStyle = 'rgba(255,140,60,.16)'; ctx.fillRect(0,0,W,H); }
  if (night){
    ctx.fillStyle = 'rgba(14,20,58,.58)'; ctx.fillRect(0,0,W,H);
    const s = rng(9); for (let i=0;i<18;i++){ ctx.fillStyle = s() < .5 ? '#ffffff' : '#cfd8ff'; ctx.fillRect(s()*W|0, s()*H|0, 1, 1); }
    const sl = own('stable'), win = sl===1 ? [18,21] : sl===2 ? [20,15] : [23,7];
    ctx.fillStyle = '#ffd86b'; ctx.fillRect(win[0], win[1], 2, 2);
    if (own('lamp')){ for (let r=7;r>0;r-=2){ ctx.fillStyle = `rgba(255,220,120,${.05+(7-r)*.02})`; ellipse(ctx,40,21,r,r,ctx.fillStyle); } R(ctx,39,20,3,3,'#ffe28a'); }
    zt += 1/60; const zx = sl===1 ? 24 : sl===2 ? 30 : 36, zy = sl===3 ? 2 : 6;
    [0,1,2].forEach(i => { const ph = (zt*0.5 + i/3) % 1, sz = 3 + i; const x = zx + i*4 + Math.sin(ph*6)*1.5, y = zy + 10 - ph*12;
      ctx.fillStyle = `rgba(255,255,255,${1-ph})`; zGlyph(ctx, x|0, y|0, sz); });
  }
}
function zGlyph(c, x, y, s){ c.fillRect(x, y, s, 1); c.fillRect(x, y+s-1, s, 1); for (let i=1;i<s-1;i++) c.fillRect(x+s-1-i, y+i, 1, 1); }
function startFarm(){
  cancelAnimationFrame(raf); const cv = document.getElementById('farmCv'); if (!cv) return;
  if (!bg) buildBg(); const ctx = cv.getContext('2d'); let last = performance.now();
  const loop = now => { if (!document.body.contains(cv)) return; const dt = Math.min((now-last)/1000, .1); last = now;
    if (!isNight()) step(dt); draw(ctx); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  cv.onclick = e => { const b = cv.getBoundingClientRect(), x = (e.clientX-b.left)/b.width*W, y = (e.clientY-b.top)/b.height*H;
    if (isNight()) return toast('🌙 Shhh… están durmiendo');
    const hit = S.farm.horses.map(h => [h, actor(h)]).find(([h,a]) => Math.abs(a.x-x) < 8 && y < a.y+2 && y > a.y-20);
    if (hit){ const [h,a] = hit, st = stageOf(h); hearts.push({x:a.x, y:a.y-14, t:1.2});
      toast(`❤️ ${h.name} · ${st.s.n}${st.next?` · ${st.c}/${st.next.min} días`:''}`); } };
}

/* ---------- mercado ---------- */
const HORSE_PRICES = [0, 80, 150, 250, 400];
const MARKET = {
  'Agua':     [{id:'water', lv:[null,{n:'Balde',i:'🪣'},{n:'Bebedero de madera',i:'🛁',p:30},{n:'Bebedero de piedra con bomba',i:'⛲',p:90}]}],
  'Comida':   [{id:'food',  lv:[null,{n:'Montoncito de pasto',i:'🌾'},{n:'Comedero de madera',i:'🧺',p:30},{n:'Fardos de heno y comedero',i:'🌾',p:90}]}],
  'Establo':  [{id:'stable',lv:[null,{n:'Refugio chico',i:'🛖'},{n:'Establo de madera',i:'🏠',p:120},{n:'Granero rojo',i:'🏡',p:300}]},
               {id:'vane', n:'Veleta en el techo', i:'🐓', p:50}, {id:'lamp', n:'Farol (ilumina de noche)', i:'🏮', p:35}],
  'Diversión':[{id:'ball', n:'Pelota', i:'⚽', p:25}, {id:'jump', n:'Obstáculo de salto', i:'🚧', p:60}, {id:'arena', n:'Picadero de arena', i:'🏜️', p:140}],
  'Decoración':[{id:'flowers', n:'Flores', i:'🌼', p:15}, {id:'trees', n:'Árboles', i:'🌳', p:40}, {id:'fence', n:'Cerco de madera', i:'🪵', p:70},
               {id:'chickens', n:'Gallinas', i:'🐔', p:60}, {id:'pond', n:'Laguna', i:'💧', p:120}],
};
function pay(p){ const k = S.me; if ((S.gems[k]||0) < p){ toast(`Te faltan ${p-(S.gems[k]||0)} 💎`); return false; } S.gems[k] -= p; return true; }
window.buyItem = function(id, level){
  const it = Object.values(MARKET).flat().find(x => x.id === id); const p = level ? it.lv[level].p : it.p;
  if (!pay(p)) return; S.farm.own[id] = level || true; save(); bg = null; confetti();
  toast(`✨ ${level ? it.lv[level].n : it.n} en la granja`); render(); };
window.buyHorse = function(coat){
  const n = S.farm.horses.length, p = HORSE_PRICES[n]; if (p == null) return;
  if (!pay(p)) return;
  const name = (prompt(`¿Cómo se va a llamar tu caballo ${COATS[coat].n.toLowerCase()}?`, NAMES[(n-1) % NAMES.length]) || NAMES[(n-1) % NAMES.length]).trim().slice(0,14);
  S.farm.horses.push({id: uid(), name, coat, born: todayISO()}); save(); confetti(); toast(`🐴 ¡Llegó ${name}!`); render(); };
window.renameHorse = function(id){ const h = S.farm.horses.find(x => x.id === id); const v = prompt('Nuevo nombre:', h.name); if (v && v.trim()){ h.name = v.trim().slice(0,14); save(); render(); } };

function marketView(){
  const cats = ['Caballos', ...Object.keys(MARKET)];
  let h = `<div class="row" style="margin-top:6px"><button class="btn sm" onclick="farmGo('farm')">← Granja</button><h2 class="grow" style="text-align:center;font-size:22px">Mercado</h2>
    <span class="gem">💎 ${S.gems[S.me]||0}</span></div>
    <div class="small muted" style="text-align:center;margin:4px 0 8px">Pagás con las gemas de ${esc(P(S.me).emoji+' '+P(S.me).name)}. La granja es de los dos.</div>
    <div class="seg">${cats.map(c => `<button class="${mktCat===c?'on':''}" onclick="mktSet('${c}')">${c}</button>`).join('')}</div><div class="card"><div class="list">`;
  const gems = S.gems[S.me]||0;
  if (mktCat === 'Caballos'){
    const n = S.farm.horses.length, owned = new Set(S.farm.horses.map(x => x.coat));
    if (n >= HORSE_PRICES.length) h += `<div class="muted small">¡La granja está completa! (máximo ${HORSE_PRICES.length} caballos)</div>`;
    Object.entries(COATS).forEach(([k,c]) => { const has = owned.has(k), p = HORSE_PRICES[n];
      h += `<div class="it"><canvas class="px" width="28" height="24" data-coat="${k}" style="width:49px;height:42px"></canvas><div class="grow"><b>${c.n}</b><div class="small muted">${has?'Ya vive en la granja':'Llega como potrillo'}</div></div>
        ${has ? '<span class="pill veg">✓</span>' : p==null ? '' : `<button class="btn sm pri" ${gems>=p?'':'disabled'} onclick="buyHorse('${k}')">${p} 💎</button>`}</div>`; });
  } else MARKET[mktCat].forEach(it => {
    if (it.lv){ const cur = own(it.id) || 1;
      it.lv.forEach((l,i) => { if (!l) return; const st = i < cur ? 'ok' : i === cur ? 'have' : i === cur+1 ? 'buy' : 'lock';
        h += `<div class="it"><span style="font-size:26px">${l.i}</span><div class="grow"><b>${l.n}</b><div class="small muted">Nivel ${i}${st==='lock'?' · mejorá el anterior primero':''}</div></div>
          ${st==='have'?'<span class="pill gold">En uso</span>':st==='ok'?'<span class="pill">✓</span>':st==='buy'?`<button class="btn sm pri" ${gems>=l.p?'':'disabled'} onclick="buyItem('${it.id}',${i})">${l.p} 💎</button>`:`<span class="pill">🔒 ${l.p}</span>`}</div>`; });
    } else { const has = own(it.id); const lock = it.id==='vane' && !own('stable');
      h += `<div class="it"><span style="font-size:26px">${it.i}</span><div class="grow"><b>${it.n}</b></div>${has?'<span class="pill veg">✓</span>':`<button class="btn sm pri" ${gems>=it.p&&!lock?'':'disabled'} onclick="buyItem('${it.id}')">${it.p} 💎</button>`}</div>`; }
  });
  return h + `</div></div><div class="small muted" style="padding:0 6px">Las gemas se ganan con las misiones: 3 diarias, las especiales de la semana y la del mes.</div>`;
}
window.mktSet = c => { mktCat = c; render(); };
window.farmGo = v => { farmView = v; render(); scrollTo(0,0); };
window.toggleNight = () => { forceNight = forceNight == null ? !isNight() : null; render(); };

/* ---------- vista Granja ---------- */
VIEWS.granja = function(){
  if (farmView === 'market'){ $('#view').innerHTML = marketView(); paintMinis(); return; }
  const lv = levels(), night = isNight(), hs = S.farm.horses;
  const doing = night ? 'Shhh… los caballos duermen en el establo 💤' : hs.length === 1 ? `${hs[0].name} está pastando 🌿` : `${hs.map(x=>x.name).join(', ')} andan sueltos por el pasto 🌿`;
  let h = `<div class="row" style="margin-top:6px"><h2 class="grow" style="font-size:24px">La granja</h2><span class="gem">💎 ${S.gems[S.me]||0}</span></div>
    <div class="card" style="padding:8px"><canvas id="farmCv" width="${W}" height="${H}" style="width:100%;display:block;border-radius:12px;image-rendering:pixelated;touch-action:manipulation"></canvas>
    <div class="small" style="margin:8px 4px 0">${doing}</div>
    <div class="row small" style="margin:8px 4px 0;gap:12px"><span class="grow">💧 Agua <b>${Math.round(lv.w*100)}%</b></span><span class="grow">🌾 Comida <b>${Math.round(lv.f*100)}%</b></span></div>
    ${!night && (lv.w < .5 || lv.f < .5) ? `<div class="small muted" style="margin:4px">El bebedero se llena con el agua que toman ustedes, y el comedero con las comidas que tildan.</div>` : ''}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn pri grow" onclick="farmGo('market')">🛒 Mercado</button><button class="btn" onclick="toggleNight()">${night?'☀️ Ver de día':'🌙 Ver de noche'}</button></div></div>
    <div class="card"><h3>🐴 Tus caballos <span class="pill" style="margin-left:auto">${hs.length}/${HORSE_PRICES.length}</span></h3><div class="list">`;
  hs.forEach(x => { const st = stageOf(x);
    h += `<div class="it"><canvas class="px" width="28" height="24" data-horse="${x.id}" style="width:49px;height:42px"></canvas><div class="grow"><b>${esc(x.name)}</b> <span class="small muted">· ${COATS[x.coat].n} · ${st.s.n}</span>
      ${st.next ? `<div class="bar" style="margin-top:5px"><i style="width:${Math.min((st.c-st.s.min)/(st.next.min-st.s.min)*100,100)}%;background:var(--veg)"></i></div><div class="small muted" style="margin-top:2px">${st.c}/${st.next.min} días de cuidado para ser ${st.next.n.toLowerCase()}</div>` : `<div class="small muted">Adulto hecho y derecho 🏆</div>`}</div>
      <button class="x" onclick="renameHorse('${x.id}')">✏️</button></div>`; });
  h += `</div><div class="small muted" style="margin-top:6px">Cada día que alguno de los dos cumple (≥70%), los caballos crecen un día: potrillo → joven a los 5 días → adulto a los 14.</div></div>`;
  $('#view').innerHTML = h; paintMinis(); startFarm();
};
function paintMinis(){
  document.querySelectorAll('canvas.px').forEach(cv => { const c = cv.getContext('2d'); c.clearRect(0,0,cv.width,cv.height);
    const h = cv.dataset.horse ? S.farm.horses.find(x => x.id === cv.dataset.horse) : {id:'prev'+cv.dataset.coat, coat:cv.dataset.coat, born:todayISO()};
    drawHorse(c, 12, 22, h, 0, false, false); cv.style.imageRendering = 'pixelated'; });
}

/* ---------- integración: pestañas, Hoy y Misiones/Logros ---------- */
TABS.splice(0, TABS.length, ['hoy','🔥','Hoy'],['plan','📅','Plan'],['granja','🐴','Granja'],['misiones','🎯','Misiones'],['compras','🛒','Compras'],['mas','☰','Más']);
if (S.tab === 'logros'){ S.tab = 'misiones'; S.misTab = 'logros'; }
const _mis = VIEWS.misiones, _log = VIEWS.logros;
VIEWS.misiones = function(){
  if (S.misTab === 'logros') _log(); else _mis();
  $('#view').insertAdjacentHTML('afterbegin', `<div class="seg" style="margin:4px 0 6px"><button class="${S.misTab!=='logros'?'on':''}" onclick="S.misTab='mis';save();render()">🎯 Misiones</button><button class="${S.misTab==='logros'?'on':''}" onclick="S.misTab='logros';save();render()">🏅 Logros</button></div>`);
};
window.farmTeaser = function(){
  const hs = S.farm.horses, night = isNight(), lv = levels();
  return `<div class="card row" style="gap:12px;cursor:pointer" onclick="go('granja')"><canvas class="px" width="28" height="24" data-horse="${hs[0].id}" style="width:56px;height:48px"></canvas>
    <div class="grow"><b>La granja</b><div class="small muted">${night ? 'Duermen en el establo 💤' : `${esc(hs[0].name)}${hs.length>1?` y ${hs.length-1} más`:''} pastando · 💧${Math.round(lv.w*100)}% 🌾${Math.round(lv.f*100)}%`}</div></div><span class="gem">💎 ${S.gems[S.me]||0}</span></div>`;
};
const _hoy3 = VIEWS.hoy;
VIEWS.hoy = function(){ _hoy3(); paintMinis(); };
render();
})();
