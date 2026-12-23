# junta.py salida.png columnas a.png b.png ...   pone varias capturas en una sola imagen
import sys
from PIL import Image
o,c,*f=sys.argv[1:]; c=int(c); im=[Image.open(x).convert('RGB') for x in f]; w=max(i.width for i in im); h=max(i.height for i in im); r=-(-len(im)//c); t=Image.new('RGB',(c*w+(c-1)*12,r*h+(r-1)*12),'#888')
for n,i in enumerate(im): t.paste(i,((n%c)*(w+12),(n//c)*(h+12)))
t.save(o)
