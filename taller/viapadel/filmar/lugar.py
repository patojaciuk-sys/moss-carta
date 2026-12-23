"""La cancha para filmar con Blender (Cycles): medidas reales, en metros.
x = ancho (-5..5), y = largo (-10..10, el cartel está en +10, que es el sur), z = alto."""
import bpy, math, random, os, json
from mathutils import Vector, Matrix, Euler
AQUI = os.path.dirname(os.path.abspath(__file__))
D = bpy.data

# ---------- ayudas ----------
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; return s
def pone(o): bpy.context.scene.collection.objects.link(o); return o
def malla(n, v, f, m=None, liso=False):
    me = D.meshes.new(n); me.from_pydata(v, [], f); me.update()
    if m: me.materials.append(m)
    if liso: me.shade_smooth()
    return me
def obj(n, me, p=(0, 0, 0), r=(0, 0, 0), e=1):
    o = D.objects.new(n, me); o.location = p; o.rotation_euler = r; o.scale = (e, e, e) if isinstance(e, (int, float)) else e; return pone(o)
CV = [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]
CF = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
def cajas(n, l, m):
    """muchas cajas en una sola malla: (cx,cy,cz, ancho,largo,alto)"""
    v, f = [], []
    for c in l:
        b = len(v); v += [(c[0] + x * c[3] / 2, c[1] + y * c[4] / 2, c[2] + z * c[5] / 2) for x, y, z in CV]; f += [tuple(b + i for i in q) for q in CF]
    return obj(n, malla(n, v, f, m))
def bisel(o, w=.004, s=2):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = s; b.limit_method = 'ANGLE'; b.harden_normals = False; return o
def torno(n, perfil, m, lados=96, subdiv=0):
    """cuerpo de revolución: perfil = [(radio, alto)...]"""
    v, f = [], []; k = len(perfil)
    for i in range(lados):
        a = 2 * math.pi * i / lados; v += [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil]
    for i in range(lados):
        j = (i + 1) % lados; f += [(i * k + q, j * k + q, j * k + q + 1, i * k + q + 1) for q in range(k - 1)]
    o = obj(n, malla(n, v, f, m, True))
    if subdiv: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = subdiv
    return o
def tubo(n, puntos, r, m, cerrado=False, res=6):
    c = D.curves.new(n, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True
    for l in (puntos if isinstance(puntos[0][0], (tuple, list, Vector)) else [puntos]):
        s = c.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = cerrado; s.use_smooth = True
        for p, q in zip(s.points, l): p.co = (*q, 1)
    c.materials.append(m); return obj(n, c)

class Mat:
    """atajo para armar materiales con nodos"""
    def __init__(s, n):
        s.m = D.materials.new(n); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.o = s.n('ShaderNodeOutputMaterial')
    def n(s, tipo, **k):
        q = s.t.nodes.new(tipo)
        for a, b in k.items(): setattr(q, a, b)
        return q
    def u(s, a, b): s.t.links.new(a, b)
    def p(s, color=(.8, .8, .8), rug=.5, **k):
        q = s.n('ShaderNodeBsdfPrincipled'); q.inputs['Base Color'].default_value = (*color, 1) if len(color) == 3 else color; q.inputs['Roughness'].default_value = rug
        for a, b in k.items(): q.inputs[a.replace('_', ' ')].default_value = b
        s.u(q.outputs[0], s.o.inputs[0]); s.b = q; return q
    def ruido(s, esc, det=4, rug=.6, coord='Object', dist=0):
        c = s.n('ShaderNodeTexCoord'); q = s.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = esc; q.inputs['Detail'].default_value = det; q.inputs['Roughness'].default_value = rug; q.inputs['Distortion'].default_value = dist; s.u(c.outputs[coord], q.inputs['Vector']); return q.outputs[0]
    def rampa(s, x, *pts):
        r = s.n('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(pts): e.new(.5)
        for q, (p, c) in zip(e, pts): q.position = p; q.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        s.u(x, r.inputs[0]); return r.outputs[0]
    def mezcla(s, f, a, b, modo='MIX'):
        q = s.n('ShaderNodeMix', data_type='RGBA', blend_type=modo)
        for i, x in ((0, f), (6, a), (7, b)):
            if hasattr(x, 'links') or hasattr(x, 'is_linked'): s.u(x, q.inputs[i])
            else: q.inputs[i].default_value = x if i == 0 else (*x, 1)
        return q.outputs[2]
    def cuenta(s, op, a, b=0., c=0.):
        q = s.n('ShaderNodeMath', operation=op)
        for i, x in enumerate((a, b, c)):
            if hasattr(x, 'is_linked'): s.u(x, q.inputs[i])
            else: q.inputs[i].default_value = x
        return q.outputs[0]
    def relieve(s, x, fuerza=.2, dist=.01, a=None):
        q = s.n('ShaderNodeBump'); q.inputs['Strength'].default_value = fuerza; q.inputs['Distance'].default_value = dist; s.u(x, q.inputs['Height']); s.u(q.outputs[0], (a or s.b).inputs['Normal']); return q

def pintado(n, c, rug=.45, grano=.12):
    m = Mat(n); m.p(c, rug, Metallic=0., Coat_Weight=.25, Coat_Roughness=.3); m.relieve(m.ruido(420, 2), grano, .0006)
    m.u(m.rampa(m.ruido(6, 6), (.3, rug - .1), (.75, rug + .18)), m.b.inputs['Roughness']); return m.m
def metal(n, c=(.62, .63, .65), rug=.28):
    m = Mat(n); m.p(c, rug, Metallic=1.); m.u(m.rampa(m.ruido(14, 6), (.3, rug - .08), (.8, rug + .16)), m.b.inputs['Roughness']); return m.m
def luz_mat(n, c, f):
    m = Mat(n); e = m.n('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = f; m.u(e.outputs[0], m.o.inputs[0]); m.e = e; return m

# ---------- piso ----------
def cesped(cerca=None):
    """césped sintético de verdad: fibras de 11 mm en parches que se repiten girados, con arena abajo"""
    R = random.Random(4)
    # base con arena
    b = Mat('arena'); b.p((.02, .06, .2), .95); n1 = b.ruido(900, 2); n2 = b.ruido(1.3, 5)
    b.u(b.mezcla(b.rampa(n1, (.44, 0.), (.7, 1.)), (.004, .02, .10), (.27, .235, .18)), b.b.inputs['Base Color']); bg = b.n('ShaderNodeNewGeometry'); bs = b.n('ShaderNodeSeparateXYZ'); b.u(bg.outputs['Position'], bs.inputs[0]); q = b.cuenta; by = q('ABSOLUTE', bs.outputs[1]); bl = q('MAXIMUM', q('COMPARE', by, 6.95, .026), q('MULTIPLY', q('COMPARE', bs.outputs[0], 0, .026), q('LESS_THAN', by, 7.15))); base = b.b.inputs['Base Color'].links[0].from_socket; b.u(b.mezcla(bl, base, (.6, .61, .6)), b.b.inputs['Base Color']); b.relieve(n1, .5, .002)
    obj('base', malla('base', [(-5, -10, 0), (5, -10, 0), (5, 10, 0), (-5, 10, 0)], [(0, 1, 2, 3)], b.m))
    f = Mat('fibra'); f.p((.02, .1, .4), .62, Specular_IOR_Level=.1); g = f.n('ShaderNodeNewGeometry'); s = f.n('ShaderNodeSeparateXYZ'); f.u(g.outputs['Position'], s.inputs[0]); X, Y, Z = s.outputs
    entre = lambda v, c, w: f.cuenta('COMPARE', v, c, w / 2)
    ax, ay = f.cuenta('ABSOLUTE', X), f.cuenta('ABSOLUTE', Y)
    saque = f.cuenta('MULTIPLY', entre(ay, 6.95, .052), 1.); medio = f.cuenta('MULTIPLY', entre(X, 0, .052), f.cuenta('LESS_THAN', ay, 7.15)); linea = f.cuenta('MAXIMUM', saque, medio)
    tono = f.n('ShaderNodeTexNoise'); tono.inputs['Scale'].default_value = .55; tono.inputs['Detail'].default_value = 6; f.u(g.outputs['Position'], tono.inputs['Vector'])
    azul = f.mezcla(f.rampa(tono.outputs[0], (.3, 0.), (.75, 1.)), (.004, .034, .20), (.009, .055, .27))
    # la punta más clara y con polvo de arena
    alto = f.rampa(f.cuenta('MULTIPLY', Z, 85.), (0., 0.), (1., 1.)); azul = f.mezcla(f.cuenta('MULTIPLY', alto, .16), azul, (.03, .11, .36))
    # arena que asoma en parches, más donde se pisa: cerca de la red y en el fondo
    ar = f.n('ShaderNodeTexNoise'); ar.inputs['Scale'].default_value = 1.7; ar.inputs['Detail'].default_value = 9; ar.inputs['Roughness'].default_value = .68; f.u(g.outputs['Position'], ar.inputs['Vector']); azul = f.mezcla(f.cuenta('MULTIPLY', f.rampa(ar.outputs[0], (.46, 0.), (.74, 1.)), .30), azul, (.24, .235, .215))
    f.u(f.mezcla(linea, azul, (.66, .67, .665)), f.b.inputs['Base Color'])
    v, c = [], []; lado = .25
    for _ in range(1500):
        x, y, a = R.uniform(-lado / 2, lado / 2), R.uniform(-lado / 2, lado / 2), R.uniform(0, 6.283)
        for k in range(2):
            h = R.uniform(.008, .0125); w = R.uniform(.0007, .0011); q = a + R.uniform(-.9, .9); inc = R.uniform(.001, .009); dx, dy = math.cos(q), math.sin(q); i = len(v)
            for t, an in ((0, 1), (.55, .9), (1, .35)):
                cx, cy, z = x + dx * inc * t * t, y + dy * inc * t * t, h * (t - .18 * t * t); v += [(cx - dy * w * an, cy + dx * w * an, z), (cx + dy * w * an, cy - dx * w * an, z)]
            c += [(i, i + 1, i + 3, i + 2), (i + 2, i + 3, i + 5, i + 4)]
    me = [malla('fibras', v, c, f.m, True)]
    nx, ny = int(10 / lado), int(20 / lado)
    pts = []
    for i in range(nx):
        for j in range(ny): pts.append((-5 + lado * (i + .5), -10 + lado * (j + .5)))
    for x, y in pts:
        if cerca and not cerca(x, y): continue
        obj('f', me[0], (x, y, 0), (0, 0, R.randrange(4) * math.pi / 2))

# ---------- estructura ----------
def cancha():
    ne = pintado('negro', (.012, .013, .015), .42); ac = metal('acero'); go = pintado('goma', (.02, .02, .02), .8)
    vi = Mat('vidrio'); q = vi.p((.965, .985, .975), .0, Transmission_Weight=1., IOR=1.5); lp = vi.n('ShaderNodeLightPath'); tr = vi.n('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.93, .965, .95, 1); mx = vi.n('ShaderNodeMixShader')
    vi.u(vi.cuenta('MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']), mx.inputs[0]); vi.u(q.outputs[0], mx.inputs[1]); vi.u(tr.outputs[0], mx.inputs[2]); vi.u(mx.outputs[0], vi.o.inputs[0])
    # huellas y marcas de pelotazos
    hu = vi.ruido(3.2, 8, .7, dist=.6); vi.u(vi.rampa(hu, (.5, 0.), (.85, .09)), q.inputs['Roughness'])
    P, est, vid, tac = .08, [], [], []
    for s in (-1, 1):
        Y = s * 10.06
        for i in range(6): est.append((-5 + 2 * i + (.04 if i == 0 else -.04 if i == 5 else 0), Y + s * .05, 2, P, P, 4))
        est += [(0, Y + s * .05, 3.03, 10.1, .05, .05), (0, Y + s * .05, 3.98, 10.1, .05, .05)]
        for i in range(5): vid.append((-4 + 2 * i, s * 10.0, 1.5, 1.985, .012, 2.97))
        for i in range(1, 5):
            for z in (.4, 1.15, 1.9, 2.6):
                for d in (-.07, .07): tac.append((-5 + 2 * i + d, s * 9.985, z, s))
        for l in (-1, 1):
            X = l * 5.06
            for y in (8, 6, 4, 2): est.append((X + l * .05, s * y, 2 if y >= 8 else 1.5, P, P, 4 if y >= 8 else 3))
            est += [(X + l * .05, s * .72, 1.5, P, P, 3), (X + l * .05, s * 9, 3.98, .05, 2.1, .05), (X + l * .05, s * 5.35, 3.0, .05, 9.3, .05), (X + l * .05, s * 6.98, 2.02, .05, 1.96, .05), (X + l * .05, s * 9, 3.02, .05, 2, .05)]
            vid += [(l * 5.0, s * 9, 1.5, .012, 1.985, 2.97), (l * 5.0, s * 7, 1.0, .012, 1.985, 1.97)]
    bisel(cajas('estructura', est, ne), .006); cajas('vidrios', vid, vi.m)
    bot = torno('boton', [(0, 0), (.022, 0), (.025, .004), (.024, .009), (0, .011)], ac, 20); bot.hide_render = True
    for x, y, z, s in tac: obj('bt', bot.data, (x, y, z), (math.pi / 2 * s, 0, 0))
    # malla electrosoldada 5 x 5 cm, alambre de 4 mm
    al = pintado('alambre', (.016, .017, .019), .5)
    def tejido(an, al_):
        w = .0038; nx, nz = round(an / .05), round(al_ / .05); return malla('tejido', *_junta([(-an / 2 + i * .05, 0, 0, w, w, al_) for i in range(nx + 1)] + [(0, .0036, -al_ / 2 + i * .05, an, w, w) for i in range(nz + 1)]), al)
    t21, t23 = tejido(2, 1), tejido(2, 3)
    t13 = tejido(1.3, 3)
    for s in (-1, 1):
        for i in range(5): obj('t', t21, (-4 + 2 * i, s * 10.08, 3.5))
        for l in (-1, 1):
            X = l * 5.08; g = (0, 0, math.pi / 2)
            obj('t', t21, (X, s * 9, 3.5), g); obj('t', t21, (X, s * 7, 2.5), g); obj('t', t23, (X, s * 5, 1.5), g); obj('t', t23, (X, s * 3, 1.5), g); obj('t', t13, (X, s * 1.36, 1.5), g)
    red(ne)
    # vereda de cemento alrededor
    ce = Mat('cemento'); ce.p((.3, .3, .29), .85); n = ce.ruido(1.1, 9, .65); m = ce.ruido(38, 6); ce.u(ce.mezcla(ce.rampa(n, (.3, 0.), (.72, 1.)), (.2, .2, .195), (.36, .355, .34)), ce.b.inputs['Base Color']); ce.relieve(m, .22, .004); ce.u(ce.rampa(n, (.35, .9), (.7, .55)), ce.b.inputs['Roughness'])
    losas = [(x * 2.5 + 1.25, y * 2.5 + 1.25, -.045, 2.485, 2.485, .08) for x in range(-5, 7) for y in range(-6, 6)]; bisel(cajas('losas', losas, ce.m), .006)
    pa = Mat('pasto'); pa.p((.05, .08, .025), .95); n = pa.ruido(2.2, 8); pa.u(pa.mezcla(pa.rampa(n, (.3, 0.), (.7, 1.)), (.022, .04, .012), (.07, .085, .03)), pa.b.inputs['Base Color']); pa.relieve(pa.ruido(60, 6), .9, .05)
    obj('campo', malla('campo', [(-140, -140, -.06), (140, -140, -.06), (140, 140, -.06), (-140, 140, -.06)], [(0, 1, 2, 3)], pa.m))

def _junta(l):
    v, f = [], []
    for c in l:
        b = len(v); v += [(c[0] + x * c[3] / 2, c[1] + y * c[4] / 2, c[2] + z * c[5] / 2) for x, y, z in CV]; f += [tuple(b + i for i in q) for q in CF]
    return v, f

def red(ne):
    hilo = pintado('hilo', (.012, .012, .013), .8); caida = lambda x: .92 - .04 * (1 - (x / 5) ** 2)
    l = [(-5 + .045 * i, 0, caida(-5 + .045 * i) / 2, .0026, .0026, caida(-5 + .045 * i)) for i in range(223)]
    v, f = _junta(l)
    for j in range(1, 20):
        for i in range(40):
            x0, x1 = -5 + i * .25, -4.75 + i * .25; b = len(v); z0, z1 = caida(x0) * j / 20, caida(x1) * j / 20
            v += [(x0, -.0013, z0 - .0013), (x1, -.0013, z1 - .0013), (x1, .0013, z1 + .0013), (x0, .0013, z0 + .0013)]; f.append((b, b + 1, b + 2, b + 3))
    obj('red', malla('red', v, f, hilo))
    te = Mat('faja'); te.p((.82, .82, .8), .8); te.relieve(te.ruido(260, 3), .35, .001); v, f = [], []
    for i in range(81):
        x = -5 + i * .125; z = caida(x); v += [(x, -.009, z - .055), (x, -.012, z + .003), (x, .012, z + .003), (x, .009, z - .055)]
    for i in range(80): f += [(i * 4 + q, i * 4 + 4 + q, i * 4 + 5 + q, i * 4 + 1 + q) for q in range(3)]
    fa = obj('faja', malla('faja', v, f, te.m, True)); cajas('centro', [(0, -.008, .44, .05, .004, .88)], te.m)
    for l in (-1, 1): p = torno('poste', [(0, 0), (.05, 0), (.05, 1.02), (.045, 1.035), (0, 1.04)], ne, 32); p.location = (l * 5.0, 0, 0)

# ---------- luces de la cancha ----------
TORRES = [(-5.45, 5.6), (5.45, 5.6), (-5.45, -5.6), (5.45, -5.6)]
def torres(fuerza=(1, 1, 1, 1), potencia=520):
    ne = pintado('negro2', (.014, .015, .017), .4); sal = []
    for i, (x, y) in enumerate(TORRES):
        s = 1 if x > 0 else -1; bisel(cajas(f'mastil{i}', [(x, y, 3.05, .1, .1, 6.1), (x - s * .1, y, 6.08, .5, .08, .06), (x, y, .02, .3, .3, .03)], ne), .008)
        led = luz_mat(f'led{i}', (1, .95, .87), 260 * fuerza[i])
        for d in (-.27, .27):
            g = D.objects.new(f'foco{i}', None); pone(g); g.location = (x - s * .28, y + d, 6.02); g.rotation_euler = Vector((s * .62, y * .06, 1)).to_track_quat('Z', 'Y').to_euler()
            c = bisel(cajas('caja', [(0, 0, .03, .44, .4, .05)] + [(k * .05 - .18, 0, .075, .012, .36, .045) for k in range(8)], ne), .004); c.parent = g
            p = cajas('leds', [(-.16 + .08 * a, -.15 + .06 * b, .003, .045, .035, .004) for a in range(5) for b in range(6)], led.m); p.parent = g
            l = D.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = .4; l.size_y = .34; l.energy = potencia * fuerza[i]; l.color = (1, .95, .87); l.spread = math.radians(150); o = pone(D.objects.new('l', l)); o.parent = g; o.location = (0, 0, -.01); o.visible_camera = False; sal.append((i, l, led.e))
    return sal

# ---------- cartel: letras corpóreas de acrílico y neón ----------
def letra_curva(ch, letras, m1, fondo):
    c = D.curves.new('L' + ch, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.resolution_u = 10; k = 1 / 680
    lazo = []
    def cierra():
        if len(lazo) < 2: return lazo.clear()
        pts = [p for p in lazo]
        if (Vector(pts[0][0]) - Vector(pts[-1][0])).length < 1e-4: pts[0] = (pts[0][0], pts[-1][1], pts[0][2]); pts.pop()
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = True; n = len(pts)
        for i, (b, (p, hi, ho)) in enumerate(zip(s.bezier_points, pts)):
            b.co = (*p, 0); b.handle_left_type = b.handle_right_type = 'FREE'; a, z = pts[i - 1][0], pts[(i + 1) % n][0]; e = lambda u: tuple(p[j] + (u[j] - p[j]) / 3 for j in (0, 1)); b.handle_left = (*(hi or e(a)), 0); b.handle_right = (*(ho or e(z)), 0)
        lazo.clear()
    for q in letras[ch]['d']:
        t, a = q[0], [z * k for z in q[1:]]; a = [(a[i], -a[i + 1] if NEG else a[i + 1]) for i in range(0, len(a), 2)]
        if t == 'M': cierra(); lazo.append((a[0], None, None))
        elif t == 'L':
            if (Vector(a[0]) - Vector(lazo[-1][0])).length > 1e-4: lazo.append((a[0], None, None))
        elif t == 'Q':
            p0 = lazo[-1]; ctl, p = a; h = tuple(p0[0][j] + (ctl[j] - p0[0][j]) * 2 / 3 for j in (0, 1)); i = tuple(p[j] + (ctl[j] - p[j]) * 2 / 3 for j in (0, 1))
            if (Vector(p) - Vector(p0[0])).length > 1e-4: lazo[-1] = (p0[0], p0[1], h); lazo.append((p, i, None))
        elif t == 'Z': cierra()
    cierra(); c.extrude = fondo; c.materials.append(m1); return c
NEG = False
def cartel(y=10.32, z=4.28, alto=.99, x0=-4.62):
    """devuelve los materiales que se prenden: [V,I,A,P,A,D,E,L] y el neón"""
    L = json.load(open(os.path.join(AQUI, 'letras.json'))); ne = pintado('negro3', (.012, .013, .016), .45); lados = pintado('lateral', (.02, .03, .12), .35); sal = []
    x = x0
    for i, ch in enumerate('VIA PADEL'):
        if ch == ' ': x += .34 * alto; continue
        cara = Mat(f'acrilico{i}'); p = cara.p((.62, .78, .02), .22, Coat_Weight=.4, Emission_Strength=0.); p.inputs['Emission Color'].default_value = (.60, .88, .008, 1)
        # borde de cada letra apenas más oscuro, como un acrílico iluminado de adentro
        r = (math.pi / 2, 0, 0)
        a = obj('cuerpo', letra_curva(ch, L, lados, .06 / alto), (x, y, z), r, alto); a.data.bevel_depth = .004
        b = obj('cara', letra_curva(ch, L, cara.m, .004 / alto), (x, y - .066, z), r, alto); b.data.offset = -.012; b.data.bevel_depth = .003
        sal.append(p); x += L[ch]['a'] / 680 * alto + .07 * alto
    # estructura de caños atrás
    bisel(cajas('marco', [(0, y + .12, z + .18, 10.1, .05, .05), (0, y + .12, z + alto - .18, 10.1, .05, .05)] + [(q, y + .12, z + alto / 2 - .32, .06, .06, alto + .6) for q in (-4.95, -2.5, 0, 2.5, 4.95)], ne), .004)
    return sal, neon((x + .16, y - .05, z + .05), .76)
def neon(p, e, giro=0, r=.019):
    n = luz_mat('neon', (1, .16, .07), 0.); P = math.pi; B, A, R = 1.05, 2., 2.95; arco = lambda cx, cy, rx, ry, a, b, k=14: [(cx + math.cos(a + (b - a) * i / k) * rx, cy + math.sin(a + (b - a) * i / k) * ry) for i in range(k + 1)]
    t = [[(0, .5), (.62, .5)], [(.31, .2), (.31, .8)], [(B, 0), (B, 1), (B + .28, 1), *arco(B + .28, .77, .22, .23, P / 2, -P / 2), (B + .02, .54)], [(B + .02, .54), (B + .32, .54), *arco(B + .32, .27, .26, .27, P / 2, -P / 2), (B, 0)], [(A, 0), (A + .33, 1), (A + .66, 0)], [(A + .13, .36), (A + .53, .36)], [(R, 0), (R, 1), (R + .3, 1), *arco(R + .3, .75, .24, .25, P / 2, -P / 2), (R + .02, .5)], [(R + .28, .5), (R + .56, 0)]]
    o = tubo('neon', [[(a * e, 0, b * e) for a, b in l] for l in t], r * e, n.m); o.location = p; o.rotation_euler = (0, 0, giro)
    so = metal('soporte', (.5, .5, .5), .4); cajas_ = [(l[len(l) // 2][0] * e, .035, l[len(l) // 2][1] * e, .012, .07, .012) for l in t]; c = cajas('soportes', cajas_, so); c.location = p; c.rotation_euler = (0, 0, giro); return n.e

# ---------- lo que rodea ----------
def guirnalda(a, b, n, caida, fuerza=14, r=.028):
    a, b = Vector(a), Vector(b); cab = pintado('cable', (.01, .01, .01), .6); lu = luz_mat('foquito', (1, .52, .18), fuerza); pt = [a.lerp(b, i / 40) - Vector((0, 0, caida * 4 * (i / 40) * (1 - i / 40))) for i in range(41)]; tubo('cable', [tuple(p) for p in pt], .006, cab, res=2)
    bu = torno('bulbo', [(0, -r * 2.5), (r * .6, -r * 2.3), (r, -r * 1.5), (r * .85, -r * .7), (r * .42, 0), (r * .42, r * .8), (0, r * .8)], lu.m, 20); bu.hide_render = True
    for i in range(n): t = (i + .5) / n; p = a.lerp(b, t) - Vector((0, 0, caida * 4 * t * (1 - t) + .03)); obj('bu', bu.data, p)
    return lu
def arboles(y=26, n=46, semilla=2, xs=(-50, 50), alto=(4.5, 10.5)):
    """arboleda pareja del otro lado: copas irregulares que se tocan entre sí y matas abajo"""
    R = random.Random(semilla); h = Mat('hoja'); h.p((.045, .075, .02), .6); inf = h.n('ShaderNodeObjectInfo'); h.u(h.mezcla(inf.outputs['Random'], (.022, .042, .012), (.085, .105, .035)), h.b.inputs['Base Color']); tr = pintado('tronco', (.09, .065, .045), .9)
    mods = []
    for k in range(5):
        v, f = [], []; gajos = [(Vector((R.gauss(0, .21), R.gauss(0, .2), R.gauss(0, .19))), R.uniform(.10, .25)) for _ in range(19)]
        for _ in range(24000):
            c, r = gajos[int(R.random() ** 1.2 * 19)]; d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = c + d * r * R.uniform(.45, 1.12); q = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(-.3, 1))).normalized(); e = q.orthogonal() * R.uniform(.007, .013); i = len(v); t = R.uniform(.03, .055); v += [p - e, p + q * t * .5 - e * .2, p + q * t, p + q * t * .5 + e * 1.2]; f.append((i, i + 1, i + 2, i + 3))
        mods.append(malla('copa', v, f, h.m))
    for i in range(n):
        x = xs[0] + (xs[1] - xs[0]) * (i + R.uniform(-.6, .6)) / n; H = R.uniform(*alto) * (1 if R.random() < .75 else .7); yy = y + R.uniform(-1, 12); an = R.uniform(.62, 1.05); obj('copa', R.choice(mods), (x, yy, H * .6), (R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(0, 6.28)), (H * an, H * an, H * R.uniform(.75, 1.)))
        if R.random() < .5: t = torno('tr', [(.02 * H, 0), (.012 * H, H * .5)], tr, 10); t.location = (x, yy, 0)
    for i in range(n): e = R.uniform(2.2, 4.6); obj('copa', R.choice(mods), (xs[0] + (xs[1] - xs[0]) * (i + R.uniform(-.5, .5)) / n, y + R.uniform(-3, 1), e * .3), (0, 0, R.uniform(0, 6.28)), (e * 1.3, e, e * R.uniform(.7, 1.)))

def cerco(x=13.6, y0=-16, y1=18, alto=1.7):
    """ligustrina detrás de la vereda"""
    R = random.Random(9); h = Mat('ligustro'); h.p((.03, .06, .015), .5); n = h.ruido(3, 5); h.u(h.mezcla(n, (.012, .03, .006), (.06, .10, .022)), h.b.inputs['Base Color']); v, f = [], []; L = 2.; pintado('dentro', (.004, .008, .003), 1.)
    for _ in range(9000):
        c = R.random(); p = Vector((R.uniform(-.42, .42), R.uniform(-L / 2, L / 2), R.uniform(0, alto)))
        if c < .55: p.x = -.42 + abs(R.gauss(0, .05))
        elif c < .8: p.z = alto - abs(R.gauss(0, .06))
        d = Vector((R.gauss(-.3, 1), R.gauss(0, 1), R.gauss(.4, 1))).normalized(); e = d.orthogonal().normalized() * .011; i = len(v); v += [p, p + d * .02 + e, p + d * .045, p + d * .02 - e]; f.append((i, i + 1, i + 2, i + 3))
    b = len(v); v += [(x_ * .36, y_ * L / 2, z_) for x_, y_, z_ in ((-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0), (-1, -1, alto - .08), (1, -1, alto - .08), (1, 1, alto - .08), (-1, 1, alto - .08))]; f += [tuple(b + i for i in q) for q in CF]; me = malla('ligustrina', v, f, h.m); y = y0
    while y < y1: obj('lig', me, (x + R.uniform(-.05, .05), y, 0), (0, 0, 0 if R.random() < .5 else 0), (1, 1, R.uniform(.95, 1.06))); y += L
def tarjetas(c, l, atras=False, ilumina=False):
    """pantallas de estudio: solo se ven reflejadas en el metal"""
    for i, (p, w, h, col, k) in enumerate(l):
        m = luz_mat('tarjeta', col, k); co = m.n('ShaderNodeTexCoord'); g = m.n('ShaderNodeTexGradient', gradient_type='SPHERICAL'); mp = m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.9 / w, 1.9 / h, 1); m.u(co.outputs['Object'], mp.inputs[0]); m.u(mp.outputs[0], g.inputs[0]); m.u(m.cuenta('MULTIPLY', m.cuenta('SMOOTH_MIN', m.cuenta('MULTIPLY', g.outputs[1], 2.2), 1., .5), k), m.e.inputs[1]); d = Vector(c) - Vector(p); o = obj('tarjeta', malla('tj', [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], m.m), p); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.visible_camera = o.visible_diffuse = o.visible_shadow = False; o.visible_transmission = atras; o.visible_glossy = not atras; o.visible_diffuse = ilumina

# ---------- cielo ----------
def cielo(elev, acim, fuerza=1., hdr=None, noche=None):
    """sol en su lugar real (altura y rumbo en grados); de noche, azul profundo"""
    w = D.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputWorld'); b = t.nodes.new('ShaderNodeBackground'); t.links.new(b.outputs[0], o.inputs[0]); b.inputs[1].default_value = fuerza
    if noche is not None:
        c = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(c.outputs['Generated'], s.inputs[0]); t.links.new(s.outputs[2], r.inputs[0]); e = r.color_ramp.elements; e.new(.5); e[0].position = 0; e[1].position = .16; e[2].position = .75
        for q, k in zip(e, noche): q.color = (*k, 1)
        t.links.new(r.outputs[0], b.inputs[0]); return b
    s = t.nodes.new('ShaderNodeTexSky'); s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_disc = False; s.sun_elevation = math.radians(elev); s.sun_rotation = math.radians(180 + acim); s.altitude = 110; s.air_density = 1.2
    t.links.new(s.outputs[0], b.inputs[0])
    if elev > .5:
        l = D.lights.new('sol', 'SUN'); a = math.radians(acim); d = Vector((-math.sin(a) * math.cos(math.radians(elev)), -math.cos(a) * math.cos(math.radians(elev)), math.sin(math.radians(elev)))); q = max(0., min(1., elev / 30)); l.color = (1, .62 + .34 * q, .30 + .6 * q); l.energy = 1.2 + 3.2 * q ** .6; l.angle = .01; so = pone(D.objects.new('sol', l)); so.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return b

# ---------- cámara y revelado ----------
def camara(p, a, mm=35, foco=None, f=2.8, alto=False, rolido=0):
    c = D.cameras.new('c'); c.lens = mm; c.sensor_width = 36; c.sensor_fit = 'HORIZONTAL'; o = pone(D.objects.new('c', c)); o.location = p; q = (Vector(a) - Vector(p)); o.rotation_euler = q.to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o; c.clip_end = 600; c.clip_start = .01
    if foco is not None: c.dof.use_dof = True; c.dof.focus_distance = foco if isinstance(foco, (int, float)) else (Vector(foco) - Vector(p)).length; c.dof.aperture_fstop = f; c.dof.aperture_blades = 7
    return o
def revela(w, h, muestras=64, expo=0., look='AgX - Medium High Contrast', rebotes=8):
    s = bpy.context.scene; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; c = s.cycles; c.device = 'CPU'; c.samples = muestras; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = rebotes; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = rebotes; c.transparent_max_bounces = 24; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.light_sampling_threshold = .02
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = look; s.view_settings.exposure = expo; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.threads_mode = 'AUTO'; r.use_persistent_data = True
def toma(ruta): bpy.context.scene.render.filepath = ruta; bpy.ops.render.render(write_still=True)
