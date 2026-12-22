from playwright.sync_api import sync_playwright
# de punta a punta, sin frenar nada: ¿el logo que viaja termina justo donde queda el del inicio?
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in ((390,745),(360,640),(414,860),(1366,768)):
        g=b.new_page(viewport={'width':w,'height':h}); g.on('pageerror',lambda e:print('ERR',e)); g.goto('http://localhost:8790/')
        m=g.evaluate('''()=>new Promise(r=>{let u=null;const f=()=>{const i=document.querySelector('#intro .lgo');if(!i){const d=document.getElementById('logo').getBoundingClientRect();return r({viaje:u,final:[d.left,d.top,d.width].map(Math.round),oculto:getComputedStyle(document.getElementById('logo')).opacity,clase:document.documentElement.className,foto:document.querySelector('.carita img').naturalWidth,ancho:document.documentElement.scrollWidth-innerWidth})}const a=i.getBoundingClientRect();u=[a.left,a.top,a.width].map(Math.round);requestAnimationFrame(f)};f()})'''); print(w,h,m); g.close()
    # toque para saltearla y entrada directa a otra sección
    g=b.new_page(viewport={'width':390,'height':745}); g.goto('http://localhost:8790/'); g.wait_for_timeout(300); g.mouse.click(200,300); g.wait_for_timeout(700); print('salteada',g.evaluate("[!document.getElementById('intro'),document.documentElement.className,getComputedStyle(document.getElementById('logo')).opacity]"))
    g=b.new_page(viewport={'width':390,'height':745}); g.goto('http://localhost:8790/#cortes'); g.wait_for_timeout(500); print('directa a cortes',g.evaluate("[!document.getElementById('intro'),getComputedStyle(document.querySelector('header .marca')).visibility]")); g.evaluate("location.hash='#inicio'"); g.wait_for_timeout(500); print('vuelve a inicio',g.evaluate("[getComputedStyle(document.getElementById('logo')).opacity,getComputedStyle(document.querySelector('header .marca')).visibility]"))
    b.close()
