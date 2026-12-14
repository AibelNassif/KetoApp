"""Capturas de todas las pantallas con datos realistas + mediciones básicas (toques chicos, desbordes, contraste).
Uso: devserver en 8790 (ver qa.py) y luego: python3 tools/shots.py [carpeta] [390,1280] [light,dark]"""
import asyncio, hashlib, json, sys, os
from playwright.async_api import async_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
WIDTHS = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '390').split(',')]
THEMES = (sys.argv[3] if len(sys.argv) > 3 else 'light').split(',')
os.makedirs(OUT, exist_ok=True)

SEED = """(()=>{localStorage.setItem('ketoduo_dev','b'); S.onb={a:'2026-12-12',b:'2026-12-11'}; S.me='b';
  document.getElementById('ob')?.remove();
  Object.assign(S.profiles.a,{name:'Aibel',diet:'carn',stage:1,start:addDays(todayISO(),-2),emoji:'🐻',height:180,goalKg:86});
  Object.assign(S.profiles.b,{name:'Brenda',diet:'veg',stage:1,start:addDays(todayISO(),-2),emoji:'🐼',height:168,goalKg:59});
  S.weights={a:[{d:addDays(todayISO(),-1),kg:89.8},{d:todayISO(),kg:89.2}],b:[{d:addDays(todayISO(),-2),kg:67},{d:todayISO(),kg:64.8}]};
  for (const k of ['a','b']) for (let i=2;i>=1;i--){ const l=L(k,addDays(todayISO(),-i)); Object.keys(mealsFor(k,1,3-i).meals).forEach(m=>l.meals[m]=true); l.water=7; }
  const l=L('b',todayISO()); const ms=Object.keys(mealsFor('b',1,3).meals); l.meals[ms[0]]=true; l.water=3;
  S.overrides['b|1|3|'+ms[1]]='1 berenjena 1 tomate pequeño 20g queso sardo 15 g queso fresco';
  S.fridge=[{id:'x1',name:'Quesos',qty:'',exp:addDays(todayISO(),12),by:'a',added:todayISO()},{id:'x2',name:'Espinaca',qty:'1 atado',exp:addDays(todayISO(),1),by:'b',added:todayISO()}];
  S.theme='%THEME%'; save(); setTheme('%THEME%'); })()"""

VIEWS = [
  ('hoy', "go('hoy')"), ('plan', "go('plan')"), ('granja', "go('granja')"), ('misiones', "go('misiones')"),
  ('logros', "go('logros')"),
  ('compras-mealprep', "S.shopMode='menu';go('compras')"), ('compras-nutri', "S.shopMode='nutri';go('compras')"),
  ('compras-heladera', "S.shopMode='heladera';go('compras')"),
  ('mas-chat', "moreTab='chat';go('mas')"), ('mas-recetas', "moreTab='recetas';go('mas')"), ('mas-guia', "moreTab='guia';go('mas')"),
  ('mas-recor', "moreTab='recor';go('mas')"), ('mas-perfil', "moreTab='perfil';go('mas')"), ('mas-datos', "moreTab='datos';go('mas')"),
  ('receta', "go('hoy');openRecipe(RECIPES.find(r=>/Lasa/.test(r.t)).id)"),
  ('comida-ate', "go('hoy');openAte(Object.keys(mealsFor('b',1,3).meals)[2])"),
]

MEASURE = """(()=>{
  const out = {overflow: document.documentElement.scrollWidth > innerWidth + 1, small: [], lowc: []};
  const lum = c => { const m = c.match(/[\\d.]+/g); if (!m) return null; const [r,g,b] = m.slice(0,3).map(v => { v/=255; return v<=.03928? v/12.92 : ((v+.055)/1.055)**2.4; }); return .2126*r+.7152*g+.0722*b; };
  const bgOf = el => { for (let e=el; e; e=e.parentElement){ const c = getComputedStyle(e).backgroundColor; const m = c.match(/[\\d.]+/g); if (m && (m.length<4 || +m[3] > .5)) return c; } return getComputedStyle(document.body).backgroundColor; };
  document.querySelectorAll('button, a, input, select, [role=button], summary').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility==='hidden') return;
    if (r.height < 32 || r.width < 32) out.small.push(`${el.tagName.toLowerCase()}.${el.className||''} "${(el.innerText||el.getAttribute('aria-label')||'').trim().slice(0,30)}" ${Math.round(r.width)}x${Math.round(r.height)}`); });
  const seen = new Set();
  document.querySelectorAll('body *').forEach(el => { if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType===3 && n.textContent.trim())) return;
    const st = getComputedStyle(el); if (st.visibility==='hidden' || st.display==='none' || !el.getClientRects().length) return;
    const a = lum(st.color), b = lum(bgOf(el)); if (a==null||b==null) return; const cr = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const big = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.6 && +st.fontWeight >= 700);
    if (cr < (big ? 3 : 4.5)){ const key = el.className+st.color; if (seen.has(key)) return; seen.add(key); out.lowc.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0,25)}" ${cr.toFixed(2)} ${st.fontSize}`); } });
  out.small = out.small.slice(0, 25); out.lowc = out.lowc.slice(0, 25); return out; })()"""

async def main():
  async with async_playwright() as pw:
    b = await pw.chromium.launch()
    report = {}
    for w in WIDTHS:
      for th in THEMES:
        c = await b.new_context(viewport={'width': w, 'height': 844 if w < 600 else 900}, device_scale_factor=2 if w < 600 else 1)
        await c.add_cookies([{'name':'kd','value':hashlib.sha256(b'ketoduo:prueba').hexdigest(),'domain':'localhost','path':'/'}])
        await c.add_init_script("setInterval(() => document.querySelector('.mdone button')?.click(), 100);")
        pg = await c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8790/'); await pg.wait_for_timeout(1800)
        await pg.evaluate(SEED.replace('%THEME%', th)); await pg.wait_for_timeout(600)
        for name, js in VIEWS:
          try:
            await pg.evaluate("closeSheet?.()"); await pg.evaluate(js); await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'{OUT}/{name}-{w}-{th}.png', full_page=True)
            report[f'{name}-{w}-{th}'] = await pg.evaluate(MEASURE)
          except Exception as e: report[f'{name}-{w}-{th}'] = {'error': str(e)[:200]}
        report[f'errors-{w}-{th}'] = errs
        await c.close()
    json.dump(report, open(f'{OUT}/report.json', 'w'), ensure_ascii=False, indent=1)
    await b.close()
asyncio.run(main())
