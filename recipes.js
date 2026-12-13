/* ===== KetoDuo · recetas prolijas =====
   El texto de las recetas viene de los PDFs con saltos de línea cortados. Acá se arma en secciones con
   ingredientes, pasos numerados, notas y tips, y se muestra como tarjeta. También sirve para la lista de compras. */
const VERB_RE = /^(una vez|en (un|una|el|la|el) |cocin|mezcl|coloc|hornea|llev[aá]|agreg|bat[ií]|servi|unir|une |desmold|herv|colar|condiment|calent|cort|picar|pic[aá] |salte|prepar|untar|esper|form[aáe]|enfri|rallar|lavar|pelar|licu|dilu|dej[aá]|retir|espolvore|gratin|rehog|pis[aá]|rellen|volc|sac[aá]|tap[aá]|dor[aá]|derret|incorpor|integr|amas|estir|proces|reserv|tost|marin|asar|cocer|fre[ií]r|sumerg|repart|distribu|acompa|decor)/i;
function parseRecipe(r){
  if (r.cur){ const c = r.cur; return {title: c.t, est: !!c.est, por: c.por || '', veg: c.veg, tips: c.tips || [], notes: c.notas || [],
    sections: c.sec.map(s => ({title: s.t || '', por: s.por || '', ing: s.ing, steps: s.pasos, notes: []}))}; }
  let lines = String(r.b || '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  lines = lines.filter((l, i) => l !== lines[i - 1]); // líneas repetidas por el PDF
  const letters = lines.join('').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, ''), allCaps = letters.length > 20 && letters.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length / letters.length > .7;
  if (allCaps) lines = lines.map(l => l.charAt(0) + l.slice(1).toLowerCase());
  const isHeader = l => !allCaps && !/\d/.test(l) && !VERB_RE.test(l) && ((/[A-ZÁÉÍÓÚÑ]{3}/.test(l) && l === l.toUpperCase() && l.split(' ').length <= 7) || (/:$/.test(l) && l.split(' ').length <= 4 && !/\d/.test(l)));
  const startsLower = l => /^[a-záéíóúñ,(;]/.test(l);
  const sections = [], tips = []; let sec = null, mode = 'ing';
  const newSec = title => { sec = {title, ing: [], steps: [], notes: []}; sections.push(sec); mode = 'ing'; };
  newSec('');
  const lastOf = () => mode === 'step' ? sec.steps : mode === 'note' ? sec.notes : mode === 'tip' ? tips : sec.ing;
  const append = l => { const a = lastOf(); if (a.length) a[a.length - 1] += ' ' + l; else a.push(l); };
  const VERB = VERB_RE;
  for (const l of lines){
    if (/^(preparaci[oó]n|procedimiento|modo de preparaci[oó]n|elaboraci[oó]n)\s*:?$/i.test(l)){ mode = 'step'; continue; }
    const ingLine = l.match(/^ingredientes\s*:?\s*(.*)$/i);
    if (ingLine){ mode = 'ing'; ingLine[1].split(/,\s*/).filter(x => x.length > 1).forEach(x => sec.ing.push(x)); continue; }
    if (/^(paso )?opcional\s*:/i.test(l)){ tips.push(l); mode = 'tip'; continue; }
    if (/^(estas cantidades|rinde)/i.test(l)){ sec.notes.push(l); mode = 'note'; continue; }
    if (startsLower(l) && (sec.ing.length || sec.steps.length || sec.notes.length || tips.length)){ append(l); continue; }
    const step = l.match(/^(\d{1,2})\s*[.)\-]+\s*(.*)$/);
    if (/^tip\s*:/i.test(l)){ tips.push(l.replace(/^tip\s*:\s*/i, '')); mode = 'tip'; continue; }
    if (isHeader(l)){ if (sec.ing.length || sec.steps.length || sec.notes.length || sec.title) newSec(l.replace(/:$/, '')); else sec.title = l.replace(/:$/, ''); continue; }
    if (step && step[2]){ sec.steps.push(step[2]); mode = 'step'; continue; }
    if (VERB.test(l) && (mode === 'ing' || mode === 'step' || mode === 'note') && (sec.ing.length + sec.steps.length > 0 || l.length > 40)){ sec.steps.push(l); mode = 'step'; continue; }
    if (mode === 'step'){ const a = sec.steps, prev = a[a.length - 1] || ''; if (!/[.!?)]$/.test(prev)) a[a.length - 1] = prev + ' ' + l; else { sec.notes.push(l); mode = 'note'; } continue; }
    if (mode === 'note' || mode === 'tip'){ const a = lastOf(), prev = a[a.length - 1] || ''; if (!/[.!?]$/.test(prev)) a[a.length - 1] = prev + ' ' + l; else (mode === 'tip' ? tips : sec.notes).push(l); continue; }
    if (l.length > 60 || (sec.ing.length === 0 && / (y|para|de la|con el|que) /.test(l) && l.length > 45)){ sec.notes.push(l); mode = 'note'; continue; }
    if (!sec.ing.includes(l)) sec.ing.push(l);
  }
  // una sección sin pasos que solo tiene "ingredientes" largos es en realidad texto
  sections.forEach(s => { if (!s.steps.length && s.ing.length && s.ing.every(x => x.length > 40)){ s.notes.unshift(...s.ing); s.ing = []; } });
  // ingredientes pegados en una línea ("polvo: ¼ cdta, huevo: 1 unidad, ...") se separan
  sections.forEach(s => { s.ing = s.ing.flatMap(x => (x.match(/:/g) || []).length >= 2 ? x.split(/,\s*(?=[^,:]{2,30}:)/).map(y => y.replace(/,\s*$/, '')) : [x]); });
  const out = sections.filter(s => s.ing.length || s.steps.length || s.notes.length);
  const generic = /^(recetas?|otras recetas|d[ií]a \d+)$/i.test(r.t.trim()), cut = /\b(de|con|y|a la|al)$/i.test(r.t.trim());
  const title = generic && out[0]?.title ? cap(out[0].title) : cut && out[0]?.title ? r.t.trim() + ' ' + out[0].title.toLowerCase() : r.t;
  if ((generic || cut) && out[0]?.title) out[0].title = '';
  // recetas que en el recetario no traen la lista de ingredientes
  let est = false;
  if (out.length && !out.some(s => s.ing.length)){ const e = RECIPE_EST[fnorm(title)] || RECIPE_EST[fnorm(r.t)]; if (e){ out[0].ing = e.ing; est = e.est; } }
  return {title, est, sections: out.map(s => ({...s, title: s.title ? cap(s.title) : ''})), tips};
}
// ingredientes para las recetas que no los traen (est: true = cantidades sugeridas por KetoDuo para 1 porción)
const RECIPE_EST = {
  'lasana de berenjena de jamon y queso': {est: true, ing: ['Berenjena: 1 grande (300 g)', 'Jamón cocido: 3 fetas (60 g)', 'Queso cremoso: 80 g', 'Tomate: 1 unidad', 'Salsa natural de tomate: 3 cucharadas (opcional)', 'Aceite de oliva: 1 cucharadita', 'Sal, orégano y pimienta a gusto']},
  'lasana de berenjena con queso': {est: true, ing: ['Berenjena: 1 grande (300 g)', 'Queso cremoso: 100 g', 'Tomate: 1 unidad', 'Salsa natural de tomate: 3 cucharadas (opcional)', 'Aceite de oliva: 1 cucharadita', 'Sal, orégano y pimienta a gusto']},
  'lasana de berenjena de queso': {est: true, ing: ['Berenjena: 1 grande (300 g)', 'Queso en fetas (tybo o de máquina): 3 fetas (60 g)', 'Queso cremoso: 60 g', 'Jamón cocido: 2 fetas (40 g), si lo comés', 'Tomate: 1 unidad', 'Salsa natural de tomate: 3 cucharadas (opcional)', 'Aceite de oliva: 1 cucharadita', 'Sal, orégano y pimienta a gusto']},
  'lasana de zucchini y queso': {est: true, ing: ['Zucchini: 2 medianos (400 g)', 'Queso cremoso: 100 g', 'Tomate: 1 unidad', 'Salsa natural de tomate: 3 cucharadas (opcional)', 'Aceite de oliva: 1 cucharadita', 'Sal, orégano y pimienta a gusto']},
  'lasana de zapallito o zuchini': {est: true, ing: ['Zapallito o zucchini: 2 medianos (400 g)', 'Carne picada o pollo picado: 150 g', 'Morrón: ¼ unidad', 'Cebolla: ¼ unidad', 'Queso cremoso: 60 g (o 30 g de queso en hebras)', 'Salsa casera de tomate: 4 cucharadas (o 1 tomate en rodajas)', 'Aceite de oliva: 1 cucharadita', 'Sal, orégano y pimienta a gusto']},
  'caldo': {est: false, ing: ['Espinaca: 5 hojas', 'Repollo: 5 hojas', 'Apio: 4 tallos con hoja', 'Pimiento verde: ½ unidad', 'Agua: 1 litro (sugerido)', 'Sal y condimentos a gusto']},
  'papa degradada': {est: true, ing: ['Papa: 1 chica (unos 120 g), o lo que indique tu menú']},
  'budin de chocolate': {est: false, ing: ['Huevo: 1 unidad', 'Crema de leche: 1 cucharada', 'Polvo para hornear: ¼ cucharadita', 'Cacao amargo en polvo: 1 cucharadita', 'Chía: 1 cucharadita', 'Harina de almendras o de coco: 1 cucharada', 'Edulcorante y vainillina a gusto', 'Opcional: hasta 10 chips de chocolate semiamargo']},
};
function cap(s){ s = s.toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
function ingHTML(t){
  t = t.replace(/[.;]\s*$/, '');
  const m = t.match(/^([^:]{2,40}?)\s*:\s*(.+)$/);
  return m ? `<span>${esc(m[1])}</span> <span class="q">${esc(m[2])}</span>` : `<span>${esc(t)}</span>`;
}
function recipeHTML(r){
  const p = parseRecipe(r);
  let h = '';
  if (!p.est && p.sections.some(s => s.ing.some(x => /\(sugerido\)/.test(x)))) h += `<div class="small muted" style="margin-bottom:8px">Lo que dice “sugerido” no figura en el recetario: es una cantidad que propone KetoDuo.</div>`;
  p.sections.forEach((s, i) => {
    if (s.title) h += `<h4 class="rsec">${esc(s.title)}</h4>`;
    if (s.por) h += `<div class="small muted" style="margin:-4px 0 8px">🍽️ ${esc(s.por)}</div>`;
    if (s.ing.length) h += `<div class="rc-ing"><div class="lbl">INGREDIENTES${i === 0 && p.est ? ' · ESTIMADOS POR PORCIÓN' : ''}</div>${i === 0 && p.est ? '<div class="small muted" style="margin-top:2px">El recetario no trae la lista: son cantidades sugeridas para una porción.</div>' : ''}<ul>${s.ing.map(x => `<li>${ingHTML(x)}</li>`).join('')}</ul></div>`;
    if (s.steps.length) h += `<div class="lbl" style="margin:12px 0 6px">PREPARACIÓN</div><ol class="rsteps">${s.steps.map((x, j) => `<li><span class="n">${j + 1}</span><p>${esc(x)}</p></li>`).join('')}</ol>`;
    if (s.notes.length) h += s.notes.map(x => `<p class="rnote">${esc(x)}</p>`).join('');
  });
  if (p.notes?.length) h += p.notes.map(x => `<p class="rnote">${esc(x)}</p>`).join('');
  if (p.tips.length) h += p.tips.map(x => `<div class="tipbox">💡 ${esc(x)}</div>`).join('');
  return {title: p.title, por: p.por || '', html: h || `<pre>${esc(r.b)}</pre>`};
}
