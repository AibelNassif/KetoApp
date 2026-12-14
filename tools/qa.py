"""Prueba completa de KetoDuo en un navegador (Playwright).
Uso: node tools/devserver.mjs <repo> 8790 /tmp/qa.db &   y después   python3 tools/qa.py
Necesita data.js (el plan) en el repo local. Clave de prueba del devserver: "prueba". Sale con código 1 si algo falla."""
import asyncio, hashlib, json, sys, datetime
from playwright.async_api import async_playwright

URL = 'http://localhost:8790/'
TOK = hashlib.sha256(b'ketoduo:prueba').hexdigest()
TODAY = datetime.date.today().isoformat()
fails, notes = [], []
def check(cond, msg):
    (notes if cond else fails).append(('OK   ' if cond else 'FALLA ') + msg)

async def phone(b, name, w=375, dark=False):
    c = await b.new_context(viewport={'width': w, 'height': 800}, device_scale_factor=2, color_scheme='dark' if dark else 'light')
    await c.add_cookies([{'name': 'kd', 'value': TOK, 'domain': 'localhost', 'path': '/'}])
    # el cartel de misión cumplida tapa la pantalla: en la prueba se cierra solo (y se cuenta)
    await c.add_init_script("setInterval(() => { const b = document.querySelector('.mdone button'); if (b){ window.__mdone = (window.__mdone||0) + 1; b.click(); } }, 100);")
    p = await c.new_page(); p.errs = []
    p.on('pageerror', lambda e: p.errs.append(f'{name}: {e}'))
    p.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and p.errs.append(f'{name} consola: {m.text}'))
    await p.goto(URL); await p.wait_for_timeout(1200); return p

async def onboard(p, who):
    """Hace el onboarding real tocando la interfaz."""
    check(await p.is_visible('#ob'), f'{who}: aparece el onboarding en un celular nuevo')
    await p.click(f'#ob >> text={"Brenda" if who == "b" else "Aibel"}')
    for _ in range(25):
        if not await p.is_visible('#ob'): break
        for sel in ['#ob input[type=number]']:
            if await p.is_visible(sel) and not await p.input_value(sel): await p.fill(sel, '70')
        btns = ['#ob .go:not([disabled]) >> text=/Siguiente|Empezar|Listo|Ahora no|Continuar|Vamos/']
        try: await p.click(btns[0], timeout=1500)
        except Exception:
            opt = await p.query_selector('#ob .opt')
            if opt: await opt.click()
        await p.wait_for_timeout(120)
    check(not await p.is_visible('#ob'), f'{who}: el onboarding termina')
    check(await p.evaluate('deviceOwner()') == who, f'{who}: el celular queda como de {who}')

async def overflow(p, label):
    w = await p.evaluate('[document.documentElement.scrollWidth, innerWidth]')
    check(w[0] <= w[1], f'{label}: sin desplazamiento lateral ({w[0]}px en {w[1]}px)')

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        pb = await phone(b, 'Brenda', 360)
        await onboard(pb, 'b')
        # recorrer todas las pestañas en claro y oscuro
        for theme in ['light', 'dark']:
            await pb.evaluate(f"setTheme('{theme}')")
            for t in ['hoy', 'plan', 'granja', 'misiones', 'compras', 'mas']:
                await pb.evaluate(f"go('{t}')"); await pb.wait_for_timeout(250); await overflow(pb, f'{t} ({theme})')
                if t == 'granja' and await pb.is_visible('#sheet.show'):
                    check(True, 'la granja pide nombre para el gato la primera vez')
                    await pb.fill('#sheet input[type=text]', 'Michi') if await pb.is_visible('#sheet input[type=text]') else None
                    btn = await pb.query_selector('#sheet .btn.pri'); await btn.click() if btn else await pb.evaluate('closeSheet()')
                    await pb.wait_for_timeout(200)
            for sub in ['chat', 'recetas', 'guia', 'recor', 'perfil', 'datos']:
                await pb.evaluate(f"moreTab='{sub}';render()"); await pb.wait_for_timeout(200)
                await pb.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); await overflow(pb, f'más/{sub} ({theme})')
        await pb.evaluate("setTheme('light');go('hoy')"); await pb.wait_for_timeout(200)
        # tildar comida del plan y anotar otra cosa
        await pb.click('.chk >> nth=0'); await pb.wait_for_timeout(200)
        s = await pb.evaluate("dayScore('b', todayISO())")
        check(s['mealsDone'] == 1 and s['xp'] >= 15, f'tildar el plan cuenta comida y 15 XP ({s})')
        check(await pb.is_visible('text=Tu día en números'), 'el resumen del día aparece al tildar el plan')
        await pb.click('text=Comí otra cosa >> nth=0'); await pb.fill('#ateQ', 'palta'); await pb.wait_for_timeout(150)
        await pb.click('#ateRes button >> nth=0'); await pb.click('text=Agregar'); await pb.click('text=Listo'); await pb.wait_for_timeout(200)
        s = await pb.evaluate("dayScore('b', todayISO())")
        check(s['mealsDone'] == 2, f'anotar otra cosa cuenta la comida ({s["mealsDone"]})')
        # editar comida con la hoja (no prompt)
        await pb.click('[aria-label^="Cambiar"] >> nth=1'); await pb.wait_for_timeout(150)
        check(await pb.is_visible('#askV'), 'editar comida abre la hoja con campo grande')
        await pb.click('text=Cancelar')
        # agua y hábitos
        await pb.click('[aria-label="vaso 4"]'); check(await pb.evaluate("L('b').water") == 4, 'tocar el vaso 4 deja 4 vasos')
        # granja: comprar algo con gemas
        await pb.evaluate("S.gems.b=500;save();go('granja')"); await pb.wait_for_timeout(300)
        await pb.click('text=Mercado'); await pb.evaluate("mktSet('Mejoras')"); await pb.wait_for_timeout(150)
        await pb.click('button:has-text("200") >> nth=0'); await pb.wait_for_timeout(200)
        check(await pb.evaluate("!!S.granja.own.casa"), 'comprar la casita funciona')
        await pb.wait_for_timeout(2500)  # que sincronice
        # Aibel en otro celular: arranca, ve lo de Brenda, hace su onboarding
        pa = await phone(b, 'Aibel', 390, dark=True)
        await onboard(pa, 'a')
        await pa.wait_for_timeout(1500)
        check(await pa.evaluate("!!S.granja.own.casa"), 'Aibel ve la casita que compró Brenda')
        check(await pa.evaluate(f"!!S.log['b|{TODAY}']?.meals && Object.values(S.log['b|{TODAY}'].meals).some(Boolean)"), 'Aibel ve la comida que tildó Brenda')
        check(await pa.evaluate(f"(S.log['b|{TODAY}']?.ate && Object.keys(S.log['b|{TODAY}'].ate).length) || 0") == 1, 'Aibel ve lo que anotó Brenda')
        check(await pa.evaluate("S.profiles.b.name") == 'Brenda' and await pa.evaluate("S.profiles.b.diet") == 'veg', 'el perfil de Brenda llega intacto')
        # Aibel manda aliento y tilda: Brenda lo ve
        await pa.evaluate("(()=>{ S.me='a'; L('a').meals.DESAYUNO=true; save(); cheer('b'); })()"); await pa.wait_for_timeout(2500)
        await pb.evaluate("syncNow()"); await pb.wait_for_timeout(1000)
        check(await pb.evaluate(f"S.log['b|{TODAY}'].cheers") == 1, 'el aliento de Aibel le llega a Brenda')
        check(await pb.evaluate(f"!!S.log['a|{TODAY}']?.meals?.DESAYUNO"), 'Brenda ve el desayuno de Aibel')
        check(await pb.evaluate("S.gems.b") <= 300, f'las gemas de Brenda no vuelven atrás ({await pb.evaluate("S.gems.b")})')
        # recordatorios: tarjeta de avisos push y clave VAPID del servidor
        await pa.evaluate("go('mas');moreTab='recor';render()"); await pa.wait_for_timeout(300)
        check(await pa.is_visible('text=Avisos en este celular'), 'aparece la tarjeta de avisos push')
        check(await pa.evaluate("fetch('/api/push/key').then(r=>r.json()).then(j=>j.key.length)") == 87, 'el servidor da su clave de avisos')
        # consultas con la IA de prueba
        await pa.evaluate("go('mas');moreTab='chat';render()"); await pa.wait_for_timeout(1200)
        if await pa.is_visible('text=Agregar el plan de la nutri'): await pa.click('text=Agregar el plan de la nutri'); await pa.wait_for_timeout(1500)
        check(await pa.is_visible('text=Plan de la nutricionista'), 'se carga el plan como documento')
        await pa.fill('#chatIn', '¿Puedo comer maní?'); await pa.click('text=Enviar'); await pa.wait_for_timeout(1500)
        check(await pa.evaluate("document.querySelectorAll('.bub.assistant').length") >= 1, 'el chat responde')
        # plan: lista de la semana sin recetas de otra etapa por error
        await pa.evaluate("go('plan')"); await pa.wait_for_timeout(300)
        check(await pa.is_visible('text=Ver el meal prep de la semana'), 'el plan lleva al meal prep')
        await pa.evaluate("S.shopMode='menu';go('compras')"); await pa.wait_for_timeout(400)
        check(await pa.is_visible('text=Para cocinar') and await pa.is_visible('text=Lista de compras'), 'meal prep: comidas, para cocinar y lista de compras')
        await overflow(pa, 'plan Aibel 390 oscuro')
        for p in (pa, pb): fails.extend('FALLA error JS ' + e for e in p.errs)
        await b.close()
    print('\n'.join(notes + fails)); print(f'\n{len(notes)} bien, {len(fails)} con problemas')
    sys.exit(1 if fails else 0)

asyncio.run(main())
