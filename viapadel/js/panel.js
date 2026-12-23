/* Panel del dueño: agenda, avisos, turnos fijos, caja y ajustes. */
import * as L from "./logica.js?v=1";
import * as D from "./datos.js?v=1";
import { $, $$, ico, hoja, abre, cierra, aviso, cabeza, formu, sg, hunde } from "./comun.js?v=1";
const { hora, pesos, esc, nombreDia, diaLargo, enFrase, hoy, mas, CLUB } = L, cont = $("#cont"), SECC = ["agenda", "avisos", "fijos", "caja", "ajustes"];
let sec = "agenda", dia = hoy(), rango = "hoy", vistos = 0, todo = false;

/* ---------- cuentas ---------- */
const PAGO = { efectivo: "Efectivo", transferencia: "Transferencia" };
const waDe = (tel, txt, rot = "Avisarle") => { const n = tel && L.telWa(tel); return n ? `<a class="wa" target="_blank" rel="noopener" href="${esc(L.wa(n, txt))}">${ico("msj")}${rot}</a>` : ""; };
const quien = t => t.jug.length > 1 ? "con " + t.jug.slice(1).join(", ").replace(/, ([^,]*)$/, " y $1") : "";
const falta = n => n === 1 ? "le falta uno" : "le faltan " + n;
const hallado = (s, id) => { const k = id.startsWith("ej") ? id.slice(2, 12) : id.includes("@") ? id.split("@")[1] : s.turnos.find(t => t.id === id)?.k; return k ? L.delDia(k, s).find(t => t.id === id) : null; };
const ponePago = (s, t, como) => { if (t.ej) como ? s.pagosEj[t.id] = como : delete s.pagosEj[t.id]; else if (t.fijo) como ? s.pagosFijos[t.id] = como : delete s.pagosFijos[t.id]; else { const r = s.turnos.find(z => z.id === t.id); if (r) r.pago = como; } };
const saca = (s, t) => { if (t.ej) s.borrados.push(t.id); else if (t.fijo) s.fijos.find(f => f.id === t.fijo)?.saltos.push(t.k); else s.turnos = s.turnos.filter(z => z.id !== t.id); };
const lunes = k => mas(k, -((L.fecha(k).getDay() + 6) % 7)), tramo = () => { const h = hoy(), d = rango === "hoy" ? h : rango === "semana" ? lunes(h) : h.slice(0, 8) + "01", o = []; for (let k = d; k <= h; k = mas(k, 1)) o.push(k); return o; };
const terminado = t => L.cuando(t) + (t.dura || 90) * 6e4 <= L.ahora();
const hace = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "recién" : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : `hace ${Math.floor(m / 1440)} d`; };

/* ---------- secciones ---------- */
const V = {
  agenda(s) {
    const l = L.delDia(dia, s), h = hoy(), cer = L.cierra(dia, s), us = l.filter(t => !t.bloqueo), sin = us.filter(t => !t.pago), ya = dia === h ? L.minutos() : -1;
    const fil = l.map(t => ({ m: t.m, t })).concat(cer ? [] : L.lugares(s.ajustes).filter(m => !l.some(t => L.pisa(t, m, s))).map(m => ({ m }))).sort((a, b) => a.m - b.m), lib = cer ? 0 : L.libres(dia, s).length;
    const fila = ({ m, t }) => {
      const fin = m + (t?.dura || s.ajustes.dura), pasoYa = dia < h || dia === h && fin <= ya, c = (pasoYa ? " paso" : "") + (ya >= m && ya < fin ? " ya" : "");
      if (!t) return `<li><button class="f libre${c}" data-libre="${m}"${pasoYa ? " disabled" : ""}><span class="h num">${hora(m)}</span><span><b>Libre</b></span>${pasoYa ? "<span></span>" : ico("mas")}</button></li>`;
      if (t.bloqueo) return `<li><button class="f${c}" data-bloqueo="${esc(t.id)}"><span class="h num">${hora(m)}</span><span><b>Bloqueado</b><small>${esc(t.motivo || "Nadie puede reservar esta hora")}</small></span>${ico("ir")}</button></li>`;
      const bajo = [t.fijo ? "Turno fijo" : "", quien(t), t.faltan ? falta(t.faltan) : ""].filter(Boolean).map(L.cap).join(". ");
      return `<li><button class="f${c}${pasoYa && !t.pago ? " falta" : ""}" data-turno="${esc(t.id)}"><span class="h num">${hora(m)}</span><span><b>${esc(t.nombre)}</b>${bajo ? `<small>${esc(bajo)}</small>` : ""}</span><span class="d num">${pesos(t.precio)}<small>${t.pago ? "Cobrado" : "Sin cobrar"}</small></span></button></li>`;
    };
    const viejos = todo || dia !== h ? [] : fil.filter(({ m, t }) => m + (t?.dura || s.ajustes.dura) <= ya && (!t || t.bloqueo || t.pago)), cv = viejos.filter(f => f.t && !f.t.bloqueo).length, ver = fil.filter(f => !viejos.includes(f));
    return `<div class="dia"><button data-dia="-1" aria-label="Día anterior">${ico("ir")}</button><div class="fe"><h1>${nombreDia(dia)}</h1><span>${diaLargo(dia)}</span><input type="date" id="fecha" value="${dia}" aria-label="Elegir otra fecha"></div><button data-dia="1" aria-label="Día siguiente">${ico("ir")}</button></div>
${cer ? `<div class="cerrado"><h2>Este día está cerrado</h2><p>${us.length ? "Avisales a los que tenían turno. Tocá cada uno para escribirle." : "Nadie puede reservar."}</p>${s.cerrados.includes(dia) ? `<button class="bt" data-abrir>Abrir de nuevo</button>` : "<p>Se cambia en Más, en los días que abrís.</p>"}</div>` : `<div class="res num"><span><b>${us.length}</b>${us.length === 1 ? "turno" : "turnos"}</span><span><b>${lib}</b>${lib === 1 ? "libre" : "libres"}</span><span><b>${pesos(sin.reduce((a, t) => a + t.precio, 0))}</b>sin cobrar</span></div>`}
${fil.length ? `<ul class="ren">${viejos.length ? `<li><button class="f sinh vie" data-viejos><span>${cv ? `Ya jugaron ${cv} y están cobrados` : "Ver las horas que ya pasaron"}</span>${ico("mas")}</button></li>` : ""}${ver.map(fila).join("")}</ul>` : ""}
${!cer && dia >= h ? `<div class="pie"><button class="bt li" data-cerrar>${ico("lluvia")}Cerrar este día</button></div>` : ""}`;
  },
  avisos(s) {
    const pe = s.pedidos.filter(p => p.estado !== "entregado"), tel = v => v.ref && (hallado(s, v.ref)?.tel || s.espera.find(e => e.id === v.ref)?.tel) || "";
    const I = { turno: "cancha", cancelo: "x", falta: "falta", torneo: "copa", bar: "bar", espera: "hora", arrepentimiento: "x" };
    return `<h1>Avisos</h1>${pe.length ? `<h2 class="t">Pedidos del bar</h2>${pe.map(p => `<article class="ped"><header><h3>${esc(p.nombre)}, ${esc(p.donde)}</h3><span class="num">${pesos(p.total)}</span></header><p>${p.l.map(z => `${z.n} ${esc(z.t.toLowerCase())}`).join("<br>")}</p><p class="chico">${L.cap(hace(p.t))}${p.estado === "listo" ? ". Listo para llevar" : ""}</p>${p.estado === "nuevo" ? `<button class="bt az" data-listo="${p.id}">Ya está listo</button>` : `<div class="cp">Entregar y cobrar<div class="dos"><button class="bt n" data-entrega="${p.id}" data-como="efectivo">Efectivo</button><button class="bt n" data-entrega="${p.id}" data-como="transferencia">Transfer.</button></div></div>`}</article>`).join("")}` : ""}
${s.avisos.length ? `<h2 class="t">Lo último</h2>${s.avisos.slice(0, 40).map(v => `<div class="av${v.visto ? "" : " nuevo"}">${ico(I[v.tipo] || "campana")}<div><p>${esc(v.txt)}</p><small>${L.cap(hace(v.t))}</small></div>${v.tipo === "espera" ? waDe(tel(v), `Hola, te escribo de ${CLUB.nombre}. Se liberó la hora que querías. ¿La tomás?`, "Escribirle") : v.tipo === "turno" || v.tipo === "falta" ? waDe(tel(v), `Hola, te escribo de ${CLUB.nombre} por tu turno.`, "Escribirle") : ""}</div>`).join("")}` : `<p class="vacio">Acá aparecen las reservas, las cancelaciones y los pedidos del bar apenas entran. Probá reservar un turno desde la web.</p>`}`;
  },
  fijos(s) {
    const l = [...s.fijos].sort((a, b) => (a.dow + 6) % 7 - (b.dow + 6) % 7 || a.m - b.m);
    return `<h1>Turnos fijos</h1><p class="sub">Los que juegan todas las semanas a la misma hora.</p>${l.length ? `<ul class="ren" style="margin-top:16px">${l.map(f => `<li><button class="f sinh" data-fijo="${esc(f.id)}"><span><b>${esc(f.nombre)}</b><small>${L.cap(L.DIAS[f.dow])} a las ${hora(f.m)}</small></span>${ico("ir")}</button></li>`).join("")}</ul>` : `<p class="vacio">Todavía no hay ninguno. La hora queda ocupada sola todas las semanas.</p>`}<div class="pie"><button class="bt az" data-nuevofijo>${ico("mas")}Agregar un fijo</button></div>`;
  },
  caja(s) {
    const ks = tramo(), tu = ks.flatMap(k => L.delDia(k, s)).filter(t => !t.bloqueo && !L.cierra(t.k, s)), pe = s.pedidos.filter(p => ks.includes(p.k)), mv = s.movs.filter(v => ks.includes(v.k)), su = (l, f) => l.reduce((a, x) => a + f(x), 0), cob = tu.filter(t => t.pago), pc = pe.filter(p => p.pago);
    const T = su(cob, t => t.precio), B = su(pc, p => p.total), O = su(mv.filter(v => v.monto > 0), v => v.monto), G = su(mv.filter(v => v.monto < 0), v => v.monto), por = c => su(cob.filter(t => t.pago === c), t => t.precio) + su(pc.filter(p => p.pago === c), p => p.total) + su(mv.filter(v => v.pago === c), v => v.monto), deu = tu.filter(t => !t.pago && terminado(t)).reverse();
    return `<h1>Caja</h1><div style="margin-top:14px">${sg("rango", [["hoy", "Hoy"], ["semana", "Semana"], ["mes", "Mes"]], rango, "Período")}</div><p class="plata num">${pesos(T + B + O + G)}</p><p class="sub">cobrado ${rango === "hoy" ? "hoy" : rango === "semana" ? "desde el lunes" : "desde el 1"}</p>
<table class="det num"><tbody><tr><th scope="row">Turnos (${cob.length})</th><td>${pesos(T)}</td></tr><tr><th scope="row">Pedidos del bar (${pc.length})</th><td>${pesos(B)}</td></tr>${O ? `<tr><th scope="row">Otras ventas</th><td>${pesos(O)}</td></tr>` : ""}${G ? `<tr><th scope="row">Gastos</th><td>-${pesos(-G)}</td></tr>` : ""}<tr class="tot"><th scope="row">Total</th><td>${pesos(T + B + O + G)}</td></tr><tr><th scope="row">En efectivo</th><td>${por("efectivo") < 0 ? "-" : ""}${pesos(Math.abs(por("efectivo")))}</td></tr><tr><th scope="row">Por transferencia</th><td>${por("transferencia") < 0 ? "-" : ""}${pesos(Math.abs(por("transferencia")))}</td></tr></tbody></table>
<div class="pie"><button class="bt az" data-mov>${ico("mas")}Anotar venta o gasto</button></div>
${deu.length ? `<h2 class="t">Jugaron y falta cobrar</h2><ul class="ren" style="margin-top:10px">${deu.map(t => `<li><button class="f falta" data-turno="${esc(t.id)}"><span class="h num">${hora(t.m)}</span><span><b>${esc(t.nombre)}</b><small>${nombreDia(t.k)}</small></span><span class="d num">${pesos(t.precio)}</span></button></li>`).join("")}</ul>` : ""}
${mv.length ? `<h2 class="t">Ventas y gastos anotados</h2><ul class="lis">${mv.map(v => `<li><span>${esc(v.que)}<small>${nombreDia(v.k)}. ${PAGO[v.pago]}. ${v.monto < 0 ? "-" : ""}${pesos(Math.abs(v.monto))}</small></span><button class="wa" data-borramov="${v.id}">Borrar</button></li>`).join("")}</ul>` : ""}`;
  },
  ajustes(s) {
    const a = s.ajustes, op = (d, h, v) => { let o = ""; for (let m = d; m <= h; m += 30) o += `<option value="${m}"${m === v ? " selected" : ""}>${hora(m)}</option>`; return o; }, to = D.torneos(s);
    return `<h1>Más</h1><form id="aj" class="blo"><label class="cp">Precio del turno<input name="precio" inputmode="numeric" autocomplete="off" value="${a.precio}"></label><div class="dos"><label class="cp">Primer turno<select name="desde">${op(360, 1080, a.desde)}</select></label><label class="cp">Cierra a las<select name="hasta">${op(1080, 1560, a.hasta)}</select></label></div><div class="cp">Cuánto dura el turno${sg("dura", [[60, "1 hora"], [90, "1 hora y media"], [120, "2 horas"]], a.dura, "Duración del turno")}</div><div class="cp" id="abre">Días que abrís<div class="dias" role="group" aria-labelledby="abre">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" aria-label="${L.DIAS[d]}" aria-pressed="${!a.cerrado.includes(d)}" data-dow="${d}">${L.D3[d]}</button>`).join("")}</div></div><button class="bt az">Guardar</button></form>
${to.length || s.inscriptos.length ? `<h2 class="t">Anotados a torneos</h2>${s.inscriptos.length ? `<ul class="lis">${s.inscriptos.map(i => `<li><span>${esc(i.a)} y ${esc(i.b)}<small>${esc(i.nt || "")}</small></span>${waDe(i.tel, `Hola ${i.a}, te escribo de ${CLUB.nombre} por el torneo.`, "Escribirle")}</li>`).join("")}</ul>` : `<p class="vacio">Nadie se anotó desde la web todavía.</p>`}` : ""}
<h2 class="t">La muestra</h2><p class="sub">${s.ejemplo ? "Hay turnos y torneos inventados para que se vea cómo funciona." : "Los ejemplos ya no están. Queda lo que cargaste."}</p><div class="pie"><button class="bt li" data-ejemplo>${s.ejemplo ? "Sacar los ejemplos" : "Volver a poner los ejemplos"}</button></div><p class="chico" style="margin-top:18px">En esta muestra todo queda guardado en este celular. En la versión final los datos van a un servidor y se entra con la contraseña que elija el dueño.</p>`;
  },
};

/* ---------- hojas ---------- */
function hTurno(id) {
  const s = D.leer(), t = hallado(s, id); if (!t) return aviso("Ese turno ya no está", 1); const cer = L.cierra(t.k, s), pas = L.cuando(t) < L.ahora();
  abre(`<div class="hoja">${cabeza(esc(t.nombre), `${L.cap(enFrase(t.k, t.m))}${quien(t) ? ", " + esc(quien(t)) : ""}`)}${t.fijo ? `<p class="chico">Turno fijo de todas las semanas.</p>` : ""}${t.faltan ? `<p class="chico">${L.cap(falta(t.faltan))} y aparece en la web para que alguien se sume.</p>` : ""}
${t.pago ? `<div class="cp">Cobrado: ${pesos(t.precio)}, ${PAGO[t.pago].toLowerCase()}<button class="ln" data-cobra="" data-id="${esc(t.id)}">Me equivoqué, no está cobrado</button></div>` : cer ? "" : `<div class="cp">Cobrar ${pesos(t.precio)}<div class="dos"><button class="bt n" data-cobra="efectivo" data-id="${esc(t.id)}">Efectivo</button><button class="bt n" data-cobra="transferencia" data-id="${esc(t.id)}">Transfer.</button></div></div>`}
${t.tel ? `<div class="dos">${waDe(t.tel, cer ? `Hola ${t.nombre}, te escribo de ${CLUB.nombre}. ${L.cap(enFrase(t.k, t.m))} la cancha va a estar cerrada. ¿Te busco otro horario?` : `Hola ${t.nombre}, te esperamos ${enFrase(t.k, t.m)} en ${CLUB.nombre}.`, "WhatsApp")}<a class="wa" href="tel:+${L.telWa(t.tel) || ""}">Llamar</a></div>` : `<p class="chico">${t.ej ? "Es un turno de ejemplo, no tiene teléfono." : "No dejó teléfono."}</p>`}
${pas ? "" : `<div class="dos"><button class="bt li" data-mover="${esc(t.id)}">Mover</button><button class="bt li" data-cancelar="${esc(t.id)}">Cancelar</button></div>`}</div>`);
}
function hCancelar(id) { const t = hallado(D.leer(), id); if (!t) return cierra(); abre(`<div class="hoja">${cabeza("¿Cancelar el turno?", `${esc(t.nombre)}, ${enFrase(t.k, t.m)}`)}${t.fijo ? `<p class="chico">Se cancela solo esta fecha. El fijo sigue la semana que viene.</p>` : ""}<button class="bt rojo" data-sicancela="${esc(t.id)}">Sí, cancelarlo</button><button class="bt li" data-turno="${esc(t.id)}">No, dejarlo</button></div>`); }
function hAvisar(titulo, linea, l) { abre(`<div class="hoja">${cabeza(titulo, linea)}${l.length ? `<ul class="lis">${l.map(([n, sub, tel, txt]) => `<li><span>${esc(n)}<small>${esc(sub)}</small></span>${waDe(tel, txt) || `<small>Sin teléfono</small>`}</li>`).join("")}</ul>` : ""}<button class="bt n x2">Listo</button></div>`); $(".x2", hoja).onclick = () => cierra(); }
function siCancela(id) {
  const s = D.leer(), t = hallado(s, id); if (!t) return cierra(); const esp = s.espera.filter(e => e.k === t.k && e.m === t.m); D.cambia(q => saca(q, t)); pinta();
  hAvisar("Turno cancelado", `${L.cap(enFrase(t.k, t.m))} quedó libre.`, [...(t.ej ? [] : [[t.nombre, "Tenía el turno", t.tel, `Hola ${t.nombre}, te escribo de ${CLUB.nombre}. Tuvimos que cancelar tu turno: ${enFrase(t.k, t.m)}.`]]), ...esp.map(e => [e.nombre, "Estaba esperando esta hora", e.tel, `Hola ${e.nombre}, se liberó la cancha ${enFrase(t.k, t.m)}. ¿La tomás?`])]);
}
const opDias = (v, n = 21) => Array.from({ length: n }, (_, i) => mas(hoy(), i)).map(k => `<option value="${k}"${k === v ? " selected" : ""}>${nombreDia(k)}</option>`).join("");
function hMover(id) {
  const t = hallado(D.leer(), id); if (!t) return cierra(); abre(`<div class="hoja">${cabeza("Mover el turno", `${esc(t.nombre)}, ahora ${enFrase(t.k, t.m)}`)}<form class="hoja" style="padding:0"><div class="dos"><label class="cp">Día<select name="k">${opDias(t.k)}</select></label><label class="cp">Hora<select name="m"></select></label></div><button class="bt az">Mover</button></form></div>`);
  const f = $("form", hoja), b = $(".bt", f), pon = () => { const l = L.libres(f.elements.k.value, D.leer()); f.elements.m.innerHTML = l.length ? l.map(m => `<option value="${m}">${hora(m)}</option>`).join("") : `<option value="">Sin horas libres</option>`; b.disabled = !l.length; }; pon(); f.elements.k.onchange = pon;
  formu(f, async () => { const k = f.elements.k.value, m = +f.elements.m.value; const r = D.cambia(q => { const v = hallado(q, id); if (!v || !L.libres(k, q).includes(m)) return null; if (!v.ej && !v.fijo) { const z = q.turnos.find(y => y.id === id); z.k = k; z.m = m; delete z.dura; } else { saca(q, v); q.turnos.push({ id: L.codigo("V"), k, m, nombre: v.nombre, tel: v.tel || "", jug: v.jug, faltan: v.faltan, nivel: v.nivel, rama: v.rama, precio: v.precio, pago: v.pago, dura: q.ajustes.dura }); } return v; }); if (!r) { pon(); return aviso("Esa hora se acaba de ocupar", 1); } dia = k; pinta(); hAvisar("Turno movido", `${esc(r.nombre)} juega ${enFrase(k, m)}.`, r.tel ? [[r.nombre, "Contale el cambio", r.tel, `Hola ${r.nombre}, te escribo de ${CLUB.nombre}. Tu turno quedó para ${enFrase(k, m)}.`]] : []); });
}
function hLibre(m) {
  const k = dia; abre(`<div class="hoja">${cabeza("Anotar un turno", L.cap(enFrase(k, m)))}<form class="hoja" style="padding:0"><label class="cp">Nombre<input name="nombre" autocomplete="off" autocapitalize="words" maxlength="40"></label><label class="cp">WhatsApp, si lo tenés<input name="tel" type="tel" inputmode="tel" data-opcional="1" autocomplete="off" maxlength="22"></label><div class="cp">Cuántos son${sg("son", [[4, "4"], [3, "3"], [2, "2"], [1, "1"]], 4, "Cuántos jugadores son")}</div><label class="marca2"><input type="checkbox" name="fijo">Juega todas las semanas</label><button class="bt az">Anotar</button></form><button class="ln" style="justify-content:center" data-bloquear="${m}">Bloquear esta hora</button></div>`);
  formu($("form", hoja), async f => {
    const n = f.elements.nombre.value.trim(), tel = f.elements.tel.value.trim(), faltan = 4 - $(".sg", f).dataset.v, fijo = f.elements.fijo.checked;
    const r = D.cambia(q => { if (!L.libres(k, q).includes(m)) return 0; if (fijo) nuevoFijo(q, L.fecha(k).getDay(), m, n, tel, k); else q.turnos.push({ id: L.codigo("V"), k, m, nombre: n, tel, jug: [n], faltan, nivel: "", rama: "", precio: q.ajustes.precio, pago: null, dura: q.ajustes.dura }); return 1; });
    await cierra(); pinta(); r ? aviso(fijo ? "Anotado todas las semanas" : "Anotado") : aviso("Esa hora ya no está libre", 1);
  });
}
/* si en alguna fecha la hora ya está dada, el fijo saltea esa semana en vez de pisarla */
function nuevoFijo(q, dow, m, nombre, tel, desde) { const saltos = [...q.turnos, ...q.bloqueos].filter(t => t.k >= desde && L.fecha(t.k).getDay() === dow && L.pisa(t, m, q)).map(t => t.k); q.fijos.push({ id: L.codigo("F"), dow, m, nombre, tel, desde, saltos: [...new Set(saltos)] }); return saltos; }
function hBloquear(m) { const k = dia; abre(`<div class="hoja">${cabeza("Bloquear la hora", L.cap(enFrase(k, m)))}<form class="hoja" style="padding:0"><label class="cp">Motivo, si querés anotarlo<input name="motivo" autocomplete="off" maxlength="60" placeholder="Clase, arreglo, cumpleaños"></label><button class="bt az">Bloquear</button></form></div>`); formu($("form", hoja), async f => { const r = D.cambia(q => L.libres(k, q).includes(m) && q.bloqueos.push({ id: L.codigo("X"), k, m, dura: q.ajustes.dura, motivo: f.elements.motivo.value.trim() })); await cierra(); pinta(); r ? aviso("Hora bloqueada") : aviso("Esa hora ya no está libre", 1); }); }
function hCerrar() { const n = L.delDia(dia, D.leer()).filter(t => !t.bloqueo).length; abre(`<div class="hoja">${cabeza("¿Cerrar el día?", diaLargo(dia))}<p>${n ? `Hay ${n} ${n === 1 ? "turno" : "turnos"}. No se borran: te quedan en la lista para avisarles.` : "Nadie va a poder reservar ese día."}</p><button class="bt n" data-sicierra>Sí, cerrar el día</button><button class="bt li x">No, dejarlo abierto</button></div>`); }
function hFijo(id) {
  const s = D.leer(), f = s.fijos.find(z => z.id === id); if (!f) return aviso("Ese turno fijo ya no está", 1); const pr = []; for (let i = 0; pr.length < 4; i++) { const k = mas(hoy(), i); if (L.fecha(k).getDay() === f.dow && k >= f.desde) pr.push(k); }
  abre(`<div class="hoja">${cabeza(esc(f.nombre), `${L.cap(L.DIAS[f.dow])} a las ${hora(f.m)}`)}<div class="cp">Las próximas veces<ul class="lis">${pr.map(k => { const no = f.saltos.includes(k); return `<li><span>${nombreDia(k)}<small>${no ? "No juega" : "Juega"}</small></span><button class="wa" data-salto="${k}" data-id="${f.id}">${no ? "Que juegue" : "Saltear"}</button></li>`; }).join("")}</ul></div>${waDe(f.tel, `Hola ${f.nombre}, te escribo de ${CLUB.nombre} por tu turno de los ${L.DIAS[f.dow]}.`, "WhatsApp")}<button class="ln rojo" data-bajafijo="${f.id}">Dar de baja el fijo</button></div>`);
}
function hNuevoFijo() {
  const s = D.leer(), d = L.fecha(hoy()).getDay(); abre(`<div class="hoja">${cabeza("Agregar un fijo", "Queda ocupado todas las semanas.")}<form class="hoja" style="padding:0"><div class="dos"><label class="cp">Día<select name="dow">${[1, 2, 3, 4, 5, 6, 0].filter(x => !s.ajustes.cerrado.includes(x)).map(x => `<option value="${x}"${x === d ? " selected" : ""}>${L.cap(L.DIAS[x])}</option>`).join("")}</select></label><label class="cp">Hora<select name="m">${L.lugares(s.ajustes).map(m => `<option value="${m}"${m === 1200 ? " selected" : ""}>${hora(m)}</option>`).join("")}</select></label></div><label class="cp">Nombre<input name="nombre" autocomplete="off" autocapitalize="words" maxlength="40"></label><label class="cp">WhatsApp, si lo tenés<input name="tel" type="tel" inputmode="tel" data-opcional="1" autocomplete="off" maxlength="22"></label><button class="bt az">Agregar</button></form></div>`);
  formu($("form", hoja), async f => {
    const e = f.elements, dow = +e.dow.value, m = +e.m.value, r = D.cambia(q => { const o = q.fijos.find(z => z.dow === dow && L.pisa(z, m, q)); if (o) return { o }; let k = hoy(); while (L.fecha(k).getDay() !== dow) k = mas(k, 1); if (k === hoy() && m <= L.minutos()) k = mas(k, 7); return { sal: nuevoFijo(q, dow, m, e.nombre.value.trim(), e.tel.value.trim(), k) }; });
    if (r.o) return aviso(`Esa hora ya es de ${r.o.nombre}`, 1); await cierra(); pinta(); aviso(r.sal.length ? `Agregado. Saltea ${nombreDia(r.sal[0]).toLowerCase()} porque esa hora ya estaba dada` : "Fijo agregado");
  });
}
function hMov() {
  abre(`<div class="hoja">${cabeza("Anotar en la caja")}<form class="hoja" style="padding:0">${sg("tipo", [["v", "Venta"], ["g", "Gasto"]], "v", "Venta o gasto")}<label class="cp">Qué fue<input name="nombre" autocomplete="off" maxlength="50" placeholder="Pelotas, hielo, barra"></label><label class="cp">Monto<input name="monto" inputmode="numeric" autocomplete="off" maxlength="12"></label>${sg("pago", [["efectivo", "Efectivo"], ["transferencia", "Transferencia"]], "efectivo", "Cómo se pagó")}<button class="bt az">Anotar</button></form></div>`);
  formu($("form", hoja), async f => { const n = plata(f.elements.monto.value), g = $$(".sg", f); if (!n) { f.elements.monto.focus(); throw new Error("Escribí el monto con números"); } D.cambia(q => q.movs.unshift({ id: L.codigo("M"), k: hoy(), que: f.elements.nombre.value.trim(), monto: g[0].dataset.v === "g" ? -n : n, pago: g[1].dataset.v })); await cierra(); pinta(); aviso("Anotado en la caja"); });
}
const plata = t => { const n = +String(t).replace(/[^\d]/g, ""); return n > 0 && n < 1e9 ? n : 0; };

/* ---------- moverse y dibujar ---------- */
function globo(s) { const n = s.avisos.filter(v => !v.visto && v.tipo !== "bar").length + s.pedidos.filter(p => p.estado === "nuevo").length, b = $("#nuevos"); b.hidden = !n; b.textContent = n > 99 ? "99" : n; return n; }
function pinta(arriba) {
  const s = D.leer(), y = scrollY; cont.innerHTML = V[sec](s); $$(".barra button").forEach(b => b.dataset.ir === sec ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")); $("#volver").hidden = sec === "agenda"; $(".cab .marca").hidden = sec !== "agenda"; scrollTo(0, arriba ? 0 : y);
  if (sec === "avisos" && s.avisos.some(v => !v.visto)) { D.cambia(q => q.avisos.forEach(v => v.visto = true)); globo(D.leer()); } else globo(s);
  if (sec === "agenda") $("#fecha").onchange = x => { if (x.target.value) { dia = x.target.value; pinta(1); } };
  if (sec === "caja") $(".sg", cont).addEventListener("click", x => { const b = x.target.closest("button"); if (b) { rango = b.dataset.v; pinta(); $(`.sg [data-v=${rango}]`, cont).focus({ preventScroll: true }); } });
  if (sec === "ajustes") $("#aj").addEventListener("submit", x => { x.preventDefault(); const f = x.target, p = plata(f.elements.precio.value), de = +f.elements.desde.value, ha = +f.elements.hasta.value, du = +$(".sg", f).dataset.v, ce = $$(".dias button", f).filter(b => b.getAttribute("aria-pressed") === "false").map(b => +b.dataset.dow); if (!p) { f.elements.precio.focus(); return aviso("Escribí el precio con números", 1); } if (ha - de < du) return aviso("El cierre tiene que ser después del primer turno", 1); if (ce.length === 7) return aviso("Dejá al menos un día abierto", 1); D.cambia(q => { q.turnos.forEach(t => t.dura ||= q.ajustes.dura); q.bloqueos.forEach(t => t.dura ||= q.ajustes.dura); q.ajustes = { precio: p, desde: de, hasta: ha, dura: du, cerrado: ce }; }); pinta(); aviso("Guardado. La web ya lo muestra"); });
}
const lee = () => { const h = location.hash.slice(1); return SECC.includes(h) ? h : "agenda"; };
const ir = n => { if (n === sec) return scrollTo({ top: 0 }); location.hash = n; };
addEventListener("hashchange", () => { const n = lee(); if (n !== sec) { sec = n; pinta(1); } });
document.addEventListener("click", async x => {
  const b = x.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.ir) return ir(d.ir); if (b.id === "volver") return ir("agenda");
  if (d.dia) { dia = mas(dia, +d.dia); return pinta(1); } if ("viejos" in d) { todo = true; return pinta(); }
  if (d.libre) return hLibre(+d.libre); if (d.turno) return hTurno(d.turno); if (d.mover) return hMover(d.mover); if (d.cancelar) return hCancelar(d.cancelar); if (d.fijo) return hFijo(d.fijo); if (d.bloquear) return hBloquear(+d.bloquear);
  if ("nuevofijo" in d) return hNuevoFijo(); if ("mov" in d) return hMov(); if ("cerrar" in d) return hCerrar();
  if (d.dow) return b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
  try {
    if ("cobra" in d) { D.cambia(q => { const t = hallado(q, d.id); if (t) ponePago(q, t, d.cobra || null); }); await cierra(); pinta(); return aviso(d.cobra ? `Cobrado, ${PAGO[d.cobra].toLowerCase()}` : "Quedó sin cobrar"); }
    if (d.sicancela) return siCancela(d.sicancela);
    if (d.bloqueo) { const v = D.leer().bloqueos.find(z => z.id === d.bloqueo); return v && abre(`<div class="hoja">${cabeza("Hora bloqueada", L.cap(enFrase(v.k, v.m)) + (v.motivo ? ". " + esc(v.motivo) : ""))}<button class="bt az" data-desbloquear="${v.id}">Dejarla libre</button></div>`); }
    if (d.desbloquear) { D.cambia(q => q.bloqueos = q.bloqueos.filter(z => z.id !== d.desbloquear)); await cierra(); pinta(); return aviso("Quedó libre"); }
    if ("sicierra" in d) { const l = L.delDia(dia, D.leer()).filter(t => !t.bloqueo); D.cambia(q => q.cerrados.includes(dia) || q.cerrados.push(dia)); pinta(1); const c = l.filter(t => t.tel); return c.length ? hAvisar("Día cerrado", "Avisales a los que tenían turno.", c.map(t => [t.nombre, hora(t.m), t.tel, `Hola ${t.nombre}, te escribo de ${CLUB.nombre}. ${L.cap(enFrase(t.k, t.m))} la cancha va a estar cerrada. ¿Te busco otro horario?`])) : (await cierra(), aviso("Día cerrado")); }
    if ("abrir" in d) { D.cambia(q => q.cerrados = q.cerrados.filter(k => k !== dia)); pinta(); return aviso("Abierto de nuevo"); }
    if (d.listo) { D.cambia(q => { const p = q.pedidos.find(z => z.id === d.listo); if (p) p.estado = "listo"; }); return pinta(); }
    if (d.entrega) { D.cambia(q => { const p = q.pedidos.find(z => z.id === d.entrega); if (p) { p.estado = "entregado"; p.pago = d.como; } }); pinta(); return aviso("Entregado y en la caja"); }
    if (d.salto) { D.cambia(q => { const f = q.fijos.find(z => z.id === d.id); if (f) f.saltos = f.saltos.includes(d.salto) ? f.saltos.filter(k => k !== d.salto) : [...f.saltos, d.salto]; }); pinta(); return hFijo(d.id); }
    if (d.bajafijo) { if (!d.seguro) { d.seguro = 1; b.textContent = "Tocá de nuevo para darlo de baja"; return; } D.cambia(q => q.fijos = q.fijos.filter(z => z.id !== d.bajafijo)); await cierra(); pinta(); return aviso("Fijo dado de baja"); }
    if (d.borramov) { D.cambia(q => q.movs = q.movs.filter(z => z.id !== d.borramov)); pinta(); return aviso("Borrado"); }
    if ("ejemplo" in d) { const v = D.cambia(q => q.ejemplo = !q.ejemplo); pinta(); return aviso(v ? "Volvieron los ejemplos" : "Listo, sin ejemplos"); }
  } catch (er) { aviso(er.message, 1); }
});
D.alCambiar(() => { const n = globo(D.leer()); if (n > vistos) aviso(D.leer().avisos[0]?.txt || "Hay algo nuevo"); vistos = n; pinta(); });
setInterval(() => { if (!hoja.open && !document.hidden && sec !== "ajustes") pinta(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !hoja.open && sec !== "ajustes") pinta(); });
hunde(".bt,.wa"); sec = lee(); pinta(); vistos = globo(D.leer());
