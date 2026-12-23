/* El escenario: fotos con profundidad. Cada foto trae un mapa de qué está cerca y qué lejos,
   y al mover el dedo o inclinar el celular la cámara se corre de verdad. Entre secciones hay tomas filmadas. */
const VS = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B,hA,hB,T;uniform vec4 cA,cB;uniform vec2 pA,pB;uniform float fA,fB,m,luz,tx;uniform mat3 H;
vec2 busca(sampler2D h,vec2 u,vec2 p,float f){float l=1.;vec2 q=u;for(int i=0;i<18;i++){q=u+p*(l-f);if(texture2D(h,clamp(q,.002,.998)).r>=l)break;l-=1./17.;}float b=texture2D(h,clamp(q,.002,.998)).r;vec2 r=u+p*(min(1.,max(l,b))-f);return clamp(r,.001,.999);}
vec3 vinilo(vec3 c,vec2 q){vec3 t=H*vec3(q,1.);vec2 w=t.xy/t.z;if(w.x<0.||w.x>1.||w.y<0.||w.y>1.||t.z<=0.)return c;float a=texture2D(T,w).a;float l=dot(c,vec3(.3,.6,.1));return mix(c,vec3(.80,.93,.16)*(.70+l*.75),a*tx);}
void main(){vec2 s=vec2(v.x,1.-v.y);vec2 qa=busca(hA,cA.xy+s*cA.zw,pA,fA);vec3 a=texture2D(A,qa).rgb;if(tx>0.)a=vinilo(a,qa);if(m>0.){vec2 qb=busca(hB,cB.xy+s*cB.zw,pB,fB);a=mix(a,texture2D(B,qb).rgb,m);}gl_FragColor=vec4(a*luz,1.);}`;
export const SOL = [[-1, 118], [4, 115.5], [12, 111], [22, 104.5], [35, 97], [48, 88], [62, 74], [78, 30], [78, 330], [64, 287], [50, 273], [36, 263], [24, 256.5], [14, 251], [7, 246.5], [2, 243]];
const PALETAS = [[.1697, .3221], [.3797, .3218], [.5924, .3216], [.8079, .3213]], BANDA = [[.3531, .4246], [.6057, .4223], [.6066, .5244], [.3533, .5276]];
/* foto, profundidad, punto que siempre se tiene que ver, cuánto se mueve y a qué profundidad queda quieta */
const TOMA = {
  inicio: { f: "inicio", h: "inicio", c: [.5, 0], arriba: 1, k: .015, q: .22 }, dia: { f: "dia17", h: "dia", r: 5 / 3, c: [.5, .52], k: .024, q: .35 }, falta: { f: "falta3", c: [.5, .47], k: .017, q: .62 },
  torneos: { f: "torneos", h: "torneos", c: [.47, .50], k: .027, q: .66 }, cuenta: { f: "cuenta", h: "cuenta", c: [.5, .52], k: .022, q: .62 },
  birra: { f: "birra", h: "birra", c: [.5, .52], k: .026, q: .46 }, gaseosa: { f: "gaseosa", h: "gaseosa", c: [.5, .52], k: .026, q: .46 }, picada: { f: "picada", h: "picada", c: [.5, .55], k: .026, q: .5 },
};
const VUELO = { reservar: "v-reservar", falta: "v-falta", torneos: "v-torneos", cuenta: "v-cuenta", bar: "v-bar" };
const muelle = (v, w) => ({ v, a: v, d: 0, w, paso(t) { const x = this.v - this.a, e = Math.exp(-this.w * t), y = (this.d + this.w * x) * t; this.v = this.a + (x + y) * e; this.d = (this.d - this.w * y) * e; } });
const suave = t => t * t * (3 - 2 * t), saver = navigator.connection?.saveData;

export function crear({ lienzo, peli, quieto, ruta = "img/" }) {
  const g = lienzo.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" }); if (!g) throw new Error("sin WebGL");
  const pr = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(pr, x); }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error("no arma el programa"); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, "a"); g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, n) => o[n] ||= g.getUniformLocation(pr, n) }); ["A", "B", "hA", "hB", "T"].forEach((n, i) => g.uniform1i(g.getUniformLocation(pr, n), i));
  const sube = (im, t = g.createTexture()) => { g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
  const cache = {}; const trae = n => cache[n] ||= (async () => { const im = new Image(); im.decoding = "async"; im.src = ruta + n + ".webp"; await im.decode(); return { t: sube(im), w: im.naturalWidth, h: im.naturalHeight }; })().catch(e => { delete cache[n]; throw e; });
  const cine = {}, listas = {}; const rollo = n => cine[n] ||= fetch(ruta + n + ".mp4").then(r => r.ok ? r.blob() : Promise.reject(new Error(n))).then(b => listas[n] = URL.createObjectURL(b)).catch(() => { delete cine[n]; return null; });
  let vis = { x: 0, y: 0, w: 390, h: 300 }, dpr = 1, act = null, sig = null, tm = 0, u = 0, dur = .5, zoom = 0, pide = 0, parado = true, tapado = false, ult = 0, sec = "", horaI = 17, jug = 3, plato = "birra", oyen = null, letras = null, letrasT = null, cola = [], desde = 0, vuela = false, luego = null, tope = 2.5, lentos = 0, vistos = 0;
  /* "vivo" es el vaivén de la cámara: a los segundos se queda quieta y deja de gastar batería */
  const px = muelle(0, 7), py = muelle(0, 7), ix = muelle(0, 5), vivo = muelle(0, 1.3);
  const cubre = (o, z = 1) => { // qué pedazo de la foto entra en la parte visible; con la cámara en movimiento se acerca apenas, así no asoma el borde
    const t = o.t, r = o.im.w / o.im.h; let w = vis.w, h = vis.h; if (t.arriba) { const H = vis.y + vis.h, e = Math.max(w, H * r) / z, a = e / r; return [.5 - w / e / 2, vis.y / a * z, w / e, h / a]; }
    const e = Math.max(w, h * r) * z * (1 + vivo.v * o.t.k * 1.9), a = e / r, cw = w / e, ch = h / a, lim = (c, s) => Math.max(0, Math.min(1 - s, c - s / 2)); return [lim(t.c[0], cw), lim(t.c[1], ch), cw, ch];
  };
  const corr = o => { const k = o.t.k * (quieto ? 0 : 1), s = vivo.v; return [(px.v + ix.v + Math.sin(tm * .42) * .42 * s) * k, (py.v + Math.cos(tm * .33) * .26 * s) * k]; };
  function banda() { // de la foto de la paleta al nombre: transformación de perspectiva
    const [p0, p1, p2, p3] = BANDA, dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1], de = dx1 * dy2 - dx2 * dy1, G = (dx3 * dy2 - dx2 * dy3) / de, K = (dx1 * dy3 - dx3 * dy1) / de;
    const a = p1[0] - p0[0] + G * p1[0], b = p3[0] - p0[0] + K * p3[0], c = p0[0], d = p1[1] - p0[1] + G * p1[1], e = p3[1] - p0[1] + K * p3[1], f = p0[1], M = [a, b, c, d, e, f, G, K, 1], D = a * (e - f * K) - b * (d - f * G) + c * (d * K - e * G);
    const i = [e - f * K, c * K - b, b * f - c * e, f * G - d, a - c * G, c * d - a * f, d * K - e * G, b * G - a * K, a * e - b * d].map(x => x / D); return new Float32Array([i[0], i[3], i[6], i[1], i[4], i[7], i[2], i[5], i[8]]);
  }
  g.uniformMatrix3fv(U.H, false, banda());
  function dibuja() {
    if (!act) return; const pone = (o, i, c, p, f, z) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, o.im.t); g.activeTexture(g.TEXTURE2 + i); g.bindTexture(g.TEXTURE_2D, o.ho.t); g.uniform4fv(U[c], cubre(o, z)); g.uniform2fv(U[p], corr(o)); g.uniform1f(U[f], o.t.q); };
    const e = sig ? suave(Math.min(1, u)) : 0; pone(act, 0, "cA", "pA", "fA", sig && zoom ? 1 + e * .22 : 1); pone(sig || act, 1, "cB", "pB", "fB", sig && zoom ? 1.14 - .14 * (1 - (1 - Math.min(1, u)) ** 3) : 1); g.uniform1f(U.m, e); g.uniform1f(U.luz, 1);
    const con = act.t === TOMA.cuenta && letras; if (con) { g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, letrasT); } g.uniform1f(U.tx, con ? .94 : 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  function cuadro(t) {
    pide = 0; const real = t - ult, dt = Math.min(.05, real / 1000 || .016); ult = t;
    /* si el celular no llega a tiempo, baja la definición antes que perder fluidez */
    if (real > 0 && real < 200) { vistos++; if (real > 24) lentos++; if (vistos === 40) { if (lentos > 16 && tope > 1) { tope = tope > 1.6 ? 1.6 : 1; talla(); } vistos = lentos = 0; } }
    tm += dt; vivo.a = tm - desde < 7 ? 1 : 0; for (const m of [px, py, ix, vivo]) m.paso(dt);
    if (sig) { u += dt / dur; if (u >= 1) { act = sig; sig = null; const s = cola.shift(); s ? va(...s) : 0; } }
    dibuja(); oyen?.(); const calmo = tm - desde > 7 && [px, py, ix, vivo].every(m => Math.abs(m.v - m.a) < .003 && Math.abs(m.d) < .003); if (!parado && !tapado && (sig || !quieto && !calmo)) pide = requestAnimationFrame(cuadro);
  }
  function talla() { dpr = Math.min(tope, devicePixelRatio || 1); const w = Math.round(vis.w * dpr), h = Math.round(vis.h * dpr); if (lienzo.width === w && lienzo.height === h) return false; lienzo.width = w; lienzo.height = h; g.viewport(0, 0, w, h); dibuja(); return true; }
  const mueve = igual => { if (!igual) desde = tm; if (!pide && !tapado && !parado) { ult = performance.now(); pide = requestAnimationFrame(cuadro); } };
  function va(o, d = .5, z = 0) { if (!act || quieto && !act) { act = o; mueve(); return dibuja(); } if (sig) { act = sig; } sig = o; u = 0; dur = quieto ? .22 : d; zoom = quieto ? 0 : z; mueve(); }
  const arma = async (n, foto) => { const t = TOMA[n], [im, ho] = await Promise.all([trae(foto || t.f), trae((t.h || foto || t.f) + "-hondo")]); return { t, im, ho, n: foto || t.f }; };
  /* qué foto corresponde ahora */
  const cual = () => sec === "reservar" ? ["dia", "dia" + String(horaI).padStart(2, "0")] : sec === "falta" ? ["falta", "falta" + jug] : sec === "bar" ? [plato] : [sec === "torneos" || sec === "cuenta" ? sec : "inicio"];
  let turno = 0;
  /* la filmación se recorta igual que la foto, así el paso de una a otra no salta */
  const encuadra = ({ c, r = 1.25 }) => { const e = Math.max(vis.w, vis.h * r), w = vis.w / e, h = vis.h / (e / r), p = (c, s) => s > .999 ? 50 : Math.max(0, Math.min(1 - s, c - s / 2)) / (1 - s) * 100; return p(c[0], w).toFixed(2) + "% " + p(c[1], h).toFixed(2) + "%"; };
  /* dónde cae el primer cuadro de cada vuelo sobre la foto del inicio: ancho, izquierda y arriba, en anchos de foto */
  const SALE = [1.059, -.055, .258], SALE_R = [1.064, -.058, .361]; let sale = null;
  function despega(n) { // el vuelo arranca justo encima de la foto y enseguida toma su encuadre; si no, el cartel se ve doble
    sale?.cancel(); sale = null; if (act?.t !== TOMA.inicio) return; const [x, y, w, h] = cubre(act), E = vis.w / w, A = vis.h / h, r = n === "v-reservar" ? 5 / 3 : 1.25, e = Math.max(vis.w, vis.h * r), [px0, py0] = peli.style.objectPosition.split(" ").map(q => parseFloat(q) / 100), [k, dx, dy] = n === "v-reservar" ? SALE_R : SALE;
    const s0 = k * E / e, s = Math.max(1, s0), tx = Math.max(vis.w * (1 - s), Math.min(0, (dx - x) * E - s0 * (vis.w - e) * px0 + (s0 - s) * vis.w / 2)), ty = dy * E - y * A - s0 * (vis.h - e / r) * py0 + (s0 - s) * vis.h * .15; /* nunca más angosto que la pantalla */ sale = peli.animate([{ transform: `translate(${tx}px,${ty}px) scale(${s})` }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(.45,0,.2,1)" });
  }
  async function pinta(d, z) { const yo = ++turno; cola = []; try { const o = await arma(...cual()); if (yo === turno && (sig || act)?.n !== o.n) va(o, d, z); } catch { /* sin señal: queda la foto anterior */ } }
  /* pasa una toma filmada por encima; abajo ya espera la foto con el mismo encuadre */
  const caja = arriba => Object.assign(peli.style, { left: vis.x + "px", width: vis.w + "px", top: (arriba ? 0 : vis.y) + "px", height: (arriba ? vis.y + vis.h : vis.h) + "px" });
  const corta = () => { vuela = false; luego = null; peli.pause(); peli.onended = null; peli.classList.remove("on"); sale?.cancel(); };
  async function pasa(n, de = 0) {
    const yo = ++turno, [t] = cual(); cola = []; if (quieto || tapado || !listas[n]) { if (!quieto) rollo(n); return pinta(.5, 1); }
    vuela = true; const listo = arma(...cual()).catch(() => null), fin = () => { vuela = false; peli.classList.remove("on"); const l = luego; luego = null; if (l) hora(...l); };
    caja(TOMA[t].arriba); peli.style.objectPosition = TOMA[t].arriba ? "50% 0" : encuadra(TOMA[t]); if (peli.src !== listas[n]) peli.src = listas[n]; if (de) peli.currentTime = de;
    peli.onended = async () => { const o = await listo; if (yo !== turno) return; if (o) { sig = null; act = o; vivo.v = vivo.d = 0; dibuja(); mueve(); } requestAnimationFrame(fin); };
    try { if (!de) peli.currentTime = 0; await peli.play(); if (yo === turno) { despega(n); peli.classList.add("on"); } } catch { if (yo === turno) { fin(); pinta(.5, 1); } }
  }
  const cualSol = (e, a) => { if (e <= -9) return 17; if (e <= -3.5) return 16; let i = 0, m = 1e9; SOL.forEach(([x, y], k) => { const d = Math.abs(x - e) + ((y > 180) !== (a > 180) ? 60 : 0); if (d < m) { m = d; i = k; } }); return i; };
  /* la luz de la hora elegida: el sol se corre de una foto a la otra, como en cámara rápida */
  function hora(e, a) {
    if (vuela) { luego = [e, a]; return; } const i = cualSol(e, a); if (i === horaI) return; const de = horaI; horaI = i; if (sec !== "reservar") return;
    const yo = ++turno, p = i > de ? 1 : -1, l = [], n = k => "dia" + String(k).padStart(2, "0"); for (let k = de + p; k !== i; k += p) l.push(k); const paso = l.length > 5 ? 2 : 1; cola = [];
    (async () => { try { const fin = await arma("dia", n(i)), medio = []; if (!quieto) for (const k of l.filter((_, q) => q % paso === 0)) if (cache[n(k)]) medio.push(await arma("dia", n(k))); if (yo !== turno) return; const t = [...medio, fin], d = Math.min(.42, .95 / t.length); cola = t.slice(1).map(o => [o, d]); va(t[0], d); } catch { } })();
  }
  return {
    get act() { return act; }, trae, rollo,
    async listo() { await pinta(0); if (!act) throw new Error("no llegó la foto"); },
    corre() { parado = false; mueve(); }, pausa(x) { tapado = x; if (!x) mueve(); },
    /* adelanta lo que se va a usar, sin apuro */
    adelanta() { if (saver) return; const l = quieto ? [] : Object.values(VUELO), f = ["dia17", "dia-hondo", "falta3", "falta3-hondo", "torneos", "torneos-hondo", "birra", "birra-hondo", "cuenta", "cuenta-hondo"]; (async () => { for (const x of f) await trae(x).catch(() => { }); for (const x of l) await rollo(x); })(); },
    /* antes de abrir el bar o de confirmar, se trae lo que va a hacer falta */
    prepara(...l) { if (!saver) for (const x of l) quieto || rollo(x); },
    ventana(v) { vis = { ...v, w: Math.max(80, v.w), h: Math.max(60, v.h) }; for (const q of [lienzo, peli]) if (q === lienzo || !vuela) Object.assign(q.style, { left: vis.x + "px", top: vis.y + "px", width: vis.w + "px", height: vis.h + "px" }); if (talla()) oyen?.(); },
    ver(n, luzN) {
      if (n === sec) return; const de = sec, [e, a] = luzN || [-20, 250]; sec = n; px.a = py.a = 0; corta();
      const v = de === "inicio" && VUELO[n], toma = v && listas[v] && !quieto && (n !== "bar" || plato === "birra") && (n !== "falta" || jug === 3);
      if (n === "reservar") horaI = toma ? 17 : cualSol(e, a); if (!de) return;
      n === "listo" ? pasa("entrada", 2.3) : toma ? pasa(v) : (v && !quieto && !saver && rollo(v), pinta(.5, 1)); if (toma && n === "reservar") hora(e, a);
    },
    hora,
    dias() { if (!saver) (async () => { for (const k of [4, 7, 9, 11, 13, 15, 16, 2, 5, 12, 14]) { await trae("dia" + String(k).padStart(2, "0")).catch(() => { }); } })(); },
    jugadores(n) { n = Math.max(1, Math.min(4, n)); if (n === jug) return; jug = n; if (sec === "falta") { corta(); pinta(.3); } },
    servir(x) { if (x === plato) return; plato = x; if (sec === "bar") { corta(); pasa("l-" + x); } },
    nombre(t) { letras = t || ""; if (!letras) return; const c = document.createElement("canvas"); c.width = 768; c.height = 176; const q = c.getContext("2d"); let s = 168; const f = () => q.font = `${s}px "Tilt Warp",Arial`; f(); while (q.measureText(letras).width > 740 && s > 40) { s -= 6; f(); } q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#fff"; q.fillText(letras, 384, 96); letrasT = sube(c, letrasT || undefined); mueve(); },
    girar(x, y, suelta) { px.w = py.w = suelta ? 5 : 14; px.a = suelta ? 0 : Math.max(-1.1, Math.min(1.1, x)); py.a = suelta ? 0 : Math.max(-.7, Math.min(.7, y)); mueve(); }, inclina(x) { if (Math.abs(x - ix.a) > .04) { ix.a = x; mueve(1); } },
    lugar(i) { const o = act; if (!o || o.t !== TOMA.falta) return null; const [x, y, w, h] = cubre(o), p = corr(o), f = .06; return [vis.x + (PALETAS[i][0] - x - p[0] * f) / w * vis.w, vis.y + (PALETAS[i][1] - y - p[1] * f) / h * vis.h]; },
    cadaCuadro(f) { oyen = f; }, get filmando() { return vuela; },
  };
}
