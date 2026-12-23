"""Filma cada toma. python filmar.py <toma> <carpeta> [ancho] [muestras] [cuadros: 0-100 o 3,8,20]
La entrada es un solo plano: pica la pelota en cámara lenta, se prenden las torres y la cámara sube hasta el cartel."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cosas import *
toma_, dire, ancho, mu = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 540, int(sys.argv[4]) if len(sys.argv) > 4 else 32
cuales = sys.argv[5] if len(sys.argv) > 5 else None; os.makedirs(dire, exist_ok=True); FPS = 24
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0., min(1., (x - a) / (b - a)))); mas_suave = lambda a, b, x: (lambda t: t ** 3 * (t * (6 * t - 15) + 10))(max(0., min(1., (x - a) / (b - a)))); mez = lambda a, b, t: a + (b - a) * t; mezv = lambda a, b, t: Vector(a).lerp(Vector(b), t)
NOCHE = [(.012, .022, .06), (.005, .011, .04), (.0015, .004, .018)]
# encuadre final de la entrada = encuadre del inicio
FIN = dict(p=(1.2, -5.3, 3.15), a=(.585, 10.3, -2.5), mm=44.2)

def lugar_noche(prendido=True, arb=True):
    limpia(); cesped(); cancha(); L, N = cartel(); arboles() if arb else 0; T = torres((1, 1, .5, .5) if prendido else (0,) * 4); cielo(0, 0, 1, noche=NOCHE)
    G = [guirnalda((-5.6, 10.6, 4.0), (-14, 14, 4.6), 12, .5), guirnalda((5.6, 10.6, 4.0), (15, 13, 4.4), 12, .5)]
    if prendido:
        for p in L: p.inputs['Emission Strength'].default_value = 1.15
        N.inputs[1].default_value = 15
    return L, N, T, G
def clave(o, f, loc=None, rot=None):
    if loc is not None: o.location = loc; o.keyframe_insert('location', frame=f)
    if rot is not None: o.rotation_euler = rot; o.keyframe_insert('rotation_euler', frame=f)
def lista(n): return range(n) if not cuales else range(int(cuales.split('-')[0]), min(n, int(cuales.split('-')[1]) + 1)) if '-' in cuales else [int(x) for x in cuales.split(',')]
def corre(n, h, expo=0., cada=None):
    revela(ancho, h, mu, expo); s = bpy.context.scene; s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; t = time.time()
    for f in lista(n):
        ruta = f'{dire}/{f:04d}.png'
        if os.path.exists(ruta) and not cuales: continue
        s.frame_set(f); cada and cada(f); toma(ruta); print('cuadro', f, round(time.time() - t, 1), flush=True); t = time.time()

if toma_ == 'entrada':
    L, N, T, G = lugar_noche(False); DUR = 4.5; n = int(DUR * FPS)
    # física de la pelota en tiempo real; lo que se ve va en cámara lenta al principio
    P0 = Vector((.02, -4.35)); R0 = .0327 + .0105; TI = .62
    def vuelo():
        dt = 1 / 960; g = 9.81; x, y, z, vx, vy, vz = P0.x, P0.y, R0, .05, 7.1, 5.3; r = []
        for _ in range(int(4 / dt)):
            r.append((x, y, z)); v = math.sqrt(vx * vx + vy * vy + vz * vz); k = .012 * v; vx -= k * vx * dt; vy -= k * vy * dt; vz -= (g + k * vz) * dt; x += vx * dt; y += vy * dt; z += vz * dt
            if z < R0 and vz < 0: z = R0; vz *= -.74; vy *= .84; vx *= .84
            if y > 9.96 and vy > 0: y = 9.96; vy *= -.7
            if abs(y) < .02 and False: pass
        return r
    V_ = vuelo(); antes = lambda q: (P0.x + q * .05, P0.y + q * 6.4, R0 + -4.6 * q - 4.905 * q * q)
    # tiempo de pantalla -> tiempo real
    def real(t): return (t - TI) * .13 if t < TI else (lambda u: .13 * u + (.42 * max(0, u - .5) ** 2 if u < 1.5 else .42 + .84 * (u - 1.5)))(t - TI)
    b = pelota((0, 0, 0)); lz = D.lights.new('relleno', 'AREA'); lz.energy = 5; lz.size = .45; lz.color = (.55, .7, 1); lo = pone(D.objects.new('relleno', lz)); lo.location = (.62, -4.75, .5); lo.rotation_euler = (lo.location - Vector((.02, -4.35, .06))).to_track_quat('Z', 'Y').to_euler()
    cam = camara((0, 0, 1), (0, 1, 1), 40, 1., 2.8)
    R = random.Random(7); ar = Mat('grano'); ar.p((.62, .52, .36), .8); gm = torno('grano', [(math.sin(i * math.pi / 5), -math.cos(i * math.pi / 5)) for i in range(6)], ar.m, 8); gm.hide_render = True; granos = []
    for _ in range(150): a = R.uniform(0, 6.283); v = R.uniform(.12, .75); o = obj('g', gm.data, (0, 0, -1), (0, 0, 0), R.uniform(.00022, .00062)); granos.append((o, Vector((math.cos(a) * v * .7, math.sin(a) * v * .7 + .22, R.uniform(.35, 1.45))), Vector((math.cos(a), math.sin(a), 0)) * R.uniform(.004, .02)))
    for f in range(-1, n + 2):
        t = f / FPS; q = real(t); pb = Vector(antes(q)) if q < 0 else Vector(V_[min(len(V_) - 1, int(q * 960))]); clave(b, f, pb, (q * -26, q * 7, .5 + q * 4))
        for o, v, o0 in granos: u = max(0, q); z = .009 + v.z * u - 4.905 * u * u; clave(o, f, (P0.x + o0.x + v.x * u, P0.y + o0.y + v.y * u, z if q > 0 and z > .002 else -.5))
        c = mas_suave(1.0, 3.85, t); abre = suave(3.1, 4.3, t)   # al final abre un poco para que entre todo el cartel
        bajo = Vector((.115 - .02 * t, -4.70 + .03 * t, .062 + .008 * t)); alto = Vector(FIN['p']); p = bajo.lerp(alto, c); p.y -= math.sin(c * math.pi) * .55; p.x += math.sin(c * math.pi) * .1
        mira0 = Vector((P0.x + .004, P0.y, .058)); sig = Vector((pb.x * .5, min(pb.y, 8), min(pb.z * .8 + .1, 1.6))); m = mira0.lerp(sig, suave(TI + .02, TI + .55, t) * .8).lerp(mezv((.5, 10.3, -2.5), FIN['a'], abre), mas_suave(1.5, 3.75, t))
        clave(cam, f, p, (m - p).to_track_quat('-Z', 'Y').to_euler()); cam.data.lens = mez(43, mez(45.5, FIN['mm'], abre), c); cam.data.keyframe_insert('lens', frame=f)
        fo = mez((pb - p).length if t < 2.1 else 14, 14, suave(1.4, 2.1, t)); cam.data.dof.focus_distance = max(.1, fo); cam.data.dof.keyframe_insert('focus_distance', frame=f); cam.data.dof.aperture_fstop = mez(5., 9, suave(1.1, 2.6, t)); cam.data.dof.keyframe_insert('aperture_fstop', frame=f)
    # cámara sin vueltas raras entre cuadros
    def cada(f):
        t = f / FPS; en = lambda a: 0. if t < a else min(1., .55 + (t - a) * 9)
        k = [mez(0, 1, suave(0, .3, t)) * .9 + .1 * suave(.6, 1.4, t), en(TI + .04), en(1.55), en(1.22)]
        for i, l, e in T: l.energy = 520 * k[i] * (1 if i < 2 else .5); e.inputs[1].default_value = 260 * k[i]
        lz.energy = 5 * suave(0, .22, t) * (1 - suave(1.2, 2., t))
        par = lambda u: 0. if u < 0 else 1.3 if u < .05 else .25 if u < .1 else 1.
        for i, p in enumerate(L): p.inputs['Emission Strength'].default_value = 1.15 * par(t - 2.5 - i * .075)
        u = t - 3.28; N.inputs[1].default_value = 15 * (0 if u < 0 else 1. if u < .05 else .08 if u < .13 else .9 if u < .18 else .15 if u < .3 else 1.)
        for g in G: g.e.inputs[1].default_value = 14 * suave(1.2, 1.7, t)
    corre(n, round(ancho * 2.05 / 2) * 2, .2, cada)

# ---------- las otras tomas: foto grande, profundidad (para que la foto tenga volumen al moverla) y vuelo desde el inicio ----------
SOL = [(-1, 118), (4, 115.5), (12, 111), (22, 104.5), (35, 97), (48, 88), (62, 74), (78, 30), (78, 330), (64, 287), (50, 273), (36, 263), (24, 256.5), (14, 251), (7, 246.5), (2, 243)]   # altura y rumbo del sol, de la mañana a la tarde
import json as _j
PUNTOS = f'{dire}/puntos.json'
def anota(n, pts):
    s = bpy.context.scene; d = _j.load(open(PUNTOS)) if os.path.exists(PUNTOS) else {}; bpy.context.view_layer.update()
    d[n] = [[round(q.x, 4), round(1 - q.y, 4)] for q in (world_to_camera_view(s, s.camera, Vector(p)) for p in pts)]; _j.dump(d, open(PUNTOS, 'w'))
def foto(n, h, expo=.2): revela(ancho, h, mu, expo); toma(f'{dire}/{n}.png')
def hondo(n, h, cerca, lejos):
    """profundidad en grises: blanco = cerca. Sin vidrios ni redes, que confunden"""
    s = bpy.context.scene; v = bpy.context.view_layer; m = Mat('hondo'); c = m.n('ShaderNodeCameraData'); k = m.cuenta('DIVIDE', m.cuenta('SUBTRACT', m.cuenta('DIVIDE', 1., c.outputs['View Z Depth']), 1 / lejos), 1 / cerca - 1 / lejos); e = m.n('ShaderNodeEmission'); m.u(k, e.inputs[0]); m.u(e.outputs[0], m.o.inputs[0])
    es = [o for o in D.objects if o.name.split('.')[0] in ('vidrios', 't', 'red', 'cable', 'bu', 'gotas', 'pelo')]; an = [o.hide_render for o in es]
    for o in es: o.hide_render = True
    w = s.world; s.world = None; v.material_override = m.m; vt = s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure; s.view_settings.look = 'None'; s.view_settings.view_transform = 'Raw'; s.view_settings.exposure = 0; s.cycles.use_denoising = False; s.cycles.samples = 8; dof = s.camera.data.dof.use_dof; s.camera.data.dof.use_dof = False; s.render.resolution_percentage = 40; toma(f'{dire}/{n}-hondo.png')
    s.render.resolution_percentage = 100; s.cycles.use_denoising = True; s.cycles.samples = mu; s.camera.data.dof.use_dof = dof; s.world = w; v.material_override = None; s.view_settings.view_transform = vt[0]; s.view_settings.look = vt[1]; s.view_settings.exposure = vt[2]
    for o, a in zip(es, an): o.hide_render = a
def vuelo(n, cam, h, cuadros, medio, expo=.2, cada=None):
    """la cámara va del encuadre del inicio al de la toma, frenando al llegar"""
    p1, r1, mm1, f1, ap1 = cam.location.copy(), cam.rotation_euler.to_quaternion(), cam.data.lens, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop; p0 = Vector(FIN['p']); r0 = (Vector((.3, 10.3, 1.9)) - p0).to_track_quat('-Z', 'Y'); medio = Vector(medio); cam.rotation_mode = 'QUATERNION'; ant = None
    def pose(f):
        t = max(0., min(1., f / (cuadros - 1))); e = 1 - (1 - t) ** 2.6; u = 1 - e; return p0 * u * u + medio * 2 * u * e + p1 * e * e, r0.slerp(r1, suave(0, .92, e)), e
    for f in range(-1, cuadros + 1):
        p, q, e = pose(f); q = q.copy(); 
        if ant and ant.dot(q) < 0: q.negate()
        ant = q; cam.location = p; cam.rotation_quaternion = q; cam.data.lens = mez(45.5, mm1, e); cam.data.dof.focus_distance = mez(14, f1, suave(.2, .95, e)); cam.data.dof.aperture_fstop = mez(9, ap1, e)
        for o, a in ((cam, 'location'), (cam, 'rotation_quaternion'), (cam.data, 'lens'), (cam.data.dof, 'focus_distance'), (cam.data.dof, 'aperture_fstop')): o.keyframe_insert(a, frame=f)
    revela(ancho, h, mu, expo); s = bpy.context.scene; s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; os.makedirs(f'{dire}/{n}', exist_ok=True)
    for f in lista(cuadros):
        r = f'{dire}/{n}/{f:04d}.png'
        if os.path.exists(r): continue
        s.frame_set(f); cada and cada(f); toma(r); print(n, f, flush=True)
modo = sys.argv[6] if len(sys.argv) > 6 else 'foto'   # foto | vuelo
def cierre(n, h, cam, cerca, lejos, medio, cuadros=18, expo=.2):
    if modo == 'foto': foto(n, h, expo); hondo(n, h, cerca, lejos)
    else: vuelo(n, cam, h, cuadros, medio, expo)

if toma_ == 'dia':   # la misma cancha con el sol de cada hora; 16 = anochece, 17 = de noche con las torres
    h = round(ancho * .6 / 2) * 2
    for i in ([17] if modo == 'vuelo' else lista(18)):
        e, a = SOL[min(i, 15)]
        if i < 16: lugar_noche(False); cielo(e, a + 98, mez(.026, .055, suave(5, 40, e)) if e > 5 else .05); q = min(1., e / 30); ex = .6 + .78 * min(4., math.log2(4.3 / max(.2, (1.2 + 3.2 * max(0., q) ** .6) * math.sin(math.radians(max(1., e)))))) + (1.8 if e < 0 else 0)   # la cámara mira al sur: el sol va de costado y nunca pega de frente
       
        else: lugar_noche(True); ex = .2; cielo(0, 0, 3.2 if i == 16 else 1., noche=[(.10, .05, .045), (.035, .04, .09), (.010, .018, .055)] if i == 16 else NOCHE)
        pelota((-1.4, -3.2, .043), 2000); cerco(); paleta((2.3, 9.80, .30), (math.radians(9), 0, .1), **COLORES[1]); paleta((2.75, 9.80, .30), (math.radians(9), 0, -.08), **COLORES[0]); barra()
        cam = camara((-17.8, -5.2, 7.7), (.1, .1, .3), 47); revela(ancho, h, mu, ex)
        if modo == 'vuelo': vuelo('v-reservar', cam, h, 18, (-9, -7.5, 8.5), .25); break
        toma(f'{dire}/dia{i:02d}.png'); print('dia', i, flush=True)
        if i == 7 or cuales and i == lista(18)[0]: hondo('dia', h, 9, 60)
if toma_ == 'falta':   # cuatro paletas apoyadas en la red; se filma con 1, 2, 3 y 4
    lugar_noche(); h = round(ancho * .8 / 2) * 2; X = (-.63, -.21, .21, .63); P = []
    for i, x in enumerate(X): P.append(paleta((x, -.085, .322), (math.radians(-12), math.radians((-3, 2, -1.5, 4)[i]), math.radians((4, -3, 5, -6)[i])), **COLORES[i]))
    pelota((-.40, -.42, .043), 16000); pelota((.98, -.18, .043), 8000); l = D.lights.new('k', 'AREA'); l.energy = 34; l.size = .5; l.color = (1, .9, .78); o = pone(D.objects.new('k', l)); o.location = (-2.3, -1.5, 1.9); o.rotation_euler = (o.location - Vector((0, 0, .3))).to_track_quat('Z', 'Y').to_euler()
    cam = camara((.12, -2.5, .46), (.03, -.08, .31), 45, 2.44, 3.2); anota('falta', [(x, -.03, .505) for x in X])
    if modo == 'vuelo':
        for q in P[3:]:
            for c in q.children_recursive: c.hide_render = True
        vuelo('v-falta', cam, h, 18, (.5, -4.2, 1.6))
    else:
        for n in (4, 3, 2, 1):
            for q in P[n:]:
                for c in q.children_recursive: c.hide_render = True
            foto(f'falta{n}', h); hondo(f'falta{n}', h, 1.5, 30)
if toma_ == 'torneos':
    lugar_noche(); tarjetas((0, -1.9, .3), [((-1.1, -2.8, .6), 1.5, 1.5, (1, .72, .40), 2.4), ((.9, -2.7, .6), .5, 1.6, (1, .84, .62), 1.7), ((.1, -3.4, 1.7), 3., 1.4, (1, .82, .62), .7), ((-.2, -3.6, .2), 5., .9, (.30, .18, .09), .3), ((1.2, -1.5, .5), .5, 1.2, (.5, .7, 1), 1.2)], ilumina=True); h = round(ancho * .8 / 2) * 2; copa((.0, -1.9, .010)); pelota((.21, -2.02, .043), 16000); paleta((-.30, -1.55, .035), (math.radians(-84), 0, math.radians(28)), **COLORES[0]); l = D.lights.new('k', 'AREA'); l.energy = 0; l.size = 1.3; l.color = (1, .80, .54); o = pone(D.objects.new('k', l)); o.visible_glossy = False; o.location = (-1.0, -2.9, 1.1); o.rotation_euler = (o.location - Vector((0, -1.9, .22))).to_track_quat('Z', 'Y').to_euler()
    l2 = D.lights.new('k2', 'AREA'); l2.energy = 5; l2.size = .3; l2.color = (.6, .75, 1); o = pone(D.objects.new('k2', l2)); o.visible_glossy = False; o.location = (1.0, -1.1, .9); o.rotation_euler = (o.location - Vector((0, -1.9, .25))).to_track_quat('Z', 'Y').to_euler()
    cierre('torneos' if modo == 'foto' else 'v-torneos', h, camara((-.30, -3.06, .25), (.03, -1.9, .215), 58, 1.19, 2.6), .9, 25, (.9, -4.9, 1.1))
if toma_ == 'cuenta':
    lugar_noche(); h = round(ancho * .8 / 2) * 2; g = paleta((0, -.085, .322), (math.radians(-12), 0, math.radians(7)), (.014, .016, .024), (.58, .74, .012), (.014, .016, .024), banda=True); pelota((.23, -.26, .043), 16000); l = D.lights.new('k', 'AREA'); l.energy = 11; l.size = .9; l.color = (1, .93, .84); o = pone(D.objects.new('k', l)); o.location = (-.9, -1.5, 1.5); o.rotation_euler = (o.location - Vector((0, 0, .35))).to_track_quat('Z', 'Y').to_euler()
    cam = camara((.10, -1.24, .50), (.015, -.08, .345), 56, 1.16, 2.8); bpy.context.view_layer.update(); anota('cuenta', [g.matrix_world @ Vector(v) for v in ((-.094, -.0195, .054), (.094, -.0195, .054), (.094, -.0195, .011), (-.094, -.0195, .011))]); cierre('cuenta' if modo == 'foto' else 'v-cuenta', h, cam, .8, 25, (.5, -4., 1.4))
if toma_ in ('birra', 'gaseosa', 'picada'):
    lugar_noche(); h = round(ancho * .8 / 2) * 2; Z = barra((9.4, 0, 0), 6); tarjetas((9.38, .1, 1.17), [((9.9, .75, 1.35), .12, .5, (1, .82, .6), 3.), ((10.2, -.5, 1.6), .5, .3, (1, .8, .55), 1.2)]); en = (9.38, .1, Z); pic = toma_ == 'picada'
    for x, y0, y1, z in ((8.0, -3, 7, 1.62), (6.6, -4, 8, 1.92), (5.6, -5, 9, 2.25)): guirnalda((x, y0, z), (x, y1, z + .1), 17, .13, 16)
    l = D.lights.new('k', 'AREA'); l.energy = 7; l.size = .5; l.color = (1, .74, .48); o = pone(D.objects.new('k', l)); o.location = (9.75, 1.25, Z + .9); o.rotation_euler = (o.location - Vector(en)).to_track_quat('Z', 'Y').to_euler()
    l2 = D.lights.new('k2', 'AREA'); l2.energy = 8 if pic else 5; l2.size = .5; l2.color = (1, .9, .78); o = pone(D.objects.new('k2', l2)); o.location = (8.75, .5, Z + .75); o.rotation_euler = (o.location - Vector((9.38, .1, Z + .05))).to_track_quat('Z', 'Y').to_euler()
    l3 = D.lights.new('k3', 'AREA'); l3.energy = 2.6; l3.size = .6; l3.color = (1, .9, .78); o = pone(D.objects.new('k3', l3)); o.visible_glossy = False; o.location = (10.25, .75, Z + .6); o.rotation_euler = (o.location - Vector((9.38, .1, Z + .1))).to_track_quat('Z', 'Y').to_euler()
    r = {'birra': birra, 'gaseosa': gaseosa, 'picada': picada}[toma_](en); g = r[0] if isinstance(r, tuple) else r; tarjetas(en, [((9.27, .143, Z + .075), .085, .19, (1, .80, .46), 1.05 if toma_ == 'birra' else 1.2)], True) if not pic else 0; a = Vector(en) + Vector((0, 0, .078 if not pic else .025)); cam = camara((10.02, -.18, Z + .125) if not pic else (9.95, -.10, Z + .34), a, 62 if not pic else 60, None); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (a - cam.location).length - (.03 if not pic else 0); cam.data.dof.aperture_fstop = 2.6 if not pic else 4.5
    if modo == 'foto': foto(toma_, h); hondo(toma_, h, .5, 14)
    elif modo == 'llega':   # la dejan sobre la barra: se desliza y frena
        C = 13
        for f in range(-1, C + 1): u = min(1, max(-.05, f / (C - 1))); clave(g, f, Vector(en) + Vector((0, 1, 0)) * (-.37 * (1 - u) ** 2.2))
        revela(ancho, h, mu, .2); s = bpy.context.scene; s.render.use_motion_blur = True; os.makedirs(f'{dire}/l-{toma_}', exist_ok=True)
        for f in lista(C): s.frame_set(f); toma(f'{dire}/l-{toma_}/{f:04d}.png')
    else: vuelo('v-bar', cam, h, 20, (8.2, -3.8, 3.2))
if toma_ == 'inicio':   # último cuadro de la entrada en grande, solo la parte de arriba
    lugar_noche(); pelota((-1.2, 7.9, .043), 3000); camara(FIN['p'], FIN['a'], FIN['mm'], 14, 9); h = round(ancho * 2.05 / 2) * 2; revela(ancho, h, mu, .2); r = bpy.context.scene.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 1 - .5, 1; toma(f'{dire}/inicio.png'); hondo('inicio', h, 5, 60)
if toma_ == 'icono':   # la pelota sobre el césped, para el ícono
    lugar_noche(False); pelota((0, -7.02, .0445), 26000); l = D.lights.new('k', 'AREA'); l.energy = 10; l.size = .5; l.color = (1, .95, .86); o = pone(D.objects.new('k', l)); o.location = (-.45, -7.35, .6); o.rotation_euler = (o.location - Vector((0, -7.02, .04))).to_track_quat('Z', 'Y').to_euler()
    camara((.10, -7.30, .30), (.004, -7.02, .040), 88, .40, 8); revela(ancho, ancho, mu, .5); toma(f'{dire}/icono.png')
if toma_ == 'pelotita':   # la pelota sola y sin fondo: pica sobre la hora elegida
    limpia(); pelota((0, 0, 0), 9000); cielo(0, 0, 1, noche=[(.30, .36, .5), (.22, .26, .36), (.05, .06, .10)]); l = D.lights.new('k', 'AREA'); l.energy = 1.5; l.size = .3; l.color = (1, .96, .9); o = pone(D.objects.new('k', l)); o.location = (-.22, -.28, .34); o.rotation_euler = o.location.to_track_quat('Z', 'Y').to_euler()
    camara((0, -.5, .16), (0, 0, 0), 215, .5, 16); revela(ancho, ancho, mu, .2); r = bpy.context.scene.render; r.film_transparent = True; r.image_settings.color_mode = 'RGBA'; toma(f'{dire}/pelotita.png')
