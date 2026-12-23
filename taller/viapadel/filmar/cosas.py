"""Pelota, paletas, copa y lo del bar, en tamaño real."""
from lugar import *
from bpy_extras.object_utils import world_to_camera_view

def pelota(p=(0, 0, .0327), pelo=30000):
    R = random.Random(1); r = .0318; g = D.objects.new('pelota', None); pone(g); g.location = p
    f = Mat('fieltro'); f.p((.50, .66, .012), .95, Sheen_Weight=.35, Sheen_Roughness=.5); f.u(f.mezcla(f.ruido(90, 3), (.42, .60, .008), (.60, .74, .02)), f.b.inputs['Base Color'])
    n = torno('b', [(r * math.sin(i * math.pi / 32), -r * math.cos(i * math.pi / 32)) for i in range(33)], f.m, 64); n.parent = g
    a, b = .75, .25; c = 2 * math.sqrt(a * b); cos = [Vector((a * math.cos(t) + b * math.cos(3 * t), a * math.sin(t) - b * math.sin(3 * t), c * math.sin(2 * t))).normalized() for t in (i * 2 * math.pi / 220 for i in range(220))]
    go = Mat('costura'); go.p((.72, .74, .66), .7); s = tubo('costura', [tuple(v * (r + .0004)) for v in cos], .0011, go.m, True, 3); s.parent = g
    if pelo:
        import numpy as np
        C = np.array([v[:] for v in cos]); P, L = [], []
        while len(L) < pelo:
            d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
            if np.min(np.sum((C - np.array(d[:])) ** 2, 1)) < .0021: continue
            t = d.orthogonal().normalized(); t.rotate(Matrix.Rotation(R.uniform(0, 6.283), 3, d)); h = R.uniform(.0009, .0026); q = R.uniform(.3, 1.3); k = d.cross(t)
            P += [d * r * .995, d * (r + h * .55) + t * h * .35 * q, d * (r + h * .75) + t * h * .8 * q + k * h * R.uniform(-.5, .5), d * (r + h * .6) + t * h * 1.1 * q + k * h * R.uniform(-.9, .9)]; L.append(4)
        hc = D.hair_curves.new('pelo'); hc.add_curves(L); hc.position_data.foreach_set('vector', [x for v in P for x in v]); at = hc.attributes.new('radius', 'FLOAT', 'POINT'); at.data.foreach_set('value', [.000045, .00004, .00003, .000015] * len(L)); hc.materials.append(f.m); o = pone(D.objects.new('pelo', hc)); o.parent = g
    return g

def _contorno(w=.128, h=.137, n=60):
    """media paleta (lado derecho), de arriba al mango"""
    l = [(w * math.sin(a) * (1 + .03 * math.sin(a) ** 4), h * math.cos(a)) for a in (i / n * math.radians(128) for i in range(n + 1))]; x, y = l[-1]
    dx, dy = l[-1][0] - l[-2][0], l[-1][1] - l[-2][1]; k = .055 / math.hypot(dx, dy); p1, p2, p3 = (x + dx * k, y + dy * k), (.0205, -.160), (.0175, -.205)
    for i in range(1, 25): t = i / 24; u = 1 - t; l.append(tuple(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d for a, b, c, d in zip((x, y), p1, p2, p3)))
    return l
def _plano(n, lazos, m, medio, bis=.003):
    c = D.curves.new(n, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = medio - bis; c.bevel_depth = bis; c.bevel_resolution = 3
    for l in lazos:
        s = c.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, l): p.co = (*q, 0, 1)
    c.materials.append(m); return obj(n, c)
def paleta(p=(0, 0, 0), rot=(0, 0, 0), c1=(.02, .021, .024), c2=(.62, .78, .02), c3=(.02, .02, .022), carbono=True, banda=False):
    """la cara mira a -y, el mango va para abajo; p es el centro de la cara"""
    g = D.objects.new('paleta', None); pone(g); g.location = p; g.rotation_euler = rot; d = _contorno(); cont = d + [(-x, y) for x, y in reversed(d[1:])]
    circ = lambda x, y, r, k=20: [(x + r * math.cos(i * 2 * math.pi / k), y + r * math.sin(i * 2 * math.pi / k)) for i in range(k)]
    tri = [(0, -.158), (-.010, -.150), (-.036, -.121), (-.0385, -.114), (-.034, -.110), (0, -.1055), (.034, -.110), (.0385, -.114), (.036, -.121), (.010, -.150)]
    ag = [circ(x * .0185 + (.00925 if abs(j) % 2 else 0), j * .0163, .0052) for j in range(-5, 6) for x in range(-5, 6) if not (banda and j in (1, 2, 3)) and ((x * .0185 + (.00925 if abs(j) % 2 else 0)) / .098) ** 2 + ((j * .0163) / .1) ** 2 < 1]
    f = Mat('cara'); f.p(c1, .38, Coat_Weight=.5, Coat_Roughness=.12); co = f.n('ShaderNodeTexCoord'); s = f.n('ShaderNodeSeparateXYZ'); f.u(co.outputs['Object'], s.inputs[0]); X, Y, _ = s.outputs
    base = c1
    if carbono:  # trama de carbono 2x2
        e = 420.; u, v = f.cuenta('MULTIPLY', X, e), f.cuenta('MULTIPLY', Y, e); q = f.cuenta('FRACT', f.cuenta('MULTIPLY', f.cuenta('ADD', f.cuenta('FLOOR', u), f.cuenta('FLOOR', v)), .25)); q = f.cuenta('GREATER_THAN', q, .4); base = f.mezcla(q, tuple(x * .55 for x in c1), tuple(min(1, x * 2.1 + .012) for x in c1)); f.u(f.rampa(q, (0., .30), (1., .46)), f.b.inputs['Roughness'])
    dg = f.cuenta('ADD', f.cuenta('MULTIPLY', X, .52), Y); b1 = f.cuenta('LESS_THAN', dg, -.052); b2 = f.cuenta('COMPARE', dg, -.038, .0042); b3 = f.cuenta('COMPARE', dg, -.024, .0014); f.u(f.mezcla(f.cuenta('MAXIMUM', b1, f.cuenta('MAXIMUM', b2, b3)), base, c2), f.b.inputs['Base Color']); f.relieve(f.ruido(1500, 2), .12, .0002)
    inn = [(x * .955, y * .957 if y > -.1 else y) for x, y in cont]; a = _plano('cara', [inn, tri] + ag, f.m, .0185, .0012); a.rotation_euler = (math.pi / 2, 0, 0); a.parent = g
    m = Mat('marco'); m.p(c3, .24, Coat_Weight=.8, Coat_Roughness=.06); m.relieve(m.ruido(300, 2), .05, .0003); b = _plano('marco', [cont, [(x * .945, y * .947 if y > -.1 else y + .003) for x, y in cont if y > -.196]], m.m, .0194, .0034); b.rotation_euler = (math.pi / 2, 0, 0); b.parent = g
    # mango con cubregrip enrollado
    h = Mat('grip'); h.p((.02, .021, .023), .82); h.relieve(h.ruido(700, 3), .4, .0004); v, k, L, K = [], [], 60, 150
    for j in range(K + 1):
        z = -.168 - .135 * j / K
        for i in range(L):
            t = 2 * math.pi * i / L; q = ((z * -1000 / 21) + t / (2 * math.pi)) % 1; r = .0163 + .0011 * (q if q < .93 else (1 - q) / .07 * .93) + (.0012 if j < 3 else 0); cx, sx = math.cos(t), math.sin(t); e = (abs(cx) ** 4 + abs(sx) ** 4) ** -.25; v.append((cx * r * e * 1.05, sx * r * e * .92, z))
    for j in range(K): k += [(j * L + i, j * L + (i + 1) % L, (j + 1) * L + (i + 1) % L, (j + 1) * L + i) for i in range(L)]
    o = obj('mango', malla('mango', v, k, h.m, True)); o.parent = g
    t = torno('tapa', [(0, -.309), (.0165, -.309), (.0205, -.306), (.0205, -.301), (.017, -.298)], pintado('tapa', (.015, .015, .016), .4), 40); t.parent = g
    cu = tubo('correa', [(.004 * math.sin(i * .7), .002, -.309 - .001 * i) if i < 3 else (.026 * math.sin((i - 3) / 28 * 2 * math.pi), .012 * math.sin((i - 3) / 28 * math.pi), -.312 - .062 * (1 - math.cos((i - 3) / 28 * 2 * math.pi)) / 1.0) for i in range(32)], .0017, pintado('correa', (.02, .02, .02), .9), res=3); cu.parent = g
    return g
COLORES = [dict(c1=(.016, .017, .02), c2=(.62, .78, .02), c3=(.016, .017, .02)), dict(c1=(.72, .73, .74), c2=(.01, .06, .42), c3=(.012, .05, .34), carbono=False), dict(c1=(.02, .02, .022), c2=(.62, .035, .015), c3=(.5, .025, .012)), dict(c1=(.006, .03, .22), c2=(.74, .75, .76), c3=(.012, .013, .016), carbono=False)]

def copa(p=(0, 0, 0), e=1.):
    """copa de torneo: 38 cm, metal pulido y base de mármol negro"""
    g = D.objects.new('copa', None); pone(g); g.location = p; g.scale = (e,) * 3
    o = Mat('oro'); o.p((.86, .60, .22), .08, Metallic=1.); o.u(o.rampa(o.ruido(22, 8, .7), (.4, .045), (.85, .17)), o.b.inputs['Roughness']); o.relieve(o.ruido(60, 3), .03, .0006)
    ma = Mat('marmol'); ma.p((.01, .01, .012), .12, Coat_Weight=.6, Coat_Roughness=.03); n = ma.ruido(9, 10, .7, dist=2.4); ma.u(ma.mezcla(ma.rampa(n, (.49, 0.), (.505, 1.), (.52, 0.)), (.008, .008, .01), (.25, .24, .22)), ma.b.inputs['Base Color'])
    pf = [(.034, .098), (.036, .100), (.034, .106), (.017, .114), (.0115, .126), (.0105, .142), (.0165, .150), (.0185, .155), (.0165, .160), (.0115, .167), (.0125, .178), (.024, .189), (.045, .204), (.064, .226), (.0755, .256), (.0805, .292), (.0835, .330), (.0875, .358), (.0905, .366), (.0915, .369), (.0905, .371), (.0875, .369), (.082, .352), (.078, .320), (.073, .262), (.06, .224), (.03, .200), (0, .195)]
    c = torno('copa', pf, o.m, 128, 1); c.parent = g
    for s in (-1, 1):
        pts = []
        for i in range(41):
            t = i / 40; a = math.radians(118 - 236 * t); pts.append((s * (.082 + .046 * math.cos(a) * (1 if abs(a) < 1.6 else .4) + .012 * math.sin(t * math.pi)), 0, .292 + .052 * math.sin(a) - .010 * t))
        h = tubo('asa', pts, .0048, o.m, res=8); h.parent = g
    b = bisel(cajas('base', [(0, 0, .047, .108, .108, .094)], ma.m), .004, 3); b.parent = g; pl = bisel(cajas('placa', [(0, -.0548, .05, .07, .0016, .034)], o.m), .0008); pl.parent = g; z = torno('aro', [(0, .094), (.037, .094), (.0385, .096), (.037, .0985), (0, .0985)], o.m, 96); z.parent = g
    return g

def _vidrio(n='cristal'):
    m = Mat(n); q = m.p((1, 1, 1), 0., Transmission_Weight=1., IOR=1.48); lp = m.n('ShaderNodeLightPath'); tr = m.n('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.70, .70, .68, 1); mx = m.n('ShaderNodeMixShader'); m.u(lp.outputs['Is Shadow Ray'], mx.inputs[0]); m.u(q.outputs[0], mx.inputs[1]); m.u(tr.outputs[0], mx.inputs[2]); m.u(mx.outputs[0], m.o.inputs[0]); return m.m
def liquido(n, col, dens):
    m = Mat(n); q = m.p((1, 1, 1), 0., Transmission_Weight=1., IOR=1.34); lp = m.n('ShaderNodeLightPath'); tr = m.n('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (*[x ** .5 for x in col], 1); mx = m.n('ShaderNodeMixShader'); m.u(lp.outputs['Is Shadow Ray'], mx.inputs[0]); m.u(q.outputs[0], mx.inputs[1]); m.u(tr.outputs[0], mx.inputs[2]); m.u(mx.outputs[0], m.o.inputs[0])
    a = m.n('ShaderNodeVolumeAbsorption'); a.inputs[0].default_value = (*col, 1); a.inputs[1].default_value = dens; m.u(a.outputs[0], m.o.inputs[1]); return m.m
def gotas(g, radio, z0, z1, n, semilla=3, tam=(.0004, .0019)):
    """agua condensada en el vidrio frío"""
    R = random.Random(semilla); ag = Mat('agua'); ag.p((1, 1, 1), 0., Transmission_Weight=1., IOR=1.33); v, f = [], []; anillos = [(1, 0), (.93, .3), (.72, .52), (.4, .66), (.0, .7)]
    pues = []
    for _ in range(n * 3):
        if len(pues) >= n: break
        t = R.random() ** 1.6; r = tam[0] + (tam[1] - tam[0]) * t ** 2.2; z = R.uniform(z0, z1); a = R.uniform(0, 6.283); q = radio(z); P = Vector((q * math.cos(a), q * math.sin(a), z))
        if any((P - o).length < (r + s) * .95 for o, s in pues[-260:]): continue
        pues.append((P, r)); N = Vector((math.cos(a), math.sin(a), -.05)).normalized(); U = N.cross(Vector((0, 0, 1))).normalized(); W = U.cross(N); b = len(v); al = R.uniform(1, 1.35); ch = R.uniform(.8, 1)
        for k, (e, h) in enumerate(anillos[:-1]):
            for i in range(10): c = 2 * math.pi * i / 10; v.append(P + (U * math.cos(c) * e + W * math.sin(c) * e * al) * r + N * (h * r * ch - .0001))
        v.append(P + N * anillos[-1][1] * r * ch); top = len(v) - 1
        for k in range(3): f += [(b + k * 10 + i, b + k * 10 + (i + 1) % 10, b + k * 10 + 10 + (i + 1) % 10, b + k * 10 + 10 + i) for i in range(10)]
        f += [(b + 30 + i, b + 30 + (i + 1) % 10, top) for i in range(10)]
    o = obj('gotas', malla('gotas', v, f, ag.m, True)); o.parent = g; return o
def burbujas(g, adentro, z0, z1, n, m=None, semilla=5):
    R = random.Random(semilla); a = Mat('burbuja'); a.p((1, 1, 1), 0., Transmission_Weight=1., IOR=.75); b = torno('bu', [(math.sin(i * math.pi / 6), -math.cos(i * math.pi / 6)) for i in range(7)], a.m, 10); b.hide_render = True; l = []
    for _ in range(n):
        z = R.uniform(z0, z1); q = adentro(z) * math.sqrt(R.random()) * .97; t = R.uniform(0, 6.283)
        if R.random() < .45: q = adentro(z) * .985
        o = obj('b', b.data, (q * math.cos(t), q * math.sin(t), z), (0, 0, 0), R.uniform(.00025, .0008)); o.parent = g; l.append(o)
    return l
def birra(p=(0, 0, 0), roja=False):
    """pinta de medio litro: 15 cm, vidrio de 3 mm, espuma y agua condensada"""
    g = D.objects.new('birra', None); pone(g); g.location = p; H = .150; fuera = lambda z: .0305 + .0125 * (z / H) ** .85 + .0011 * math.exp(-((z - .118) / .010) ** 2); aden = lambda z: fuera(z) - .0026
    zs = [.0015 + (H - .003) * i / 60 for i in range(61)]; pf = [(0, .002), (.024, .0012), (.0285, 0)] + [(fuera(z), z) for z in zs] + [(fuera(H) - .0004, H - .0004), (fuera(H) - .0013, H), (aden(H), H - .0006)] + [(aden(z), z) for z in reversed([q for q in zs if q > .011])] + [(aden(.011) - .004, .0085), (0, .008)]
    v = torno('vaso', pf, _vidrio(), 128); v.parent = g; Z = .127; en = lambda z: aden(z) - .00006
    li = torno('cerveza', [(0, .0082), (aden(.011) - .0045, .0087)] + [(en(z), z) for z in zs if .0115 < z < Z] + [(en(Z), Z), (0, Z)], liquido('cerveza', (.97, .73, .17) if not roja else (.80, .22, .03), 34 if not roja else 60), 128); li.parent = g
    es = Mat('espuma'); es.p((.93, .88, .76), .75, Subsurface_Weight=.6, Subsurface_Scale=.004); es.b.inputs['Subsurface Radius'].default_value = (1., .8, .5); vo = es.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 900; co = es.n('ShaderNodeTexCoord'); es.u(co.outputs['Object'], vo.inputs['Vector']); es.relieve(vo.outputs[0], .35, .0006)
    R = random.Random(8); vv, ff, N, M = [], [], 96, 26; lom = lambda x, y: .0045 * math.sin(x * 140 + 1) * math.cos(y * 120) + .0025 * math.sin(x * 330 + y * 210)
    for j in range(M + 1):
        for i in range(N):
            a = 2 * math.pi * i / N
            if j < 10: z = Z - .0004 + (H + .0015 - Z) * j / 9; r = en(min(z, H)) + (0 if z < H - .001 else .0003)
            else: t = (j - 9) / (M - 9); r = (aden(H)) * math.cos(t * math.pi / 2); z = H + .0015 + .0095 * math.sin(t * math.pi / 2) ** .8
            x, y = r * math.cos(a), r * math.sin(a); vv.append((x, y, z + (lom(x, y) * min(1, (j - 9) / 6) if j > 9 else 0)))
    for j in range(M): ff += [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for i in range(N)]
    e = obj('espuma', malla('espuma', vv, ff, es.m, True)); e.parent = g; gotas(g, fuera, .012, H - .008, 1500); g['b'] = 1; return g, burbujas(g, en, .012, Z - .002, 420)
def gaseosa(p=(0, 0, 0)):
    """vaso largo con cola, hielo y limón"""
    g = D.objects.new('gaseosa', None); pone(g); g.location = p; H = .148; fuera = lambda z: .0315 + .002 * z / H; aden = lambda z: fuera(z) - .0024; R = random.Random(12)
    pf = [(0, .003), (.027, .0025), (.030, 0)] + [(fuera(z), z) for z in (.002, .05, .1, .1465)] + [(fuera(H) - .001, H), (aden(H), H - .001)] + [(aden(z), z) for z in (.1, .05, .016)] + [(.024, .012), (0, .0115)]
    v = torno('vaso', pf, _vidrio(), 128); v.parent = g; Z = .118; en = lambda z: aden(z) - .00006; hi = Mat('hielo'); hi.p((1, 1, 1), .04, Transmission_Weight=1., IOR=1.31); hi.relieve(hi.ruido(110, 4), .35, .002)
    li = torno('cola', [(0, .0117), (.0235, .0122)] + [(en(z), z) for z in (.0165, .05, .1, Z)] + [(0, Z)], liquido('cola', (.50, .15, .035), 62), 128); li.parent = g
    for x, y, z, a in ((-.010, .008, .098, .3), (.012, -.006, .106, 1.1), (-.006, -.012, .121, .7), (.010, .012, .126, 2.), (.002, .002, .072, .2), (-.012, .004, .134, 1.5)):
        h = bisel(cajas('hielo', [(0, 0, 0, .023, .023, .021)], hi.m), .0032, 4); h.location = (x, y, z); h.rotation_euler = (a * .5, a * .3, a); h.parent = g
    li2 = Mat('limon'); li2.p((.86, .72, .06), .45, Subsurface_Weight=.4, Subsurface_Scale=.003); c = li2.n('ShaderNodeTexCoord'); s = li2.n('ShaderNodeSeparateXYZ'); li2.u(c.outputs['Object'], s.inputs[0]); X, Y = s.outputs[0], s.outputs[1]
    rr = li2.cuenta('SQRT', li2.cuenta('ADD', li2.cuenta('MULTIPLY', X, X), li2.cuenta('MULTIPLY', Y, Y))); an = li2.cuenta('ABSOLUTE', li2.cuenta('SINE', li2.cuenta('MULTIPLY', li2.cuenta('ARCTAN2', Y, X), 4.5))); gajo = li2.cuenta('MULTIPLY', li2.cuenta('GREATER_THAN', li2.cuenta('MULTIPLY', an, rr), .0011), li2.cuenta('LESS_THAN', rr, .0212)); cas = li2.cuenta('GREATER_THAN', rr, .0242); co = li2.mezcla(gajo, (.88, .87, .62), (.80, .76, .16)); li2.u(li2.mezcla(cas, co, (.80, .68, .02)), li2.b.inputs['Base Color'])
    r = bisel(torno('rodaja', [(0, -.002), (.0255, -.002), (.0262, 0), (.0255, .002), (0, .002)], li2.m, 72), .0004); r.location = (.026, -.013, .148); r.rotation_euler = (math.radians(84), 0, math.radians(22)); r.parent = g
    gotas(g, fuera, .012, H - .01, 1500, 9); return g, burbujas(g, en, .014, Z - .002, 200, semilla=2)
def picada(p=(0, 0, 0)):
    """tabla con salame, queso, aceitunas y pan"""
    g = D.objects.new('picada', None); pone(g); g.location = p; R = random.Random(21); ma = madera('tabla', (.30, .15, .06), (.46, .26, .115), 9.); t = bisel(torno('tabla', [(0, 0), (.150, 0), (.155, .003), (.155, .015), (.151, .019), (0, .019)], ma, 128), .0015); t.parent = g; Z = .019
    sa = Mat('salame'); sa.p((.4, .06, .04), .5, Subsurface_Weight=.2, Subsurface_Scale=.002, Coat_Weight=.12, Coat_Roughness=.35); c = sa.n('ShaderNodeTexCoord'); inf = sa.n('ShaderNodeObjectInfo'); vo = sa.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 270; mp = sa.n('ShaderNodeVectorMath', operation='ADD'); sa.u(c.outputs['Object'], mp.inputs[0]); sa.u(inf.outputs['Location'], mp.inputs[1]); no = sa.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 260; sa.u(mp.outputs[0], no.inputs['Vector']); su = sa.n('ShaderNodeVectorMath', operation='SCALE'); su.inputs[3].default_value = .004; sa.u(no.outputs[1], su.inputs[0]); ad = sa.n('ShaderNodeVectorMath', operation='ADD'); sa.u(mp.outputs[0], ad.inputs[0]); sa.u(su.outputs[0], ad.inputs[1]); sa.u(ad.outputs[0], vo.inputs['Vector'])
    gr = sa.rampa(vo.outputs[0], (.20, 1.), (.31, 0.)); s = sa.n('ShaderNodeSeparateXYZ'); sa.u(c.outputs['Object'], s.inputs[0]); rr = sa.cuenta('SQRT', sa.cuenta('ADD', sa.cuenta('MULTIPLY', s.outputs[0], s.outputs[0]), sa.cuenta('MULTIPLY', s.outputs[1], s.outputs[1]))); sa.u(sa.mezcla(sa.cuenta('GREATER_THAN', rr, .0226), sa.mezcla(gr, (.21, .018, .014), (.55, .32, .25)), (.42, .33, .26)), sa.b.inputs['Base Color']); sa.relieve(vo.outputs[0], .25, .0005)
    fe = malla_feta(sa.m)
    for i in range(17): a = math.radians(196 + i * 8.6); q = .108; o = obj('feta', fe, (q * math.cos(a), q * math.sin(a), Z + .0085), (0, math.radians(24), a + math.pi / 2 + .2)); o.parent = g; o.rotation_euler = Euler((math.radians(-23 + R.uniform(-4, 4)), R.uniform(-.06, .06), a), 'XYZ')
    for i in range(12): a = math.radians(205 + i * 9.6); q = .074; o = obj('feta', fe, (q * math.cos(a), q * math.sin(a), Z + .0085), Euler((math.radians(-24 + R.uniform(-4, 4)), R.uniform(-.06, .06), a), 'XYZ')); o.parent = g
    qu = Mat('queso'); qu.p((.86, .66, .27), .42, Subsurface_Weight=.7, Subsurface_Scale=.006); qu.b.inputs['Subsurface Radius'].default_value = (1., .7, .3); qu.relieve(qu.ruido(170, 5), .22, .0012); pq = []
    for _ in range(900):
        if len(pq) >= 26: break
        x, y = R.uniform(.0, .115), R.uniform(-.02, .115); cap = len([1 for q in pq if math.hypot(q[0] - x, q[1] - y) < .0185])
        if math.hypot(x, y) > .125 or cap > 1 or (cap and R.random() < .9): continue
        pq.append((x, y)); k = bisel(cajas('cubo', [(0, 0, 0, .0175 * R.uniform(.9, 1.1), .0175 * R.uniform(.9, 1.1), .0165)], qu.m), .0011, 3); k.location = (x, y, Z + .0083 + .0155 * cap); k.rotation_euler = (R.uniform(-.25, .25) * (cap > 0), R.uniform(-.25, .25) * (cap > 0), R.uniform(0, 3)); k.parent = g
    cu = torno('cuenco', [(0, 0), (.026, 0), (.034, .006), (.041, .020), (.043, .031), (.0418, .0325), (.040, .031), (.037, .02), (.03, .008), (0, .005)], (lambda m: (m.p((.80, .79, .75), .16, Coat_Weight=.5, Coat_Roughness=.05), m.m)[1])(Mat('loza')), 96, 1); cu.location = (-.062, .066, Z); cu.parent = g
    ac = Mat('aceituna'); ac.p((.17, .19, .022), .2, Subsurface_Weight=.25, Subsurface_Scale=.004, Coat_Weight=.6, Coat_Roughness=.08); ac.u(ac.mezcla(ac.ruido(120, 5), (.11, .13, .012), (.27, .27, .045)), ac.b.inputs['Base Color']); om = torno('ac', [(.0022, -.0098), (.003, -.0102), (.0055, -.0092), (.0084, -.0045), (.009, 0), (.0084, .0045), (.0055, .0092), (.002, .0104), (0, .0104)], ac.m, 32, 1); om.hide_render = True
    for i in range(17):
        ca = 0 if i < 8 else 1 if i < 14 else 2; q = (.0245, .016, .006)[ca]; a = i * 2 * math.pi / (8, 6, 3)[ca] + ca; o = obj('ac', om.data, (-.062 + q * math.cos(a), .066 + q * math.sin(a), Z + .015 + .0125 * ca), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3))); o.parent = g
    return g
def malla_feta(m):
    R = random.Random(2); N = 56; bo = [.0238 * (1 + .018 * math.sin(3 * t + 1) + .012 * math.sin(7 * t)) for t in (2 * math.pi * i / N for i in range(N))]; v, f = [], []
    for h, e in ((-.0012, .985), (-.0007, 1), (.0007, 1), (.0012, .985)): v += [(e * bo[i] * math.cos(2 * math.pi * i / N), e * bo[i] * math.sin(2 * math.pi * i / N), h + .0011 * math.sin(2 * (2 * math.pi * i / N))) for i in range(N)]
    for j in range(3): f += [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for i in range(N)]
    v += [(0, 0, -.0012), (0, 0, .0012)]; a = len(v) - 2; f += [(a, (i + 1) % N, i) for i in range(N)] + [(a + 1, 3 * N + i, 3 * N + (i + 1) % N) for i in range(N)]; return malla('feta', v, f, m, True)

def madera(n, a, b, esc=1., rug=.42):
    m = Mat(n); m.p(a, rug, Coat_Weight=.35, Coat_Roughness=.22); c = m.n('ShaderNodeTexCoord'); mp = m.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (esc * 1.1, esc * 14, esc * 14); inf = m.n('ShaderNodeObjectInfo'); m.u(c.outputs['Object'], mp.inputs[0]); w = m.n('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 1.; w.inputs['Detail'].default_value = 9; w.inputs['Roughness'].default_value = .62; w.inputs['Distortion'].default_value = 1.3; m.u(mp.outputs[0], w.inputs['Vector'])
    mp2 = m.n('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (esc * 6, esc * 190, esc * 190); m.u(c.outputs['Object'], mp2.inputs[0]); f = m.n('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 1.; f.inputs['Detail'].default_value = 3; m.u(mp2.outputs[0], f.inputs['Vector'])
    k = m.mezcla(m.rampa(w.outputs[0], (.32, 0.), (.68, 1.)), a, b); m.u(m.mezcla(m.rampa(f.outputs[0], (.36, .55), (.55, 0.)), k, tuple(x * .28 for x in a)), m.b.inputs['Base Color']); m.relieve(f.outputs[0], .18, .0006); m.u(m.rampa(w.outputs[0], (.3, rug - .12), (.7, rug + .1)), m.b.inputs['Roughness']); return m.m
def barra(p=(9.4, 0, 0), largo=4.6):
    """barra de madera al costado de la cancha; la tapa queda a 1,08 m"""
    x, y, z = p; ma = madera('barra', (.13, .055, .022), (.30, .145, .062)); ne = pintado('chapa', (.02, .022, .026), .5)
    for i in range(5): t = bisel(cajas('tabla', [(0, 0, 0, largo, .118, .042)], ma), .004, 3); t.location = (x - .24 + .12 * i, y, 1.059); t.rotation_euler = (0, 0, math.pi / 2)
    for i in range(24): bisel(cajas('liston', [(x + .2, y - largo / 2 + largo * (i + .5) / 24, .52, .02, largo / 24 - .008, 1.03)], ne), .002)
    return 1.08
def banco(p=(0, 0, 0), largo=1.7, giro=0):
    g = D.objects.new('banco', None); pone(g); g.location = p; g.rotation_euler = (0, 0, giro); ma = madera('banco', (.24, .12, .05), (.42, .24, .11)); ne = pintado('hierro', (.015, .016, .018), .45)
    for i in range(4): t = bisel(cajas('tb', [(0, 0, 0, largo, .088, .028)], ma), .003, 2); t.location = (0, -.147 + .098 * i, .44); t.parent = g
    for s in (-1, 1): q = bisel(cajas('pata', [(s * largo * .4, -.16, .21, .04, .04, .42), (s * largo * .4, .16, .21, .04, .04, .42), (s * largo * .4, 0, .41, .04, .36, .03), (s * largo * .4, 0, .02, .04, .4, .03)], ne), .003); q.parent = g
    return g
