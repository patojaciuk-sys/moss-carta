import * as L from "./logica.js?v=4";
import * as D from "./datos.js?v=4";
import * as T from "./torneos.js?v=4";
import { $, $$, ico, quieto, hoja, abre, cierra, aviso, cabeza, revisa, formu, sg, alHoja, hunde } from "./comun.js?v=4";
const { hora, nombreDia, enFrase, pesos, esc, CLUB } = L, compu = matchMedia("(min-width:900px),(min-width:600px) and (max-height:520px)");
const panel = $("#panel"), cartel = $(".nombre"), cont = $("#cont"), lienzo = $("#escena"), SECC = ["inicio", "reservar", "falta", "torneos", "bar", "cuenta"];
let e3 = null, sec = "", puesto = "", dia = null, elegida = null, recien = null, quiereFalta = 0, cat = "cerveza", carro = {}, lista = [];

const campos = () => { const y = D.yo(); return `<label class="cp">Tu nombre<input name="nombre" autocomplete="given-name" maxlength="30" value="${esc(y.nombre)}" required></label><label class="cp">Tu WhatsApp<input name="tel" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="3472 55 1234" maxlength="22" value="${esc(y.tel)}" required></label>`; };
const acepto = `<p class="chico">Al confirmar aceptás los <a href="legal.html">términos y la privacidad</a>.</p>`;
const guardaYo = f => D.cambiaYo(y => { y.nombre = f.elements.nombre.value.trim(); y.tel = f.elements.tel.value.trim(); });
alHoja(() => tapado()); hunde(".bt,.ln,.cant button");

/* "Agus, Pili y Sofi", o "Agus, Pili y uno más" */
const con = t => { const n = t.jug.filter(x => x !== "Invitado"), r = t.jug.length - n.length; return n.map(esc).concat(r ? [r > 1 ? `${r} más` : "uno más"] : []).join(", ").replace(/, ([^,]*)$/, " y $1"); };
/* ---------- secciones ---------- */
const primerLibre = (s, n = 3) => { const o = []; for (let i = 0; i < 14 && o.length < n; i++) { const k = L.mas(L.hoy(), i); for (const m of L.libres(k, s)) if (o.length < n) o.push({ k, m }); } return o; };
const visibles = s => D.torneos(s).filter(t => t.publico), una = (c, f) => { try { if (sessionStorage[c]) return; sessionStorage[c] = 1; } catch { } D.cuenta(f); };
const muestra = (s, t) => s.ejemplo ? `<p class="chico">${t}</p>` : "";
const figura = (n, alt, y = 50) => `<img src="fotos/${n}.webp" alt="${alt}" style="object-position:50% ${y}%" width="1200" height="800" loading="lazy" decoding="async">`, cupo = (s, x) => { const q = T.lugar(s, x); return q <= 0 ? "Está completo" : q === 1 ? "Queda un lugar" : `Quedan ${q} lugares`; };
const partido = (t, i, tit = "h2") => { const y = D.yo(), ya = y.partidos.includes(t.id); return `<article class="par"><div class="cu">${nombreDia(t.k, 1)}<b class="h">${hora(t.m)}</b><span class="num">${pesos(t.precio / 4)}</span></div><div><${tit}>${t.nivel}, ${t.rama.toLowerCase()}</${tit}><p>${t.faltan === 1 ? "Falta uno" : `Faltan ${t.faltan}`}<br>${con(t)}</p></div>${ya || y.mis.includes(t.id) ? `<button class="bt li ch" data-ir="cuenta">${ya ? "Ya estás" : "Es tuyo"}</button>` : `<button class="bt ch" data-sumar="${i}">Me sumo</button>`}</article>`; };
const V = {
  inicio(s) {
    lista = L.partidos(s); const h = L.libres(L.hoy(), s).length, p = primerLibre(s), k = p[0]?.k, n = k ? L.libres(k, s).length : 0, to = visibles(s).find(t => t.est === "inscripcion") || visibles(s).find(t => t.est !== "fin");
    const t = !k ? "Pronto abrimos más turnos" : h ? (h === 1 ? "Hoy queda un turno" : `Hoy quedan ${h}\u00a0turnos`) : k === L.mas(L.hoy(), 1) ? (n === 1 ? "Mañana queda un turno" : `Mañana hay ${n}\u00a0turnos libres`) : `${nombreDia(k)} hay lugar`;
    return `<h1>${t}</h1>
      <div class="prox">${p.map(x => `<button data-k="${x.k}" data-m="${x.m}"><span class="h">${hora(x.m)}</span><span class="g">${x.k === k && h ? `hasta las ${hora(x.m + s.ajustes.dura)}` : nombreDia(x.k)}<small>${L.luzDe(x.k, x.m, s.ajustes.dura)}</small></span><span class="vb">Reservar</span></button>`).join("")}</div>
      <button class="bt" data-ir="reservar">Reservar la cancha</button>${muestra(s, "Los turnos, los precios y los partidos son de ejemplo hasta que el club cargue los suyos.")}
      <section class="ban">${figura("falta", "Dos paletas y dos pelotas de pádel apoyadas en el piso")}<h2>¿Les falta uno?</h2>${lista[0] ? `<div class="filas">${partido(lista[0], 0, "h3")}</div>` : `<p class="g">Publicá el partido y se suma el que quiera.</p>`}<button class="bt li" data-ir="falta">${lista.length > 1 ? `Ver los ${lista.length} partidos` : "Ir a Falta uno"}</button></section>
      <section class="ban lado">${figura("torneos", "Un partido de pádel visto desde los asientos")}<div><h2>Torneos</h2>${to ? `<p class="fe"><b class="h">${L.fecha(to.k).getDate()}</b>${L.MESES[L.fecha(to.k).getMonth()]}</p><p>${esc(to.n)}<br><span class="g">${to.est === "inscripcion" ? cupo(s, to) : "Se está jugando"}</span></p>` : `<p class="g">Sin fecha por ahora.</p>`}</div><button class="bt li" data-ir="torneos">Ver los torneos</button></section>
      <section class="ban">${figura("birra", "Dos cervezas en una mesa de madera", 8)}<h2>Pedí del bar sin salir de la cancha</h2><p class="g">Te lo llevan a la cancha o a la mesa, y se paga ahí.</p><button class="bt li" data-ir="bar">Ver la carta</button></section>
      <div class="info"><a href="${CLUB.mapa}" target="_blank" rel="noopener"><span>Cómo llegar</span><span>${CLUB.calle}</span>${ico("ir")}</a>
      <a href="${L.wa(CLUB.tel)}" target="_blank" rel="noopener"><span>WhatsApp</span><span class="num">${CLUB.telLindo}</span>${ico("ir")}</a>
      <a href="https://www.instagram.com/${CLUB.ig}/" target="_blank" rel="noopener"><span>Instagram</span><span>@${CLUB.ig}</span>${ico("ir")}</a></div>
      <div class="lk"><a class="ln" href="legal.html">Términos y privacidad</a><button class="ln" data-arre>Botón de arrepentimiento</button><button class="ln" data-baja>Botón de baja</button></div>
      <p class="chico">Las fotos son de muestra, no son del club. <a href="legal.html#fotos">Quién las sacó</a>.</p>`;
  },
  reservar(s) {
    if (recien) { const t = recien; return `<h1>Listo, ${esc(t.nombre)}</h1><p><b>${L.diaLargo(t.k)}, de ${hora(t.m)} a ${hora(t.m + s.ajustes.dura)}.</b><br>${CLUB.calle}. ${t.faltan ? "Ya está publicado en Falta uno." : t.pend ? "" : "Los esperamos."}</p>${t.pend ? `<p>El club te lo confirma por WhatsApp. También lo ves en Mi cuenta.</p>` : ""}
      <div class="ok"><a class="bt" target="_blank" rel="noopener" href="${L.wa("", `${t.pend ? "Pedí la cancha para" : "Jugamos al pádel"} ${enFrase(t.k, t.m)} en Via Padel + Bar, ${CLUB.calle}. Son ${pesos(t.precio / 4)} cada uno.`)}">Avisarle al grupo</a><button class="bt li" data-ics="${t.id}">Guardarlo en el calendario</button><button class="bt li" data-ir="cuenta">Ver mis turnos</button></div>`; }
    if (!dia || dia < L.hoy()) dia = primerLibre(s, 1)[0]?.k || L.hoy();
    const l = L.libres(dia, s), cerr = L.cierra(dia, s), oc = new Set(L.delDia(dia, s).filter(t => !t.bloqueo).map(t => t.m)); if (elegida != null && !l.includes(elegida)) elegida = null;
    const ds = Array.from({ length: 14 }, (_, i) => { const k = L.mas(L.hoy(), i), n = L.libres(k, s).length, d = L.fecha(k); return `<button class="dia" role="radio" data-dia="${k}" aria-checked="${k === dia}" ${n ? "" : "disabled"}>${i ? L.D3[d.getDay()] : "Hoy"}<b class="h">${d.getDate()}</b>${n ? n + (n > 1 ? " libres" : " libre") : L.cierra(k, s) ? "cerrado" : "lleno"}</button>`; }).join("");
    const lug = L.lugares(s.ajustes), cel = m => l.includes(m) ? `<button role="radio" class="h" data-hora="${m}" aria-checked="${m === elegida}">${hora(m)}</button>` : oc.has(m) && L.cuando({ k: dia, m }) > L.ahora() ? `<button class="oc h" data-espera="${m}" aria-label="${hora(m)} ocupado. Avisame si se libera">${hora(m)}</button>` : `<button class="oc pa h" disabled>${hora(m)}</button>`;
    const hs = [["Mañana", 0, 720], ["Tarde", 720, 1170], ["Noche", 1170, 9999]].map(([t, a, b]) => { const q = lug.filter(m => m >= a && m < b); return q.length ? `<div class="fr"><span>${t}</span>${q.map(cel).join("")}</div>` : ""; }).join("");
    return `<h1>${quiereFalta ? "Elegí hora y publicalo" : "¿Cuándo juegan?"}</h1><div class="dias" role="radiogroup" aria-label="Día">${ds}</div>
      ${cerr || !l.length ? `<p class="vacio">${cerr ? "Ese día la cancha está cerrada." : "Ese día ya no quedan turnos."}</p>` : ""}
      <div class="horas" role="radiogroup" aria-label="Hora de inicio">${hs}<i id="pel" hidden></i></div><p class="chico" id="luz"></p>${muestra(s, "Las horas ocupadas y el precio son de ejemplo.")}
      <div class="pie" ${elegida == null ? "hidden" : ""}><button class="bt" data-seguir><span id="res"></span></button></div>`;
  },
  falta(s) {
    lista = L.partidos(s);
    if (!lista.length) return `<h1>Por ahora están todos completos</h1><p class="g">Si a ustedes les falta alguien, publicalo y se suma el que quiera.</p><button class="bt" data-publicar>Publicar nuestro partido</button>`;
    return `<h1>Sumate a un partido</h1><div class="filas">${lista.map((t, i) => partido(t, i)).join("")}</div><button class="bt li" data-publicar>Publicar nuestro partido</button>${muestra(s, "Los partidos y los nombres son de ejemplo.")}`;
  },
  torneos(s) {
    const t = visibles(s);
    return `<h1>Torneos</h1><div class="filas">${t.map(x => { const d = L.fecha(x.k), q = T.lugar(s, x), mio = s.inscriptos.find(i => i.torneo === x.id && i.mio && D.yo().torneos.includes(x.id)), c = T.campeon(x), ab = x.est === "inscripcion";
      const pie = ab ? `${x.precio ? `${pesos(x.precio)} la pareja<br>` : ""}<b>${cupo(s, x)}</b> de ${x.cupo}` : c ? `<b>Ganaron ${esc(T.duo(s.inscriptos.find(i => i.id === c)))}</b>` : `<b>${x.est === "fin" ? "Terminado" : "Se está jugando"}</b>`;
      return `<article class="tor"><div class="cu"><b class="h">${d.getDate()}</b>${L.MESES[d.getMonth()]}</div><div><h2>${esc(x.n)}</h2><p>${L.cap(L.DIAS[d.getDay()])}. ${esc(x.cat)}<br>${pie}</p>${ab && (x.premios || x.nota) ? `<p>${[x.premios, x.nota].filter(Boolean).map(esc).join(". ")}.</p>` : ""}${mio && ab ? `<button class="bt li" data-ir="cuenta">${{ nueva: "El club les confirma", si: "Ya están anotados", no: "Esta vez no entraron" }[mio.est]}</button>` : ab && q > 0 ? `<button class="bt" data-anotar="${esc(x.id)}">Anotar una pareja</button>` : ""}${x.partidos.length ? `<button class="bt li" data-fixture="${esc(x.id)}">Ver partidos${x.forma === "llave" ? "" : " y tabla"}</button>` : ""}</div></article>`; }).join("")}</div>${t.length ? "" : `<p class="vacio">Todavía no hay torneos con fecha.</p>`}${muestra(s, "Los torneos de esta muestra son de ejemplo.")}`;
  },
  bar(s) {
    const c = L.CARTA.find(x => x.id === cat), n = Object.values(carro).reduce((a, b) => a + b, 0);
    return `<h1>Pedí desde la cancha</h1>${sg("cat", L.CARTA.map(x => [x.id, x.n]), cat, "Qué querés")}<div class="carta">${c.l.map(([id, t, p]) => `<div class="it"><b>${t}</b><span class="h">${pesos(p)}</span><div class="cant">${carro[id] ? `<button data-q="${id}" aria-label="Sacar ${t}">${ico("menos")}</button><output class="h">${carro[id]}</output>` : ""}<button data-p="${id}"${carro[id] ? ' class="ya"' : ""} aria-label="Agregar ${t}">${ico("mas")}</button></div></div>`).join("")}</div>
      ${cat === "cerveza" ? `<p class="chico">Solo para mayores de 18.</p>` : ""}${muestra(s, "Carta y precios de ejemplo.")}${n ? `<div class="pie"><button class="bt" data-pedir>Pedir ${n} ${n > 1 ? "cosas" : "cosa"}, ${pesos(total())}</button></div>` : ""}`;
  },
  cuenta(s) {
    const y = D.yo(), a = L.ahora(), Mt = s.turnos.filter(t => y.mis.includes(t.id) && L.cuando(t) > a - 54e5).sort((p, q) => L.cuando(p) - L.cuando(q)), P = L.partidos(s, 99).concat(diasAdelante(s)).filter((t, i, z) => y.partidos.includes(t.id) && z.findIndex(q => q.id === t.id) === i), I = s.inscriptos.filter(i => y.torneos.includes(i.torneo) && i.mio), O = s.pedidos.filter(p => y.pedidos.includes(p.id) && p.estado !== "entregado"), B = s.bajas.filter(b => y.mis.includes(b.id));
    const nada = !Mt.length && !P.length && !I.length && !O.length && !B.length;
    return `<h1>${y.nombre ? `Hola, ${esc(y.nombre)}` : "Dejá tus datos una sola vez"}</h1>
      ${y.nombre ? "" : `<p class="g">Así reservás con dos toques, y acá ves tus turnos.</p><form class="ok" id="fyo">${campos()}<button class="bt">Guardar</button></form>`}
      ${B.map(b => `<article class="tu"><div><h2>${nombreDia(b.k)}, ${hora(b.m)}</h2><p>El club no te puede dar esta hora. Escribile y te busca otra.</p></div><div class="acc"><a class="bt" target="_blank" rel="noopener" href="${L.wa(CLUB.tel, `Hola, tenía la cancha ${enFrase(b.k, b.m)}. ¿Qué otra hora hay?`)}">Escribirle</a><button class="bt li" data-olvida="${esc(b.id)}">Sacar</button></div></article>`).join("")}
      ${Mt.map(t => `<article class="tu"><div><h2>${nombreDia(t.k)}, ${hora(t.m)}</h2><p>${L.cierra(t.k, s) ? "Ese día la cancha está cerrada. El club te escribe para darte otra hora." : `${t.pend ? "<b>Falta que el club lo confirme.</b>" : "<b>Confirmado.</b>"} Terminan a las ${hora(t.m + (t.dura || s.ajustes.dura))}.`} ${t.faltan ? `Todavía falta${t.faltan > 1 ? "n " + t.faltan : " uno"}.` : "Están los cuatro."}</p></div><div class="acc"><a class="bt" target="_blank" rel="noopener" href="${L.wa("", `Jugamos al pádel ${enFrase(t.k, t.m)} en Via Padel + Bar, ${CLUB.calle}.`)}">Compartir</a><button class="bt li" data-cancelar="${t.id}">Cancelar</button></div></article>`).join("")}
      ${P.map(t => `<article class="tu"><div><h2>${nombreDia(t.k)}, ${hora(t.m)}</h2><p>Te sumaste al partido de ${esc(t.jug[0])}.</p></div><button class="bt li" data-bajarme="${t.id}">Bajarme del partido</button></article>`).join("")}
      ${I.map(i => `<article class="tu"><div><h2>${esc(i.nt)}</h2><p><b>${{ nueva: "Falta que el club los confirme.", si: "Ya están adentro.", no: "Esta vez no entraron." }[i.est]}</b> ${esc(T.duo(i))}.</p></div><button class="bt li" data-desanotar="${i.id}">${i.est === "no" ? "Sacar de la lista" : "Bajarnos del torneo"}</button></article>`).join("")}
      ${O.map(o => `<article class="tu"><div><h2>Pedido del bar</h2><p>${o.l.map(q => `${q.n} ${esc(q.t)}`).join(", ")}. ${o.estado === "listo" ? "Ya está listo." : "Lo están preparando."}</p></div></article>`).join("")}
      ${y.nombre && nada ? `<p class="vacio">Todavía no tenés turnos.</p>` : ""}${y.nombre ? `<button class="bt${Mt.length ? " li" : ""}" data-ir="reservar">${Mt.length ? "Reservar otro turno" : "Reservar la cancha"}</button><div class="lk"><button class="ln" data-datos>Cambiar mis datos</button><button class="ln" data-baja>Borrar mis datos</button></div>` : ""}${L.OFICIAL ? "" : `<a class="bt li" href="panel.html">Ver el panel del dueño</a>`}`;
  },
};
const diasAdelante = s => Array.from({ length: 8 }, (_, i) => L.delDia(L.mas(L.hoy(), i), s)).flat().filter(t => !t.bloqueo && L.cuando(t) > L.ahora());
const total = () => L.CARTA.flatMap(c => c.l).reduce((a, [id, , p]) => a + (carro[id] || 0) * p, 0);

/* ---------- dibujar ---------- */
function pinta(cambio) {
  const s = D.leer(), antes = panel.offsetTop - scrollY, foco = !cambio && document.activeElement?.closest?.("#cont button") ? document.activeElement : null, busca = foco && Object.entries(foco.dataset)[0], x = $(".dias")?.scrollLeft;
  const html = V[sec](s); if (!cambio && sec === "inicio" && html === puesto) return; puesto = html;   // sin cambios no se redibuja: las fotos no parpadean
  cont.innerHTML = html; panel.dataset.s = sec; cartel.hidden = sec !== "inicio";
  if (cambio) {
    scrollTo(0, 0); cont.classList.remove("entra"); void cont.offsetWidth; cont.classList.add("entra"); const d = antes - panel.offsetTop;
    if (!quieto && !compu.matches && Math.abs(d) > 4 && !document.body.classList.contains("entrando")) panel.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.32,.72,0,1)" });
  } else { if (x != null && $(".dias")) { const t = $(".dias"), b = $(".dia[aria-checked=true]"); t.scrollLeft = x; if (b) { const fin = b.offsetLeft + b.offsetWidth + 22 - t.clientWidth, ini = b.offsetLeft - 22; if (x < fin || x > ini) t.scrollTo({ left: x < fin ? fin : ini, behavior: quieto ? "auto" : "smooth" }); } } if (busca) $(`#cont [data-${busca[0]}="${CSS.escape(busca[1])}"]`)?.focus({ preventScroll: true }); }
  $$("[data-ir]").forEach(b => b.closest(".barra,.cab") && (b.dataset.ir === sec ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  $("#marca").hidden = $("#dir").hidden = sec !== "inicio"; $("#volver").hidden = sec === "inicio";
  if (sec === "reservar" && !recien) { const b = $(".dia[aria-checked=true]"); if (cambio && b) $(".dias").scrollLeft = b.offsetLeft - parseFloat(getComputedStyle($(".dias")).paddingLeft); resumen(s); rueda(null); }
  if (sec === "cuenta" && $("#fyo")) formu($("#fyo"), f => { guardaYo(f); pinta(1); });
  mide(); escena(s, cambio); sigue();
}
function ruta() { const h = location.hash.slice(1); const n = SECC.includes(h) ? h : "inicio"; if (n === sec) return; if (n !== "reservar") { recien = null; quiereFalta = 0; } sec = n; pinta(1); }
const ir = async n => { await cierra(); if (n === sec) { if (recien && n === "reservar") recien = null; pinta(1); return; } location.hash = n; };
addEventListener("hashchange", ruta);

/* qué foto va arriba en cada sección; en reservar, según el sol de la hora elegida */
function escena(s = D.leer(), cambio) {
  if (!e3) return; let e = -20;
  if (sec === "reservar" && !recien) { const m = elegida ?? L.libres(dia, s)[0]; if (m != null) e = L.sol(dia, m + 15).e; }
  if (cambio) e3.ver(recien && sec === "reservar" ? "listo" : sec, e); if (sec === "reservar" && !recien) e3.hora(e);
}
function resumen(s = D.leer()) {
  const p = $(".pie"); if (!p) return; const m = elegida; p.hidden = m == null; sigue(); $("#luz").textContent = m == null ? ([L.libres(dia, s).some(h => L.enValle(s, h)) ? `Con ${s.ajustes.valle.p}% menos: ${L.libres(dia, s).filter(h => L.enValle(s, h)).map(hora).join(", ")}.` : "", $("[data-espera]") ? "Las tachadas están ocupadas. Tocá una y te avisamos si se libera." : ""].filter(Boolean).join(" ")) : `De ${hora(m)} a ${hora(m + s.ajustes.dura)}, ${L.luzDe(dia, m, s.ajustes.dura)}.`; if (m == null) return;
  $("#res").innerHTML = `Reservar ${enFrase(dia, m)}<small>${pesos(L.precioDe(s, m))} la cancha${L.enValle(s, m) ? " con descuento" : ""}, ${pesos(L.precioDe(s, m) / 4)} cada uno</small>`;
}
/* la pelotita pica de una hora a la otra */
function rueda(desde) {
  const p = $("#pel"), b = $(".horas [aria-checked=true]"); if (!p) return; if (!b) { p.hidden = true; return; }
  p.hidden = false; const w = p.offsetWidth - 5, c = q => [q.offsetLeft + q.offsetWidth - w, q.offsetTop - 5], [x, y] = c(b); p.style.transform = `translate(${x}px,${y}px)`; if (!desde || quieto) return;
  const [a, z] = c(desde), alto = Math.min(z, y) - 26 - Math.abs(a - x) * .08, f = []; for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; f.push({ transform: `translate(${a + (x - a) * t}px,${u * u * z + 2 * u * t * (2 * alto - (z + y) / 2) + t * t * y}px) rotate(${Math.sign(x - a || 1) * 400 * t - Math.sign(x - a || 1) * 400}deg)` }); }
  p.getAnimations().forEach(k => k.cancel()); p.animate(f, { duration: 340, easing: "linear" });
}
/* ---------- la indicación de que abajo sigue: aparece arriba de la barra y se va al bajar ---------- */
const SIGUE = { inicio: "Deslizá: partidos, torneos y el bar", reservar: "Deslizá: abajo hay más horarios", falta: "Deslizá: hay más partidos", torneos: "Deslizá: hay más torneos", bar: "Deslizá: hay más para pedir", cuenta: "Deslizá para ver más" }, ULT = { inicio: ".ban", reservar: ".horas", falta: ".par:last-child", torneos: ".tor:last-child", bar: ".it:last-child" }, bSigue = $("#sigue");
/* solo si de verdad queda algo abajo: lo último de la lista, tapado por la barra */
function sigue() {
  const u = $("#cont " + (ULT[sec] || ".tu:last-of-type")), si = scrollY < 14 && u && u.getBoundingClientRect().bottom > $(".barra").getBoundingClientRect().top - 8 && !$(".pie:not([hidden])"); if (si && bSigue.firstChild.textContent !== SIGUE[sec]) bSigue.firstChild.textContent = SIGUE[sec]; bSigue.classList.toggle("si", si);
}
bSigue.addEventListener("click", () => { const b = $(".ban"), o = { behavior: quieto ? "auto" : "smooth" }; b ? b.scrollIntoView({ block: "start", ...o }) : scrollBy({ top: innerHeight * .6, ...o }); });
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
  if (d.anotar) return hojaTorneo(d.anotar); if (d.fixture) return hojaFixture(d.fixture);
  if (d.p || d.q) { const id = d.p || d.q; carro[id] = Math.max(0, Math.min(20, (carro[id] || 0) + (d.p ? 1 : -1))); if (!carro[id]) delete carro[id]; return pinta(); }
  if ("pedir" in d) return hojaPedir();
  if (d.cancelar) return hojaCancelar(d.cancelar, d.arr);
  if (d.olvida) { D.cambiaYo(y => y.mis = y.mis.filter(z => z !== d.olvida)); return pinta(); }
  if (d.bajarme) return bajarme(d.bajarme);
  if (d.desanotar) { D.cambia(q => { const i = q.inscriptos.find(z => z.id === d.desanotar); q.inscriptos = q.inscriptos.filter(z => z !== i); if (i) { D.aviso(q, "torneo", `${i.a} y ${i.b} se bajaron de ${i.nt}`); D.cambiaYo(y => y.torneos = y.torneos.filter(z => z !== i.torneo)); } }); aviso("Listo, los sacamos del torneo"); return pinta(); }
  if (d.ics) return calendario(s.turnos.find(t => t.id === d.ics), s);
  if ("datos" in d) { abre(`<form class="hoja">${cabeza("Tus datos")}${campos()}<button class="bt">Guardar</button></form>`); return formu($("form", hoja), async f => { guardaYo(f); await cierra(); pinta(); aviso("Guardado"); }); }
  if ("arre" in d) return hojaArre(s); if ("baja" in d) return hojaBaja();
  if (b.parentNode.dataset.n === "cat") { cat = d.v; pinta(); e3?.servir(L.CARTA.find(c => c.id === cat).obj); }
});

function hojaReserva(s) {
  una("vpE", "e");
  const k = dia, m = elegida, q = quiereFalta ? 1 : 0, precio = L.precioDe(s, m);
  abre(`<form class="hoja">${cabeza(L.cap(enFrase(k, m)), `Hasta las ${hora(m + s.ajustes.dura)}. ${pesos(precio)} la cancha${s.ejemplo ? " (precio de ejemplo)" : ""}.`)}${campos()}
    <div class="cp"><span>¿Cuántos les faltan?</span>${sg("faltan", [[0, "Ninguno"], [1, "Uno"], [2, "Dos"], [3, "Tres"]], q, "Cuántos les faltan")}</div>
    <div id="fx" ${q ? "" : "hidden"} class="hoja" style="padding:0;gap:10px"><div class="dos"><label class="cp">Nivel<select name="nivel">${L.NIVELES.map(n => `<option${n === "6ta" ? " selected" : ""}>${n}</option>`).join("")}</select></label><label class="cp">Quiénes<select name="rama">${L.RAMAS.map(n => `<option>${n}</option>`).join("")}</select></label></div><p class="chico">Se publica en Falta uno con tu nombre, sin tu número.</p></div>
    ${s.ajustes.confirma ? `<p class="chico">El club te lo confirma por WhatsApp.</p>` : ""}<button class="bt">${s.ajustes.confirma ? "Pedir el turno" : "Confirmar el turno"}</button>${acepto}</form>`);
  $(".sg", hoja).addEventListener("elige", x => $("#fx").hidden = x.target.dataset.v === "0");
  formu($("form", hoja), async f => {
    const faltan = +$(".sg", hoja).dataset.v, nombre = f.elements.nombre.value.trim(), id = L.codigo("VP");
    if (!L.libres(k, D.leer()).includes(m)) { await cierra(); elegida = null; pinta(); return aviso("Ese turno se acaba de ocupar. Elegí otro.", 1); }
    const jug = [nombre]; for (let i = 1; i < 4 - faltan; i++) jug.push("Invitado");
    const t = { id, k, m, nombre, tel: f.elements.tel.value.trim(), jug, faltan, nivel: f.elements.nivel.value, rama: f.elements.rama.value, precio, pago: null, dura: s.ajustes.dura, creado: Date.now(), web: true, ...(s.ajustes.confirma ? { pend: true } : {}) };
    D.cambia(q => { q.turnos.push(t); D.aviso(q, "turno", `${nombre} ${t.pend ? "pidió" : "reservó"} ${enFrase(k, m)}${faltan ? `. Le falta${faltan > 1 ? "n " + faltan : " uno"}` : ""}`, id); }); D.cuenta("r"); guardaYo(f); D.cambiaYo(y => y.mis.push(id));
    recien = t; elegida = null; quiereFalta = 0; await cierra(); pinta(1); navigator.vibrate?.([18, 60, 30]);
  });
}
function hojaEspera(m) {
  const k = dia; abre(`<form class="hoja">${cabeza("Te avisamos si se libera", L.cap(enFrase(k, m)))}${campos()}<button class="bt">Avisame</button>${acepto}</form>`);
  formu($("form", hoja), async f => { const n = f.elements.nombre.value.trim(); D.cambia(q => { q.espera.push({ id: L.codigo("E"), k, m, nombre: n, tel: f.elements.tel.value.trim() }); D.aviso(q, "espera", `${n} quiere ${enFrase(k, m)} si se libera`); }); guardaYo(f); await cierra(); aviso("Quedaste anotado"); });
}
function hojaSumar(t) {
  if (!t) return; abre(`<form class="hoja">${cabeza("Sumarte al partido", `${L.cap(enFrase(t.k, t.m))}, con ${con(t)}. ${pesos(t.precio / 4)} tu parte.`)}${campos()}<button class="bt">Me sumo</button>${acepto}</form>`);
  formu($("form", hoja), async f => {
    const n = f.elements.nombre.value.trim();
    const ok = D.cambia(q => { const v = L.partidos(q, 99).find(z => z.id === t.id); if (!v) return false; if (t.ej) (q.sumados[t.id] ||= []).push(n); else { const r = q.turnos.find(z => z.id === t.id); r.jug.push(n); r.faltan--; } D.aviso(q, "falta", `${n} se sumó al partido de ${t.jug[0]}, ${enFrase(t.k, t.m)}`, t.id); return true; });
    if (!ok) { await cierra(); pinta(); return aviso("Ese partido se acaba de completar.", 1); }
    guardaYo(f); D.cambiaYo(y => y.partidos.push(t.id)); await cierra();
    const q = t.faltan - 1; pinta(); aviso(q ? `Listo, ${n}. Todavía falta${q > 1 ? "n " + q : " uno"}` : `Listo, ${n}. Ya son cuatro`);
  });
}
function hojaTorneo(id) {
  const t = D.torneos(D.leer()).find(q => q.id === id); if (!t) return; abre(`<form class="hoja">${cabeza("Anotar una pareja", `${esc(t.n)}${t.cat ? ", " + esc(t.cat) : ""}. ${L.diaLargo(t.k)}.${t.precio ? ` ${pesos(t.precio)} la pareja, se paga en el club.` : ""}`)}${campos()}<label class="cp">Tu compañero o compañera<input name="otro" maxlength="30" autocomplete="off" required></label><button class="bt">Anotarnos</button>${acepto}</form>`);
  formu($("form", hoja), async f => { const a = f.elements.nombre.value.trim(), b = f.elements.otro.value.trim(); D.cambia(q => { const x = q.torneos.find(z => z.id === id); if (!x || x.est !== "inscripcion" || T.lugar(q, x) < 1) throw new Error("Ese torneo se acaba de completar."); q.inscriptos = q.inscriptos.filter(i => !(i.torneo === id && i.mio)); q.inscriptos.push({ id: L.codigo("T"), torneo: id, nt: t.n, a, b, tel: f.elements.tel.value.trim(), mio: 1, est: "nueva", pago: null }); D.aviso(q, "torneo", `${a} y ${b} se quieren anotar en ${t.n}`); }); guardaYo(f); D.cambiaYo(y => y.torneos.includes(id) || y.torneos.push(id)); await cierra(); pinta(); aviso("Listo. El club les confirma por WhatsApp"); });
}
function hojaFixture(id) { const s = D.leer(), t = visibles(s).find(q => q.id === id); if (!t) return; abre(`<div class="hoja">${cabeza(esc(t.n), esc(t.cat))}<div>${T.veTablas(s, t)}${T.vePartidos(s, t)}</div></div>`); }
function hojaPedir() {
  const l = L.CARTA.flatMap(c => c.l).filter(([id]) => carro[id]).map(([id, t, p]) => ({ id, t, p, n: carro[id] })), y = D.yo();
  abre(`<form class="hoja">${cabeza("Tu pedido", l.map(q => `${q.n} ${q.t.toLowerCase()}`).join(", "))}<label class="cp">Tu nombre<input name="nombre" autocomplete="given-name" maxlength="30" value="${esc(y.nombre)}" required></label><div class="cp"><span>¿Dónde lo llevamos?</span>${sg("donde", [["la cancha", "Cancha"], ["una mesa", "Mesa"], ["la barra", "Lo busco"]], "la cancha", "Dónde lo llevamos")}</div><button class="bt">Pedir, ${pesos(total())}</button><p class="chico">Se paga en el bar.</p></form>`);
  formu($("form", hoja), async f => { const id = L.codigo("B"), n = f.elements.nombre.value.trim(), donde = $(".sg", hoja).dataset.v; D.cambia(q => { q.pedidos.unshift({ id, t: Date.now(), k: L.hoy(), nombre: n, donde, l, total: total(), estado: "nuevo", pago: null }); D.aviso(q, "bar", `${n} pidió para ${donde}: ${l.map(z => `${z.n} ${z.t.toLowerCase()}`).join(", ")}`, id); }); D.cambiaYo(q => { q.nombre ||= n; q.pedidos.push(id); }); carro = {}; await cierra(); pinta(); aviso(`Marchando, ${n}`); });
}
function cancela(id) { D.cambia(q => { const t = q.turnos.find(z => z.id === id); if (!t) return; q.turnos = q.turnos.filter(z => z !== t); D.aviso(q, "cancelo", `${t.nombre} canceló ${enFrase(t.k, t.m)}`); q.espera.filter(z => z.k === t.k && z.m === t.m).forEach(z => D.aviso(q, "espera", `Se liberó ${enFrase(t.k, t.m)}. ${z.nombre} pidió que le avises`, z.id)); }); D.cambiaYo(y => y.mis = y.mis.filter(z => z !== id)); }
function hojaCancelar(id, arr) {
  const s = D.leer(), t = s.turnos.find(z => z.id === id), h = s.ajustes.antes; if (!t) return pinta();
  if (!arr && !t.pend && h && L.cuando(t) - L.ahora() < h * 36e5) return abre(`<div class="hoja">${cabeza("Falta poco para el turno", `Desde acá se cancela hasta ${h === 24 ? "un día" : h + " horas"} antes. Escribile al club.`)}<a class="bt" target="_blank" rel="noopener" href="${L.wa(CLUB.tel, `Hola, no puedo ir al turno de ${enFrase(t.k, t.m)}.`)}">Escribirle al club</a><button class="bt li x2">Volver</button></div>`), void ($(".x2", hoja).onclick = cierra);
  abre(`<div class="hoja">${cabeza("¿Cancelás el turno?", L.cap(enFrase(t.k, t.m)))}<button class="bt n" id="si">Sí, cancelar</button><button class="bt li" id="no">No, lo dejo</button></div>`); $("#no").onclick = cierra; $("#si").onclick = async () => { try { cancela(id); } catch (er) { return aviso(er.message, 1); } await cierra(); pinta(); aviso("Turno cancelado"); };
}
function bajarme(id) { const n = D.yo().nombre; D.cambia(q => { if (q.sumados[id]) { const i = q.sumados[id].lastIndexOf(n); if (i >= 0) q.sumados[id].splice(i, 1); if (!q.sumados[id].length) delete q.sumados[id]; } else { const t = q.turnos.find(z => z.id === id), i = t ? t.jug.lastIndexOf(n) : -1; if (i > 0) { t.jug.splice(i, 1); t.faltan++; } } D.aviso(q, "falta", `${n} se bajó de un partido`, id); }); D.cambiaYo(y => y.partidos = y.partidos.filter(z => z !== id)); pinta(); aviso("Listo, te bajaste"); }
function hojaArre(s) {
  const y = D.yo(), T = s.turnos.filter(t => y.mis.includes(t.id) && L.cuando(t) > L.ahora());
  abre(`<div class="hoja">${cabeza("Botón de arrepentimiento", "Podés cancelar una reserva sin dar explicaciones y sin costo.")}${T.map(t => `<button class="bt li" data-arr="1" data-cancelar="${t.id}">Cancelar ${enFrase(t.k, t.m)}</button>`).join("") || `<p class="vacio">En este celular no hay reservas para cancelar.</p>`}<a class="bt n" target="_blank" rel="noopener" href="${L.wa(CLUB.tel, "Hola, quiero cancelar una reserva.")}">Pedirlo por WhatsApp</a></div>`);
}
function hojaBaja() { abre(`<div class="hoja">${cabeza("Borrar tus datos", "Se borran tu nombre, tu número y tu lista de turnos de este celular. Los turnos que ya diste siguen reservados: si no van, cancelalos antes.")}<button class="bt n" id="si">Borrar mis datos</button><button class="bt li" id="no">Dejar todo como está</button></div>`); $("#no").onclick = cierra; $("#si").onclick = async () => { D.borraYo(); await cierra(); pinta(1); aviso("Datos borrados"); }; }
function calendario(t, s) {
  if (!t) return; const z = m => { const d = new Date(L.fecha(t.k).getTime()); const u = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + (m + 180) * 6e4; return new Date(u).toISOString().replace(/[-:]|\.\d+/g, ""); };
  const c = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Via Padel//ES", "BEGIN:VEVENT", "UID:" + t.id + "@viapadel", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART:" + z(t.m), "DTEND:" + z(t.m + s.ajustes.dura), "SUMMARY:Pádel en Via Padel + Bar", "LOCATION:" + CLUB.calle.replace(/,/g, "\\,") + "\\, Marcos Juárez", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([c], { type: "text/calendar" })); a.download = "padel.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
}

/* ---------- escenario ---------- */
let vis = { x: 0, y: 84, w: 390, h: 300 };
function mide() {
  if (!sec) return;
  const w = document.documentElement.clientWidth, h = innerHeight, cab = sec === "inicio" && !compu.matches ? $(".prop")?.offsetHeight || 0 : $(".cab").offsetHeight /* si la tira tapa la escena, el navegador a veces la recorta del otro lado */, top = compu.matches ? h : panel.offsetTop; vis = { x: 0, y: cab, w: compu.matches ? w - panel.offsetWidth : w, h: top - cab, alto: E.hidden || compu.matches ? 0 : h };
  e3?.ventana(vis); foto(!e3); libre();
}
/* en el inicio lo de arriba va sobre la foto; al bajar vuelve a ser una barra blanca */
const libre = () => document.body.classList.toggle("libre", sec === "inicio" && !compu.matches && scrollY < vis.h - 84);
const tapado = () => e3?.pausa(hoja.open || document.hidden || (!compu.matches && scrollY > vis.h - 30));
addEventListener("resize", () => mide()); addEventListener("scroll", () => { tapado(); libre(); sigue(); }, { passive: true }); document.addEventListener("visibilitychange", tapado); new ResizeObserver(() => { mide(); sigue(); }).observe(panel);
let ar = null; const suelta = () => { ar = null; e3?.girar(0, 0, 1); };
lienzo.addEventListener("pointerdown", x => { ar = { x: x.clientX, y: x.clientY }; lienzo.setPointerCapture(x.pointerId); });
lienzo.addEventListener("pointermove", x => { if (ar) e3?.girar((x.clientX - ar.x) / vis.w * -3.4, (x.clientY - ar.y) / vis.h * -1.6); else if (x.pointerType === "mouse") e3?.girar((x.clientX / vis.w - .5) * -1.5, ((x.clientY - vis.y) / vis.h - .5) * -.8); });
for (const n of ["pointerup", "pointercancel", "pointerleave"]) lienzo.addEventListener(n, suelta);
/* al inclinar el celular la cámara acompaña (donde no pide permiso) */
if (!quieto && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") { let base = null; addEventListener("deviceorientation", x => { if (x.gamma == null) return; base = base == null ? x.gamma : base + (x.gamma - base) * .02; e3?.inclina(Math.max(-1.3, Math.min(1.3, (base - x.gamma) / 15))); }, { passive: true }); }

/* ---------- entrada: se prenden las luces de la cancha y sube la hoja. Una vez por visita; tocar el logo la repite ---------- */
const E = $("#entrada"), espera = ms => new Promise(r => setTimeout(r, ms)); let entrando = document.body.classList.contains("entrando"), vez = 0;
function entro() {
  if (!entrando) return; entrando = false; const yo = ++vez; document.body.classList.remove("entrando"); cartel.classList.remove("luz"); E.classList.add("fuera"); try { sessionStorage.vpEntro = 1; } catch { }
  setTimeout(() => { if (yo !== vez) return; E.hidden = true; E.classList.remove("fuera"); mide(); }, 640);   // la hoja ya tapó lo de abajo: la foto vuelve a su tamaño
}
async function luces() { const yo = ++vez; e3.apaga(); await espera(120); if (yo !== vez) return; cartel.classList.add("luz"); await Promise.race([e3.prende(), espera(1900)]); await espera(420); if (yo === vez) entro(); }
function entrada() { if (quieto || !e3) return; scrollTo(0, 0); entrando = true; E.hidden = false; E.classList.remove("fuera"); document.body.classList.add("entrando"); mide(); luces(); }
E.addEventListener("click", entro);
const foto = si => { const f = $("#foto"); f.hidden = !si; if (si) { const n = { reservar: "dia-noche", falta: "falta", torneos: "torneos", bar: "birra", cuenta: "cuenta" }[sec] || "inicio", u = "fotos/" + n + ".webp"; if (f.getAttribute("src") !== u) f.src = u; Object.assign(f.style, { left: vis.x + "px", top: vis.y + "px", width: vis.w + "px", height: vis.h + "px" }); } lienzo.style.visibility = si ? "hidden" : ""; };
async function arranca() {
  if (entrando) espera(3200).then(() => { if (!e3) entro(); });   // sin señal no se espera a la foto
  try {
    const m = await import("./escena.js?v=4"), q = m.crear({ lienzo, quieto }); mide(); q.ventana(vis); q.ver(sec); if (entrando) q.apaga();
    await q.listo(); e3 = q; escena(); mide(); q.corre(); tapado(); lienzo.addEventListener("webglcontextlost", () => { e3 = null; foto(1); }); window.__e3 = q;
    if (entrando) luces(); setTimeout(() => q.adelanta(), entrando ? 3000 : 900);
  } catch (er) { console.warn("sin 3D:", er.message); e3 = null; mide(); entro(); }
}
if (L.OFICIAL) { $("#prop").remove(); document.body.classList.remove("prop-si"); }
D.alCambiar(() => { if (!hoja.open) pinta(); }); setInterval(() => { if (!document.hidden && !hoja.open && (sec === "inicio" || sec === "reservar" && !recien)) pinta(); }, 6e4);
una("vpV", "v"); ruta(); arranca();
