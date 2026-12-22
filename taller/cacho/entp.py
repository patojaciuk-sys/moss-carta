from playwright.sync_api import sync_playwright
Q="document.querySelector('#intro')"
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':745},device_scale_factor=1.5,is_mobile=True,has_touch=True,locale='es-AR',timezone_id='America/Argentina/Cordoba'); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    def cuadros(pre,ts):
        g.goto('about:blank'); g.goto('http://localhost:8790/agenda',wait_until='commit'); g.wait_for_selector('#intro',state='attached'); g.evaluate("(()=>{const st=window.setTimeout;for(let i=1;i<60;i++)clearTimeout(i);document.querySelector('#intro').getAnimations({subtree:true}).forEach(a=>a.pause())})()"); g.wait_for_timeout(900); 
        if g.evaluate(Q+'==null'): print('sin intro'); return
        g.evaluate('__lugar()'); g.evaluate(Q+".getAnimations({subtree:true}).forEach(a=>a.pause())")
        for n,t in enumerate(ts): g.evaluate(Q+f".getAnimations({{subtree:true}}).forEach(a=>a.currentTime=a.animationName==='if'&&a.effect.target.classList.contains('lgo')?{t}-1690:{t})"); g.screenshot(path=f'w_{pre}{n}.png')
    cuadros('p',(600,1660,1960,2140,2435))
    # de corrido: ¿termina, y se puede usar?
    g.goto('about:blank'); g.goto('http://localhost:8790/agenda'); g.wait_for_function(Q+'==null',timeout=5000); print('termina sola; clase:',repr(g.evaluate('document.documentElement.className'))); g.screenshot(path='w_p5.png')
    g.wait_for_selector('#entra form'); g.fill('[name=c]','una de prueba 7')
    if g.locator('[name=d]').count(): g.fill('[name=d]','una de prueba 7')
    g.tap('#entra button'); g.wait_for_selector('#lista .cel')
    cuadros('r',(600,1660,1960,2140,2435)); g.goto('about:blank'); g.goto('http://localhost:8790/agenda'); g.wait_for_function(Q+'==null',timeout=5000); g.wait_for_timeout(200); g.screenshot(path='w_r5.png'); print('adentro',g.locator('#lista .cel').count())
    g.goto('about:blank'); g.goto('http://localhost:8790/agenda#avisos'); g.wait_for_timeout(300); print('desde un aviso no aparece:',g.evaluate(Q+'==null')); g.goto('about:blank'); g.goto('http://localhost:8790/agenda'); g.wait_for_timeout(250); g.mouse.click(200,400); g.wait_for_timeout(400); print('se saltea con un toque:',g.evaluate(Q+'==null'))
    print(er); b.close()
