import sys
from PIL import Image
o,cols,w,h,*fs=sys.argv[1:]; cols,w,h=int(cols),int(w),int(h); W=Image.new('RGB',(cols*(w+8),-(-len(fs)//cols)*(h+8)),(90,90,90))
for i,f in enumerate(fs):
    im=Image.open(f'w_{f}.png').convert('RGB'); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS).crop((0,0,w,h)); W.paste(im,((i%cols)*(w+8),(i//cols)*(h+8)))
W.save(o)
