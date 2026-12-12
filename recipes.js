/* ===== KetoDuo · recetas prolijas =====
   El texto de las recetas viene de los PDFs con saltos de línea cortados. Acá se arma en secciones con
   ingredientes, pasos numerados, notas y tips, y se muestra como tarjeta. También sirve para la lista de compras. */
const VERB_RE = /^(una vez|en (un|una|el|la|el) |cocin|mezcl|coloc|hornea|llev[aá]|agreg|bat[ií]|servi|unir|une |desmold|herv|colar|condiment|calent|cort|picar|pic[aá] |salte|prepar|untar|esper|form[aáe]|enfri|rallar|lavar|pelar|licu|dilu|dej[aá]|retir|espolvore|gratin|rehog|pis[aá]|rellen|volc|sac[aá]|tap[aá]|dor[aá]|derret|incorpor|integr|amas|estir|proces|reserv|tost|marin|asar|cocer|fre[ií]r|sumerg|repart|distribu|acompa|decor)/i;
function parseRecipe(r){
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
    const step = l.match(/^(\d{1,2})\s*[.)\-]+\s*(.*)$/);
    if (/^tip\s*:/i.test(l)){ tips.push(l.replace(/^tip\s*:\s*/i, '')); mode = 'tip'; continue; }
    if (isHeader(l)){ if (sec.ing.length || sec.steps.length || sec.notes.length || sec.title) newSec(l.replace(/:$/, '')); else sec.title = l.replace(/:$/, ''); continue; }
    if (step && step[2]){ sec.steps.push(step[2]); mode = 'step'; continue; }
    if (VERB.test(l) && (mode === 'ing' || mode === 'step' || mode === 'note') && (sec.ing.length + sec.steps.length > 0 || l.length > 40)){ sec.steps.push(l); mode = 'step'; continue; }
    if (startsLower(l)){ append(l); continue; }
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
  const generic = /^(recetas?|otras recetas|d[ií]a \d+)$/i.test(r.t.trim());
  const title = generic && out[0]?.title ? cap(out[0].title) : r.t;
  if (generic && out[0]) out[0].title = '';
  return {title, sections: out.map(s => ({...s, title: s.title ? cap(s.title) : ''})), tips};
}
function cap(s){ s = s.toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }
function ingHTML(t){
  t = t.replace(/[.;]\s*$/, '');
  const m = t.match(/^([^:]{2,40}?)\s*:\s*(.+)$/);
  return m ? `<span>${esc(m[1])}</span> <span class="q">${esc(m[2])}</span>` : `<span>${esc(t)}</span>`;
}
function recipeHTML(r){
  const p = parseRecipe(r);
  let h = '';
  p.sections.forEach((s, i) => {
    if (s.title) h += `<h4 class="rsec">${esc(s.title)}</h4>`;
    if (s.ing.length) h += `<div class="rc-ing"><div class="lbl">INGREDIENTES</div><ul>${s.ing.map(x => `<li>${ingHTML(x)}</li>`).join('')}</ul></div>`;
    if (s.steps.length) h += `<div class="lbl" style="margin:12px 0 6px">PREPARACIÓN</div><ol class="rsteps">${s.steps.map((x, j) => `<li><span class="n">${j + 1}</span><p>${esc(x)}</p></li>`).join('')}</ol>`;
    if (s.notes.length) h += s.notes.map(x => `<p class="rnote">${esc(x)}</p>`).join('');
  });
  if (p.tips.length) h += p.tips.map(x => `<div class="tipbox">💡 ${esc(x)}</div>`).join('');
  return {title: p.title, html: h || `<pre>${esc(r.b)}</pre>`};
}
