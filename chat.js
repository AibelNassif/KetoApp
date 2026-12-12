/* ===== KetoDuo · Consultas con IA =====
   Pregunta al Worker (/api/chat), que responde solo con los documentos cargados (guía del plan + PDFs que suban).
   El historial queda en este celular; los documentos son compartidos (están en la base de Cloudflare). */
(function(){
if (!window.KETO_DATA) return;
const CK = 'ketoduo_chat', PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
let CH = []; try { CH = JSON.parse(localStorage.getItem(CK) || '[]'); } catch(e){}
let docs = null, docsErr = '', busy = false, draft = '', docBusy = '';
const keep = () => { try { localStorage.setItem(CK, JSON.stringify(CH.slice(-40))); } catch(e){} };
const PLAN_TITLE = 'Plan de la nutricionista', GUIDE_TITLE = 'Guía keto basada en evidencia (KetoDuo)';
const SUGG = ['¿Puedo comer maní?', '¿Qué hago si tengo hambre a la tarde?', '¿Puedo tomar alcohol?', '¿Cómo hago el ayuno?'];

async function api(path, opt = {}){
  const r = await fetch(path, {credentials:'same-origin', headers:{'Content-Type':'application/json'}, ...opt});
  const j = (r.headers.get('content-type')||'').includes('json') ? await r.json() : {error: r.status === 404 || r.status === 501 ? 'Las consultas funcionan en la app publicada en Cloudflare.' : `Error ${r.status}`};
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`); return j;
}
async function loadDocs(){ try { docs = (await api('/api/docs')).docs; docsErr = ''; } catch(e){ docs = []; docsErr = e.message; } if (S.tab === 'mas' && moreTab === 'chat') render(); }

function ctx(){
  const k = S.me, p = P(k), d = Math.min(Math.max(dayOf(k), 1), 14), m = mealsFor(k, p.stage, d).meals;
  return `${p.name}, keto ${p.diet === 'veg' ? 'vegetariana' : 'carnívora'}, etapa ${p.stage}, día ${d} de 14. Hoy es ${fmtDate(todayISO())}.\nMenú de hoy según el plan:\n` +
    Object.entries(m).map(([ml, t]) => `- ${ml}: ${t}`).join('\n');
}
function planText(){
  const D = KETO_DATA, out = ['# Guía del plan', ...D.guide.map(g => `## ${g.t}\n${g.b}`), `## Ayuno intermitente\n${D.ayuno}`, '# Listas de compras por etapa'];
  Object.entries(D.shop || {}).forEach(([diet, st]) => Object.entries(st).forEach(([n, secs]) =>
    out.push(`## ${diet === 'veg' ? 'Vegetariana' : 'Carnívora'} · etapa ${n}\n` + secs.map(s => `${s.n}: ${s.it.join('; ')}`).join('\n'))));
  out.push('# Menús por etapa y día');
  Object.entries(D.menus || {}).forEach(([diet, st]) => Object.entries(st).forEach(([n, days]) =>
    out.push(`## ${diet === 'veg' ? 'Vegetariana' : 'Carnívora'} · etapa ${n}\n` + Object.entries(days).map(([dd, x]) =>
      `Día ${dd}: ` + Object.entries(x.m || {}).map(([ml, t]) => `${ml}: ${t}`).join(' | ')).join('\n'))));
  return out.join('\n\n');
}

window.moreChat = function(){
  if (docs === null){ docs = undefined; loadDocs(); }
  const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]{2,60})\]/g, '<span class="pill" style="font-size:11px">$1</span>').replace(/\n/g, '<br>');
  let h = `<div class="card"><h3>💬 Consultas keto</h3><div class="small muted">Responde con la información de los documentos de abajo. Si algo no está ahí, te lo dice. No reemplaza a la nutricionista.</div>
    <div class="chat">${CH.length ? CH.map(m => `<div class="bub ${m.role}">${m.role === 'user' ? esc(m.content).replace(/\n/g,'<br>') : md(m.content)}</div>`).join('') : `<div class="chips" style="margin-top:10px">${SUGG.map(q => `<button class="chip" onclick="chatAsk(${JSON.stringify(q).replace(/"/g,'&quot;')})">${esc(q)}</button>`).join('')}</div>`}
    ${busy ? '<div class="bub assistant muted">Pensando…</div>' : ''}</div>
    <div class="row" style="margin-top:10px;align-items:flex-end"><textarea id="chatIn" rows="2" placeholder="Ej.: ¿puedo comer zanahoria en la etapa 1?" oninput="chatDraft(this.value)">${esc(draft)}</textarea>
      <button class="btn pri" style="flex:none;white-space:nowrap" ${busy ? 'disabled' : ''} onclick="chatAsk()">Enviar</button></div>
    ${CH.length ? `<button class="btn sm ghost" style="margin-top:8px" onclick="chatClear()">Borrar conversación</button>` : ''}</div>`;
  const hasPlan = docs?.some(d => d.title === PLAN_TITLE);
  h += `<div class="card"><h3>📄 Documentos que usa</h3>
    ${docs === undefined ? '<div class="small muted">Cargando…</div>' : docsErr ? `<div class="small muted">${esc(docsErr)}</div>` :
      !docs.length ? '<div class="small muted">Todavía no hay ninguno. Empezá por el plan de la nutri.</div>' :
      `<div class="list">${docs.map(d => `<div class="it"><div class="grow"><b>${esc(d.title)}</b><div class="small muted">${Math.round(d.chars/1000)} mil caracteres</div></div><button class="x" aria-label="Borrar ${esc(d.title)}" onclick="docDel(${d.id})">×</button></div>`).join('')}</div>`}
    ${docBusy ? `<div class="small" style="margin-top:8px">${esc(docBusy)}</div>` : ''}
    <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px">
      ${docs && !docsErr && !hasPlan ? `<button class="btn sm pri" onclick="docAddPlan()">Agregar el plan de la nutri</button>` : ''}
      ${docs && !docsErr && !docs.some(d => d.title === GUIDE_TITLE) ? `<button class="btn sm" onclick="docAddGuide()">Agregar la guía keto con evidencia</button>` : ''}
      <label class="btn sm" style="display:inline-flex;align-items:center">Agregar PDF<input type="file" accept="application/pdf,.pdf" hidden onchange="docAddPdf(this.files[0]);this.value=''"></label>
      <button class="btn sm" onclick="docAddText()">Pegar texto</button></div>
    <div class="small muted" style="margin-top:8px">Los documentos son de los dos y quedan privados en tu Cloudflare.</div></div>`;
  return h;
};
window.chatDraft = v => { draft = v; };
window.chatClear = () => { CH = []; keep(); render(); };
window.chatAsk = async function(q){
  q = (q ?? $('#chatIn')?.value ?? draft).trim(); if (!q || busy) return;
  CH.push({role:'user', content:q}); draft = ''; busy = true; keep(); render(); scrollChat();
  try { const r = await api('/api/chat', {method:'POST', body: JSON.stringify({messages: CH.filter(m => !m.err).slice(-12).map(({role, content}) => ({role, content})), context: ctx()})});
    CH.push({role:'assistant', content: r.text || 'No tengo respuesta.'}); }
  catch(e){ CH.pop(); draft = q; toast(e.message); }
  busy = false; keep(); render(); scrollChat();
};
function scrollChat(){ setTimeout(() => { const c = document.querySelector('.chat'); c?.lastElementChild?.scrollIntoView({block:'end', behavior:'smooth'}); }, 30); }

async function addDoc(title, text){
  docBusy = `Guardando “${title}”…`; render();
  try { await api('/api/docs', {method:'POST', body: JSON.stringify({title, text})}); toast('📄 Documento agregado'); }
  catch(e){ toast(e.message); }
  docBusy = ''; await loadDocs();
}
window.docAddPlan = () => addDoc(PLAN_TITLE, planText());
window.docAddGuide = async () => { try { const r = await fetch('guia-keto.txt', {credentials:'same-origin'}); if (!r.ok) throw 0; addDoc(GUIDE_TITLE, await r.text()); } catch(e){ toast('No pude cargar la guía'); } };
window.docDel = async id => { const d = docs.find(x => x.id === id); if (!confirm(`¿Borrar “${d?.title}”? La IA deja de usarlo.`)) return;
  try { await api('/api/docs?id=' + id, {method:'DELETE'}); } catch(e){ toast(e.message); } loadDocs(); };
window.docAddText = () => askSheet({title:'Pegar texto', note:'Pegá el texto de una página o artículo confiable. En la primera línea poné el título.', onOk: v => {
  const lines = v.trim().split('\n'); if (lines.length < 2) return toast('Poné el título en la primera línea y el texto abajo'); addDoc(lines[0].trim().slice(0, 120), lines.slice(1).join('\n')); }});
window.docAddPdf = async file => {
  if (!file) return; docBusy = `Leyendo “${file.name}”…`; render();
  try {
    const pdfjs = await import(PDFJS + 'pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({data: await file.arrayBuffer()}).promise; const pages = [];
    for (let i = 1; i <= pdf.numPages; i++){ const c = await (await pdf.getPage(i)).getTextContent();
      pages.push(c.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim());
      if (i % 5 === 0){ docBusy = `Leyendo “${file.name}”… página ${i} de ${pdf.numPages}`; render(); } }
    const text = pages.join('\n\n');
    if (text.replace(/\s/g, '').length < 200){ docBusy = ''; render(); return toast('Ese PDF no tiene texto (parece escaneado). Probá con otro.'); }
    await addDoc(file.name.replace(/\.pdf$/i, '').slice(0, 120), text);
  } catch(e){ docBusy = ''; render(); toast('No pude leer el PDF: ' + e.message); }
};
})();
