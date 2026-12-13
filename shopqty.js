/* ===== KetoDuo · cantidades para la lista de compras =====
   Lee los menús (y las recetas que nombran) y saca cada producto concreto con su cantidad:
   "fetas de jamón cocido: 3 unidades" → Jamón cocido 60 g. Suma la semana y redondea para comprar. */
// [sección, nombre, regex, tipo de medida ('g', 'ml' o 'u'), cantidad por defecto si no dice, equivalencias]
const SQ = [
  ['🥩 Carnicería', 'Carne de vaca', /\b(carne de vaca|carne vacuna|carne(?! (picada|molida|o pollo))|bife(?! de pollo)|asado|cuadril|peceto|lomo(?! de cerdo)|colita|vac[ií]o|matambre|nalga)\b/, 'g', 250, {porcion: 250, unidad: 250}],
  ['🥩 Carnicería', 'Carne picada', /\b(carne picada|carne molida|hamburguesas?(?! de (?!carne)| veget))\b/, 'g', 200, {unidad: 120}],
  ['🥩 Carnicería', 'Pollo', /\b(pollo|pechugas?|suprema|muslos?)\b/, 'g', 250, {unidad: 200, filet: 200, porcion: 250}],
  ['🥩 Carnicería', 'Cerdo', /\b(cerdo|costeletas?|bondiola|pechito)\b/, 'g', 250, {unidad: 250, porcion: 250}],
  ['🐟 Pescadería', 'Pescado (merluza u otro)', /\b(pescado|merluza|salm[oó]n|filet(e)? de merluza|abadejo)\b/, 'g', 250, {unidad: 200, filet: 200}],
  ['🧀 Fiambrería y lácteos', 'Jamón cocido', /\bjam[oó]n(?! crudo)( cocido)?\b/, 'g', 40, {feta: 20, unidad: 20, rollo: 20}],
  ['🧀 Fiambrería y lácteos', 'Jamón crudo', /\bjam[oó]n crudo\b/, 'g', 30, {feta: 15, unidad: 15}],
  ['🧀 Fiambrería y lácteos', 'Queso tybo / de máquina', /\b(queso )?(tybo|de m[aá]quina|en fetas|dambo|gouda)\b/, 'g', 40, {feta: 20, unidad: 20, rollo: 20}],
  ['🧀 Fiambrería y lácteos', 'Queso cremoso / port salut', /\b(queso )?(cremoso|port salut|fresco)\b/, 'g', 50, {porcion: 50, unidad: 30}],
  ['🧀 Fiambrería y lácteos', 'Mozzarella', /\b(mozz?arr?ella|muzz?arr?ella|muzza)\b/, 'g', 50, {taza: 100, unidad: 30}],
  ['🧀 Fiambrería y lácteos', 'Queso rallado o en hebras', /\b(queso rallado|rallado|parmesano|reggianito|sardo|queso en hebras|hebras)\b/, 'g', 20, {cda: 10, cdita: 4, taza: 80}],
  ['🧀 Fiambrería y lácteos', 'Queso crema / untable', /\b(queso crema|queso untable|untable|casancrem|finlandia|philadelphia)\b/, 'g', 30, {cda: 20, cdita: 7}],
  ['🧀 Fiambrería y lácteos', 'Ricota', /\bricott?a\b/, 'g', 100, {cda: 30, taza: 240}],
  ['🧀 Fiambrería y lácteos', 'Queso de cabra / azul / brie', /\b(queso de cabra|roquefort|queso azul|brie|camembert)\b/, 'g', 50, {}],
  ['🧀 Fiambrería y lácteos', 'Provoleta', /\bprovoleta\b/, 'g', 100, {unidad: 100}],
  ['🧀 Fiambrería y lácteos', 'Queso (el que prefieran)', /\bquesos?\b/, 'g', 50, {feta: 20, unidad: 30, porcion: 50, cda: 10}],
  ['🧀 Fiambrería y lácteos', 'Crema de leche', /\b(crema( de leche)?(?! de (cacao|man[ií]|almendra|coco|zapallo|calabaza|verdura))|bulletproof|bulletrof|caf[eé] bomba|capp?uccino)\b/, 'ml', 30, {cda: 15, cdita: 5, taza: 240, chorrito: 15}],
  ['🧀 Fiambrería y lácteos', 'Manteca', /\b(manteca|ghee|enmantecad)\w*/, 'g', 10, {cda: 14, cdita: 5}],
  ['🧀 Fiambrería y lácteos', 'Yogur griego', /\byogh?urt?\b/, 'u', 1, {pote: 1, unidad: 1}],
  ['🥚 Granja', 'Huevos', /\b(huevos?|claras?|yemas?|omelett?e?s?|tortillas?(?! de (harina|ma[ií]z))|revuelto)\b/, 'u', 2, {unidad: 1}],
  ['🥬 Verdulería', 'Tomate', /\btomates?(?! (disecados?|secos?|cherry))\b/, 'u', 1, {unidad: 1, rodaja: .15, g: 1 / 120}],
  ['🥬 Verdulería', 'Tomates cherry', /\b(tomates? )?cherr?y\b/, 'g', 80, {unidad: 12}],
  ['🥬 Verdulería', 'Lechuga', /\blechugas?\b/, 'u', .3, {planta: 1, plato: .3}],
  ['🥬 Verdulería', 'Rúcula', /\br[uú]cula\b/, 'u', .3, {atado: 1, plato: .5}],
  ['🥬 Verdulería', 'Espinaca', /\bespinacas?\b/, 'u', .4, {atado: 1, hoja: .05, taza: .15, plato: .5}],
  ['🥬 Verdulería', 'Acelga', /\bacelgas?\b/, 'u', .4, {atado: 1, hoja: .05}],
  ['🥬 Verdulería', 'Cebolla', /\bcebollas?(?! de verdeo)\b/, 'u', .5, {unidad: 1}],
  ['🥬 Verdulería', 'Cebolla de verdeo', /\b(verdeo|cebolla de verdeo)\b/, 'u', .5, {atado: 1, g: 1 / 100}],
  ['🥬 Verdulería', 'Morrón', /\b(morr[oó]n(es)?|pimientos?(?! negro))\b/, 'u', .5, {unidad: 1}],
  ['🥬 Verdulería', 'Zapallito', /\b(zapallitos?|zucc?h?ini)\b/, 'u', 1, {unidad: 1, g: 1 / 200}],
  ['🥬 Verdulería', 'Berenjena', /\bberenjenas?\b/, 'u', 1, {unidad: 1, g: 1 / 250}],
  ['🥬 Verdulería', 'Brócoli', /\br[oó]coli\b/, 'g', 150, {taza: 90, unidad: 500}],
  ['🥬 Verdulería', 'Coliflor', /\bcoliflor\b/, 'g', 200, {taza: 100, unidad: 800}],
  ['🥬 Verdulería', 'Repollo', /\brepollo\b|\bensalada col\b/, 'u', .25, {unidad: 1}],
  ['🥬 Verdulería', 'Palta', /\bpaltas?\b/, 'u', .5, {unidad: 1}],
  ['🥬 Verdulería', 'Pepino', /\bpepinos?\b/, 'u', .5, {unidad: 1}],
  ['🥬 Verdulería', 'Champiñones', /\b(champi[nñ]o\w*|hongos)\b/, 'g', 100, {taza: 70}],
  ['🥬 Verdulería', 'Limón', /\blim[oó]n(es)?|limonada\b/, 'u', .5, {unidad: 1, cda: .1}],
  ['🥬 Verdulería', 'Ajo', /\bajos?\b/, 'u', 1, {diente: 1, unidad: 1}],
  ['🥬 Verdulería', 'Frutillas / arándanos', /\b(frutillas?|ar[aá]ndanos?|frambuesas?|frutos rojos)\b/, 'g', 60, {taza: 150, unidad: 12}],
  ['🥬 Verdulería', 'Zapallo / coreanito', /\b(zapallo|calabaza|anco|coreanito)\b/, 'g', 300, {unidad: 1000, rodaja: 100, taza: 150}],
  ['🥬 Verdulería', 'Puerro', /\bpuerros?\b/, 'u', 1, {unidad: 1}],
  ['🥬 Verdulería', 'Apio', /\bapio\b/, 'u', .25, {unidad: 1}],
  ['🥬 Verdulería', 'Jengibre', /\bjengibre\b/, 'g', 10, {}],
  ['🥬 Verdulería', 'Menta', /\bmenta\b/, 'u', .25, {atado: 1, hoja: .02}],
  ['🥬 Verdulería', 'Perejil / albahaca', /\b(perejil|albahaca|cilantro)\b/, 'u', .25, {atado: 1, hoja: .02, cda: .05}],
  ['🥬 Verdulería', 'Espárragos', /\besp[aá]rragos?\b/, 'u', .5, {atado: 1}],
  ['🥬 Verdulería', 'Manzana verde', /\bmanzanas?\b/, 'u', 1, {unidad: 1}],
  ['🥬 Verdulería', 'Kiwi', /\bkiwis?\b/, 'u', 1, {unidad: 1}],
  ['🛒 Almacén', 'Tomate al natural (lata)', /\btomates? al natural\b/, 'u', .5, {lata: 1}],
  ['🛒 Almacén', 'Tomates secos', /\btomates? (secos?|disecados?)\b/, 'g', 20, {unidad: 5}],
  ['🌰 Dietética', 'Semillas de lino', /\bsemillas de lino\b/, 'g', 8, {cda: 10, cdita: 3}],
  ['🌰 Dietética', 'Psyllium', /\b(psyllium|psilio)\b/, 'g', 5, {cda: 5, cdita: 2}],
  // de despensa: no se calcula cantidad, solo se avisa que hace falta tener
  ['🛒 Almacén', 'Aceite de oliva', /\baceite\b(?! de coco)/, 'ml', 10, {cda: 13, cdita: 5, chorrito: 10}],
  ['🌰 Dietética', 'Polvo de hornear', /\bpolvo (de|para) hornear\b/, 'x'],
  ['🌰 Dietética', 'Bicarbonato', /\bbicarbonato\b/, 'x'],
  ['🌰 Dietética', 'Cúrcuma', /\bc[uú]rcuma\b/, 'x'],
  ['🌰 Dietética', 'Edulcorante', /\b(edulcorante|eritritol|stevia|xilitol)\b/, 'x'],
  ['🌰 Dietética', 'Sal rosada o marina', /\bsal\b/, 'x'],
  ['🌰 Dietética', 'Condimentos (pimienta, orégano, provenzal)', /\b(pimienta|or[eé]gano|provenzal|comino|piment[oó]n|canela|nuez moscada|ajo en polvo|cebolla en polvo)\b/, 'x'],
  ['🛒 Almacén', 'Vinagre', /\bvinagre\b/, 'x'],
  ['🌰 Dietética', 'Almendras', /\balmendras?(?! (molidas|harina))\b/, 'g', 20, {unidad: 1.2}],
  ['🌰 Dietética', 'Nueces', /\bnuez|nueces\b/, 'g', 25, {unidad: 5, mitad: 2.5}],
  ['🌰 Dietética', 'Semillas de chía', /\bch[ií]a\b/, 'g', 12, {cda: 12, cdita: 4}],
  ['🌰 Dietética', 'Harina de lino / almendras / coco', /\b(harina de (lino|almendras?|coco)|lino|pan de lino|pan keto|bud[ií]n|muffin)\b/, 'g', 30, {cda: 8, taza: 100}],
  ['🌰 Dietética', 'Coco rallado', /\b(coco rallado|coquitos?|cokitos?|bombas? de coco)\b/, 'g', 30, {cda: 7, taza: 80, unidad: 10}],
  ['🛒 Almacén', 'Aceite de coco', /\baceite de coco\b/, 'ml', 10, {cda: 13, cdita: 5}],
  ['🛒 Almacén', 'Aceite de oliva', /\b(aceite de oliva|oliva)\b/, 'ml', 10, {cda: 13, cdita: 5, chorrito: 10}],
  ['🛒 Almacén', 'Café', /\bcaf[eé](?![a-z])|bulletproof|bulletrof|capp?uccino/, 'u', 1, {taza: 1, unidad: 1}],
  ['🛒 Almacén', 'Cacao amargo', /\b(cacao|chocolat\w*)\b/, 'g', 8, {cdita: 4, cda: 8}],
  ['🛒 Almacén', 'Aceitunas', /\baceitunas?\b/, 'u', 6, {unidad: 1}],
  ['🛒 Almacén', 'Mayonesa', /\bmayonesa\b/, 'g', 28, {cda: 14, taza: 220}],
  ['🛒 Almacén', 'Mostaza', /\bmostaza\b/, 'g', 10, {cda: 10, cdita: 5}],
  ['🛒 Almacén', 'Gelatina light (sobres)', /\bgelatina\b/, 'u', .25, {taza: .25, unidad: .25}],
  ['🛒 Almacén', 'Atún', /\bat[uú]n\b/, 'u', 1, {lata: 1, unidad: 1}],
  ['🛒 Almacén', 'Tofu', /\btofu\b/, 'g', 150, {unidad: 150}],
  ['🛒 Almacén', 'Salsa de tomate', /\b(salsa de tomate|pur[eé] de tomate|salsa roja|napolitana|tuco)\b/, 'g', 60, {taza: 240, cda: 15}],
];
const SQ_RE = SQ.map(([sec, name, re, kind, def = 0, eq = {}]) => ({sec, name, re: new RegExp(re.source, 'g'), kind, def, eq}));
const NUMW = {medio: .5, media: .5, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12};
const QTY = '(\\d+(?:[.,]\\d+)?(?:\\s*\\/\\s*\\d+)?|½|¼|¾|medio|media|una|un|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce)\\s*(kg|kilos?|grs?|gramos?|g|cc|ml|litros?|l|cdas?|cucharadas?|cditas?|cdtas?|cucharaditas?|tazas?|fetas?|unidades?|unid|u|latas?|potes?|filetes?|filet|porci[oó]n(?:es)?|rodajas?|dientes?|hojas?|plantas?|platos?|atados?|rollos?|mitades?|chorritos?)?\\b';
function sqNum(s){
  if (NUMW[s] != null) return NUMW[s]; if (s === '½') return .5; if (s === '¼') return .25; if (s === '¾') return .75;
  const f = s.match(/^(\d+)\s*\/\s*(\d+)$/); if (f) return +f[1] / +f[2];
  return parseFloat(s.replace(',', '.'));
}
function sqUnit(u){
  u = (u || '').toLowerCase();
  if (/^(kg|kilo)/.test(u)) return ['g', 1000]; if (/^(g|gr|gramo)/.test(u)) return ['g', 1]; if (/^(cc|ml)$/.test(u)) return ['ml', 1]; if (/^(l|litro)/.test(u)) return ['ml', 1000];
  if (/^(cditas?|cdtas?|cucharaditas?)$/.test(u)) return ['cdita']; if (/^(cdas?|cucharadas?)$/.test(u)) return ['cda'];
  if (/^taza/.test(u)) return ['taza']; if (/^feta/.test(u)) return ['feta']; if (/^lata/.test(u)) return ['lata']; if (/^pote/.test(u)) return ['pote'];
  if (/^filet/.test(u)) return ['filet']; if (/^porci/.test(u)) return ['porcion']; if (/^rodaja/.test(u)) return ['rodaja']; if (/^diente/.test(u)) return ['diente'];
  if (/^hoja/.test(u)) return ['hoja']; if (/^planta/.test(u)) return ['planta']; if (/^plato/.test(u)) return ['plato']; if (/^atado/.test(u)) return ['atado']; if (/^rollo/.test(u)) return ['rollo'];
  if (/^mitad/.test(u)) return ['mitad']; if (/^chorrito/.test(u)) return ['chorrito'];
  return ['unidad'];
}
// convierte cantidad + unidad a la medida del producto ('g', 'ml' o 'u'); null si no se puede
function sqConvert(p, n, unit){
  if (p.kind === 'x') return 0;
  const [u, mult] = sqUnit(unit);
  if (u === 'g' || u === 'ml'){ if (p.kind === 'u') return p.eq.g ? n * mult * p.eq.g : null; return n * mult; }
  if (p.eq[u] != null) return n * p.eq[u];
  if (u === 'unidad' && p.kind === 'u') return n;
  return null;
}
// productos y cantidades de un texto (menú o ingredientes de receta)
function sqExtract(text){
  const t = String(text).toLowerCase().replace(/\s+/g, ' '), hits = [];
  SQ_RE.forEach(p => { p.re.lastIndex = 0; let m; while ((m = p.re.exec(t))) hits.push({p, s: m.index, e: m.index + m[0].length}); });
  // si un tramo lo tomó un producto más específico (ej. "queso tybo"), el genérico ("queso") no cuenta
  hits.sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
  const CHEESE = /^Queso|Mozzarella|Ricota|Provoleta/;
  hits.splice(0, hits.length, ...hits.filter(h => h.p.name !== 'Queso (el que prefieran)' || !hits.some(o => o !== h && CHEESE.test(o.p.name) && o.p.name !== h.p.name && Math.abs(o.s - h.s) < 30)));
  const kept = []; hits.forEach(h => { if (!kept.some(k => h.s < k.e && h.e > k.s && k.p !== h.p) && !kept.some(k => k.p === h.p && Math.abs(k.s - h.s) < 30)) kept.push(h); });
  // "lechuga o rúcula", "pollo o pescado": es una u otra, se cuenta la primera
  for (let i = kept.length - 1; i > 0; i--) if (/^\s*,?\s*o\s+$/.test(t.slice(kept[i - 1].e, kept[i].s)) && kept[i].p.kind !== 'x') kept.splice(i, 1);
  const out = new Map();
  kept.forEach((h, i) => {
    const next = kept[i + 1]?.s ?? t.length, prev = kept[i - 1]?.e ?? 0;
    const win = t.slice(h.e, Math.min(next, h.e + 40));
    // 1) "producto: 250 gr" (hasta 3 palabras antes de los dos puntos)  2) "3 fetas de producto"  3) "producto 250 gr" pegado
    const colon = win.match(new RegExp('^((\\s+|\\s*[a-záéíóúñ]+){0,4})\\s*[:\\-]\\s*\\(?\\s*' + QTY));
    const before = t.slice(Math.max(prev, h.s - 28), h.s).match(new RegExp(QTY + '\\s*(de\\s+)?([a-záéíóúñ]+\\s+){0,2}$'));
    const glued = win.match(new RegExp('^\\s*\\(?\\s*' + QTY));
    let q = null;
    for (const m of [colon && [null, colon[3], colon[4]], before, glued]) if (m && m[1] && q == null){ const n = sqNum(m[1]); if (n > 0 && n < 5000) q = sqConvert(h.p, n, m[2]); }
    // "1 trozo, unos 20 g": si no se pudo convertir, vale un peso que aparezca después de los dos puntos
    if (q == null && h.p.kind !== 'u'){ const g = /^[^.;]*?:[^.;]*?(\d+(?:[.,]\d+)?)\s*(g|gr|grs|gramos|ml|cc)\b/.exec(win); if (g) q = sqConvert(h.p, sqNum(g[1]), g[2]); }
    const v = q ?? h.p.def, prevV = out.get(h.p.name);
    out.set(h.p.name, {p: h.p, q: Math.max(prevV?.q || 0, v), est: q == null && !(prevV && !prevV.est)});
  });
  return out;
}
// cantidad para comprar, redondeada y en palabras
function sqBuy(e){
  const q = e.qty, a = e.est ? '≈ ' : '';
  if (e.name === 'Huevos'){ const n = Math.ceil(q); return `${a}${n} huevos${n >= 12 ? ` (${n >= 24 ? Math.ceil(n / 12) + ' docenas' : n % 12 ? '1 docena + ' + (n % 12) : '1 docena'})` : ''}`; }
  if (e.kind === 'x') return 'revisá que tengas';
  if (e.name === 'Tomate al natural (lata)') return `${Math.ceil(q)} ${Math.ceil(q) > 1 ? 'latas' : 'lata'}`;
  if (e.name === 'Café') return `para ${Math.ceil(q)} tazas`;
  if (e.name === 'Atún') return `${Math.ceil(q)} ${Math.ceil(q) > 1 ? 'latas' : 'lata'}`;
  if (e.name === 'Yogur griego') return `${Math.ceil(q)} ${Math.ceil(q) > 1 ? 'potes' : 'pote'}`;
  if (e.name === 'Aceitunas') return `${Math.ceil(q)} aceitunas (1 frasco chico)`;
  if (e.name === 'Gelatina light (sobres)') return `${Math.ceil(q)} ${Math.ceil(q) > 1 ? 'sobres' : 'sobre'}`;
  if (/Aceite de (coco|oliva)/.test(e.name)) return `${a}${Math.round(q)} ml`;
  if (e.kind === 'u'){ const n = Math.max(1, Math.ceil(q - .05)); /* se compran enteros */ const plural = {'Tomate': 'tomates', 'Cebolla': 'cebollas', 'Morrón': 'morrones', 'Zapallito': 'zapallitos', 'Berenjena': 'berenjenas', 'Palta': 'paltas', 'Pepino': 'pepinos', 'Limón': 'limones', 'Ajo': 'dientes de ajo', 'Lechuga': 'plantas', 'Rúcula': 'atados', 'Espinaca': 'atados', 'Acelga': 'atados', 'Cebolla de verdeo': 'atados', 'Repollo': 'repollos', 'Puerro': 'puerros', 'Manzana verde': 'manzanas', 'Kiwi': 'kiwis', 'Menta': 'atados', 'Perejil / albahaca': 'atados', 'Espárragos': 'atados'}[e.name];
    const unidades = {'Lechuga': 'planta', 'Rúcula': 'atado', 'Espinaca': 'atado', 'Acelga': 'atado', 'Cebolla de verdeo': 'atado', 'Repollo': 'repollo', 'Ajo': 'diente de ajo', 'Menta': 'atado', 'Perejil / albahaca': 'atado', 'Espárragos': 'atado'}[e.name];
    const nn = Number.isInteger(n) ? n : String(n).replace('.', ',');
    return `${a}${nn} ${n > 1 ? (plural || 'unidades') : (unidades || 'unidad')}`; }
  const step = q < 300 ? 50 : q < 1000 ? 100 : 250, r = Math.ceil(q / step) * step, unit = e.kind === 'ml' ? 'ml' : 'g';
  const txt = r >= 1000 && unit === 'g' ? `${String(r / 1000).replace('.', ',')} kg` : r >= 1000 ? `${String(r / 1000).replace('.', ',')} l` : `${r} ${unit}`;
  const fetas = /Jamón cocido|tybo/.test(e.name) ? ` (${Math.ceil(q / 20)} fetas)` : /Jamón crudo/.test(e.name) ? ` (${Math.ceil(q / 15)} fetas)` : '';
  return `${a}${txt}${fetas}`;
}
