"""De los cuadros filmados a los archivos de la web.
python armar.py <carpeta con entrada/ fotos/ vuelos/> <carpeta img de la web> [entrada fotos vuelos]"""
import sys, os, glob, subprocess, shutil, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
aca = os.path.dirname(os.path.abspath(__file__)); de, a = sys.argv[1:3]; que = sys.argv[3:] or ['entrada', 'fotos', 'vuelos']; tmp = tempfile.mkdtemp(); os.makedirs(a, exist_ok=True)
rev = lambda x, y: subprocess.run([sys.executable, aca + '/revelar.py', x, y], check=True)
def video(n, dire, ancho, crf):
    if not glob.glob(dire + '/*.png'): return print('falta', n)
    d = f'{tmp}/{n}'; rev(dire, d)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-start_number', os.path.basename(sorted(glob.glob(d + '/*.png'))[0])[:4], '-i', d + '/%04d.png', '-vf', f'scale={ancho}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,unsharp=5:5:.45:5:5:0,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', str(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', f'{a}/{n}.mp4'], check=True); print(n, os.path.getsize(f'{a}/{n}.mp4') // 1024, 'KB')
def foto(p):
    n = os.path.basename(p)[:-4]
    if n.endswith('-hondo'): Image.open(p).convert('L').save(f'{a}/{n}.webp', quality=82, method=6)
    else: rev(p, f'{tmp}/{n}.png'); Image.open(f'{tmp}/{n}.png').save(f'{a}/{n}.webp', quality=80 if n.startswith('dia') else 84, method=6)
    return n, os.path.getsize(f'{a}/{n}.webp') // 1024
if 'entrada' in que: video('entrada', de + '/entrada', 720, 25)
if 'fotos' in que:
    with ThreadPoolExecutor(3) as e: l = list(e.map(foto, sorted(glob.glob(de + '/fotos/*.png'))))
    print(len(l), 'fotos,', sum(k for _, k in l), 'KB. La más pesada:', max(l, key=lambda x: x[1], default=None))
if 'vuelos' in que:
    for d in sorted(glob.glob(de + '/vuelos/*/')): video(os.path.basename(d[:-1]), d[:-1], 720, 27)
shutil.rmtree(tmp)
