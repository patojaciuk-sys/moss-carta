/* El escenario: fotos de verdad con profundidad. Cada foto trae un mapa de qué está cerca y qué lejos,
   y al mover el dedo o inclinar el celular la cámara se corre de verdad. De una sección a otra, una foto se funde con la siguiente. */
const VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B,hA,hB;uniform vec4 cA,cB;uniform vec2 pA,pB;uniform float fA,fB,m,luz;
vec2 busca(sampler2D h,vec2 u,vec2 p,float f){float l=1.;vec2 q=u;for(int i=0;i<18;i++){q=u+p*(l-f);if(texture2D(h,clamp(q,.002,.998)).r>=l)break;l-=1./17.;}float b=texture2D(h,clamp(q,.002,.998)).r;vec2 r=u+p*(min(1.,max(l,b))-f);return clamp(r,.001,.999);}
void main(){vec2 s=vec2(v.x,1.-v.y);vec3 a=texture2D(A,busca(hA,cA.xy+s*cA.zw,pA,fA)).rgb;if(m>0.)a=mix(a,texture2D(B,busca(hB,cB.xy+s*cB.zw,pB,fB)).rgb,m);if(luz!=1.){vec3 n=dot(a,vec3(.3,.6,.1))*vec3(.09,.12,.2);a=mix(n,a,min(luz,1.))*max(luz,1.);}gl_FragColor=vec4(a,1.);}`;
/* punto que siempre se tiene que ver, cuánto se mueve y a qué profundidad queda quieta. La foto se llama igual que acá; quién la sacó está en legal.html */
const TOMA = {
  inicio: { c: [.46, .5], k: .022, q: .45 },
  "dia-sol": { c: [.42, .66], k: .02, q: .4 }, "dia-tarde": { c: [.52, .56], k: .022, q: .4 }, "dia-noche": { c: [.5, .52], k: .022, q: .4 },
  falta: { c: [.56, .46], k: .022, q: .6 }, torneos: { c: [.42, .62], k: .024, q: .5 }, cuenta: { c: [.52, .52], k: .022, q: .45 },
  birra: { c: [.56, .3], k: .024, q: .6 }, gaseosa: { c: [.42, .6], k: .024, q: .6 }, picada: { c: [.5, .52], k: .022, q: .5 },
};
/* las luces de la cancha al prenderse: parpadean dos veces y quedan. [segundos, cuánta luz] */
const LUCES = [[0, 0], [.16, 0], [.19, .65], [.25, .1], [.38, .12], [.41, .85], [.47, .28], [.6, .34], [.63, 1.14], [1.2, 1]];
const brillo = t => { for (let i = 1; i < LUCES.length; i++) if (t <= LUCES[i][0]) { const [a, x] = LUCES[i - 1], [b, y] = LUCES[i]; return x + (y - x) * (t - a) / (b - a); } return 1; };
const muelle = (v, w) => ({ v, a: v, d: 0, w, paso(t) { const x = this.v - this.a, e = Math.exp(-this.w * t), y = (this.d + this.w * x) * t; this.v = this.a + (x + y) * e; this.d = (this.d - this.w * y) * e; } });
const suave = t => t * t * (3 - 2 * t), saver = navigator.connection?.saveData;

export function crear({ lienzo, quieto, ruta = "fotos/" }) {
  const g = lienzo.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" }); if (!g) throw new Error("sin WebGL");
  const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(pr, x); }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error("no arma el programa"); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, n) => o[n] ||= g.getUniformLocation(pr, n) }); ["A", "B", "hA", "hB"].forEach((n, i) => g.uniform1i(g.getUniformLocation(pr, n), i));
  const sube = im => { const t = g.createTexture(); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
  const cache = {}, trae = n => cache[n] ||= (async () => { const im = new Image(); im.decoding = "async"; im.src = ruta + n + ".webp"; await im.decode(); return { t: sube(im), w: im.naturalWidth, h: im.naturalHeight }; })().catch(e => { delete cache[n]; throw e; });
  let vis = { x: 0, y: 0, w: 390, h: 300 }, mas = 0, alto = 0, dpr = 1, act = null, sig = null, tm = 0, u = 0, dur = .5, zoom = 0, pide = 0, parado = true, tapado = false, ult = 0, sec = "", luzI = "noche", plato = "birra", desde = 0, tope = 2.5, lentos = 0, vistos = 0, luz = 1, tl = -1, avisa = null;
  /* "vivo" es el vaivén de la cámara: a los segundos se queda quieta y deja de gastar batería */
  const px = muelle(0, 7), py = muelle(0, 7), ix = muelle(0, 5), vivo = muelle(0, 1.3);
  const cubre = (o, z = 1) => { // qué pedazo de la foto entra en la parte visible; con la cámara en movimiento se acerca apenas, así no asoma el borde
    const t = o.t, r = o.im.w / o.im.h, w = vis.w, h = vis.h, e = Math.max(w, h * r) * z * (1 + vivo.v * t.k * 1.9), a = e / r, cw = w / e, ch = h / a, lim = (c, s) => Math.max(0, Math.min(1 - s, c - s / 2)); return [lim(t.c[0], cw), lim(t.c[1], ch), cw, ch];
  };
  const corr = o => { const k = o.t.k * (quieto ? 0 : 1), s = vivo.v; return [(px.v + ix.v + Math.sin(tm * .42) * .42 * s) * k, (py.v + Math.cos(tm * .33) * .26 * s) * k]; };
  function dibuja() {
    if (!act) return; const pone = (o, i, c, p, f, z) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, o.im.t); g.activeTexture(g.TEXTURE2 + i); g.bindTexture(g.TEXTURE_2D, o.ho.t); const [x, y, w, h] = cubre(o, z); g.uniform4f(U[c], x, y, w, h * (vis.h + mas) / vis.h); g.uniform2fv(U[p], corr(o)); g.uniform1f(U[f], o.t.q); };
    const e = sig ? suave(Math.min(1, u)) : 0; pone(act, 0, "cA", "pA", "fA", sig && zoom ? 1 + e * .22 : 1); pone(sig || act, 1, "cB", "pB", "fB", sig && zoom ? 1.14 - .14 * (1 - (1 - Math.min(1, u)) ** 3) : 1); g.uniform1f(U.m, e); g.uniform1f(U.luz, luz);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  function cuadro(t) {
    pide = 0; const real = t - ult, dt = Math.min(.05, real / 1000 || .016); ult = t;
    /* si el celular no llega a tiempo, baja la definición antes que perder fluidez */
    if (real > 0 && real < 200) { vistos++; if (real > 24) lentos++; if (vistos === 40) { if (lentos > 16 && tope > 1) { tope = tope > 1.6 ? 1.6 : 1; talla(); } vistos = lentos = 0; } }
    tm += dt; vivo.a = tm - desde < 7 ? 1 : 0; for (const m of [px, py, ix, vivo]) m.paso(dt);
    if (sig) { u += dt / dur; if (u >= 1) { act = sig; sig = null; } }
    if (tl >= 0) { tl += Math.min(.2, real / 1000 || .016); luz = brillo(tl); if (tl >= 1.2) { tl = -1; luz = 1; avisa?.(); avisa = null; } }
    dibuja(); const calmo = tm - desde > 7 && [px, py, ix, vivo].every(m => Math.abs(m.v - m.a) < .003 && Math.abs(m.d) < .003); if (!parado && !tapado && (sig || tl >= 0 || !quieto && !calmo)) pide = requestAnimationFrame(cuadro);
  }
  function talla() { dpr = Math.min(tope, devicePixelRatio || 1); const w = Math.round(vis.w * dpr), h = Math.round((vis.h + mas) * dpr); if (lienzo.width === w && lienzo.height === h) return; lienzo.width = w; lienzo.height = h; g.viewport(0, 0, w, h); dibuja(); }
  /* en la entrada la foto sigue para abajo con el mismo encuadre que después: cuando sube la hoja, nada salta */
  function acomoda() { mas = 0; if (alto && act) { const [, y, , ch] = cubre(act); mas = Math.round(Math.max(0, Math.min(alto - vis.y - vis.h, vis.h / ch * (1 - y) - vis.h))); } Object.assign(lienzo.style, { left: vis.x + "px", top: vis.y + "px", width: vis.w + "px", height: vis.h + mas + "px" }); talla(); }
  const mueve = igual => { if (!igual) desde = tm; if (!pide && !tapado && !parado) { ult = performance.now(); pide = requestAnimationFrame(cuadro); } };
  function va(o, d = .5, z = 0) { if (!act || parado) { act = o; sig = null; return dibuja(); } if (sig) act = sig; sig = o; u = 0; dur = quieto ? .22 : d; zoom = quieto ? 0 : z; mueve(); }
  const arma = async n => { const [im, ho] = await Promise.all([trae(n), trae(n + "-hondo")]); return { t: TOMA[n], im, ho, n }; };
  /* qué foto corresponde ahora */
  const cual = () => sec === "reservar" ? "dia-" + luzI : sec === "bar" ? plato : TOMA[sec] ? sec : "inicio";
  let turno = 0; async function pinta(d, z) { const yo = ++turno; try { const o = await arma(cual()); if (yo === turno && (sig || act)?.n !== o.n) va(o, d, z); } catch { /* sin señal: queda la foto anterior */ } }
  /* de día, con el sol bajo o de noche, según la altura del sol a esa hora */
  const cualLuz = e => e < -3 ? "noche" : e < 21 ? "tarde" : "sol";
  const prende = () => quieto ? Promise.resolve() : new Promise(r => { avisa?.(); avisa = r; tl = 0; luz = 0; mueve(); });
  return {
    get act() { return act; }, trae,
    async listo() { await pinta(0); if (!act) throw new Error("no llegó la foto"); acomoda(); },
    corre() { parado = false; mueve(); }, pausa(x) { tapado = x; if (!x) mueve(); },
    /* adelanta lo que se va a usar, sin apuro */
    adelanta() { if (!saver) (async () => { for (const x of ["dia-noche", "falta", "torneos", "birra", "cuenta", "dia-tarde", "dia-sol"]) await arma(x).catch(() => { }); })(); },
    ventana(v) { vis = { ...v, w: Math.max(80, v.w), h: Math.max(60, v.h) }; alto = v.alto || 0; acomoda(); },
    ver(n, e = -20) {
      if (n === sec) return; const de = sec; sec = n; px.a = py.a = 0; if (n === "reservar") luzI = cualLuz(e); if (!de) return;
      if (n === "listo") { luz = quieto ? 1 : 0; pinta(.2).then(prende); } else pinta(.5, 1);   // turno pedido: se prenden las luces de la cancha
    },
    hora(e) { const i = cualLuz(e); if (i === luzI) return; luzI = i; if (sec === "reservar") pinta(.6); },
    servir(x) { if (x === plato) return; plato = x; if (sec === "bar") pinta(.55, 1); },
    apaga() { luz = 0; dibuja(); }, prende,
    girar(x, y, suelta) { px.w = py.w = suelta ? 5 : 14; px.a = suelta ? 0 : Math.max(-1.1, Math.min(1.1, x)); py.a = suelta ? 0 : Math.max(-.7, Math.min(.7, y)); mueve(); }, inclina(x) { if (Math.abs(x - ix.a) > .04) { ix.a = x; mueve(1); } },
  };
}
