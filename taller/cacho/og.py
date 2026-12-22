from playwright.sync_api import sync_playwright
from PIL import Image
H="""<style>@font-face{font-family:A;src:url(/fonts/anybody.woff2);font-weight:100 900;font-stretch:50% 150%;font-style:italic}@font-face{font-family:P;src:url(/fonts/poppins-600.woff2)}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;position:relative;overflow:hidden;background:radial-gradient(60% 90% at 0 100%,#8a5f16a6,#8a5f1600),radial-gradient(50% 80% at 40% 0,#c8902a40,#c8902a00),#0a0806}
#f{position:absolute;right:0;top:0;width:640px;height:630px;object-fit:cover;object-position:38% 6%;-webkit-mask:linear-gradient(90deg,#0000,#000 26%)}
#l{position:absolute;left:64px;top:60px;width:300px;filter:invert(1)}h1{position:absolute;left:64px;top:210px;font:italic 850 66px/1.04 A;font-stretch:135%;letter-spacing:-.03em;background:linear-gradient(100deg,#fff 20%,#f6dd97 62%,#d9a441);-webkit-background-clip:text;color:transparent;width:600px;padding-right:20px}
b{position:absolute;left:68px;top:512px;padding:17px 34px;font:26px P;color:#0a0806}b::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:10px;transform:skewX(-9deg);background:linear-gradient(180deg,#fdeebf,#e8bf5e 46%,#bb842c)}</style><img id=f src=/img/cacho-frente.webp><img id=l src=/img/logo.svg><h1>Más que un corte, un estilo de vida</h1><b>Reservá tu turno</b>"""
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={"width":1200,"height":630}); g.goto("http://localhost:8790/legal"); g.set_content(H,wait_until="networkidle"); g.wait_for_timeout(500); g.screenshot(path="w_og.png"); b.close()
Image.open("w_og.png").convert("RGB").save("../../cacho/img/compartir.jpg",quality=88,optimize=True)
