import { crear } from "./js/logica.js?v=8";
import { yo, setYo, guardado, guardar, api, estadoAvisos, pedirAvisos, conBoton, atrasCierra } from "./js/red.js?v=8";
const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NADA = { fotos: {}, turnos: [], fijos: [], ocup: {}, fijoLibre: {}, productos: [], resenas: [], tarjeta: {}, curso: {} };
/* lo guardado en el celular se usa solo si está entero */
const listas = (o, ...n) => !!o && n.every(x => Array.isArray(o[x])), sanaS = s => listas(s, "productos") && typeof s.v === "string" && !!s.ocup && !!s.fijoLibre && !!s.curso && !!s.tarjeta;
const sanaY = y => listas(y, "prox", "antes", "fijos", "espera", "ofertas", "pedidos") && typeof y.nombre === "string";
let S = guardado("cacho_web"), Y = yo().token ? guardado("cacho_cuenta") : null, av = "no", fallo = false; if (!sanaS(S)) S = null; if (!sanaY(Y)) Y = null;
const C = crear(() => S || NADA); if (S && S.v.split("|")[1] !== C.hoy()) S = null;
const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const st = { serv: yo().serv || "corte", k: null, corte: null, dow: null, fr: "todo", fj: null, tt: "ropa", ci: 0, dos: false, serv2: "corte", n2: "" };
const aviso = $("#aviso");
function avisar(t) { (hoja.open ? hoja : document.body).append(aviso); aviso.textContent = t; aviso.offsetWidth; aviso.classList.add("si"); clearTimeout(avisar.t); avisar.t = setTimeout(() => aviso.classList.remove("si"), 3600); }

/* ---------- datos del servidor ---------- */
async function cargar(q) {
  try { const n = await (q || api("web" + (S ? "?v=" + encodeURIComponent(S.v) : ""))); if (n && !sanaS(n)) throw 0; fallo = false; if (n) { S = n; guardar("cacho_web", n); } } catch (e) { fallo = !S; }
  if (!hoja.open) pintar();
}
async function cargarY() {
  if (!yo().token) return; try { const n = await api("cuenta"); if (sanaY(n)) { Y = n; guardar("cacho_cuenta", Y); } } catch (e) { if (e.st === 401) { Y = null; setYo({ token: null }); guardar("cacho_cuenta", null); } }
  if (!hoja.open) pintar();
}
const todo = () => Promise.all([cargar(), cargarY()]);

/* ---------- secciones ---------- */
const ORDEN = ["inicio", "cortes", "reservar", "tienda", "fijo", "cuenta"], ANTES = { curso: "tienda", tarjeta: "cuenta" };   // enlaces viejos
let actual = "inicio"; const ruta = [];   // por dónde vino, para volver a la sección anterior
function ir(v, primera) {
  if (v === "curso") st.tt = "curso"; v = ANTES[v] || v; if (!ORDEN.includes(v)) v = "inicio";
  const atras = ORDEN.indexOf(v) < ORDEN.indexOf(actual); actual = v;
  $$("[data-v]").forEach(s => { s.classList.toggle("on", s.dataset.v === v); s.classList.toggle("atras", atras); });
  $$(".barra a, .yo").forEach(a => a.getAttribute("href") === "#" + v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  $("#atras").hidden = v === "inicio"; document.body.classList.toggle("eninicio", v === "inicio");
  if (ruta.at(-2) === v) ruta.pop(); else if (ruta.at(-1) !== v) ruta.push(v);
  if (!primera) scrollTo(0, 0);
  if (v === "cuenta" && !primera) cargarY();
  pintar(); mirar(); if (v === "cortes") pista.scrollLeft = st.ci * pista.clientWidth;
}
/* "Deslizá": aparece arriba de la barra cuando queda algo más abajo y se va apenas la persona desliza */
const SIGUE = { inicio: "Deslizá: sus cortes, el local y más", cortes: "Deslizá para reservar", reservar: "Deslizá: abajo están los horarios", tienda: "Deslizá para ver más", fijo: "Deslizá para elegir la hora", cuenta: "Deslizá para ver tu tarjeta" }, bSigue = $("#sigue");
function sigue() { const h = document.documentElement.scrollHeight - innerHeight - scrollY, si = scrollY < 14 && h > 26; if (si && bSigue.firstChild.textContent !== SIGUE[actual]) bSigue.firstChild.textContent = SIGUE[actual]; bSigue.classList.toggle("si", si); }
bSigue.onclick = () => { const a = actual === "inicio" ? $("#sus").getBoundingClientRect().top + scrollY - 70 : scrollY + innerHeight * .7; scrollTo({ top: a, behavior: quieto ? "auto" : "smooth" }); };
addEventListener("scroll", sigue, { passive: true }); new ResizeObserver(sigue).observe($("#main")); addEventListener("resize", sigue);
/* compartir: abre el menú del celular; donde no existe (varios navegadores dentro de Instagram) copia el link */
$("#compartir").onclick = async () => {
  const url = location.origin + "/";
  if (navigator.share) { try { return await navigator.share({ title: "Cacho Barber", text: "Sacá turno con Cacho Barber", url }); } catch (e) { if (e.name === "AbortError") return; } }
  let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { const t = document.createElement("textarea"); t.value = url; t.style.cssText = "position:fixed;opacity:0;font-size:16px"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch (x) {} t.remove(); }
  avisar(ok ? "Link copiado. Pegalo donde quieras." : "Copiá el link: " + url.replace(/^https?:|\//g, ""));
};
addEventListener("hashchange", () => { if (hoja.open) hoja.close(); ir(location.hash.slice(1)); });
$("#atras").onclick = () => { if (ruta.length > 1) history.back(); else location.hash = "#inicio"; };
addEventListener("pageshow", e => { if (e.persisted) todo(); });

/* ---------- inicio ---------- */
const vale = t => t.k > C.hoy() || (t.k === C.hoy() && t.m + 30 > C.minutos());
/* "10:30" o "10:30 y 11:00" si van de a dos */
const laHora = t => C.hora(t.m) + (t.con ? " y " + C.hora(t.conm) : ""), conQuien = t => t.con ? ". Con " + C.esc(t.con.split(" ")[0]) : "";
const deCorte = t => t.serv === "corte" && t.corte ? C.CORTES[t.corte] : C.servicio(t.serv).n + (t.corte ? ", " + C.CORTES[t.corte].toLowerCase() : "");
/* mismo servicio, mismo día de la semana y la hora más parecida que haya libre */
function igual(u) {
  const dow = C.fecha(u.k).getDay(), cerca = l => l.reduce((a, b) => Math.abs(b - u.m) < Math.abs(a - u.m) ? b : a), ds = [];
  for (let i = 0; i < 22; i++) { const k = C.mas(C.hoy(), i), l = C.libres(k); if (l.length) ds.push({ k, m: cerca(l) }); }
  return ds.find(d => C.fecha(d.k).getDay() === dow) || ds[0] || null;
}
function pintarInicio() {
  pintarSus(); const y = yo(), of = Y && Y.ofertas[0], p = Y && Y.prox.find(vale), u = Y && !p && Y.antes[0], r = S && u && igual(u);
  $("#mio").innerHTML = of ? `<a class="mio" href="/turno?o=${of.id}">${ico("campana")}<span>Se liberó ${C.nombreDia(of.k).toLowerCase()} ${C.hora(of.m)}<small>Tocá para quedártelo</small></span>${ico("der")}</a>`
    : p ? `<a class="mio" href="/turno?c=${p.id}">${ico("cal")}<span>${p.con ? `${C.nombreDia(p.k)}, ${laHora(p)}` : `Tu turno: ${C.nombreDia(p.k).toLowerCase()} ${C.hora(p.m)}`}<small>${p.con ? `Tus turnos con ${C.esc(p.con.split(" ")[0])}${p.conf ? ". Confirmados" : ""}` : p.conf ? "Confirmado" : deCorte(p)}</small></span>${ico("der")}</a>`
    : r ? `<button class="mio" data-repetir="${u.id}">${ico("deshacer")}<span>Repetir tu último corte<small>${deCorte(u)}, ${C.nombreDia(r.k).toLowerCase()} ${C.hora(r.m)}</small></span>${ico("der")}</button>` : "";
  const ds = S ? C.proximos(3) : [];
  $("#libTxt").textContent = fallo ? "No pudimos cargar los horarios" : "Estos están libres, tocá uno";
  $("#tres").innerHTML = fallo ? `<button class="bt lleno" style="grid-column:1/-1" data-otravez>Probar de nuevo</button>` : S ? ds.map(t => `<button class="hr" data-t="${t.k}|${t.m}"><span>${C.nombreDia(t.k, 1)}</span><b class="num">${C.hora(t.m)}</b></button>`).join("") : `<i class="hr esq"></i>`.repeat(3);
}
/* más abajo: tres cortes grandes (los de la web o los que ponga Cacho), el lugar fijo, el local y el curso */
function pintarSus() {
  const f = JSON.stringify(S && S.fotos || {}); if (pintarSus.v !== f) { pintarSus.v = f; $("#tris").innerHTML = ["burst", "mid", "buzz"].map(k => `<button data-ver="${k}"><span class="fo"><img src="${dib(k)}" ${fotoDe("c-" + k) ? "" : `style="--f:${FOCO[k]}%${k === "burst" ? ";--h:20%" : ""}"`} width="900" height="1090" alt="${C.CORTES[k]} hecho por Cacho" loading="lazy"></span><b>${C.CORTES[k]}</b></button>`).join(""); }
  $("#fijoTxt").textContent = `Pagás ${C.pesos(C.precio("fijo"))} en vez de ${C.pesos(C.precio("corte"))}.`; $("#horTxt").innerHTML = C.textoHorario().replace(/\. (?=[A-ZÁÉÍÓÚ])/g, ".<br>");
}
const fotoDe = d => S && S.fotos && S.fotos[d];
{ const f = id => { const x = C.FAMOSOS.find(y => y.id === id); return `<a href="${x.link}" target="_blank" rel="noopener">${id === "chino" ? "El Chino (Q'Lokura)" : x.n}</a>`; }; $("#corto").innerHTML = `Le cortó a ${f("chino")} y a ${f("fran")}`; }
const GOOGLE = "https://www.google.com/maps/search/?api=1&query=CACHO%20BARBER%20Marcos%20Ju%C3%A1rez&query_place_id=ChIJBa2vYwB_yZUR0Qe1z-NuvCA";
/* ---------- reservar ---------- */
const FRANJAS = [["A la mañana", m => m < 780], ["A la tarde", m => m >= 780 && m < 1140], ["A la noche", m => m >= 1140]];   // "Mañana" solo es el día que sigue
/* día completo en el que todavía se puede esperar un lugar */
const espera = k => !C.cierra(k) && C.lugares(C.fecha(k).getDay()).some(m => k > C.hoy() || m > C.minutos() + 60);
/* mañana, tarde o noche: se ve una por vez y no hace falta bajar */
function porFranja(l, boton) {
  const fs = FRANJAS.map(([n, q], i) => ({ n, i, a: l.filter(q) })).filter(f => f.a.length), f = fs.find(x => x.i === st.fj) || fs[0];
  return `${fs.length > 1 ? `<div class="pest">${fs.map(x => `<button data-fj="${x.i}" aria-pressed="${x === f}">${x.n}<small>${x.a.length} ${x.a.length === 1 ? "libre" : "libres"}</small></button>`).join("")}</div>` : ""}<div class="horas num">${f.a.map(boton).join("")}</div>`;
}
function pintarReservar() {
  const libres = k => st.dos ? C.libresDos(k) : C.libres(k);
  $$("[data-dos]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.dos === "1") === st.dos));
  $("#serv").innerHTML = C.SERV.map(s => `<button class="op" role="radio" aria-checked="${s.id === st.serv}" data-serv="${s.id}"><span>${s.n}</span><b class="num">${C.pesos(C.precio(s.id))}${s.d ? ` <small>${s.d.toLowerCase()}</small>` : ""}</b></button>`).join("");
  $("#quiero").hidden = !st.corte; $("#quiero").innerHTML = st.corte ? `<div class="quiero"><img src="${dib(st.corte, 1)}" width="36" height="36" alt=""><span>${C.CORTES[st.corte]}</span><button class="x" data-sincorte aria-label="Quitar este corte">${ico("x")}</button></div>` : "";
  if (!S) { $("#dias").innerHTML = fallo ? "" : `<i class="dia esq"></i>`.repeat(5); $("#horas").innerHTML = fallo ? `<p class="dato">No pudimos cargar los horarios.</p><button class="bt" data-otravez>Probar de nuevo</button>` : ""; return; }
  const h = C.hoy(), ds = []; for (let i = 0; i < 15; i++) { const k = C.mas(h, i), l = libres(k), uno = st.dos && !l.length && C.libres(k).length > 0; if (!C.horario(C.fecha(k).getDay()).on || (i === 0 && !l.length && !uno && !espera(k))) continue; ds.push({ k, l, uno, e: !l.length && !uno && espera(k) }); }
  if (!st.k || !ds.some(d => d.k === st.k && (d.l.length || d.e || d.uno))) st.k = (ds.find(d => d.l.length) || {}).k;
  const x = $("#dias").scrollLeft;
  $("#dias").innerHTML = ds.map(d => `<button class="dia" data-k="${d.k}" aria-pressed="${d.k === st.k}" ${d.l.length || d.e || d.uno ? "" : "disabled"}>${C.nombreDia(d.k, 1)}<small>${d.l.length ? d.l.length + (d.l.length === 1 ? " libre" : " libres") : d.uno ? "Para uno" : d.e ? "Completo" : "Cerrado"}</small></button>`).join("");
  $("#dias").scrollLeft = x;
  const l = st.k ? libres(st.k) : [], ya = Y && Y.espera.find(e => e.k === st.k), uno = st.dos && !l.length && st.k && C.libres(st.k).length;
  $("#horas").innerHTML = l.length ? porFranja(l, m => `<button data-t="${st.k}|${m}">${C.hora(m)}${st.dos ? `<small>y ${C.hora(m + C.PASO)}</small>` : ""}</button>`) + (!st.dos && espera(st.k) && l.length < 5 ? `<button class="ln" data-espera="${st.k}">Ninguno me sirve, avisame si se libera otro</button>` : "")
    : uno ? `<div class="caja"><h3>${C.nombreDia(st.k)} no quedan dos turnos seguidos</h3><p>Probá otro día, o sacá un turno para uno solo.</p><button class="bt lleno" data-dos="0">Ver turnos para uno</button></div>`
    : st.k ? `<div class="caja"><h3>${C.nombreDia(st.k)} está completo</h3><p>${ya ? "Ya estás en la lista. Si alguien cancela, te avisamos." : st.dos ? "Probá otro día. Si te sirve un turno para uno solo, te avisamos cuando se libere." : "Si alguien cancela, el lugar se le ofrece al primero de la lista."}</p>${ya ? "" : `<button class="bt lleno" data-espera="${st.k}">${ico("campana")}Avisame si se libera</button>`}</div>`
    : `<p class="dato">No quedan turnos en estos días. Escribile a Cacho por WhatsApp.</p>`;
}

/* ---------- cortes: clientes reales, de espaldas o de costado ---------- */
const VIDEO = { burst: "DUmB88Hj5NO", buzz: "DVBjCnJgN9X", mid: "DSD7C52D9IN", mullet: "DSazfp-D7gs", modern: "DRSIOUbAIPX", text: "DQKeTVGD_aS" };
const ESES = { burst: "El degradé rodea la oreja, atrás queda largo.", buzz: "Todo a máquina, corto y parejo.", mid: "Degradé desde la mitad, volumen arriba.", mullet: "Corto a los costados, largo en la nuca.", modern: "Nuca más larga y textura arriba.", text: "Arriba con movimiento, costados prolijos." };
const dib = (k, chica) => fotoDe("c-" + k) ? "/api/foto/" + fotoDe("c-" + k) : `img/r-${k}${chica ? "-m" : ""}.webp?v=2`;
const FOCO = { burst: 52, buzz: 46, mid: 70, mullet: 78, modern: 100, text: 32 };   // para que la cabeza entre entera en cualquier celular
const CL = Object.keys(C.CORTES), pista = $("#pista");
function pintarCortes() {
  const f = JSON.stringify(S && S.fotos || {}); if (pintarCortes.v !== f) { pintarCortes.v = f;
    pista.innerHTML = CL.map((k, i) => `<img data-z src="${dib(k)}" ${fotoDe("c-" + k) ? "" : `style="--f:${FOCO[k]}%${k === "burst" ? ";--h:6%" : ""}"`} width="900" height="1090" alt="${C.CORTES[k]} hecho por Cacho" ${i ? 'loading="lazy"' : ""}>`).join("");
    $("#minis").innerHTML = CL.map((k, i) => `<button data-ci="${i}" aria-label="${C.CORTES[k]}"><img src="${dib(k, 1)}" width="200" height="250" alt="" loading="lazy"></button>`).join(""); }
  verCorte(st.ci);
}
function verCorte(i) { st.ci = i; const k = CL[i]; $("#cNom").textContent = C.CORTES[k]; $("#cDes").textContent = ESES[k]; $("#cVer").href = `https://www.instagram.com/reel/${VIDEO[k]}/`; $("#cPedir").dataset.quiero = k; $$("#minis button").forEach((b, j) => b.setAttribute("aria-pressed", j === i)); }
pista.addEventListener("scroll", () => { const i = Math.round(pista.scrollLeft / pista.clientWidth); if (i !== st.ci && CL[i]) verCorte(i); }, { passive: true });

/* ---------- fijo ---------- */
const DS = () => [1, 2, 3, 4, 5, 6, 0].filter(d => C.horario(d).on);
const losDias = d => C.DIAS[d] + (d % 6 ? "" : "s");
function pintarFijo() {
  $("#gana").innerHTML = [`Pagás ${C.pesos(C.precio("fijo"))} en vez de ${C.pesos(C.precio("corte"))}`, "Todas las semanas, mismo día y hora", "Un corte gratis en el mes de tu cumpleaños"].map(t => `<li>${ico("ok")}${t}</li>`).join("");
  // mientras nadie eligió un día, abre en el primero que tenga lugar, empezando por hoy
  if (st.dow == null || st.solo) { const o = DS(), i = Math.max(0, o.indexOf(C.fecha(C.hoy()).getDay())), v = [...o.slice(i), ...o.slice(0, i)]; st.solo = true; st.dow = (S ? v.find(d => C.libresFijo(d).horas.length) : null) ?? v[0]; }
  if (!DS().includes(st.dow)) st.dow = DS()[0];
  $("#sem").style.gridTemplateColumns = `repeat(${DS().length},1fr)`;
  $("#sem").innerHTML = DS().map(d => `<button data-dow="${d}" aria-pressed="${d === st.dow}">${C.DIAS3[d]}</button>`).join("");
  if (!S) { $("#fhoras").innerHTML = fallo ? `<p class="dato">No pudimos cargar los horarios.</p><button class="bt" style="margin-top:12px" data-otravez>Probar de nuevo</button>` : ""; return; }
  const l = C.libresFijo(st.dow).horas;
  $("#fhoras").innerHTML = l.length ? `<p class="libre">Todos los ${losDias(st.dow)} a las</p>${porFranja(l, m => `<button data-fm="${m}">${C.hora(m)}</button>`)}` : `<p class="dato">Los ${losDias(st.dow)} están completos. Probá otro día.</p>`;
}

/* ---------- tienda ---------- */
/* los dos de muestra llevan fotos reales de una gorra y una remera lisas; si Cacho carga algo sin foto, va el nombre en grande */
const fotoProd = p => p.foto || p.ej ? `<img data-z src="${p.ej ? `img/m-${p.dibujo}.webp` : `/api/foto/${p.id}`}" width="680" height="607" alt="${C.esc(p.nombre)}" loading="lazy">` : `<span class="dib">${C.esc(p.nombre)}</span>`;
function pintarTienda() {
  $$("[data-tt]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tt === st.tt)); $("#tRopa").hidden = st.tt !== "ropa"; $("#tCurso").hidden = st.tt !== "curso"; pintarCurso();
  const l = S ? S.productos : [], mios = Y ? Y.pedidos : []; $("#tNota").textContent = l.some(p => p.ej) ? "De muestra. Acá Cacho pone sus gorras y su ropa: las apartás y las pagás en el local." : "Lo apartás acá y lo pagás en el local.";
  $("#prods").innerHTML = l.map(p => `<article class="prod">${fotoProd(p)}<h3>${C.esc(p.nombre)}</h3><p class="num"><b>${C.pesos(p.precio)}</b>${p.ej ? "<small>De muestra</small>" : p.stock < 1 ? "<small>Agotado</small>" : p.stock < 3 ? `<small>${p.stock === 1 ? "Queda 1" : "Quedan " + p.stock}</small>` : ""}</p>${p.detalle ? `<p class="chico">${C.esc(p.detalle)}</p>` : ""}<button class="bt lleno" data-prod="${p.id}" ${p.stock < 1 ? "disabled" : ""}>Apartar</button></article>`).join("") || (S ? `<p class="dato">Por ahora no hay nada cargado.</p>` : "");
  $("#apart").innerHTML = mios.length ? `<h3 class="sec">Lo que tenés apartado</h3>${filasPedidos(mios)}` : "";
}
const filasPedidos = l => `<div class="ops">${l.map(p => `<div class="op"><span>${C.esc(p.que)}<br><small>${C.pesos(p.precio)}, pagás en el local</small></span><button class="ln" style="margin-left:auto" data-soltar="${p.id}">Ya no lo quiero</button></div>`).join("")}</div>`;
function hojaProd(id) {
  const p = S.productos.find(x => x.id === id); if (!p) return; if (p.ej) return avisar("Es de muestra. Cacho carga los suyos desde el panel.");
  abrir(`${cab("Apartar " + C.esc(p.nombre))}<form class="ops" id="fp" novalidate style="gap:14px"><p>Te lo guarda Cacho. Lo pagás en el local: <b class="num">${C.pesos(p.precio)}</b>.</p>${campos(yo())}<p class="er g" hidden></p><button class="bt lleno">Apartar</button>${legal}</form>`);
  enviar($("#fp"), async v => { await api("apartar", { prod: id, ...v }); setYo(v); await todo(); hoja.close(); pintar(); avisar(`Listo. ${p.nombre}, a tu nombre`); });
}

/* ---------- curso ---------- */
function pintarCurso() {
  const c = S ? S.curso : {}, d = c.inicio && C.fecha(c.inicio), mio = Y && Y.curso;
  $("#cursoD").innerHTML = !S ? "" : `<dl class="ficha"><div><dt>Empieza</dt><dd>${d ? `${C.cap(C.DIAS[d.getDay()])} ${d.getDate()} de ${C.MESES[d.getMonth()]}` : "Fecha a confirmar"}</dd></div><div><dt>Lugares</dt><dd>${c.quedan == null ? "Uno a uno" : c.quedan === 0 ? "Completo" : c.quedan === 1 ? "Queda 1" : "Quedan " + c.quedan}</dd></div></dl>${c.ej ? `<p class="chico">Fecha y lugares de ejemplo.</p>` : ""}
    ${mio ? `<p class="caja" style="margin:0"><b>Ya estás anotado.</b><br>Cacho te escribe por WhatsApp.</p>` : c.on && c.quedan !== 0 ? `<button class="bt lleno" data-curso>Anotarme al curso</button>` : ""}`;
}
function hojaCurso() {
  abrir(`${cab("Anotarme al curso")}<form class="ops" id="fu" novalidate style="gap:14px"><p>No se paga nada ahora. Cacho te escribe para contarte precio y horarios.</p>${campos(yo())}<p class="er g" hidden></p><button class="bt lleno">Anotarme</button>${legal}</form>`);
  enviar($("#fu"), async v => { await api("curso", v); setYo(v); await todo(); pintar(); abrir(`${cab("Ya estás anotado")}<p>Cacho te escribe por WhatsApp al ${C.esc(v.tel)}.</p><button class="bt lleno" data-cerrar>Entendido</button>`); });
}

/* ---------- mi cuenta ---------- */
const PANAL = `<svg class="h" viewBox="0 0 100 115.47" aria-hidden="true"><path d="M50 1.4 98.8 29.5v56.4L50 114.1 1.2 85.9V29.5Z"/></svg>`;
const sellos = (n, t) => { const por = t.cada > 12 ? 6 : t.cada > 6 ? Math.ceil(t.cada / 2) : t.cada, corre = i => { let f = 0, j = i; while (j >= por) { j -= por; f++; } return f % 2 && !j; }; return `<div class="tarj"><div class="tarj-c"><b class="disp">${n >= t.cada ? "¡Te lo ganaste!" : `${n} de ${t.cada}`}</b><span>${C.esc(t.premio)}</span></div><ol style="--n:${por}" aria-label="${n} de ${t.cada} cortes">${Array.from({ length: t.cada }, (_, i) => `<li class="${i < n ? "ya" : ""} ${i === t.cada - 1 ? "pr" : ""} ${corre(i) ? "co" : ""}">${PANAL}${ico(i === t.cada - 1 ? "regalo" : "tijera")}</li>`).join("")}</ol><p>${n >= t.cada ? "Pedíselo a Cacho en tu próximo turno." : n ? `${t.cada - n === 1 ? "Falta 1 corte" : `Faltan ${t.cada - n} cortes`}.` : `Cada ${t.cada} cortes. Se suman solos.`}</p></div>`; };
const fila = (href, a, b, d = "") => `<a class="op" href="${href}"><span>${a}${b ? `<br><small>${b}</small>` : ""}</span>${d}${ico("der")}</a>`;
function pintarCuenta() {
  $("#hola").textContent = Y ? "Hola, " + Y.nombre.split(" ")[0] : "Mi cuenta";
  const t = S && S.tarjeta && S.tarjeta.on ? S.tarjeta : null, y = yo();
  if (!Y) { $("#cta").innerHTML = `<div class="cols"><div><p class="dato" style="margin-top:0">${y.token ? "Cargando tus turnos." : "Se arma sola con tu primer turno, sin contraseña. Acá ves tus turnos, repetís tu corte y juntás para el premio."}</p>${y.token ? "" : `<div class="acc"><a class="bt r lleno" href="#reservar">${ico("cal")}Reservar turno</a><a class="ln" style="justify-self:center" target="_blank" rel="noopener" href="${C.waLink(C.TEL, "Hola Cacho! Cambié de celular. ¿Me mandás el enlace de mi cuenta?")}">Cambié de celular</a></div>`}</div><div>${t ? sellos(0, t) : ""}</div></div>`; return; }
  const fr = { todo: "a cualquier hora", tarde: "a la tarde", manana: "a la mañana" }, px = Y.prox.filter(vale), of = Y.ofertas;
  $("#cta").innerHTML = `<div class="cols"><div>
    ${of.length || px.length || Y.fijos.length || Y.espera.length ? `<div class="ops">${of.map(o => fila("/turno?o=" + o.id, `Se liberó ${C.nombreDia(o.k).toLowerCase()} ${C.hora(o.m)}`, "Tocá para quedártelo")).join("")}${px.map(p => fila("/turno?c=" + p.id, `${C.nombreDia(p.k)}, ${laHora(p)}`, deCorte(p) + conQuien(p) + (p.conf ? ". Confirmado" : ""))).join("")}${Y.fijos.map(f => `<button class="op" data-mifijo="${f.id}"><span>Todos los ${losDias(f.dow)}, ${C.hora(f.m)}<br><small>Turno fijo</small></span>${ico("der")}</button>`).join("")}${Y.espera.filter(e => e.estado === "espera").map(e => `<div class="op"><span>${C.nombreDia(e.k)}, ${fr[e.franja]}<br><small>En lista de espera</small></span></div>`).join("")}</div>` : `<p class="dato" style="margin-top:0">No tenés turnos pedidos.</p>`}
    ${px.length ? "" : `<a class="bt r lleno" style="margin-top:14px" href="#reservar">${ico("cal")}Reservar turno</a>`}
    ${Y.antes.length ? `<h3 class="sec">Repetir un corte</h3><div class="ops">${Y.antes.filter((a, i, l) => l.findIndex(b => b.serv === a.serv && b.corte === a.corte) === i).slice(0, 3).map(a => `<button class="op" data-repetir="${a.id}"><span>${deCorte(a)}<br><small>${C.fecha(a.k).getDate()} de ${C.MESES[C.fecha(a.k).getMonth()]}</small></span><b class="lb">Repetir</b></button>`).join("")}</div>` : ""}
    ${Y.pedidos.length ? `<h3 class="sec">Apartado para vos</h3>${filasPedidos(Y.pedidos)}` : ""}${Y.curso ? `<h3 class="sec">Curso de barbería</h3><p>Estás anotado. Cacho te escribe por WhatsApp.</p>` : ""}</div>
    <div>${t ? sellos(Math.min(Y.sellos, t.cada), t) : ""}${av === "si" ? `<button class="bt b2 lleno" style="margin-top:14px" data-avisos>${ico("campana")}Avisarme acá</button><p class="chico" style="margin-top:8px">El día antes de tu turno y si se libera un lugar.</p>` : ""}
    <div class="dosln" style="margin-top:14px"><button class="ln" data-otro>Salir de mi cuenta</button><button class="ln" data-borrar>Borrar mis datos</button></div></div></div>`;
}
function hojaMiFijo(id) {
  const f = Y.fijos.find(x => x.id === id), ds = []; for (let k = f.desde > C.hoy() ? f.desde : C.hoy(); ds.length < 4; k = C.mas(k, 1)) if (C.fecha(k).getDay() === f.dow && (k > C.hoy() || f.m > C.minutos())) ds.push(k);
  abrir(`${cab(`${C.cap(losDias(f.dow))}, ${C.hora(f.m)}`)}<p>¿Una semana no podés? Tocala y liberala o cambiale la hora.</p><div class="ops">${ds.map(k => f.saltos.includes(k) ? `<div class="op" style="opacity:.6"><span>${C.nombreDia(k)}</span><b>No vas</b></div>` : fila(`/turno?c=${id}@${k}`, `${C.nombreDia(k)} de ${C.MESES[C.fecha(k).getMonth()]}`, "")).join("")}</div><button class="ln" style="justify-self:center" data-anular="${id}">Dar de baja el turno fijo</button>`);
}
function hojaRepetir(id) { const u = Y && Y.antes.find(a => a.id === id), r = u && igual(u); if (!r) return avisar("No quedan turnos en estos días"); st.serv = u.serv; st.corte = u.corte || null; st.dos = false; hojaTurno(r.k, r.m); }

const dibujar = () => ({ inicio: pintarInicio, cortes: pintarCortes, reservar: pintarReservar, fijo: pintarFijo, tienda: pintarTienda, cuenta: pintarCuenta }[actual])();
/* si algo guardado traba el dibujo, se tira y se pide de nuevo: la web nunca queda sin horarios */
function pintar() {
  try { dibujar(); }
  catch (e) { console.warn(e); if (pintar.limpio) return; pintar.limpio = 1; S = Y = null; guardar("cacho_web", null); guardar("cacho_cuenta", null); try { dibujar(); } catch (x) {} setTimeout(todo); }
}

/* ---------- hoja ---------- */
const hoja = $("#hoja"); atrasCierra(hoja);
function abrir(html) { hoja.innerHTML = `<div class="hoja">${html}</div>`; hoja.scrollTop = 0; if (!hoja.open) hoja.showModal(); }
const cab = t => `<div class="hoja-c"><h2 id="hojaT">${t}</h2><button class="x" data-cerrar aria-label="Cerrar">${ico("x")}</button></div>`;
hoja.addEventListener("click", e => { if (e.target === hoja) hoja.close(); });
hoja.addEventListener("close", () => { document.body.append(aviso); pintar(); });
hoja.addEventListener("input", e => { const s = e.target.parentElement.querySelector(".er"); if (s) { s.hidden = true; e.target.removeAttribute("aria-invalid"); } });
const campos = (y, extra = "") => `<label class="cp">Nombre<input name="nombre" autocomplete="name" value="${C.esc(y.nombre || "")}" required maxlength="40"><span class="er" hidden></span></label>
  <label class="cp">WhatsApp<input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="3472 123456" value="${C.esc(y.tel || "")}" required maxlength="20"><span class="er" hidden></span></label>${extra}`;
const legal = `<p class="chico">Al confirmar aceptás los <a href="legal.html" target="_blank">términos y la política de privacidad</a>.</p>`;
/* valida, manda y si algo sale mal lo dice ahí mismo */
function enviar(f, fn) {
  f.onsubmit = e => { e.preventDefault(); const v = validar(f), g = $(".er.g", f); if (!v) return; if (g) g.hidden = true;
    conBoton($("button.bt.lleno:not([type=button])", f), async () => { try { await fn(v); } catch (x) { if (x.st === 409) { cargar(); } if (g && f.isConnected) { g.textContent = x.message; g.hidden = false; g.scrollIntoView({ block: "nearest" }); } else avisar(x.message); } }); };
}
/* un renglón por persona: qué se hace y cuánto sale. "Cambiar" abre los otros servicios ahí mismo */
function renglon(id, quien, serv, extra) {
  const s = C.servicio(serv);
  return `<div class="ops" data-reng="${id}"><button type="button" class="op"><span>${quien ? `<small>${quien}</small><br>` : ""}${s.n}${extra ? ` <small>${extra}</small>` : ""}</span><b class="num">${C.pesos(C.precio(s.id))}</b><span class="lb">Cambiar</span></button>
    <div class="ops" role="radiogroup" aria-label="Servicio" hidden>${C.SERV.map(x => `<button type="button" class="op" role="radio" aria-checked="${x.id === serv}" data-hs="${x.id}"><span>${x.n}</span><b class="num">${C.pesos(C.precio(x.id))}</b></button>`).join("")}</div></div>`;
}
function hojaTurno(k, m) {
  const y = yo(), puede = C.libresDos(k).includes(m), dos = st.dos && puede, h2 = m + C.PASO;
  abrir(`${cab(`${C.nombreDia(k)}, ${C.hora(m)}${dos ? " y " + C.hora(h2) : ""}`)}
    <form class="ops" id="ft" novalidate style="gap:14px">
      ${puede ? `<div class="pest"><button type="button" data-sd="0" aria-pressed="${!dos}">Voy yo</button><button type="button" data-sd="1" aria-pressed="${dos}">Somos dos</button></div>` : ""}
      ${renglon(1, dos ? `Vos, ${C.hora(m)}` : "", st.serv, st.corte ? C.CORTES[st.corte] : "")}${dos ? renglon(2, `Quien va con vos, ${C.hora(h2)}`, st.serv2, "") : ""}
      ${campos(y, dos ? `<label class="cp">Nombre de quien va con vos<input name="otro" autocomplete="off" value="${C.esc(st.n2)}" required maxlength="40"><span class="er" hidden></span></label>` : "")}<p class="er g" hidden></p>
      <button class="bt lleno">${dos ? "Confirmar los dos turnos" : "Confirmar turno"}</button><p class="chico">${dos ? `Son <b class="num">${C.pesos(C.precio(st.serv) + C.precio(st.serv2))}</b> entre los dos, pagan en el local.` : "Pagás en el local."} Al confirmar aceptás los <a href="legal.html" target="_blank">términos y la política de privacidad</a>.</p>
    </form>`);
  const otra = f => { guardarCampos(); f(); const t = hoja.scrollTop; hojaTurno(k, m); hoja.scrollTop = t; };
  $$("[data-reng]", hoja).forEach(r => { const [ab, li] = r.children; ab.onclick = () => { ab.hidden = true; li.hidden = false; }; $$("[data-hs]", li).forEach(b => b.onclick = () => otra(() => st[r.dataset.reng === "1" ? "serv" : "serv2"] = b.dataset.hs)); });
  $$("[data-sd]", hoja).forEach(b => b.onclick = () => otra(() => st.dos = b.dataset.sd === "1"));
  enviar($("#ft"), async v => {
    const otro = dos ? { nombre: $("#ft").otro.value.trim(), serv: st.serv2 } : null;
    const r = await api("reservar", { k, m, serv: st.serv, corte: st.corte, otro, ...v }); setYo({ ...v, serv: st.serv }); st.corte = null; st.dos = false; st.n2 = ""; listo(r.turno); todo();
  });
}
function guardarCampos() { const f = $("form", hoja); if (f) setYo({ nombre: f.nombre.value.trim(), tel: f.tel.value.trim() }); if (f && f.otro) st.n2 = f.otro.value.trim(); }
function validar(f) {
  const nombre = f.nombre.value.trim(), tel = f.tel.value.trim(); let mal = null;
  const er = (i, t) => { const s = i.parentElement.querySelector(".er"); s.textContent = t || ""; s.hidden = !t; i.setAttribute("aria-invalid", !!t); if (t && !mal) mal = i; };
  er(f.nombre, nombre.length < 2 ? "Poné tu nombre para anotarte." : ""); er(f.tel, C.telWa(tel) ? "" : "Revisá el número: va con característica, por ejemplo 3472 123456."); if (f.otro) er(f.otro, f.otro.value.trim().length < 2 ? "Poné el nombre de quien va con vos." : "");
  if (mal) { mal.focus(); return null; } return { nombre, tel };
}
const esPrueba = C.OFICIAL ? "" : `<p class="chico"><b>Es una prueba.</b> Todavía no es la web oficial de Cacho.</p>`;
/* sin condicionar nada: se la pide a todos, y solo cuenta la de quien ya se cortó con él */
const gracias = () => S && S.google ? `<div class="gracias"><span class="est" aria-hidden="true">${ico("estrella").repeat(5)}</span><h3>¡Gracias por elegir a Cacho!</h3><p>Si ya te cortaste con él, le serviría mucho que dejes tu reseña.</p><a class="bt lleno" target="_blank" rel="noopener" href="${C.esc(S.google)}">Dejar mi reseña en Google</a></div>` : "";
const btAvisos = t => av === "si" ? `<button class="bt lleno" data-avisos>${ico("campana")}${t}</button>` : "";
function listo(r) {
  const s = C.servicio(r.serv), d = C.fecha(r.k), pr = S.productos.filter(p => !p.ej && p.stock > 0).slice(0, 6), b2 = av === "si" ? "b2" : "";
  abrir(`${cab("Listo, " + C.esc(r.nombre.split(" ")[0]))}
    <div class="disp cuando ${r.con ? "par" : ""}"><span>${C.nombreDia(r.k)}</span>${C.hora(r.m)}${r.con ? ` y ${C.hora(r.con.m)}` : ""}</div>
    <p>${r.con ? `Primero vos, después ${C.esc(r.con.nombre.split(" ")[0])}. ${C.pesos(C.precio(r.serv) + C.precio(r.con.serv))} entre los dos, en el local.` : `${s.n}${r.corte ? ", " + C.CORTES[r.corte].toLowerCase() : ""}. ${C.pesos(C.precio(r.serv))} en el local.`}<br>Belgrano 1525. Código <b class="num">${r.id}</b></p>${gracias()}${esPrueba}
    ${btAvisos("Recordámelo el día antes")}<button class="bt ${b2} lleno" id="ag">Guardar en mi calendario</button>
    ${pr.length ? `<div><h3 class="sec" style="margin:4px 0 8px">¿Te apartamos algo?</h3><div class="mini">${pr.map(p => `<button data-llevo="${p.id}">${fotoProd(p)}<b>${C.esc(p.nombre)}</b><span class="num">${C.pesos(p.precio)}</span></button>`).join("")}</div></div>` : ""}
    <div class="dosln">${d.getDay() && !r.con ? `<button class="ln" id="af">Dejarlo fijo todas las semanas</button>` : ""}<a class="ln" href="/turno?c=${r.id}">Cambiar o cancelar</a></div>`);
  $("#ag").onclick = () => calendario(r, s.n);
  const af = $("#af"); if (af) af.onclick = () => { st.dow = d.getDay(); st.solo = false; hoja.close(); location.hash = "#fijo"; pintar(); };
  $$("[data-llevo]", hoja).forEach(b => b.onclick = () => conBoton(b, async () => { const y = yo(); try { await api("apartar", { prod: b.dataset.llevo, turno: r.id, nombre: y.nombre, tel: y.tel }); $("span:last-child", b).textContent = "Apartado"; b.classList.add("ya"); b.onclick = null; todo(); } catch (e) { avisar(e.message); } }));
}
function hojaEspera(k) {
  const v = yo(), dib = () => {
    const l = C.lugares(C.fecha(k).getDay()), ops = [["todo", "Cualquier hora"], ...(l.some(m => m < 780) && !(k === C.hoy() && C.minutos() > 700) ? [["manana", "Mañana"]] : []), ["tarde", "Tarde"]];
    abrir(`${cab(C.nombreDia(k))}<form class="ops" id="fe" novalidate style="gap:14px"><p>Si alguien cancela, te guardamos el lugar un rato para que lo tomes.</p><div class="ops" style="grid-template-columns:repeat(${ops.length},1fr)" role="radiogroup" aria-label="Cuándo podés">${ops.map(([i, n]) => `<button type="button" class="op" style="justify-content:center;padding:4px;text-align:center" role="radio" aria-checked="${i === st.fr}" data-fr="${i}">${n}</button>`).join("")}</div>${campos(v)}<p class="er g" hidden></p><button class="bt lleno">Avisame si se libera</button>${legal}</form>`);
    $$("[data-fr]", hoja).forEach(b => b.onclick = () => { st.fr = b.dataset.fr; $$("[data-fr]", hoja).forEach(x => x.setAttribute("aria-checked", x === b)); });
    enviar($("#fe"), async w => { const r = await api("espera", { k, franja: st.fr, serv: st.serv, corte: st.corte, ...w }); setYo(w); await cargarY(); abrir(`${cab("Estás en la lista")}<div class="disp" style="font-size:clamp(34px,10.5vw,48px);line-height:1">${C.nombreDia(k)}<br>${r.espera.lugar === 1 ? "primero" : "puesto " + r.espera.lugar}</div><p>${av === "ya" ? "Si se libera un lugar, te llega un aviso a este celular." : av === "si" ? "Activá los avisos y te enterás al instante. Si no, Cacho te escribe por WhatsApp." : "Si se libera un lugar, Cacho te escribe por WhatsApp."}</p>${esPrueba}${btAvisos("Avisarme acá") || `<button class="bt lleno" data-cerrar>Entendido</button>`}`); });
  }; dib();
}
function hojaFijo(m) {
  const y = yo(), dia = C.DIAS[st.dow];
  abrir(`${cab(`${C.cap(dia)}, ${C.hora(m)}`)}
    <form class="ops" id="ff" novalidate style="gap:14px"><p>Todas las semanas, a ${C.pesos(C.precio("fijo"))} el corte.</p>
    ${campos(y, `<label class="cp">Mes de tu cumpleaños, para el corte gratis<select name="cumple"><option value="">Prefiero no decirlo</option>${C.MESES.map((n, i) => `<option value="${i + 1}" ${y.cumple == i + 1 ? "selected" : ""}>${C.cap(n)}</option>`).join("")}</select></label>`)}
    <p class="er g" hidden></p><button class="bt lleno">Pedir mi lugar</button>${legal}</form>`);
  enviar($("#ff"), async v => {
    const cumple = +$("#ff").cumple.value || null, { fijo: r } = await api("fijo", { dow: st.dow, m, ...v, cumple }); setYo({ ...v, cumple });
    abrir(`${cab("Ese lugar es tuyo")}<div class="disp" style="font-size:clamp(34px,10.5vw,48px);line-height:1">${C.cap(dia)}<br>${C.hora(m)}</div>
      <p>Arrancás el ${C.fecha(r.desde).getDate()} de ${C.MESES[C.fecha(r.desde).getMonth()]} y sigue todas las semanas. Si una no podés, la liberás desde Mi cuenta. Código <b>${r.id}</b></p>${gracias()}${esPrueba}
      ${btAvisos("Recordámelo el día antes")}<button class="bt ${av === "si" ? "b2" : ""} lleno" id="ag">Guardar en mi calendario</button><button class="ln" style="justify-self:center" data-anular="${r.id}">Dar de baja el turno fijo</button>`);
    $("#ag").onclick = () => calendario({ k: r.desde, m, id: r.id }, "Corte", true); todo();
  });
}
function calendario(r, n, semanal) {
  const p = x => String(x).padStart(2, "0"), f = m => r.k.replace(/-/g, "") + "T" + p(Math.floor(m / 60)) + p(m % 60) + "00";
  const t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cacho Barber//ES", "BEGIN:VEVENT", "UID:" + r.id + "@cachobarber", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART:" + f(r.m), "DTEND:" + f(r.m + (r.con ? 60 : 30)), semanal ? "RRULE:FREQ=WEEKLY" : "", "SUMMARY:" + n + " con Cacho", "LOCATION:Av. Belgrano 1525\\, Marcos Juárez", "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Turno con Cacho", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/calendar" })); a.download = "turno-cacho.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function hojaCancelar(tipo) {
  const baja = tipo === "baja", mios = Y ? (baja ? Y.fijos : Y.prox.filter(vale).concat(Y.fijos)) : [];
  abrir(`${cab(baja ? "Baja de servicio" : "Cancelar turno")}
    ${mios.length ? `<div class="ops">${mios.map(t => `<button class="op" data-anular="${t.id}"><span>${t.dow != null ? "Fijo, " + C.DIAS[t.dow] : C.nombreDia(t.k)}, ${laHora(t)}</span><b class="lb">${t.dow != null ? "Dar de baja" : "Cancelar"}</b></button>`).join("")}</div><p>¿No está acá? Ponelo con el código.</p>` : `<p>${baja ? "Das de baja tu turno fijo cuando quieras, sin costo." : "Cancelás cuando quieras, sin costo."} Poné el código que te dimos al reservar.</p>`}
    <form class="ops" id="fc" novalidate style="gap:14px"><label class="cp">Código<input name="cod" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="${baja ? "FJ-123456" : "CB-123456"}" maxlength="12"><span class="er" hidden></span></label><button class="bt lleno">${baja ? "Dar de baja" : "Cancelar turno"}</button></form>
    <a class="ln" style="justify-self:center" target="_blank" rel="noopener" href="${C.waLink(C.TEL, baja ? "Hola Cacho, quiero dar de baja mi turno fijo." : "Hola Cacho, quiero cancelar mi turno.")}">No tengo el código</a>`);
  $("#fc").onsubmit = e => { e.preventDefault(); const i = e.target.cod, b = $("button", e.target); conBoton(b, async () => { try { await anular(i.value.trim().toUpperCase()); } catch (x) { const s = i.nextElementSibling; s.textContent = x.message; s.hidden = false; i.setAttribute("aria-invalid", true); i.focus(); } }); };
}
async function anular(id) {
  const { turno: q, constancia } = await api("cancelar", { id }); todo();
  abrir(`${cab(q.dow != null && !q.k ? "Turno fijo dado de baja" : q.con ? "Cancelados los dos" : "Turno cancelado")}<p>${q.dow != null && !q.k ? "Todos los " + losDias(q.dow) : C.nombreDia(q.k)}, ${C.hora(q.m)}${q.con ? ` y ${C.hora(q.con.m)}` : ""}. ${q.con ? "Los horarios ya quedaron libres" : "El horario ya quedó libre"}.</p><p>Constancia <b class="num">${constancia}</b></p><button class="bt lleno" data-cerrar>Entendido</button><button class="ln" style="justify-self:center" id="volver">Me equivoqué, ${q.con ? "los queremos" : "lo quiero"} de vuelta</button>`);
  const v = $("#volver"); v.onclick = () => conBoton(v, async () => { try { await api("volver", { id: q.id }); hoja.close(); avisar("Listo, sigue siendo tuyo"); todo(); } catch (e) { avisar(e.message); } });
}
async function tocarAvisos(b) {
  await conBoton(b, async () => {
    try { av = await pedirAvisos(); } catch (e) { return avisar(e.message); }
    if (av === "ya") { b.remove(); avisar("Listo, te avisamos por acá"); cargarY(); } else if (av === "bloqueado") { b.remove(); avisar("Tu navegador tiene los avisos bloqueados. Cacho te escribe por WhatsApp."); } else { b.remove(); avisar("Este navegador no permite avisos. Cacho te escribe por WhatsApp."); }
  });
}
function seguro(b, t) { if (b.dataset.ok) return true; b.dataset.ok = 1; b.textContent = t; b.style.color = "var(--rojo)"; return false; }

/* ---------- toques ---------- */
document.addEventListener("click", async e => {
  const b = e.target.closest("button,[data-t]"); if (!b) return; const d = b.dataset;
  if (d.ver) { st.ci = CL.indexOf(d.ver); location.hash = "#cortes"; return; }
  if (d.ci) return pista.scrollTo({ left: +d.ci * pista.clientWidth, behavior: quieto ? "auto" : "smooth" });
  if (d.fj) { st.fj = +d.fj; return pintar(); }
  if (d.tt) { st.tt = d.tt; return pintar(); }
  if (d.dos) { st.dos = d.dos === "1"; return pintarReservar(); }
  if (d.quiero) { st.corte = d.quiero; st.serv = "corte"; location.hash = "#reservar"; return pintar(); }
  if (d.t) { const [k, m] = d.t.split("|"); hojaTurno(k, +m); }
  else if (d.serv) { st.serv = d.serv; setYo({ serv: d.serv }); pintarReservar(); $(`[data-serv="${d.serv}"]`).focus({ preventScroll: true }); }
  else if (d.k) { st.k = d.k; pintarReservar(); $(`[data-k="${d.k}"]`).focus({ preventScroll: true }); }
  else if (d.espera) hojaEspera(d.espera);
  else if (d.repetir) hojaRepetir(d.repetir);
  else if (d.prod) hojaProd(d.prod);
  else if (d.soltar) conBoton(b, async () => { try { await api("soltar", { id: d.soltar }); await todo(); avisar("Listo, ya no está apartado"); } catch (x) { avisar(x.message); } });
  else if ("curso" in d) hojaCurso();
  else if ("avisos" in d) tocarAvisos(b);
  else if ("otravez" in d) conBoton(b, () => cargar());
  else if (d.mifijo) hojaMiFijo(d.mifijo);
  else if ("otro" in d) { if (!seguro(b, "Tocá de nuevo para cerrar")) return; guardar("cacho_yo", null); guardar("cacho_cuenta", null); Y = null; pintar(); }
  else if ("borrar" in d) abrir(`${cab("Borrar mis datos")}<p>Se borran tu nombre, tu número y tus sellos. Si tenés turnos pedidos, se cancelan. No tiene vuelta.</p><button class="bt lleno" data-borraya>Borrar todo</button><button class="ln" style="justify-self:center" data-cerrar>Mejor no</button>`);
  else if ("borraya" in d) conBoton(b, async () => { try { await api("borrar-cuenta", {}); guardar("cacho_yo", null); guardar("cacho_cuenta", null); Y = null; hoja.close(); location.hash = "#inicio"; avisar("Listo, borramos tus datos"); cargar(); } catch (x) { avisar(x.message); } });
  else if ("sincorte" in d) { st.corte = null; pintarReservar(); }
  else if (d.dow) { st.dow = +d.dow; st.solo = false; pintarFijo(); $(`[data-dow="${d.dow}"]`).focus({ preventScroll: true }); }
  else if (d.fm) hojaFijo(+d.fm);
  else if ("cerrar" in d) hoja.close();
  else if (d.cancelar) hojaCancelar(d.cancelar);
  else if (d.anular) conBoton(b, () => anular(d.anular).catch(x => avisar(x.message)));
});
$("#waCurso").href = C.waLink(C.TEL, "Hola Cacho! Quiero saber por el próximo curso de barbería uno a uno.");
$("#waLocal").href = C.waLink(C.TEL, "Hola Cacho! Te escribo desde la web.");
if (C.OFICIAL) { $("#tira").remove(); document.documentElement.style.setProperty("--tira", "0px"); $('meta[name="robots"]').remove(); }
const q0 = new URLSearchParams(location.search);
ir(location.hash.slice(1), true);
cargar(window.__web && window.__web.then(r => r.ok ? r.json() : Promise.reject(r))).then(() => { if (C.OFICIAL) datosGoogle(); }); cargarY();
estadoAvisos().then(e => { av = e; if (actual === "cuenta") pintar(); });
setInterval(() => { if (!document.hidden && !hoja.open) { cargar(); if (Y) cargarY(); } }, 45000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !hoja.open) todo(); });
if (q0.has("cancelar")) { history.replaceState(null, "", location.pathname + "#inicio"); hojaCancelar(q0.get("cancelar")); }
if (q0.has("cuenta")) { const t = q0.get("cuenta"); history.replaceState(null, "", location.pathname + "#cuenta"); ir("cuenta", true); api("enlace", { t }).then(r => { setYo({ nombre: r.nombre, tel: r.tel }); return cargarY(); }).then(() => avisar("Ya entraste a tu cuenta")).catch(e => avisar(e.message)); }
function datosGoogle() { const s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BarberShop", name: "Cacho Barber", slogan: "Más que un corte, un estilo de vida", telephone: "+54 9 3472 43-9576", url: location.origin, image: location.origin + "/img/interior.webp", priceRange: "$$", hasMap: GOOGLE, address: { "@type": "PostalAddress", streetAddress: "Av. Belgrano 1525", addressLocality: "Marcos Juárez", addressRegion: "Córdoba", postalCode: "X2580", addressCountry: "AR" }, geo: { "@type": "GeoCoordinates", latitude: -32.69435, longitude: -62.11243 }, openingHoursSpecification: [0, 1, 2, 3, 4, 5, 6].filter(d => C.horario(d).on).flatMap(d => C.tramos(C.horario(d)).map(([a, b]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d], opens: C.hora(a).padStart(5, "0"), closes: C.hora(b).padStart(5, "0") }))), sameAs: ["https://www.instagram.com/cachobarber_/"] }); document.head.append(s); }

/* ---------- encabezado, barra y tarjeta ---------- */
function mirar() { const c = $("#arriba").classList; c.toggle("solida", actual !== "inicio" || scrollY > 30); c.toggle("lejos", $("#logo").getBoundingClientRect().bottom < 50); }
addEventListener("scroll", mirar, { passive: true }); mirar();
/* tocar la sección donde ya se está vuelve arriba */
document.addEventListener("click", x => { const a = x.target.closest("a[href^='#']"); if (a && a.hash === "#" + actual && !x.defaultPrevented) { x.preventDefault(); scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); } });

