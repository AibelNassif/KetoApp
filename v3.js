/* ===== KetoDuo · La granja (v4) =====
   Arranca con un gato y un terreno casi vacío. Animales, plantas y mejoras se compran con gemas.
   Sprites: CraftPix (animales de granja, animales de caza, arbustos, rocas) · "[LPC] Horses" de bluecarrot16.
   Arte propio de KetoDuo: gato, árboles frutales, pasto, camino, estanque, cerco y edificios. Ver CREDITS.md. */
(function(){
if (!window.KETO_DATA) return;
const W = 256, H = 240;

/* ---------- estado ---------- */
S.granja ??= {created: todayISO(), named: false, animals: [{id:'cat1', kind:'gato', name:'', color:'naranja', born: todayISO()}], plants: [], own: {}, harvest: {}};
S.misTab ??= 'mis';
const G = S.granja;
let view = 'farm', cat = 'Animales', forceNight = null, raf = 0;

/* ---------- utilidades ---------- */
const R = (c,x,y,w,h,col) => { c.fillStyle = col; c.fillRect(x|0,y|0,w|0,h|0); };
function rng(seed){ let s = seed >>> 0; return () => (s = (s*1664525 + 1013904223) >>> 0) / 4294967296; }
function ellipse(c, cx, cy, rx, ry, col){ c.fillStyle = col; for (let y=-ry; y<=ry; y++){ const w = Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry)))); c.fillRect(cx-w|0, cy+y|0, w*2+1, 1); } }
const own = id => !!G.own[id];
function careSince(born){ let n = 0, d = born; const t = todayISO();
  while (d <= t){ if (dayScore('a',d).pct >= 70 || dayScore('b',d).pct >= 70 || S.frozen?.a?.[d] || S.frozen?.b?.[d]) n++; d = addDays(d,1); } return n; }
const careMemo = {}; const care = born => careMemo[born+todayISO()] ??= careSince(born);
function img(src){ const i = new Image(); i.onload = () => { bgDirty = true; paintPreviews(); }; i.src = src; return i; }
const ok = i => i && i.complete && i.naturalWidth;

/* ---------- gema pixel art (reemplaza el emoji) ---------- */
const GEM = (() => { const c = document.createElement('canvas'); c.width = 9; c.height = 9; const x = c.getContext('2d');
  ['.ooooooo.','o3322233o','o3221122o','.o32112o.','..o321o..','...o2o...','....o....'].forEach((r,y) => [...r].forEach((ch,i) => { if (ch === '.') return;
    x.fillStyle = {o:'#1f6f78',3:'#bff7ff',2:'#5fd3e0',1:'#2fa7b8'}[ch]; x.fillRect(i,y+1,1,1); })); return c.toDataURL(); })();
const gem = n => `<span class="gp"><img src="${GEM}" alt="gemas">${n ?? ''}</span>`;

/* ---------- caballos (sprites LPC de v3) ---------- */
const COATS = {castano:{n:'Castaño', f:'brown'}, blanco:{n:'Blanco', f:'white'}, bayo:{n:'Bayo', f:'golden'}, gris:{n:'Gris', f:'gray'}, moro:{n:'Moro', f:'black'}};
const IMG = {};
// caballo y potrillo: arte propio de KetoDuo (tools/horsegen.py), hojas de 48x48 con caminar, quieto y comer
const HCOATS = {castano:{n:'Castaño'}, alazan:{n:'Alazán'}, bayo:{n:'Bayo'}, tordillo:{n:'Tordillo'}, moro:{n:'Moro'}, blanco:{n:'Blanco'}};
const HSH = {}; const hsheet = (kind, coat) => HSH[kind+coat] ??= img(`assets/own/${kind}_${HCOATS[coat] ? coat : 'castano'}.png`);
const ROWS = {walk:{N:4,W:5,S:6,E:7}, eat:{N:9,W:10,S:11,E:12}, idle:8}, IDLE_COL = {N:0,W:1,S:2,E:3};
const BAND = {W:{r:[52,70], c:[56,68]}, E:{r:[52,70], c:[59,71]}, N:{r:[55,80], c:[60,68]}, S:{r:[52,74], c:[60,68]}};
const FOOT = {N:108, W:95, S:96, E:95};
function cell(im, r, c){ const cv = document.createElement('canvas'); cv.width = cv.height = 128; cv.getContext('2d').drawImage(im, c*128, r*128, 128, 128, 0, 0, 128, 128); return cv; }
// Transforma el sprite por edad sin perder nitidez: duplica o quita filas/columnas enteras.
// adulto: tronco más alto (más robusto); joven: algo más ancho y más corto; potrillo: más chico y de cuerpo corto, sin afinar la panza.
const SHAPE = [
  {all:6, cols:{every:3, mode:'cut'}},                    // potrillo
  {all:11, cols:{every:4, mode:'cut'}},                    // joven
  {rows:{every:4, mode:'dup'}},                            // adulto
];
function shrink(src, dir, si){
  const sh = SHAPE[si], b = BAND[dir], d = src.getContext('2d').getImageData(0,0,128,128).data;
  const pick = (n, band, op) => { const out = [];
    for (let i=0; i<n; i++){ const inB = op && i>=band[0] && i<=band[1] && (i-band[0]) % op.every === 0;
      if (sh.all && i % sh.all === 3) continue;
      if (inB && op.mode === 'cut') continue;
      out.push(i); if (inB && op.mode === 'dup') out.push(i); }
    return out; };
  const kr = pick(128, b.r, sh.rows), kc = pick(128, b.c, sh.cols);
  const out = document.createElement('canvas'); out.width = out.height = 128; const oc = out.getContext('2d'), od = oc.createImageData(128,128);
  // anclar las patas: la fila FOOT del original tiene que quedar en FOOT
  const footIdx = kr.lastIndexOf(kr.filter(y => y <= FOOT[dir]).pop()); const shift = FOOT[dir] - footIdx;
  const ox = (128 - kc.length) >> 1;
  kr.forEach((sy,iy) => { const ty = iy + shift; if (ty < 0 || ty > 127) return;
    kc.forEach((sx,ix) => { const tx = ox + ix; if (tx < 0 || tx > 127) return; const si2 = (sy*128+sx)*4, di = (ty*128 + tx)*4;
      od.data[di] = d[si2]; od.data[di+1] = d[si2+1]; od.data[di+2] = d[si2+2]; od.data[di+3] = d[si2+3]; }); });
  oc.putImageData(od, 0, 0); return out;
}
const FR = {};
function frames(coat, si){
  const key = coat + si; if (FR[key]) return FR[key];
  const im = IMG[coat]; if (!im || !im.complete || !im.naturalWidth) return null;
  const cut = si, f = {walk:{}, eat:{}, idle:{}};
  ['N','W','S','E'].forEach(d => {
    f.walk[d] = [0,1,2,3].map(c => shrink(cell(im, ROWS.walk[d], c), d, cut));
    f.eat[d]  = [0,1,2,3].map(c => shrink(cell(im, ROWS.eat[d], c), d, cut));
    f.idle[d] = shrink(cell(im, ROWS.idle, IDLE_COL[d]), d, cut); });
  return FR[key] = f;
}


/* ---------- gato (arte propio, 3 cuadros, se colorea por pelaje) ---------- */
const CAT_COLORS = {naranja:{n:'Naranja', b:'#e3893d', s:'#b5622a', l:'#f7c891'}, gris:{n:'Gris', b:'#8e919c', s:'#686b77', l:'#c9cbd3'},
  negro:{n:'Negro', b:'#3d3945', s:'#2a2731', l:'#6d6879'}, blanco:{n:'Blanco', b:'#efebe5', s:'#cbc5bc', l:'#ffffff'}, tricolor:{n:'Tricolor', b:'#efebe5', s:'#c46a2c', l:'#3d3945'}};
const CAT_ART = {
  side0: ['..............o...o.','.o...........opo.opo','obo..........obbbbbo','obo..........obbbebo','.obo.........obbbbpo','..oo.ooooooooobllllo','..obbbbbbbbbbbbbbbo.','..obbbbbbbbbbbbbbo..','..obbbbbbbbbbbbbbo..','..ossssssssssssso...','...osso.oooo.osso...','...obo.......obo....','...obo.......obo....','...ooo.......ooo....'],
  side1: ['..............o...o.','..o..........opo.opo','.obo.........obbbbbo','.obo.........obbbebo','..obo........obbbbpo','..oo.ooooooooobllllo','..obbbbbbbbbbbbbbbo.','..obbbbbbbbbbbbbbo..','..obbbbbbbbbbbbbbo..','..ossssssssssssso...','..oosso.oooo.ossoo..','..obo.obo...obo.obo.','..obo.obo...obo.obo.','..ooo.ooo...ooo.ooo.'],
  front: ['...o......o...','..opo....opo..','..obbbbbbbbo..','..obebbbbebo..','..obbbbpbbbo..','...olllllllo..','...obbbbbbbo..','..obbbllbbbbo.','.obbbbllbbbbo.','.obbbbllbbbbo.','.obbbbbbbbbboo','.osssssssssobo','..olloooolloo.','..ooo....ooo..'],
};
const catMemo = {};
function catFrame(color, key){
  const k = color+key; if (catMemo[k]) return catMemo[k];
  const p = CAT_COLORS[color] || CAT_COLORS.naranja, art = CAT_ART[key], cv = document.createElement('canvas');
  cv.width = art[0].length; cv.height = art.length; const c = cv.getContext('2d');
  art.forEach((row,y) => [...row].forEach((ch,x) => { if (ch === '.') return;
    let col = {o:'#2b1d18', b:p.b, s:p.s, l:p.l, e:'#3f7a34', p:'#e8979f'}[ch];
    if (color === 'tricolor' && ch === 'b' && ((x*3+y*5)%11 < 3 || (x>9 && y<5))) col = (x+y)%2 ? '#c46a2c' : '#3d3945';
    c.fillStyle = col; c.fillRect(x,y,1,1); }));
  return catMemo[k] = cv;
}

/* ---------- catálogo ---------- */
const FARM = n => img(`assets/farm/${n}.png`), HUNT = n => ({idle: img(`assets/hunt/${n}_Idle.png`), walk: img(`assets/hunt/${n}_Walk.png`)});
const SH = {Chick:FARM('Chick'), Rooster:FARM('Rooster'), Lamb:FARM('Lamb'), Sheep:FARM('Sheep'), Piglet:FARM('Piglet'), Calf:FARM('Calf'), Bull:FARM('Bull'), Turkey:FARM('Turkey'),
  Hare:HUNT('Hare'), Fox:HUNT('Fox'), Deer:HUNT('Deer'), Grouse:HUNT('Black_grouse')};
const ANIMALS = {
  gato:     {n:'Gato', d:'Mimoso y curioso. Duerme en su cucha.', p:60, max:3, st:[{n:'Gato', cat:1}]},
  gallina:  {n:'Pollito', d:'Crece hasta ser un gallo.', p:30, max:5, need:'gallinero', st:[{n:'Pollito', sh:'Chick', fs:16, min:0}, {n:'Gallo', sh:'Rooster', fs:32, min:5}]},
  oveja:    {n:'Cordero', d:'Crece hasta ser una oveja.', p:50, max:4, st:[{n:'Cordero', sh:'Lamb', fs:32, min:0}, {n:'Oveja', sh:'Sheep', fs:32, min:7}]},
  chancho:  {n:'Lechón', d:'Le encanta el barro.', p:40, max:3, st:[{n:'Lechón', sh:'Piglet', fs:32}]},
  pavo:     {n:'Pavo', d:'Pasea y hace la rueda.', p:45, max:3, st:[{n:'Pavo', sh:'Turkey', fs:32}]},
  liebre:   {n:'Liebre', d:'Saltarina. Va y viene por el pasto.', p:35, max:3, st:[{n:'Liebre', hunt:'Hare'}]},
  urogallo: {n:'Urogallo', d:'Un pájaro elegante de bosque.', p:55, max:2, st:[{n:'Urogallo', hunt:'Grouse'}]},
  zorro:    {n:'Zorrito', d:'Mascota pícara (no toca a las gallinas).', p:80, max:1, st:[{n:'Zorro', hunt:'Fox'}]},
  ternero:  {n:'Ternero', d:'Crece hasta ser un toro.', p:110, max:2, need:'granero', st:[{n:'Ternero', sh:'Calf', fs:64, min:0}, {n:'Toro', sh:'Bull', fs:64, min:10}]},
  caballo:  {n:'Potrillo', d:'Elegís el pelaje. Crece hasta ser un caballo adulto.', p:120, max:4, need:'establo', st:[{n:'Potrillo', own:'Foal', min:0}, {n:'Caballo', own:'Horse', min:10}]},
  ciervo:   {n:'Ciervo', d:'El animal más majestuoso de la granja.', p:180, max:1, st:[{n:'Ciervo', hunt:'Deer'}]},
};
const BUSH = n => [3,2,1].map(i => img(`assets/bush/${n}${/^(Fern1|Bush_simple1)$/.test(n) ? '_' : ''}${i}.png`));
// Sprites de Cozy Fae ("Tiny Forest Farm") y del sample "Cozy Farm 16x16": pasto, casita, árbol, manzano, zanahorias, cercas, tierra, flores
const CZ = n => img(`assets/cozy/${n}.png`);
const TX = {grass:CZ('grass'), path:CZ('path'), fence:CZ('fences'), cabin:CZ('cabin'), tree:CZ('tree'), apple:CZ('apple'), carrot:CZ('carrot'), flower:CZ('flower'), tuft:CZ('tuft')};
const PLANTS = {
  rosas:     {n:'Arbusto de flores rosas', p:15, bush: BUSH('Bush_pink_flowers')},
  azules:    {n:'Arbusto de flores azules', p:15, bush: BUSH('Bush_blue_flowers')},
  naranjas:  {n:'Arbusto de flores naranjas', p:15, bush: BUSH('Bush_orange_flowers')},
  rojas:     {n:'Arbusto de flores rojas', p:15, bush: BUSH('Bush_red_flowers')},
  helecho:   {n:'Helecho', p:10, bush: BUSH('Fern1')},
  arbusto:   {n:'Arbusto', p:8, bush: BUSH('Bush_simple1')},
  arbol:     {n:'Árbol del bosque', p:40, tree:'tree', d:'Grande y frondoso, da sombra.'},
  manzano:   {n:'Manzano', p:60, tree:'apple', fruit:3, d:'Tocalo una vez por día: +3 gemas.'},
  zanahoria: {n:'Zanahorias', p:6, carrot:1, d:'Van en la huerta. Maduras se cosechan: +2 gemas.'},
};
const BUSH_STAGE = [0,3,7], CARROT_STAGE = [0,1,3,5];
// lugares para plantas: los 4 primeros (esquinas) admiten arbustos grandes
const PLANT_SLOTS = [[236,236],[12,236],[110,30],[246,138],[196,238],[150,238],[110,238],[90,140],[126,112],[104,196],[204,146],[12,152],[136,64],[92,104],[164,150],[232,184]];
const HUERTA = {x:24, y:168}, CARROT_SLOTS = [[34,186],[58,186],[34,208],[58,208]];
const CORRAL = {x0:144, y0:20, x1:240, y1:100};
const UPS = {
  casa:   {n:'Casita del bosque', p:200, d:'De noche los animales duermen adentro.'},
  corral: {n:'Corral con tranquera', p:80, d:'Los animales grandes pastan adentro.'},
  patio:  {n:'Patio de tierra', p:30, d:'Frente a la casita.'},
  huerta: {n:'Huerta', p:50, d:'Para plantar zanahorias.'},
  flores: {n:'Flores silvestres', p:10},
  pastos: {n:'Matas de pasto', p:8},
  rocas:  {n:'Rocas', p:10},
};
Object.values(ANIMALS).forEach(a => delete a.need);
const ROCKS = [img('assets/rock/Rock2_grass_shadow_dark1.png'), img('assets/rock/Rock5_grass_shadow2.png'), img('assets/rock/Rock6_grass_shadow1.png')];
function tilePatch(c, x, y, cw, ch){ if (!ok(TX.path)) return;
  for (let j=0;j<ch;j++) for (let i=0;i<cw;i++){ const tx = i===0 ? 0 : i===cw-1 ? 2 : 1, ty = j===0 ? 0 : j===ch-1 ? 2 : 1; c.drawImage(TX.path, tx*16, ty*16, 16, 16, x+i*16, y+j*16, 16, 16); } }
const FT = {tl:[0,1], tr:[0,2], bl:[3,0], br:[3,1], h:[2,2], v:[1,0]};
function fenceTile(c, k, x, y){ ok(TX.fence) && c.drawImage(TX.fence, FT[k][0]*16, FT[k][1]*16, 16, 16, x, y, 16, 16); }
function fenceBack(c){ const {x0,y0,x1,y1} = CORRAL;
  fenceTile(c,'tl',x0,y0); fenceTile(c,'tr',x1,y0); for (let x=x0+16;x<x1;x+=16) fenceTile(c,'h',x,y0);
  for (let y=y0+16;y<y1;y+=16){ fenceTile(c,'v',x0,y); fenceTile(c,'v',x1,y); } }
function fenceFront(c){ const {x0,y1,x1} = CORRAL, gx = x0 + 48;
  fenceTile(c,'bl',x0,y1); fenceTile(c,'br',x1,y1);
  for (let x=x0+16;x<x1;x+=16) fenceTile(c,'h',x,y1);
  ok(TX.fence) && c.drawImage(TX.fence, 64, 32, 32, 16, gx, y1, 32, 16); }
const FLOWER_SPOTS = [[60,150],[180,124],[30,140],[216,214],[132,180],[84,226],[168,64],[118,90],[60,40],[206,124]], TUFT_SPOTS = [[96,160],[178,200],[20,120],[140,140],[230,116],[52,240],[124,30],[190,40]];

/* ---------- capa fija ---------- */
let bg = null, bgDirty = true;
function buildBg(){
  bg = bg || document.createElement('canvas'); bg.width = W; bg.height = H; const c = bg.getContext('2d'); c.imageSmoothingEnabled = false;
  const r = rng(5);
  if (ok(TX.grass)) for (let y=0;y<H;y+=16) for (let x=0;x<W;x+=16) c.drawImage(TX.grass, (r()*6|0)*16, 0, 16, 16, x, y, 16, 16);
  else R(c,0,0,W,H,'#4f8e4c');
  if (own('patio')) tilePatch(c, 8, 82, 4, 3);
  if (own('huerta')) tilePatch(c, HUERTA.x, HUERTA.y, 3, 3);
  if (own('flores') && ok(TX.flower)) FLOWER_SPOTS.forEach(([x,y]) => c.drawImage(TX.flower, x-4, y-4));
  if (own('pastos') && ok(TX.tuft)) TUFT_SPOTS.forEach(([x,y]) => c.drawImage(TX.tuft, x-7, y-10));
  if (own('rocas')) [[104,150,0],[176,176,1],[64,140,2]].forEach(([x,y,i]) => ok(ROCKS[i]) && c.drawImage(ROCKS[i], x-16, y-16, 32, 32));
  if (own('corral')) fenceBack(c);
  bgDirty = false;
}

/* ---------- niveles, noche ---------- */
function levels(){ const t = todayISO(); let w = 0, f = 0;
  ['a','b'].forEach(k => { const l = peekL(k,t); w += Math.min((l?.water||0)/WATER_GOAL, 1); const s = dayScore(k,t); f += s.mealN ? (s.mealsDone||0)/s.mealN : 0; });
  return {w: w/2, f: f/2}; }
function isNight(){ if (forceNight != null) return forceNight; const h = new Date().getHours(); return h >= 20 || h < 7; }

/* ---------- animales: etapa, sprite y dibujo ---------- */
function stageOf(a){ const def = ANIMALS[a.kind], c = care(a.born); let i = 0; def.st.forEach((s,j) => { if (c >= (s.min||0)) i = j; }); return {i, c, s:def.st[i], next:def.st[i+1]}; }
const DIRROW = {S:0, N:1, W:2, E:3};
function sprite(a, mode, dir, fi){ // devuelve [imagen, sx, sy, w, h, anclaX, anclaY]
  const st = stageOf(a).s;
  if (st.cat){ const f = mode === 'walk' ? catFrame(a.color, fi%2 ? 'side1' : 'side0') : catFrame(a.color, dir === 'N' || dir === 'S' ? 'front' : 'side0');
    return [f, 0, 0, f.width, f.height, f.width/2, f.height, (dir === 'W') && f.width === 20]; }
  if (st.horse != null){ const f = frames(a.coat, st.horse); if (!f) return null; const im = mode === 'idle' ? f.idle[dir] : f[mode === 'eat' ? 'eat' : 'walk'][dir][fi%4]; return [im, 0, 0, 128, 128, 64, FOOT[dir]]; }
  if (st.own){ const im = hsheet(st.own, a.coat); if (!ok(im)) return null; const eat = mode === 'eat' && (dir === 'W' || dir === 'E'), row = eat ? (dir === 'W' ? 8 : 9) : (mode === 'walk' ? 0 : 4) + DIRROW[dir], n = mode === 'walk' ? 6 : 4;
    const f = eat ? (fi < 4 ? fi : 2 + fi % 2) : fi % n; return [im, f*48, row*48, 48, 48, 24, 44]; }
  if (st.sh){ const im = SH[st.sh]; if (!ok(im)) return null; const fs = st.fs, row = (mode === 'walk' ? 0 : 4) + DIRROW[dir], n = mode === 'walk' ? 6 : 4;
    return [im, (fi%n)*fs, row*fs, fs, fs, fs/2, fs - (fs>32 ? 14 : fs>16 ? 5 : 2)]; }
  if (st.hunt){ const s = SH[st.hunt], im = mode === 'walk' ? s.walk : s.idle; if (!ok(im)) return null; const n = im.naturalWidth/32;
    return [im, (fi%n)*32, DIRROW[dir]*32, 32, 32, 16, 27]; }
}
function drawAnimal(c, a, x, y, mode, dir, fi){
  const sp = sprite(a, mode, dir, fi); if (!sp) return; const [im,sx,sy,w,h,ax,ay,flip] = sp;
  if (stageOf(a).s.cat) ellipse(c, x|0, y|0, 6, 1, 'rgba(20,40,10,.25)');
  const hs = stageOf(a).s.horse != null ? .75 : 1;
  if (hs !== 1){ c.drawImage(im, sx, sy, w, h, Math.round(x-ax*hs), Math.round(y-ay*hs), Math.round(w*hs), Math.round(h*hs)); return; }
  if (flip){ c.save(); c.translate(Math.round(x), 0); c.scale(-1,1); c.drawImage(im,sx,sy,w,h,-ax|0,Math.round(y-ay),w,h); c.restore(); }
  else c.drawImage(im, sx, sy, w, h, Math.round(x-ax), Math.round(y-ay), w, h);
}

/* ---------- comportamiento ---------- */
const actors = {}; let hearts = [], tm = 0;
function actor(a){ let x, y, n = 0; do { x = 20 + Math.random()*216; y = 40 + Math.random()*188; } while (blocked(x, y) && ++n < 30);
  return actors[a.id] ??= {x, y, tx:0, ty:0, mode:'idle', t: 1 + Math.random()*3, dir:'S', fi:0, ft:0}; }
function pick(a, ac){
  const big = /caballo|ternero|oveja|ciervo/.test(a.kind); let n = 0;
  if (big && own('corral') && Math.random() < .7){ ac.tx = CORRAL.x0 + 20 + Math.random()*(CORRAL.x1-CORRAL.x0-28); ac.ty = CORRAL.y0 + 30 + Math.random()*(CORRAL.y1-CORRAL.y0-26); ac.goal = null; return; }
  do { ac.tx = 20 + Math.random()*216; ac.ty = 40 + Math.random()*192; } while (blocked(ac.tx, ac.ty) && ++n < 30); ac.goal = null;
}
function blocked(x, y){ // no meterse en la casita, la huerta ni (si no es grande) dentro del corral
  const B = []; if (own('casa')) B.push([4,0,76,88]); if (own('huerta')) B.push([20,164,76,220]); if (own('corral')) B.push([CORRAL.x0-4, CORRAL.y0, CORRAL.x1+20, CORRAL.y1+18]);
  return B.some(([x0,y0,x1,y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1); }
function step(dt){
  tm += dt;
  G.animals.forEach(a => { const ac = actor(a); ac.t -= dt; ac.ft += dt; const st = stageOf(a).s;
    if (ac.mode === 'walk'){
      const dx = ac.tx - ac.x, dy = ac.ty - ac.y, d = Math.hypot(dx,dy), sp = st.sh === 'Chick' ? 9 : st.horse != null ? 16 : st.cat ? 15 : 12;
      if (d < 1.5){ ac.mode = st.own && (ac.goal === 'eat' || Math.random() < .6) ? 'eat' : 'idle'; ac.t = 2 + Math.random()*5; ac.fi = 0; }
      else { ac.x += dx/d*sp*dt; ac.y += dy/d*sp*dt; ac.dir = Math.abs(dx) > Math.abs(dy)*.8 ? (dx < 0 ? 'W' : 'E') : (dy < 0 ? 'N' : 'S'); if (ac.ft > .13){ ac.fi++; ac.ft = 0; } }
    } else {
      if (ac.ft > (ac.mode === 'eat' ? .4 : .28)){ ac.fi++; ac.ft = 0; }
      if (ac.t <= 0){ pick(a, ac); ac.mode = 'walk'; ac.fi = 0; }
    } });
  hearts = hearts.filter(h => (h.t -= dt) > 0);
}
function drawZ(c, x, y){ [0,1,2].forEach(i => { const ph = (tm*.5 + i/3) % 1, s = 3+i; const zx = x + i*4 + Math.sin(ph*6)*1.5|0, zy = y - ph*14|0;
  c.fillStyle = `rgba(255,255,255,${1-ph})`; c.fillRect(zx,zy,s,1); c.fillRect(zx,zy+s-1,s,1); for (let k=1;k<s-1;k++) c.fillRect(zx+s-1-k,zy+k,1,1); }); }
function plantPos(p){ // posición y sprite de cada planta
  const def = PLANTS[p.kind];
  if (def.carrot){ const i = G.plants.filter(q => PLANTS[q.kind].carrot).indexOf(p); return CARROT_SLOTS[i] && {x: CARROT_SLOTS[i][0], y: CARROT_SLOTS[i][1]}; }
  const i = G.plants.filter(q => !PLANTS[q.kind].carrot).indexOf(p); return PLANT_SLOTS[i] && {x: PLANT_SLOTS[i][0], y: PLANT_SLOTS[i][1], slot: i};
}
const carrotStage = p => { const d = care(p.born); let s = 0; CARROT_STAGE.forEach((m,j) => { if (d >= m) s = j; }); return s; };
function drawPlant(c, p, x, y, slot){
  const def = PLANTS[p.kind];
  if (def.bush){ const cd = care(p.born), s = Math.min(cd >= BUSH_STAGE[2] ? 2 : cd >= BUSH_STAGE[1] ? 1 : 0, slot < 4 ? 2 : 1), im = def.bush[s];
    ok(im) && c.drawImage(im, Math.round(x - im.naturalWidth/2), Math.round(y - im.naturalHeight*.8)); }
  else if (def.tree){ const im = TX[def.tree]; ok(im) && c.drawImage(im, Math.round(x - im.naturalWidth/2), Math.round(y - im.naturalHeight)); }
  else if (def.carrot && ok(TX.carrot)) c.drawImage(TX.carrot, carrotStage(p)*16, 0, 16, 32, x-8, y-30, 16, 32);
}
function draw(c){
  c.imageSmoothingEnabled = false; if (bgDirty) buildBg(); c.drawImage(bg, 0, 0);
  const night = isNight(), items = [];
  if (own('corral')) items.push([CORRAL.y1 + 14, cx => fenceFront(cx)]);
  if (own('casa')) items.push([86, cx => ok(TX.cabin) && cx.drawImage(TX.cabin, 10, 2)]);
  G.plants.forEach(p => { const q = plantPos(p); if (q) items.push([q.y, cx => drawPlant(cx, p, q.x, q.y, q.slot)]); });
  if (!night) G.animals.forEach(a => { const ac = actor(a); items.push([ac.y, cx => drawAnimal(cx, a, ac.x, ac.y, ac.mode, ac.dir, ac.fi)]); });
  items.sort((p,q) => p[0] - q[0]).forEach(([,f]) => f(c));
  hearts.forEach(h => { const y = h.y - (1.2 - h.t)*10; c.fillStyle = '#ff5d7a'; [[0,0],[2,0],[-1,1],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[1,3]].forEach(([x,yy]) => c.fillRect((h.x|0)+x-1,(y|0)+yy,1,1)); });
  const hr = new Date().getHours();
  if (forceNight == null && (hr === 19 || hr === 7)){ c.fillStyle = 'rgba(255,140,60,.15)'; c.fillRect(0,0,W,H); }
  if (night){ c.fillStyle = 'rgba(14,20,58,.58)'; c.fillRect(0,0,W,H); const s = rng(9); for (let i=0;i<26;i++){ c.fillStyle = s()<.5 ? '#fff' : '#cfd8ff'; c.fillRect(s()*W|0, s()*H|0, 1, 1); }
    if (own('casa')){ R(c,22,62,6,6,'rgba(255,214,107,.9)'); R(c,52,62,6,6,'rgba(255,214,107,.9)'); drawZ(c, 50, 14); }
    else drawZ(c, 120, 130); }
}
function start(){
  cancelAnimationFrame(raf); const cv = document.getElementById('farmCv'); if (!cv) return; const ctx = cv.getContext('2d'); let last = performance.now();
  const loop = now => { if (!document.body.contains(cv)) return; const dt = Math.min((now-last)/1000, .1); last = now; if (!isNight()) step(dt); else tm += dt; draw(ctx); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  cv.onclick = e => { const b = cv.getBoundingClientRect(), x = (e.clientX-b.left)/b.width*W, y = (e.clientY-b.top)/b.height*H;
    // cosechas: manzano (una vez por día) y zanahorias maduras (se vuelven a plantar)
    for (const p of G.plants){ const def = PLANTS[p.kind], q = plantPos(p); if (!q || !(def.fruit || def.carrot)) continue;
      const hit = def.carrot ? Math.abs(q.x-x) < 9 && y < q.y+2 && y > q.y-24 : Math.abs(q.x-x) < 15 && y < q.y && y > q.y-46; if (!hit) continue;
      if (def.carrot){ if (carrotStage(p) < 3) return toast(`🥕 Todavía no: ${care(p.born)}/${CARROT_STAGE[3]} días de cuidado`);
        p.born = todayISO(); S.gems[S.me] = (S.gems[S.me]||0) + 2; save(); hearts.push({x:q.x, y:q.y-28, t:1.2}); toast('🥕 Cosechaste zanahorias: +2 gemas'); render(); return; }
      if (G.harvest[p.id] === todayISO()) return toast('🍎 Ya cosechaste este manzano hoy');
      G.harvest[p.id] = todayISO(); S.gems[S.me] = (S.gems[S.me]||0) + def.fruit; save(); hearts.push({x:q.x, y:q.y-40, t:1.2}); toast(`🍎 Cosechaste manzanas: +${def.fruit} gemas`); render(); return; }
    if (isNight()) return toast('🌙 Shhh… están durmiendo');
    const hit = G.animals.map(a => [a, actor(a)]).find(([a,ac]) => Math.abs(ac.x-x) < 12 && y < ac.y+3 && y > ac.y-(stageOf(a).s.own ? 34 : 22));
    if (hit){ const [a,ac] = hit, st = stageOf(a); hearts.push({x:ac.x, y:ac.y-24, t:1.2}); toast(`❤️ ${a.name || 'Sin nombre'} · ${st.s.n}${st.next ? ` · ${st.c}/${st.next.min} días para ${st.next.n.toLowerCase()}` : ''}`); } };
}

/* ---------- previews (mercado, listas, adopción) ---------- */
function paintPreviews(){
  document.querySelectorAll('canvas.pv').forEach(cv => { const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0,0,cv.width,cv.height);
    const t = cv.dataset.t, id = cv.dataset.id, w = cv.width, h = cv.height;
    if (t === 'animal'){ const a = cv.dataset.aid ? G.animals.find(x => x.id === cv.dataset.aid) : {kind:id, born: todayISO(), color: cv.dataset.color || 'naranja', coat: cv.dataset.coat || 'castano'};
      if (!a) return; const sp = sprite(a, 'idle', a.kind === 'gato' ? 'S' : 'E', 0); if (!sp) return; const [im,sx,sy,sw,sh,ax,ay] = sp;
      const big = sw >= 128, hz = sw === 48, cropW = big ? 96 : hz ? 40 : sw, cropH = big ? 80 : hz ? 36 : sh, sc = Math.max(1, Math.floor(Math.min(w/cropW, h/cropH))), dw = cropW*sc, dh = cropH*sc;
      c.drawImage(im, big ? sx + ax - cropW/2 : hz ? sx + 4 : sx, big ? sy + ay - cropH + 2 : hz ? sy + 10 : sy, cropW, cropH, (w-dw)/2, h-dh, dw, dh); }
    else if (t === 'plant'){ const def = PLANTS[id];
      if (def.bush){ const im = def.bush[2]; ok(im) && c.drawImage(im, (w-im.naturalWidth*h/64)/2, 0, im.naturalWidth*h/64, im.naturalHeight*h/64); }
      else if (def.tree){ const im = TX[def.tree]; if (ok(im)){ const sc = Math.floor(h/im.naturalHeight) || 1; c.drawImage(im, (w-im.naturalWidth*sc)/2, h-im.naturalHeight*sc, im.naturalWidth*sc, im.naturalHeight*sc); } }
      else if (def.carrot && ok(TX.carrot)) c.drawImage(TX.carrot, 48, 0, 16, 32, (w-32)/2, h-64, 32, 64); }
    else if (t === 'up'){ const off = document.createElement('canvas'), oc = off.getContext('2d'); oc.imageSmoothingEnabled = false;
      if (id === 'casa'){ off.width = 64; off.height = 82; ok(TX.cabin) && oc.drawImage(TX.cabin, 0, 0); }
      else if (id === 'corral'){ off.width = 64; off.height = 48; fenceTile(oc,'tl',0,0); fenceTile(oc,'h',16,0); fenceTile(oc,'h',32,0); fenceTile(oc,'tr',48,0); fenceTile(oc,'v',0,16); fenceTile(oc,'v',48,16); fenceTile(oc,'bl',0,32); ok(TX.fence) && oc.drawImage(TX.fence, 64, 32, 32, 16, 16, 32, 32, 16); fenceTile(oc,'br',48,32); }
      else if (id === 'patio'){ off.width = 64; off.height = 48; tilePatch(oc, 0, 0, 4, 3); }
      else if (id === 'huerta'){ off.width = 48; off.height = 56; tilePatch(oc, 0, 8, 3, 3); ok(TX.carrot) && [[10,30],[34,30],[10,52],[34,52]].forEach(([x,y]) => oc.drawImage(TX.carrot, 48, 0, 16, 32, x-8, y-30, 16, 32)); }
      else if (id === 'flores'){ off.width = 24; off.height = 16; ok(TX.flower) && [[2,6],[13,2],[10,10]].forEach(([x,y]) => oc.drawImage(TX.flower, x, y)); }
      else if (id === 'pastos'){ off.width = 32; off.height = 16; ok(TX.tuft) && [[0,4],[16,2]].forEach(([x,y]) => oc.drawImage(TX.tuft, x, y)); }
      else if (id === 'rocas'){ off.width = 32; off.height = 32; ok(ROCKS[0]) && oc.drawImage(ROCKS[0], 0, 0, 32, 32); }
      const sc = Math.min(w/off.width, h/off.height); c.drawImage(off, (w-off.width*sc)/2, (h-off.height*sc)/2, off.width*sc, off.height*sc); }
    cv.style.imageRendering = 'pixelated'; });
}

/* ---------- mercado ---------- */
const count = k => G.animals.filter(a => a.kind === k).length;
function pay(p){ const k = S.me; if ((S.gems[k]||0) < p){ toast(`Te faltan ${p-(S.gems[k]||0)} gemas`); return false; } S.gems[k] -= p; return true; }
const freeSlots = () => PLANT_SLOTS.length - G.plants.filter(q => !PLANTS[q.kind].carrot).length;
const freeCarrots = () => CARROT_SLOTS.length - G.plants.filter(q => PLANTS[q.kind].carrot).length;
function marketView(){
  const gems = S.gems[S.me]||0, cats = ['Animales','Plantas','Mejoras'];
  let h = `<div class="row" style="margin-top:6px"><button class="btn sm" onclick="farmGo('farm')">← Granja</button><h2 class="grow" style="text-align:center;font-size:22px">Mercado</h2>${gem(gems)}</div>
    <div class="small muted" style="text-align:center;margin:4px 0 8px">Pagás con las gemas de ${esc(P(S.me).name)}. La granja es de los dos.</div>
    <div class="seg">${cats.map(c => `<button class="${cat===c?'on':''}" onclick="mktSet('${c}')">${c}</button>`).join('')}</div><div class="card"><div class="list">`;
  const row = (pv, name, desc, right) => `<div class="it"><canvas class="pv" ${pv} width="96" height="72" style="width:64px;height:48px;flex:none"></canvas><div class="grow"><b>${name}</b>${desc?`<div class="small muted">${desc}</div>`:''}</div>${right}</div>`;
  const buy = (p, can, fn) => `<button class="btn sm pri" ${gems>=p && can ? '' : 'disabled'} onclick="${fn}">${gem(p)}</button>`;
  if (cat === 'Animales') Object.entries(ANIMALS).forEach(([k,a]) => { const n = count(k);
    h += row(`data-t="animal" data-id="${k}"`, a.n, `${a.d} · tenés ${n}/${a.max}`, n >= a.max ? '<span class="pill">Completo</span>' : buy(a.p, true, `buyAnimal('${k}')`)); });
  if (cat === 'Plantas'){
    h += `<div class="small muted" style="padding:4px 0 8px">Crecen con los días que cumplen. Lugares libres: ${freeSlots()}/${PLANT_SLOTS.length}${own('huerta') ? ` · huerta: ${freeCarrots()}/${CARROT_SLOTS.length}` : ''}</div>`;
    Object.entries(PLANTS).forEach(([k,p]) => { const lock = p.carrot && !own('huerta'), free = p.carrot ? freeCarrots() : freeSlots();
      h += row(`data-t="plant" data-id="${k}"`, p.n, lock ? 'Necesitás la huerta (en Mejoras).' : (p.d || 'Chiquito al plantarlo, grande en una semana.'), lock ? '<span class="pill">🔒</span>' : buy(p.p, free > 0, `buyPlant('${k}')`)); }); }
  if (cat === 'Mejoras') Object.entries(UPS).forEach(([k,u]) => {
    h += row(`data-t="up" data-id="${k}"`, u.n, u.d || '', own(k) ? '<span class="pill veg">✓</span>' : buy(u.p, true, `buyUp('${k}')`)); });
  return h + `</div></div><div class="small muted" style="padding:0 6px">Las gemas salen de las misiones y de cosechar manzanas y zanahorias.</div>`;
}
window.mktSet = c => { cat = c; render(); };
window.farmGo = v => { view = v; render(); scrollTo(0,0); };
window.toggleNight = () => { forceNight = forceNight == null ? !isNight() : null; render(); };
window.buyPlant = k => { const p = PLANTS[k]; if ((p.carrot ? (!own('huerta') || freeCarrots() <= 0) : freeSlots() <= 0) || !pay(p.p)) return;
  G.plants.push({id: uid(), kind: k, born: todayISO()}); save(); confetti(); toast(`🌱 Plantaste: ${p.n}`); render(); };
window.buyUp = k => { if (own(k) || !pay(UPS[k].p)) return; G.own[k] = true; bgDirty = true; save(); confetti(); toast(`✨ ${UPS[k].n} en la granja`); render(); };

/* ---------- adopción con nombre (y color o pelaje) ---------- */
let adSel = null;
window.buyAnimal = k => { const a = ANIMALS[k]; if (count(k) >= a.max || (a.need && !own(a.need))) return; if ((S.gems[S.me]||0) < a.p) return toast(`Te faltan ${a.p-(S.gems[S.me]||0)} gemas`); adoptSheet(k, false); };
function adoptSheet(k, first){
  const a = ANIMALS[k], colors = k === 'gato' ? CAT_COLORS : k === 'caballo' ? HCOATS : null; adSel = colors ? Object.keys(colors)[0] : null;
  const pv = key => `data-t="animal" data-id="${k}" ${k==='gato' ? `data-color="${key}"` : `data-coat="${key}"`}`;
  $('#sheetPan').innerHTML = `<h2 style="margin:4px 0 2px">${first ? '¡Bienvenidos a la granja!' : `Llega: ${a.n.toLowerCase()}`}</h2>
    <div class="small muted">${first ? 'Empiezan con un gatito. Elegí su color y ponele nombre.' : a.d}</div>
    ${colors ? `<div class="adopt">${Object.entries(colors).map(([key,c]) => `<button class="ad ${key===adSel?'on':''}" data-k="${key}" onclick="adPick('${key}')"><canvas class="pv" ${pv(key)} width="96" height="72"></canvas><span>${c.n}</span></button>`).join('')}</div>`
      : `<div style="text-align:center;margin:8px 0"><canvas class="pv" data-t="animal" data-id="${k}" width="96" height="72" style="width:160px;height:120px"></canvas></div>`}
    <label class="small muted" for="adName">¿Cómo se va a llamar?</label><input type="text" id="adName" maxlength="14" placeholder="${first ? 'Michi' : 'Ponele un nombre'}" style="margin-top:4px">
    <div class="row" style="gap:8px;margin-top:12px">${first ? '' : '<button class="btn grow" onclick="closeSheet()">Cancelar</button>'}
    <button class="btn pri grow" onclick="adGo('${k}',${first})">${first ? 'Listo' : `Adoptar · ${a.p} gemas`}</button></div>`;
  $('#sheet').classList.add('show'); paintPreviews();
}
window.adPick = key => { adSel = key; document.querySelectorAll('.ad').forEach(b => b.classList.toggle('on', b.dataset.k === key)); };
window.adGo = (k, first) => {
  const name = ($('#adName').value.trim() || (first ? 'Michi' : ANIMALS[k].n)).slice(0,14);
  if (first){ const c = G.animals[0]; c.name = name; c.color = adSel; G.named = true; }
  else { if (!pay(ANIMALS[k].p)) return; const a = {id: uid(), kind: k, name, born: todayISO()}; if (k === 'gato') a.color = adSel; if (k === 'caballo') a.coat = adSel; G.animals.push(a); }
  save(); closeSheet(); confetti(); toast(`💛 ¡Bienvenido/a, ${name}!`); render(); };
window.renameAnimal = id => { const a = G.animals.find(x => x.id === id);
  $('#sheetPan').innerHTML = `<h2 style="margin:4px 0 8px">Cambiar nombre</h2><input type="text" id="rnName" maxlength="14" value="${esc(a.name)}">
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn grow" onclick="closeSheet()">Cancelar</button><button class="btn pri grow" onclick="rnGo('${id}')">Guardar</button></div>`;
  $('#sheet').classList.add('show'); };
window.rnGo = id => { const v = $('#rnName').value.trim(); if (v){ G.animals.find(x => x.id === id).name = v.slice(0,14); save(); } closeSheet(); render(); };

/* ---------- vista Granja ---------- */
VIEWS.granja = function(){
  if (view === 'market'){ $('#view').innerHTML = marketView(); paintPreviews(); return; }
  const night = isNight(), lv = levels(), c0 = G.animals[0];
  let h = `<div class="row" style="margin-top:6px"><h2 class="grow" style="font-size:24px">La granja</h2>${gem(S.gems[S.me]||0)}</div>
    <div class="card" style="padding:8px"><canvas id="farmCv" width="${W}" height="${H}" style="width:100%;display:block;border-radius:12px;image-rendering:pixelated;touch-action:manipulation"></canvas>
    <div class="small" style="margin:8px 4px 0">${night ? 'Shhh… todos duermen 💤' : G.animals.length === 1 ? `${esc(c0.name || 'Tu gato')} pasea por la granja. Tocalo.` : `${G.animals.length} animales andan por la granja. Tocalos.`}</div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn pri grow" onclick="farmGo('market')">Mercado</button><button class="btn" onclick="toggleNight()">${night ? 'Ver de día' : 'Ver de noche'}</button></div></div>
    <div class="card"><h3>Tus animales <span class="pill" style="margin-left:auto">${G.animals.length}</span></h3><div class="list">`;
  G.animals.forEach(a => { const st = stageOf(a);
    h += `<div class="it"><canvas class="pv" data-t="animal" data-aid="${a.id}" width="96" height="72" style="width:64px;height:48px;flex:none"></canvas><div class="grow"><b>${esc(a.name || 'Sin nombre')}</b> <span class="small muted">· ${st.s.n}</span>
      ${st.next ? `<div class="bar" style="margin-top:5px"><i style="width:${Math.min((st.c-(st.s.min||0))/(st.next.min-(st.s.min||0))*100,100)}%;background:var(--veg)"></i></div><div class="small muted">${st.c}/${st.next.min} días para ${st.next.n.toLowerCase()}</div>` : ''}</div>
      <button class="x" onclick="renameAnimal('${a.id}')" aria-label="Cambiar nombre">✏️</button></div>`; });
  h += `</div><div class="small muted" style="margin-top:6px">Los animales y las plantas crecen cada día que alguno de los dos cumple (70% o más).</div></div>`;
  $('#view').innerHTML = h; paintPreviews(); start();
  if (!G.named && !$('#sheet').classList.contains('show')) setTimeout(() => adoptSheet('gato', true), 400);
};

/* ---------- integración: pestañas, Hoy, Misiones/Logros, créditos ---------- */
TABS.splice(0, TABS.length, ['hoy','🔥','Hoy'],['plan','📅','Plan'],['granja','🐾','Granja'],['misiones','🎯','Misiones'],['compras','🛒','Compras'],['mas','☰','Más']);
if (S.tab === 'logros'){ S.tab = 'misiones'; S.misTab = 'logros'; }
const _mis = VIEWS.misiones, _log = VIEWS.logros;
VIEWS.misiones = function(){
  if (S.misTab === 'logros') _log(); else _mis();
  $('#view').insertAdjacentHTML('afterbegin', `<div class="seg" style="margin:4px 0 6px"><button class="${S.misTab!=='logros'?'on':''}" onclick="S.misTab='mis';save();render()">🎯 Misiones</button><button class="${S.misTab==='logros'?'on':''}" onclick="S.misTab='logros';save();render()">🏅 Logros</button></div>`);
};
window.farmTeaser = function(){
  const c0 = G.animals[0];
  return `<div class="card row" style="gap:12px;cursor:pointer" onclick="go('granja')"><canvas class="pv" data-t="animal" data-aid="${c0.id}" width="96" height="72" style="width:64px;height:48px"></canvas>
    <div class="grow"><b>La granja</b><div class="small muted">${isNight() ? 'Todos duermen 💤' : `${esc(c0.name || 'Tu gatito')}${G.animals.length > 1 ? ` y ${G.animals.length-1} más` : ''} te esperan`}</div></div>${gem(S.gems[S.me]||0)}</div>`;
};
const _hoy = VIEWS.hoy; VIEWS.hoy = function(){ _hoy(); paintPreviews(); };
const _datos = moreDatos; moreDatos = function(){ return _datos() + `<div class="small muted" style="padding:6px">Granja: animales, arbustos y rocas de CraftPix.net (no redistribuibles). Created with asset from "Tiny Forest Farm" by CozyFae — cozy-fae.itch.io. Pasto, cercas, tierra, manzano y zanahorias del sample "Cozy Farm 16x16". Caballos y gato hechos para KetoDuo. Ver CREDITS.md.</div>`; };
render();
})();
