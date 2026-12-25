"""Arma las fotos de la web a partir de las originales: recorta, achica y saca el mapa de profundidad (blanco = cerca).
python armar.py <carpeta con las originales> <carpeta de modelos> [nombre ...]
La lista con de quién es cada foto está acá abajo y tiene que coincidir con legal.html#fotos."""
import sys, os, json
import numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter, ImageEnhance
aca = os.path.dirname(os.path.abspath(__file__)); de, mod = sys.argv[1:3]; que = sys.argv[3:]; a = os.path.join(aca, '../../../viapadel/fotos'); L = json.load(open(os.path.join(aca, 'fotos.json'), encoding='utf-8'))
s = ort.InferenceSession(mod + '/depth_anything_v2_vits_dynamic.onnx', providers=['CPUExecutionProvider'])
def hondo(im, o, W=384):
    w, h = im.size; e = 686 / max(w, h); n = lambda v: max(14, round(v * e / 14) * 14)
    x = np.asarray(im.resize((n(w), n(h)), Image.BICUBIC), np.float32) / 255; x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype(np.float32); d = np.squeeze(s.run(None, {s.get_inputs()[0].name: x})[0])
    lo, hi = np.percentile(d, 1), np.percentile(d, 99); d = np.clip((d - lo) / (hi - lo), 0, 1)
    Image.fromarray((d * 255).astype(np.uint8)).resize((W, round(W * h / w)), Image.BICUBIC).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.8)).save(o, quality=80, method=6)   # borde blando: al mover la cámara los contornos no se ven dentados
for n, f in L.items():
    if que and n not in que or not os.path.exists(f'{de}/{f["original"]}'): continue
    im = Image.open(f'{de}/{f["original"]}').convert('RGB'); w, h = im.size
    if f.get('recorte'): x0, y0, x1, y1 = f['recorte']; im = im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)))
    if f.get('luz'): im = ImageEnhance.Brightness(im).enhance(f['luz'])
    if f.get('contraste'): im = ImageEnhance.Contrast(im).enhance(f['contraste'])
    im.thumbnail((f.get('ancho', 1200), 1600), Image.LANCZOS); im.save(f'{a}/{n}.webp', quality=f.get('calidad', 82), method=6); hondo(im, f'{a}/{n}-hondo.webp'); print(n, im.size, os.path.getsize(f'{a}/{n}.webp') // 1024, 'KB', flush=True)
if not que or 'marca' in que:   # la pelota de verdad: marca la hora elegida y es el ícono de la web
    from PIL import ImageDraw
    b = Image.open(f'{de}/147e8dc77b248d47.jpg').convert('RGB'); cx, cy, r = 396, 716, 272; b = b.crop((cx - r, cy - r, cx + r, cy + r)); m = Image.new('L', (r * 8, r * 8)); ImageDraw.Draw(m).ellipse((8, 8, r * 8 - 8, r * 8 - 8), fill=255); b.putalpha(m.resize(b.size, Image.LANCZOS))
    i = aca + '/../../../viapadel/img/'; p = b.resize((72, 72), Image.LANCZOS); p.save(i + 'pelotita.webp', quality=88, method=6)
    def icono(t, k):
        f = Image.new('RGB', (1024, 1024), (20, 69, 201)); l = round(1024 * k); q = b.resize((l, l), Image.LANCZOS); x = (1024 - l) // 2; s = Image.new('L', (1024, 1024)); ImageDraw.Draw(s).ellipse((x + l * .06, x + l * .16, x + l * .98, x + l * 1.06), fill=130); f.paste((8, 26, 92), (0, 0), s.filter(ImageFilter.GaussianBlur(l * .05))); f.paste(q, (x, x), q); return f.resize((t, t), Image.LANCZOS).quantize(220, dither=Image.Dither.FLOYDSTEINBERG)
    for n, t, k in (('app-512', 512, .74), ('app-192', 192, .76), ('icono', 64, .86), ('app-512-m', 512, .56)): icono(t, k).save(f'{i}{n}.png', optimize=True); print(n, os.path.getsize(f'{i}{n}.png') // 1024, 'KB')
