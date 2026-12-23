import * as L from "./logica.js?v=1";
import * as D from "./datos.js?v=1";
import { $, $$, ico, quieto, hoja, abre, cierra, aviso, cabeza, revisa, formu, sg, alHoja, hunde } from "./comun.js?v=1";
const { hora, nombreDia, enFrase, pesos, esc, CLUB } = L, compu = matchMedia("(min-width:900px)");
const panel = $("#panel"), cont = $("#cont"), lienzo = $("#escena"), luz = $("#luz"), SECC = ["inicio", "reservar", "falta", "torneos", "bar", "cuenta"];
let e3 = null, sec = "", dia = null, elegida = null, recien = null, quiereFalta = 0, cat = "cerveza", carro = {}, par = 0, lista = [];

const campos = () => { const y = D.yo(); return `<label class="cp">Tu nombre<input name="nombre" autocomplete="given-name" maxlength="30" value="${esc(y.nombre)}" required></label><label class="cp">Tu WhatsApp<input name="tel" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="3472 55 1234" maxlength="22" value="${esc(y.tel)}" required></label>`; };
const acepto = `<p class="chico">Al confirmar aceptás los <a href="legal.html">términos y la privacidad</a>.</p>`;
const guardaYo = f => D.cambiaYo(y => { y.nombre = f.elements.nombre.value.trim(); y.tel = f.elements.tel.value.trim(); });
alHoja(() => tapado()); hunde(".bt,.vivo,.dia,.cant button");

/* ---------- secciones ---------- */
const primerLibre = (s, n = 3) => { const o = []; for (let i = 0; i < 14 && o.length < n; i++) { const k = L.mas(L.hoy(), i); for (const m of L.libres(k, s)) if (o.length < n) o.push({ k, m }); } return o; };
const V = {
  inicio(s) {
    const h = L.libres(L.hoy(), s).length, p = primerLibre(s), f = L.partidos(s)[0], k = p[0]?.k, n = k ? L.libres(k, s).length : 0;
    const t = !k ? "Pronto abrimos más turnos" : h ? (h === 1 ? "Hoy queda un turno" : `Hoy quedan ${h}\u00a0turnos`) : k === L.mas(L.hoy(), 1) ? (n === 1 ? "Mañana queda un turno" : `Mañana hay ${n}\u00a0turnos libres`) : `${nombreDia(k)} hay lugar`;
    return `<h1 class="gira">${t}</h1>
      <div class="tres">${p.map(x => `<button data-k="${x.k}" data-m="${x.m}"><b class="num">${hora(x.m)}</b>${p.every(q => q.k === k) ? L.luzDe(x.k, x.m) : nombreDia(x.k, 1)}</button>`).join("")}</div>
      <button class="bt" data-ir="reservar">Reservar la cancha</button>
      ${f ? `<button class="vivo" data-ir="falta">${ico("falta")}<span><b>${f.faltan === 1 ? "Falta uno" : `Faltan ${f.faltan}`}</b> ${enFrase(f.k, f.m)}<br>${f.nivel}, ${f.rama.toLowerCase()}</span>${ico("ir")}</button>` : ""}
      <div class="lk"><a class="ln" href="${CLUB.mapa}" target="_blank" rel="noopener">${ico("mapa")}${CLUB.calle}</a><a class="ln" href="${L.wa(CLUB.tel)}" target="_blank" rel="noopener">${ico("msj")}WhatsApp</a><a class="ln" href="https://www.instagram.com/${CLUB.ig}/" target="_blank" rel="noopener">${ico("foto")}Instagram</a></div>
      <div class="lk f"><a class="ln" href="legal.html">Términos y privacidad</a><button class="ln" data-arre>Botón de arrepentimiento</button><button class="ln" data-baja>Botón de baja</button></div>`;
  },
  reservar(s) {
    if (recien) { const t = recien; return `<h1 class="gira">Listo, ${esc(t.nombre)}</h1><p><b>${L.diaLargo(t.k)}, de ${hora(t.m)} a ${hora(t.m + s.ajustes.dura)}.</b><br>${CLUB.calle}. ${t.faltan ? "Ya está publicado en Falta uno." : "Los esperamos."}</p>
      <div class="ok"><a class="bt" target="_blank" rel="noopener" href="${L.wa("", `Jugamos al pádel ${enFrase(t.k, t.m)} en Via Padel + Bar, ${CLUB.calle}. Son ${pesos(t.precio / 4)} cada uno.`)}">Avisarle al grupo</a><button class="bt li" data-ics="${t.id}">Guardarlo en el calendario</button><button class="bt li" data-ir="cuenta">Ver mis turnos</button></div>`; }
    if (!dia || dia < L.hoy()) dia = primerLibre(s, 1)[0]?.k || L.hoy();
    const l = L.libres(dia, s), cerr = L.cierra(dia, s), oc = new Set(L.delDia(dia, s).filter(t => !t.bloqueo).map(t => t.m)); if (elegida != null && !l.includes(elegida)) elegida = null;
    const ds = Array.from({ length: 14 }, (_, i) => { const k = L.mas(L.hoy(), i), n = L.libres(k, s).length, d = L.fecha(k); return `<button class="dia" role="radio" data-dia="${k}" aria-checked="${k === dia}" ${n ? "" : "disabled"}>${i ? L.D3[d.getDay()] : "Hoy"}<b class="num">${d.getDate()}</b>${n ? n + (n > 1 ? " libres" : " libre") : L.cierra(k, s) ? "Cerrado" : "Lleno"}</button>`; }).join("");
    const lug = L.lugares(s.ajustes), hs = lug.map(m => l.includes(m) ? `<button role="radio" class="num" data-hora="${m}" aria-checked="${m === elegida}">${hora(m)}</button>` : oc.has(m) && L.cuando({ k: dia, m }) > L.ahora() ? `<button class="oc num" data-espera="${m}" aria-label="${hora(m)} ocupado. Avisame si se libera"><s>${hora(m)}</s>Avisame</button>` : `<button class="oc pa num" disabled><s>${hora(m)}</s></button>`).join("") + "<span class=rel></span>".repeat((4 - lug.length % 4) % 4);
    return `<h1 class="gira">${quiereFalta ? "Elegí hora y publicalo" : "¿Cuándo juegan?"}</h1><div class="dias" role="radiogroup" aria-label="Día">${ds}</div>
      ${cerr || !l.length ? `<p class="vacio">${cerr ? "Ese día la cancha está cerrada." : "Ese día ya no quedan turnos."}</p>` : ""}
      <div class="horas" role="radiogroup" aria-label="Hora de inicio">${hs}<i id="pel" hidden></i></div>
      <div class="pie" ${elegida == null ? "hidden" : ""}><button class="bt" data-seguir><span id="res"></span></button></div>`;
  },
  falta(s) {
    lista = L.partidos(s); par = Math.min(par, Math.max(0, lista.length - 1)); const mios = D.yo().partidos;
    if (!lista.length) return `<h1 class="gira">Por ahora están todos completos</h1><p>Si a ustedes les falta alguien, publicalo y se suma el que quiera.</p><button class="bt n" data-publicar>Publicar mi partido</button>`;
    return `<h1 class="gira">Sumate a un partido</h1><div class="giro" tabindex="0" aria-label="Partidos a los que les falta gente">${lista.map((t, i) => `<article class="par"><div><h3>${t.faltan === 1 ? "Falta uno" : `Faltan ${t.faltan}`}</h3><p class="num">${L.cap(enFrase(t.k, t.m))}<br>${t.nivel}, ${t.rama.toLowerCase()}. ${pesos(t.precio / 4)} cada uno</p></div><div class="j">${t.jug.map(j => `<span><i></i>${esc(j)}</span>`).join("")}${`<span class="v"><i></i>Libre</span>`.repeat(t.faltan)}</div>${mios.includes(t.id) ? `<button class="bt li" data-ir="cuenta">Ya estás adentro</button>` : `<button class="bt" data-sumar="${i}">Me sumo</button>`}</article>`).join("")}</div><button class="bt li" data-publicar>Nos falta alguien a nosotros</button>`;
  },
  torneos(s) {
    const t = D.torneos(s), mios = D.yo().torneos;
    return `<h1 class="gira">Torneos</h1>${t.map(x => `<article class="tor"><div><h3>${esc(x.n)}</h3><p>${L.diaLargo(x.k)}. ${esc(x.cat)}<br>${pesos(x.precio)} la pareja</p></div><div><div class="cupo" aria-hidden="true" style="--n:${Math.min(8, x.cupo / 2)}">${Array.from({ length: x.cupo }, (_, i) => `<i${i < x.van ? "" : ' class="v"'}></i>`).join("")}</div><p>${x.van >= x.cupo ? "Está completo" : `Hay ${x.van} parejas, quedan ${x.cupo - x.van} lugares`}</p></div>${mios.includes(x.id) ? `<button class="bt li" data-ir="cuenta">Ya están anotados</button>` : x.van >= x.cupo ? "" : `<button class="bt" data-anotar="${x.id}">Anotar una pareja</button>`}</article>`).join("") || `<p class="vacio">Todavía no hay torneos con fecha.</p>`}${s.ejemplo ? `<p class="chico" style="color:#d5dbf7">Los torneos de esta muestra son de ejemplo.</p>` : ""}`;
  },
  bar(s) {
    const c = L.CARTA.find(x => x.id === cat), n = Object.values(carro).reduce((a, b) => a + b, 0);
    return `<h1 class="gira">Pedí desde la cancha</h1>${sg("cat", L.CARTA.map(x => [x.id, x.n]), cat, "Qué querés")}<div>${c.l.map(([id, t, p]) => `<div class="it"><div><b>${t}</b><span class="num">${pesos(p)}</span></div><div class="cant">${carro[id] ? `<button class="me" data-q="${id}" aria-label="Sacar ${t}">${ico("menos")}</button><output class="num">${carro[id]}</output>` : ""}<button data-p="${id}" aria-label="Agregar ${t}">${ico("mas")}</button></div></div>`).join("")}</div>
      ${cat === "cerveza" ? `<p class="chico">Solo para mayores de 18.</p>` : ""}${s.ejemplo ? `<p class="chico">Carta y precios de ejemplo.</p>` : ""}${n ? `<div class="pie"><button class="bt n" data-pedir>Pedir ${n} ${n > 1 ? "cosas" : "cosa"}, ${pesos(total())}</button></div>` : ""}`;
  },
  cuenta(s) {
    const y = D.yo(), a = L.ahora(), T = s.turnos.filter(t => y.mis.includes(t.id) && L.cuando(t) > a - 54e5).sort((p, q) => L.cuando(p) - L.cuando(q)), P = L.partidos(s, 99).concat(diasAdelante(s)).filter((t, i, z) => y.partidos.includes(t.id) && z.findIndex(q => q.id === t.id) === i), I = s.inscriptos.filter(i => y.torneos.includes(i.torneo) && i.mio), O = s.pedidos.filter(p => y.pedidos.includes(p.id) && p.estado !== "entregado");
    const nada = !T.length && !P.length && !I.length && !O.length;
    return `<h1 class="gira">${y.nombre ? `Hola, ${esc(y.nombre)}` : "Ponele tu nombre a la paleta"}</h1>
      ${y.nombre ? "" : `<form class="ok" id="fyo">${campos()}<button class="bt">Guardar</button></form>`}
      ${T.map(t => `<article class="tu"><div><h3>${nombreDia(t.k)}, ${hora(t.m)}</h3><p>${L.cierra(t.k, s) ? "Ese día la cancha está cerrada. El club te escribe para darte otra hora." : `Terminan a las ${hora(t.m + (t.dura || s.ajustes.dura))}.`} ${t.faltan ? `Todavía falta${t.faltan > 1 ? "n " + t.faltan : " uno"}.` : "Están los cuatro."}</p></div><div class="acc"><a class="bt n" target="_blank" rel="noopener" href="${L.wa("", `Jugamos al pádel ${enFrase(t.k, t.m)} en Via Padel + Bar, ${CLUB.calle}.`)}">Compartir</a><button class="bt li" data-cancelar="${t.id}">Cancelar</button></div></article>`).join("")}
      ${P.map(t => `<article class="tu"><div><h3>${nombreDia(t.k)}, ${hora(t.m)}</h3><p>Te sumaste al partido de ${esc(t.jug[0])}.</p></div><button class="bt li" data-bajarme="${t.id}">Bajarme del partido</button></article>`).join("")}
      ${I.map(i => `<article class="tu"><div><h3>${esc(i.nt)}</h3><p>${esc(i.a)} y ${esc(i.b)}.</p></div><button class="bt li" data-desanotar="${i.id}">Sacar la inscripción</button></article>`).join("")}
      ${O.map(o => `<article class="tu"><div><h3>Pedido del bar</h3><p>${o.l.map(q => `${q.n} ${esc(q.t)}`).join(", ")}. ${o.estado === "listo" ? "Ya está listo." : "Lo están preparando."}</p></div></article>`).join("")}
      ${y.nombre && nada ? `<p class="vacio">Todavía no tenés turnos.</p>` : ""}${y.nombre ? `<button class="bt" data-ir="reservar">Reservar la cancha</button><div class="lk"><button class="ln" data-datos>Cambiar mis datos</button><button class="ln" data-baja>Borrar mis datos</button></div>` : ""}${L.OFICIAL ? "" : `<a class="bt li" href="panel.html">Ver el panel del dueño</a>`}`;
  },
};
const diasAdelante = s => Array.from({ length: 8 }, (_, i) => L.delDia(L.mas(L.hoy(), i), s)).flat().filter(t => !t.bloqueo && L.cuando(t) > L.ahora());
const total = () => L.CARTA.flatMap(c => c.l).reduce((a, [id, , p]) => a + (carro[id] || 0) * p, 0);

/* ---------- dibujar ---------- */
function pinta(cambio) {
  const s = D.leer(), antes = panel.offsetTop - scrollY, foco = !cambio && document.activeElement?.closest?.("#cont button") ? document.activeElement : null, busca = foco && Object.entries(foco.dataset)[0], x = $(".dias")?.scrollLeft, g = $(".giro")?.scrollLeft;
  cont.innerHTML = V[sec](s); panel.dataset.s = sec;
  if (cambio) {
    scrollTo(0, 0); cont.classList.remove("entra"); void cont.offsetWidth; cont.classList.add("entra"); const d = antes - panel.offsetTop;
    if (!quieto && !compu.matches && Math.abs(d) > 4 && !document.body.classList.contains("entrando")) panel.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.32,.72,0,1)" });
  } else { if (x != null && $(".dias")) $(".dias").scrollLeft = x; if (g != null && $(".giro")) $(".giro").scrollLeft = g; if (busca) $(`#cont [data-${busca[0]}="${CSS.escape(busca[1])}"]`)?.focus({ preventScroll: true }); }
  $$("[data-ir]").forEach(b => b.closest(".barra,.cab") && (b.dataset.ir === sec ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  $("#marca").hidden = sec !== "inicio"; $("#volver").hidden = sec === "inicio";
  if (sec === "reservar" && !recien) { const b = $(".dia[aria-checked=true]"); if (cambio && b) $(".dias").scrollLeft = b.offsetLeft - parseFloat(getComputedStyle($(".dias")).paddingLeft); resumen(s); rueda(null); }
  if (sec === "falta") enganchaGiro(cambio);
  if (sec === "cuenta" && $("#fyo")) formu($("#fyo"), f => { guardaYo(f); e3?.nombre(D.yo().nombre); pinta(1); });
  if (sec === "cuenta") $("#fyo [name=nombre]")?.addEventListener("input", x => e3?.nombre(x.target.value.trim().split(/\s+/)[0].slice(0, 12)));   /* el nombre aparece en la paleta mientras lo escribe */
  mide(); escena(s, cambio);
}
function ruta() { const h = location.hash.slice(1); const n = SECC.includes(h) ? h : "inicio"; if (n === sec) return; if (n !== "reservar") { recien = null; quiereFalta = 0; } sec = n; pinta(1); }
const ir = async n => { await cierra(); if (n === sec) { if (recien && n === "reservar") recien = null; pinta(1); return; } location.hash = n; };
addEventListener("hashchange", ruta);

/* lo que muestra la cancha en cada sección */
function escena(s = D.leer(), cambio) {
  if (!e3) return; let l = [-20, 250];
  if (sec === "reservar" && !recien) { const m = elegida ?? L.libres(dia, s)[0]; if (m != null) { const q = L.sol(dia, m + 15); l = [q.e, q.a]; } }
  if (sec === "falta" && lista[par]) { const t = lista[par], hay = Math.min(4, t.jug.length); e3.jugadores(hay); }
  if (cambio) e3.ver(recien && sec === "reservar" ? "listo" : sec, l); if (sec === "reservar" && !recien) { e3.hora(...l); if (cambio) e3.dias(); } if (cambio && sec === "bar") e3.prepara("l-birra", "l-gaseosa", "l-picada"); nombres();
}
const cart = [0, 1, 2, 3].map(() => { const d = document.createElement("div"); d.className = "nom"; d.hidden = true; $("#sobre").append(d); return d; });
function nombres() { const t = sec === "falta" && lista[par]; cart.forEach((d, i) => { d.hidden = !t; if (!t) return; const n = t.jug[i]; d.textContent = n || "Libre"; d.classList.toggle("libre", !n); }); }
function siguenNombres() { if (sec !== "falta" || !lista[par]) return; cart.forEach((d, i) => { const p = e3.filmando ? null : e3.lugar(i); d.style.opacity = p ? 1 : 0; if (p) d.style.transform = `translate(${p[0].toFixed(1)}px,${Math.max(vis.y + 32, p[1]).toFixed(1)}px) translate(-50%,-100%)`; }); }
function resumen(s = D.leer()) {
  const p = $(".pie"); if (!p) return; const m = elegida; p.hidden = m == null; luz.hidden = m == null; if (m == null) return;
  const q = L.luzDe(dia, m, s.ajustes.dura); $("#res").innerHTML = `Reservar ${enFrase(dia, m)}<small>${pesos(s.ajustes.precio)} la cancha, ${pesos(s.ajustes.precio / 4)} cada uno</small>`;
  luz.innerHTML = ico(q === "con luces" ? "foco" : q.endsWith("el sol") ? "baja" : "sol") + `A las ${hora(m)}, ${q}`;
}
/* la pelotita pica de una hora a la otra */
function rueda(desde) {
  const p = $("#pel"), b = $(".horas [aria-checked=true]"); if (!p) return; if (!b) { p.hidden = true; return; }
  p.hidden = false; const w = p.offsetWidth + 3, c = q => [q.offsetLeft + q.offsetWidth - w, q.offsetTop + 3], [x, y] = c(b); p.style.transform = `translate(${x}px,${y}px)`; if (!desde || quieto) return;
  const [a, z] = c(desde), alto = Math.min(z, y) - 26 - Math.abs(a - x) * .08, f = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; f.push({ transform: `translate(${a + (x - a) * t}px,${u * u * z + 2 * u * t * (2 * alto - (z + y) / 2) + t * t * y}px) rotate(${Math.sign(x - a || 1) * 400 * t - Math.sign(x - a || 1) * 400}deg)` }); }
  p.getAnimations().forEach(k => k.cancel()); p.animate(f, { duration: 340, easing: "linear" });
}
/* las tarjetas giran en 3D según qué tan lejos están del centro */
function enganchaGiro(cambio) {
  const g = $(".giro"); if (!g) return; const T = $$(".par", g); let pide = 0;
  const mira = () => { pide = 0; const c = g.scrollLeft + g.clientWidth / 2; let mej = 0, dm = 1e9; T.forEach((t, i) => { const d = (t.offsetLeft + t.offsetWidth / 2 - c) / g.clientWidth; if (Math.abs(d) < dm) { dm = Math.abs(d); mej = i; } if (!quieto) t.style.transform = `rotateY(${Math.max(-52, Math.min(52, d * -48)).toFixed(1)}deg) scale(${(1 - Math.min(.12, Math.abs(d) * .12)).toFixed(3)})`; }); if (mej !== par) { par = mej; escena(undefined); } };
  g.addEventListener("scroll", () => pide ||= requestAnimationFrame(mira), { passive: true }); if (cambio && par) g.scrollLeft = T[par].offsetLeft - (g.clientWidth - T[par].offsetWidth) / 2; mira();
}

/* ---------- acciones ---------- */
document.addEventListener("click", x => {
  const b = x.target.closest("button,[data-ir]"); if (!b) return; const d = b.dataset, s = D.leer();
  if (d.ir) return void ir(d.ir);
  if (b.id === "volver") return void ir("inicio");
  if (b.id === "marca") return entrada();
  if (d.k) { dia = d.k; elegida = +d.m; recien = null; return void ir("reservar"); }
  if (d.dia) { dia = d.dia; elegida = null; return pinta(); }
  if (d.hora) { const antes = $(".horas [aria-checked=true]"); elegida = +d.hora; $$(".horas [data-hora]").forEach(q => q.setAttribute("aria-checked", q === b)); resumen(s); rueda(antes); return escena(s); }
  if ("seguir" in d) return hojaReserva(s);
  if (d.espera) return hojaEspera(+d.espera);
  if ("publicar" in d) { quiereFalta = 1; recien = null; return void ir("reservar"); }
  if (d.sumar) return hojaSumar(lista[+d.sumar]);
  if (d.anotar) return hojaTorneo(d.anotar);
  if (d.p || d.q) { const id = d.p || d.q; carro[id] = Math.max(0, Math.min(20, (carro[id] || 0) + (d.p ? 1 : -1))); if (!carro[id]) delete carro[id]; return pinta(); }
  if ("pedir" in d) return hojaPedir();
  if (d.cancelar) return hojaCancelar(d.cancelar);
  if (d.bajarme) return bajarme(d.bajarme);
  if (d.desanotar) { D.cambia(q => { const i = q.inscriptos.find(z => z.id === d.desanotar); q.inscriptos = q.inscriptos.filter(z => z !== i); if (i) { D.aviso(q, "torneo", `${i.a} y ${i.b} se bajaron de ${i.nt}`); D.cambiaYo(y => y.torneos = y.torneos.filter(z => z !== i.torneo)); } }); aviso("Listo, los sacamos del torneo"); return pinta(); }
  if (d.ics) return calendario(s.turnos.find(t => t.id === d.ics), s);
  if ("datos" in d) { abre(`<form class="hoja">${cabeza("Tus datos")}${campos()}<button class="bt">Guardar</button></form>`); return formu($("form", hoja), async f => { guardaYo(f); await cierra(); e3?.nombre(D.yo().nombre); pinta(); aviso("Guardado"); }); }
  if ("arre" in d) return hojaArre(s); if ("baja" in d) return hojaBaja();
  if (b.parentNode.dataset.n === "cat") { cat = d.v; pinta(); e3?.servir(L.CARTA.find(c => c.id === cat).obj); }
});

function hojaReserva(s) {
  e3?.prepara("entrada");   // al confirmar se vuelve a prender el cartel
  const k = dia, m = elegida, q = quiereFalta ? 1 : 0;
  abre(`<form class="hoja">${cabeza(L.cap(enFrase(k, m)), `Hasta las ${hora(m + s.ajustes.dura)}. ${pesos(s.ajustes.precio)} la cancha${s.ejemplo ? " (precio de ejemplo)" : ""}.`)}${campos()}
    <div class="cp"><span>¿Cuántos les faltan?</span>${sg("faltan", [[0, "Ninguno"], [1, "Uno"], [2, "Dos"], [3, "Tres"]], q, "Cuántos les faltan")}</div>
    <div id="fx" ${q ? "" : "hidden"} class="hoja" style="padding:0;gap:10px"><div class="dos"><label class="cp">Nivel<select name="nivel">${L.NIVELES.map(n => `<option${n === "6ta" ? " selected" : ""}>${n}</option>`).join("")}</select></label><label class="cp">Quiénes<select name="rama">${L.RAMAS.map(n => `<option>${n}</option>`).join("")}</select></label></div><p class="chico">Se publica en Falta uno con tu nombre, sin tu número.</p></div>
    <button class="bt">Confirmar el turno</button>${acepto}</form>`);
  $(".sg", hoja).addEventListener("elige", x => $("#fx").hidden = x.target.dataset.v === "0");
  formu($("form", hoja), async f => {
    const faltan = +$(".sg", hoja).dataset.v, nombre = f.elements.nombre.value.trim(), id = L.codigo("VP");
    if (!L.libres(k, D.leer()).includes(m)) { await cierra(); elegida = null; pinta(); return aviso("Ese turno se acaba de ocupar. Elegí otro.", 1); }
    const jug = [nombre]; for (let i = 1; i < 4 - faltan; i++) jug.push("Invitado");
    const t = { id, k, m, nombre, tel: f.elements.tel.value.trim(), jug, faltan, nivel: f.elements.nivel.value, rama: f.elements.rama.value, precio: s.ajustes.precio, pago: null, dura: s.ajustes.dura, creado: Date.now() };
    D.cambia(q => { q.turnos.push(t); D.aviso(q, "turno", `${nombre} reservó ${enFrase(k, m)}${faltan ? `. Le falta${faltan > 1 ? "n " + faltan : " uno"}` : ""}`, id); }); guardaYo(f); D.cambiaYo(y => y.mis.push(id));
    recien = t; elegida = null; quiereFalta = 0; luz.hidden = true; await cierra(); pinta(1); e3?.nombre(nombre); navigator.vibrate?.([18, 60, 30]);
  });
}
function hojaEspera(m) {
  const k = dia; abre(`<form class="hoja">${cabeza("Te avisamos si se libera", L.cap(enFrase(k, m)))}${campos()}<button class="bt">Avisame</button>${acepto}</form>`);
  formu($("form", hoja), async f => { const n = f.elements.nombre.value.trim(); D.cambia(q => { q.espera.push({ id: L.codigo("E"), k, m, nombre: n, tel: f.elements.tel.value.trim() }); D.aviso(q, "espera", `${n} quiere ${enFrase(k, m)} si se libera`); }); guardaYo(f); await cierra(); aviso("Quedaste anotado"); });
}
function hojaSumar(t) {
  if (!t) return; abre(`<form class="hoja">${cabeza("Sumarte al partido", `${L.cap(enFrase(t.k, t.m))}, con ${esc(t.jug.filter(j => j !== "Invitado").join(", "))}. ${pesos(t.precio / 4)} tu parte.`)}${campos()}<button class="bt">Me sumo</button>${acepto}</form>`);
  formu($("form", hoja), async f => {
    const n = f.elements.nombre.value.trim();
    const ok = D.cambia(q => { const v = L.partidos(q, 99).find(z => z.id === t.id); if (!v) return false; if (t.ej) (q.sumados[t.id] ||= []).push(n); else { const r = q.turnos.find(z => z.id === t.id); r.jug.push(n); r.faltan--; } D.aviso(q, "falta", `${n} se sumó al partido de ${t.jug[0]}, ${enFrase(t.k, t.m)}`, t.id); return true; });
    if (!ok) { await cierra(); pinta(); return aviso("Ese partido se acaba de completar.", 1); }
    guardaYo(f); D.cambiaYo(y => y.partidos.push(t.id)); await cierra();
    /* aparece la paleta que faltaba antes de que la tarjeta se vaya */
    const q = { ...t, jug: t.jug.concat(n), faltan: t.faltan - 1 }; lista[par] = q; nombres(); e3?.jugadores(q.jug.length); e3?.nombre(n);
    aviso(q.faltan ? `Listo, ${n}. Todavía falta${q.faltan > 1 ? "n " + q.faltan : " uno"}` : `Listo, ${n}. Ya son cuatro`); setTimeout(() => { if (sec === "falta" && !hoja.open) pinta(); }, quieto ? 600 : 3600);
  });
}
function hojaTorneo(id) {
  const t = D.torneos(D.leer()).find(q => q.id === id); if (!t) return; abre(`<form class="hoja">${cabeza("Anotar una pareja", `${esc(t.n)}, ${esc(t.cat)}. ${L.diaLargo(t.k)}.`)}${campos()}<label class="cp">Tu compañero o compañera<input name="otro" maxlength="30" autocomplete="off" required></label><button class="bt">Anotarnos</button>${acepto}</form>`);
  formu($("form", hoja), async f => { const a = f.elements.nombre.value.trim(), b = f.elements.otro.value.trim(); D.cambia(q => { q.inscriptos.push({ id: L.codigo("T"), torneo: id, nt: t.n, a, b, tel: f.elements.tel.value.trim(), mio: 1 }); D.aviso(q, "torneo", `${a} y ${b} se anotaron en ${t.n}`); }); guardaYo(f); D.cambiaYo(y => y.torneos.push(id)); await cierra(); pinta(); aviso("Ya están anotados"); });
}
function hojaPedir() {
  const l = L.CARTA.flatMap(c => c.l).filter(([id]) => carro[id]).map(([id, t, p]) => ({ id, t, p, n: carro[id] })), y = D.yo();
  abre(`<form class="hoja">${cabeza("Tu pedido", l.map(q => `${q.n} ${q.t.toLowerCase()}`).join(", "))}<label class="cp">Tu nombre<input name="nombre" autocomplete="given-name" maxlength="30" value="${esc(y.nombre)}" required></label><div class="cp"><span>¿Dónde lo llevamos?</span>${sg("donde", [["la cancha", "Cancha"], ["una mesa", "Mesa"], ["la barra", "Lo busco"]], "la cancha", "Dónde lo llevamos")}</div><button class="bt">Pedir, ${pesos(total())}</button><p class="chico">Se paga en el bar.</p></form>`);
  formu($("form", hoja), async f => { const id = L.codigo("B"), n = f.elements.nombre.value.trim(), donde = $(".sg", hoja).dataset.v; D.cambia(q => { q.pedidos.unshift({ id, t: Date.now(), k: L.hoy(), nombre: n, donde, l, total: total(), estado: "nuevo", pago: null }); D.aviso(q, "bar", `${n} pidió para ${donde}: ${l.map(z => `${z.n} ${z.t.toLowerCase()}`).join(", ")}`, id); }); D.cambiaYo(q => { q.nombre ||= n; q.pedidos.push(id); }); carro = {}; await cierra(); pinta(); aviso(`Marchando, ${n}`); });
}
function cancela(id) { D.cambia(q => { const t = q.turnos.find(z => z.id === id); if (!t) return; q.turnos = q.turnos.filter(z => z !== t); D.aviso(q, "cancelo", `${t.nombre} canceló ${enFrase(t.k, t.m)}`); q.espera.filter(z => z.k === t.k && z.m === t.m).forEach(z => D.aviso(q, "espera", `Se liberó ${enFrase(t.k, t.m)}. ${z.nombre} pidió que le avises`, z.id)); }); D.cambiaYo(y => y.mis = y.mis.filter(z => z !== id)); }
function hojaCancelar(id) { const t = D.leer().turnos.find(z => z.id === id); if (!t) return pinta(); abre(`<div class="hoja">${cabeza("¿Cancelás el turno?", L.cap(enFrase(t.k, t.m)))}<button class="bt n" id="si">Sí, cancelar</button><button class="bt li" id="no">No, lo dejo</button></div>`); $("#no").onclick = cierra; $("#si").onclick = async () => { try { cancela(id); } catch (er) { return aviso(er.message, 1); } await cierra(); pinta(); aviso("Turno cancelado"); }; }
function bajarme(id) { const n = D.yo().nombre; D.cambia(q => { if (q.sumados[id]) { const i = q.sumados[id].lastIndexOf(n); if (i >= 0) q.sumados[id].splice(i, 1); if (!q.sumados[id].length) delete q.sumados[id]; } else { const t = q.turnos.find(z => z.id === id), i = t ? t.jug.lastIndexOf(n) : -1; if (i > 0) { t.jug.splice(i, 1); t.faltan++; } } D.aviso(q, "falta", `${n} se bajó de un partido`, id); }); D.cambiaYo(y => y.partidos = y.partidos.filter(z => z !== id)); pinta(); aviso("Listo, te bajaste"); }
function hojaArre(s) {
  const y = D.yo(), T = s.turnos.filter(t => y.mis.includes(t.id) && L.cuando(t) > L.ahora());
  abre(`<div class="hoja">${cabeza("Botón de arrepentimiento", "Podés cancelar una reserva sin dar explicaciones y sin costo.")}${T.map(t => `<button class="bt li" data-cancelar="${t.id}">Cancelar ${enFrase(t.k, t.m)}</button>`).join("") || `<p class="vacio">En este celular no hay reservas para cancelar.</p>`}<a class="bt n" target="_blank" rel="noopener" href="${L.wa(CLUB.tel, "Hola, quiero cancelar una reserva.")}">Pedirlo por WhatsApp</a></div>`);
}
function hojaBaja() { abre(`<div class="hoja">${cabeza("Borrar tus datos", "Se borran tu nombre, tu número y tu lista de turnos de este celular. Los turnos que ya diste siguen reservados: si no van, cancelalos antes.")}<button class="bt n" id="si">Borrar mis datos</button><button class="bt li" id="no">Dejar todo como está</button></div>`); $("#no").onclick = cierra; $("#si").onclick = async () => { D.borraYo(); await cierra(); e3?.nombre(""); pinta(1); aviso("Datos borrados"); }; }
function calendario(t, s) {
  if (!t) return; const z = m => { const d = new Date(L.fecha(t.k).getTime()); const u = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + (m + 180) * 6e4; return new Date(u).toISOString().replace(/[-:]|\.\d+/g, ""); };
  const c = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Via Padel//ES", "BEGIN:VEVENT", "UID:" + t.id + "@viapadel", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART:" + z(t.m), "DTEND:" + z(t.m + s.ajustes.dura), "SUMMARY:Pádel en Via Padel + Bar", "LOCATION:" + CLUB.calle.replace(/,/g, "\\,") + "\\, Marcos Juárez", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([c], { type: "text/calendar" })); a.download = "padel.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
}

/* ---------- escenario ---------- */
let vis = { x: 0, y: 84, w: 390, h: 300 };
function mide() {
  const w = document.documentElement.clientWidth, h = innerHeight, cab = $(".cab").offsetHeight, top = compu.matches ? h : panel.offsetTop; vis = { x: 0, y: cab, w: compu.matches ? w - 460 : w, h: top - cab };
  luz.style.top = top - 52 + "px"; if (sec !== "reservar" || recien || elegida == null) luz.hidden = true; e3?.ventana(vis); foto(!e3);
}
const tapado = () => e3?.pausa(hoja.open || document.hidden || (!compu.matches && scrollY > vis.h - 30));
addEventListener("resize", () => mide()); addEventListener("scroll", tapado, { passive: true }); document.addEventListener("visibilitychange", tapado); new ResizeObserver(() => mide()).observe(panel);
let ar = null; const suelta = () => { ar = null; e3?.girar(0, 0, 1); };
lienzo.addEventListener("pointerdown", x => { ar = { x: x.clientX, y: x.clientY }; lienzo.setPointerCapture(x.pointerId); });
lienzo.addEventListener("pointermove", x => { if (ar) e3?.girar((x.clientX - ar.x) / vis.w * -3.4, (x.clientY - ar.y) / vis.h * -1.6); else if (x.pointerType === "mouse") e3?.girar((x.clientX / vis.w - .5) * -1.5, ((x.clientY - vis.y) / vis.h - .5) * -.8); });
for (const n of ["pointerup", "pointercancel", "pointerleave"]) lienzo.addEventListener(n, suelta);
/* al inclinar el celular la cámara acompaña (donde no pide permiso) */
if (!quieto && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") { let base = null; addEventListener("deviceorientation", x => { if (x.gamma == null) return; base = base == null ? x.gamma : base + (x.gamma - base) * .02; e3?.inclina(Math.max(-1.3, Math.min(1.3, (base - x.gamma) / 15))); }, { passive: true }); }

/* ---------- entrada filmada ---------- */
const E = $("#entrada"), pel = $("#pelicula"), CARTEL = 3.5; let entrando = document.body.classList.contains("entrando");
function entro() { if (!document.body.classList.contains("entrando")) return; entrando = false; document.body.classList.remove("entrando"); E.classList.add("sube"); try { sessionStorage.vpEntro = 1; } catch { } mide(); escena(); }
function saleE() { entro(); E.classList.add("fuera"); setTimeout(() => { if (!E.classList.contains("fuera")) return; E.hidden = true; E.classList.remove("fuera", "sube"); pel.pause(); }, 320); }
function rueda3(desde) {
  E.hidden = false; E.classList.remove("fuera", "sube"); pel.currentTime = desde; pel.ontimeupdate = () => { if (pel.currentTime >= CARTEL) entro(); }; pel.onended = saleE; let vio = 0; pel.onplaying = () => { vio = 1; E.classList.add("lista"); };
  const p = pel.play(); p?.catch(saleE); setTimeout(() => { if (!vio) saleE(); }, 3800);
}
function entrada() { if (quieto) return; scrollTo(0, 0); entrando = true; document.body.classList.add("entrando"); rueda3(0); }
E.addEventListener("click", saleE);
const foto = si => { const f = $("#foto"); f.hidden = !si; if (si) { const n = { reservar: "dia17", falta: "falta3", torneos: "torneos", bar: "birra", cuenta: "cuenta" }[sec] || "inicio", u = "img/" + n + ".webp"; if (f.getAttribute("src") !== u) f.src = u; Object.assign(f.style, { left: vis.x + "px", top: vis.y + "px", width: vis.w + "px", height: vis.h + "px" }); } lienzo.style.visibility = si ? "hidden" : ""; };
async function arranca() {
  if (entrando) rueda3(0);
  try {
    const m = await import("./escena.js?v=1"), q = m.crear({ lienzo, peli: $("#vuelo"), quieto }); mide(); q.ventana(vis); q.ver(sec); q.cadaCuadro(siguenNombres);
    await q.listo(); e3 = q; escena(); mide(); q.corre(); tapado(); lienzo.addEventListener("webglcontextlost", () => { e3 = null; foto(1); }); await Promise.race([document.fonts.load('40px "Tilt Warp"'), new Promise(r => setTimeout(r, 1500))]); q.nombre(D.yo().nombre); setTimeout(() => q.adelanta(), entrando ? 4200 : 900); window.__e3 = q;
  } catch (er) { console.warn("sin 3D:", er.message); e3 = null; mide(); }
}
if (L.OFICIAL) { $("#prop").remove(); document.body.classList.remove("prop-si"); }
D.alCambiar(() => { if (!hoja.open) pinta(); }); setInterval(() => { if (!document.hidden && !hoja.open && (sec === "inicio" || sec === "reservar" && !recien)) pinta(); }, 6e4);
if (SECC.includes(location.hash.slice(1)) && location.hash !== "#inicio" && entrando) { entrando = false; document.body.classList.remove("entrando"); E.hidden = true; }
ruta(); arranca();
