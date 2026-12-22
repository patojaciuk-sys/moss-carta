import sys
from playwright.sync_api import sync_playwright
# cap.py nombre ancho alto dpr hash [full] ; varias separadas por ,
with sync_playwright() as p:
    b=p.chromium.launch()
    for a in sys.argv[1:]:
        n,w,h,d,ha,*r=a.split(","); w,h=int(w),int(h); c=b.new_context(viewport={"width":w,"height":h},device_scale_factor=float(d),has_touch=w<900,is_mobile=w<900,reduced_motion="reduce" if "rm" in r else None); g=c.new_page(); g.on("pageerror",lambda e:print(n,"ERR",e)); g.on("console",lambda m:print(n,m.type,m.text[:300]) if m.type=="error" else None)
        g.goto("http://localhost:8790/#"+ha); 
        if ha in("inicio","famosos"): 
            try: g.wait_for_function("!document.getElementById('intro')",timeout=9000)
            except Exception as e: print(n,"la entrada no terminó")
        g.wait_for_timeout(1500)
        
        y=[x for x in r if x.isdigit()]
        if y: g.evaluate(f"scrollTo(0,{y[0]})"); g.wait_for_timeout(900)
        if "full" in r:
            H=g.evaluate("document.documentElement.scrollHeight"); 
            for q in range(0,H,600): g.evaluate(f"scrollTo(0,{q})"); g.wait_for_timeout(120)
            g.evaluate("scrollTo(0,0)"); g.wait_for_timeout(300)
        g.screenshot(path=f"w_{n}.png",full_page="full" in r); print(n,"alto",g.evaluate("document.documentElement.scrollHeight"),"desborde",g.evaluate("document.documentElement.scrollWidth>innerWidth")); c.close()
    b.close()
