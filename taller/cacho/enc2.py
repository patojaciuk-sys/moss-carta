import sys,json
from contr import medir
CT={}
from playwright.sync_api import sync_playwright
J=open('enc.js').read(); D=json.load(open('lleno.json')); TAM=[(320,568),(360,640),(390,745),(430,932),(844,390),(1366,768)]; FOTO='390x745'
TAM=[t for t in TAM if len(sys.argv)<2 or f'{t[0]}x{t[1]}' in sys.argv[1:]]   # enc2.py 320x568 360x640: solo esos tamaños, para correr varios a la vez
vistos={}
with sync_playwright() as p:
    b=p.chromium.launch(); er=[]; fotos=[]
    for w,h in TAM:
        t=f'{w}x{h}'; m=w<1000; c=b.new_context(viewport={'width':w,'height':h},is_mobile=m,has_touch=m,device_scale_factor=2 if t==FOTO else 1,locale='es-AR',timezone_id='America/Argentina/Cordoba')
        def mira(g,d):
            g.wait_for_timeout(380)
            if t==FOTO: n=f'x{len(fotos):02d}'; g.screenshot(path=f'w_{n}.png'); fotos.append(n+' '+d); medir(g,d,CT)
            for r in g.evaluate(J): vistos.setdefault((d,r),[]).append(t)
        g=c.new_page(); g.on('pageerror',lambda e:er.append((t,str(e))))
        g.goto('http://localhost:8790/legal'); g.evaluate("([a,n,t])=>localStorage.setItem('cacho_yo',JSON.stringify({token:a,nombre:n,tel:t}))",[D['token'],D['nombre'],D['tel']])
        g.goto('http://localhost:8790/#inicio'); g.wait_for_function("!document.getElementById('intro')"); g.wait_for_timeout(500); mira(g,'inicio con datos')
        def ir(v): g.evaluate(f"location.hash='#{v}'"); g.wait_for_timeout(150)
        cerrar=lambda q:(q.evaluate("document.querySelector('#hoja').close()"),q.wait_for_timeout(260))
        ir('tienda'); mira(g,'tienda con productos'); g.locator('[data-prod]:not([disabled])').first.click(); mira(g,'apartar'); cerrar(g); ir('curso'); mira(g,'curso anotado'); ir('cuenta'); mira(g,'cuenta con todo')
        ir('reservar'); g.wait_for_timeout(200); g.click(f"[data-k='{D['k']}']"); mira(g,'día completo'); g.click('[data-espera]'); mira(g,'hoja espera'); cerrar(g); g.click('[data-dos="1"]'); mira(g,'día completo de a dos')
        # falta uno al lado: solo hay lugar para uno
        g.route('**/api/web*',lambda r:r.abort()); g.evaluate("localStorage.removeItem('cacho_web')"); g.reload(); g.wait_for_timeout(700); mira(g,'reservar sin conexión'); ir('inicio'); mira(g,'inicio sin conexión'); ir('fijo'); mira(g,'fijo sin conexión'); g.unroute('**/api/web*')
        g.evaluate("t=>localStorage.setItem('cacho_yo',JSON.stringify({token:t}))",D['espera']); g.goto('http://localhost:8790/?a=1#inicio'); g.wait_for_timeout(3200); mira(g,'inicio con lugar liberado')
        g.goto('http://localhost:8790/turno?o='+D['oferta']); g.wait_for_selector('#si,.bt'); mira(g,'oferta'); g.goto('http://localhost:8790/turno?o=OF-XXXXXX'); g.wait_for_timeout(400); mira(g,'oferta que no existe')
        g.goto('http://localhost:8790/turno?c='+D['turno']); g.wait_for_selector('#ca'); mira(g,'turno nombre largo')
        g.evaluate("""()=>{}"""); 
        for opi,n in ((0,'opinar'),(1,'opinó')):
            g.route('**/api/turno*',lambda r,rq,opi=opi:r.fulfill(json={'turno':{'id':'CB-AAAAAA','tipo':'turno','k':'2026-12-01','m':600,'nombre':'Maximiliano','serv':'corte','vivo':True,'paso':True,'conf':0,'opi':opi,'precio':15000},'google':'https://g.co'})); g.reload(); g.wait_for_timeout(500); mira(g,n); g.unroute('**/api/turno*')
        g.route('**/api/turno*',lambda r:r.fulfill(json={'oferta':{'id':'OF-A','k':'2026-12-23','m':600,'vence':1,'nombre':'Maximiliano','serv':'corte','sigue':False}})); g.goto('http://localhost:8790/turno?o=OF-A'); g.wait_for_timeout(400); mira(g,'oferta vencida'); g.unroute('**/api/turno*')
        g.route('**/api/turno*',lambda r:r.abort()); g.reload(); g.wait_for_timeout(400); mira(g,'turno sin conexión'); g.unroute('**/api/turno*')
        q=c.new_page(); q.on('pageerror',lambda e:er.append((t,'panel '+str(e)))); q.goto('http://localhost:8790/agenda'); q.wait_for_selector('#entra form'); q.wait_for_function("!document.getElementById('intro')"); mira(q,'entrar al panel'); q.click('#entra button'); mira(q,'entrar sin clave'); q.fill('[name=c]','una de prueba 7'); q.click('#entra button'); q.wait_for_selector('#lista .cel'); q.evaluate("k=>{const f=document.getElementById('fecha');f.value=k;f.dispatchEvent(new Event('change'))}",D['k']); mira(q,'panel día lleno')
        q.click(f"[data-t='{D['turno']}']"); mira(q,'panel turno con pedido'); cerrar(q); q.locator('.cel.blo').first.click(); mira(q,'panel bloqueado'); cerrar(q)
        for v in ('avisos','fijos','tienda','plata'): q.click(f'.barra [data-v={v}]'); mira(q,'panel '+v)
        q.click('.barra [data-v=tienda]'); q.locator('[data-prod]:not([data-prod=nuevo])').first.click(); mira(q,'panel editar producto'); cerrar(q)
        for v in ('curso','ajustes','opiniones'): q.click('.barra [data-v=mas]'); q.click(f'.menu [data-v={v}]'); mira(q,'panel '+v)
        q.click('.barra [data-v=hoy]'); q.click('#accs [data-cerrar-dia]'); mira(q,'panel cerrar día'); cerrar(q)
        q.route('**/api/panel*',lambda r:r.abort()); q.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); q.wait_for_timeout(300); mira(q,'panel sin conexión')
        c.close()
    b.close()
for (d,r),t in sorted(vistos.items()): print(d,'|',r,'|',' '.join(t) if len(t)<len(TAM) else 'todos')
print('CONTRASTE BAJO',CT); print('ERRORES',er); print('; '.join(fotos))
