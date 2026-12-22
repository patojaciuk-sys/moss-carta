// deja el servidor local con todos los estados raros cargados
import { crear } from "../../cacho/js/logica.js"; import fs from "node:fs";
const U = "http://localhost:8790/api/"; let coo = ""; const sal = {};
async function p(r, d, h = {}) { const q = await fetch(U + r, { method: d ? "POST" : "GET", headers: { "content-type": "application/json", ...(coo ? { cookie: coo } : {}), ...h }, body: d ? JSON.stringify(d) : undefined }); const c = q.headers.get("set-cookie"); if (c) coo = c.split(";")[0]; const j = q.status === 204 ? {} : await q.json(); if (q.status > 299) console.log(r, JSON.stringify(d).slice(0, 90), j.error); return j; }
import { pbkdf2Sync } from "node:crypto"; const s = await p("sesion"), P = pbkdf2Sync("una de prueba 7", s.sal, 600000, 32, "sha256").toString("hex"); await p(s.hay ? "entrar" : "crear-clave", { sal: s.sal, p: P });
const pan = d => p("panel", d), L = "Maximiliano Fernández Rodríguez de la C"; let W = await p("web"), C = crear(() => W), k; for (let i = 1; i < 12; i++) { k = C.mas(C.hoy(), i); if (C.libres(k).length > 5) break; }
const l = C.libres(k), foto = "data:image/webp;base64," + fs.readFileSync("../../cacho/img/interior.webp").toString("base64");
await pan({ a: "producto", nombre: "Gorra trucker negra con logo bordado en dorado XL", detalle: "Talle único, ajustable, con visera curva y red atrás para el verano", precio: 1250000, stock: 1, foto }); await pan({ a: "producto", nombre: "Pomada", precio: 9000, stock: 0 });
let e = await pan({ a: "producto", nombre: "Cera mate", precio: 8500, stock: 9 }); const pr = e.productos;
const y = await p("reservar", { k, m: l[0], nombre: L, tel: "3472 555801", corte: "modern", otro: { nombre: L, serv: "barba2" } }).catch(() => ({})), a = y.token ? y : await p("reservar", { k, m: l[0], nombre: L, tel: "3472 555801", corte: "modern" }); const A = { "x-cuenta": a.token };
await p("apartar", { prod: pr[0].id, turno: a.turno.id, nombre: L, tel: "3472 555801" }, A); await p("apartar", { prod: pr[2].id, nombre: L, tel: "3472 555801" }, A); await p("curso", { nombre: L, tel: "3472 555801" }, A);
W = await p("web"); const ot = await p("reservar", { k, m: C.libres(k)[0], nombre: "Que cancela", tel: "3472 555803" });
for (const m of crear(() => W).libres(k)) await pan({ a: "anotar", k, m, nombre: "Lleno " + m }); W = await p("web"); for (const m of C.libres(k)) await pan({ a: "anotar", k, m, bloq: 1 });
const es = await p("espera", { k, franja: "todo", nombre: L, tel: "3472 555804" }); await p("espera", { k, franja: "tarde", nombre: "Otro más", tel: "3472 555805" }); await p("cancelar", { id: ot.turno.id }); const ce = await p("cuenta", null, { "x-cuenta": es.token }); sal.oferta = ce.ofertas?.[0]?.id;
await p("fijo", { dow: 3, m: (await p("web")).fijoLibre[3].horas[0], nombre: L, tel: "3472 555806", cumple: 12 });
for (let i = 1; i < 5; i++) await pan({ a: "cerrar", dias: [C.mas(C.hoy(), 13 + i)] });
Object.assign(sal, { k, token: a.token, espera: es.token, nombre: L, tel: "3472 555801", turno: a.turno.id }); fs.writeFileSync("lleno.json", JSON.stringify(sal)); console.log(sal);
