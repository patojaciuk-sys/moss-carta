/* Reglas del club: turnos, precios, luz y partidos. Las usan la web y el panel, así calculan siempre lo mismo. */
export const OFICIAL = false;                 // true recién cuando el dueño apruebe la web
export const CLUB = {
  nombre: "Via Padel + Bar", calle: "Hermano Fernando 162", ciudad: "Marcos Juárez, Córdoba",
  tel: "5493472548043", telLindo: "3472 54-8043", ig: "viapadelbar",
  mapa: "https://www.google.com/maps/search/?api=1&query=Via+Padel+Bar+Hermano+Fernando+162+Marcos+Juarez",
};
/* De ejemplo hasta que el dueño pase los suyos: precio, horario y carta. Se cambian desde el panel. */
export const BASE = { precio: 28000, desde: 480, hasta: 1470, dura: 90, cerrado: [], confirma: true, antes: 0, valle: { on: false, p: 20, h: [] } };
export const PAGOS = [["efectivo", "Efectivo"], ["transferencia", "Transferencia"], ["mp", "Mercado Pago"]];
export const CARTA = [
  { id: "cerveza", n: "Cerveza", obj: "birra", l: [["pinta-rubia", "Pinta rubia", 5500], ["pinta-roja", "Pinta roja", 5800], ["balde", "Balde de porrones", 19000]] },
  { id: "sin", n: "Sin alcohol", obj: "gaseosa", l: [["agua", "Agua", 2200], ["gaseosa", "Gaseosa en lata", 2800], ["energizante", "Isotónica", 3200]] },
  { id: "comida", n: "Para comer", obj: "picada", l: [["picada", "Picada para cuatro", 24000], ["burger", "Hamburguesa completa", 9800], ["papas", "Papas con cheddar", 7500]] },
];
export const NIVELES = ["8va", "7ma", "6ta", "5ta", "4ta", "3ra"], RAMAS = ["Mixto", "Damas", "Caballeros"];

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], D3 = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const dosd = n => String(n).padStart(2, "0");
export const hora = m => Math.floor(m / 60) % 24 + ":" + dosd(m % 60);
export const clave = d => d.getFullYear() + "-" + dosd(d.getMonth() + 1) + "-" + dosd(d.getDate());
export const fecha = k => { const [y, m, d] = k.split("-"); return new Date(+y, m - 1, +d); };
export const mas = (k, n) => { const d = fecha(k); d.setDate(d.getDate() + n); return clave(d); };
/* siempre la hora de Argentina, esté donde esté el celular */
const reloj = () => new Date(Date.now() - 108e5);
export const hoy = () => reloj().toISOString().slice(0, 10);
export const minutos = () => reloj().getUTCHours() * 60 + reloj().getUTCMinutes();
export const pesos = n => "$" + Math.round(n).toLocaleString("es-AR");
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
export function nombreDia(k, corto) { const h = hoy(); if (k === h) return "Hoy"; if (k === mas(h, 1)) return "Mañana"; const d = fecha(k); return corto ? D3[d.getDay()] + " " + d.getDate() : cap(DIAS[d.getDay()]) + " " + d.getDate(); }
export const diaLargo = k => { const d = fecha(k); return cap(DIAS[d.getDay()]) + " " + d.getDate() + " de " + MESES[d.getMonth()]; };
/* "hoy 20:00" o "el viernes 26 a las 20:00", para meter en una frase */
export const enFrase = (k, m) => { const n = nombreDia(k); return (n === "Hoy" || n === "Mañana" ? n.toLowerCase() : "el " + n.toLowerCase()) + " a las " + hora(m); };

/* ---------- dónde está el sol en Marcos Juárez ese día a esa hora ---------- */
const LAT = -32.7, LON = -62.1, RAD = Math.PI / 180;
export function sol(k, m) {
  const d = fecha(k), n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5), b = 2 * Math.PI * (n - 81) / 364;
  const dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10)) * RAD, ec = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), H = (m + 4 * (LON + 45) + ec - 720) / 4 * RAD, f = LAT * RAD;
  return { e: Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)) / RAD, a: (Math.atan2(-Math.sin(H) * Math.cos(dec), Math.cos(f) * Math.sin(dec) - Math.sin(f) * Math.cos(dec) * Math.cos(H)) / RAD + 360) % 360 };
}
export function luzDe(k, m, dura = 90) { const a = sol(k, m).e, b = sol(k, m + dura).e; return a < -1 && b < 2 ? "con luces" : b < 1 && a > b ? "cae el sol" : a < 6 && b > a ? "sale el sol" : a > 48 ? "sol fuerte" : "con sol"; }

/* ---------- turnos ---------- */
/* la hora valle descuenta solo en las horas que marca el dueño */
export const enValle = (s, m) => s.ajustes.valle.on && s.ajustes.valle.h.includes(m);
export const precioDe = (s, m) => enValle(s, m) ? Math.round(s.ajustes.precio * (1 - s.ajustes.valle.p / 100) / 100) * 100 : s.ajustes.precio;
const conPago = (t, v) => !v ? t : v === "no" ? { ...t, pago: null } : typeof v === "string" ? { ...t, pago: v } : { ...t, pago: v.como, cob: v.monto };
export const cobrado = t => t.cob ?? t.precio;
const ELLOS = ["Tomás", "Lauti", "Bruno", "Facu", "Santi", "Joaco", "Mateo", "Nico", "Rama", "Gino", "Franco", "Benja"], ELLAS = ["Agus", "Valen", "Cami", "Lucía", "Juli", "Mica", "Pili", "Euge", "Sofi", "Caro", "Flor", "Meli"];
export function azar(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export const lugares = a => { const o = []; for (let m = a.desde; m + a.dura <= a.hasta; m += a.dura) o.push(m); return o; };
/* Agenda de ejemplo: siempre igual para un mismo día, así la web y el panel coinciden */
function ejemplos(k, s) {
  if (!s.ejemplo || k < mas(hoy(), -60)) return [];
  const lejos = Math.max(0, (fecha(k) - fecha(hoy())) / 864e5), finde = fecha(k).getDay() % 6 === 0, o = [];
  for (const m of lugares(s.ajustes)) {
    const p = (m >= 1080 ? .86 : m >= 930 ? .55 : m < 660 ? .3 : .22) + (finde ? .16 : 0) - Math.min(lejos, 13) * .036; if (azar(k + "|" + m) >= p) continue;
    const rama = RAMAS[Math.floor(azar(k + "r" + m) * 3)], jug = []; for (let i = 0; jug.length < 4; i++) { const l = rama === "Damas" || rama === "Mixto" && jug.length % 2 ? ELLAS : ELLOS, q = l[Math.floor(azar(m + "g" + i + k) * l.length)]; if (!jug.includes(q)) jug.push(q); }
    const r = azar(k + "f" + m), faltan = lejos < 6 && r < .26 ? 1 : lejos < 6 && r < .34 ? 2 : 0; jug.length = 4 - faltan;
    const id = "ej" + k + m, pasado = k < hoy() || k === hoy() && m + s.ajustes.dura < minutos(), q = azar(k + "p" + m);
    o.push({ id, k, m, nombre: jug[0] + " " + "RGMPSB"[Math.floor(azar(m + "i" + k) ** 2 * 6)] + ".", jug, faltan, nivel: NIVELES[Math.floor(azar(m + "n" + k) * 5)], rama, pago: pasado ? (q < .5 ? "transferencia" : q < .72 ? "mp" : "efectivo") : null, precio: precioDe(s, m), ej: true, web: true, pend: !!s.ajustes.confirma && !pasado && lejos < 7 && azar(k + "c" + m) < .15 && !s.confirmados.includes(id) && !s.pagosEj[id] });
  }
  return o.filter(t => !s.borrados.includes(t.id)).map(t => conPago(t, s.pagosEj[t.id])).map(t => s.sumados[t.id] ? { ...t, jug: t.jug.concat(s.sumados[t.id]), faltan: Math.max(0, t.faltan - s.sumados[t.id].length) } : t);
}
/* los partidos de torneo con horario ocupan la cancha solos */
const deTorneo = (k, s) => s.torneos.filter(t => s.ejemplo || !t.ej).flatMap(t => t.partidos.filter(p => p.k === k && p.ocupa).map(p => ({ id: t.id + "/" + p.id, k, m: p.m, dura: p.dura || s.ajustes.dura, bloqueo: true, torneo: t.id, partido: p.id, motivo: t.n })));
export function delDia(k, s) {
  const dow = fecha(k).getDay(), re = s.turnos.filter(t => t.k === k)
    .concat(s.fijos.filter(f => f.dow === dow && k >= f.desde && !f.saltos.includes(k)).map(f => conPago({ id: f.id + "@" + k, k, m: f.m, nombre: f.nombre, tel: f.tel, jug: [f.nombre], faltan: 0, fijo: f.id, precio: precioDe(s, f.m), pago: null }, s.pagosFijos[f.id + "@" + k])))
    .concat(s.bloqueos.filter(b => b.k === k).map(b => ({ ...b, bloqueo: true })), deTorneo(k, s));
  return re.concat(ejemplos(k, s).filter(t => !re.some(r => pisa(r, t.m, s)))).sort((a, b) => a.m - b.m);
}
export const cierra = (k, s) => s.cerrados.includes(k) || s.ajustes.cerrado.includes(fecha(k).getDay());
/* dos turnos se pisan aunque no empiecen a la misma hora (pasa si el dueño cambia el horario o la duración) */
export const pisa = (t, m, s) => t.m < m + s.ajustes.dura && m < t.m + (t.dura || s.ajustes.dura);
export function libres(k, s) { if (k < hoy() || cierra(k, s)) return []; const oc = delDia(k, s), min = k === hoy() ? minutos() + 10 : 0; return lugares(s.ajustes).filter(m => m >= min && !oc.some(t => pisa(t, m, s))); }
export const cuando = t => fecha(t.k).getTime() + t.m * 6e4, ahora = () => fecha(hoy()).getTime() + minutos() * 6e4;
export function partidos(s, n = 8) { const o = []; for (let i = 0; i < 8 && o.length < n; i++) { const k = mas(hoy(), i); if (!cierra(k, s)) o.push(...delDia(k, s).filter(t => t.faltan > 0 && cuando(t) > ahora())); } return o.slice(0, n); }

export const codigo = p => p + "-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => "ACDEFGHJKLMNPRTUVWXY34679"[b % 25]).join("");
export function telWa(t) {   // 3472 15 123456, 03472..., +54 9 3472... => formato que entiende WhatsApp
  let n = String(t).replace(/\D/g, "").replace(/^00/, ""); if (n.startsWith("54")) n = n.slice(2); if (n.startsWith("9") && n.length === 11) n = n.slice(1); n = n.replace(/^0/, "");
  if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d{6,8})$/, (x, a, b) => a.length + b.length === 10 ? a + b : x); return n.length === 10 ? "549" + n : null;
}
export const wa = (tel, txt) => "https://wa.me/" + (tel || "") + (txt ? "?text=" + encodeURIComponent(txt) : "");

/* ---------- lo que el panel suma de todos lados ---------- */
/* de ejemplo: dos que esperan una hora de mañana, una ocupada y otra que ya se liberó */
export function esperas(s) {
  const k = mas(hoy(), 1), l = s.ejemplo && !cierra(k, s) ? delDia(k, s).filter(t => t.ej && t.m > 1000).slice(0, 1).map(t => ({ id: "ejE1" + k, k, m: t.m, nombre: "Gino R.", ej: true })).concat(libres(k, s).slice(-1).map(m => ({ id: "ejE2" + k, k, m, nombre: "Caro M.", ej: true }))) : [];
  return s.espera.concat(l.filter(e => !s.borrados.includes(e.id))).filter(e => cuando(e) > ahora()).sort((a, b) => cuando(a) - cuando(b)).map(e => ({ ...e, libre: libres(e.k, s).includes(e.m) }));
}
/* cuántos abrieron la web, cuántos empezaron a reservar y cuántos reservaron ese día */
export function visitas(s, k) {
  const w = s.web[k] || {}, o = { v: w.v || 0, e: w.e || 0, r: w.r || 0 }; if (!s.ejemplo || k < mas(hoy(), -60)) return o;
  const f = k === hoy() ? Math.max(.1, minutos() / 1440) : 1, v = Math.round((34 + azar(k + "v") * 38 + (fecha(k).getDay() % 6 ? 0 : 16)) * f), e = Math.round(v * (.24 + azar(k + "z") * .12)); return { v: o.v + v, e: o.e + e, r: o.r + Math.round(e * (.42 + azar(k + "y") * .2)) };
}
export function clientes(s) {
  const M = new Map(), h = hoy(), a = ahora(), mira = t => { if (t.bloqueo) return; const c = t.tel && telWa(t.tel) || "n:" + t.nombre.trim().toLowerCase(), q = M.get(c) || { id: c, nombre: t.nombre, tel: t.tel || "", n: 0, gasto: 0, ult: "", prox: null, desde: t.k, ej: true }; if (cuando(t) <= a) { q.n++; if (t.k >= q.ult) { q.ult = t.k; q.nombre = t.nombre; } } else if (!q.prox || cuando(t) < cuando(q.prox)) q.prox = { k: t.k, m: t.m }; if (t.k < q.desde) q.desde = t.k; if (t.pago) q.gasto += cobrado(t); if (!t.ej) q.ej = false; if (t.fijo) q.fijo = t.fijo; M.set(c, q); };
  s.turnos.filter(t => t.k < mas(h, -60)).forEach(mira); for (let i = -60; i <= 14; i++) { const k = mas(h, i); if (!cierra(k, s)) delDia(k, s).forEach(mira); }
  return [...M.values()];
}
