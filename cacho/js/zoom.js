// La página no se agranda. Las fotos sí: pellizco sobre la foto, un toque para abrirla o doble toque para acercar.
const MAX = 3.2, CURVA = "cubic-bezier(.23,1,.32,1)";
let caja, im, src = null, s = 1, x = 0, y = 0, base = null, g = null, tapT = 0, tapX = 0, tapY = 0, mudo = 0;
const F = "[data-z]", lim = (v, a, b) => Math.min(b, Math.max(a, v)), vw = () => innerWidth, vh = () => innerHeight;

for (const t of ["gesturestart", "gesturechange"]) addEventListener(t, e => e.preventDefault(), { passive: false });   // iPhone

function armar() {
  caja = document.createElement("dialog"); caja.id = "lupa"; caja.autofocus = true; caja.tabIndex = -1; caja.setAttribute("aria-label", "Foto ampliada");
  caja.innerHTML = `<img alt="" draggable="false"><button aria-label="Cerrar la foto"><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button><p>Pellizcá o tocá dos veces para acercar</p>`;
  document.body.append(caja); im = caja.firstChild;
  caja.querySelector("button").onclick = cerrar;
  caja.addEventListener("cancel", e => { e.preventDefault(); cerrar(); });
  // con mouse: doble clic, rueda y arrastre
  caja.addEventListener("dblclick", e => { if (Date.now() > mudo) acercar(e.clientX, e.clientY); });
  caja.addEventListener("wheel", e => { e.preventDefault(); escalar(s * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); poner(); }, { passive: false });
  caja.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.target.closest("button")) return; g = { n: 1, x0: x, y0: y, mx: e.clientX, my: e.clientY, mouse: 1 }; });
  addEventListener("pointermove", e => { if (g && g.mouse && s > 1) { x = g.x0 + e.clientX - g.mx; y = g.y0 + e.clientY - g.my; topes(); poner(); } });
  addEventListener("pointerup", e => { if (!g || !g.mouse) return; const quieto = Math.hypot(e.clientX - g.mx, e.clientY - g.my) < 5; g = null; if (quieto && e.target === caja) cerrar(); });
}
function poner(ms) { im.style.transition = ms ? `transform ${ms}ms ${CURVA}` : "none"; im.style.transform = `translate(${x}px,${y}px) scale(${s})`; caja.classList.toggle("cerca", s > 1.02); }
function topes() { const a = Math.max(0, (base.w * s - vw()) / 2), b = Math.max(0, (base.h * s - vh()) / 2); x = lim(x, -a, a); y = lim(y, -b, b); }
function escalar(n, px, py) { n = lim(n, 1, MAX); const cx = px - vw() / 2, cy = py - vh() / 2; x = cx - (cx - x) * n / s; y = cy - (cy - y) * n / s; s = n; topes(); }
function acercar(px, py) { if (s > 1.05) { s = 1; x = y = 0; } else escalar(2.4, px, py); poner(280); }
// arranca justo donde la foto está en la página, para que no pegue un salto
function desde(el) {
  const r = el.getBoundingClientRect(), w = im.naturalWidth, h = im.naturalHeight, c = Math.max(r.width / w, r.height / h), p = getComputedStyle(el).objectPosition.split(" ").map(v => parseFloat(v) / 100);
  s = c / base.k; x = r.left + (r.width - w * c) * p[0] + w * c / 2 - vw() / 2; y = r.top + (r.height - h * c) * p[1] + h * c / 2 - vh() / 2;
}
function abrir(el, conDedos) {
  if (!el || !el.complete || !el.naturalWidth) return false;
  if (!caja) armar(); src = el; im.src = el.currentSrc || el.src; im.alt = el.alt; im.style.borderRadius = el.closest(".carita") ? "50%" : ""; medir(el); desde(el);
  caja.classList.remove("chau"); caja.showModal(); history.pushState({ lupa: 1 }, ""); poner();
  if (!conDedos) { im.getBoundingClientRect(); s = 1; x = y = 0; poner(320); }
  return true;
}
// la foto ya está cargada en la página: se usan sus medidas aunque la copia todavía no haya pintado
function medir(el) { const w = el.naturalWidth, h = el.naturalHeight, k = Math.min(vw() / w, vh() / h); base = { w: w * k, h: h * k, k }; im.style.width = base.w + "px"; im.style.height = base.h + "px"; Object.defineProperty(im, "naturalWidth", { value: w, configurable: true }); Object.defineProperty(im, "naturalHeight", { value: h, configurable: true }); }
function cerrar() { if (!caja || !caja.open) return; if (history.state && history.state.lupa) history.back(); else fin(); }
function fin() { if (!caja || !caja.open) return; g = null; caja.classList.add("chau"); setTimeout(() => { caja.close(); src = null; }, 150); }
addEventListener("popstate", e => { if (caja && caja.open) { e.stopImmediatePropagation(); fin(); } });
addEventListener("resize", () => { if (caja && caja.open && src) { medir(src); s = 1; x = y = 0; poner(); } });

// pasar de foto dentro de la misma tira
function vecina(d) {
  const t = src && src.closest(".pista"); if (!t) return false; const l = [...t.children], n = l[l.indexOf(src) + d]; if (!n) return false;
  n.loading = "eager"; const va = () => { src = n; im.src = n.currentSrc || n.src; im.alt = n.alt; medir(n); s = 1; y = 0; x = d * vw(); poner(); im.getBoundingClientRect(); x = 0; poner(260); };
  t.scrollTo({ left: l.indexOf(n) * t.clientWidth, behavior: "instant" }); n.complete && n.naturalWidth ? va() : n.decode().then(va, () => {}); return true;
}

const dos = t => { const a = t[0], b = t[1]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
function tomar(t) { if (t.length > 1) { const m = dos(t); g = { n: 2, s0: s, x0: x, y0: y, m }; } else g = { n: 1, x0: x, y0: y, mx: t[0].clientX, my: t[0].clientY, t0: Date.now(), libre: s <= 1.02 }; }
addEventListener("touchstart", e => {
  const ab = caja && caja.open;
  if (!ab) { if (e.touches.length !== 2) return; const f = e.target.closest && e.target.closest(F); if (!f) return; e.preventDefault(); if (!abrir(f, 1)) return; }
  else if (e.target.closest && e.target.closest("#lupa button")) return; else e.preventDefault();
  tomar(e.touches);
}, { passive: false, capture: true });
addEventListener("touchmove", e => {
  if (!g || g.mouse || !caja || !caja.open) return; if (e.cancelable) e.preventDefault(); const t = e.touches;
  if (g.n === 2 && t.length > 1) { const m = dos(t), n = lim(g.s0 * m.d / g.m.d, .7, MAX * 1.15), ax = g.m.x - vw() / 2, ay = g.m.y - vh() / 2; x = m.x - vw() / 2 - (ax - g.x0) * n / g.s0; y = m.y - vh() / 2 - (ay - g.y0) * n / g.s0; s = n; poner(); }
  else if (g.n === 1) { const dx = t[0].clientX - g.mx, dy = t[0].clientY - g.my; if (g.libre) { if (!g.eje && Math.hypot(dx, dy) > 8) g.eje = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; x = g.eje === "x" ? dx : 0; y = g.eje === "y" ? dy : 0; } else { x = g.x0 + dx; y = g.y0 + dy; } poner(); }
}, { passive: false, capture: true });
function soltar(e) {
  if (!g || g.mouse || !caja || !caja.open) return; const t = e.changedTouches[0], q = g;
  if (e.touches.length) { tomar(e.touches); return; }
  g = null; mudo = Date.now() + 600;
  if (q.n === 1) {
    const dx = t.clientX - q.mx, dy = t.clientY - q.my, ms = Date.now() - q.t0;
    if (Math.hypot(dx, dy) < 9 && ms < 300) {
      if (Date.now() - tapT < 320 && Math.hypot(t.clientX - tapX, t.clientY - tapY) < 40) { tapT = 0; return acercar(t.clientX, t.clientY); }
      tapT = Date.now(); tapX = t.clientX; tapY = t.clientY; if (e.target === caja) return cerrar();
    } else if (q.libre && q.eje === "y" && Math.abs(dy) > 90) return cerrar();
    else if (q.libre && q.eje === "x" && Math.abs(dx) > 60 && vecina(dx < 0 ? 1 : -1)) return;
  }
  if (s < 1.05) { s = 1; x = y = 0; } else { if (s > MAX) { const k = MAX / s; x *= k; y *= k; s = MAX; } topes(); }
  poner(260);
}
addEventListener("touchend", soltar, { passive: false, capture: true }); addEventListener("touchcancel", soltar, { capture: true });

addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-lupa]"); if (b) { const p = b.parentElement.querySelector(".pista"); return void abrir(p.children[Math.round(p.scrollLeft / p.clientWidth)]); }
  const f = e.target.closest && (e.target.closest(F) || (e.target.closest(".carita") || document.createElement("i")).querySelector(F)); if (f && !(caja && caja.open)) abrir(f);
});
