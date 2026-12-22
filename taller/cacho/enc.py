import sys
from contr import medir
CT={}
from playwright.sync_api import sync_playwright
J=open('enc.js').read(); TAM=[(320,568),(360,640),(375,667),(390,745),(430,932),(768,1024),(844,390),(1366,768)]
if len(sys.argv)>1: TAM=[tuple(map(int,a.split('x'))) for a in sys.argv[1:]]
vistos={}
def mira(g,donde,tam):
    g.wait_for_timeout(330)
    if tam=='390x745': medir(g,donde,CT)
    for r in g.evaluate(J): vistos.setdefault((donde,r),[]).append(tam)
LARGO='Maximiliano Fernández Rodríguez'
with sync_playwright() as p:
    b=p.chromium.launch(); er=[]
    # datos difíciles: nombre largo, de a dos, cliente fijo, espera
    for w,h in TAM:
        t=f'{w}x{h}'; m=w<1000; c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if t=='390x745' else 1,is_mobile=m,has_touch=m,locale='es-AR',timezone_id='America/Argentina/Cordoba'); g=c.new_page(); g.on('pageerror',lambda e:er.append((t,str(e)))); g.on('console',lambda q:q.type=='error' and er.append((t,q.text)))
        g.goto('http://localhost:8790/#cortes'); g.wait_for_selector('#pista img')
        def ir(v): g.evaluate(f"location.hash='#{v}'"); g.wait_for_timeout(120)
        cerrar=lambda q:(q.evaluate("document.querySelector('#hoja').close()"),q.wait_for_timeout(260))
        for v in ('inicio','cortes','reservar','tienda','curso','fijo','cuenta'): ir(v); mira(g,v,t)
        for i in range(6): ir('cortes'); g.evaluate(f"document.querySelectorAll('#minis button')[{i}].click()"); g.wait_for_timeout(500); mira(g,f'corte {i}',t)
        ir('reservar'); g.click('[data-dos="1"]'); mira(g,'reservar dos',t)
        ld=g.locator('#dias .dia:not([disabled]):has-text("libre")'); ld.nth(TAM.index((w,h))%max(1,ld.count())).click(); g.wait_for_timeout(150); mira(g,'reservar dos otro día',t)
        g.locator('#horas .horas button').first.click(); mira(g,'hoja dos',t); g.click('#ft .bt.lleno'); mira(g,'hoja dos con errores',t); g.click('[data-reng="1"] .op >> nth=0'); mira(g,'hoja dos servicios',t)
        g.fill('[name=nombre]',LARGO); g.fill('[name=tel]','3472 55'+str(1000+w).zfill(4)); g.fill('[name=otro]',LARGO[::-1][:31]); g.click('#ft .bt.lleno'); g.wait_for_selector('.cuando'); mira(g,'listo dos',t); cerrar(g)
        for v in ('inicio','cuenta'): ir(v); mira(g,v+' con turno',t)
        ir('reservar'); g.click('[data-dos="0"]'); g.locator('#horas .horas button').last.click(); mira(g,'hoja uno',t); g.click('#ft .bt.lleno'); g.wait_for_selector('.cuando'); mira(g,'listo uno',t); cerrar(g)
        ir('fijo'); [g.locator('#sem button').nth(i).click() or g.wait_for_timeout(120) for i in range(6) if not g.locator('#fhoras .horas button').count()]; g.locator('#fhoras .horas button').first.click(); mira(g,'hoja fijo',t); g.click('#ff .bt.lleno'); g.wait_for_selector('#ag'); mira(g,'listo fijo',t); cerrar(g)
        ir('cuenta'); mira(g,'cuenta llena',t); g.locator('[data-mifijo]').first.click(); mira(g,'mi fijo',t); cerrar(g); g.click('[data-borrar]'); mira(g,'borrar datos',t); cerrar(g)
        ir('inicio'); g.locator('[data-cancelar=arrepentimiento]').click(); mira(g,'arrepentimiento',t); cerrar(g); g.locator('[data-cancelar=baja]').click(); mira(g,'baja',t); cerrar(g)
        ir('curso'); g.click('[data-curso]'); mira(g,'hoja curso',t); cerrar(g)
        ir('cuenta'); u=g.locator('#cta a.op[href*=turno]').first.get_attribute('href'); g.goto('http://localhost:8790'+u); g.wait_for_selector('#ca'); mira(g,'turno',t); g.click('#mo'); g.wait_for_selector('.a #no'); mira(g,'turno mover',t); g.click('#no'); g.click('#ca'); mira(g,'turno cancelar',t)
        if g.locator('#b2').count(): g.click('#b2'); g.wait_for_selector('#vo'); mira(g,'turno cancelado',t); g.click('#vo'); g.wait_for_selector('#ca')
        g.goto('http://localhost:8790/turno?c=CB-ZZZZZZ'); g.wait_for_timeout(400); mira(g,'turno no existe',t); g.goto('http://localhost:8790/legal'); mira(g,'legal',t)
        # panel
        q=c.new_page(); q.on('pageerror',lambda e:er.append((t,'panel '+str(e)))); q.goto('http://localhost:8790/agenda'); q.wait_for_selector('#entra form'); q.wait_for_function("!document.getElementById('intro')"); mira(q,'entrada',t); q.fill('[name=c]','una de prueba 7')
        if q.locator('[name=d]').count(): q.fill('[name=d]','una de prueba 7')
        q.click('#entra button'); q.wait_for_selector('#lista .cel'); 
        for v in ('hoy','avisos','fijos','tienda','plata','mas'): q.click(f'.barra [data-v={v}]'); mira(q,'panel '+v,t)
        for v in ('historia','vuelven','opiniones','fotos','curso','ajustes'): q.click('.barra [data-v=mas]'); q.click(f'.menu [data-v={v}]'); mira(q,'panel '+v,t)
        q.click('.barra [data-v=avisos]'); q.wait_for_timeout(100)
        n=q.locator('[data-ent^=CB]')
        if n.count(): n.first.click(); mira(q,'panel hoja turno',t); q.click('#hoja [data-a=mover]'); mira(q,'panel mover',t); cerrar(q); n.first.click(); q.click('#hoja [data-a=avisar]'); mira(q,'panel mensaje',t); cerrar(q)
        d=q.locator('[data-ent^=CB]:has-text(" y ")')
        if d.count(): d.first.click(); mira(q,'panel hoja dos',t); q.click('#hoja [data-a=cancelar]'); mira(q,'panel cancelar dos',t); cerrar(q)
        q.click('.barra [data-v=hoy]'); q.locator('[data-libre]').first.click(); mira(q,'panel anotar',t); cerrar(q)
        q.click('.barra [data-v=fijos]'); q.click('[data-mas-fijo]'); mira(q,'panel alta fijo',t); cerrar(q); q.locator('[data-fijo]').first.click(); mira(q,'panel hoja fijo',t); cerrar(q)
        q.click('.barra [data-v=tienda]'); q.click('[data-prod=nuevo]'); mira(q,'panel producto',t); cerrar(q)
        q.click('.barra [data-v=mas]'); q.click('.menu [data-v=ajustes]'); q.locator('[data-hor]').first.click(); mira(q,'panel horario',t); cerrar(q); q.click('[data-clave]'); mira(q,'panel clave',t); cerrar(q)
        c.close()
    b.close()
for (d,r),t in sorted(vistos.items()): print(d,'|',r,'|',' '.join(t) if len(t)<len(TAM) else 'todos')
print('CONTRASTE BAJO',CT); print('ERRORES',er)
