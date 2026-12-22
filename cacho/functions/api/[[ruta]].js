/* Servidor de Cacho Barber: turnos, panel, avisos, lista de espera, tienda, cuenta, reseñas y curso.
   Corre en Cloudflare Pages con la base D1 "DB". Las reglas de horarios son las mismas que usa la web (js/logica.js). */
import { crear } from "../../js/logica.js";
import { preparar } from "../_lib/base.js";
import { enviarPush } from "../_lib/push.js";

const MIN = 6e4, DIA = 864e5, L = crear(() => ({}));
const js = (o, st = 200, h = {}) => new Response(o === null ? null : JSON.stringify(o), { status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });
class Mal extends Error { constructor(t, st = 400) { super(t); this.st = st; } }
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const sha = async t => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const llave = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const esDia = k => /^\d{4}-\d\d-\d\d$/.test(k || "");
const ent = (v, a, b) => { const n = Math.round(Number(v)); if (!(n >= a && n <= b)) throw new Mal("Revisá los datos"); return n; };
const PUSH_OK = /^https:\/\/([\w-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;
const RESENA = "https://search.google.com/local/writereview?placeid=ChIJBa2vYwB_yZUR0Qe1z-NuvCA";
const AJUSTES = { precios: {}, horario: {}, cerrados: [], abiertos: [], libres: [], ejemplo: true, historias: [], escritos: {}, conocidos: [], tarjeta: { on: true, cada: 10, premio: "Un corte gratis" }, curso: null };
const TIENDA_EJ = [{ id: "ej-gorra", nombre: "Gorra Cacho Barber", precio: 18000, stock: 6, dibujo: "gorra", ej: 1 }, { id: "ej-remera", nombre: "Remera Cacho Barber", precio: 22000, stock: 4, dibujo: "remera", ej: 1 }];
const cursoEj = () => { let k = L.mas(L.hoy(), 35); while (L.fecha(k).getDay() !== 1) k = L.mas(k, 1); return { on: true, inicio: k, cupos: 4, ej: 1 }; };

export async function onRequest(ctx) {
  const { request: r, env, params } = ctx, db = env.DB, ruta = [].concat(params.ruta || []).join("/");
  if (!db) return js({ error: "Falta conectar la base de datos" }, 503);
  try {
    if (r.method === "POST") {
      const o = r.headers.get("origin"); if (o && o !== new URL(r.url).origin) throw new Mal("No permitido", 403);
      if (+(r.headers.get("content-length") || 0) > 4e5) throw new Mal("La foto es muy pesada", 413);
    }
    await preparar(db);
    const x = { r, env, db, u: new URL(r.url), ip: r.headers.get("cf-connecting-ip") || "local", luego: p => ctx.waitUntil(p.catch(e => console.error(e))) };
    if (ruta.startsWith("foto/")) return await foto(x, ruta.slice(5));
    const f = RUTAS[r.method + " " + ruta]; if (!f) throw new Mal("No existe", 404);
    const d = r.method === "POST" ? await r.json().catch(() => { throw new Mal("Revisá los datos"); }) : Object.fromEntries(x.u.searchParams);
    if (ruta !== "cron") x.luego(tareas(x));
    const res = await f(x, d); return res instanceof Response ? res : js(res);
  } catch (e) {
    if (e instanceof Mal) return js({ error: e.message }, e.st);
    if (/UNIQUE constraint failed: (turnos|fijos)/.test(e.message)) return js({ error: "Ese horario se acaba de ocupar. Elegí otro." }, 409);
    console.error(e); return js({ error: "Algo falló de nuestro lado. Probá de nuevo." }, 500);
  }
}

/* ---------- base ---------- */
const conf = async (db, c) => { const r = await db.prepare("SELECT valor FROM config WHERE clave=?").bind(c).first(); return r ? JSON.parse(r.valor) : null; };
const poner = (db, c, v) => db.prepare("INSERT INTO config VALUES(?1,?2) ON CONFLICT(clave) DO UPDATE SET valor=?2").bind(c, JSON.stringify(v));
const cambio = db => db.prepare("UPDATE config SET valor = CAST(valor AS INTEGER) + 1 WHERE clave='version'");
async function secreto(x) { return x.sec || (x.sec = await conf(x.db, "secreto")); }
/* cuántas veces puede hacer lo mismo un mismo lugar, para frenar abusos. No se guarda la dirección, solo una huella que vence */
async function freno(x, que, n, min) {
  const c = que + ":" + (await sha(await secreto(x) + x.ip)).slice(0, 24), t = Date.now();
  const f = await x.db.prepare("INSERT INTO limite VALUES(?1,1,?2) ON CONFLICT(clave) DO UPDATE SET n = CASE WHEN hasta < ?3 THEN 1 ELSE n + 1 END, hasta = CASE WHEN hasta < ?3 THEN ?2 ELSE hasta END RETURNING n").bind(c, t + min * MIN, t).first();
  if (f.n > n) throw new Mal("Probaste muchas veces. Esperá unos minutos.", 429);
}
async function estado(db, desde = L.hoy()) {
  const [c, t, f, o] = await db.batch([
    db.prepare("SELECT clave, valor FROM config WHERE clave NOT IN ('claves','secreto','clave','sal')"),
    db.prepare("SELECT id, k, m, nombre, tel, wa, serv, corte, bloq, cuenta, creado, par FROM turnos WHERE estado='ok' AND k >= ?").bind(desde),
    db.prepare("SELECT id, dow, m, nombre, tel, wa, cumple, desde, saltos, cuenta, creado FROM fijos WHERE activo=1"),
    db.prepare("SELECT o.id, o.k, o.m, o.vence, o.dicho, e.nombre, e.tel, e.id espera FROM ofertas o JOIN espera e ON e.id=o.espera WHERE o.estado='abierta'"),
  ]);
  const s = { ...AJUSTES }; for (const x of c.results) s[x.clave] = JSON.parse(x.valor);
  s.turnos = t.results; s.fijos = f.results.map(x => ({ ...x, saltos: JSON.parse(x.saltos) })); s.retenidos = o.results; return s;
}
const reglas = s => crear(() => s);

/* ---------- avisos al celular ---------- */
async function empujar(x, subs, titulo, cuerpo, url) {
  if (!subs.length) return 0;
  const claves = await conf(x.db, "claves"); let ok = 0;
  await Promise.all(subs.map(async s => { try { if (await enviarPush(s, { titulo, cuerpo, url }, claves, x.u.origin)) ok++; else await x.db.prepare("DELETE FROM subs WHERE endpoint=?").bind(s.endpoint).run(); } catch (e) { console.error("push", e.message); } }));
  return ok;
}
const aCacho = async (x, t, c, u = "/agenda") => empujar(x, (await x.db.prepare("SELECT * FROM subs WHERE tipo='panel'").all()).results, t, c, u);
const aCliente = async (x, cuenta, t, c, u) => cuenta ? empujar(x, (await x.db.prepare("SELECT * FROM subs WHERE tipo='cuenta' AND cuenta=?").bind(cuenta).all()).results, t, c, u) : 0;
const cuando = (k, m) => `${L.nombreDia(k).toLowerCase()} ${L.hora(m)}`;

/* ---------- cuenta del cliente: vive en su celular, sin contraseña ---------- */
async function cuentaDe(x) {
  const t = x.r.headers.get("x-cuenta"); if (!t || t.length !== 48) return null;
  return x.db.prepare("SELECT c.* FROM sesiones s JOIN cuentas c ON c.id=s.ref WHERE s.h=? AND s.tipo='cuenta'").bind(await sha(t)).first();
}
async function conCuenta(x, d) {
  const c = await cuentaDe(x), q = quien(d);
  if (c) { if (!c.ver && (c.nombre !== q.nombre || c.wa !== q.wa)) await x.db.prepare("UPDATE cuentas SET nombre=?, tel=?, wa=? WHERE id=?").bind(q.nombre, q.tel, q.wa, c.id).run(); return { id: c.id, q }; }
  const id = L.codigo("CU"), t = llave();
  await x.db.batch([x.db.prepare("INSERT INTO cuentas VALUES(?,?,?,?,0,?)").bind(id, q.nombre, q.tel, q.wa, Date.now()), x.db.prepare("INSERT INTO sesiones VALUES(?,'cuenta',?,0)").bind(await sha(t), id)]);
  return { id, q, token: t };
}
function quien(d, telObliga = true) {
  const nombre = txt(d.nombre, 40), wa = L.telWa(d.tel || "");
  if (nombre.length < 2) throw new Mal("Poné tu nombre"); if (telObliga && !wa) throw new Mal("Revisá el número de WhatsApp");
  return { nombre, tel: wa ? txt(d.tel, 20) : null, wa };
}

/* ---------- web ---------- */
async function web(x, d) {
  const db = x.db, h = L.hoy(), v = (await conf(db, "version")) + "|" + h; if (d.v === v) return js(null, 204);
  const s = await estado(db), C = reglas(s), ocup = {}, fijoLibre = {};
  for (let i = 0; i < 30; i++) { const k = C.mas(h, i); ocup[k] = C.delDia(k, s).map(t => t.m).concat(s.retenidos.filter(o => o.k === k).map(o => o.m)); }
  for (let i = 0; i < 7; i++) fijoLibre[i] = C.libresFijo(i, s);
  const [p, r, n, f] = await db.batch([db.prepare("SELECT id, nombre, detalle, precio, stock, length(foto) foto FROM productos WHERE activo=1 ORDER BY creado"), db.prepare("SELECT nombre, estrellas, texto, creado FROM resenas WHERE visible=1 AND publica=1 ORDER BY creado DESC LIMIT 12"), db.prepare("SELECT COUNT(*) n FROM inscriptos WHERE estado<>'baja'"), db.prepare("SELECT donde, id FROM fotos")]);
  return { v, fotos: fotosDe(f.results), ocup, fijoLibre, precios: s.precios, horario: s.horario, cerrados: s.cerrados, abiertos: s.abiertos, tarjeta: s.tarjeta, productos: tienda(p.results, s), resenas: r.results, curso: cursoWeb(s, n.results[0].n), google: RESENA };
}
const tienda = (p, s) => p.length ? p : s.ejemplo ? TIENDA_EJ : [];
function cursoWeb(s, n) { const c = s.curso || (s.ejemplo ? cursoEj() : { on: true }); return { ...c, quedan: c.cupos ? Math.max(0, c.cupos - n) : null }; }

const FUERA = "Ese horario se acaba de ocupar. Elegí otro.";
const alta = (x, id, t) => x.db.prepare("INSERT INTO turnos(id,k,m,nombre,tel,wa,serv,corte,bloq,cuenta,creado,par) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").bind(id, t.k, t.m, t.nombre, t.tel || null, t.wa || null, t.serv, t.corte || null, t.bloq ? 1 : 0, t.cuenta || null, Date.now(), t.par || null);
/* con "otro" se anotan dos turnos seguidos: entran los dos o ninguno. El que reservó es el que tiene WhatsApp */
async function meter(x, t, otro) {
  const id = L.codigo("CB"), id2 = otro && L.codigo("CB");
  await x.db.batch([alta(x, id, { ...t, par: id2 }), ...(otro ? [alta(x, id2, { ...otro, k: t.k, m: t.m + L.PASO, par: id })] : []), cambio(x.db)]);
  return id;
}
const unServ = v => L.SERV.some(s => s.id === v) ? v : "corte";
async function pareja(x, t) { const p = t && t.par && await x.db.prepare("SELECT * FROM turnos WHERE id=?").bind(t.par).first(); return p ? { ...p, tipo: "turno", vivo: p.estado === "ok" } : null; }
/* busca un turno y al que viene con él. Siempre primero el que reservó, aunque se entre con el código del otro */
async function deADos(x, id) { const t = await buscar(x, id), p = await pareja(x, t); if (!p || p.vivo !== t.vivo) return [t, null]; return !t.wa && p.wa ? [p, t] : [t, p]; }
/* de los dos queda uno: si se va el que reservó, el otro se queda con su WhatsApp y su cuenta */
const separar = (x, queda, va) => x.db.batch([x.db.prepare("UPDATE turnos SET par=NULL, tel=COALESCE(tel,?2), wa=COALESCE(wa,?3), cuenta=COALESCE(cuenta,?4) WHERE id=?1").bind(queda.id, va.tel, va.wa, va.cuenta), x.db.prepare("UPDATE turnos SET par=NULL WHERE id=?").bind(va.id)]);
const losDos = (t, p) => p ? `${t.nombre} y ${p.nombre}` : t.nombre;
const horas = (t, p) => `${L.hora(t.m)}${p ? " y " + L.hora(p.m) : ""}`;
async function reservar(x, d) {
  await freno(x, "res", 30, 60);
  if (!esDia(d.k)) throw new Mal("Elegí un horario"); const m = ent(d.m, 0, 1439), serv = unServ(d.serv), corte = L.CORTES[d.corte] ? d.corte : null, q = quien(d);
  const otro = d.otro ? { nombre: txt(d.otro.nombre, 40), serv: unServ(d.otro.serv) } : null; if (otro && otro.nombre.length < 2) throw new Mal("Poné el nombre de quien va con vos");
  const s = await estado(x.db), C = reglas(s); if (d.k > C.mas(C.hoy(), 29) || !C.libres(d.k, s).includes(m)) throw new Mal(FUERA, 409); if (otro && !C.libresDos(d.k, s).includes(m)) throw new Mal("El turno que sigue se acaba de ocupar. Elegí otra hora.", 409);
  const mios = await x.db.prepare("SELECT COUNT(*) n FROM turnos WHERE wa=? AND estado='ok' AND k>=?").bind(q.wa, C.hoy()).first(); if (mios.n >= 5) throw new Mal("Ya tenés cinco turnos pedidos. Para más, escribile a Cacho.");
  const c = await conCuenta(x, d), id = await meter(x, { k: d.k, m, serv, corte, ...q, cuenta: c.id }, otro), nuevo = await esNuevo(x, q.wa, d.k);
  x.luego(aCacho(x, `${nuevo ? "Cliente nuevo" : "Nuevo turno"}: ${losDos(q, otro)}`, `${L.cap(cuando(d.k, m))}${otro ? " y " + L.hora(m + L.PASO) : ""}. ${L.servicio(serv).n}${corte ? ", " + L.CORTES[corte].toLowerCase() : ""}${otro ? " + " + L.servicio(otro.serv).n.toLowerCase() : ""}`, "/agenda#avisos"));
  return { turno: { id, k: d.k, m, serv, corte, nombre: q.nombre, con: otro && { ...otro, m: m + L.PASO } }, token: c.token };
}
/* cliente nuevo: con ese WhatsApp nunca vino, no tiene un lugar fijo y Cacho no marcó que ya lo conoce */
const VINO = (w, k) => `(EXISTS(SELECT 1 FROM turnos a LEFT JOIN cobrados c ON c.id=a.id WHERE a.wa=${w} AND a.estado='ok' AND a.bloq=0 AND a.k<${k} AND COALESCE(c.no,0)=0) OR EXISTS(SELECT 1 FROM cobrados b WHERE b.wa=${w} AND b.no=0 AND b.k<${k}) OR EXISTS(SELECT 1 FROM fijos f WHERE f.wa=${w} AND f.desde<${k}))`;
async function esNuevo(x, wa, k) { const r = await x.db.prepare(`SELECT ${VINO("?1", "?2")} vino`).bind(wa, k).first(); return !r.vino && !((await conf(x.db, "conocidos")) || []).includes(wa); }
async function altaFijo(x, d, panel) {
  const dow = ent(d.dow, 0, 6), m = ent(d.m, 0, 1439), q = quien(d, !panel), cumple = d.cumple ? ent(d.cumple, 1, 12) : null;
  const s = await estado(x.db), l = reglas(s).libresFijo(dow, s); if (!l.horas.includes(m)) throw new Mal("Ese lugar se acaba de ocupar. Elegí otro.", 409);
  const c = panel ? {} : await conCuenta(x, d), id = L.codigo("FJ");
  await x.db.batch([x.db.prepare("INSERT INTO fijos(id,dow,m,nombre,tel,wa,cumple,desde,cuenta,creado) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id, dow, m, q.nombre, q.tel, q.wa, cumple, l.desde, c.id || null, Date.now()), cambio(x.db)]);
  return { fijo: { id, dow, m, desde: l.desde, nombre: q.nombre }, token: c.token };
}
async function fijo(x, d) {
  await freno(x, "res", 30, 60); const r = await altaFijo(x, d);
  x.luego(aCacho(x, `Nuevo cliente fijo: ${r.fijo.nombre}`, `Todos los ${L.DIAS[r.fijo.dow]} ${L.hora(r.fijo.m)}`)); return r;
}

/* un turno por su código: CB-XXXXXX, FJ-XXXXXX (el fijo entero) o FJ-XXXXXX@fecha (una semana del fijo) */
async function buscar(x, id) {
  id = String(id || "").trim().toUpperCase(); const [a, k] = id.split("@");
  if (/^FJ-\w{6}$/.test(a)) {
    const f = await x.db.prepare("SELECT * FROM fijos WHERE id=?").bind(a).first(); if (!f) return null; f.saltos = JSON.parse(f.saltos);
    if (!k) return { ...f, tipo: "fijo", vivo: !!f.activo };
    if (!esDia(k) || L.fecha(k).getDay() !== f.dow || k < f.desde) return null;
    return { ...f, id: a + "@" + k, fijo: a, k, serv: "fijo", tipo: "semana", vivo: !!f.activo && !f.saltos.includes(k) };
  }
  if (!/^CB-\w{5,6}$/.test(a)) return null;
  const t = await x.db.prepare("SELECT * FROM turnos WHERE id=? AND bloq=0").bind(a).first(); return t && { ...t, tipo: "turno", vivo: t.estado === "ok" };
}
const pasado = t => t.k < L.hoy() || (t.k === L.hoy() && t.m <= L.minutos());
async function verTurno(x, d) {
  await freno(x, "cod", 80, 10);
  if (d.o) {
    const o = await x.db.prepare("SELECT o.*, e.nombre, e.serv FROM ofertas o JOIN espera e ON e.id=o.espera WHERE o.id=?").bind(String(d.o)).first(); if (!o) throw new Mal("No encontramos ese aviso", 404);
    return { oferta: { id: o.id, k: o.k, m: o.m, vence: o.vence, nombre: o.nombre, serv: o.serv, sigue: o.estado === "abierta" && o.vence > Date.now() } };
  }
  const [t, p] = await deADos(x, d.c); if (!t) throw new Mal("No encontramos ese código. Fijate que esté completo.", 404);
  const a = await x.db.prepare("SELECT conf, opi FROM avisos WHERE id=?").bind(t.id).first() || {}, s = await estado(x.db);
  return { turno: { id: t.id, tipo: t.tipo, k: t.k, dow: t.dow, m: t.m, nombre: t.nombre.split(" ")[0], serv: t.serv || "fijo", corte: t.corte, vivo: t.vivo, paso: !!t.k && pasado(t), conf: a.conf || 0, opi: a.opi || 0, precio: reglas(s).precio(t.serv || "fijo"), con: p && { nombre: p.nombre.split(" ")[0], m: p.m, serv: p.serv, precio: reglas(s).precio(p.serv) } }, google: RESENA };
}
async function sacar(x, t) {
  if (t.tipo === "fijo") { await x.db.batch([x.db.prepare("UPDATE fijos SET activo=0 WHERE id=?").bind(t.id), cambio(x.db)]); return; }
  if (t.tipo === "semana") await x.db.batch([x.db.prepare("UPDATE fijos SET saltos=? WHERE id=?").bind(JSON.stringify([...new Set([...t.saltos, t.k])]), t.fijo), cambio(x.db)]);
  else await x.db.batch([x.db.prepare("UPDATE turnos SET estado='baja' WHERE id=?").bind(t.id), x.db.prepare("UPDATE productos SET stock=stock+(SELECT COUNT(*) FROM pedidos WHERE prod=productos.id AND turno=?1 AND estado='apartado') WHERE id IN (SELECT prod FROM pedidos WHERE turno=?1 AND estado='apartado')").bind(t.id), x.db.prepare("UPDATE pedidos SET estado='suelto' WHERE turno=? AND estado='apartado'").bind(t.id), cambio(x.db)]);
  await ofrecer(x, t.k, t.m);
}
async function cancelar(x, d) {
  await freno(x, "cod", 80, 10);
  const [t, p] = await deADos(x, d.id); if (!t || !t.vivo) throw new Mal("No encontramos ese código. Fijate que esté completo.", 404);
  if (t.k && pasado(t)) throw new Mal("Ese turno ya pasó");
  if (p && d.solo) {   // va uno solo: queda el turno del que reservó
    await separar(x, t, p); await sacar(x, p); x.luego(aCacho(x, `${t.nombre} viene sin ${p.nombre}`, `${L.cap(cuando(p.k, p.m))} quedó libre`, "/agenda#avisos")); return { turno: { id: t.id, tipo: t.tipo, k: t.k, m: t.m }, constancia: L.codigo("BA") };
  }
  await sacar(x, t); if (p) await sacar(x, p);
  x.luego(aCacho(x, t.tipo === "fijo" ? `${t.nombre} dejó su lugar fijo` : `${losDos(t, p)} ${p ? "cancelaron" : "canceló"}`, t.tipo === "fijo" ? `Los ${L.DIAS[t.dow]} ${L.hora(t.m)}` : `${L.cap(L.nombreDia(t.k).toLowerCase())} ${horas(t, p)} ${p ? "quedaron libres" : "quedó libre"}`));
  return { turno: { id: t.id, tipo: t.tipo, k: t.k, dow: t.dow, m: t.m, con: p && { nombre: p.nombre, m: p.m } }, constancia: L.codigo("BA") };
}
/* "me equivoqué": vuelve si nadie lo tomó en el medio */
async function volver(x, d) {
  await freno(x, "cod", 80, 10);
  const [t, p] = await deADos(x, d.id); if (!t || t.vivo || (t.k && pasado(t))) throw new Mal("Ese turno ya no se puede recuperar"); const db = x.db;
  if (t.k) {
    /* primero se mira que los lugares sigan libres; recién ahí se le retira la oferta al de la lista de espera */
    const s = await estado(db), ms = p ? [t.m, p.m] : [t.m], of = s.retenidos.filter(o => o.k === t.k && ms.includes(o.m)); s.retenidos = s.retenidos.filter(o => !of.includes(o));
    const l = reglas(s).libres(t.k, s); if (!ms.every(m => l.includes(m))) throw new Mal("Ese horario ya lo tomó otra persona", 409);
    for (const o of of) await db.batch([db.prepare("UPDATE ofertas SET estado='retirada' WHERE id=?").bind(o.id), db.prepare("UPDATE espera SET estado='espera' WHERE id=?").bind(o.espera)]);
  }
  await db.batch([t.tipo === "fijo" ? db.prepare("UPDATE fijos SET activo=1 WHERE id=?").bind(t.id) : t.tipo === "semana" ? db.prepare("UPDATE fijos SET saltos=? WHERE id=?").bind(JSON.stringify(t.saltos.filter(k => k !== t.k)), t.fijo) : db.prepare("UPDATE turnos SET estado='ok' WHERE id=? OR id=?").bind(t.id, p ? p.id : t.id), cambio(db)]);
  if (t.tipo === "turno") for (const p of (await db.prepare("SELECT id, prod FROM pedidos WHERE turno=? AND estado='suelto'").bind(t.id).all()).results) await db.batch([db.prepare("UPDATE pedidos SET estado='apartado' WHERE id=?").bind(p.id), db.prepare("UPDATE productos SET stock=MAX(0,stock-1) WHERE id=?").bind(p.prod)]);
  x.luego(aCacho(x, p ? `${losDos(t, p)} conservan sus turnos` : `${t.nombre} conserva su turno`, t.k ? `${L.cap(L.nombreDia(t.k).toLowerCase())} ${horas(t, p)}` : `Los ${L.DIAS[t.dow]} ${L.hora(t.m)}`)); return { ok: 1 };
}
async function confirmar(x, d) {
  await freno(x, "cod", 80, 10);
  const [t, p] = await deADos(x, d.id); if (!t || !t.vivo || !t.k) throw new Mal("Ese turno ya no está", 404);
  await x.db.batch([...[t, p].filter(Boolean).map(a => x.db.prepare("INSERT INTO avisos(id,k,conf) VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET conf=1").bind(a.id, a.k)), cambio(x.db)]); return { ok: 1 };
}
async function pasarA(x, t, k, m) {
  if (!esDia(k)) throw new Mal("Elegí un horario"); m = ent(m, 0, 1439); if (!t || !t.vivo || t.tipo === "fijo") throw new Mal("Ese turno ya no está", 404);
  const s = await estado(x.db), par = t.tipo === "turno" ? await pareja(x, t) : null, p = par && par.vivo ? par : null;
  if (p) s.turnos = s.turnos.filter(a => a.id !== t.id && a.id !== p.id);   // para correrse media hora, sus propios lugares cuentan como libres
  if (k > L.mas(L.hoy(), 29) || !reglas(s).libres(k, s).includes(m) || (p && !reglas(s).libresDos(k, s).includes(m))) throw new Mal(FUERA, 409);
  if (p) {
    const [a, b] = t.m < p.m ? [t, p] : [p, t], va = (u, n) => x.db.prepare("UPDATE turnos SET k=?, m=? WHERE id=?").bind(k, n, u.id), q = [va(a, m), va(b, m + L.PASO)]; if (m > a.m) q.reverse();   // el orden evita que se pisen entre ellos
    await x.db.batch([...q, x.db.prepare("DELETE FROM avisos WHERE id=? OR id=?").bind(a.id, b.id), cambio(x.db)]);
    for (const u of [a, b]) if (u.k !== k || (u.m !== m && u.m !== m + L.PASO)) await ofrecer(x, u.k, u.m); return t.id;
  }
  if (t.tipo === "turno") { await x.db.batch([x.db.prepare("UPDATE turnos SET k=?, m=? WHERE id=?").bind(k, m, t.id), x.db.prepare("DELETE FROM avisos WHERE id=?").bind(t.id), cambio(x.db)]); await ofrecer(x, t.k, t.m); return t.id; }
  const id = await meter(x, { k, m, nombre: t.nombre, tel: t.tel, wa: t.wa, serv: "corte", cuenta: t.cuenta }); await sacar(x, t); return id;
}
async function mover(x, d) {
  await freno(x, "cod", 80, 10); const [t, p] = await deADos(x, d.id); if (t && t.k && pasado(t)) throw new Mal("Ese turno ya pasó");
  const id = await pasarA(x, t, d.k, d.m); x.luego(aCacho(x, p ? `${losDos(t, p)} cambiaron sus turnos` : `${t.nombre} cambió su turno`, `De ${cuando(t.k, t.m)} a ${cuando(d.k, +d.m)}`));
  return { turno: { id, k: d.k, m: +d.m, serv: t.tipo === "turno" ? t.serv : "corte", corte: t.corte, nombre: t.nombre } };
}

/* ---------- lista de espera ---------- */
const FRANJA = { manana: m => m < 780, tarde: m => m >= 780, todo: () => true };
async function anotarEspera(x, d) {
  await freno(x, "res", 30, 60); if (!esDia(d.k) || d.k < L.hoy() || d.k > L.mas(L.hoy(), 29) || !FRANJA[d.franja]) throw new Mal("Elegí el día"); const q = quien(d);
  if (await x.db.prepare("SELECT 1 FROM espera WHERE wa=? AND k=? AND estado IN ('espera','ofrecido')").bind(q.wa, d.k).first()) throw new Mal("Ya estás en la lista de ese día");
  const c = await conCuenta(x, d), id = L.codigo("ES");
  await x.db.batch([x.db.prepare("INSERT INTO espera(id,k,franja,nombre,tel,wa,serv,corte,cuenta,creado) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id, d.k, d.franja, q.nombre, q.tel, q.wa, unServ(d.serv), L.CORTES[d.corte] ? d.corte : null, c.id, Date.now()), cambio(x.db)]);
  const n = await x.db.prepare("SELECT COUNT(*) n FROM espera WHERE k=? AND estado='espera'").bind(d.k).first();
  x.luego(aCacho(x, `${q.nombre} espera un lugar`, `${L.nombreDia(d.k)}${d.franja === "todo" ? "" : d.franja === "tarde" ? ", a la tarde" : ", a la mañana"}`, "/agenda#avisos")); return { espera: { id, k: d.k, lugar: n.n }, token: c.token };
}
/* un horario que se libera se le guarda un rato al primero de la lista que lo pidió */
async function ofrecer(x, k, m) {
  const s = await estado(x.db); if (!reglas(s).libres(k, s).includes(m)) return;
  const e = (await x.db.prepare("SELECT * FROM espera WHERE k=? AND estado='espera' ORDER BY creado").bind(k).all()).results.find(e => FRANJA[e.franja](m)); if (!e) return;
  const falta = ((L.fecha(k) - L.fecha(L.hoy())) / DIA) * 1440 + m - L.minutos(); if (falta < 40) return;
  const ah = L.minutos(), noche = ah >= 1320 ? 1440 - ah + 570 : ah < 510 ? 570 - ah : 60, vence = Date.now() + Math.min(noche, falta - 20) * MIN, id = L.codigo("OF");
  await x.db.batch([x.db.prepare("INSERT INTO ofertas(id,k,m,espera,vence) VALUES(?,?,?,?,?)").bind(id, k, m, e.id, vence), x.db.prepare("UPDATE espera SET estado='ofrecido' WHERE id=?").bind(e.id), cambio(x.db)]);
  x.luego((async () => {
    const hasta = L.hora(((ah + Math.min(noche, falta - 20)) % 1440) | 0);
    if (await aCliente(x, e.cuenta, "Se liberó un turno", `${L.cap(cuando(k, m))} con Cacho. Te lo guardamos hasta las ${hasta}.`, "/turno?o=" + id)) await x.db.batch([x.db.prepare("UPDATE ofertas SET dicho=1 WHERE id=?").bind(id), cambio(x.db)]);
    else await aCacho(x, `Se liberó ${cuando(k, m)}`, `Le toca a ${e.nombre}. Tocá para avisarle por WhatsApp.`, "/agenda#avisos");
  })());
}
async function cerrarOferta(x, o, est) {
  await x.db.batch([x.db.prepare("UPDATE ofertas SET estado=? WHERE id=?").bind(est, o.id), x.db.prepare("UPDATE espera SET estado=? WHERE id=?").bind(est === "tomada" ? "tomado" : "paso", o.espera), cambio(x.db)]);
  if (est !== "tomada") await ofrecer(x, o.k, o.m);
}
async function oferta(x, d) {
  await freno(x, "cod", 80, 10); const o = await x.db.prepare("SELECT * FROM ofertas WHERE id=? AND estado='abierta'").bind(String(d.id)).first();
  if (!o || o.vence < Date.now()) throw new Mal("Ese lugar ya pasó al siguiente de la lista", 409);
  if (!d.si) { await cerrarOferta(x, o, "dijo no"); return { ok: 1 }; }
  const e = await x.db.prepare("SELECT * FROM espera WHERE id=?").bind(o.espera).first(), id = await meter(x, { k: o.k, m: o.m, nombre: e.nombre, tel: e.tel, wa: e.wa, serv: e.serv, corte: e.corte, cuenta: e.cuenta });
  await cerrarOferta(x, o, "tomada"); x.luego(aCacho(x, `${e.nombre} tomó el lugar`, L.cap(cuando(o.k, o.m)))); return { turno: { id, k: o.k, m: o.m, serv: e.serv, corte: e.corte, nombre: e.nombre } };
}

/* ---------- mi cuenta ---------- */
async function miCuenta(x) {
  const c = await cuentaDe(x); if (!c) throw new Mal("Sin cuenta", 401); const db = x.db, h = L.hoy(), w = c.ver ? c.wa : "-";
  const [t, f, e, s, p, i, n, o] = await db.batch([
    db.prepare("SELECT t.id, t.k, t.m, t.serv, t.corte, a.conf, p.nombre con, p.m conm FROM turnos t LEFT JOIN avisos a ON a.id=t.id LEFT JOIN turnos p ON p.id=t.par AND p.estado='ok' WHERE t.estado='ok' AND t.bloq=0 AND (t.cuenta=?1 OR t.wa=?2) ORDER BY t.k DESC, t.m DESC LIMIT 30").bind(c.id, w),
    db.prepare("SELECT id, dow, m, desde, saltos FROM fijos WHERE activo=1 AND (cuenta=?1 OR wa=?2)").bind(c.id, w),
    db.prepare("SELECT id, k, franja, estado FROM espera WHERE k>=?3 AND estado IN ('espera','ofrecido') AND (cuenta=?1 OR wa=?2)").bind(c.id, w, h),
    db.prepare("SELECT SUM(CASE WHEN premio=0 THEN 1 ELSE 0 END) hechos, SUM(premio) usados FROM cobrados WHERE no=0 AND (cuenta=?1 OR wa=?2)").bind(c.id, w),
    db.prepare("SELECT id, que, precio, turno FROM pedidos WHERE estado='apartado' AND (cuenta=?1 OR wa=?2)").bind(c.id, w),
    db.prepare("SELECT id, estado FROM inscriptos WHERE estado<>'baja' AND (cuenta=?1 OR wa=?2)").bind(c.id, w),
    db.prepare("SELECT COUNT(*) n FROM subs WHERE cuenta=? AND tipo='cuenta'").bind(c.id),
    db.prepare("SELECT o.id, o.k, o.m, o.vence FROM ofertas o JOIN espera e ON e.id=o.espera WHERE o.estado='abierta' AND o.vence>?3 AND (e.cuenta=?1 OR e.wa=?2)").bind(c.id, w, Date.now()),
  ]);
  const tj = (await conf(db, "tarjeta")) || AJUSTES.tarjeta, q = s.results[0], hay = (q.hechos || 0) - (q.usados || 0) * tj.cada;
  return { nombre: c.nombre, tel: c.tel, ver: c.ver, prox: t.results.filter(a => !pasado(a)).reverse(), antes: t.results.filter(pasado).slice(0, 6), fijos: f.results.map(a => ({ ...a, saltos: JSON.parse(a.saltos) })), espera: e.results, ofertas: o.results, sellos: Math.max(0, hay), pedidos: p.results, curso: i.results[0] || null, avisos: n.results[0].n };
}
/* el enlace que Cacho manda al WhatsApp del cliente prueba que el número es suyo */
async function enlace(x, d) {
  await freno(x, "ent", 12, 15); const h = await sha(String(d.t || "")), s = await x.db.prepare("SELECT ref FROM sesiones WHERE h=? AND tipo='enlace' AND vence>?").bind(h, Date.now()).first(); if (!s) throw new Mal("Ese enlace ya se usó o venció. Pedile otro a Cacho.", 410);
  const t = llave(); await x.db.batch([x.db.prepare("DELETE FROM sesiones WHERE h=?").bind(h), x.db.prepare("INSERT INTO sesiones VALUES(?,'cuenta',?,0)").bind(await sha(t), s.ref), x.db.prepare("UPDATE cuentas SET ver=1 WHERE id=?").bind(s.ref)]);
  const c = await x.db.prepare("SELECT nombre, tel FROM cuentas WHERE id=?").bind(s.ref).first(); return { token: t, ...c };
}
async function borrarCuenta(x) {
  const c = await cuentaDe(x); if (!c) throw new Mal("Sin cuenta", 401); const db = x.db, w = c.ver ? c.wa : "-", h = L.hoy();
  await db.batch([
    db.prepare("UPDATE turnos SET estado=CASE WHEN k>=?3 THEN 'baja' ELSE estado END, nombre='Cliente' WHERE wa IS NULL AND par IN (SELECT id FROM turnos WHERE cuenta=?1 OR wa=?2)").bind(c.id, w, h),
    db.prepare("UPDATE turnos SET estado=CASE WHEN k>=?3 THEN 'baja' ELSE estado END, nombre='Cliente', tel=NULL, wa=NULL, cuenta=NULL WHERE cuenta=?1 OR wa=?2").bind(c.id, w, h),
    db.prepare("UPDATE fijos SET activo=0, nombre='Cliente', tel=NULL, wa=NULL, cumple=NULL, cuenta=NULL WHERE cuenta=?1 OR wa=?2").bind(c.id, w),
    db.prepare("UPDATE cobrados SET wa=NULL, cuenta=NULL WHERE cuenta=?1 OR wa=?2").bind(c.id, w),
    ...["espera", "pedidos", "inscriptos"].map(t => db.prepare(`DELETE FROM ${t} WHERE cuenta=?1 OR wa=?2`).bind(c.id, w)),
    db.prepare("DELETE FROM resenas WHERE cuenta=?").bind(c.id), db.prepare("DELETE FROM subs WHERE cuenta=?").bind(c.id), db.prepare("DELETE FROM sesiones WHERE ref=?").bind(c.id), db.prepare("DELETE FROM cuentas WHERE id=?").bind(c.id), cambio(db),
  ]);
  const cn = (await conf(db, "conocidos")) || []; if (cn.includes(c.wa)) await poner(db, "conocidos", cn.filter(v => v !== c.wa)).run();
  x.luego(aCacho(x, "Un cliente borró sus datos", "Si tenía turnos, quedaron libres")); return { ok: 1 };
}

/* ---------- tienda, curso y reseñas ---------- */
async function apartar(x, d) {
  await freno(x, "res", 30, 60); if (String(d.prod).startsWith("ej-")) throw new Mal("Es un producto de ejemplo, todavía no se puede apartar"); const db = x.db, q = quien(d);
  const p = await db.prepare("UPDATE productos SET stock=stock-1 WHERE id=? AND activo=1 AND stock>0 RETURNING id, nombre, precio").bind(String(d.prod)).first(); if (!p) throw new Mal("Se acaba de agotar", 409);
  const c = await conCuenta(x, d), t = d.turno && await buscar(x, d.turno), id = L.codigo("PR");
  await db.batch([db.prepare("INSERT INTO pedidos(id,prod,que,precio,nombre,tel,wa,turno,cuenta,creado) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id, p.id, p.nombre, p.precio, q.nombre, q.tel, q.wa, t && t.cuenta === c.id ? t.id : null, c.id, Date.now()), cambio(db)]);
  x.luego(aCacho(x, `${q.nombre} apartó: ${p.nombre}`, `${L.pesos(p.precio)}, paga en el local`, "/agenda#tienda")); return { pedido: { id, que: p.nombre, precio: p.precio }, token: c.token };
}
async function soltar(x, d) {
  const c = await cuentaDe(x); if (!c) throw new Mal("Sin cuenta", 401);
  const p = await x.db.prepare("UPDATE pedidos SET estado='baja' WHERE id=? AND estado='apartado' AND (cuenta=? OR wa=?) RETURNING prod").bind(String(d.id), c.id, c.ver ? c.wa : "-").first(); if (!p) throw new Mal("Ya no está apartado", 404);
  await x.db.batch([x.db.prepare("UPDATE productos SET stock=stock+1 WHERE id=?").bind(p.prod), cambio(x.db)]); return { ok: 1 };
}
async function curso(x, d) {
  await freno(x, "res", 30, 60); const q = quien(d), s = await estado(x.db), n = await x.db.prepare("SELECT COUNT(*) n FROM inscriptos WHERE estado<>'baja'").first(), cu = cursoWeb(s, n.n);
  if (!cu.on) throw new Mal("La inscripción está cerrada"); if (await x.db.prepare("SELECT 1 FROM inscriptos WHERE wa=? AND estado<>'baja'").bind(q.wa).first()) throw new Mal("Ya estás anotado. Cacho te escribe por WhatsApp.");
  if (cu.quedan === 0) throw new Mal("Se completaron los lugares", 409); const c = await conCuenta(x, d), id = L.codigo("CU");
  await x.db.batch([x.db.prepare("INSERT INTO inscriptos(id,nombre,tel,wa,cuenta,creado) VALUES(?,?,?,?,?,?)").bind(id, q.nombre, q.tel, q.wa, c.id, Date.now()), cambio(x.db)]);
  x.luego(aCacho(x, `${q.nombre} se anotó al curso`, "Tocá para escribirle", "/agenda#curso")); return { ok: 1, token: c.token };
}
async function resena(x, d) {
  await freno(x, "cod", 80, 10); const t = await buscar(x, d.id); if (!t || !t.vivo || !t.k || !pasado(t)) throw new Mal("Podés opinar después del corte"); const n = ent(d.estrellas, 1, 5);
  const a = await x.db.prepare("SELECT opi FROM avisos WHERE id=?").bind(t.id).first(); if (a && a.opi) throw new Mal("Ya dejaste tu opinión. Gracias.");
  await x.db.batch([x.db.prepare("INSERT INTO resenas(id,nombre,estrellas,texto,publica,cuenta,creado) VALUES(?,?,?,?,?,?,?)").bind(L.codigo("OP"), txt(t.nombre, 40).split(" ")[0], n, txt(d.texto, 280), d.publica ? 1 : 0, t.cuenta, Date.now()), x.db.prepare("INSERT INTO avisos(id,k,opi) VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET opi=1").bind(t.id, t.k), cambio(x.db)]);
  x.luego(aCacho(x, `${t.nombre.split(" ")[0]} opinó: ${n} de 5`, txt(d.texto, 90) || "Sin comentario", "/agenda#resenas")); return { google: RESENA };
}
const fotosDe = l => Object.fromEntries(l.map(f => [f.donde, f.id]));
async function foto(x, id) {
  const p = await x.db.prepare(id.startsWith("FT") ? "SELECT foto FROM fotos WHERE id=?" : "SELECT foto FROM productos WHERE id=?").bind(id).first(), m = p && /^data:(image\/(?:webp|jpeg|png));base64,(.+)$/.exec(p.foto || ""); if (!m) return js({ error: "No existe" }, 404);
  return new Response(Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)), { headers: { "content-type": m[1], "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
async function suscribir(x, d) {
  const s = d.sub || {}, k = s.keys || {}; if (!PUSH_OK.test(s.endpoint || "") || !/^[\w-]{80,100}$/.test(k.p256dh || "") || !/^[\w-]{16,30}$/.test(k.auth || "")) throw new Mal("Este celular no aceptó los avisos");
  let tipo = "cuenta", c = null; if (d.panel) { await dentro(x); tipo = "panel"; } else { c = await cuentaDe(x); if (!c) throw new Mal("Sin cuenta", 401); }
  await x.db.prepare("INSERT INTO subs VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(endpoint) DO UPDATE SET p256dh=?2, auth=?3, tipo=CASE WHEN tipo='panel' THEN 'panel' ELSE ?4 END, cuenta=COALESCE(?5, cuenta)").bind(s.endpoint, k.p256dh, k.auth, tipo, c && c.id, Date.now()).run();
  if (d.panel) x.luego(empujar(x, [{ endpoint: s.endpoint, p256dh: k.p256dh, auth: k.auth }], "Avisos activados", "Así te va a llegar cada turno nuevo.", "/agenda")); return { ok: 1 };
}

/* ---------- entrada al panel ---------- */
const galleta = (t, seg) => `cacho=${t}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${seg}`;
async function sesion(x) { const t = /(?:^|;\s*)cacho=([0-9a-f]{48})/.exec(x.r.headers.get("cookie") || ""); if (!t) return null; const h = await sha(t[1]); return (await x.db.prepare("SELECT 1 FROM sesiones WHERE h=? AND tipo='panel' AND vence>?").bind(h, Date.now()).first()) ? h : null; }
async function dentro(x) { const h = await sesion(x); if (!h) throw new Mal("Entrá con tu contraseña", 401); return h; }
async function abrirSesion(x) { const t = llave(); await x.db.prepare("INSERT INTO sesiones VALUES(?,'panel','',?)").bind(await sha(t), Date.now() + 90 * DIA).run(); return js({ ok: 1 }, 200, { "set-cookie": galleta(t, 90 * 86400) }); }
async function quienEntra(x) { const c = await conf(x.db, "clave"), p = await conf(x.db, "claves"); return { hay: !!c, dentro: !!await sesion(x), sal: c ? c.sal : llave(), push: p.pub }; }
/* la contraseña se transforma en el celular (PBKDF2) y acá solo llega y se guarda la huella */
const huella = async (x, d) => { if (!/^[0-9a-f]{64}$/.test(d.p || "")) throw new Mal("Revisá la contraseña"); return sha(await secreto(x) + d.p); };
async function crearClave(x, d) {
  await freno(x, "ent", 12, 15); if (!/^[0-9a-f]{48}$/.test(d.sal || "")) throw new Mal("Revisá la contraseña");
  const r = await x.db.prepare("INSERT OR IGNORE INTO config VALUES('clave',?)").bind(JSON.stringify({ sal: d.sal, h: await huella(x, d) })).run(); if (!r.meta.changes) throw new Mal("El panel ya tiene contraseña", 409); return abrirSesion(x);
}
async function entrar(x, d) { await freno(x, "ent", 12, 15); const c = await conf(x.db, "clave"); if (!c || await huella(x, d) !== c.h) throw new Mal("Esa no es la contraseña", 401); return abrirSesion(x); }
async function cambiarClave(x, d) {
  await dentro(x); await freno(x, "ent", 12, 15); const c = await conf(x.db, "clave"); if (await huella(x, { p: d.vieja }) !== c.h) throw new Mal("La contraseña de ahora no es esa", 401); if (!/^[0-9a-f]{48}$/.test(d.sal || "")) throw new Mal("Revisá la contraseña");
  await x.db.batch([poner(x.db, "clave", { sal: d.sal, h: await huella(x, d) }), x.db.prepare("DELETE FROM sesiones WHERE tipo='panel'")]); return abrirSesion(x);
}
async function salir(x, d) { const h = await sesion(x); if (h) await x.db.prepare(d.todos ? "DELETE FROM sesiones WHERE tipo='panel'" : "DELETE FROM sesiones WHERE h=?1").bind(...(d.todos ? [] : [h])).run(); return js({ ok: 1 }, 200, { "set-cookie": galleta("", 0) }); }

/* ---------- panel ---------- */
async function panel(x, d = {}) {
  await dentro(x); const db = x.db, h = L.hoy(), v = (await conf(db, "version")) + "|" + h; if (d.v === v) return js(null, 204);
  const s = await estado(db, L.mas(h, -40)), ayer = L.mas(h, -40);
  const [co, av, es, pr, pe, cu, re, se, vu, su, fo, nv] = await db.batch([
    db.prepare("SELECT id, f, p, no, premio FROM cobrados WHERE k>=?").bind(ayer), db.prepare("SELECT * FROM avisos WHERE k>=?").bind(L.mas(h, -2)),
    db.prepare(`SELECT id, k, franja, nombre, tel, wa, estado, NOT ${VINO("espera.wa", "?1")} nuevo FROM espera WHERE k>=?1 AND estado IN ('espera','ofrecido') ORDER BY k, creado`).bind(h),
    db.prepare("SELECT id, nombre, detalle, precio, stock, length(foto) foto FROM productos WHERE activo=1 ORDER BY creado"), db.prepare(`SELECT id, que, precio, nombre, tel, wa, turno, NOT ${VINO("pedidos.wa", "?1")} nuevo FROM pedidos WHERE estado='apartado' ORDER BY creado`).bind(h),
    db.prepare("SELECT id, nombre, tel, estado, creado FROM inscriptos WHERE estado<>'baja' ORDER BY creado"), db.prepare("SELECT id, nombre, estrellas, texto, publica, visible, creado FROM resenas ORDER BY creado DESC LIMIT 60"),
    db.prepare("SELECT wa, SUM(CASE WHEN premio=0 THEN 1 ELSE 0 END) n, SUM(premio) u FROM cobrados WHERE no=0 AND wa IS NOT NULL GROUP BY wa"),
    db.prepare("SELECT id, nombre, tel, MAX(k) k, serv, corte FROM turnos WHERE estado='ok' AND bloq=0 AND wa IS NOT NULL AND wa NOT IN (SELECT wa FROM fijos WHERE activo=1 AND wa IS NOT NULL) GROUP BY wa HAVING MAX(k) < ?1 AND MAX(k) > ?2 ORDER BY k LIMIT 40").bind(L.mas(h, -28), L.mas(h, -240)),
    db.prepare("SELECT COUNT(*) n FROM subs WHERE tipo='panel'"), db.prepare("SELECT donde, id FROM fotos"),
    db.prepare(`SELECT t.id FROM turnos t WHERE t.estado='ok' AND t.bloq=0 AND t.wa IS NOT NULL AND t.k>=?1 AND NOT ${VINO("t.wa", "t.k")}`).bind(ayer),
  ]);
  const cobrados = {}, avisos = {}, sellos = {}; co.results.forEach(c => cobrados[c.id] = c); av.results.forEach(a => avisos[a.id] = a); se.results.forEach(a => sellos[a.wa] = Math.max(0, a.n - a.u * s.tarjeta.cada));
  const pri = new Set(nv.results.map(a => a.id)), sabe = new Set(s.conocidos), marca = a => ({ ...a, nuevo: a.nuevo && !sabe.has(a.wa) ? 1 : 0 }); s.turnos = s.turnos.map(t => marca({ ...t, nuevo: pri.has(t.id) }));
  delete s.conocidos; delete s.version; delete s.tarea; delete s.cola; delete s.limpio;
  return { ...s, v, fotos: fotosDe(fo.results), cobrados, avisos, sellos, espera: es.results.map(marca), productos: tienda(pr.results, s), pedidos: pe.results.map(marca), inscriptos: cu.results, resenas: re.results, perdidos: vu.results, celulares: su.results[0].n, cursoWeb: cursoWeb(s, cu.results.length), google: RESENA };
}
const dias = l => { const o = [].concat(l || []).filter(esDia).slice(0, 120); if (!o.length) throw new Mal("Elegí el día"); return o; };
const sumaHoy = v => v.filter(k => k >= L.mas(L.hoy(), -7));
/* un turno de la agenda: real, de un fijo o inventado de ejemplo */
async function deAgenda(x, id, s) {
  if (String(id).startsWith("ej")) { const k = String(id).slice(2, 12); return esDia(k) ? reglas(s).delDia(k, s).find(t => t.id === id) : null; }
  return buscar(x, id);
}
const ACC = {
  async cobrar(x, d, s) {
    const t = await deAgenda(x, d.id, s); if (!t || !t.k) throw new Mal("Ese turno ya no está", 404); const con = !t.wa && await pareja(x, t), de = con || t, C = reglas(s), cum = t.tipo === "semana" && t.cumple === L.fecha(t.k).getMonth() + 1, pre = d.premio ? 1 : 0;
    if (pre) { const n = t.wa && await x.db.prepare("SELECT SUM(CASE WHEN premio=0 THEN 1 ELSE 0 END) - SUM(premio)*? n FROM cobrados WHERE no=0 AND wa=?").bind(s.tarjeta.cada, t.wa).first(); if (!n || n.n < s.tarjeta.cada) throw new Mal("Todavía no juntó los cortes"); }
    const p = cum || pre ? 0 : C.precio(t.serv, s), f = pre ? "Premio" : ["Efectivo", "Transferencia"].includes(d.f) ? d.f : "Efectivo";
    await x.db.prepare("INSERT OR REPLACE INTO cobrados VALUES(?,?,?,?,0,?,?,?,?)").bind(t.id, t.k, f, p, pre, de.wa || null, de.cuenta || null, Date.now()).run();
    if (t.cuenta && pasado(t)) x.luego((async () => { const a = await x.db.prepare("SELECT opi FROM avisos WHERE id=?").bind(t.id).first(); if (!a || !a.opi) await aCliente(x, t.cuenta, "¿Cómo te quedó el corte?", "Contanos en un toque. A Cacho le sirve un montón.", "/turno?c=" + encodeURIComponent(t.id)); })());
  },
  async novino(x, d, s) { const t = await deAgenda(x, d.id, s); if (!t) throw new Mal("Ese turno ya no está", 404); await x.db.prepare("INSERT OR REPLACE INTO cobrados VALUES(?,?,'',0,1,0,?,?,?)").bind(t.id, t.k, t.wa || null, t.cuenta || null, Date.now()).run(); },
  async deshacer(x, d) { await x.db.prepare("DELETE FROM cobrados WHERE id=?").bind(String(d.id)).run(); },
  async anotar(x, d, s) {
    if (!esDia(d.k)) throw new Mal("Elegí un horario"); const m = ent(d.m, 0, 1439); if (!reglas(s).libres(d.k, s).includes(m)) throw new Mal("Ese horario ya no está libre", 409);
    if (d.bloq) return meter(x, { k: d.k, m, nombre: "Bloqueado", serv: "corte", bloq: 1 }); await meter(x, { k: d.k, m, ...quien(d, false), serv: unServ(d.serv) });
  },
  async cancelar(x, d, s) {
    if (String(d.id).startsWith("ej")) return poner(x.db, "libres", [...new Set([...s.libres, String(d.id)])].slice(-300)).run();
    const t = await buscar(x, d.id) || await x.db.prepare("SELECT *, 'turno' tipo FROM turnos WHERE id=? AND estado='ok'").bind(String(d.id)).first(); if (!t) throw new Mal("Ese turno ya no está", 404);
    const p = await pareja(x, t); if (p && p.vivo && !d.dos) await separar(x, p, t); await sacar(x, t); if (p && p.vivo && d.dos) await sacar(x, p);
  },
  async conocido(x, d, s) { const w = L.telWa(d.tel || ""); if (w) await poner(x.db, "conocidos", [...new Set([...s.conocidos, w])].slice(-3000)).run(); },
  async mover(x, d, s) {
    if (!String(d.id).startsWith("ej")) return pasarA(x, await buscar(x, d.id), d.k, d.m);
    const t = await deAgenda(x, d.id, s), m = ent(d.m, 0, 1439); if (!t || !esDia(d.k) || !reglas(s).libres(d.k, s).includes(m)) throw new Mal("Ese horario ya no está libre", 409);
    await meter(x, { k: d.k, m, nombre: t.nombre, serv: t.serv === "fijo" ? "corte" : t.serv }); await poner(x.db, "libres", [...s.libres, t.id]).run();
  },
  fijo: (x, d) => altaFijo(x, d, true),
  async cerrar(x, d, s) { const l = dias(d.dias); await x.db.batch([poner(x.db, "cerrados", [...new Set([...sumaHoy(s.cerrados), ...l])]), poner(x.db, "abiertos", s.abiertos.filter(k => !l.includes(k)))]); },
  async abrir(x, d, s) { const l = dias(d.dias); await x.db.batch([poner(x.db, "cerrados", s.cerrados.filter(k => !l.includes(k))), poner(x.db, "abiertos", [...new Set([...sumaHoy(s.abiertos), ...l])])]); },
  async horario(x, d, s) {
    const h = d.h || {}, v = { on: !!h.on, ini: ent(h.ini, 0, 1410), ult: ent(h.ult, 0, 1410), cortes: [].concat(h.cortes || []).slice(0, 6).map(([a, b]) => [ent(a, 0, 1439), ent(b, 0, 1440)]) }; if (v.on && (v.ult <= v.ini || v.cortes.some(([a, b]) => b <= a))) throw new Mal("Revisá las horas");
    const n = { ...s.horario }; [].concat(d.dias).slice(0, 7).forEach(q => n[ent(q, 0, 6)] = v); await poner(x.db, "horario", n).run();
  },
  async precio(x, d, s) { if (!(d.id in L.BASE)) throw new Mal("Revisá ese precio"); await poner(x.db, "precios", { ...s.precios, [d.id]: ent(d.n, 500, 500000) }).run(); },
  ejemplo: (x, d) => poner(x.db, "ejemplo", !!d.on).run(),
  historia: (x, d, s) => poner(x.db, "historias", [...s.historias, { at: Date.now(), k: dias(d.k)[0], n: ent(d.n, 0, 60) }].slice(-20)).run(),
  escrito: (x, d, s) => poner(x.db, "escritos", Object.fromEntries([...Object.entries(s.escritos), [txt(d.id, 40), 1]].slice(-200))).run(),
  async recordado(x, d) { const t = await buscar(x, d.id); if (t && t.k) await x.db.prepare("INSERT INTO avisos(id,k,rec) VALUES(?,?,'mano') ON CONFLICT(id) DO UPDATE SET rec='mano'").bind(t.id, t.k).run(); },
  dicho: (x, d) => x.db.prepare("UPDATE ofertas SET dicho=1 WHERE id=?").bind(String(d.id)).run(),
  async saltar(x, d) { const o = await x.db.prepare("SELECT * FROM ofertas WHERE id=? AND estado='abierta'").bind(String(d.id)).first(); if (o) await cerrarOferta(x, o, "salteada"); },
  async sinespera(x, d) { await x.db.prepare("UPDATE espera SET estado='baja' WHERE id=?").bind(String(d.id)).run(); },
  async producto(x, d) {
    const n = txt(d.nombre, 50), p = ent(d.precio, 100, 5000000), q = ent(d.stock, 0, 999); if (n.length < 2) throw new Mal("Poné el nombre"); if (d.foto && !/^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(d.foto)) throw new Mal("Esa foto no sirve");
    /* con foto nueva cambia el código, así ningún celular se queda con la foto vieja */
    const id = L.codigo("PD"); if (!d.id) return x.db.prepare("INSERT INTO productos(id,nombre,detalle,precio,stock,foto,creado) VALUES(?,?,?,?,?,?,?)").bind(id, n, txt(d.detalle, 80), p, q, d.foto || null, Date.now()).run();
    await x.db.prepare("UPDATE productos SET nombre=?, detalle=?, precio=?, stock=? WHERE id=?").bind(n, txt(d.detalle, 80), p, q, String(d.id)).run();
    if (d.foto) await x.db.batch([x.db.prepare("UPDATE productos SET foto=?, id=? WHERE id=?").bind(d.foto, id, String(d.id)), x.db.prepare("UPDATE pedidos SET prod=? WHERE prod=?").bind(id, String(d.id))]);
  },
  async ponerfoto(x, d) {
    const donde = String(d.donde || ""); if (!(donde.startsWith("c-") ? L.CORTES[donde.slice(2)] : donde.startsWith("f-") && L.FAMOSOS.some(f => f.id === donde.slice(2)))) throw new Mal("No sé dónde va esa foto");
    if (!/^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(d.foto || "")) throw new Mal("Esa foto no sirve"); if (!d.permiso) throw new Mal("Falta el permiso de la persona que sale en la foto");
    await x.db.prepare("INSERT INTO fotos(donde,id,foto,creado) VALUES(?,?,?,?) ON CONFLICT(donde) DO UPDATE SET id=excluded.id, foto=excluded.foto, creado=excluded.creado").bind(donde, L.codigo("FT"), d.foto, Date.now()).run();
  },
  sacarfoto: (x, d) => x.db.prepare("DELETE FROM fotos WHERE donde=?").bind(String(d.donde)).run(),
  sacarprod: (x, d) => x.db.prepare("UPDATE productos SET activo=0 WHERE id=?").bind(String(d.id)).run(),
  async pedido(x, d) { const e = d.si ? "entregado" : "baja", p = await x.db.prepare("UPDATE pedidos SET estado=? WHERE id=? AND estado='apartado' RETURNING prod").bind(e, String(d.id)).first(); if (p && !d.si) await x.db.prepare("UPDATE productos SET stock=stock+1 WHERE id=?").bind(p.prod).run(); },
  tarjeta: (x, d) => poner(x.db, "tarjeta", { on: !!d.on, cada: ent(d.cada, 2, 30), premio: txt(d.premio, 60) || "Un corte gratis" }).run(),
  curso: (x, d) => poner(x.db, "curso", { on: !!d.on, inicio: esDia(d.inicio) ? d.inicio : "", cupos: d.cupos ? ent(d.cupos, 1, 99) : null }).run(),
  inscripto: (x, d) => x.db.prepare("UPDATE inscriptos SET estado=? WHERE id=?").bind({ visto: "visto", dentro: "dentro", baja: "baja" }[d.est] || "visto", String(d.id)).run(),
  resena: (x, d) => x.db.prepare("UPDATE resenas SET visible=CASE WHEN publica=1 THEN ? ELSE 0 END WHERE id=?").bind(d.si ? 1 : 0, String(d.id)).run(),
  /* enlace para entrar a "Mi cuenta": se manda al WhatsApp del cliente, sirve una vez y vence en una semana */
  async enlace(x, d) {
    const q = quien(d); let c = await x.db.prepare("SELECT id FROM cuentas WHERE wa=? AND ver=1").bind(q.wa).first();
    if (!c) { c = { id: L.codigo("CU") }; await x.db.prepare("INSERT INTO cuentas VALUES(?,?,?,?,1,?)").bind(c.id, q.nombre, q.tel, q.wa, Date.now()).run(); }
    const t = llave(); await x.db.prepare("INSERT INTO sesiones VALUES(?,'enlace',?,?)").bind(await sha(t), c.id, Date.now() + 7 * DIA).run(); return { url: x.u.origin + "/?cuenta=" + t };
  },
};
async function accion(x, d) {
  await dentro(x); if (!Object.hasOwn(ACC, d.a)) throw new Mal("No existe", 404);
  const s = await estado(x.db), r = await ACC[d.a](x, d, s); await cambio(x.db).run(); return { ...await panel(x), hecho: r && (r.url || r.fijo) ? r : typeof r === "string" ? { id: r } : null };
}

/* ---------- lo que pasa solo: ofertas vencidas, recordatorios y limpieza ---------- */
async function tareas(x, ya) {
  const db = x.db, t = Date.now(), r = await db.prepare("UPDATE config SET valor=?1 WHERE clave='tarea' AND CAST(valor AS INTEGER) < ?2").bind(String(t), t - (ya ? 1 : 4) * MIN).run(); if (!r.meta.changes) return;
  for (const o of (await db.prepare("SELECT * FROM ofertas WHERE estado='abierta' AND vence<?").bind(t).all()).results) await cerrarOferta(x, o, "venció");
  const min = L.minutos(), h = L.hoy(); if (min >= 600 && min < 1290) await recordar(x, L.mas(h, 1), h);
  if (await conf(db, "limpio") !== h) await db.batch([poner(db, "limpio", h), db.prepare("DELETE FROM limite WHERE hasta<?").bind(t), db.prepare("DELETE FROM sesiones WHERE vence>0 AND vence<?").bind(t), db.prepare("DELETE FROM espera WHERE k<?").bind(L.mas(h, -30)), db.prepare("DELETE FROM ofertas WHERE k<?").bind(L.mas(h, -30)), db.prepare("DELETE FROM turnos WHERE k<?").bind(L.mas(h, -730)), db.prepare("DELETE FROM avisos WHERE k<?").bind(L.mas(h, -730)), db.prepare("DELETE FROM cobrados WHERE k<?").bind(L.mas(h, -730))]);
}
async function recordar(x, k, h) {
  const db = x.db, s = await estado(db), l = reglas(s).delDia(k, s).filter(t => !t.ej && !t.bloq), hechos = new Set((await db.prepare("SELECT id FROM avisos WHERE k=? AND rec IS NOT NULL").bind(k).all()).results.map(a => a.id)); let sin = 0;
  for (const t of l.filter(t => !hechos.has(t.id))) {
    const f = t.fijo && s.fijos.find(a => a.id === t.fijo), q = f || t, url = "/turno?c=" + encodeURIComponent(t.id); let como = null;
    if (x.env.WA_TOKEN && q.wa && await porWhatsapp(x, q, t).catch(e => (console.error("wa", e.message), false))) como = "wa";
    else if (await aCliente(x, q.cuenta, `Mañana ${L.hora(t.m)}, turno con Cacho`, "Tocá para confirmar, cambiar la hora o cancelar.", url)) como = "push";
    if (como) await db.batch([db.prepare("INSERT INTO avisos(id,k,rec) VALUES(?1,?2,?3) ON CONFLICT(id) DO UPDATE SET rec=?3").bind(t.id, k, como), cambio(db)]); else if (q.wa) sin++;
  }
  if (sin && await conf(db, "cola") !== h) { await poner(db, "cola", h).run(); await aCacho(x, `Mañana: ${sin === 1 ? "1 cliente sin recordatorio" : sin + " clientes sin recordatorio"}`, "Tocá para mandárselos por WhatsApp, uno por toque.", "/agenda#avisos"); }
}
/* WhatsApp automático: queda apagado hasta que Cacho tenga su cuenta de WhatsApp Business en Meta.
   Se prende cargando WA_TOKEN y WA_NUMERO en Cloudflare y aprobando en Meta la plantilla "recordatorio_turno"
   (nombre, día y hora en el texto; un botón de enlace a /turno?c={{1}}). */
async function porWhatsapp(x, q, t) {
  const par = v => ({ type: "text", text: v }), r = await fetch(`https://graph.facebook.com/${x.env.WA_VERSION || "v23.0"}/${x.env.WA_NUMERO}/messages`, { method: "POST", headers: { authorization: "Bearer " + x.env.WA_TOKEN, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to: q.wa, type: "template", template: { name: "recordatorio_turno", language: { code: "es_AR" }, components: [{ type: "body", parameters: [par(q.nombre.split(" ")[0]), par(L.nombreDia(t.k).toLowerCase()), par(L.hora(t.m))] }, { type: "button", sub_type: "url", index: "0", parameters: [par(encodeURIComponent(t.id))] }] } }) });
  if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200)); return true;
}

const RUTAS = {
  "GET web": web, "POST reservar": reservar, "POST fijo": fijo, "GET turno": verTurno, "POST cancelar": cancelar, "POST volver": volver, "POST confirmar": confirmar, "POST mover": mover,
  "POST espera": anotarEspera, "POST oferta": oferta, "GET cuenta": miCuenta, "POST enlace": enlace, "POST borrar-cuenta": borrarCuenta, "POST apartar": apartar, "POST soltar": soltar, "POST curso": curso, "POST resena": resena,
  "POST suscribir": suscribir, "GET clave": async x => ({ pub: (await conf(x.db, "claves")).pub }),
  "GET sesion": quienEntra, "POST crear-clave": crearClave, "POST entrar": entrar, "POST cambiar-clave": cambiarClave, "POST salir": salir, "GET panel": panel, "POST panel": accion,
  "POST cron": async x => { await tareas(x, true); return { ok: 1 }; },
};
