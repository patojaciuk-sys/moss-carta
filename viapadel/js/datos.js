/* Dónde se guardan los datos. En la muestra, en este mismo celular: la web y el panel los comparten.
   Cuando el club la apruebe, esto pasa a hablar con el servidor y el resto no cambia. */
import { BASE, hoy, mas, codigo, OFICIAL } from "./logica.js?v=3";
import { armar, FORMAS, ESTADOS } from "./torneos.js?v=3";
const LL = "viapadel-1", YO = "viapadel-yo", L = x => Array.isArray(x) ? x : [], O = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const esDia = k => typeof k === "string" && /^\d{4}-\d\d-\d\d$/.test(k), num = (x, d) => Number.isFinite(x) ? x : d, txt = x => typeof x === "string" ? x : "";

/* ---------- torneos de ejemplo: uno con inscripción abierta, otro más adelante y uno que se está jugando ---------- */
const PAREJAS = ["Tomás y Bruno", "Franco y Lauti", "Nico y Gino", "Santi y Rama", "Mateo y Facu", "Joaco y Benja", "Lucas y Ema", "Pedro y Juanma", "Agus y Tomás", "Valen y Nico", "Cami y Franco", "Euge y Mateo", "Ariel y Chelo", "Dani y Seba", "Beto y Guille", "Hernán y Pablo", "Maxi y Lucho", "Cris y Javi", "Leo y Andrés"];
function ejemplosTorneo() {
  const ins = (torneo, nt, de, n, nueva) => PAREJAS.slice(de, de + n).map((p, i) => { const [a, b] = p.split(" y "); return { id: `${torneo}-${i}`, torneo, nt, a, b, tel: "", est: nueva && i === n - 1 ? "nueva" : "si", pago: null, ej: true }; });
  const base = { premios: "", nota: "", publico: true, porZona: 3, pasan: 2, forma: "zonas", zonas: {}, partidos: [], ej: true };
  const v = { ...base, id: "ej-verano", n: "Torneo de verano", cat: "7ma caballeros", dias: 18, cupo: 16, precio: 30000, est: "inscripcion", premios: "Paletas para los campeones" }, m = { ...base, id: "ej-mixto", n: "Mixto nocturno", cat: "Suma 13", dias: 32, cupo: 12, precio: 26000, est: "inscripcion" }, j = { ...base, id: "ej-interno", n: "Interno de 6ta", cat: "6ta caballeros", dias: -3, cupo: 6, precio: 24000, est: "juego" };
  const iv = ins(v.id, v.n, 0, 9, 1), im = ins(m.id, m.n, 8, 4), ij = ins(j.id, j.n, 12, 6);
  Object.assign(j, armar(j, ij.map(i => i.id), false)); const r = [[[6, 4], [6, 3]], [[4, 6], [7, 5], [10, 7]], [[6, 2], [6, 4]], [[3, 6], [4, 6]]], h = [[-3, 1200], [-3, 1290], [-1, 1200], [-1, 1290], [1, 1290], [1, 1380], [4, 1200], [4, 1290], [4, 1380]];
  j.partidos.forEach((p, i) => { p.sets = r[i] || null; if (h[i]) { [p.d, p.m] = h[i]; p.ocupa = true; } }); ij.forEach((i, n) => { if (n < 5) i.pago = { como: n % 2 ? "transferencia" : "efectivo", d: -3, monto: j.precio }; }); iv.slice(0, 3).forEach(i => { i.pago = { como: "transferencia", d: -2, monto: v.precio }; });
  return { t: [v, m, j], i: [...iv, ...im, ...ij] };
}
const lado = x => { x = O(x); return typeof x.p === "string" ? { p: x.p } : typeof x.g === "string" ? { g: x.g } : typeof x.z === "string" ? { z: x.z, pos: num(x.pos, 1) } : null; };
const partido = p => ({ ...p, a: lado(p.a), b: lado(p.b), ronda: num(p.ronda, 1), sets: Array.isArray(p.sets) && p.sets.length && p.sets.every(z => Array.isArray(z) && z.length === 2 && z.every(Number.isFinite)) ? p.sets : null, ...(Number.isFinite(p.d) ? { k: mas(hoy(), p.d) } : {}) });
const torneo = t => ({ ...t, n: txt(t.n) || "Torneo", cat: txt(t.cat), premios: txt(t.premios), nota: txt(t.nota), forma: FORMAS[t.forma] ? t.forma : "zonas", est: ESTADOS[t.est] ? t.est : "inscripcion", publico: t.publico !== false, cupo: num(t.cupo, 16), precio: num(t.precio, 0), porZona: num(t.porZona, 3), pasan: num(t.pasan, 2), zonas: Object.fromEntries(Object.entries(O(t.zonas)).map(([z, l]) => [z, L(l)])), partidos: L(t.partidos).filter(p => p && p.id && lado(p.a) && lado(p.b)).map(partido).map(p => esDia(p.k) && Number.isFinite(p.m) ? p : { ...p, k: null, m: null, ocupa: false }), k: t.ej && Number.isFinite(t.dias) ? mas(hoy(), t.dias) : esDia(t.k) ? t.k : hoy() });
const inscripto = i => { const p = O(i.pago); return { ...i, a: txt(i.a) || "Sin nombre", b: txt(i.b) || "sin nombre", tel: txt(i.tel), est: ["nueva", "si", "no"].includes(i.est) ? i.est : "si", pago: p.como ? { como: p.como, monto: num(p.monto, 0), k: Number.isFinite(p.d) ? mas(hoy(), p.d) : esDia(p.k) ? p.k : hoy(), ...(Number.isFinite(p.d) ? { d: p.d } : {}) } : null }; };

/* todo lo guardado se revisa antes de usarlo: algo cortado o viejo no puede romper la web */
function sano(x) {
  x = O(x); const a = O(x.ajustes), v = O(a.valle), tx = l => L(l).filter(i => typeof i === "string"), ej = Array.isArray(x.torneos) || OFICIAL ? null : ejemplosTorneo();
  return {
    ejemplo: x.ejemplo !== false && !OFICIAL, sonido: x.sonido !== false,
    ajustes: { precio: num(a.precio, BASE.precio), desde: num(a.desde, BASE.desde), hasta: num(a.hasta, BASE.hasta), dura: num(a.dura, BASE.dura), cerrado: L(a.cerrado).filter(Number.isInteger), confirma: a.confirma !== false, antes: num(a.antes, BASE.antes), valle: { on: v.on === true, p: num(v.p, BASE.valle.p), h: L(v.h).filter(Number.isFinite) } },
    turnos: L(x.turnos).filter(t => t && t.id && esDia(t.k) && Number.isFinite(t.m)).map(t => ({ ...t, nombre: txt(t.nombre) || "Sin nombre", jug: tx(t.jug), faltan: num(t.faltan, 0), precio: num(t.precio, BASE.precio) })),
    fijos: L(x.fijos).filter(f => f && f.id && Number.isInteger(f.dow) && Number.isFinite(f.m)).map(f => ({ ...f, nombre: txt(f.nombre) || "Sin nombre", desde: esDia(f.desde) ? f.desde : hoy(), saltos: tx(f.saltos) })),
    bloqueos: L(x.bloqueos).filter(b => b && b.id && esDia(b.k) && Number.isFinite(b.m)), cerrados: tx(x.cerrados).filter(esDia), borrados: tx(x.borrados), confirmados: tx(x.confirmados), recordados: tx(x.recordados),
    sumados: Object.fromEntries(Object.entries(O(x.sumados)).map(([k, v]) => [k, tx(v)])), pagosFijos: O(x.pagosFijos), pagosEj: O(x.pagosEj),
    torneos: ej ? ej.t.map(torneo) : L(x.torneos).filter(t => t && t.id).map(torneo), inscriptos: L(x.inscriptos).filter(i => i && i.id && i.torneo).concat(ej ? ej.i : []).map(inscripto),
    pedidos: L(x.pedidos).filter(p => p && p.id && Array.isArray(p.l)), espera: L(x.espera).filter(e => e && esDia(e.k) && Number.isFinite(e.m)),
    movs: L(x.movs).filter(v => v && v.id && esDia(v.k) && Number.isFinite(v.monto)), bajas: L(x.bajas).filter(b => b && b.id && esDia(b.k) && Number.isFinite(b.m)),
    avisos: L(x.avisos).filter(v => v && v.id && typeof v.txt === "string"), web: Object.fromEntries(Object.entries(O(x.web)).filter(([k]) => esDia(k)).map(([k, w]) => [k, O(w)])),
  };
}
export const leer = () => sano(lee(LL));
export const yo = () => { const y = O(lee(YO)); return { nombre: txt(y.nombre), tel: txt(y.tel), mis: L(y.mis), partidos: L(y.partidos), pedidos: L(y.pedidos), torneos: L(y.torneos) }; };
const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export function cambia(f) {
  const s = leer(), r = f(s), viejo = mas(hoy(), -400); s.avisos = s.avisos.slice(0, 80); s.turnos = s.turnos.filter(t => t.k > viejo); s.bajas = s.bajas.filter(b => b.k >= hoy()); s.web = Object.fromEntries(Object.entries(s.web).filter(([k]) => k > mas(hoy(), -60)));
  if (!guarda(LL, s)) throw new Error("No se pudo guardar en este celular. Fijate si tenés espacio o si estás en modo privado."); return r;
}
export const cambiaYo = f => { const y = yo(); f(y); guarda(YO, y); };
export const borraYo = () => { try { localStorage.removeItem(YO); } catch { } };
export const aviso = (s, tipo, txt, ref) => s.avisos.unshift({ id: codigo("A"), t: Date.now(), tipo, txt, ref: ref || null, visto: false });
/* primero los que tienen inscripción abierta, después los que se juegan y al final los terminados */
const orden = { inscripcion: 0, juego: 1, fin: 2 };
export const torneos = s => s.torneos.filter(t => s.ejemplo || !t.ej).sort((a, b) => orden[a.est] - orden[b.est] || (a.est === "fin" ? b.k.localeCompare(a.k) : a.k.localeCompare(b.k)));
/* solo números sueltos por día, sin saber quién es */
export const cuenta = c => { try { cambia(s => { const w = s.web[hoy()] ||= {}; w[c] = (w[c] || 0) + 1; }); } catch { } };
/* el panel y la web se enteran solos cuando el otro guarda algo */
export const alCambiar = f => addEventListener("storage", e => { if (e.key === LL || e.key === null) f(); });
