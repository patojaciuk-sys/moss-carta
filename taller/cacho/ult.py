from playwright.sync_api import sync_playwright
U='http://localhost:8790/'
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); er=[]
    c=b.new_context(viewport={'width':360,'height':640},device_scale_factor=2,is_mobile=True,has_touch=True); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e)))
    S=lambda n:g.screenshot(path=f'w_{n}.png')
    g.goto(U+'#cortes'); g.wait_for_timeout(900); g.tap('[data-ci="3"]'); g.wait_for_timeout(900); S('y1'); g.tap('#cPedir'); g.wait_for_timeout(700); S('y2')
    g.evaluate("document.querySelectorAll('#dias [data-k]:not([disabled])')[2].click()"); g.wait_for_timeout(200); g.tap('.horas [data-t] >> nth=2'); g.wait_for_timeout(500); S('y3'); g.fill('[name=nombre]','Mati Prueba'); g.fill('[name=tel]','3472555444'); g.tap('#ft button.bt'); g.wait_for_selector('#ag'); g.wait_for_timeout(500); S('y4')
    g.tap('.dosln a'); g.wait_for_selector('#mo'); g.wait_for_timeout(400); S('y5'); g.tap('#mo'); g.wait_for_selector('.horas'); g.wait_for_timeout(300); S('y6'); g.goto(U+'?z=1#inicio'); g.wait_for_timeout(3500); S('y7'); g.goto(U+'?z=1#cuenta'); g.wait_for_timeout(900); S('y8'); g.goto(U+'legal'); g.wait_for_timeout(500); S('y9')
    for n,w,h in(('y10',1366,768),('y11',820,1100)):
        d=b.new_context(viewport={'width':w,'height':h}).new_page(); d.goto(U); d.wait_for_timeout(4000); d.screenshot(path=f'w_{n}.png')
    print(er); b.close()
