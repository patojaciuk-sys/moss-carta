import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cosas import *
sal, cual, w, h, m = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]); t = time.time()
limpia(); cerca = None if cual in ('casa', 'lado') else (lambda x, y: True); cesped(cerca); cancha(); L, N = cartel(); arboles(); torres()
cielo(0, 0, 1, noche=[(.012, .022, .06), (.005, .011, .04), (.0015, .004, .018)])
for p in L: p.inputs['Emission Strength'].default_value = 5
N.inputs[1].default_value = 26; guirnalda((-5.6, 10.6, 4.0), (-14, 14, 4.6), 12, .5); guirnalda((5.6, 10.6, 4.0), (15, 13, 4.4), 12, .5)
ex = 0
if cual == 'casa': camara((1.7, -4.6, 3.1), (-.1, 10, 1.4), 30)
if cual == 'pelota': pelota((.02, -4, .0327 + .011)); camara((.03, -4.36, .075), (.02, -4, .055), 45, .36, 4)
if cual == 'paleta': paleta((0, -4, 1.4), (0, 0, math.radians(14)), **COLORES[0]); camara((0, -5.0, 1.42), (0, -4, 1.36), 55, 1., 2.2)
if cual == 'copa': copa((0, -3, .010)); pelota((.17, -3.05, .043), 12000); camara((-.25, -4.05, .24), (.02, -3, .19), 50, 1.02, 2.4)
if cual in ('birra', 'gaseosa', 'picada'):
    Z = barra(); guirnalda((9.9, -4, 2.9), (9.9, 6, 2.9), 13, .25); guirnalda((7.2, -4, 3.1), (7.2, 8, 3.0), 14, .3); l = D.lights.new('k', 'AREA'); l.energy = 9; l.size = .7; l.color = (1, .78, .55); o = pone(D.objects.new('k', l)); o.location = (10.1, -1., 2.1); o.rotation_euler = (o.location - Vector((9.3, 0, 1.15))).to_track_quat('Z', 'Y').to_euler()
    {'birra': birra, 'gaseosa': gaseosa, 'picada': picada}[cual]((9.36, 0, Z)); a = (9.36, 0, Z + (.075 if cual != 'picada' else .02)); camara((10.12, -.32, Z + (.17 if cual != 'picada' else .36)), a, 60, a, 2.4 if cual != 'picada' else 4)
revela(w, h, m, ex); print(cual, 'armado', round(time.time() - t, 1)); t = time.time(); toma(sal); print(cual, 'filmado', round(time.time() - t, 1))
