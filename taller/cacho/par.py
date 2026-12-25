import sys,json
from playwright.sync_api import sync_playwright
W,H=int(sys.argv[1]),int(sys.argv[2]); P=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(); mk=lambda:b.new_context(viewport={'width':W,'height':H},device_scale_factor=2,is_mobile=True,has_touch=True,locale='es-AR',timezone_id='America/Argentina/Cordoba').new_page()
    g=mk(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('console',lambda m:m.type=='error' and er.append(m.text)); n=[0]
    def S(q,nm): q.wait_for_timeout(450); q.screenshot(path=f'w_{P}{nm}.png')
    g.goto('http://localhost:8790/#reservar'); g.wait_for_selector('#horas button'); S(g,'1'); g.tap('[data-dos="1"]'); S(g,'2')
    d=g.locator('#dias .dia:not([disabled])'); hs=g.locator('#horas .horas button')
    for i in range(min(2,d.count()-1),d.count()):   # el primer día, desde el tercero, que tenga más de una hora para ir de a dos
        d.nth(i).tap(); g.wait_for_timeout(200)
        if hs.count()>1: break
    hs.nth(1).tap(); S(g,'3')
    g.tap('[data-reng="2"] .op >> nth=0'); S(g,'4'); g.locator('[data-reng="2"] [data-hs=barba2]').tap(); g.wait_for_timeout(100)
    g.tap('#ft .bt.lleno'); S(g,'5'); print('errores marcados', g.locator('#ft .er:not([hidden])').all_inner_texts())
    g.fill('[name=nombre]','Mati Uno'); g.fill('[name=tel]','3472 555901'); g.fill('[name=otro]','Bruno Dos'); g.tap('#ft .bt.lleno'); g.wait_for_selector('.cuando'); S(g,'6')
    # atrás del celular cierra la hoja y no se va
    g.go_back(); g.wait_for_timeout(400); print('atrás:',g.url,g.evaluate("document.getElementById('hoja').open")); 
    g.evaluate("location.hash='#inicio'"); S(g,'7'); g.evaluate("location.hash='#cuenta'"); S(g,'8')
    with g.expect_navigation(): g.tap('#cta .op[href*=turno]')
    g.wait_for_selector('#ca'); S(g,'9'); tu=g.url; g.tap('#mo'); g.wait_for_selector('.horas'); S(g,'a'); g.tap('#no'); g.tap('#ca'); S(g,'b'); g.tap('#no'); g.wait_for_timeout(200)
    # el panel
    q=mk(); q.on('pageerror',lambda e:er.append('panel '+str(e))); q.goto('http://localhost:8790/agenda'); q.wait_for_selector('#entra form'); q.fill('[name=c]','una de prueba 7')
    if q.locator('[name=d]').count(): q.fill('[name=d]','una de prueba 7')
    q.tap('#entra button'); q.wait_for_selector('#lista .cel'); print('globo avisos',q.locator('#globo').inner_text()); q.tap('.barra [data-v=avisos]'); S(q,'c'); print('globo visto',q.evaluate("document.getElementById('globo').hidden+' '+document.getElementById('globo').textContent"))
    q.locator('[data-ent^=CB]').first.tap(); S(q,'d'); q.tap('#hoja [data-a=mover]'); S(q,'e'); q.go_back(); q.wait_for_timeout(300); print('panel atrás',q.url,q.evaluate("document.getElementById('hoja').open"))
    q.tap('.barra [data-v=hoy]'); q.wait_for_timeout(200); q.evaluate("document.querySelector('.cel .nvs')?.scrollIntoView({block:'center'})"); S(q,'f'); q.locator('.cel:has(.nvs)').first.tap(); q.wait_for_timeout(300); q.tap('#hoja [data-a=cancelar]'); S(q,'g'); q.tap('#hoja [data-x] >> nth=-1'); q.wait_for_timeout(400)
    q.evaluate("history.length"); q.locator('.cel:has(.nvs)').first.tap(); q.wait_for_timeout(300); q.tap('#hoja [data-a=conocido]'); q.wait_for_timeout(500); print('sigue marcado',q.locator('#hoja .nvc').count()); q.tap('#hoja [data-x]'); q.wait_for_timeout(300)
    # va uno solo, cancelan y vuelven
    g.goto(tu); g.wait_for_selector('#ca'); g.tap('#co'); g.wait_for_selector('.voy'); g.tap('#ca'); g.tap('#b2'); g.wait_for_selector('#vo'); S(g,'h'); g.tap('#vo'); g.wait_for_selector('#ca'); g.tap('#ca'); g.tap('#b1'); g.wait_for_timeout(500); S(g,'i')
    print('ERRORES',er); b.close()
