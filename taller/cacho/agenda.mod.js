import { crear } from "./js/logica.js?v=8";
import { api, conBoton, estadoAvisos, pedirAvisos, instalada, guardado, guardar, atrasCierra } from "./js/red.js?v=8";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ico = n => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
let S = { turnos: [], fijos: [], cobrados: {}, avisos: {}, sellos: {}, espera: [], retenidos: [], productos: [], pedidos: [], inscriptos: [], resenas: [], perdidos: [], historias: [], escritos: {}, tarjeta: {}, precios: {} }, av = "no", adentro = false;
const C = crear(() => S);
let k = C.hoy(), vista = "hoy", nuevos = new Set(), vistos = null;
const ya = () => C.minutos();
const paso = t => t.k < C.hoy() || (t.k === C.hoy() && t.m + C.PASO <= ya());
const cobro = (t, s = S) => s.cobrados[t.id] || (t.ej && paso(t) ? { f: "Efectivo", p: vale(t) } : null);
const vale = t => t.bloq || t.cumple ? 0 : C.precio(t.serv);
const pila = t => t.nombre.split(" ")[0], que = t => C.servicio(t.serv).n + (t.corte ? ", " + C.CORTES[t.corte].toLowerCase() : "");
/* el que viene con él, si sacaron turno de a dos. "guia" es el que reservó: el único con WhatsApp */
const pareja = t => t.par && S.turnos.find(x => x.id === t.par), acompana = t => !!(pareja(t) && !t.tel);
const conQuien = t => { const p = pareja(t); return p ? `, viene con ${pila(p)}` : ""; };
const horasDe = t => { const p = pareja(t); return p ? [t.m, p.m].sort((a, b) => a - b).map(C.hora).join(" y ") : C.hora(t.m); };
const NUEVO = `<em class="nv">${ico("nuevo")}Nuevo</em>`, SIMB = `<svg class="ico nvs" role="img" aria-label="Cliente nuevo"><use href="#i-nuevo"/></svg>`;
const enlaceTurno = t => `${location.origin}/turno?c=${t.id}`;
const aviso = $("#aviso");
function avisar(t) { (hoja.open ? hoja : document.body).append(aviso); aviso.textContent = t; aviso.offsetWidth; aviso.classList.add("si"); clearTimeout(avisar.t); avisar.t = setTimeout(() => aviso.classList.remove("si"), 3800); }

/* ---------- servidor ---------- */
const clavesDe = s => s.turnos.map(t => t.id).concat(s.fijos.map(f => f.id), s.espera.map(e => e.id), s.pedidos.map(p => p.id), s.inscriptos.map(p => p.id), s.resenas.map(p => p.id));
/* hace algo en el servidor y deja el panel al día. Devuelve los datos nuevos, o null si no se pudo */
async function hacer(a, d = {}) {
  try { S = await api("panel", { a, ...d }); vistos = new Set([...vistos, ...clavesDe(S)]); if (!hoja.open) pintar(); globo(); return S; }
  catch (e) { if (e.st === 401) return entrada(); avisar(e.message); if (e.st === 409 || e.st === 404) traer(); return null; }
}
const vivo = si => { $("#vivo").classList.toggle("no", !si); $("#vivo span").textContent = si ? "En vivo" : "Sin conexión"; };
async function traer(primera) {
  let n; try { n = await api("panel" + (S.v ? "?v=" + encodeURIComponent(S.v) : "")); } catch (e) { if (e.st === 401) return entrada(); vivo(0); if (primera) $("#entra").innerHTML = `<h1>Sin conexión</h1><p class="nota">Fijate internet y probá de nuevo.</p><button class="bt lleno" onclick="location.reload()">Probar de nuevo</button>`; return; }
  if (n && !Array.isArray(n.turnos)) return vivo(0); vivo(1); if (n) {
    S = n; if (!vistos) vistos = new Set(clavesDe(S)); else novedades(); globo();
    if (!hoja.open && !(document.activeElement && document.activeElement.matches("input,select,textarea"))) pintar();
  } return true;
}
function novedades() {
  const f = l => l.filter(x => !vistos.has(x.id)), t = f(S.turnos).filter(x => !x.bloq), j = f(S.fijos), e = f(S.espera), p = f(S.pedidos), i = f(S.inscriptos), r = f(S.resenas);
  [t, j, e, p, i, r].flat().forEach(x => { vistos.add(x.id); nuevos.add(x.id); });
  const u = t.filter(y => !acompana(y)).at(-1) || t.at(-1), x = u ? `${u.nuevo ? "Cliente nuevo" : "Nuevo turno"}: ${u.nombre}${pareja(u) ? " y " + pareja(u).nombre : ""}, ${C.nombreDia(u.k).toLowerCase()} ${horasDe(u)}` : j.at(-1) ? `Nuevo cliente fijo: ${j.at(-1).nombre}, ${C.DIAS[j.at(-1).dow]} ${C.hora(j.at(-1).m)}` : p.at(-1) ? `${p.at(-1).nombre} apartó: ${p.at(-1).que}` : e.at(-1) ? `${e.at(-1).nombre} espera un lugar ${C.nombreDia(e.at(-1).k).toLowerCase()}` : i.at(-1) ? `${i.at(-1).nombre} se anotó al curso` : r.at(-1) ? `${r.at(-1).nombre} dejó su opinión` : "";
  if (x) { avisar(x); timbre(); if (navigator.vibrate) navigator.vibrate([120, 60, 120]); }
}
let audio = null; addEventListener("pointerdown", () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} }, { once: true });
function timbre() { if (!audio) return; [[880, 0], [1175, .14]].forEach(([f, t]) => { const o = audio.createOscillator(), g = audio.createGain(), a = audio.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.22, a + .02); g.gain.exponentialRampToValueAtTime(.0001, a + .34); o.connect(g).connect(audio.destination); o.start(a); o.stop(a + .36); }); }

/* ---------- entrada ---------- */
const hexa = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
/* la contraseña no viaja: se manda una huella que tarda en calcularse, así no se puede adivinar probando */
async function huella(c, sal) { const te = new TextEncoder(), q = await crypto.subtle.importKey("raw", te.encode(c.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]); return hexa(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode(sal), iterations: 600000 }, q, 256)); }
const floja = c => c.length < 8 ? "Que tenga 8 letras o números, o más." : /^(.)\1+$|^(0?123456789?0?|87654321|cachobarber|barberia|contrase.a|password)\d*$/i.test(c) ? "Esa es muy fácil de adivinar. Probá con otra." : "";
async function entrada() {
  adentro = false; document.body.classList.add("afuera"); if (hoja.open) hoja.close(); const E = $("#entra"); let s; try { s = await api("sesion"); } catch (e) { E.innerHTML = `<h1>Sin conexión</h1><p class="nota">${C.esc(e.message)}</p><button class="bt lleno" id="re">Probar de nuevo</button>`; $("#re").onclick = entrada; return; }
  if (s.dentro) return empezar();
  const cp = (n, t, a) => `<label class="cp">${t}<input type="password" name="${n}" autocomplete="${a}" maxlength="80" required></label>`;
  E.innerHTML = s.hay ? `<h1>Panel de Cacho</h1><form class="ops" novalidate style="gap:16px"><input type="text" name="u" autocomplete="username" value="cacho" hidden>${cp("c", "Contraseña", "current-password")}<p class="er" hidden></p><button class="bt lleno">Entrar</button><p class="chico">Queda abierto en este celular por 90 días.</p></form>`
    : `<h1>Creá la contraseña</h1><p class="nota">Con esta contraseña se entra al panel. Guardala: la primera que se carga es la que vale.</p><form class="ops" novalidate style="gap:16px;margin-top:16px"><input type="text" name="u" autocomplete="username" value="cacho" hidden>${cp("c", "Contraseña nueva", "new-password")}${cp("d", "Escribila de nuevo", "new-password")}<p class="er" hidden></p><button class="bt lleno">Crear y entrar</button></form>`;
  const f = $("form", E), er = t => { const p = $(".er", f); p.textContent = t; p.hidden = !t; };
  f.onsubmit = e => { e.preventDefault(); er(""); const c = f.c.value; if (!c) return er("Escribí la contraseña."); if (!s.hay) { const m = floja(c); if (m) return er(m); if (c !== f.d.value) return er("Las dos no coinciden."); }
    conBoton($("button", f), async () => { try { await api(s.hay ? "entrar" : "crear-clave", { sal: s.sal, p: await huella(c, s.sal) }); await empezar(); } catch (x) { if (x.st === 409) return entrada(); er(x.message); } }); };
}
async function empezar() {
  if (!await traer(true)) return; adentro = true; document.body.classList.remove("afuera"); $("#entra").innerHTML = "";
  if (C.cierra(k) && !C.delDia(k).length || ya() > C.horario(C.fecha(k).getDay()).ult + C.PASO) { for (let i = 0; i < 30; i++) { k = C.mas(k, 1); if (!C.cierra(k)) break; } }
  ver(deHash(), true); av = await estadoAvisos(); if (["hoy", "avisos"].includes(vista)) pintar();
}

/* ---------- agenda ---------- */
const cartelAvisos = () => av === "si" || av === "instalar" ? `<button class="mio" data-avisos>${ico("campana")}<span>Que suene cuando entra un turno<small>Activá los avisos en este ${/Mobi|Android|iPhone/.test(navigator.userAgent) ? "celular" : "equipo"}</small></span>${ico("der")}</button>` : "";
const falta = n => n < 60 ? `en ${n} min` : `en ${Math.floor(n / 60)} h${n % 60 ? " " + String(n % 60).padStart(2, "0") : ""}`;
function pintarHoy() {
  const s = S, h = C.hoy(), ts = C.delDia(k, s), d = C.fecha(k), dom = !C.lugares(d.getDay(), s).length, cerr = C.cierra(k, s), real = ts.filter(t => !t.bloq);
  $("#campa").innerHTML = cartelAvisos();
  const cob = real.reduce((a, t) => { const c = cobro(t, s); return a + (c && !c.no ? c.p : 0); }, 0), sc = real.filter(t => !cobro(t, s) && !(s.avisos[t.id] || {}).conf && !paso(t)).length;
  $("#resumen").innerHTML = `<div><b>${real.length}</b>${real.length === 1 ? "turno" : "turnos"}</div><div><b>${sc}</b>sin confirmar</div><div><b>${C.pesos(cob)}</b>cobrado</div>`;
  // el próximo cliente, de hoy o del día que siga
  let sig = null; for (let i = 0; i < 8 && !sig; i++) { const q = C.mas(h, i); sig = C.delDia(q, s).find(t => !t.bloq && !cobro(t, s) && (q > h || t.m + C.PASO > ya())); }
  $("#sig").innerHTML = sig ? `<button class="sigue" data-sig="${sig.id}"><span>Próximo turno</span><em>${sig.k > h ? C.nombreDia(sig.k, 1) : sig.m > ya() ? falta(sig.m - ya()) : "ahora"}</em><span class="nom"><b>${C.esc(sig.nombre)}</b>${sig.nuevo ? SIMB : ""}</span><span style="grid-column:1/-1">${sig.k > h ? C.nombreDia(sig.k) + ", " : ""}${C.hora(sig.m)}, ${(sig.serv === "fijo" ? "cliente fijo" : que(sig)).toLowerCase()}${C.esc(conQuien(sig))}</span></button>` : "";
  const ds = []; for (let i = k < h ? -2 : 0; ds.length < 14; i++) ds.push(C.mas(h, i)); if (!ds.includes(k)) ds.push(k);
  const X = $("#tdias"), sx = X.scrollLeft; X.innerHTML = ds.map(q => `<button data-dia="${q}" aria-pressed="${q === k}" class="${C.delDia(q, s).some(t => !t.bloq) ? "hay" : ""} ${C.cierra(q, s) ? "ce" : ""}">${q === h ? "Hoy" : C.DIAS3[C.fecha(q).getDay()]}<b class="num">${C.fecha(q).getDate()}</b><i></i></button>`).join(""); X.scrollLeft = sx;
  $("#dia").textContent = `${k === h ? "Hoy," : k === C.mas(h, 1) ? "Mañana," : k === C.mas(h, -1) ? "Ayer," : C.cap(C.DIAS[d.getDay()])} ${d.getDate()} de ${C.MESES[d.getMonth()].slice(0, 3)}`; $("#fecha").value = k;
  const lib = C.libres(k, s), of = s.retenidos.filter(o => o.k === k), filas = [];
  $("#accs").innerHTML = k < h || dom ? "" : `<button class="bt lleno" data-historia ${lib.length ? "" : "disabled"}>${ico("foto")}Historia con los turnos libres</button><button class="bt b2 lleno" data-cerrar-dia>${ico("candado")}${cerr ? "Abrir el día" : "Cerrar el día"}</button>`;
  for (const m of [...new Set(C.lugares(d.getDay(), s).concat(ts.map(t => t.m)))].sort((a, b) => a - b)) {
    const t = ts.find(x => x.m === m), o = of.find(x => x.m === m); let c = "";
    if (t && t.bloq) c = `<button class="cel blo" data-t="${t.id}">Bloqueado</button>`;
    else if (t) { const p = cobro(t, s), a = s.avisos[t.id] || {}, n = t.fijo || t.id;
      c = `<button class="cel ${p ? (p.no ? "novi" : "cob") : a.conf ? "conf" : ""} ${nuevos.has(n) ? "nuevo" : ""}" data-t="${t.id}"><span style="min-width:0"><span class="nom"><b>${C.esc(t.nombre)}</b>${t.nuevo ? SIMB : ""}</span><small>${t.serv === "fijo" ? "Cliente fijo" : que(t) + C.esc(conQuien(t))}</small></span><span>${p && p.premio ? "Premio" : t.cumple ? "Gratis" : C.pesos(vale(t))}<small>${p ? (p.no ? "No vino" : p.premio ? "" : p.f) : t.cumple ? "Cumple" : a.conf ? "Confirmó" : ""}</small></span></button>`; }
    else if (o) c = `<button class="cel blo" data-v="avisos">Guardado para ${C.esc(pila(o))}</button>`;
    else if (lib.includes(m)) c = `<button class="cel lib" data-libre="${m}">+ Libre</button>`;
    if (c) filas.push(`<span>${C.hora(m)}</span>${c}`);
  }
  $("#lista").innerHTML = (cerr ? `<p class="caja" style="grid-column:1/-1;font-weight:500">${dom ? "Este día no trabajás. Lo cambiás en Ajustes." : "Día cerrado: en la web nadie puede reservar."}</p>` : "") + filas.join("") || `<p class="nota" style="grid-column:1/-1">No hubo turnos.</p>`;
}

/* ---------- hojas ---------- */
const hoja = $("#hoja"); atrasCierra(hoja);
function abrir(h) { hoja.innerHTML = `<div class="hoja">${h}</div>`; hoja.scrollTop = 0; if (!hoja.open) hoja.showModal(); }
const cab = t => `<div class="hoja-c"><h2 id="hojaT">${t}</h2><button class="x" data-x aria-label="Cerrar">${ico("x")}</button></div>`;
hoja.addEventListener("click", e => { if (e.target === hoja || e.target.closest("[data-x]")) hoja.close(); });
hoja.addEventListener("close", () => { document.body.append(aviso); if (adentro) pintar(); });
const buscar = id => C.delDia(k).find(t => t.id === id);
function buscarLejos(id) { for (let i = 0; i < 9; i++) { const t = C.delDia(C.mas(C.hoy(), i)).find(x => x.id === id); if (t) return t; } }
const ficha = t => { const n = t.tel && S.sellos[C.telWa(t.tel)], j = S.tarjeta; return j.on && n ? { n, gano: n >= j.cada } : null; };
function hojaTurno(t) {
  if (t.bloq) { abrir(`${cab(C.hora(t.m) + ", bloqueado")}<button class="bt lleno" id="des">Volver a dejarlo libre</button>`); $("#des").onclick = e => conBoton(e.currentTarget, async () => { if (await hacer("cancelar", { id: t.id })) hoja.close(); }); return; }
  const c = cobro(t), f = ficha(t), a = S.avisos[t.id] || {}, pe = S.pedidos.filter(p => p.turno === t.id), dos = "grid-template-columns:1fr 1fr", par = pareja(t);
  abrir(`${cab(C.esc(t.nombre))}<p>${C.nombreDia(t.k)}, ${C.hora(t.m)}. ${que(t)}. ${c && c.premio ? "Lo pagó con su premio." : t.cumple ? "Va gratis por su cumpleaños." : C.pesos(vale(t))}${c && !c.premio ? `<br><b>${c.no ? "No vino." : `Cobrado en ${c.f.toLowerCase()}.`}</b>` : a.conf && !c ? "<br><b>Confirmó que viene.</b>" : ""}</p>
    ${t.nuevo ? `<div class="nvc">${ico("nuevo")}<span><b>Cliente nuevo</b>Es su primera vez por la web.</span><button class="ln" data-a="conocido">Ya lo conozco</button></div>` : ""}${par ? `<p class="chico">Vienen de a dos: ${C.esc(par.nombre)} va a las ${C.hora(par.m)}.${t.tel ? "" : ` El WhatsApp es el de ${C.esc(pila(par))}.`}</p>` : ""}
    ${pe.map(p => `<div class="op apa"><span>Apartó: ${C.esc(p.que)}<br><small>${C.pesos(p.precio)}</small></span><button class="ln" style="margin-left:auto" data-ped="${p.id}">Entregado</button></div>`).join("")}
    ${f && !c ? `<p class="chico">${f.gano ? `<b>Se ganó: ${C.esc(S.tarjeta.premio)}.</b>` : `Lleva ${f.n} de ${S.tarjeta.cada} cortes en su tarjeta.`}</p>` : ""}
    ${c ? `${c.no || !t.tel ? "" : `<button class="bt lleno" data-a="opinion">${ico("estrella")}Pedirle su opinión</button>`}<button class="bt b2 lleno" data-a="deshacer">${ico("deshacer")}${c.no ? "Sacar el “no vino”" : "Deshacer cobro"}</button>`
      : `${f && f.gano ? `<button class="bt lleno" data-a="premio">${ico("regalo")}Usar su premio</button>` : ""}<div class="ops" style="${dos}">${["Efectivo", "Transferencia"].map(x => `<button class="bt lleno ${f && f.gano ? "b2" : ""}" style="padding:0 10px;font-size:16.5px" data-a="cobrar" data-f="${x}">${x}</button>`).join("")}</div>
    ${acompana(t) ? "" : `<button class="bt b2 lleno" data-a="avisar">${ico("msj")}Recordarle${par ? "s los turnos" : " el turno"}</button>`}
    <div class="ops" style="grid-template-columns:1fr 1fr 1fr">${[["mover", "Cambiar hora"], ["novino", "No vino"], ["cancelar", "Cancelar"]].map(([x, n]) => `<button class="ln" style="justify-content:center;font-size:15px" data-a="${x}">${n}</button>`).join("")}</div>`}
    ${t.tel ? `<button class="ln" style="justify-self:center" data-a="cuenta">Mandarle el enlace de su cuenta</button>` : ""}`);
  $$("[data-ped]", hoja).forEach(b => b.onclick = () => conBoton(b, async () => { if (await hacer("pedido", { id: b.dataset.ped, si: 1 })) { b.parentElement.remove(); avisar("Anotado como entregado"); } }));
  $$("[data-a]", hoja).forEach(b => b.onclick = () => {
    const x = b.dataset.a;
    if (x === "cancelar" && par) return bajarDos(t, par);
    if (x === "cancelar" && !seguro(b, "Sí, cancelar")) return;
    if (x === "conocido" && t.ej) return avisar("Es un cliente inventado, de muestra");
    if (x === "conocido") return conBoton(b, async () => { if (await hacer("conocido", { tel: t.tel })) { const n = S.turnos.find(y => y.id === t.id); if (n) hojaTurno(n); avisar(`Listo, ${pila(t)} ya no figura como nuevo`); } });
    if (x === "mover") return mover(t);
    if (x === "avisar") return recordar(t);
    if (x === "opinion") return mensaje(t, `Hola ${pila(t)}, gracias por venir! Si tenés un minuto, contame cómo te quedó el corte:\n${enlaceTurno(t)}\n\nCacho`);
    conBoton(b, async () => {
      if (x === "cuenta") { const r = await hacer("enlace", { nombre: t.nombre, tel: t.tel }); if (r) mensaje(t, `Hola ${pila(t)}! Desde este enlace entrás a tu cuenta: tus turnos, tu corte y tu tarjeta. Es solo para vos y sirve una vez:\n${r.hecho.url}\n\nCacho`); return; }
      const r = await hacer(...{ cobrar: ["cobrar", { id: t.id, f: b.dataset.f }], premio: ["cobrar", { id: t.id, premio: 1 }], novino: ["novino", { id: t.id }], deshacer: ["deshacer", { id: t.id }], cancelar: ["cancelar", { id: t.id }] }[x]); if (!r) return;
      if (x === "cobrar" && t.tel) { const n = ficha(t); hojaTurno(t); avisar(`${C.pesos(vale(t))} en ${b.dataset.f.toLowerCase()}${n && n.gano ? ". ¡Completó la tarjeta!" : ""}`); return; }
      const ge = S.retenidos.find(o => o.k === t.k && o.m === t.m); hoja.close(); avisar({ cobrar: `${C.pesos(vale(t))} en ${(b.dataset.f || "").toLowerCase()}`, premio: "Premio entregado. La tarjeta arranca de nuevo.", novino: "Anotado: no vino", deshacer: "Listo, quedó sin cobrar", cancelar: ge ? `Cancelado. El lugar se le guarda a ${pila(ge)}: avisale desde Avisos.` : "Turno cancelado. El horario ya se ve libre en la web." }[x]);
    });
  });
}
/* de a dos: se cancela uno o los dos */
function bajarDos(t, p) {
  abrir(`${cab("¿Cancelás los dos?")}<p>${C.nombreDia(t.k)}, ${horasDe(t)}</p><button class="bt lleno" data-b="1">Sí, cancelar los dos</button><button class="bt b2 lleno" data-b="0">Solo el de ${C.esc(pila(t))}</button><button class="ln" style="justify-self:center" data-x>Dejarlos como están</button>`);
  $$("[data-b]", hoja).forEach(b => b.onclick = () => conBoton(b, async () => { if (await hacer("cancelar", { id: t.id, dos: +b.dataset.b })) { hoja.close(); avisar(+b.dataset.b ? "Cancelados los dos. Los horarios ya se ven libres." : `Cancelado. ${pila(p)} sigue anotado a las ${C.hora(p.m)}.`); } }));
}
/* lo que no tiene vuelta pide un segundo toque */
function seguro(b, t) { if (b.dataset.ok) return true; b.dataset.ok = 1; b.textContent = t; b.style.color = "var(--rojo)"; return false; }
const textoRec = t => `Hola ${pila(t)}! ${pareja(t) ? `A vos y a ${pila(pareja(t))} los espero` : "Te espero"} ${t.k === C.hoy() ? "hoy" : t.k === C.mas(C.hoy(), 1) ? "mañana" : "el " + C.nombreDia(t.k).toLowerCase()} a las ${horasDe(t)} en Belgrano 1525. Confirmá, cambiá la hora o cancelá desde acá:\n${enlaceTurno(t)}\n\nCacho`;
const recordar = t => mensaje(t, textoRec(t), () => t.ej || hacer("recordado", { id: t.id }));
function mensaje(t, txt, alAbrir) {
  const w = t.tel && C.telWa(t.tel);
  abrir(`${cab("Mensaje para " + C.esc(pila(t)))}<p class="msj">${C.esc(txt)}</p>${w ? `<a class="bt lleno" id="wa" target="_blank" rel="noopener" href="${C.waLink(w, txt)}">${ico("msj")}Abrir en WhatsApp</a>` : t.ej ? `<p class="chico">Con un cliente real, acá se abre su WhatsApp con el mensaje escrito.</p><button class="bt lleno" data-x>Entendido</button>` : `<p class="chico">No cargaste su WhatsApp.</p><button class="bt lleno" data-x>Entendido</button>`}`);
  if (w) $("#wa").addEventListener("click", () => { if (alAbrir) alAbrir(); setTimeout(() => hoja.close(), 300); });
}
function mover(t) {
  /* si vienen de a dos se mueven juntos: sirven las horas con el turno siguiente libre, y los lugares de ellos cuentan como libres */
  const par = pareja(t), sin = par && { ...S, turnos: S.turnos.filter(x => x.id !== t.id && x.id !== par.id) }, m0 = par && Math.min(t.m, par.m), ops = d => par ? C.libresDos(d, sin).filter(x => d !== t.k || x !== m0) : C.libres(d);
  let dd = k; const dias = []; for (let i = 0; dias.length < 9 && i < 21; i++) { const x = C.mas(C.hoy(), i); if (ops(x).length) dias.push(x); } if (!dias.includes(dd)) dd = dias[0];
  const dib = () => { abrir(`${cab(par ? "Mover a los dos" : "Nuevo horario")}${dd ? "" : `<p>No hay lugar en los próximos días.</p>`}<div class="ops" style="grid-template-columns:repeat(3,1fr)">${dias.map(x => `<button class="op" style="justify-content:center;padding:6px" aria-pressed="${x === dd}" data-md="${x}">${C.nombreDia(x, 1)}</button>`).join("")}</div><div class="ops num" style="grid-template-columns:repeat(4,1fr)">${(dd ? ops(dd) : []).map(m => `<button class="op" style="justify-content:center;padding:4px;font-size:17px;text-align:center" data-mm="${m}"><span>${C.hora(m)}${par ? `<br><small style="font-size:13px">y ${C.hora(m + C.PASO)}</small>` : ""}</span></button>`).join("")}</div>`);
    $$("[data-md]", hoja).forEach(b => b.onclick = () => { dd = b.dataset.md; dib(); });
    $$("[data-mm]", hoja).forEach(b => b.onclick = () => conBoton(b, async () => { const m = +b.dataset.mm; if (!await hacer("mover", { id: t.id, k: dd, m })) return dib(); k = dd; hoja.close(); avisar(`${par ? `${pila(t)} y ${pila(par)} pasaron` : `${pila(t)} pasó`} a ${C.nombreDia(dd).toLowerCase()} ${C.hora(m)}`); })); };
  dib();
}
function hojaLibre(m) {
  let sv = "corte";
  abrir(`${cab(C.nombreDia(k) + ", " + C.hora(m))}<form class="ops" id="fa" novalidate style="gap:14px"><label class="cp">Cliente<input name="nombre" autocomplete="off" maxlength="40"><span class="er" hidden></span></label><label class="cp">WhatsApp (opcional)<input name="tel" type="tel" inputmode="tel" autocomplete="off" maxlength="20"><span class="er" hidden></span></label>
    <div class="ops" style="grid-template-columns:1fr 1fr" role="radiogroup" aria-label="Servicio">${C.SERV.map(x => `<button type="button" class="op" style="padding:6px 12px;font-size:15.5px" role="radio" aria-checked="${x.id === sv}" data-s="${x.id}">${x.n}</button>`).join("")}</div><button class="bt lleno">Anotar</button><button type="button" class="ln" style="justify-self:center" id="blo">Bloquear este horario</button></form>`);
  $$("[data-s]", hoja).forEach(b => b.onclick = () => { sv = b.dataset.s; $$("[data-s]", hoja).forEach(x => x.setAttribute("aria-checked", x === b)); });
  const pone = (b, o) => conBoton(b, async () => { if (await hacer("anotar", { k, m, serv: sv, ...o })) { hoja.close(); } });
  $("#blo").onclick = e => pone(e.currentTarget, { bloq: 1 });
  $("#fa").onsubmit = e => { e.preventDefault(); const f = e.target, n = f.nombre.value.trim(), t = f.tel.value.trim(); if (errar(f.nombre, n.length > 1 ? "" : "Poné el nombre.") | errar(f.tel, !t || C.telWa(t) ? "" : "Revisá el número: va con característica.")) return; pone($("button.bt", f), { nombre: n, tel: t }); };
}
const errar = (i, t) => { const s = i.nextElementSibling; s.textContent = t; s.hidden = !t; if (t) i.focus(); return t ? 1 : 0; };

/* ---------- historia para Instagram ---------- */
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function historia(k, foto) {
  const lib = C.libres(k), W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  const [panal, quien, logo] = await Promise.all(["img/panal.svg", HSRC(foto), "img/logo.svg"].map(img));
  await Promise.all([document.fonts.load("italic 850 90px Anybody"), document.fonts.load("600 40px Poppins")]);
  // negro, con los tubos arriba y las dos luces: violeta y verde
  x.fillStyle = "#0a0806"; x.fillRect(0, 0, W, H); x.save(); x.scale(2.6, 2.6); x.fillStyle = x.createPattern(panal, "repeat"); x.fillRect(0, 0, W / 2.6, 230); x.restore();
  let g = x.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, "rgba(10,8,6,.25)"); g.addColorStop(.6, "rgba(10,8,6,.9)"); g.addColorStop(1, "#0a0806"); x.fillStyle = g; x.fillRect(0, 0, W, 620);
  for (const [cx, cy, ra, co] of [[250, 1560, 820, "217,164,65"], [930, 1650, 640, "120,84,24"]]) { g = x.createRadialGradient(cx, cy, 0, cx, cy, ra); g.addColorStop(0, `rgba(${co},.95)`); g.addColorStop(.5, `rgba(${co},.36)`); g.addColorStop(1, `rgba(${co},0)`); x.fillStyle = g; x.fillRect(0, 760, W, H - 760); }
  const lo = document.createElement("canvas"), lx = lo.getContext("2d"); lo.width = 660; lo.height = Math.round(660 * 282 / 1190); lx.drawImage(logo, 0, 0, lo.width, lo.height); lx.globalCompositeOperation = "source-in"; lx.fillStyle = "#fff"; lx.fillRect(0, 0, lo.width, lo.height); x.drawImage(lo, 80, 236, 330, lo.height / 2);
  x.fillStyle = "#fbf8f1"; x.textBaseline = "alphabetic";
  const linea = (t, y, max, tam) => { let f = tam; do { x.font = `italic 850 ${f}px Anybody`; try { x.fontStretch = "ultra-expanded"; } catch (e) {} f -= 2; } while (x.measureText(t).width > max); x.fillText(t, 78, y); };
  linea(k === C.hoy() ? "Hoy quedan" : C.nombreDia(k), 470, 920, 112); linea(k === C.hoy() ? "estos turnos" : "hay lugar", 580, 920, 112);
  const n = 12, hs = lib.length > n ? Array.from({ length: n }, (_, i) => lib[Math.floor(i * lib.length / n)]) : lib, col = hs.length < 4 ? hs.length : 4, gw = 20, bw = Math.min(300, (920 - gw * (col - 1)) / col), bh = 116;
  try { x.fontStretch = "normal"; } catch (e) {}
  const filas = Math.ceil(hs.length / col), yb = 660 + filas * (bh + gw) + 26, y0 = yb + 150;
  if (foto === "frente" || foto === "trono" || foto.startsWith("c-")) { const w = 920, h = H - 90 - y0 - 20, s = Math.max(w / quien.width, h / quien.height), sw = w / s, sh = h / s; x.save(); x.beginPath(); x.roundRect(80, y0 + 20, w, h, 20); x.clip(); x.drawImage(quien, (quien.width - sw) / 2, 0, sw, sh, 80, y0 + 20, w, h); x.restore(); }
  else { const alto = Math.min(H - y0 + (40), { cacho: 700, perfil: 900 }[foto] || 780), an = alto * quien.width / quien.height; x.drawImage(quien, foto === "cacho" ? 0 : foto === "perfil" ? 30 : (W - an) / 2, H - alto, an, alto); }
  x.textAlign = "center"; x.textBaseline = "middle";
  hs.forEach((m, i) => { const bx = 80 + (i % col) * (bw + gw), by = 660 + Math.floor(i / col) * (bh + gw); x.fillStyle = "#fbf8f1"; x.beginPath(); x.roundRect(bx, by, bw, bh, 22); x.fill(); x.fillStyle = "#0a0806"; x.font = "600 52px Poppins"; x.fillText(C.hora(m), bx + bw / 2, by + bh / 2 + 4); });
  x.save(); x.translate(80, yb); x.transform(1, 0, -.15, 1, 16, 0); g = x.createLinearGradient(0, 0, 0, 118); g.addColorStop(0, "#fdeebf"); g.addColorStop(.46, "#e8bf5e"); g.addColorStop(1, "#bb842c"); x.fillStyle = g; x.shadowColor = "#d9a441"; x.shadowBlur = 40; x.beginPath(); x.roundRect(0, 0, 890, 118, 22); x.fill(); x.restore();
  x.fillStyle = "#0a0806"; x.font = "600 42px Poppins"; x.fillText("Reservá en " + location.host.replace(/^www\./, ""), 540, yb + 62);
  return c;
}
const HSRC = f => f.startsWith("c-") ? (S.fotos && S.fotos[f] ? "/api/foto/" + S.fotos[f] : `img/${f.replace("c-", "r-")}.webp?v=2`) : `img/${{ trono: "trono-v", frente: "cacho-frente" }[f]}.webp`;
let hk = null, hfoto = "frente", hurl = null, hfile = null, hvez = 0;
const HFOTOS = { frente: "Vos", trono: "En tu sillón", ...Object.fromEntries(Object.entries(C.CORTES).map(([k, n]) => ["c-" + k, n])) };
function pintarHistoria() {
  const ds = []; for (let i = 0; ds.length < 6 && i < 16; i++) { const d = C.mas(C.hoy(), i), n = C.libres(d).length; if (n) ds.push([d, n]); }
  if (!ds.some(d => d[0] === hk)) hk = ds.length ? ds[0][0] : null;
  const s = C.leer(), puede = !!(navigator.canShare && navigator.canShare({ files: [new File(["a"], "a.png", { type: "image/png" })] })), l = (s.historias || []).slice(-5).reverse();
  if (!hk) { $("#p-historia").innerHTML = `<p class="nota">No hay turnos libres para publicar.</p>`; return; }
  $("#p-historia").innerHTML = `<div class="hg"><div class="ops" style="gap:0"><h2 class="sec" style="margin-top:14px">Turnos libres de</h2><div class="chs">${ds.map(([d, n]) => `<button class="ch" data-hk="${d}" aria-pressed="${d === hk}">${C.nombreDia(d, 1)}<small>${n === 1 ? "1 libre" : n + " libres"}</small></button>`).join("")}</div>
    <h2 class="sec">Con la foto de</h2><div class="chs">${Object.entries(HFOTOS).map(([f, n]) => `<button class="ch im" data-hf="${f}" aria-pressed="${f === hfoto}" aria-label="${n}"><img src="${HSRC(f)}" width="68" height="76" alt=""></button>`).join("")}</div></div>
    <div class="ops pv" style="gap:16px"><button class="bt lleno" id="com">${puede ? "Compartir en Instagram" : "Descargar la historia"}</button><img data-z class="histo" id="histo" width="1080" height="1920" alt="Historia con los turnos libres"></div>
    <div><h2 class="sec" style="margin-top:0">Historial</h2>${l.length ? `<ul class="histl num">${l.map(h => { const f = new Date(h.at); return `<li><span>${C.clave(f) === C.hoy() ? "Hoy" : f.getDate() + "/" + (f.getMonth() + 1)}, ${C.hora(f.getHours() * 60 + f.getMinutes())}</span><span>${C.DIAS3[C.fecha(h.k).getDay()]} ${C.fecha(h.k).getDate()}, ${h.n === 1 ? "1 horario" : h.n + " horarios"}</span></li>`; }).join("")}</ul>` : `<p class="nota" style="margin:0">Acá quedan anotadas las que compartas.</p>`}</div></div>`;
  const vez = ++hvez, kk = hk, ff = hfoto; hfile = null;
  historia(kk, ff).then(c => new Promise(r => c.toBlob(r, "image/png"))).then(b => { if (vez !== hvez || !$("#histo")) return; if (hurl) URL.revokeObjectURL(hurl); hurl = URL.createObjectURL(b); hfile = new File([b], "turnos-libres.png", { type: "image/png" }); $("#histo").src = hurl; }).catch(() => avisar("No se pudo armar la imagen. Probá de nuevo."));
  $("#com").onclick = async () => {
    if (!hfile) return avisar("Un segundo, se está armando");
    if (puede) { try { await navigator.share({ files: [hfile] }); } catch (e) { return; } } else { const a = document.createElement("a"); a.href = hurl; a.download = hfile.name; a.click(); avisar("Historia descargada"); }
    await hacer("historia", { k: kk, n: C.libres(kk).length });
  };
}

/* ---------- fijos ---------- */
function fijosTodos() {
  const s = S, out = s.fijos.map(f => ({ ...f })); if (!s.ejemplo) return out;
  for (let i = 1; i <= 7; i++) { const d = C.mas(C.hoy(), i); C.delDia(d, s).filter(t => t.ej && t.serv === "fijo").forEach(t => out.push({ id: t.id, dow: C.fecha(d).getDay(), m: t.m, nombre: t.nombre, ej: 1, cumple: (t.m / 30 + i) % 12 + 1 })); }
  return out;
}
const losDias = d => C.DIAS[d] + (d % 6 ? "" : "s");
function pintarFijos() {
  const f = fijosTodos(), p = C.precio("fijo"), mes = C.fecha(C.hoy()).getMonth() + 1;
  $("#p-fijos").innerHTML = `<div class="plata num"><div><b>${f.length}</b><span>${f.length === 1 ? "cliente" : "clientes"}</span></div><div><b>${C.pesos(f.length * p)}</b><span>asegurados por semana</span></div></div><button class="bt lleno" style="max-width:420px" data-mas-fijo>${ico("mas")}Agregar cliente fijo</button>` +
    ([1, 2, 3, 4, 5, 6, 0].map(d => { const l = f.filter(x => x.dow === d).sort((a, b) => a.m - b.m); return l.length ? `<h2 class="sec">${C.cap(C.DIAS[d])}</h2><div class="lista num">${l.map(x => `<button class="t ${nuevos.has(x.id) ? "nuevo" : ""}" data-fijo="${x.id}"><span class="h">${C.hora(x.m)}</span><span class="n">${C.esc(x.nombre)}${x.cumple ? `<small>Cumple en ${C.MESES[x.cumple - 1]}</small>` : ""}</span><span class="p">${x.cumple === mes ? "Corte gratis<small>este mes</small>" : C.pesos(p)}</span></button>`).join("")}</div>` : ""; }).join("") || `<p class="nota">Cuando alguien pida su lugar fijo desde la web, aparece acá.</p>`);
}
const DS = () => [1, 2, 3, 4, 5, 6, 0].filter(d => C.horario(d).on);
function altaFijo() {
  const h = C.fecha(C.hoy()).getDay(), v = { dow: DS().includes(h) ? h : DS()[0], m: null, nombre: "", tel: "", cumple: "" };
  const dib = () => {
    const l = C.libresFijo(v.dow).horas; if (!l.includes(v.m)) v.m = null;
    abrir(`${cab("Nuevo cliente fijo")}<form class="ops" id="faf" novalidate style="gap:14px"><label class="cp">Cliente<input name="nombre" autocomplete="off" maxlength="40" value="${C.esc(v.nombre)}"><span class="er" hidden></span></label><label class="cp">WhatsApp<input name="tel" type="tel" inputmode="tel" autocomplete="off" maxlength="20" placeholder="3472 123456" value="${C.esc(v.tel)}"><span class="er" hidden></span></label>
      <div class="ops num" style="grid-template-columns:repeat(${DS().length},1fr);gap:6px" role="group" aria-label="Día">${DS().map(d => `<button type="button" class="op" style="justify-content:center;padding:2px" data-fd="${d}" aria-pressed="${d === v.dow}">${C.DIAS3[d]}</button>`).join("")}</div>
      <div class="ops num" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label="Hora">${l.map(m => `<button type="button" class="op" style="justify-content:center;padding:2px;min-height:48px" data-fh="${m}" aria-pressed="${m === v.m}">${C.hora(m)}</button>`).join("") || `<p style="grid-column:1/-1">Los ${losDias(v.dow)} están completos.</p>`}</div><p class="er" id="erh" hidden>Elegí la hora.</p>
      <label class="cp">Mes de cumpleaños (opcional)<select name="cumple"><option value="">No sé</option>${C.MESES.map((n, i) => `<option value="${i + 1}" ${v.cumple == i + 1 ? "selected" : ""}>${C.cap(n)}</option>`).join("")}</select></label><button class="bt lleno">Guardar su lugar</button></form>`);
    const f = $("#faf"), lee = () => { v.nombre = f.nombre.value.trim(); v.tel = f.tel.value.trim(); v.cumple = f.cumple.value; };
    $$("[data-fd]", hoja).forEach(b => b.onclick = () => { lee(); v.dow = +b.dataset.fd; const t = hoja.scrollTop; dib(); hoja.scrollTop = t; });
    $$("[data-fh]", hoja).forEach(b => b.onclick = () => { v.m = +b.dataset.fh; $$("[data-fh]", hoja).forEach(x => x.setAttribute("aria-pressed", x === b)); $("#erh").hidden = true; });
    f.onsubmit = e => {
      e.preventDefault(); lee(); $("#erh").hidden = v.m != null; if (errar(f.tel, !v.tel || C.telWa(v.tel) ? "" : "Revisá el número: va con característica.") | errar(f.nombre, v.nombre.length > 1 ? "" : "Poné el nombre.")) return; if (v.m == null) return $("#erh").scrollIntoView({ block: "center" });
      conBoton($("button.bt", f), async () => { const r = await hacer("fijo", { dow: v.dow, m: v.m, nombre: v.nombre, tel: v.tel, cumple: +v.cumple || null }); if (!r) return dib(); nuevos.add(r.hecho.fijo.id); hoja.close(); avisar(`${v.nombre.split(" ")[0]} tiene su lugar los ${losDias(v.dow)} ${C.hora(v.m)}`); });
    };
  };
  dib();
}
function hojaFijo(id) {
  const f = fijosTodos().find(x => x.id === id); if (!f) return;
  abrir(`${cab(C.esc(f.nombre))}<p>Todos los ${losDias(f.dow)}, ${C.hora(f.m)}.${f.cumple ? " Cumple en " + C.MESES[f.cumple - 1] + "." : ""}</p><button class="bt lleno" id="esc">${ico("msj")}Escribirle</button><button class="ln" style="justify-self:center" id="baj">Dar de baja el lugar</button>`);
  $("#esc").onclick = () => mensaje(f, `Hola ${pila(f)}! Tu lugar de los ${losDias(f.dow)} a las ${C.hora(f.m)} sigue reservado. Nos vemos. Cacho`);
  $("#baj").onclick = e => { const b = e.currentTarget; if (!seguro(b, "Sí, liberar el lugar")) return; conBoton(b, async () => { if (await hacer("cancelar", { id: f.id })) { hoja.close(); avisar("Lugar liberado"); } }); };
}

/* ---------- avisos: lo que entró, recordatorios de mañana y lista de espera ---------- */
const manana = () => { const m = C.mas(C.hoy(), 1); return C.delDia(m).filter(t => !t.bloq && !acompana(t)); };
/* turnos y lugares fijos pedidos desde la web en los últimos 3 días, el más nuevo arriba. Con los clientes inventados se suman tres de muestra */
let visto = guardado("cacho_visto") || 0;
function entraron() {
  const d3 = Date.now() - 2592e5, l = S.turnos.filter(t => t.cuenta && t.creado > d3 && !t.bloq && !paso(t)).concat(S.fijos.filter(f => f.cuenta && f.creado > d3).map(f => ({ ...f, esFijo: 1 }))).sort((a, b) => b.creado - a.creado).slice(0, 12);
  if (S.ejemplo && l.length < 3) { const e = []; for (let i = 1; i < 6 && e.length < 3 - l.length; i++) { const x = C.delDia(C.mas(C.hoy(), i)).find(t => t.ej && t.serv !== "fijo" && !e.some(y => y.nombre === t.nombre)); if (x) e.push({ ...x, creado: Date.now() - [7, 52, 190][e.length] * 6e4, nuevo: e.length !== 1 ? 1 : 0 }); } l.push(...e); }
  return l;
}
const sinVer = () => entraron().filter(t => !t.ej && t.creado > visto);
const hace = ms => { const n = Math.max(0, Math.round((Date.now() - ms) / 6e4)); return n < 1 ? "recién" : n < 60 ? `hace ${n} min` : n < 1440 ? `hace ${Math.floor(n / 60)} h` : n < 2880 ? "ayer" : `hace ${Math.floor(n / 1440)} días`; };
const FR = { todo: "cualquier hora", manana: "a la mañana", tarde: "a la tarde" };
function pendientes() { return (vista === "avisos" ? 0 : sinVer().length) + S.retenidos.filter(o => !o.dicho).length + manana().filter(t => !t.ej && t.tel && !(S.avisos[t.id] || {}).rec && !(S.avisos[t.id] || {}).conf).length; }
function globo() { [["#globo", pendientes()], ["#globo2", S.pedidos.length]].forEach(([q, n]) => { const g = $(q); g.hidden = !n; g.textContent = n > 9 ? "9+" : n; }); }
function pintarAvisos() {
  const l = manana(), hasta = o => { const d = new Date(o.vence - 108e5); return C.hora(d.getUTCHours() * 60 + d.getUTCMinutes()); }, es = S.espera.filter(e => e.estado === "espera"), en = entraron();
  sinVer().forEach(t => nuevos.add(t.id)); const ult = Math.max(0, ...en.filter(t => !t.ej).map(t => t.creado)); if (ult > visto) guardar("cacho_visto", visto = ult);
  $("#p-avisos").innerHTML = `${cartelAvisos()}
    ${S.retenidos.length ? `<h2 class="sec" style="margin-top:6px">Se liberó un lugar</h2><div class="lista">${S.retenidos.map(o => `<div class="caja"><b>${C.nombreDia(o.k)} ${C.hora(o.m)}</b> es para ${C.esc(o.nombre)}. ${o.dicho ? "Ya le avisamos." : "Todavía no lo sabe."} Se le guarda hasta las ${hasta(o)}.<div class="ops" style="grid-template-columns:1.3fr 1fr;margin-top:12px"><button class="bt lleno" style="padding:0 10px;font-size:16.5px" data-ofe="${o.id}">${ico("msj")}${o.dicho ? "Escribirle" : "Avisarle"}</button><button class="bt b2 lleno" style="padding:0 10px;font-size:16.5px" data-salta="${o.id}">Al siguiente</button></div></div>`).join("")}</div>` : ""}
    <h2 class="sec" ${S.retenidos.length ? "" : `style="margin-top:6px"`}>Turnos que entraron</h2>${en.length ? `<div class="lista">${en.map(t => `<button class="t en ${nuevos.has(t.id) ? "nuevo" : ""}" data-ent="${t.id}"><span class="n"><span class="nom"><b>${C.esc(t.nombre)}</b>${t.nuevo ? NUEVO : ""}</span><small>${t.esFijo ? `Todos los ${losDias(t.dow)} ${C.hora(t.m)}, lugar fijo` : `${C.nombreDia(t.k)} ${horasDe(t)}. ${que(t)}${C.esc(conQuien(t))}`}</small></span><span class="p"><small>${hace(t.creado)}</small></span></button>`).join("")}</div>` : `<p class="nota" style="margin:0">Cuando alguien reserve desde la web, aparece acá.</p>`}
    <h2 class="sec" style="margin-top:28px">Recordatorios para mañana</h2><p class="nota" style="margin:0 0 10px">A los que activaron los avisos les llega solo. Al resto, un toque y sale por WhatsApp con el botón para confirmar o cancelar.</p>
    ${l.length ? `<div class="lista num">${l.map(t => { const a = S.avisos[t.id] || {}, e = a.conf ? "Confirmó" : a.rec === "push" || a.rec === "wa" ? "Avisado solo" : a.rec ? "Avisado" : ""; return `<button class="t ${e ? "ya" : ""}" data-rec="${t.id}"><span class="h">${C.hora(t.m)}</span><span class="n">${C.esc(t.nombre)}${t.nuevo ? SIMB : ""}<small>${t.tel || t.ej ? que(t) + C.esc(conQuien(t)) : "Sin WhatsApp cargado"}</small></span><span class="p">${e || (t.tel || t.ej ? `<span style="text-decoration:underline">Recordar</span>` : "")}</span></button>`; }).join("")}</div>` : `<p class="nota" style="margin:0">Mañana no hay turnos.</p>`}
    <h2 class="sec" style="margin-top:28px">Lista de espera</h2>${es.length ? `<div class="lista num">${es.map(e => `<div class="t" style="grid-template-columns:1fr auto"><span class="n">${C.esc(e.nombre)}${e.nuevo ? SIMB : ""}<small>${C.nombreDia(e.k)}, ${FR[e.franja]}</small></span><button class="x" style="margin:0" data-sines="${e.id}" aria-label="Sacar a ${C.esc(e.nombre)} de la lista">${ico("x")}</button></div>`).join("")}</div>` : `<p class="nota" style="margin:0">Cuando un día se llena, los clientes se anotan desde la web. Si alguien cancela, el lugar se le guarda al primero.</p>`}`;
}

/* ---------- más ---------- */
function pintarMas() {
  const n = (x, t) => x ? `<small>${x} ${t}</small>` : "", rn = S.resenas.filter(r => r.publica && !r.visible).length, cn = S.inscriptos.filter(i => i.estado === "nuevo").length;
  $("#p-mas").innerHTML = `<div class="menu">${[["historia", "foto", "Historia de Instagram", ""], ["vuelven", "msj", "Recuperar clientes", ""], ["opiniones", "estrella", "Opiniones", ""], ["fotos", "foto", "Fotos de la web", ""], ["curso", "curso", "Curso", n(cn, cn === 1 ? "nuevo" : "nuevos")], ["ajustes", "aj", "Ajustes", "Horarios, precios y días"]].map(([v, i, t, s]) => `<button data-v="${v}">${ico(i)}<span>${t}${s && s[0] !== "<" ? `<small style="color:var(--gris)">${s}</small>` : s}</span></button>`).join("")}</div>`;
}

/* ---------- recuperar ---------- */
const MUESTRA = [["Iván C.", 5, "Mullet"], ["Tobías M.", 6, "Corte y barba"], ["Lisandro P.", 7, "Mid fade"], ["Damián R.", 9, "Corte"], ["Kevin A.", 11, "Modern mullet"]];
function perdidos() {
  const r = S.perdidos.map(t => ({ id: t.id, nombre: t.nombre, tel: t.tel, sem: Math.round((C.fecha(C.hoy()) - C.fecha(t.k)) / 6048e5), que: t.corte ? C.CORTES[t.corte] : C.servicio(t.serv).n }));
  return r.concat(S.ejemplo ? MUESTRA.map(([n, sem, que], i) => ({ id: "mu" + i, nombre: n, sem, que, ej: 1 })) : []).sort((a, b) => b.sem - a.sem);
}
function pintarVuelven() {
  const l = perdidos(), h = S.escritos || {};
  $("#p-vuelven").innerHTML = `<p class="nota">Pasó un mes o más desde su último corte. Tocá uno y le escribís.</p><div class="lista" style="margin-top:16px">${l.map(x => `<button class="t ${h[x.id] ? "ya" : ""}" style="grid-template-columns:1fr auto" data-per="${x.id}"><span class="n">${C.esc(x.nombre)}<small>${x.que}</small></span><span class="p">${x.sem} semanas<small>${h[x.id] ? "Ya le escribiste" : ""}</small></span></button>`).join("") || `<p class="nota">Por ahora vinieron todos.</p>`}</div>`;
}

/* ---------- tienda ---------- */
const fotoProd = p => p.foto || p.ej ? `<img src="${p.ej ? `img/m-${p.dibujo}.webp` : `/api/foto/${p.id}`}" width="64" height="64" alt="">` : `<span class="dib">${ico("foto")}</span>`;
function pintarTienda() {
  const ej = S.productos.some(p => p.ej);
  $("#p-tienda").innerHTML = `${S.pedidos.length ? `<h2 class="sec">Apartado, para entregar</h2><div class="lista">${S.pedidos.map(p => { const t = p.turno && S.turnos.find(x => x.id === p.turno); return `<div class="caja ${nuevos.has(p.id) ? "nuevo" : ""}"><b>${C.esc(p.que)}</b>, ${C.pesos(p.precio)}<br>${C.esc(p.nombre)}${p.nuevo ? SIMB : ""}${t ? `, viene ${C.nombreDia(t.k).toLowerCase()} ${C.hora(t.m)}` : ""}<div class="ops" style="grid-template-columns:1fr 1fr;margin-top:12px"><button class="bt lleno" style="padding:0 10px;font-size:16.5px" data-entr="${p.id}">Entregado</button><button class="bt b2 lleno" style="padding:0 10px;font-size:16.5px" data-suel="${p.id}">No lo lleva</button></div></div>`; }).join("")}</div>` : ""}
    <h2 class="sec">Lo que vendés</h2>${ej ? `<p class="nota" style="margin:0 0 10px">Estos dos son de muestra. Se van solos cuando cargues el primero.</p>` : S.productos.length ? "" : `<p class="nota" style="margin:0 0 10px">Todavía no cargaste nada. Mientras esté vacío, la tienda no se ve en la web.</p>`}
    <div class="lista num">${S.productos.map(p => `<button class="t pdr" ${p.ej ? "disabled" : `data-prod="${p.id}"`}>${fotoProd(p)}<span class="n">${C.esc(p.nombre)}<small>${p.stock ? `${p.stock} en stock` : "Agotado"}</small></span><span class="p">${C.pesos(p.precio)}</span></button>`).join("")}</div><button class="bt lleno" style="margin-top:14px" data-prod="nuevo">${ico("mas")}Cargar un producto</button>`;
}
/* achica la foto en el celular antes de subirla */
async function achicar(f, pw = 800, ph = 800) { const u = URL.createObjectURL(f), i = await img(u), iw = i.naturalWidth, ih = i.naturalHeight, e = Math.max(pw / iw, ph / ih), k = Math.min(1, 1 / e), sw = pw / e, sh = ph / e, c = document.createElement("canvas"); c.width = Math.round(pw * k); c.height = Math.round(ph * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let q = .84, d; do { d = c.toDataURL("image/jpeg", q); q -= .1; } while (d.length > 3e5 && q > .3); return d; }
function hojaProd(id) {
  const p = S.productos.find(x => x.id === id) || {}; let foto = null;
  abrir(`${cab(p.id ? "Editar" : "Producto nuevo")}<form class="ops" id="fpr" novalidate style="gap:14px"><label class="subir"><span id="fv">${p.foto ? `<img src="/api/foto/${p.id}" alt="">` : ico("foto")}</span><b id="ft">${p.foto ? "Cambiar la foto" : "Agregar una foto"}</b><input type="file" accept="image/*" name="foto" class="oculto"></label>
    <label class="cp">Nombre<input name="nombre" maxlength="50" autocomplete="off" value="${C.esc(p.nombre || "")}" placeholder="Gorra negra"><span class="er" hidden></span></label><label class="cp">Detalle (opcional)<input name="detalle" maxlength="80" autocomplete="off" value="${C.esc(p.detalle || "")}" placeholder="Talle único"><span class="er" hidden></span></label>
    <div class="par2"><label class="cp">Precio<input name="precio" inputmode="numeric" autocomplete="off" value="${p.precio ? p.precio.toLocaleString("es-AR") : ""}"><span class="er" hidden></span></label><label class="cp">Cuántos tenés<input name="stock" inputmode="numeric" autocomplete="off" value="${p.stock ?? ""}"><span class="er" hidden></span></label></div><button class="bt lleno">Guardar</button>${p.id ? `<button type="button" class="ln" style="justify-self:center" id="sp">Sacarlo de la tienda</button>` : ""}</form>`);
  const f = $("#fpr"); f.foto.onchange = async () => { const a = f.foto.files[0]; if (!a) return; try { foto = await achicar(a); $("#fv").innerHTML = `<img src="${foto}" alt="">`; $("#ft").textContent = "Cambiar la foto"; } catch (e) { avisar("Esa foto no se pudo leer. Probá con otra."); } };
  f.onsubmit = e => { e.preventDefault(); const pr = +C.soloNum(f.precio.value), st = f.stock.value.trim(); if (errar(f.stock, /^\d{1,3}$/.test(st) ? "" : "Poné cuántos.") | errar(f.precio, pr >= 100 ? "" : "Poné el precio.") | errar(f.nombre, f.nombre.value.trim().length > 1 ? "" : "Poné el nombre.")) return; conBoton($("button.bt", f), async () => { if (await hacer("producto", { id: p.id, nombre: f.nombre.value, detalle: f.detalle.value, precio: pr, stock: +st, foto })) { hoja.close(); avisar("Listo, ya se ve en la web"); } }); };
  const s = $("#sp"); if (s) s.onclick = () => { if (seguro(s, "Sí, sacarlo")) conBoton(s, async () => { if (await hacer("sacarprod", { id: p.id })) hoja.close(); }); };
}

/* ---------- fotos de la web ---------- */
function pintarFotos() {
  const f = S.fotos || {}, uno = (d, n, q, dib) => `<button data-foto="${d}"><span class="${f[d] ? "con" : dib ? "dibu" : ""}">${f[d] ? `<img src="/api/foto/${f[d]}" alt="">` : dib ? `<img src="img/${d.replace("c-", "r-")}.webp?v=2" loading="lazy" alt="">` : ico("foto")}</span><b>${n}<small>${f[d] ? "Cambiar o sacar" : q}</small></b></button>`;
  $("#p-fotos").innerHTML = `<p class="nota" style="margin:0 0 14px">Son los que se ven en la web. Tocá uno para poner una foto mejor.</p><div class="fot">${Object.entries(C.CORTES).map(([k, n]) => uno("c-" + k, n, "Cambiar la foto", 1)).join("")}</div>`;
}
function hojaFoto(d) {
  const fam = d.startsWith("f-"), n = fam ? C.FAMOSOS.find(x => "f-" + x.id === d).n : C.CORTES[d.slice(2)], hay = (S.fotos || {})[d]; let foto = null;
  abrir(`${cab(n)}<form class="ops" id="ffo" novalidate style="gap:14px"><label class="subir"><span id="fv">${hay ? `<img src="/api/foto/${hay}" alt="">` : ico("foto")}</span><b id="ft">${hay ? "Elegir otra foto" : "Elegir la foto"}</b><input type="file" accept="image/*" name="foto" class="oculto"></label><p class="chico">${fam ? "Una donde se los vea bien a los dos, parados o en el sillón." : "De costado, con la cara y el corte completos y luz de frente."}</p><label class="ck"><input type="checkbox" name="ok"><span>Quien sale en la foto me dio permiso para ponerla en la web${fam ? "" : " (si es menor, su mamá o su papá)"}.</span></label><p class="er" hidden></p><button class="bt lleno">Subir a la web</button>${hay ? `<button type="button" class="ln" style="justify-self:center" id="sf">Sacarla de la web</button>` : ""}</form>`);
  const f = $("#ffo"), er = t => { const e = $(".er", f); e.textContent = t; e.hidden = !t; };
  f.foto.onchange = async () => { const a = f.foto.files[0]; if (!a) return; try { foto = await achicar(a, 960, 1200); $("#fv").innerHTML = `<img src="${foto}" alt="">`; er(""); } catch (e) { er("Esa foto no se pudo leer. Probá con otra."); } };
  f.onsubmit = e => { e.preventDefault(); if (!foto) return er("Elegí una foto."); if (!f.ok.checked) return er("Marcá que tenés el permiso."); conBoton($("button.bt", f), async () => { if (await hacer("ponerfoto", { donde: d, foto, permiso: 1 })) { hoja.close(); avisar("Listo, ya se ve en la web"); } }); };
  const s = $("#sf"); if (s) s.onclick = () => { if (seguro(s, "Sí, sacarla")) conBoton(s, async () => { if (await hacer("sacarfoto", { donde: d })) hoja.close(); }); };
}

/* ---------- opiniones ---------- */
const estrellas = n => `<span class="est" role="img" aria-label="${n} de 5">${[1, 2, 3, 4, 5].map(i => `<svg class="ico ${i <= n ? "ll" : ""}" aria-hidden="true"><use href="#i-estrella"/></svg>`).join("")}</span>`;
function pintarOpiniones() {
  $("#p-opiniones").innerHTML = `<p class="nota">Después de cobrar, tocá “Pedirle su opinión”. Son solo para vos.</p><a class="bt b2 lleno" style="margin-top:14px" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=CACHO%20BARBER%20Marcos%20Ju%C3%A1rez&query_place_id=ChIJBa2vYwB_yZUR0Qe1z-NuvCA">Ver las de Google</a>
    <div class="lista" style="margin-top:18px">${S.resenas.map(r => `<div class="caja ${nuevos.has(r.id) ? "nuevo" : ""}" style="display:grid;gap:8px">${estrellas(r.estrellas)}${r.texto ? `<p>${C.esc(r.texto)}</p>` : ""}<b>${C.esc(r.nombre)}</b></div>`).join("") || `<p class="nota" style="margin:0">Todavía no hay ninguna.</p>`}</div>`;
}

/* ---------- curso ---------- */
function pintarCurso() {
  const c = S.curso || { on: true, inicio: "", cupos: null }, ej = !S.curso && S.ejemplo;
  $("#p-curso").innerHTML = `<form class="ops" id="fcu" novalidate style="gap:14px;margin-top:14px"><label class="sw">Inscripción abierta<input type="checkbox" role="switch" name="on" ${c.on ? "checked" : ""}></label><div class="par2"><label class="cp">Empieza<input type="date" name="inicio" min="${C.hoy()}" value="${c.inicio || ""}"></label><label class="cp">Lugares<input name="cupos" inputmode="numeric" maxlength="2" value="${c.cupos || ""}"></label></div>${ej ? `<p class="chico">Hoy la web muestra una fecha de ejemplo. Guardá la tuya y se cambia.</p>` : ""}<button class="bt lleno">Guardar</button></form>
    <h2 class="sec" style="margin-top:28px">Anotados</h2><div class="lista">${S.inscriptos.map(i => `<div class="t ${i.estado === "nuevo" ? "nuevo" : ""}" style="grid-template-columns:1fr auto auto"><span class="n">${C.esc(i.nombre)}<small>${i.estado === "nuevo" ? "Todavía no le escribiste" : C.esc(i.tel)}</small></span><button class="ln" data-escur="${i.id}">Escribirle</button><button class="x" style="margin:0 -8px 0 0" data-bacur="${i.id}" aria-label="Sacar a ${C.esc(i.nombre)}">${ico("x")}</button></div>`).join("") || `<p class="nota" style="margin:0">Cuando alguien se anote desde la web, aparece acá.</p>`}</div>`;
  $("#fcu").onsubmit = e => { e.preventDefault(); const f = e.target; conBoton($("button", f), async () => { if (await hacer("curso", { on: f.on.checked, inicio: f.inicio.value, cupos: +C.soloNum(f.cupos.value) || null })) avisar("Guardado. Ya se ve en la web."); }); };
}

/* ---------- plata ---------- */
let per = "hoy";
function pintarPlata() {
  const s = S, h = C.hoy(), dow = (C.fecha(h).getDay() + 6) % 7, desde = per === "hoy" ? h : per === "semana" ? C.mas(h, -dow) : h.slice(0, 8) + "01", l = [], debe = [];
  for (let q = desde; q <= h; q = C.mas(q, 1)) C.delDia(q, s).forEach(t => { if (t.bloq) return; const c = cobro(t, s); if (c) { if (!c.no) l.push([t, c]); } else if (paso(t) && !t.cumple) debe.push(t); });
  const suma = f => l.reduce((a, [, c]) => a + (!f || c.f === f ? c.p : 0), 0), ds = []; for (let i = 0; ds.length < 6 && i > -30; i--) { const d = C.mas(h, i); if (C.horario(C.fecha(d).getDay(), s).on) ds.unshift(d); }
  const v = ds.map(d => C.delDia(d, s).reduce((a, t) => { const c = cobro(t, s); return a + (c && !c.no ? c.p : 0); }, 0)), max = Math.max(...v, 1);
  $("#p-plata").innerHTML = `<div class="pest">${[["hoy", "Hoy"], ["semana", "Semana"], ["mes", "Mes"]].map(([i, n]) => `<button data-per="${i}" aria-pressed="${i === per}">${n}</button>`).join("")}</div>
    <div class="cobr num">Cobrado ${{ hoy: "hoy", semana: "esta semana", mes: "este mes" }[per]}<b>${C.pesos(suma())}</b>${l.length} ${l.length === 1 ? "turno" : "turnos"}</div>
    <div class="ren num"><p>Efectivo<b>${C.pesos(suma("Efectivo"))}</b></p><p>Transferencia<b>${C.pesos(suma("Transferencia"))}</b></p></div>
    <h2 class="sec">Sin cobrar</h2>${debe.length ? `<div class="lista num">${debe.slice(-8).reverse().map(t => `<button class="t" data-deuda="${t.id}" data-kd="${t.k}"><span class="h">${C.hora(t.m)}</span><span class="n">${C.esc(t.nombre)}<small>${C.nombreDia(t.k)}, ${que(t).toLowerCase()}</small></span><span class="p">${C.pesos(vale(t))}</span></button>`).join("")}</div>` : `<p class="nota" style="margin:0">Nada pendiente. Todo cobrado.</p>`}
    <h2 class="sec">Últimos días</h2><div class="bars num" role="img" aria-label="${ds.map((d, i) => C.DIAS[C.fecha(d).getDay()] + " " + C.pesos(v[i])).join(", ")}">${ds.map((d, i) => `<div class="${d === h ? "hy" : ""}"><span>${v[i] ? Math.round(v[i] / 1000) + " mil" : "0"}</span><i style="height:${v[i] / max * 100}%"></i><span>${d === h ? "Hoy" : C.DIAS3[C.fecha(d).getDay()]}</span></div>`).join("")}</div>`;
}
/* ---------- ajustes ---------- */
const resumenDia = h => h.on ? `${C.hora(h.ini)} a ${C.hora(h.ult)}${h.cortes.map(([a, b]) => `<small>${b - a <= C.PASO ? `Sin turno a las ${C.hora(a)}` : `Corta de ${C.hora(a)} a ${C.hora(b)}`}</small>`).join("")}` : "No trabaja";
function proximosCerrados(s) { const out = []; for (let i = 0; i < 180; i++) { const x = C.mas(C.hoy(), i); if (C.lugares(C.fecha(x).getDay(), s).length && C.cierra(x, s)) out.push(x); } return out; }
function pintarAjustes() {
  const s = S, cer = proximosCerrados(s), j = s.tarjeta;
  $("#p-ajustes").innerHTML = `<h2 class="sec">Tus horarios</h2><p class="nota" style="margin:0 0 10px">Tocá un día para cambiarlo. La web ofrece solo estos turnos.</p>
    <div class="dl num">${[1, 2, 3, 4, 5, 6, 0].map(d => { const h = C.horario(d, s); return `<button class="t ${h.on ? "" : "off"}" data-hor="${d}"><span class="h">${C.cap(C.DIAS[d])}</span><span class="n">${resumenDia(h)}</span>${ico("der")}</button>`; }).join("")}</div>
    <h2 class="sec" style="margin-top:28px">Días que no atendés</h2>${cer.length ? `<div class="dl num">${cer.map(x => `<button class="t" style="grid-template-columns:1fr auto;min-height:54px" data-abrir="${x}"><span class="n">${C.cap(C.DIAS[C.fecha(x).getDay()])} ${C.fecha(x).getDate()} de ${C.MESES[C.fecha(x).getMonth()]}</span><span style="font-weight:600;text-decoration:underline">Abrir</span></button>`).join("")}</div>` : `<p class="nota" style="margin:0">Ninguno por ahora.</p>`}
    <form class="ops" id="vac" style="margin-top:12px;gap:12px" novalidate><div class="par2"><label class="cp">Desde<input type="date" name="a" min="${C.hoy()}"></label><label class="cp">Hasta<input type="date" name="b" min="${C.hoy()}"></label></div><button class="bt b2 lleno">Cerrar esos días</button></form>
    <h2 class="sec" style="margin-top:28px">Tus precios</h2><p class="nota" style="margin:0 0 6px">Lo que cambies acá se ve al instante en la web.</p>${[...C.SERV, { id: "fijo", n: "Cliente fijo" }].map(x => `<label class="pr">${x.n}<input class="num" inputmode="numeric" data-pr="${x.id}" value="${C.precio(x.id).toLocaleString("es-AR")}"></label>`).join("")}
    <h2 class="sec" style="margin-top:28px">Tarjeta de cortes</h2><form class="ops" id="ftj" novalidate style="gap:12px"><label class="sw">Dar un premio por venir<input type="checkbox" role="switch" name="on" ${j.on ? "checked" : ""}></label><div class="par2" style="grid-template-columns:110px minmax(0,1fr)"><label class="cp">Cada<select name="cada">${Array.from({ length: 19 }, (_, i) => i + 2).map(n => `<option ${n === j.cada ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="cp">Se gana<input name="premio" maxlength="60" value="${C.esc(j.premio)}"></label></div><button class="bt b2 lleno">Guardar la tarjeta</button><p class="chico">Suma un sello cada vez que cobrás un corte a un cliente con WhatsApp cargado.</p></form>
    <h2 class="sec" style="margin-top:28px">Entrada al panel</h2><p class="nota" style="margin:0 0 6px">${s.celulares ? `Los avisos llegan a ${s.celulares === 1 ? "1 equipo" : s.celulares + " equipos"}.` : "Ningún celular recibe avisos todavía."}</p>${cartelAvisos()}<div class="ops" style="gap:0"><button class="ln" data-clave>Cambiar la contraseña</button><button class="ln" data-salir>Cerrar la sesión acá</button><button class="ln" data-salir="todos">Cerrarla en todos los equipos</button>
    <button class="ln" style="margin-top:14px" data-ejemplo>${s.ejemplo ? "Sacar los clientes inventados" : "Volver a cargar los clientes inventados"}</button></div>`;
  $("#vac").onsubmit = e => {
    e.preventDefault(); const a = e.target.a.value, b = e.target.b.value || a; if (!a) return avisar("Elegí desde qué día"); if (b < a) return avisar("El “hasta” va después del “desde”");
    const l = []; for (let x = a, i = 0; x <= b && i < 120; x = C.mas(x, 1), i++) l.push(x); const n = l.reduce((t, x) => t + C.delDia(x).filter(y => !y.bloq).length, 0);
    conBoton($("button", e.target), async () => { if (await hacer("cerrar", { dias: l })) avisar(`${l.length === 1 ? "Día cerrado" : l.length + " días cerrados"}.${n ? ` Ojo: ya tenés ${n} ${n === 1 ? "turno anotado" : "turnos anotados"} ahí.` : ""}`); });
  };
  $("#ftj").onsubmit = e => { e.preventDefault(); const f = e.target; conBoton($("button", f), async () => { if (await hacer("tarjeta", { on: f.on.checked, cada: +f.cada.value, premio: f.premio.value })) avisar("Tarjeta guardada"); }); };
}
function hojaClave() {
  const cp = (n, t, a) => `<label class="cp">${t}<input type="password" name="${n}" autocomplete="${a}" maxlength="80"></label>`;
  abrir(`${cab("Cambiar la contraseña")}<form class="ops" id="fcl" novalidate style="gap:14px"><input type="text" name="u" autocomplete="username" value="cacho" hidden>${cp("v", "La de ahora", "current-password")}${cp("c", "La nueva", "new-password")}${cp("d", "La nueva, otra vez", "new-password")}<p class="er" hidden></p><button class="bt lleno">Cambiar</button><p class="chico">Se cierra la sesión en los demás equipos.</p></form>`);
  const f = $("#fcl"), er = t => { const p = $(".er", f); p.textContent = t; p.hidden = !t; };
  f.onsubmit = e => { e.preventDefault(); er(""); if (!f.v.value) return er("Escribí la contraseña de ahora."); const m = floja(f.c.value); if (m) return er(m); if (f.c.value !== f.d.value) return er("Las dos nuevas no coinciden.");
    conBoton($("button.bt", f), async () => { try { const s = await api("sesion"), sal = hexa(crypto.getRandomValues(new Uint8Array(24))); await api("cambiar-clave", { vieja: await huella(f.v.value, s.sal), sal, p: await huella(f.c.value, sal) }); hoja.close(); avisar("Contraseña cambiada"); } catch (x) { er(x.message); } }); };
}
async function tocarAvisos(b) {
  if (av === "instalar") return abrir(`${cab("En iPhone, primero instalala")}<ol class="pasos"><li>Abajo en Safari, tocá ${ico("comp")} <b>Compartir</b>.</li><li>Elegí <b>Agregar a inicio</b>.</li><li>Abrí <b>Agenda</b> desde el ícono nuevo, entrá con tu contraseña y tocá este mismo cartel.</li></ol><button class="bt lleno" data-x>Entendido</button>`);
  await conBoton(b, async () => { try { av = await pedirAvisos(true); } catch (e) { return avisar(e.message); } avisar(av === "ya" ? "Listo. Te mandamos uno de prueba." : av === "bloqueado" ? "Los avisos están bloqueados. Activalos en los permisos del navegador." : "Este navegador no permite avisos. Probá con Chrome."); traer(); }); if (!hoja.open) pintar();
}
const HORAS = Array.from({ length: 36 }, (_, i) => 360 + i * 30);  // 6:00 a 23:30
const selH = (n, v, t) => `<label class="cp">${t}<select name="${n}">${HORAS.map(m => `<option value="${m}" ${m === v ? "selected" : ""}>${C.hora(m)}</option>`).join("")}</select></label>`;
function hojaHorario(d) {
  const v = JSON.parse(JSON.stringify(C.horario(d)));
  const lee = () => { const f = $("#fh"); v.on = f.on.checked; if (f.ini) { v.ini = +f.ini.value; v.ult = +f.ult.value; v.cortes = $$(".corte", f).map(x => $$("select", x).map(y => +y.value)); } };
  const dib = () => {
    abrir(`${cab(C.cap(C.DIAS[d]))}<form class="ops" id="fh" style="gap:14px" novalidate><label class="sw">Trabajo este día<input type="checkbox" role="switch" name="on" ${v.on ? "checked" : ""}></label>
      ${v.on ? `<div class="par2">${selH("ini", v.ini, "Primer turno")}${selH("ult", v.ult, "Último turno")}</div><h3 class="sec" style="margin:4px 0 -4px">Horas que no atendés</h3>${v.cortes.map(([a, b], i) => `<div class="corte">${selH("a", a, "Desde")}${selH("b", b, "Vuelvo a las")}<button type="button" class="x" data-qc="${i}" aria-label="Quitar">${ico("x")}</button></div>`).join("")}<button type="button" class="ln" id="mc">${ico("mas")}Agregar un corte</button>` : ""}
      <p class="er" id="eh" style="color:var(--rojo);font-weight:500" hidden></p><button class="bt lleno">Guardar ${C.DIAS[d]}</button>${v.on ? `<button type="button" class="bt b2 lleno" id="todos">Usar en todos los días que trabajo</button>` : ""}</form>`);
    const f = $("#fh"), re = () => { const t = hoja.scrollTop; dib(); hoja.scrollTop = t; };
    f.on.onchange = () => { lee(); re(); };
    if ($("#mc")) $("#mc").onclick = () => { lee(); v.cortes.push([720, 840]); re(); };
    $$("[data-qc]", f).forEach(b => b.onclick = () => { lee(); v.cortes.splice(+b.dataset.qc, 1); re(); });
    const guardar = async ds => {
      lee(); const mal = t => { $("#eh").textContent = t; $("#eh").hidden = false; };
      if (v.on && v.ult <= v.ini) return mal("El último turno tiene que ser después del primero.");
      if (v.on && v.cortes.some(([a, b]) => b <= a)) return mal("En los cortes, “Vuelvo a las” tiene que ser después de “Desde”.");
      if (!await hacer("horario", { dias: ds, h: v })) return;
      const fuera = C.leer().turnos.filter(t => t.k >= C.hoy() && !t.bloq && ds.includes(C.fecha(t.k).getDay()) && !C.lugares(C.fecha(t.k).getDay()).includes(t.m)).length;
      hoja.close(); pintar(); avisar(fuera ? `Guardado. Quedan ${fuera} ${fuera === 1 ? "turno anotado" : "turnos anotados"} fuera de este horario.` : "Guardado. La web ya muestra este horario.");
    };
    f.onsubmit = e => { e.preventDefault(); conBoton($("button.bt:not([type])", f), () => guardar([d])); };
    if ($("#todos")) $("#todos").onclick = e => conBoton(e.currentTarget, () => guardar([...new Set([d, ...DS()])]));
  };
  dib();
}
const RAIZ = ["hoy", "avisos", "fijos", "tienda", "plata", "mas"], TIT = { hoy: "Agenda", avisos: "Avisos", fijos: "Fijos", tienda: "Tienda", plata: "Caja", mas: "Más", historia: "Historia", vuelven: "No vuelven", fotos: "Tus cortes", opiniones: "Opiniones", curso: "Curso", ajustes: "Ajustes" };
const VISTAS = { hoy: pintarHoy, fijos: pintarFijos, avisos: pintarAvisos, plata: pintarPlata, mas: pintarMas, historia: pintarHistoria, vuelven: pintarVuelven, tienda: pintarTienda, fotos: pintarFotos, opiniones: pintarOpiniones, curso: pintarCurso, ajustes: pintarAjustes };
function pintar() { if (adentro) VISTAS[vista](); }
/* cada sección queda en el historial: "Volver" y el botón atrás del celular van a la anterior */
const camino = [], NOMBRE = { resenas: "opiniones" }, deHash = () => { const h = location.hash.slice(1); return VISTAS[NOMBRE[h] || h] ? NOMBRE[h] || h : "hoy"; };
function ver(v, historial) { if (!historial && v !== vista) history.pushState(null, "", "#" + v); vista = v; if (camino.at(-2) === v) camino.pop(); else if (camino.at(-1) !== v) camino.push(v); $("#atras").hidden = RAIZ.includes(v); $("#lg").hidden = !RAIZ.includes(v); $("#tit").textContent = TIT[v]; $$(".v").forEach(s => s.classList.toggle("on", s.id === "p-" + v)); const b0 = RAIZ.includes(v) ? v : "mas"; $$(".barra button").forEach(b => b.dataset.v === b0 ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")); scrollTo(0, 0); pintar(); globo(); }
addEventListener("popstate", () => { if (!adentro) return; if (hoja.open) hoja.close(); ver(deHash(), true); traer(); });
$("#fecha").onchange = e => { if (e.target.value) { k = e.target.value; e.target.blur(); pintar(); } };
$("#atras").onclick = () => { if (camino.length > 1) history.back(); else ver("hoy"); };

document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || hoja.contains(b)) return; const d = b.dataset, o = x => S.retenidos.find(y => y.id === x);
  if (d.v) ver(d.v);
  else if (d.dia) { k = d.dia; pintar(); }
  else if (d.sig) { const t = buscarLejos(d.sig); if (t) { k = t.k; pintar(); hojaTurno(t); } }
  else if (d.deuda) { k = d.kd; const t = buscar(d.deuda); if (t) hojaTurno(t); }
  else if (["hoy", "semana", "mes"].includes(d.per)) { per = d.per; pintar(); }
  else if (d.t) { const t = buscar(d.t); if (!t) return; nuevos.delete(t.fijo || t.id); hojaTurno(t); }
  else if (d.ent) { nuevos.delete(d.ent); if (S.fijos.some(f => f.id === d.ent)) return hojaFijo(d.ent); const t = S.turnos.find(x => x.id === d.ent) || buscarLejos(d.ent); if (t) { k = t.k; hojaTurno({ ...t, nuevo: t.nuevo || (t.ej && !!b.querySelector(".nv")) }); } }
  else if (d.libre) hojaLibre(+d.libre);
  else if ("historia" in d) { hk = k; ver("historia"); }
  else if (d.hk) { hk = d.hk; pintar(); }
  else if (d.hf) { hfoto = d.hf; pintar(); }
  else if ("masFijo" in d) altaFijo();
  else if ("avisos" in d) tocarAvisos(b);
  else if (d.rec) { const t = manana().find(x => x.id === d.rec); if (t && (t.tel || t.ej)) recordar(t); }
  else if (d.ofe) { const x = o(d.ofe); mensaje(x, `Hola ${pila(x)}! Se liberó un turno ${C.nombreDia(x.k).toLowerCase()} a las ${C.hora(x.m)}. Si lo querés, tocá acá:\n${location.origin}/turno?o=${x.id}\n\nCacho`, () => hacer("dicho", { id: x.id })); }
  else if (d.salta) { if (seguro(b, "Sí, pasar")) conBoton(b, () => hacer("saltar", { id: d.salta })); }
  else if (d.sines) conBoton(b, () => hacer("sinespera", { id: d.sines }));
  else if (d.prod) hojaProd(d.prod);
  else if (d.foto) hojaFoto(d.foto);
  else if (d.entr) conBoton(b, async () => { if (await hacer("pedido", { id: d.entr, si: 1 })) avisar("Anotado como entregado"); });
  else if (d.suel) conBoton(b, async () => { if (await hacer("pedido", { id: d.suel, si: 0 })) avisar("Volvió al stock"); });
  else if (d.escur) { const x = S.inscriptos.find(i => i.id === d.escur); mensaje(x, `Hola ${pila(x)}, soy Cacho! Vi que te anotaste al curso de barbería. Te cuento cómo es y arreglamos día y hora.`, () => hacer("inscripto", { id: x.id, est: "visto" })); }
  else if (d.bacur) { if (!b.dataset.ok) { b.dataset.ok = 1; b.style.color = "var(--rojo)"; avisar("Tocá de nuevo para sacarlo de la lista"); return; } conBoton(b, () => hacer("inscripto", { id: d.bacur, est: "baja" })); }
  else if ("clave" in d) hojaClave();
  else if ("salir" in d) { if (seguro(b, "Sí, cerrar")) conBoton(b, async () => { try { await api("salir", { todos: d.salir ? 1 : 0 }); location.reload(); } catch (x) { avisar(x.message); } }); }
  else if ("cerrarDia" in d) {
    const n = C.delDia(k).length;
    if (C.cierra(k)) return conBoton(b, () => hacer("abrir", { dias: [k] }));
    abrir(`${cab("Cerrar " + C.nombreDia(k).toLowerCase())}<p>En la web nadie más va a poder reservar ese día.${n ? ` ${n === 1 ? "El turno que ya tenés sigue anotado" : `Los ${n} turnos que ya tenés siguen anotados`} hasta que los cambies o canceles.` : ""}</p><button class="bt lleno" id="cd">Cerrar el día</button>`);
    $("#cd").onclick = x => conBoton(x.currentTarget, async () => { if (await hacer("cerrar", { dias: [k] })) hoja.close(); });
  }
  else if (d.hor) hojaHorario(+d.hor);
  else if (d.abrir) conBoton(b, async () => { if (await hacer("abrir", { dias: [d.abrir] })) avisar("Listo, ese día vuelve a estar abierto"); });
  else if (d.fijo) { nuevos.delete(d.fijo); hojaFijo(d.fijo); }
  else if (d.per) { const x = perdidos().find(p => p.id === d.per); mensaje(x, `Hola ${pila(x)}, soy Cacho! Hace ${x.sem} semanas del último corte. Esta semana tengo lugar, elegís la hora acá:\n${location.origin}/#reservar`, () => hacer("escrito", { id: x.id })); }
  else if ("ejemplo" in d) conBoton(b, () => hacer("ejemplo", { on: !S.ejemplo }));
});
document.addEventListener("change", async e => {
  const r = e.target.closest("[data-res]"); if (r) { if (await hacer("resena", { id: r.dataset.res, si: r.checked })) avisar(r.checked ? "Ya se ve en la web" : "Ya no se ve en la web"); else r.checked = !r.checked; return; }
  const i = e.target.closest("[data-pr]"); if (!i) return; const n = +C.soloNum(i.value); if (n < 500 || n > 500000) { avisar("Revisá ese precio"); i.value = C.precio(i.dataset.pr).toLocaleString("es-AR"); return; } i.value = n.toLocaleString("es-AR"); if (await hacer("precio", { id: i.dataset.pr, n })) avisar("Precio cambiado en la web");
});
setInterval(() => { if (adentro && !document.hidden) traer(); }, 15000);
document.addEventListener("visibilitychange", () => { if (adentro && !document.hidden) traer(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
entrada();
