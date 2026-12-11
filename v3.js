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
const PLANTS = {
  rosas:    {n:'Arbusto de flores rosas', p:15, bush: BUSH('Bush_pink_flowers')},
  azules:   {n:'Arbusto de flores azules', p:15, bush: BUSH('Bush_blue_flowers')},
  naranjas: {n:'Arbusto de flores naranjas', p:15, bush: BUSH('Bush_orange_flowers')},
  rojas:    {n:'Arbusto de flores rojas', p:15, bush: BUSH('Bush_red_flowers')},
  helecho:  {n:'Helecho', p:10, bush: BUSH('Fern1')},
  arbusto:  {n:'Arbusto', p:8, bush: BUSH('Bush_simple1')},
  manzano:  {n:'Manzano', p:45, tree:'#d6403a', d:'Cuando madura da manzanas: tocalas y ganás gemas.'},
  limonero: {n:'Limonero', p:45, tree:'#f3d34a', d:'Cuando madura da limones: tocalos y ganás gemas.'},
  ciruelo:  {n:'Ciruelo', p:45, tree:'#7a4ab4', d:'Cuando madura da ciruelas: tocalas y ganás gemas.'},
};
const BUSH_STAGE = [0,3,7], TREE_STAGE = [0,2,5,9,14];
const PLANT_SLOTS = [[52,112],[84,118],[70,142],[98,152],[46,162],[112,176],[92,196],[100,234],[150,234],[180,236],[30,234],[60,234],[10,150],[148,188],[176,192],[110,124]];
const UPS = {
  cucha:    {n:'Cucha del gato', p:0, base:1, d:'Donde duerme tu gato.'},
  bebedero: {n:'Bebedero', p:25, d:'Se llena con el agua que toman ustedes.'},
  comedero: {n:'Comedero con heno', p:25, d:'Se llena con las comidas que tildan.'},
  camino:   {n:'Camino de piedra', p:40},
  rocas:    {n:'Rocas', p:10},
  pozo:     {n:'Pozo de agua', p:60},
  cerco:    {n:'Corral con cerco', p:70, d:'Un corral para los animales grandes.'},
  gallinero:{n:'Gallinero', p:90, d:'Permite comprar pollitos.'},
  estanque: {n:'Estanque', p:120},
  establo:  {n:'Establo', p:150, d:'Permite comprar caballos.'},
  granero:  {n:'Granero', p:250, d:'Permite comprar terneros.'},
  casa:     {n:'Casita de campo', p:300},
  molino:   {n:'Molino', p:350, d:'Con aspas que giran.'},
};
G.own.cucha = true;
G.animals = G.animals.filter(a => ANIMALS[a.kind]); save();

/* ---------- arte propio: terreno y construcciones ---------- */
const WOOD = {o:'#3b2418', d:'#6e3d22', m:'#8f5530', l:'#b0703f'}, ROOF = {o:'#26314a', d:'#3b4a68', m:'#4d5f84', l:'#6a7fa8'};
function planks(c,x,y,w,h){ R(c,x,y,w,h,WOOD.m); for (let i=x; i<x+w; i+=4){ R(c,i,y,1,h,WOOD.d); R(c,i+1,y,1,h,WOOD.l); } R(c,x,y,w,1,WOOD.l); R(c,x,y+h-1,w,1,WOOD.d); }
function roof(c,x,y,w,h){ // techo a dos aguas visto desde arriba
  R(c,x-1,y-1,w+2,h+2,ROOF.o); R(c,x,y,w,h,ROOF.m);
  for (let j=y+2; j<y+h; j+=3) for (let i=x+((j/3|0)%2)*3; i<x+w; i+=6) R(c,i,j,4,1,ROOF.d);
  R(c,x+(w>>1)-1,y,2,h,ROOF.l); R(c,x,y+h-1,w,1,ROOF.d); }
function outline(c,x,y,w,h){ R(c,x-1,y-1,w+2,1,WOOD.o); R(c,x-1,y+h,w+2,1,WOOD.o); R(c,x-1,y,1,h,WOOD.o); R(c,x+w,y,1,h,WOOD.o); }
function shadow(c,x,y,w){ c.fillStyle = 'rgba(20,40,10,.22)'; c.fillRect(x+2,y,w,3); }
const DRAW = {
  cucha:    {x:40, y:74, w:20, h:18, f(c,x,y){ shadow(c,x,y+18,20); planks(c,x+1,y+8,18,10); outline(c,x+1,y+8,18,10); roof(c,x,y,20,9); R(c,x+7,y+11,6,7,'#2a1a12'); R(c,x+7,y+11,6,1,WOOD.o); }},
  bebedero: {x:150, y:206, w:22, h:10, f(c,x,y,lv){ shadow(c,x,y+10,22); R(c,x,y+2,22,7,WOOD.m); outline(c,x,y+2,22,7); R(c,x+2,y+3,18,4,'#2c2a3a'); R(c,x+2,y+3,Math.round(18*(lv??1)),4,'#4f8fd6'); R(c,x+3,y+3,4,1,'#9fd0ff'); R(c,x+1,y+9,2,2,WOOD.o); R(c,x+19,y+9,2,2,WOOD.o); }},
  comedero: {x:180, y:204, w:22, h:12, f(c,x,y,lv){ shadow(c,x,y+12,22); R(c,x,y+4,22,7,WOOD.m); outline(c,x,y+4,22,7); R(c,x+2,y+5,18,4,'#3a2618');
    const n = Math.round(18*(lv??1)); for (let i=0;i<n;i++) R(c,x+2+i,y+3+((i*7)%3),1,6-((i*7)%3),(i%3)?'#e7c14f':'#c99a33'); R(c,x+1,y+11,2,1,WOOD.o); R(c,x+19,y+11,2,1,WOOD.o); }},
  pozo:     {x:104, y:84, w:20, h:24, f(c,x,y){ shadow(c,x,y+24,20); ellipse(c,x+10,y+18,9,5,'#5d6372'); ellipse(c,x+10,y+18,8,4,'#8a93a6'); ellipse(c,x+10,y+17,6,2,'#1f3550');
    R(c,x+1,y+4,2,14,WOOD.o); R(c,x+17,y+4,2,14,WOOD.o); roof(c,x-1,y,22,6); R(c,x+9,y+6,1,7,'#cfc2a6'); R(c,x+8,y+13,3,3,WOOD.l); }},
  gallinero:{x:8, y:98, w:30, h:30, f(c,x,y){ shadow(c,x,y+30,30); planks(c,x+2,y+12,26,15); outline(c,x+2,y+12,26,15); roof(c,x,y,30,13); R(c,x+11,y+18,7,9,'#2a1a12');
    for (let i=0;i<5;i++) R(c,x+12+i,y+27+i,2,1,WOOD.l); R(c,x+21,y+15,5,4,'#f6d36b'); R(c,x+21,y+15,5,1,WOOD.o); }},
  establo:  {x:188, y:6, w:62, h:52, f(c,x,y){ shadow(c,x,y+52,62); planks(c,x+2,y+22,58,29); outline(c,x+2,y+22,58,29); roof(c,x,y,62,23);
    [[7,1],[25,0],[43,1]].forEach(([dx]) => { R(c,x+dx,y+31,13,20,'#2a1a12'); R(c,x+dx,y+31,13,9,WOOD.l); for (let i=0;i<13;i++){ R(c,x+dx+i,y+31+(i*9/13|0),1,1,WOOD.o); R(c,x+dx+12-i,y+31+(i*9/13|0),1,1,WOOD.o); } R(c,x+dx,y+40,13,1,WOOD.o); }); }},
  granero:  {x:92, y:4, w:74, h:62, f(c,x,y){ shadow(c,x,y+62,74); R(c,x+3,y+26,68,35,'#b23a33'); for (let i=x+3;i<x+71;i+=4) R(c,i,y+26,1,35,'#8f2c27'); outline(c,x+3,y+26,68,35); roof(c,x,y,74,27);
    R(c,x+23,y+36,28,25,'#efe6d4'); R(c,x+25,y+38,24,23,'#8f2c27'); for (let k=0;k<23;k++){ R(c,x+25+(k*24/23|0),y+38+k,1,1,'#efe6d4'); R(c,x+48-(k*24/23|0),y+38+k,1,1,'#efe6d4'); } R(c,x+37,y+38,1,23,'#efe6d4');
    R(c,x+31,y+7,12,10,'#efe6d4'); R(c,x+33,y+9,8,8,'#2a1a12'); }},
  casa:     {x:8, y:4, w:70, h:62, f(c,x,y){ shadow(c,x,y+62,70); R(c,x+3,y+28,64,33,'#c9b89a'); for (let j=y+31;j<y+61;j+=5) R(c,x+3,j,64,1,'#ad9c7f'); outline(c,x+3,y+28,64,33); roof(c,x,y,70,29);
    R(c,x+29,y+43,12,18,WOOD.d); R(c,x+29,y+43,12,1,WOOD.o); R(c,x+38,y+52,2,2,'#f0c64a'); [[9],[49]].forEach(([dx]) => { R(c,x+dx,y+36,12,10,'#6d8fb8'); R(c,x+dx,y+36,12,1,WOOD.o); R(c,x+dx+5,y+36,2,10,'#efe6d4'); R(c,x+dx,y+40,12,2,'#efe6d4'); R(c,x+dx-1,y+46,14,2,WOOD.m); });
    for (let i=0;i<64;i+=3) R(c,x+3+i,y+61,2,2,'#4f9a3a'); R(c,x+52,y+2,7,10,'#8a5a40'); R(c,x+52,y+2,7,2,'#5d3b2a'); }},
  molino:   {x:208, y:172, w:44, h:66, f(c,x,y,_,t){ shadow(c,x,y+66,44); R(c,x+12,y+24,20,40,'#8a93a6'); for (let j=y+26;j<y+64;j+=4) for (let i=x+12+((j>>2)%2)*3;i<x+32;i+=6) R(c,i,j,4,1,'#6f7889');
    outline(c,x+12,y+24,20,40); roof(c,x+10,y+14,24,12); R(c,x+18,y+50,8,14,WOOD.d); const cx=x+22, cy=y+22, a=(t||0)*.9;
    for (let k=0;k<4;k++){ const an=a+k*Math.PI/2; for (let r=3;r<22;r++){ const px=cx+Math.cos(an)*r, py=cy+Math.sin(an)*r; R(c,px-1,py-1,3,3,r%4?'#e8d6a8':'#b89a62'); } } R(c,cx-2,cy-2,4,4,WOOD.o); }},
};
function drawGround(c){
  R(c,0,0,W,H,'#6aac4e'); const r = rng(5);
  for (let i=0;i<900;i++){ const x=r()*W|0, y=r()*H|0; R(c,x,y,1,1, r()<.5 ? '#5f9e45' : '#78ba59'); }
  for (let i=0;i<60;i++){ const x=r()*W|0, y=r()*H|0; R(c,x,y,1,3,'#4f8a39'); R(c,x+2,y+1,1,2,'#4f8a39'); R(c,x-2,y+1,1,2,'#4f8a39'); R(c,x+1,y,1,1,'#8fcf6c'); }
  [[200,140,16,9],[60,176,12,7],[150,104,10,6]].forEach(([x,y,rx,ry]) => { ellipse(c,x,y,rx+1,ry+1,'#7a5332'); ellipse(c,x,y,rx,ry,'#a7713f'); for (let i=0;i<12;i++) R(c,x-rx+4+r()*(rx*2-8),y-ry+2+r()*(ry*2-4),2,1,'#8b5a33'); });
}
function drawPath(c){
  for (let y=0;y<H;y+=1){ R(c,120,y,18,1,'#a7713f'); } for (let x=0;x<W;x++) R(c,x,66,W,14,'#a7713f');
  const r = rng(11); const stone = (x,y) => { const w=4+r()*4|0, h=3+r()*3|0; R(c,x-1,y-1,w+2,h+2,'#4d5a74'); R(c,x,y,w,h,'#8494b4'); R(c,x,y,w-1,1,'#a9b6d2'); };
  for (let y=0;y<H;y+=6) for (let x=121;x<136;x+=7) stone(x+(r()*2|0), y+(r()*2|0));
  for (let x=0;x<W;x+=7) for (let y=68;y<78;y+=6) stone(x+(r()*2|0), y+(r()*2|0));
}
function drawPond(c){ const x=14, y=172, w=70, h=44;
  R(c,x-3,y-3,w+6,h+6,'#6b4a2e'); for (let i=x-3;i<x+w+3;i+=5){ R(c,i,y-3,4,3,'#8c6a46'); R(c,i,y+h,4,3,'#8c6a46'); } for (let j=y;j<y+h;j+=5){ R(c,x-3,j,3,4,'#8c6a46'); R(c,x+w,j,3,4,'#8c6a46'); }
  R(c,x,y,w,h,'#2f5fb0'); R(c,x,y,w,3,'#244d92'); const r = rng(3); for (let i=0;i<22;i++) R(c,x+3+r()*(w-10),y+5+r()*(h-8),4+r()*5|0,1,'#7fb2f0'); }
function drawFence(c){ const x0=138, y0=88, x1=250, y1=170;
  const post = (x,y) => { R(c,x,y,3,8,WOOD.o); R(c,x+1,y+1,1,6,WOOD.l); };
  for (let x=x0;x<=x1;x+=8){ post(x,y0-6); post(x,y1-6); } R(c,x0,y0-4,x1-x0+3,2,WOOD.m); R(c,x0,y0-1,x1-x0+3,1,WOOD.d); R(c,x0,y1-4,x1-x0+3,2,WOOD.m); R(c,x0,y1-1,x1-x0+3,1,WOOD.d);
  for (let y=y0;y<=y1;y+=7){ post(x0,y-6); post(x1,y-6); } R(c,x0+1,y0-4,1,y1-y0,WOOD.m); R(c,x1+1,y0-4,1,y1-y0,WOOD.m);
  R(c,x0-1,118,5,24,'#6aac4e'); R(c,x0,120,3,2,WOOD.l); R(c,x0,136,3,2,WOOD.l); }
const ROCKS = [img('assets/rock/Rock2_grass_shadow_dark1.png'), img('assets/rock/Rock5_grass_shadow2.png'), img('assets/rock/Rock6_grass_shadow1.png')];
function drawTree(c, x, y, stage, fruit, showFruit){ // árbol propio en 5 etapas; x,y = base del tronco
  const sz = [5,8,12,16,17][stage], th = [3,5,8,11,11][stage];
  ellipse(c,x,y,sz*.8|0,2,'rgba(20,40,10,.25)');
  R(c,x-1,y-th,3,th,'#6b3f22'); R(c,x-1,y-th,1,th,'#8a5530'); if (stage>1){ R(c,x-3,y-1,2,1,'#6b3f22'); R(c,x+2,y-1,2,1,'#6b3f22'); }
  const cy = y-th-sz*.7, blobs = stage<1 ? [[0,0,1]] : [[0,0,1],[-.55,.25,.7],[.55,.25,.7],[0,-.45,.75],[-.35,-.3,.6],[.4,-.25,.6]];
  blobs.forEach(([dx,dy,s]) => ellipse(c, x+dx*sz|0, cy+dy*sz|0, s*sz*.62+1|0, s*sz*.55+1|0, '#24532a'));
  blobs.forEach(([dx,dy,s]) => ellipse(c, x+dx*sz|0, cy+dy*sz|0, s*sz*.62|0, s*sz*.55|0, '#3f8a3c'));
  blobs.forEach(([dx,dy,s]) => ellipse(c, x+dx*sz-1|0, cy+dy*sz-1|0, s*sz*.38|0, s*sz*.32|0, '#5aa84a'));
  const r = rng(x*7+y); for (let i=0;i<sz*2;i++) R(c, x-sz*.7+r()*sz*1.4, cy-sz*.6+r()*sz*1.1, 1,1, r()<.5 ? '#78c25c' : '#2f6e31');
  if (stage === 4 && showFruit){ const f = rng(x+y*3); for (let i=0;i<9;i++){ const fx=x-sz*.6+f()*sz*1.2, fy=cy-sz*.45+f()*sz*.9; R(c,fx,fy,3,3,'#2a1a12'); R(c,fx,fy,2,2,fruit); R(c,fx,fy,1,1,'#fff7'); } }
}

/* ---------- capa fija ---------- */
let bg = null, bgDirty = true;
function buildBg(){
  bg = bg || document.createElement('canvas'); bg.width = W; bg.height = H; const c = bg.getContext('2d'); c.imageSmoothingEnabled = false;
  drawGround(c); if (own('camino')) drawPath(c); if (own('estanque')) drawPond(c);
  if (own('rocas')) [[8,62,0],[176,176,1],[64,90,2]].forEach(([x,y,i]) => ok(ROCKS[i]) && c.drawImage(ROCKS[i], x-16, y-16, 32, 32));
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
function home(a){ return a.kind === 'gato' ? [50,96] : a.kind === 'gallina' ? [24,132] : a.kind === 'caballo' ? [218,64] : a.kind === 'ternero' ? [130,70] : [128,150]; }
function actor(a){ return actors[a.id] ??= {x: 60 + Math.random()*140, y: 110 + Math.random()*100, tx:0, ty:0, mode:'idle', t: 1 + Math.random()*3, dir:'S', fi:0, ft:0}; }
function pick(a, ac){
  const r = Math.random(), lv = levels(), big = /caballo|ternero|oveja|chancho/.test(a.kind);
  if (r < .15 && own('bebedero') && lv.w > 0){ ac.tx = 160 + Math.random()*6; ac.ty = 224; ac.goal = 'eat'; }
  else if (r < .3 && own('comedero') && lv.f > 0){ ac.tx = 190 + Math.random()*6; ac.ty = 224; ac.goal = 'eat'; }
  else if (big && own('cerco') && r < .75){ ac.tx = 150 + Math.random()*90; ac.ty = 100 + Math.random()*64; ac.goal = null; }
  else { let n = 0; do { ac.tx = 16 + Math.random()*224; ac.ty = 96 + Math.random()*136; } while (blocked(ac.tx, ac.ty) && ++n < 20); ac.goal = null; }
}
function blocked(x, y){ // no pisar el estanque ni meterse dentro de las construcciones
  const B = [[0,0,W,82]]; if (own('estanque')) B.push([8,166,84,224]); if (own('gallinero')) B.push([6,96,40,130]); if (own('pozo')) B.push([102,84,126,110]); if (own('molino')) B.push([206,172,254,240]);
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
function draw(c){
  c.imageSmoothingEnabled = false; if (bgDirty) buildBg(); c.drawImage(bg, 0, 0);
  const lv = levels(), night = isNight(), items = [];
  if (own('cerco')) items.push([88, cx => drawFence(cx)]);
  Object.entries(DRAW).forEach(([id,d]) => { if (own(id)) items.push([d.y + d.h, cx => d.f(cx, d.x, d.y, id === 'bebedero' ? lv.w : id === 'comedero' ? lv.f : null, tm)]); });
  G.plants.forEach((p,i) => { const [x,y] = PLANT_SLOTS[i] || [0,0], def = PLANTS[p.kind], cd = care(p.born);
    if (def.bush){ const s = cd >= BUSH_STAGE[2] ? 2 : cd >= BUSH_STAGE[1] ? 1 : 0, im = def.bush[s]; items.push([y, cx => ok(im) && cx.drawImage(im, Math.round(x - im.naturalWidth/2), Math.round(y - im.naturalHeight*.8))]); }
    else { let s = 0; TREE_STAGE.forEach((m,j) => { if (cd >= m) s = j; }); items.push([y, cx => drawTree(cx, x, y, s, def.tree, G.harvest[p.id] !== todayISO())]); } });
  if (!night) G.animals.forEach(a => { const ac = actor(a); items.push([ac.y, cx => drawAnimal(cx, a, ac.x, ac.y, ac.mode, ac.dir, ac.fi)]); });
  items.sort((p,q) => p[0] - q[0]).forEach(([,f]) => f(c));
  hearts.forEach(h => { const y = h.y - (1.2 - h.t)*10; c.fillStyle = '#ff5d7a'; [[0,0],[2,0],[-1,1],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[1,3]].forEach(([x,yy]) => c.fillRect((h.x|0)+x-1,(y|0)+yy,1,1)); });
  const hr = new Date().getHours();
  if (forceNight == null && (hr === 19 || hr === 7)){ c.fillStyle = 'rgba(255,140,60,.15)'; c.fillRect(0,0,W,H); }
  if (night){ c.fillStyle = 'rgba(14,20,58,.58)'; c.fillRect(0,0,W,H); const s = rng(9); for (let i=0;i<26;i++){ c.fillStyle = s()<.5 ? '#fff' : '#cfd8ff'; c.fillRect(s()*W|0, s()*H|0, 1, 1); }
    const homes = [['cucha',50,72]]; if (G.animals.some(a => a.kind === 'gallina') && own('gallinero')) homes.push(['gallinero',22,96]);
    if (G.animals.some(a => a.kind === 'caballo') && own('establo')) homes.push(['establo',218,6]); if (G.animals.some(a => a.kind === 'ternero') && own('granero')) homes.push(['granero',128,4]);
    homes.forEach(([,x,y]) => drawZ(c, x, y)); if (own('casa')){ R(c,17,40,12,10,'rgba(255,214,107,.85)'); R(c,57,40,12,10,'rgba(255,214,107,.85)'); } }
}
function start(){
  cancelAnimationFrame(raf); const cv = document.getElementById('farmCv'); if (!cv) return; const ctx = cv.getContext('2d'); let last = performance.now();
  const loop = now => { if (!document.body.contains(cv)) return; const dt = Math.min((now-last)/1000, .1); last = now; if (!isNight()) step(dt); else tm += dt; draw(ctx); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  cv.onclick = e => { const b = cv.getBoundingClientRect(), x = (e.clientX-b.left)/b.width*W, y = (e.clientY-b.top)/b.height*H;
    // cosecha de frutas
    const ti = G.plants.findIndex((p,i) => PLANTS[p.kind].tree && Math.abs(PLANT_SLOTS[i][0]-x) < 14 && y < PLANT_SLOTS[i][1] && y > PLANT_SLOTS[i][1]-40);
    if (ti >= 0){ const p = G.plants[ti], cd = care(p.born);
      if (cd >= TREE_STAGE[4] && G.harvest[p.id] !== todayISO()){ G.harvest[p.id] = todayISO(); S.gems[S.me] = (S.gems[S.me]||0) + 3; save(); hearts.push({x:PLANT_SLOTS[ti][0], y:PLANT_SLOTS[ti][1]-30, t:1.2}); toast(`🧺 Cosechaste ${PLANTS[p.kind].n.toLowerCase()}: +3 gemas`); render(); return; }
      if (cd < TREE_STAGE[4]) return toast(`🌱 ${PLANTS[p.kind].n}: da fruta a los ${TREE_STAGE[4]} días de cuidado (${cd}/${TREE_STAGE[4]})`); }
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
    else if (t === 'plant'){ const def = PLANTS[id]; if (def.bush){ const im = def.bush[2]; ok(im) && c.drawImage(im, (w-im.naturalWidth*h/64)/2, 0, im.naturalWidth*h/64, im.naturalHeight*h/64); } else drawTreePreview(c, w, h, def.tree); }
    else if (t === 'up'){ const d = DRAW[id]; if (d){ const s = Math.min(w/(d.w+4), h/(d.h+4)), off = document.createElement('canvas'); off.width = d.w+8; off.height = d.h+8; const oc = off.getContext('2d'); d.f(oc, 4, 4, 1, 0);
        c.drawImage(off, (w - off.width*s)/2, (h - off.height*s)/2, off.width*s, off.height*s); }
      else { const off = document.createElement('canvas'); off.width = 64; off.height = 48; const oc = off.getContext('2d'); oc.save(); oc.translate(id==='cerco'?-150:id==='camino'?-104:id==='estanque'?-8:id==='rocas'?0:0, id==='cerco'?-78:id==='camino'?-56:id==='estanque'?-170:id==='rocas'?-40:0);
        if (id === 'cerco') drawFence(oc); else if (id === 'camino') drawPath(oc); else if (id === 'estanque') drawPond(oc); else if (id === 'rocas') ok(ROCKS[0]) && oc.drawImage(ROCKS[0], 16, 56, 32, 32); oc.restore();
        c.drawImage(off, 0, 0, w, h); } }
    cv.style.imageRendering = 'pixelated'; });
}
function drawTreePreview(c, w, h, fruit){ const off = document.createElement('canvas'); off.width = 40; off.height = 48; const oc = off.getContext('2d'); drawTree(oc, 20, 46, 4, fruit, true); c.drawImage(off, (w - h*40/48)/2, 0, h*40/48, h); }

/* ---------- mercado ---------- */
const count = k => G.animals.filter(a => a.kind === k).length;
function pay(p){ const k = S.me; if ((S.gems[k]||0) < p){ toast(`Te faltan ${p-(S.gems[k]||0)} gemas`); return false; } S.gems[k] -= p; return true; }
function marketView(){
  const gems = S.gems[S.me]||0, cats = ['Animales','Plantas','Mejoras'];
  let h = `<div class="row" style="margin-top:6px"><button class="btn sm" onclick="farmGo('farm')">← Granja</button><h2 class="grow" style="text-align:center;font-size:22px">Mercado</h2>${gem(gems)}</div>
    <div class="small muted" style="text-align:center;margin:4px 0 8px">Pagás con las gemas de ${esc(P(S.me).name)}. La granja es de los dos.</div>
    <div class="seg">${cats.map(c => `<button class="${cat===c?'on':''}" onclick="mktSet('${c}')">${c}</button>`).join('')}</div><div class="card"><div class="list">`;
  const row = (pv, name, desc, right) => `<div class="it"><canvas class="pv" ${pv} width="96" height="72" style="width:64px;height:48px;flex:none"></canvas><div class="grow"><b>${name}</b>${desc?`<div class="small muted">${desc}</div>`:''}</div>${right}</div>`;
  const buy = (p, can, fn) => `<button class="btn sm pri" ${gems>=p && can ? '' : 'disabled'} onclick="${fn}">${gem(p)}</button>`;
  if (cat === 'Animales') Object.entries(ANIMALS).forEach(([k,a]) => { const n = count(k), lock = a.need && !own(a.need);
    h += row(`data-t="animal" data-id="${k}"`, a.n, lock ? `Necesitás: ${UPS[a.need].n.toLowerCase()}` : `${a.d} · tenés ${n}/${a.max}`, n >= a.max ? '<span class="pill">Completo</span>' : lock ? '<span class="pill">🔒</span>' : buy(a.p, true, `buyAnimal('${k}')`)); });
  if (cat === 'Plantas'){ const free = PLANT_SLOTS.length - G.plants.length;
    h += `<div class="small muted" style="padding:4px 0 8px">Crecen con los días que cumplen. Lugares libres: ${free}/${PLANT_SLOTS.length}</div>`;
    Object.entries(PLANTS).forEach(([k,p]) => { h += row(`data-t="plant" data-id="${k}"`, p.n, p.d || 'Chiquito al plantarlo, grande en una semana.', buy(p.p, free > 0, `buyPlant('${k}')`)); }); }
  if (cat === 'Mejoras') Object.entries(UPS).forEach(([k,u]) => { if (u.base) return;
    h += row(`data-t="up" data-id="${k}"`, u.n, u.d || '', own(k) ? '<span class="pill veg">✓</span>' : buy(u.p, true, `buyUp('${k}')`)); });
  return h + `</div></div><div class="small muted" style="padding:0 6px">Las gemas salen de las misiones y de cosechar fruta de los árboles.</div>`;
}
window.mktSet = c => { cat = c; render(); };
window.farmGo = v => { view = v; render(); scrollTo(0,0); };
window.toggleNight = () => { forceNight = forceNight == null ? !isNight() : null; render(); };
window.buyPlant = k => { if (G.plants.length >= PLANT_SLOTS.length || !pay(PLANTS[k].p)) return; G.plants.push({id: uid(), kind: k, born: todayISO()}); save(); confetti(); toast(`🌱 Plantaste: ${PLANTS[k].n}`); render(); };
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
    ${own('bebedero') || own('comedero') ? `<div class="row small" style="margin:6px 4px 0;gap:12px">${own('bebedero') ? `<span class="grow">Bebedero <b>${Math.round(lv.w*100)}%</b></span>` : ''}${own('comedero') ? `<span class="grow">Comedero <b>${Math.round(lv.f*100)}%</b></span>` : ''}</div>` : ''}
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
const _datos = moreDatos; moreDatos = function(){ return _datos() + `<div class="small muted" style="padding:6px">Granja: animales, arbustos y rocas de CraftPix.net (licencia CraftPix, no redistribuibles); caballos, gato, árboles, terreno y edificios hechos para KetoDuo. Ver CREDITS.md.</div>`; };
render();
})();
