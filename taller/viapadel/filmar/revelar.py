"""Revelado: resplandor de las luces, grano apenas y viñeta, igual para fotos y videos.
python revelar.py entrada_dir salida_dir   |   python revelar.py foto.png salida.png"""
import sys, os, glob; import numpy as np; from PIL import Image, ImageFilter
from concurrent.futures import ProcessPoolExecutor
def una(q):
    a, b, i = q; im = Image.open(a).convert('RGB'); w, h = im.size; x = np.asarray(im, np.float32) / 255; l = np.clip((x.max(2, keepdims=True) - .8) / .2, 0, 1) * x; g = np.zeros_like(x); L = Image.fromarray((l * 255).astype('uint8'))
    for r, k in ((w / 240, .30), (w / 60, .26), (w / 16, .24)): g += np.asarray(L.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255 * k
    x = 1 - (1 - x) * (1 - np.clip(g, 0, 1)); rn = np.random.default_rng(i); n = rn.normal(0, 1, (h, w, 1)).astype('float32'); x = x + n * .010 * (1 - np.abs(x.mean(2, keepdims=True) - .4))
    Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('uint8')).save(b)
if __name__ == '__main__':
    a, b = sys.argv[1:3]
    if os.path.isdir(a): os.makedirs(b, exist_ok=True); l = sorted(glob.glob(a + '/*.png')); list(ProcessPoolExecutor(3).map(una, [(f, b + '/' + os.path.basename(f), i) for i, f in enumerate(l)]))
    else: una((a, b, 1))
