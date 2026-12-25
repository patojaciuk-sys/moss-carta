/* Torneos de pádel: zonas, llave, resultados por sets y tablas. Lo usan la web y el panel. */
import { D3, fecha, hora, esc } from "./logica.js?v=4";
export const FORMAS = { zonas: "Zonas y llave", liga: "Todos contra todos", llave: "Eliminación directa" };
export const ESTADOS = { inscripcion: "Inscripción abierta", juego: "En juego", fin: "Terminado" };
export const parejas = (s, id) => s.inscriptos.filter(i => i.torneo === id && i.est === "si");
export const nuevas = (s, id) => s.inscriptos.filter(i => i.est === "nueva" && (id ? i.torneo === id : s.ejemplo || !i.ej));
export const lugar = (s, t) => t.cupo - s.inscriptos.filter(i => i.torneo === t.id && i.est !== "no").length;
export const duo = i => i ? `${i.a} y ${i.b}` : "Se bajaron";

/* ---------- armar los partidos ---------- */
const mezcla = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/* todos contra todos: uno queda fijo y el resto gira */
function vueltas(ids) {
  const l = ids.length % 2 ? [...ids, null] : [...ids], o = [];
  for (let r = 1; r < l.length; r++) { for (let i = 0; i < l.length / 2; i++) { const a = l[i], b = l[l.length - 1 - i]; if (a && b) o.push({ ronda: r, a: { p: a }, b: { p: b } }); } l.splice(1, 0, l.pop()); }
  return o;
}
/* el primero cruza con el último, y los mejores se encuentran lo más tarde posible */
const siembra = n => { let o = [0, 1]; while (o.length < n) { const m = o.length * 2 - 1; o = o.flatMap(x => [x, m - x]); } return o; };
const tamano = n => { let t = 2; while (t < n) t *= 2; return t; };
function llave(lados, id) {
  let v = siembra(tamano(lados.length)).map(i => lados[i] || null); const o = [];
  for (let r = v.length; v.length > 1; r /= 2) { const w = []; for (let i = 0; i < v.length; i += 2) { const [a, b] = [v[i], v[i + 1]]; if (a && b) { const m = { id: id(), fase: "llave", ronda: r, a, b }; o.push(m); w.push({ g: m.id }); } else w.push(a || b); } v = w; }
  return o;
}
/* los segundos se acomodan para que nadie cruce enseguida con el primero de su propia zona */
function cruces(zs, pasan) {
  const uno = zs.map(z => ({ z, pos: 1 })); if (pasan < 2) return uno; let mejor = null, menos = 1e9;
  for (const base of [zs, [...zs].reverse()]) for (let r = 0; r < zs.length; r++) {
    const l = uno.concat(base.map((_, i) => ({ z: base[(i + r) % zs.length], pos: 2 }))), t = tamano(l.length), v = siembra(t).map(i => l[i]); let mal = 0;
    for (let g = 2; g < t; g *= 2) for (let i = 0; i < t; i += g) { const q = v.slice(i, i + g).filter(Boolean).map(x => x.z); mal += (q.length - new Set(q).size) * t / g; }
    if (mal < menos) { menos = mal; mejor = l; }
  }
  return mejor;
}
export function armar(t, ids, sortea = true) {
  if (ids.length < 2) throw new Error("Hacen falta al menos dos parejas"); const l = sortea ? mezcla(ids) : ids; let n = 0; const id = () => "m" + ++n;
  if (t.forma === "llave") return { zonas: {}, partidos: llave(l.map(p => ({ p })), id) };
  if (t.forma === "liga") return { zonas: {}, partidos: vueltas(l).map(m => ({ id: id(), fase: "liga", ...m })) };
  const c = Math.max(1, Math.floor(l.length / t.porZona)), zs = "ABCDEFGHIJKLMNOP".slice(0, c).split(""), zonas = Object.fromEntries(zs.map((z, i) => [z, l.filter((_, j) => j % c === i)]));
  const o = zs.flatMap(z => vueltas(zonas[z]).map(m => ({ fase: "zona", zona: z, ...m }))).sort((a, b) => a.ronda - b.ronda || (a.zona < b.zona ? -1 : 1)).map(m => ({ id: id(), ...m })), lados = cruces(zs, t.pasan);
  return { zonas, partidos: lados.length > 1 ? o.concat(llave(lados, id)) : o };
}

/* ---------- resultados ---------- */
export const sets = m => (m.sets || []).reduce((o, [x, y]) => (x > y ? o[0]++ : o[1]++, o), [0, 0]);
/* el súper tie-break se escribe 10-7 pero vale un solo game */
const games = m => (m.sets || []).reduce((o, [x, y]) => Math.max(x, y) >= 10 ? [o[0] + (x > y), o[1] + (y > x)] : [o[0] + x, o[1] + y], [0, 0]);
export function tabla(t, ids, ms) {
  const f = Object.fromEntries(ids.map(id => [id, { id, pj: 0, pg: 0, ds: 0, dg: 0 }]));
  for (const m of ms) { const a = f[m.a?.p], b = f[m.b?.p]; if (!m.sets || !a || !b) continue; const [x, y] = sets(m), [p, q] = games(m); a.pj++; b.pj++; (x > y ? a : b).pg++; a.ds += x - y; b.ds += y - x; a.dg += p - q; b.dg += q - p; }
  return Object.values(f).sort((x, y) => y.pg - x.pg || y.ds - x.ds || y.dg - x.dg || ids.indexOf(x.id) - ids.indexOf(y.id));
}
export const deZona = (t, z) => t.partidos.filter(m => m.fase === "zona" && m.zona === z);
export function quien(t, l) {
  if (!l) return null; if (l.p) return l.p; if (l.g) { const m = t.partidos.find(x => x.id === l.g); return m ? gana(t, m) : null; }
  const ms = deZona(t, l.z); return ms.length && ms.every(m => m.sets) ? tabla(t, t.zonas[l.z] || [], ms)[l.pos - 1]?.id || null : null;
}
export function gana(t, m) { if (!m.sets) return null; const [x, y] = sets(m); return x === y ? null : quien(t, x > y ? m.a : m.b); }
export const ronda = m => m.fase === "zona" ? `Zona ${m.zona}` : m.fase === "liga" ? `Fecha ${m.ronda}` : m.ronda === 2 ? "Final" : m.ronda === 4 ? "Semifinales" : m.ronda === 8 ? "Cuartos de final" : m.ronda === 16 ? "Octavos de final" : `Ronda de ${m.ronda}`;
export function campeon(t) {
  if (!t.partidos.length) return null; const f = t.partidos.find(m => m.fase === "llave" && m.ronda === 2); if (f) return gana(t, f); if (!t.partidos.every(m => m.sets)) return null;
  return tabla(t, t.forma === "liga" ? [...new Set(t.partidos.flatMap(m => [m.a.p, m.b.p]))] : t.zonas.A || [], t.partidos)[0]?.id || null;
}
/* si cambia un resultado que ya definió un cruce, lo que se jugó después con otra pareja no vale más */
export function limpia(t, antes) { for (const m of t.partidos) if (m.fase === "llave" && m.sets && (antes[m.id]?.[0] !== quien(t, m.a) || antes[m.id]?.[1] !== quien(t, m.b))) m.sets = null; }
export const lados = t => Object.fromEntries(t.partidos.map(m => [m.id, [quien(t, m.a), quien(t, m.b)]]));

/* ---------- cómo se ven, igual en la web y en el panel ---------- */
export function rotulo(s, t, l) { const id = quien(t, l); if (id) return esc(duo(s.inscriptos.find(i => i.id === id && i.est === "si"))); if (l?.z) return `${l.pos}° de la zona ${l.z}`; const m = t.partidos.find(x => x.id === l?.g); return m ? `Ganador de ${{ 4: "semifinal", 8: "cuartos", 16: "octavos" }[m.ronda] || "la ronda"} ${t.partidos.filter(x => x.fase === "llave" && x.ronda === m.ronda).indexOf(m) + 1}` : "A definir"; }
const cuando = m => m.k ? `${D3[fecha(m.k).getDay()]} ${+m.k.slice(8)}/${+m.k.slice(5, 7)}<b class="h">${hora(m.m)}</b>` : "Sin<br>horario";
/* un partido como el marcador de la tele: dos renglones, un número por set */
export function marcador(s, t, m, toca) {
  const w = gana(t, m), L = [m.a, m.b].map((l, i) => { const id = quien(t, l); return `<span class="p${w && id === w ? " w" : ""}${id ? "" : " g"}">${rotulo(s, t, l)}</span>${(m.sets || []).map(z => `<span class="s h${z[i] > z[1 - i] ? " w" : ""}">${z[i]}</span>`).join("")}`; });
  const c = `<span class="c num">${m.sets ? "Jugado" : cuando(m)}</span><span class="mk" style="--n:${m.sets?.length || 0}">${L.join("")}</span>`;
  return toca ? `<li><button class="pa to" data-partido="${m.id}">${c}${!m.sets && quien(t, m.a) && quien(t, m.b) ? `<span class="vb">Cargar</span>` : `<svg class="ico" aria-hidden="true"><use href="#i-ir"/></svg>`}</button></li>` : `<li><div class="pa">${c}</div></li>`;
}
export function vePartidos(s, t, toca) { const g = new Map(); for (const m of t.partidos) { const k = ronda(m); g.set(k, [...(g.get(k) || []), m]); } return [...g].map(([k, l]) => `<h3 class="ro">${k}</h3><ul class="pas">${l.map(m => marcador(s, t, m, toca)).join("")}</ul>`).join(""); }
export function veTablas(s, t) {
  const T = (tit, ids, ms, pasan) => `<table class="pos num"><thead><tr><th scope="col">${tit}</th><th scope="col"><abbr title="Partidos jugados">PJ</abbr></th><th scope="col"><abbr title="Partidos ganados">PG</abbr></th><th scope="col">Sets</th><th scope="col">Games</th></tr></thead><tbody>${tabla(t, ids, ms).map((r, i) => `<tr${i < pasan ? ' class="pasa"' : ""}><th scope="row">${esc(duo(s.inscriptos.find(x => x.id === r.id && x.est === "si")))}</th><td>${r.pj}</td><td><b>${r.pg}</b></td><td>${r.ds > 0 ? "+" : ""}${r.ds}</td><td>${r.dg > 0 ? "+" : ""}${r.dg}</td></tr>`).join("")}</tbody></table>`;
  if (t.forma === "liga") return T("Pareja", [...new Set(t.partidos.flatMap(m => [m.a.p, m.b.p]))], t.partidos, 0);
  if (t.forma === "llave") return "";
  return Object.entries(t.zonas).map(([z, ids]) => T(`Zona ${z}`, ids, deZona(t, z), t.pasan)).join("") + `<p class="chico">Pasan ${t.pasan === 1 ? "el primero" : "los dos primeros"} de cada zona. Si empatan, define la diferencia de sets y después la de games.</p>`;
}
