import asyncio, hashlib
from playwright.async_api import async_playwright
TOK = hashlib.sha256(b'ketoduo:prueba').hexdigest()
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    c=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2, permissions=['microphone'])
    await c.add_cookies([{'name':'kd','value':TOK,'domain':'localhost','path':'/'}]); pg=await c.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
    await pg.goto('http://localhost:8790/'); await pg.wait_for_timeout(800)
    await pg.evaluate("(()=>{localStorage.setItem('ketoduo_dev','a');S.onb={a:'x'};S.me='a';document.getElementById('ob')?.remove();save();go('hoy')})()"); await pg.wait_for_timeout(300)
    # voz
    await pg.click('[aria-label="Contar con la voz lo que comí"] >> nth=0'); await pg.wait_for_timeout(2500)
    await pg.click('text=/Listo \\(/'); await pg.wait_for_timeout(2500)
    await pg.screenshot(path='/home/claude/voz1.png')
    print('review:', await pg.evaluate("document.querySelector('#sheetPan').innerText.slice(0,300)"))
    await pg.fill('[aria-label="Gramos de Huevo"]', '150'); await pg.dispatch_event('[aria-label="Gramos de Huevo"]','change'); await pg.wait_for_timeout(200)
    await pg.click('text=Agregar'); await pg.wait_for_timeout(200)
    print('items', await pg.evaluate("JSON.stringify(L('a').ate)"))
    # editar cantidad
    await pg.click('#sheetPan .list .grow >> nth=0'); await pg.fill('#askV','50'); await pg.click('#askOk'); await pg.wait_for_timeout(200)
    print('editado', await pg.evaluate("JSON.stringify(Object.values(L('a').ate)[0][0])"))
    # texto
    await pg.click('text=Escribilo'); await pg.fill('#askV','dos huevos y un tostado'); await pg.click('#askOk'); await pg.wait_for_timeout(1500)
    print('review texto:', 'Tostado' in await pg.inner_text('#sheetPan'))
    await pg.click('text=Descartar'); await pg.click('text=Listo'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='/home/claude/voz2.png', full_page=True)
    # receta y compras
    await pg.evaluate("openRecipe(RECIPES.find(r=>/berenjena de queso/i.test(r.t)).id)"); await pg.wait_for_timeout(300); await pg.screenshot(path='/home/claude/receta.png')
    await pg.evaluate("closeSheet();S.shopMode='menu';go('compras')"); await pg.wait_for_timeout(400); await pg.screenshot(path='/home/claude/compras.png', full_page=True)
    print('ERR', errs); await b.close()
asyncio.run(main())
