"""De los cuadros filmados a los archivos de la web.
python armar.py <carpeta con entrada/ fotos/ vuelos/> <carpeta img de la web> [entrada fotos vuelos marca]"""
import sys, os, glob, subprocess, shutil, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
aca = os.path.dirname(os.path.abspath(__file__)); de, a = sys.argv[1:3]; que = sys.argv[3:] or ['entrada', 'fotos', 'vuelos', 'marca']; tmp = tempfile.mkdtemp(); os.makedirs(a, exist_ok=True)
rev = lambda x, y: subprocess.run([sys.executable, aca + '/revelar.py', x, y], check=True)
def video(n, dire, ancho, crf):
    if not glob.glob(dire + '/*.png'): return print('falta', n)
    d = f'{tmp}/{n}'; rev(dire, d)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-start_number', os.path.basename(sorted(glob.glob(d + '/*.png'))[0])[:4], '-i', d + '/%04d.png', '-vf', f'scale={ancho}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,unsharp=5:5:.45:5:5:0,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', str(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', f'{a}/{n}.mp4'], check=True); print(n, os.path.getsize(f'{a}/{n}.mp4') // 1024, 'KB')
def foto(p):
    n = os.path.basename(p)[:-4]
    if n.endswith('-hondo'): Image.open(p).convert('L').filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.6)).save(f'{a}/{n}.webp', quality=88, method=6)   # borde blando: al mover la cámara los contornos no se ven dentados
    else: rev(p, f'{tmp}/{n}.png'); Image.open(f'{tmp}/{n}.png').save(f'{a}/{n}.webp', quality=80 if n.startswith('dia') else 84, method=6)
    return n, os.path.getsize(f'{a}/{n}.webp') // 1024
if 'entrada' in que: video('entrada', de + '/entrada', 720, 28)
if 'fotos' in que:
    with ThreadPoolExecutor(3) as e: l = list(e.map(foto, sorted(x for x in glob.glob(de + '/fotos/*.png') if 'icono' not in x and 'pelotita' not in x)))
    print(len(l), 'fotos,', sum(k for _, k in l), 'KB. La más pesada:', max(l, key=lambda x: x[1], default=None))
if 'vuelos' in que:
    for d in sorted(glob.glob(de + '/vuelos/*/')): video(os.path.basename(d[:-1]), d[:-1], 720, 27)
if 'marca' in que:   # ícono de la web y la imagen que se ve al compartir el link
    rev(de + '/fotos/icono.png', tmp + '/icono.png'); i = Image.open(tmp + '/icono.png').convert('RGB'); L = i.width
    c = i.crop((round(L * .13), round(L * .13), round(L * .87), round(L * .87)))
    for n, im, t in (('app-512', c, 512), ('app-192', c, 192), ('icono', c, 64), ('app-512-m', i, 512)): im.resize((t, t), Image.LANCZOS).quantize(200, dither=Image.Dither.FLOYDSTEINBERG).save(f'{a}/{n}.png', optimize=True)
    p = Image.open(de + '/fotos/pelotita.png'); p = p.crop(p.getbbox()).resize((72, 72), Image.LANCZOS); *c, m = p.split(); c = [x.point(lambda v: round(255 * min(1, v / 255 * 1.38) ** .8)) for x in c]; Image.merge('RGBA', (*c, m)).save(f'{a}/pelotita.webp', quality=88, method=6)
    rev(de + '/fotos/inicio.png', tmp + '/inicio.png'); f = Image.open(tmp + '/inicio.png').convert('RGB'); h = round(f.width * 630 / 1200); y = round(f.width * .435 - h / 2)
    f.crop((0, y, f.width, y + h)).resize((1200, 630), Image.LANCZOS).save(f'{a}/compartir.jpg', quality=84, optimize=True, progressive=True)
shutil.rmtree(tmp)
