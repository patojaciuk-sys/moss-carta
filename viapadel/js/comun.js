/* Lo que comparten la web y el panel: hojas, mensajes y formularios. */
import { telWa } from "./logica.js?v=2";
export const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
export const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`, quieto = matchMedia("(prefers-reduced-motion:reduce)").matches, hoja = $("#hoja");
let cambio = () => { }; export const alHoja = f => { cambio = f; };

/* ---------- mensajes y hojas ---------- */
let ta; export function aviso(t, mal) { const a = $("#aviso"); a.textContent = t; a.classList.toggle("mal", !!mal); a.classList.add("on"); clearTimeout(ta); ta = setTimeout(() => a.classList.remove("on"), mal ? 5200 : 3400); }
export function abre(html) {
  hoja.innerHTML = html; if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: 1 }, ""); } hoja.scrollTop = 0; cambio();
}
/* el "atrás" del celular cierra la hoja en vez de sacar de la web */
let alCerrar = null; export function cierra() { return new Promise(r => { if (!hoja.open) return r(); if (history.state?.hoja) { alCerrar = r; history.back(); } else { hoja.close(); r(); } }); }
addEventListener("popstate", () => { if (hoja.open) hoja.close(); const f = alCerrar; alCerrar = null; f?.(); });
hoja.addEventListener("cancel", x => { x.preventDefault(); cierra(); }); hoja.addEventListener("close", () => cambio()); hoja.addEventListener("click", x => { if (x.target === hoja || x.target.closest(".x")) cierra(); });
export const cabeza = (t, p) => `<div class="hc"><div><h2 id="ht">${t}</h2>${p ? `<p>${p}</p>` : ""}</div><button class="x" type="button" aria-label="Cerrar">${ico("x")}</button></div>`;
export function revisa(f) {
  let mal = null; const pon = (n, t) => { const i = f.elements[n]; if (!i) return; i.parentNode.querySelector(".er")?.remove(); if (t) { i.setAttribute("aria-invalid", "true"); i.insertAdjacentHTML("afterend", `<span class="er">${t}</span>`); mal ||= i; } else i.removeAttribute("aria-invalid"); };
  for (const n of ["nombre", "otro"]) if (f.elements[n]) pon(n, f.elements[n].value.trim().length < 2 ? "Escribí un nombre" : "");
  if (f.elements.tel) pon("tel", telWa(f.elements.tel.value) || f.elements.tel.dataset.opcional && !f.elements.tel.value.trim() ? "" : "Escribilo con la característica, por ejemplo 3472 551234");
  mal?.focus(); return !mal;
}
export const formu = (f, hace) => { f.noValidate = true; f.addEventListener("submit", async x => { x.preventDefault(); if (!revisa(f)) return; try { await hace(f); } catch (er) { aviso(er.message, 1); } }); };
hoja.addEventListener("input", x => { const i = x.target; if (i.getAttribute?.("aria-invalid")) { i.removeAttribute("aria-invalid"); i.parentNode.querySelector(".er")?.remove(); } });
hoja.addEventListener("click", x => { const b = x.target.closest(".sg button"); if (!b) return; $$("button", b.parentNode).forEach(q => q.setAttribute("aria-checked", q === b)); b.parentNode.dataset.v = b.dataset.v; b.parentNode.dispatchEvent(new Event("elige")); });
export const sg = (n, ops, v, rot) => `<div class="sg" role="radiogroup" aria-label="${rot}" data-n="${n}" data-v="${v}">${ops.map(([a, t]) => `<button type="button" role="radio" aria-checked="${String(a) === String(v)}" data-v="${a}">${t}</button>`).join("")}</div>`;

/* ---------- toque en 3D: el botón se hunde hacia donde está el dedo ---------- */
export function hunde(TOCA) {
  let hund = null;
  document.addEventListener("pointerdown", x => { const b = x.target.closest(TOCA); if (!b || b.disabled) return; const r = b.getBoundingClientRect(), k = Math.min(1, 120 / r.width); b.style.setProperty("--ry", ((x.clientX - r.left) / r.width - .5) * 16 * k + "deg"); b.style.setProperty("--rx", (.5 - (x.clientY - r.top) / r.height) * 18 + "deg"); b.classList.add("hunde"); hund = b; });
  for (const n of ["pointerup", "pointercancel", "scroll"]) addEventListener(n, () => { hund?.classList.remove("hunde"); hund = null; }, { passive: true, capture: true });
}
