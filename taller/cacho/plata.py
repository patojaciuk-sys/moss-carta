from playwright.sync_api import sync_playwright
J=open('enc.js').read()
with sync_playwright() as p:
    b=p.chromium.launch(); mal=0; c=b.new_context(viewport={'width':390,'height':745},is_mobile=True,has_touch=True,locale='es-AR',timezone_id='America/Argentina/Cordoba'); g=c.new_page(); g.goto('http://localhost:8790/agenda#hoy'); g.wait_for_selector('#entra form'); g.fill('[name=c]','una de prueba 7')
    if g.locator('[name=d]').count(): g.fill('[name=d]','una de prueba 7')
    g.click('#entra button'); g.wait_for_selector('#lista .cel')
    for w,h in ((320,568),(360,640),(375,667),(390,745),(430,932)):
        g.set_viewport_size({'width':w,'height':h}); g.click('.barra [data-v=hoy]'); g.wait_for_timeout(200)
        for v in ('$126.000','$480.000','$1.260.000'):
            g.evaluate("v=>{document.querySelector('#resumen b:last-of-type');[...document.querySelectorAll('#resumen b')].at(-1).textContent=v}",v); g.wait_for_timeout(80); o=[x for x in g.evaluate(J)]; mal+=len(o); print(w,v,o[:3]) if o else None
        g.click('.barra [data-v=plata]'); g.wait_for_timeout(200)
        for i in range(3): g.locator('#p-plata .pest button').nth(i).click(); g.wait_for_timeout(150); o=g.evaluate(J); mal+=len(o); print(w,'caja',i,o[:3]) if o else None
    print(mal,'mal'); b.close()
