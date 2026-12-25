import sys
from playwright.sync_api import sync_playwright
A=["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]
# por cada botón visible: ¿qué recibe el toque en su centro?
J="""()=>{const out=[];const dlg=document.querySelector('dialog[open]');for(const e of (dlg||document).querySelectorAll('a[href],button,input,select')){const s=getComputedStyle(e);if(s.visibility=='hidden'||!e.offsetParent&&s.position!='fixed')continue;if(e.disabled||e.classList.contains('salto')||e.id=='sigue')continue;
e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});dispatchEvent(new Event('scroll'));/* al deslizar, la indicación de abajo se va */const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;const x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);const ok=h&&(e===h||e.contains(h)||h.contains(e)&&h.tagName=='LABEL');
if(!ok||r.height<40)out.push([(e.innerText||e.ariaLabel||e.name||e.id||'').trim().slice(0,28).replace(/\\n/g,' '),Math.round(r.width)+'x'+Math.round(r.height),ok?'chico':'TAPADO por '+(h?h.tagName+'#'+h.id+'.'+h.className:'nada')])}scrollTo(0,0);return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=A)
    for n,w,h in (("celu",390,844),("chico",360,640),("compu",1366,768)):
        m=n!="compu"; g=b.new_context(viewport={"width":w,"height":h},is_mobile=m,has_touch=m,locale="es-AR",timezone_id="America/Argentina/Cordoba").new_page()
        g.goto("http://localhost:8790/"); g.wait_for_function("!document.getElementById('intro')",timeout=15000); g.wait_for_timeout(300)
        for v in ("inicio","reservar","cortes","fijo","tienda","curso","cuenta"):
            g.evaluate(f"location.hash='#{v}'"); g.wait_for_timeout(400); r=g.evaluate(J); print(n,v,len(r),r[:6])
        g.goto("http://localhost:8790/agenda"); g.wait_for_selector("#entra form"); g.fill("[name=c]","una de prueba 7")
        if g.locator("[name=d]").count(): g.fill("[name=d]","una de prueba 7")
        g.click("#entra button"); g.wait_for_selector("#lista .cel"); g.wait_for_timeout(300)
        for v in ("hoy","fijos","avisos","tienda","plata","mas","historia","vuelven","fotos","opiniones","curso","ajustes"):
            if v in ("hoy","fijos","avisos","tienda","plata","mas"): g.click(f".barra [data-v={v}]")
            else: g.click(".barra [data-v=mas]"); g.click(f".menu [data-v={v}]")
            g.wait_for_timeout(300); r=g.evaluate(J); print(n,"panel",v,len(r),r[:6]); d=g.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth");
            if d>0: print("   DESBORDA",d)
        g.close()
    b.close()
