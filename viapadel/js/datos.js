/* Dónde se guardan los datos. En la muestra, en este mismo celular: la web y el panel los comparten.
   Cuando el club la apruebe, esto pasa a hablar con el servidor y el resto no cambia. */
import { BASE, TORNEOS, hoy, mas, codigo } from "./logica.js?v=1";
const LL = "viapadel-1", YO = "viapadel-yo", L = x => Array.isArray(x) ? x : [], O = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const esDia = k => typeof k === "string" && /^\d{4}-\d\d-\d\d$/.test(k), num = (x, d) => Number.isFinite(x) ? x : d;
/* todo lo guardado se revisa antes de usarlo: algo cortado o viejo no puede romper la web */
function sano(x) {
  x = O(x); const a = O(x.ajustes), tx = l => L(l).filter(i => typeof i === "string");
  return {
    ejemplo: x.ejemplo !== false,
    ajustes: { precio: num(a.precio, BASE.precio), desde: num(a.desde, BASE.desde), hasta: num(a.hasta, BASE.hasta), dura: num(a.dura, BASE.dura), cerrado: L(a.cerrado).filter(Number.isInteger) },
    turnos: L(x.turnos).filter(t => t && t.id && esDia(t.k) && Number.isFinite(t.m)).map(t => ({ ...t, jug: tx(t.jug), faltan: num(t.faltan, 0), precio: num(t.precio, BASE.precio) })),
    fijos: L(x.fijos).filter(f => f && f.id && Number.isInteger(f.dow) && Number.isFinite(f.m)).map(f => ({ ...f, desde: esDia(f.desde) ? f.desde : hoy(), saltos: tx(f.saltos) })),
    bloqueos: L(x.bloqueos).filter(b => b && b.id && esDia(b.k) && Number.isFinite(b.m)), cerrados: tx(x.cerrados).filter(esDia), borrados: tx(x.borrados),
    sumados: Object.fromEntries(Object.entries(O(x.sumados)).map(([k, v]) => [k, tx(v)])), pagosFijos: O(x.pagosFijos), pagosEj: O(x.pagosEj),
    inscriptos: L(x.inscriptos).filter(i => i && i.id && i.torneo), pedidos: L(x.pedidos).filter(p => p && p.id && Array.isArray(p.l)), espera: L(x.espera).filter(e => e && esDia(e.k) && Number.isFinite(e.m)),
    movs: L(x.movs).filter(v => v && v.id && esDia(v.k) && Number.isFinite(v.monto)),
    avisos: L(x.avisos).filter(v => v && v.id && typeof v.txt === "string"),
  };
}
export const leer = () => sano(lee(LL));
export const yo = () => { const y = O(lee(YO)); return { nombre: typeof y.nombre === "string" ? y.nombre : "", tel: typeof y.tel === "string" ? y.tel : "", mis: L(y.mis), partidos: L(y.partidos), pedidos: L(y.pedidos), torneos: L(y.torneos) }; };
const guarda = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export function cambia(f) { const s = leer(), r = f(s); s.avisos = s.avisos.slice(0, 80); s.turnos = s.turnos.filter(t => t.k > mas(hoy(), -400)); if (!guarda(LL, s)) throw new Error("No se pudo guardar en este celular. Fijate si tenés espacio o si estás en modo privado."); return r; }
export const cambiaYo = f => { const y = yo(); f(y); guarda(YO, y); };
export const borraYo = () => { try { localStorage.removeItem(YO); } catch { } };
export const aviso = (s, tipo, txt, ref) => s.avisos.unshift({ id: codigo("A"), t: Date.now(), tipo, txt, ref: ref || null, visto: false });
export const torneos = s => s.ejemplo ? TORNEOS.map(t => ({ ...t, k: mas(hoy(), t.dias), van: t.van + s.inscriptos.filter(i => i.torneo === t.id).length })) : [];
/* el panel y la web se enteran solos cuando el otro guarda algo */
export const alCambiar = f => addEventListener("storage", e => { if (e.key === LL || e.key === null) f(); });
