from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':745},device_scale_factor=2,is_mobile=True,has_touch=True,locale='es-AR',timezone_id='America/Argentina/Cordoba'); g=c.new_page(); g.on('pageerror',lambda e:print('ERR',e)); d=c.new_cdp_session(g)
    T=lambda ty,*ps:d.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(ps)]})
    def pinza(cx,cy,a,z,n=8):
        T('touchStart',(cx-a,cy)); T('touchStart',(cx-a,cy),(cx+a,cy))
        for k in range(1,n+1): r=a+(z-a)*k/n; T('touchMove',(cx-r,cy),(cx+r,cy)); g.wait_for_timeout(16)
        T('touchEnd'); g.wait_for_timeout(400)
    def toque(x,y): T('touchStart',(x,y)); T('touchEnd')
    esc=lambda:g.evaluate('visualViewport.scale')
    L=lambda:g.evaluate("(()=>{const l=document.getElementById('lupa');if(!l||!l.open)return 'cerrada';const i=l.querySelector('img'),r=i.getBoundingClientRect();return [i.alt,i.style.transform,[r.left,r.top,r.width,r.height].map(Math.round)]})()")
    # control: una página común sí se agranda con el mismo gesto
    g.goto('http://localhost:8790/legal'); g.evaluate("document.querySelector('meta[name=viewport]').content='width=device-width, initial-scale=1';document.documentElement.style.touchAction=document.body.style.touchAction='auto'"); g.wait_for_timeout(200); pinza(195,400,40,150); print('control sin bloqueo',esc())
    g.goto('about:blank')
    for u,pts in (('/',[(195,340),(195,464),(195,240)]),('/#reservar',[(195,300)]),('/#cortes',[(195,560)]),('/legal',[(195,400)]),('/agenda',[(195,400)])):
        g.goto('about:blank'); g.goto('http://localhost:8790'+u); g.wait_for_timeout(3300 if u=='/' else 900)
        for q in pts: pinza(*q,40,150); print('bloqueo',u,q,'escala',esc(),L())
        toque(*pts[0]); g.wait_for_timeout(60)
    # cortes: pellizco directo en la foto
    g.goto('about:blank'); g.goto('http://localhost:8790/#cortes'); g.wait_for_timeout(900); g.screenshot(path='w_z0.png')
    pinza(200,330,50,130); print('pellizco en la foto',L(),'pagina',esc()); g.screenshot(path='w_z1.png')
    T('touchStart',(200,300)); [T('touchMove',(200-k*12,300+k*5)) for k in range(1,9)]; T('touchEnd'); g.wait_for_timeout(350); print('arrastre',L())
    pinza(200,330,130,30); print('achicar',L()); g.screenshot(path='w_z2.png')
    toque(200,300); g.wait_for_timeout(90); toque(200,300); g.wait_for_timeout(400); print('doble toque',L()); toque(200,300); g.wait_for_timeout(90); toque(200,300); g.wait_for_timeout(400); print('doble toque otra vez',L())
    T('touchStart',(300,300)); [T('touchMove',(300-k*15,300)) for k in range(1,11)]; T('touchEnd'); g.wait_for_timeout(700); print('pasar a la siguiente',L(),g.evaluate("document.getElementById('cNom').textContent"))
    g.go_back(); g.wait_for_timeout(400); print('atrás del celular',L(),g.evaluate('location.hash')); 
    g.tap('.lup'); g.wait_for_timeout(500); print('botón lupa',L()); g.tap('#lupa button'); g.wait_for_timeout(400); print('cerrar',L(),g.evaluate('location.hash'))
    # pasar cortes con el dedo sigue andando
    T('touchStart',(330,330)); [(T('touchMove',(330-k*25,330)),g.wait_for_timeout(16)) for k in range(1,11)]; T('touchEnd'); g.wait_for_timeout(900); print('deslizar la tira',g.evaluate("document.getElementById('cNom').textContent"),L())
    g.goto('about:blank'); g.goto('http://localhost:8790/'); g.wait_for_timeout(3200); g.tap('.carita'); g.wait_for_timeout(500); print('foto de Cacho',L()); g.screenshot(path='w_z3.png'); T('touchStart',(200,300)); [T('touchMove',(200,300+k*15)) for k in range(1,11)]; T('touchEnd'); g.wait_for_timeout(400); g.wait_for_timeout(300); print('bajar para cerrar',L(),g.evaluate('location.hash+scrollY')); g.screenshot(path='w_z4.png')
    pinza(75,100,14,60); print('pellizco en la foto de Cacho',L(),esc()); g.go_back(); g.wait_for_timeout(300)
    g.evaluate("location.hash='#curso'"); g.wait_for_timeout(500); g.tap('#tCurso img'); g.wait_for_timeout(500); print('curso',L()); g.screenshot(path='w_z5.png')
    b.close()
