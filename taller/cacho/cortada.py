# respuestas cortadas o datos guardados rotos: la web tiene que arrancar igual y dejar reservar
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(); mal=0
    def caso(n,yo,cuenta=None,web=None,ruta=None,resp=None,sec='#reservar',sana=True):
        global mal
        g=b.new_context(viewport={'width':390,'height':745},is_mobile=True,has_touch=True,locale='es-AR',timezone_id='America/Argentina/Cordoba').new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:90]))
        g.goto('http://localhost:8790/legal'); g.evaluate("([y,c,w])=>{localStorage.setItem('cacho_yo',y);if(c!==null)localStorage.setItem('cacho_cuenta',c);if(w!==null)localStorage.setItem('cacho_web',w)}",[json.dumps(yo),cuenta,web])
        if ruta: g.route(ruta,lambda r:r.fulfill(**resp))
        g.goto('http://localhost:8790/?z=1'+sec); g.wait_for_timeout(1500)
        if ruta and sana: g.unroute(ruta); g.reload(); g.wait_for_timeout(1500)
        h=g.locator('#horas .horas button').count() if sec=='#reservar' else g.locator('#tres button').count(); ok=h>0 and not er
        if ok and sec=='#reservar': g.locator('#horas .horas button').first.tap(); g.wait_for_timeout(300); ok=g.locator('#ft').count()==1
        mal+=not ok; print('BIEN' if ok else 'MAL ',n,'| horas',h,er[:1]); g.close()
    T={'token':'a'*48,'nombre':'Mati','tel':'3472 555901'}
    # una cuenta de verdad
    g=b.new_page(); g.goto('http://localhost:8790/legal'); tk=g.evaluate("fetch('/api/reservar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...{serv:'corte',nombre:'Mati',tel:'3472 555901'},...(()=>{const d=new Date(Date.now()+6*864e5-108e5);return {k:d.toISOString().slice(0,10)}})(),m:990})}).then(r=>r.json())"); g.close(); R={**T,'token':tk.get('token','a'*48)}; print('cuenta real',bool(tk.get('token')))
    for sec in ('#reservar','#inicio','#cuenta'[:0] or '#inicio'): caso('cuenta guardada vacía '+sec,R,cuenta='{}',sec=sec)
    caso('cuenta guardada con basura',R,cuenta='{"nombre":"x"}'); caso('cuenta guardada = lista',R,cuenta='[]'); caso('llave vencida y cuenta vacía',T,cuenta='{}')
    caso('web guardada vacía',R,web='{}'); caso('web guardada a medias',R,web=json.dumps({'v':'1|2026-12-22'}))
    caso('la cuenta llega cortada y después recarga',R,ruta='**/api/cuenta',resp=dict(status=200,content_type='application/json',body='{"nombre":"Ma'))
    caso('la cuenta llega cortada, sin recargar',R,ruta='**/api/cuenta',resp=dict(status=200,content_type='application/json',body=''),sana=False)
    caso('los horarios llegan cortados y después recarga',R,ruta='**/api/web*',resp=dict(status=200,content_type='application/json',body='{"v":'))
    caso('llega una página en vez de datos',R,ruta='**/api/*',resp=dict(status=200,content_type='text/html',body='<html>'))
    print(mal,'mal'); b.close()
