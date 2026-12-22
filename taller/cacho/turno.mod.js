import { crear } from "/js/logica.js?v=7";
import { api, conBoton, estadoAvisos, pedirAvisos, yo } from "/js/red.js?v=8";
const $ = s => document.querySelector(s), m = $("#m"), q = new URLSearchParams(location.search); let W = null, T = null, av = "no";
const C = crear(() => W || { turnos: [], fijos: [], ocup: {} }), ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
function avisar(t) { const a = $("#aviso"); a.textContent = t; a.classList.add("si"); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove("si"), 3600); }
if (C.OFICIAL) $("#tira").remove();
const que = t => C.servicio(t.serv).n + (t.corte ? ", " + C.CORTES[t.corte].toLowerCase() : "");
const alInicio = `<a class="ln" style="justify-self:center" href="/">Ir a la web</a>`;
/* cada botón manda su pedido una sola vez; si falla, dice por qué y se puede tocar de nuevo */
const al = (id, fn) => { const b = $(id); if (b) b.onclick = () => conBoton(b, async () => { try { await fn(b); } catch (e) { avisar(e.message); } }); };
const dos = (b, t) => { if (b.dataset.ok) return true; b.dataset.ok = 1; b.style.color = "var(--rojo)"; b.textContent = t; return false; };

function turno() {
  eligiendo = false;
  const t = T, dia = C.nombreDia(t.k), c = t.con, reloj = C.hora(t.m) + (c ? `<span class="y2">y ${C.hora(c.m)}</span>` : "");
  if (!t.vivo) { m.innerHTML = `<p class="q">${c ? "Estos turnos están cancelados" : "Este turno está cancelado"}</p><h1 class="disp" style="opacity:.45"><span class="eldia">${dia}</span>${reloj}</h1><div class="a" style="margin-top:26px">${t.paso ? "" : `<button class="bt lleno" id="vo">Me equivoqué, ${c ? "los queremos" : "lo quiero"} de vuelta</button>`}<a class="bt b2 lleno" href="/#reservar">Pedir otro turno</a></div>`; al("#vo", async () => { await api("volver", { id: t.id }); t.vivo = true; turno(); avisar(c ? "Listo, siguen siendo de ustedes" : "Listo, sigue siendo tuyo"); }); return; }
  if (t.paso) return opinar();
  m.innerHTML = `<p class="q">${C.esc(t.nombre)}${c ? ` y ${C.esc(c.nombre)}, sus turnos` : ", tu turno"} con Cacho</p><h1 class="disp"><span class="eldia">${dia}</span>${reloj}</h1><p class="d">${c ? `Primero ${C.esc(t.nombre)}: ${que(t).toLowerCase()}. Después ${C.esc(c.nombre)}: ${C.servicio(c.serv).n.toLowerCase()}. Son ${C.pesos(t.precio + c.precio)} en el local.` : `${que(t)}, ${C.pesos(t.precio)} en el local.`}<br>Av. Belgrano 1525</p>
    <div class="a">${t.conf ? `<p class="voy">${ico("ok")}Confirmado, ${c ? "los" : "te"} espera</p>` : `<button class="bt lleno" id="co">${c ? "Sí, vamos los dos" : "Sí, voy"}</button>`}
    <button class="bt b2 lleno" id="mo">Cambiar la hora</button>${av === "si" && yo().token ? `<button class="bt b2 lleno" id="av">${ico("campana")}Recordámelo el día antes</button>` : ""}
    <button class="ln" style="justify-self:center" id="ca">${t.tipo === "semana" ? "Esta semana no puedo ir" : c ? "No podemos ir, cancelar" : "No puedo ir, cancelar"}</button></div>`;
  al("#co", async () => { await api("confirmar", { id: t.id }); t.conf = 1; turno(); });
  al("#mo", async () => { W = await traerWeb(); elegir(); });
  al("#av", async b => { av = await pedirAvisos(); b.remove(); avisar(av === "ya" ? "Listo, te avisamos por acá" : "Este navegador no permite avisos"); });
  if (c) { $("#ca").onclick = () => bajarse(t, c); return; }
  al("#ca", async b => { if (!dos(b, "Tocá de nuevo para cancelar")) return; await api("cancelar", { id: t.id }); t.vivo = false; turno(); });
}
/* de a dos: se pueden cancelar los dos turnos o que vaya uno solo */
function bajarse(t, c) {
  eligiendo = true;
  m.innerHTML = `<h2 class="disp t2">¿Cancelás los dos?</h2><p class="d">${C.nombreDia(t.k)}, ${C.hora(t.m)} y ${C.hora(c.m)}</p><div class="a"><button class="bt lleno" id="b2">Sí, cancelar los dos</button><button class="bt b2 lleno" id="b1">Solo el de ${C.esc(c.nombre)}</button><button class="ln" style="justify-self:center" id="no">Dejarlos como están</button></div>`;
  al("#b2", async () => { await api("cancelar", { id: t.id }); t.vivo = false; turno(); scrollTo(0, 0); });
  al("#b1", async () => { await api("cancelar", { id: t.id, solo: 1 }); t.con = null; turno(); scrollTo(0, 0); avisar(`Listo, queda solo tu turno de las ${C.hora(t.m)}`); });
  $("#no").onclick = turno; scrollTo(0, 0);
}
/* para correr los dos turnos, sus propios lugares cuentan como libres */
async function traerWeb() { const w = await api("web"), c = T.con; if (c && w.ocup[T.k]) w.ocup[T.k] = w.ocup[T.k].filter(x => x !== T.m && x !== c.m); return w; }
const opciones = k => T.con ? C.libresDos(k).filter(x => k !== T.k || x !== T.m) : C.libres(k);
let dd = null, eligiendo = false;
function elegir() {
  eligiendo = true;
  const ds = []; for (let i = 0; i < 21 && ds.length < 12; i++) { const k = C.mas(C.hoy(), i), n = opciones(k).length; if (n) ds.push([k, n]); } if (!ds.some(d => d[0] === dd)) dd = (ds.find(d => d[0] === T.k) || ds[0] || [])[0];
  m.innerHTML = `<h2 class="disp t2">Elegí la hora nueva</h2>${dd ? `<div class="dias">${ds.map(([k, n]) => `<button class="dia" data-k="${k}" aria-pressed="${k === dd}">${C.nombreDia(k, 1)}<small>${n === 1 ? "1 libre" : n + " libres"}</small></button>`).join("")}</div><div class="horas num">${opciones(dd).map(x => `<button data-m="${x}">${C.hora(x)}${T.con ? `<small>y ${C.hora(x + C.PASO)}</small>` : ""}</button>`).join("")}</div>` : `<p class="d">${T.con ? "No quedan dos turnos seguidos en estos días." : "No quedan horarios libres en estos días."}</p>`}<div class="a"><button class="ln" style="justify-self:center" id="no">${T.con ? "Dejar los que tenemos" : "Dejar el que tengo"}</button></div>`;
  const x = m.querySelector("[aria-pressed=true]"); if (x) x.scrollIntoView({ inline: "center", block: "nearest" });
  m.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { dd = b.dataset.k; elegir(); }); $("#no").onclick = turno;
  m.querySelectorAll("[data-m]").forEach(b => b.onclick = () => conBoton(b, async () => { try { const r = await api("mover", { id: T.id, k: dd, m: +b.dataset.m }); history.replaceState(null, "", "/turno?c=" + r.turno.id); await abrir(r.turno.id); avisar(T.con ? "Listo, turnos cambiados" : "Listo, turno cambiado"); } catch (e) { avisar(e.message); if (e.st === 409) { W = await traerWeb(); elegir(); } } }));
}
/* la reseña en Google se ofrece siempre, haya puesto lo que haya puesto */
let G = "", nota = 0;
const enGoogle = c => `<a class="bt ${c} lleno" target="_blank" rel="noopener" href="${G}">Dejar mi reseña en Google</a>`;
function opinar() {
  if (T.opi) { m.innerHTML = `<h1 class="disp t2">Gracias por tu opinión</h1><p class="d">Si tenés un minuto más, en Google la ve todo Marcos Juárez.</p><div class="a">${enGoogle("")}<a class="bt b2 lleno" href="/#reservar">Pedir el próximo turno</a></div>`; return; }
  m.innerHTML = `<h1 class="disp t2">¿Cómo te quedó el corte?</h1><div class="stars" role="radiogroup" aria-label="Estrellas">${[1, 2, 3, 4, 5].map(i => `<button role="radio" aria-checked="${i === nota}" aria-label="${i} de 5" data-e="${i}" class="${i <= nota ? "ll" : ""}">${ico("estrella")}</button>`).join("")}</div>
    <form class="a" id="f"><textarea name="t" maxlength="280" placeholder="Contá algo, si querés" aria-label="Tu comentario"></textarea><p class="er" id="e" hidden></p><button class="bt lleno">Enviar</button>${enGoogle("b2")}</form>`;
  m.querySelectorAll("[data-e]").forEach(b => b.onclick = () => { nota = +b.dataset.e; $("#e").hidden = true; m.querySelectorAll("[data-e]").forEach(x => { x.classList.toggle("ll", +x.dataset.e <= nota); x.setAttribute("aria-checked", +x.dataset.e === nota); }); });
  $("#f").onsubmit = e => { e.preventDefault(); const f = e.target; if (!nota) { $("#e").textContent = "Elegí cuántas estrellas."; $("#e").hidden = false; return; } conBoton(f.querySelector("button.bt"), async () => { try { await api("resena", { id: T.id, estrellas: nota, texto: f.t.value, publica: 0 }); T.opi = 1; opinar(); scrollTo(0, 0); } catch (x) { avisar(x.message); } }); };
}
function oferta(o) {
  if (!o.sigue) { m.innerHTML = `<h1 class="disp t2">Ese lugar ya se ocupó</h1><p class="d">Era ${C.nombreDia(o.k).toLowerCase()} ${C.hora(o.m)}. Fijate si hay otro que te sirva.</p><div class="a"><a class="bt lleno" href="/#reservar">Ver horarios libres</a></div>`; return; }
  const h = new Date(o.vence - 108e5);
  m.innerHTML = `<p class="q">${C.esc(o.nombre.split(" ")[0])}, se liberó un turno</p><h1 class="disp"><span class="eldia">${C.nombreDia(o.k)}</span>${C.hora(o.m)}</h1><p class="d">${C.servicio(o.serv).n} con Cacho. Te lo guardamos hasta las ${C.hora(h.getUTCHours() * 60 + h.getUTCMinutes())}.</p><div class="a"><button class="bt lleno" id="si">Lo quiero</button><button class="ln" style="justify-self:center" id="no">No me sirve</button></div>`;
  al("#si", async () => { const r = await api("oferta", { id: o.id, si: 1 }); history.replaceState(null, "", "/turno?c=" + r.turno.id); await abrir(r.turno.id); avisar("Listo, el turno es tuyo"); });
  al("#no", async () => { await api("oferta", { id: o.id, si: 0 }); m.innerHTML = `<h1 class="disp t2">Listo, se lo pasamos al siguiente</h1><div class="a" style="margin-top:24px"><a class="bt lleno" href="/#reservar">Ver otros horarios</a></div>`; });
}
function mal(t, otra) { m.innerHTML = `<h1 class="disp t2">${otra ? "Sin conexión" : "No lo encontramos"}</h1><p class="d">${C.esc(t)}</p><div class="a">${otra ? `<button class="bt lleno" id="ot">Probar de nuevo</button>` : `<a class="bt lleno" href="/#reservar">Pedir un turno</a>`}${alInicio}</div>`; const b = $("#ot"); if (b) b.onclick = empezar; }
async function abrir(c) { const r = await api("turno?c=" + encodeURIComponent(c)); T = r.turno; G = r.google; if (T.tipo === "fijo") { location.replace("/#cuenta"); return; } turno(); }
async function empezar() { try { if (q.get("o")) oferta((await api("turno?o=" + encodeURIComponent(q.get("o")))).oferta); else await abrir(q.get("c") || ""); } catch (e) { mal(e.message, !e.st); } }
$("#atras").onclick = () => { if (eligiendo) return turno(); if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back(); else location.href = "/"; };
estadoAvisos().then(e => av = e).finally(empezar);
