// prueba del servidor de punta a punta (contra wrangler local)
import { crear } from "../../cacho/js/logica.js";
import http from "node:http";
const U = "http://localhost:8790/api/"; let coo = "", bien = 0, mal = 0;
const ok = (n, c, x) => { c ? bien++ : (mal++, console.log("MAL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 400))); };
async function p(r, d, h = {}) { const q = await fetch(U + r, { method: d ? "POST" : "GET", headers: { "content-type": "application/json", ...(coo ? { cookie: coo } : {}), ...h }, body: d ? JSON.stringify(d) : undefined }); const c = q.headers.get("set-cookie"); if (c) coo = c.split(";")[0]; const t = await q.text(); return { st: q.status, ...(t ? JSON.parse(t) : {}) }; }
const w = await p("web"), C = crear(() => w);
ok("web", w.ocup && w.fijoLibre && w.productos.length === 2 && w.curso.quedan === 4, w);
ok("204", (await p("web?v=" + encodeURIComponent(w.v))).st === 204);
let k; for (let i = 2; i < 12; i++) { k = C.mas(C.hoy(), i); if (C.libres(k).length > 5) break; } const l = C.libres(k); console.log("día", k, l.length, "libres");
// reservar y choque
const r1 = await p("reservar", { k, m: l[0], serv: "corte", corte: "mid", nombre: "Mati Prueba", tel: "3472 15 555111" }); ok("reservar", r1.turno && r1.token?.length === 48, r1); const A = { "x-cuenta": r1.token };
ok("choque", (await p("reservar", { k, m: l[0], serv: "corte", nombre: "Otro", tel: "3472555222" })).st === 409);
const dos = await Promise.all([1, 2, 3, 4].map(i => p("reservar", { k, m: l[1], serv: "barba", nombre: "Carrera " + i, tel: "347255530" + i }))); ok("simultáneos: entra uno solo", dos.filter(x => x.turno).length === 1, dos.map(x => x.st));
ok("tel malo", (await p("reservar", { k, m: l[2], nombre: "X Y", tel: "12" })).st === 400); ok("hora inventada", (await p("reservar", { k, m: 541, nombre: "X Y", tel: "3472555222" })).st === 409); ok("pasado", (await p("reservar", { k: "2020-01-02", m: 600, nombre: "X Y", tel: "3472555222" })).st === 409);
const w2 = await p("web"); ok("ocupado se ve", w2.ocup[k].includes(l[0]) && w2.v !== w.v); ok("no se filtran datos", !/Prueba|3472555|wa/i.test(JSON.stringify({ ...w2, resenas: 0, google: 0 })), w2);
let t = await p("turno?c=" + r1.turno.id); ok("ver turno", t.turno.nombre === "Mati" && !t.turno.tel && t.turno.vivo, t); ok("código malo", (await p("turno?c=CB-ZZZZZZ")).st === 404);
ok("confirmar", (await p("confirmar", { id: r1.turno.id })).ok); const mv = await p("mover", { id: r1.turno.id, k, m: l[3] }); ok("mover", mv.turno?.m === l[3], mv);
// cuenta
let c = await p("cuenta", null, A); ok("cuenta", c.prox.length === 1 && c.sellos === 0 && c.nombre === "Mati Prueba", c); ok("cuenta sin llave", (await p("cuenta")).st === 401);
// panel: sin entrar no se ve nada
ok("panel cerrado", (await p("panel")).st === 401); ok("acción cerrada", (await p("panel", { a: "cerrar", dias: [k] })).st === 401); ok("push panel cerrado", (await p("suscribir", { panel: 1, sub: { endpoint: "https://fcm.googleapis.com/x", keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) } } })).st === 401);
const s = await p("sesion"); ok("sesión", s.hay === false && s.sal.length === 48, s); const P = "a".repeat(64), Q = "b".repeat(64);
ok("otro origen", (await p("crear-clave", { sal: s.sal, p: P }, { origin: "https://malo.com" })).st === 403);
ok("crear clave", (await p("crear-clave", { sal: s.sal, p: P })).ok); ok("cookie", /^cacho=[0-9a-f]{48}$/.test(coo), coo); ok("no se pisa", (await p("crear-clave", { sal: s.sal, p: Q })).st === 409);
let e = await p("panel"); ok("panel", e.turnos.length === 2 && e.turnos.some(x => x.nombre === "Mati Prueba" && x.m === l[3]), e.turnos); ok("sin secretos", !/secreto|priv|"clave"/.test(JSON.stringify(e)));
const pan = d => p("panel", d);
// llenar el día y lista de espera
for (const m of crear(() => e).libres(k)) e = await pan({ a: "anotar", k, m, nombre: "Lleno " + m }); ok("día lleno", !crear(() => e).libres(k).length && !C.libres.call(0, k, (await p("web"))).length);
const es = await p("espera", { k, franja: "todo", nombre: "Espera Uno", tel: "3472555701" }); ok("espera", es.espera?.lugar === 1, es); const B = { "x-cuenta": es.token }; const es2 = await p("espera", { k, franja: "todo", nombre: "Espera Dos", tel: "3472555702" }); ok("espera 2", es2.espera?.lugar === 2); ok("no repite", (await p("espera", { k, franja: "todo", nombre: "Espera Uno", tel: "3472555701" })).st === 400);
const ca = await p("cancelar", { id: r1.turno.id.toLowerCase() }); ok("cancelar", ca.constancia && ca.turno.m === l[3], ca); ok("cancelar dos veces", (await p("cancelar", { id: r1.turno.id })).st === 404);
c = await p("cuenta", null, B); ok("oferta al primero", c.ofertas.length === 1 && c.ofertas[0].m === l[3], c); ok("retenido", (await p("web")).ocup[k].includes(l[3]));
const o1 = await p("turno?o=" + c.ofertas[0].id); ok("ver oferta", o1.oferta.sigue && o1.oferta.vence > Date.now()); ok("dice no", (await p("oferta", { id: c.ofertas[0].id, si: 0 })).ok);
c = await p("cuenta", null, { "x-cuenta": es2.token }); ok("pasa al segundo", c.ofertas.length === 1, c); const ac = await p("oferta", { id: c.ofertas[0].id, si: 1 }); ok("acepta", ac.turno?.m === l[3], ac); ok("dos veces no", (await p("oferta", { id: c.ofertas[0].id, si: 1 })).st === 409);
// me equivoqué
await p("cancelar", { id: ac.turno.id }); ok("volver", (await p("volver", { id: ac.turno.id })).ok); ok("sigue vivo", (await p("turno?c=" + ac.turno.id)).turno.vivo);
// fijo
const f0 = await p("web"), dw = [1, 2, 3, 4, 5].find(d => f0.fijoLibre[d].horas.length), fi = await p("fijo", { dow: dw, m: f0.fijoLibre[dw].horas[0], nombre: "Fijo Fede", tel: "3472555801", cumple: 3 }); ok("fijo", fi.fijo?.id.startsWith("FJ-"), fi);
const fw = await p("web"); ok("fijo ocupa", fw.ocup[fi.fijo.desde].includes(fi.fijo.m) && !fw.fijoLibre[dw].horas.includes(fi.fijo.m)); const sem = fi.fijo.id + "@" + fi.fijo.desde; ok("semana del fijo", (await p("turno?c=" + encodeURIComponent(sem))).turno.tipo === "semana"); ok("confirma semana", (await p("confirmar", { id: sem })).ok);
ok("libera una semana", (await p("cancelar", { id: sem })).constancia && !(await p("web")).ocup[fi.fijo.desde].includes(fi.fijo.m)); ok("baja del fijo", (await p("cancelar", { id: fi.fijo.id })).constancia && (await p("web")).fijoLibre[dw].horas.includes(fi.fijo.m));
// cobrar, tarjeta y premio
e = await pan({ a: "tarjeta", on: 1, cada: 2, premio: "Gorra" }); const T = e.turnos.filter(x => x.wa && !x.bloq).slice(0, 3); console.log("con wa", T.length);
const nu = []; for (const m of [0, 1, 2]) { const ww = await p("web"), D = crear(() => ww); let kk; for (let i = 12; i < 28; i++) { kk = D.mas(D.hoy(), i); if (D.libres(kk).length > 3) break; } nu.push((await p("reservar", { k: kk, m: D.libres(kk)[m], serv: "corte", nombre: "Mati Prueba", tel: "3472555111" }, A)).turno); }
e = await pan({ a: "cobrar", id: nu[0].id, f: "Efectivo" }); ok("cobrado", e.cobrados[nu[0].id]?.p === 15000 && e.sellos["5493472555111"] === 1, e.cobrados); ok("premio antes de tiempo", (await pan({ a: "cobrar", id: nu[1].id, premio: 1 })).st === 400);
e = await pan({ a: "cobrar", id: nu[1].id, f: "Transferencia" }); e = await pan({ a: "cobrar", id: nu[2].id, premio: 1 }); ok("premio", e.cobrados[nu[2].id]?.p === 0 && e.sellos["5493472555111"] === 0, e); e = await pan({ a: "deshacer", id: nu[2].id }); ok("deshacer premio", e.sellos["5493472555111"] === 2); c = await p("cuenta", null, A); ok("sellos en la cuenta", c.sellos === 2, c.sellos);
// ajustes
e = await pan({ a: "precio", id: "corte", n: 17000 }); ok("precio", (await p("web")).precios.corte === 17000); e = await pan({ a: "cerrar", dias: [C.mas(k, 1)] }); ok("cerrar", (await p("web")).cerrados.includes(C.mas(k, 1))); e = await pan({ a: "abrir", dias: [C.mas(k, 1)] }); ok("abrir", !e.cerrados.includes(C.mas(k, 1)) && e.abiertos.includes(C.mas(k, 1)));
e = await pan({ a: "horario", dias: [1, 2], h: { on: 1, ini: 600, ult: 1200, cortes: [[720, 840]] } }); ok("horario", e.horario[1].ini === 600); ok("horario malo", (await pan({ a: "horario", dias: [1], h: { on: 1, ini: 900, ult: 600, cortes: [] } })).st === 400);
// tienda
ok("ejemplo no se aparta", (await p("apartar", { prod: "ej-gorra", nombre: "Mati P", tel: "3472555111" })).st === 400); const px = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
e = await pan({ a: "producto", nombre: "Gorra <b>negra</b>", precio: 18000, stock: 1, foto: px }); const pr = e.productos[0]; ok("producto", e.productos.length === 1 && pr.foto > 0 && !/[<>]/.test(pr.nombre), e.productos); const fo = await fetch(U + "foto/" + pr.id); ok("foto", fo.headers.get("content-type") === "image/png");
const ap = await Promise.all([1, 2].map(i => p("apartar", { prod: pr.id, nombre: "Mati Prueba", tel: "3472555111", turno: nu[2].id }, A))); ok("apartar: último para uno", ap.filter(x => x.pedido).length === 1, ap); await p("cancelar", { id: nu[2].id }); ok("cancelar devuelve la gorra", (await p("web")).productos[0].stock === 1); await p("volver", { id: nu[2].id }); ok("volver la aparta", (await p("web")).productos[0].stock === 0); e = await p("panel"); ok("pedido en el panel", e.pedidos.length === 1); e = await pan({ a: "pedido", id: e.pedidos[0].id, si: 1 }); ok("entregado", !e.pedidos.length && e.productos[0].stock === 0);
// curso
e = await pan({ a: "curso", on: 1, inicio: C.mas(C.hoy(), 30), cupos: 1 }); ok("curso", (await p("curso", { nombre: "Alumno Uno", tel: "3472555901" })).ok); ok("curso lleno", (await p("curso", { nombre: "Alumno Dos", tel: "3472555902" })).st === 409); ok("quedan 0", (await p("web")).curso.quedan === 0); e = await p("panel"); ok("inscripto", e.inscriptos.length === 1);
// enlace de cuenta
const en = await pan({ a: "enlace", nombre: "Mati Prueba", tel: "3472555111" }); ok("enlace", /\?cuenta=[0-9a-f]{48}$/.test(en.hecho?.url), en.hecho); const tk = en.hecho.url.split("=")[1], ve = await p("enlace", { t: tk }); ok("abre enlace", ve.token?.length === 48); ok("enlace una vez", (await p("enlace", { t: tk })).st === 410); const V = { "x-cuenta": ve.token }; c = await p("cuenta", null, V); ok("cuenta verificada ve sus turnos", c.prox.length === 3 && c.sellos === 2, c);
// avisos push contra un receptor falso no se puede (lista blanca), se prueba el rechazo
ok("push a cualquier lado", (await p("suscribir", { panel: 1, sub: { endpoint: "http://169.254.169.254/x", keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) } } })).st === 400);
// borrar datos
ok("borrar", (await p("borrar-cuenta", {}, V)).ok); e = await p("panel"); ok("no queda rastro", !/Mati|3472555111/.test(JSON.stringify(e)), e.turnos.filter(x => /Mati/.test(x.nombre))); ok("cuenta cerrada", (await p("cuenta", null, V)).st === 401);
// contraseña
ok("clave mala", (await p("entrar", { p: Q })).st === 401); ok("cambiar", (await p("cambiar-clave", { vieja: P, sal: s.sal, p: Q })).ok); ok("sigue adentro", (await p("panel")).st === 200); ok("salir", (await p("salir", {})).ok); ok("afuera", (await p("panel")).st === 401); ok("entra con la nueva", (await p("entrar", { p: Q })).ok); let z; for (let i = 0; i < 14; i++) z = await p("entrar", { p: P }); ok("freno", z.st === 429, z); ok("cron", (await p("cron", {})).ok);
console.log(`${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
