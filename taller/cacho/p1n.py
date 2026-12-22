# panel de punta a punta contra el servidor local, con toques
import json,re
from playwright.sync_api import sync_playwright
U='http://localhost:8790/'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader'])
    def ctx(w=390,h=844): return b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=w<700,has_touch=w<700,locale='es-AR',reduced_motion='reduce',accept_downloads=True)
    c=ctx(); g=c.new_page(); er=[]
    def oye(g,n): g.on('pageerror',lambda e:er.append(n+' '+str(e))); g.on('console',lambda m:er.append(n+' '+m.text) if m.type=='error' else None)
    oye(g,'panel'); foto=lambda n,full=False,q=None:(q or g).screenshot(path=f'w_{n}.png',full_page=full); W=lambda t=350:g.wait_for_timeout(t)
    g.goto(U+'agenda'); g.wait_for_selector('#entra form'); W(); foto('p_crear')
    g.fill('[name=c]','12345678'); g.fill('[name=d]','12345678'); g.tap('#entra button'); print('floja:',g.inner_text('#entra .er'))
    g.fill('[name=c]','una de prueba 7'); g.fill('[name=d]','una de prueba 7'); g.tap('#entra button'); g.wait_for_selector('#lista .cel'); W(600); foto('p_hoy')
    # cliente reserva desde otro celular y el panel se entera solo
    c2=ctx(); q=c2.new_page(); oye(q,'web'); q.goto(U+'#reservar'); q.wait_for_selector('.horas [data-t]'); q.wait_for_timeout(300)
    q.evaluate("document.querySelectorAll('#dias [data-k]:not([disabled])')[1].click()"); q.tap('.horas [data-t] >> nth=0'); q.wait_for_timeout(400); q.fill('[name=nombre]','Mati Prueba'); q.fill('[name=tel]','3472555111'); q.tap('#ft button.bt'); q.wait_for_selector('#ag'); cod=q.inner_text('.hoja b.num'); print('codigo',cod)
    g.wait_for_selector('.aviso.si',timeout=20000); print('aviso:',g.inner_text('#aviso')); 
    man=g.evaluate("new Date(Date.now()-108e5+864e5).toISOString().slice(0,10)")
    g.tap('[data-v=avisos]'); W(); foto('p_avisos'); print('globo',g.inner_text('#globo') if g.is_visible('#globo') else None)
    if g.locator('[data-rec^=CB]').count(): g.tap('[data-rec^=CB]'); W(450); foto('p_rec'); print('wa',g.get_attribute('#wa','href')[:120]); g.tap('[data-x]')
    # tienda
    g.tap('[data-v=mas]'); W(); foto('p_mas'); g.tap('.barra [data-v=tienda]'); W(); foto('p_tienda'); g.tap('[data-prod=nuevo]'); W(450); g.set_input_files('[name=foto]','../../cacho/img/compartir.jpg'); g.wait_for_selector('#fv img'); g.fill('[name=nombre]','Gorra negra'); g.fill('[name=precio]','18.500'); g.fill('[name=stock]','2'); W(); foto('p_prod'); g.tap('#fpr button.bt'); W(800); foto('p_tienda2')
    g.tap('.barra [data-v=mas]')
    # fotos de la web: una de un corte y una de un famoso
    g.tap('.menu [data-v=fotos]'); W(); foto('p_fotos',True); g.tap('[data-foto=c-mid]'); W(400); g.set_input_files('[name=foto]','../../cacho/img/compartir.jpg'); g.wait_for_selector('#fv img'); g.tap('#ffo button.bt'); print('sin permiso:',g.inner_text('#ffo .er')); g.tap('[name=ok]'); foto('p_foto'); g.tap('#ffo button.bt'); W(900); g.tap('[data-foto=c-mid]'); W(400); g.tap('#sf'); g.tap('#sf'); W(900); foto('p_fotos2')
    # curso
    g.tap('#atras'); g.tap('.menu [data-v=curso]'); W(); g.fill('[name=inicio]','2027-02-01'); g.fill('[name=cupos]','3'); g.tap('#fcu button'); W(500)
    # cliente: tienda, curso, espera
    q.tap('.hoja .x'); q.wait_for_timeout(200); q.goto(U+'?x=1#tienda'); q.wait_for_selector('.prod'); q.wait_for_timeout(600); foto('q_tienda',False,q); q.tap('.prod .bt'); q.wait_for_timeout(400); q.tap('#fp button.bt'); q.wait_for_selector('.aviso.si'); print('cliente:',q.inner_text('#aviso')); q.wait_for_timeout(500); foto('q_tienda2',False,q)
    q.goto(U+'?x=2#curso'); q.wait_for_selector('[data-curso]'); q.wait_for_timeout(400); foto('q_curso',False,q); q.tap('[data-curso]'); q.wait_for_timeout(400); q.tap('#fu button.bt'); q.wait_for_selector('text=Ya estás anotado'); 
    g.wait_for_timeout(16000); foto('p_curso'); g.tap('#atras'); W(); foto('p_mas2')
    # llenar un día y lista de espera
    dia=q.evaluate("""async()=>{const {crear}=await import('/js/logica.js?v=6');const w=await (await fetch('/api/web')).json();const C=crear(()=>w);for(let i=3;i<14;i++){const k=C.mas(C.hoy(),i);if(C.libres(k).length>2)return [k,C.libres(k)]}}""")
    g.evaluate("""async([k,l])=>{for(const m of l)await fetch('/api/panel',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({a:'anotar',k,m,nombre:'Relleno '+m,tel:m===l[0]?'3472555222':''})})}""",dia)
    q.goto(U+'?x=3#reservar'); q.wait_for_selector(f'[data-k="{dia[0]}"]'); q.wait_for_timeout(700); q.tap(f'[data-k="{dia[0]}"]'); q.wait_for_timeout(300); foto('q_lleno',False,q); q.tap('.caja [data-espera]'); q.wait_for_timeout(450); foto('q_espera',False,q); q.tap('#fe button.bt.lleno:not([type])'); q.wait_for_selector('text=Estás en la lista'); q.wait_for_timeout(400); foto('q_enlista',False,q)
    # Cacho cancela uno y aparece la oferta
    g.goto(U+'agenda?q=1'); g.wait_for_selector('#lista .cel'); W(500)
    g.evaluate(f"document.querySelector('[data-dia=\"{dia[0]}\"]').click()"); W(300)
    foto('p_lleno'); g.tap('.cel:has-text("Relleno")'); W(450); foto('p_turno'); g.tap('[data-a=cancelar]'); g.tap('[data-a=cancelar]'); W(900); foto('p_oferta'); g.tap('.barra [data-v=avisos]'); W(); foto('p_avisos2')
    g.tap('[data-ofe]'); W(450); print('oferta wa:',g.inner_text('.msj')[:150]); url=re.search(r'/turno\?o=\S+',g.inner_text('.msj')).group(0); g.tap('[data-x]'); W()
    q.goto(U+'?x=4#inicio'); q.wait_for_selector('.mio'); q.wait_for_timeout(500); foto('q_ini',False,q); q.goto(U+url[1:]); q.wait_for_selector('#si'); q.wait_for_timeout(300); foto('q_oferta',False,q); q.tap('#si'); q.wait_for_selector('#co'); q.wait_for_timeout(300)
    # cobrar y tarjeta
    g.wait_for_timeout(16000); g.tap('.barra [data-v=hoy]'); W(); g.evaluate(f"document.querySelector('[data-dia=\"{dia[0]}\"]').click()"); W(); g.tap('.cel:has-text("Mati")'); W(450); foto('p_mati'); g.tap('[data-a=cobrar]'); W(1000); foto('p_cobrado'); g.tap('[data-a=cuenta]'); W(800); print('cuenta:',g.inner_text('.msj')[-120:]); foto('p_cuenta'); en=re.search(r'/\?cuenta=\w+',g.inner_text('.msj')).group(0); g.tap('[data-x]')
    q.goto(U+'?x=5#cuenta'); q.wait_for_selector('.tarj'); q.wait_for_timeout(700); foto('q_cuenta',True,q)
    c3=ctx(); z=c3.new_page(); oye(z,'otro'); z.goto(U+en[1:]); z.wait_for_selector('text=Hola, Mati'); print('otro celular: entra con el enlace')
    # ajustes, opiniones, plata, desktop
    for v in ('plata',): g.tap(f'.barra [data-v={v}]'); W(); foto('p_'+v)
    g.tap('.barra [data-v=mas]'); g.tap('.menu [data-v=ajustes]'); W(); foto('p_ajustes',True); g.tap('#atras'); g.tap('.menu [data-v=historia]'); W(1800); foto('p_historia'); 
    g.tap('#atras'); g.tap('.menu [data-v=vuelven]'); W(); g.tap('#atras'); g.tap('.menu [data-v=opiniones]'); W(); foto('p_opi')
    st=c.storage_state(); c4=b.new_context(viewport={'width':1366,'height':820},storage_state=st,locale='es-AR',reduced_motion='reduce'); d=c4.new_page(); oye(d,'compu'); d.goto(U+'agenda'); d.wait_for_selector('#lista .cel'); d.wait_for_timeout(600); foto('d_hoy',False,d); d.click('.barra [data-v=mas]'); d.wait_for_timeout(300); foto('d_mas',False,d); d.click('.barra [data-v=avisos]'); d.wait_for_timeout(300); foto('d_avisos',False,d)
    print('ERRORES',er); b.close()
