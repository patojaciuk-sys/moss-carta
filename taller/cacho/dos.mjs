// reservas de a dos y cliente nuevo
import { crear } from "../../cacho/js/logica.js";
const U = "http://localhost:8790/api/"; let coo = "", bien = 0, mal = 0;
const ok = (n, c, x) => { c ? bien++ : (mal++, console.log("MAL", n, x === undefined ? "" : JSON.stringify(x).slice(0, 500))); };
async function p(r, d, h = {}) { const q = await fetch(U + r, { method: d ? "POST" : "GET", headers: { "content-type": "application/json", ...(coo ? { cookie: coo } : {}), ...h }, body: d ? JSON.stringify(d) : undefined }); const c = q.headers.get("set-cookie"); if (c) coo = c.split(";")[0]; return { ...(q.status === 204 ? {} : await q.json()), st: q.status }; }
const s = await p("sesion"); await p(s.hay ? "entrar" : "crear-clave", { sal: s.sal, p: "a".repeat(64) }); const pan = d => p("panel", d);
await pan({ a: "ejemplo", on: false });
let W = await p("web"), C = crear(() => W), k; for (let i = 2; i < 12; i++) { k = C.mas(C.hoy(), i); if (C.libresDos(k).length > 8) break; } let l = C.libres(k), dd = C.libresDos(k);
ok("no hay par antes del corte del mediodía", !dd.includes(690) || l.includes(720), dd);
const T = "3472 555901", r = await p("reservar", { k, m: dd[0], serv: "corte", corte: "mid", nombre: "Mati Uno", tel: T, otro: { nombre: "Bruno Dos", serv: "barba2" } }); ok("reserva de a dos", r.turno?.con?.m === dd[0] + 30, r); const A = { "x-cuenta": r.token }, id = r.turno.id;
let e = await pan({ a: "deshacer", id: "x" }); const a = e.turnos.find(t => t.id === id), b = e.turnos.find(t => t.par === id); ok("dos en la agenda", a && b && a.par === b.id && b.nombre === "Bruno Dos" && b.serv === "barba2" && !b.tel, [a, b]); ok("nuevo solo el que reservó", a.nuevo === 1 && b.nuevo === 0, [a, b]);
ok("sin nombre del otro", (await p("reservar", { k, m: dd[4], nombre: "Mati", tel: T, otro: { nombre: "" } })).st === 400);
await p("reservar", { k, m: dd[5] + 30, nombre: "Tapón", tel: "3472 555902" }); const ch = await p("reservar", { k, m: dd[5], nombre: "Otros", tel: "3472 555903", otro: { nombre: "Dos" } }); ok("el que sigue está ocupado", ch.st === 409 && /que sigue/.test(ch.error), ch);
W = await p("web"); ok("no quedó la mitad anotada", C.libres(k).includes(dd[5])); ok("sin datos en la web", !/Bruno|Mati/.test(JSON.stringify(W)));
let t = await p("turno?c=" + id); ok("ver", t.turno.con?.nombre === "Bruno" && t.turno.con.m === dd[0] + 30, t); t = await p("turno?c=" + b.id); ok("con el código del otro se ve lo mismo", t.turno.id === id, t);
let c = await p("cuenta", null, A); ok("cuenta", c.prox.length === 1 && c.prox[0].con === "Bruno Dos", c.prox);
await p("confirmar", { id }); e = await pan({ a: "deshacer", id: "x" }); ok("confirman los dos", e.avisos[id]?.conf && e.avisos[b.id]?.conf, e.avisos);
// correrse media hora para adelante y para atrás
let m = await p("mover", { id, k, m: dd[0] + 30 }); e = await pan({ a: "deshacer", id: "x" }); const ms = () => [id, b.id].map(i => e.turnos.find(t => t.id === i)?.m); ok("media hora después", m.turno && ms().join() === [dd[0] + 30, dd[0] + 60].join(), [m, ms()]); ok("al cambiar se vuelve a pedir confirmación", !e.avisos[id]);
m = await p("mover", { id: b.id, k, m: dd[0] }); e = await pan({ a: "deshacer", id: "x" }); ok("media hora antes", ms().join() === [dd[0], dd[0] + 30].join(), [m, ms()]);
ok("a donde no entran dos", (await p("mover", { id, k, m: dd[5] })).st === 409);
// cancelar los dos y volver
let x = await p("cancelar", { id }); W = await p("web"); ok("cancelan los dos", x.turno.con?.nombre === "Bruno Dos" && C.libresDos(k).includes(dd[0]), x); ok("vuelven los dos", (await p("volver", { id })).ok); e = await pan({ a: "deshacer", id: "x" }); ok("están los dos", ms().join() === [dd[0], dd[0] + 30].join(), ms());
await p("cancelar", { id }); await p("reservar", { k, m: dd[0] + 30, nombre: "Se metió", tel: "3472 555904" }); ok("si uno se ocupó no vuelven a medias", (await p("volver", { id })).st === 409); W = await p("web"); ok("sigue libre el primero", C.libres(k).includes(dd[0]));
// va uno solo
const r2 = await p("reservar", { k, m: dd[8], nombre: "Mati Uno", tel: T, otro: { nombre: "Bruno Dos", serv: "corte" } }, A); x = await p("cancelar", { id: r2.turno.id, solo: 1 }); W = await p("web"); ok("va uno solo", !C.libres(k).includes(dd[8]) && C.libres(k).includes(dd[8] + 30), x); t = await p("turno?c=" + r2.turno.id); ok("queda sin acompañante", t.turno.vivo && !t.turno.con, t);
// desde el panel se va el que reservó: el otro se queda con el contacto
const r3 = await p("reservar", { k, m: dd[2], nombre: "Papá", tel: "3472 555905", otro: { nombre: "Hijo", serv: "escolar" } }); e = await pan({ a: "cancelar", id: r3.turno.id }); let h = e.turnos.find(t => t.nombre === "Hijo"); ok("queda el otro con el WhatsApp", h && h.tel && !h.par && !e.turnos.some(t => t.nombre === "Papá"), h);
const r4 = await p("reservar", { k: C.mas(k, 0), m: C.libresDos.call(0, k, (W = await p("web")))[0], nombre: "Ana", tel: "3472 555906", otro: { nombre: "Leo", serv: "corte" } }); e = await pan({ a: "cancelar", id: r4.turno.id, dos: 1 }); ok("panel cancela los dos", !e.turnos.some(t => ["Ana", "Leo"].includes(t.nombre)));
// cliente nuevo: marca, "ya lo conozco" y segunda vez
e = await pan({ a: "conocido", tel: T }); ok("ya lo conozco", e.turnos.filter(t => t.wa === "5493472555901").every(t => !t.nuevo) && !("conocidos" in e), e.conocidos); ok("los demás siguen nuevos", e.turnos.some(t => t.nuevo));
// cobrar al que va con otro suma en la tarjeta del que reservó
const r5 = await p("reservar", { k, m: C.libresDos.call(0, k, (W = await p("web")))[0], nombre: "Tío", tel: "3472 555907", otro: { nombre: "Sobrino", serv: "corte" } }); e = await pan({ a: "deshacer", id: "x" }); const so = e.turnos.find(t => t.nombre === "Sobrino"); await pan({ a: "cobrar", id: r5.turno.id, f: "Efectivo" }); e = await pan({ a: "cobrar", id: so.id, f: "Efectivo" }); ok("dos sellos", e.sellos["5493472555907"] === 2, e.sellos);
// borrar los datos borra también al acompañante
await p("borrar-cuenta", {}, { "x-cuenta": r5.token }); e = await pan({ a: "deshacer", id: "x" }); ok("no queda el nombre del otro", !/Sobrino|Tío/.test(JSON.stringify(e)), e.turnos.filter(t => /Sobri|Tío/.test(t.nombre)));
await pan({ a: "ejemplo", on: true }); console.log(bien, "bien,", mal, "mal");
