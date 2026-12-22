import sys
from playwright.sync_api import sync_playwright
U='http://localhost:8790/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader']); c=b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True,locale='es-AR',reduced_motion='reduce'); g=c.new_page(); er=[]
    g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
    g.goto(U+'agenda'); g.wait_for_selector('#entra form'); g.fill('[name=c]','una de prueba 7')
    if g.locator('[name=d]').count(): g.fill('[name=d]','una de prueba 7')
    g.tap('#entra button'); g.wait_for_selector('#lista .cel'); g.wait_for_timeout(500)
    for v in ('hoy','avisos','fijos','tienda','plata','mas','ajustes','fotos','historia'):
        if v not in('hoy',): g.evaluate(f"document.querySelector('[data-v={v}]').click()"); g.wait_for_timeout(1800 if v=='historia' else 350)
        g.screenshot(path=f'w_n_{v}.png'); print(v,g.evaluate("document.documentElement.scrollWidth>innerWidth"))
        if v in('fotos','ajustes'): g.tap('#atras'); g.wait_for_timeout(200)
    g.evaluate("document.querySelector('[data-v=hoy]').click()"); g.wait_for_timeout(300); g.locator('#lista .cel[data-t]').first.tap(); g.wait_for_timeout(500); g.screenshot(path='w_n_turno.png'); print(er); b.close()
