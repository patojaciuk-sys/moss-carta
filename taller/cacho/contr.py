# contraste real: compara letra y fondo en la captura de pantalla
import io,sys
from PIL import Image
import numpy as np
JC="""()=>{const raiz=document.querySelector('#lupa[open]')||document.querySelector('dialog[open]')||document.body,w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT),o=[];let n;while(n=w.nextNode()){const t=n.textContent.trim();if(t.length<2||n.parentElement.closest('script,style,option,.salto,:disabled,#logo'))continue;const e=n.parentElement;let v=1;for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden')v=0;v*=+s.opacity}if(v<.5)continue;const r=document.createRange();r.selectNodeContents(n);for(const b of [...r.getClientRects()].slice(0,1)){if(b.width<8||b.height<8||b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth)continue;const h=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);if(!h||!(h===e||e.contains(h)||h.contains(e)))continue;o.push([t.slice(0,40),b.left,b.top,b.width,b.height,parseFloat(getComputedStyle(e).fontSize)])}}return o}"""
def lum(a):
    a=a.astype(float)/255; a=np.where(a<=.03928,a/12.92,((a+.055)/1.055)**2.4); return a@np.array([.2126,.7152,.0722])
def medir(g,donde,out,esc=2):
    im=Image.open(io.BytesIO(g.screenshot())).convert('RGB'); A=np.asarray(im)
    for t,x,y,w,h,fs in g.evaluate(JC):
        c=A[int(y*esc):int((y+h)*esc),int(x*esc):int((x+w)*esc)]
        if c.size<60: continue
        l=np.sort(lum(c).ravel()); a,b=l[int(len(l)*.01)],l[int(len(l)*.99)-1]; r=(b+.05)/(a+.05)
        if r<(3 if fs>=22 else 4.5): out.setdefault((donde,t),round(r,1))
