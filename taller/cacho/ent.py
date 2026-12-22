from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':745},device_scale_factor=1.5,is_mobile=True,has_touch=True); g=c.new_page(); g.on('pageerror',lambda e:print('ERR',e))
    g.goto('http://localhost:8790/',wait_until='commit'); g.wait_for_selector('#intro',state='attached')
    # se frena el reloj de las animaciones para mirar cada momento
    g.evaluate("(()=>{const st=window.setTimeout;for(let i=1;i<200;i++)clearTimeout(i);document.querySelector('#intro').getAnimations({subtree:true}).concat(document.querySelector('.hero h1').getAnimations(),document.querySelector('#corto').getAnimations()).forEach(a=>a.pause())})()")
    g.wait_for_selector('#tres button'); g.evaluate("__lugar()")
    for n,t in enumerate((250,600,1050,1660,1900,2080,2435)):
        g.evaluate(f"document.querySelector('#intro')&&document.querySelector('#intro').getAnimations({{subtree:true}}).concat(document.querySelector('.hero h1').getAnimations(),document.querySelector('#corto').getAnimations()).forEach(a=>a.currentTime={t})"); g.screenshot(path=f'w_e{n}.png')
    b.close()
