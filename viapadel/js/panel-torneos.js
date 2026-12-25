/* Torneos en el panel: crearlos, aceptar parejas, sortear, poner horarios y cargar resultados. */
import * as L from "./logica.js?v=4";
import * as D from "./datos.js?v=4";
import * as T from "./torneos.js?v=4";
import { $, $$, ico, hoja, abre, cierra, aviso, cabeza, formu, sg } from "./comun.js?v=4";
const { esc, pesos, hora, hoy, mas, diaLargo, CLUB } = L; let X = {}, sub = "";
export const arma = x => { X = x; };
const tor = (s, id) => s.torneos.find(t => t.id === id), num = v => +String(v).replace(/[^\d]/g, "") || 0;
/* al volver a entrar a un torneo muestra lo que más se usa según cómo viene */
export const entra = () => { sub = ""; };

/* ---------- pantallas ---------- */
export function lista(s) {
  const l = D.torneos(s);
  return `<button class="bt az" data-t="nuevo">${ico("mas")}Nuevo torneo</button>${l.length ? `<ul class="ren tl">${l.map(t => {
    const n = T.nuevas(s, t.id).length, q = T.parejas(s, t.id).length, j = t.partidos.filter(m => m.sets).length, c = T.campeon(t);
    return `<li><button class="f tf" data-ir="torneos/${esc(t.id)}"><span class="cu"><b class="h">${+t.k.slice(8)}</b>${L.MESES[+t.k.slice(5, 7) - 1].slice(0, 3)}</span><span><b>${esc(t.n)}</b><small>${esc(t.cat)}</small><small>${T.ESTADOS[t.est]}. ${t.partidos.length ? c ? `Ganaron ${esc(T.duo(s.inscriptos.find(i => i.id === c)))}` : `${j} de ${t.partidos.length} partidos jugados` : `${q} de ${t.cupo} parejas`}${t.publico ? "" : ". No se ve en la web"}</small></span><span class="fi">${n ? `<b class="glo num" title="Inscripciones nuevas">${n}</b>` : ""}${ico("ir")}</span></button></li>`;
  }).join("")}</ul>` : `<p class="vacio">Todavía no hay torneos. Creá uno y las parejas se anotan solas desde la web.</p>`}`;
}
export function detalle(s, id) {
  const t = tor(s, id); if (!t) return `<p class="vacio">Ese torneo ya no está.</p><button class="bt" data-ir="torneos">Ver los torneos</button>`;
  const nu = T.nuevas(s, id), pa = T.parejas(s, id), hay = t.partidos.length; sub ||= nu.length || !hay ? "parejas" : "partidos"; const c = T.campeon(t);
  return `<div class="tcab"><div><h2>${esc(t.n)}</h2><p class="g">${[esc(t.cat), diaLargo(t.k), t.precio ? pesos(t.precio) + " la pareja" : ""].filter(Boolean).join(". ")}</p><p class="g">${T.FORMAS[t.forma]}. ${t.publico ? "Se ve en la web" : "No se ve en la web"}</p></div><button class="wa" data-t="editar" data-id="${esc(id)}">Editar</button></div>
${sgv("est", [["inscripcion", "Inscripción"], ["juego", "En juego"], ["fin", "Terminado"]], t.est, "Cómo está el torneo", id)}
<div class="sol" role="tablist">${[["parejas", `Parejas${nu.length ? ` <b class="glo num">${nu.length}</b>` : ""}`], ["partidos", "Partidos"], ["tabla", t.forma === "llave" ? "Llave" : "Tabla"]].map(([k, n]) => `<button role="tab" aria-selected="${sub === k}" data-t="sub" data-v="${k}">${n}</button>`).join("")}</div>
${c && sub !== "parejas" ? `<p class="camp">${ico("copa")}<span>Ganaron <b>${esc(T.duo(s.inscriptos.find(i => i.id === c)))}</b></span></p>` : ""}
${sub === "parejas" ? parejasV(s, t, nu, pa) : sub === "partidos" ? partidosV(s, t, pa) : tablaV(s, t)}`;
}
const sgv = (n, l, v, r, id) => `<div class="sg" role="radiogroup" aria-label="${r}" data-n="${n}">${l.map(([a, x]) => `<button type="button" role="radio" aria-checked="${a === v}" data-t="est" data-id="${esc(id)}" data-v="${a}">${x}</button>`).join("")}</div>`;
function parejasV(s, t, nu, pa) {
  const q = pa.filter(i => i.pago).length;
  return `${nu.length ? `<h2 class="t">Se quieren anotar</h2>${nu.map(i => `<article class="ped"><header><h3>${esc(T.duo(i))}</h3></header><p class="chico">${i.tel ? `WhatsApp ${esc(i.tel)}` : i.ej ? "Pareja de ejemplo" : "Sin teléfono"}</p><div class="acc3"><button class="bt" data-t="acepta" data-id="${esc(i.id)}">Aceptar</button><button class="bt li rj" data-t="rechaza" data-id="${esc(i.id)}">Rechazar</button></div></article>`).join("")}` : ""}
<h2 class="t">${pa.length} de ${t.cupo} parejas${t.precio ? `<small>${q === pa.length && q ? "Pagaron todas" : `${q} ${q === 1 ? "pagó" : "pagaron"}`}</small>` : ""}</h2>
${pa.length ? `<ul class="ren">${pa.map(i => `<li><button class="f sinh" data-t="pareja" data-id="${esc(i.id)}"><span><b>${esc(T.duo(i))}</b>${zona(t, i.id)}</span><span class="fi"><span class="d${i.pago || !t.precio ? "" : " deu"}"><small>${!t.precio ? "" : i.pago ? "Pagó" : "Falta pagar"}</small></span>${ico("ir")}</span></button></li>`).join("")}</ul>` : `<p class="vacio">Todavía no hay ninguna. Se anotan desde la web o las agregás vos.</p>`}
<div class="pie"><button class="bt li" data-t="suma" data-id="${esc(t.id)}">${ico("mas")}Agregar una pareja</button>${!t.partidos.length && pa.length > 1 ? `<button class="bt az" data-t="sub" data-v="partidos">Armar los partidos</button>` : ""}</div>`;
}
const zona = (t, id) => { const z = Object.entries(t.zonas).find(([, l]) => l.includes(id)); return z ? `<small>Zona ${z[0]}</small>` : ""; };
function partidosV(s, t, pa) {
  if (!t.partidos.length) return `<div class="cerrado"><h2>Sortear y armar los partidos</h2><p>${pa.length < 2 ? "Hacen falta al menos dos parejas aceptadas." : t.forma === "zonas" ? `Hay ${pa.length} parejas: quedan en ${Math.max(1, Math.floor(pa.length / t.porZona))} ${Math.floor(pa.length / t.porZona) > 1 ? "zonas" : "zona"} y después se cruzan.` : `Hay ${pa.length} parejas. ${T.FORMAS[t.forma]}.`}</p><button class="bt az" data-t="sortea" data-id="${esc(t.id)}"${pa.length < 2 ? " disabled" : ""}>Sortear</button></div>`;
  const j = t.partidos.filter(m => m.sets).length, sin = t.partidos.filter(m => !m.k && !m.sets).length;
  return `<p class="sub">${j} de ${t.partidos.length} jugados. Tocá uno para cargar el resultado o cambiarle el horario.</p>${sin ? `<div class="pie"><button class="bt az" data-t="horarios" data-id="${esc(t.id)}">Poner los horarios que faltan (${sin})</button></div>` : ""}${T.vePartidos(s, t, 1)}<div class="pie"><button class="ln rojo" data-t="sortea" data-id="${esc(t.id)}">Sortear de nuevo</button></div>`;
}
function tablaV(s, t) { return !t.partidos.length ? `<p class="vacio">La tabla aparece cuando armás los partidos.</p>` : T.veTablas(s, t) + (t.forma === "liga" ? "" : T.vePartidos(s, { ...t, partidos: t.partidos.filter(m => m.fase === "llave") }, 1).replace(/^$/, "")); }

/* ---------- crear y editar ---------- */
function hEditar(t) {
  const v = t || { n: "", cat: "", k: mas(hoy(), 14), forma: "zonas", porZona: 3, pasan: 2, cupo: 12, precio: "", premios: "", nota: "", publico: true }, sel = (n, l, x) => `<select name="${n}">${l.map(([a, b]) => `<option value="${a}"${String(a) === String(x) ? " selected" : ""}>${b}</option>`).join("")}</select>`;
  abre(`<div class="hoja">${cabeza(t ? "Editar el torneo" : "Nuevo torneo", t ? "" : "Después podés cambiar todo.")}<form class="hoja" style="padding:0"><label class="cp">Nombre<input name="nombre" autocomplete="off" maxlength="40" value="${esc(v.n)}" placeholder="Torneo de verano"></label><div class="dos"><label class="cp">Categoría<input name="cat" autocomplete="off" maxlength="30" value="${esc(v.cat)}" placeholder="7ma caballeros"></label><label class="cp">Empieza<input name="k" type="date" value="${v.k}"></label></div><div class="dos"><label class="cp">Lugares<input name="cupo" inputmode="numeric" autocomplete="off" maxlength="2" value="${v.cupo}"></label><label class="cp">Precio por pareja<input name="precio" inputmode="numeric" autocomplete="off" maxlength="9" value="${v.precio || ""}" placeholder="30000"></label></div>
<label class="cp">Cómo se juega${sel("forma", Object.entries(T.FORMAS), v.forma)}</label><div class="dos" id="zz"${v.forma === "zonas" ? "" : " hidden"}><label class="cp">Parejas por zona${sel("porZona", [[3, "3"], [4, "4"]], v.porZona)}</label><label class="cp">Pasan por zona${sel("pasan", [[1, "Una"], [2, "Dos"]], v.pasan)}</label></div>
<label class="cp">Premios, si querés contarlos<input name="premios" autocomplete="off" maxlength="80" value="${esc(v.premios)}"></label><label class="cp">Aclaraciones, si hacen falta<input name="nota" autocomplete="off" maxlength="140" value="${esc(v.nota)}" placeholder="Se juega sábado y domingo"></label><label class="marca2"><input type="checkbox" name="publico"${v.publico ? " checked" : ""}>Mostrarlo en la web</label>${t?.partidos.length ? `<p class="chico">Si cambiás cómo se juega, después hay que sortear de nuevo.</p>` : ""}<button class="bt az">${t ? "Guardar" : "Crear el torneo"}</button></form>${t ? `<button class="ln rojo" data-t="borra" data-id="${esc(t.id)}">Borrar el torneo</button>` : ""}</div>`);
  const f = $("form", hoja); f.elements.forma.onchange = () => $("#zz").hidden = f.elements.forma.value !== "zonas";
  formu(f, async () => {
    const e = f.elements, cupo = num(e.cupo.value), d = { n: e.nombre.value.trim(), cat: e.cat.value.trim(), k: e.k.value || hoy(), cupo, precio: num(e.precio.value), forma: e.forma.value, porZona: +e.porZona.value, pasan: +e.pasan.value, premios: e.premios.value.trim(), nota: e.nota.value.trim(), publico: e.publico.checked };
    if (cupo < 2 || cupo > 64) { e.cupo.focus(); throw new Error("Los lugares van de 2 a 64"); }
    const id = D.cambia(q => { if (t) { const o = tor(q, t.id); if (!o) return null; if (o.k !== d.k) delete o.dias; Object.assign(o, d); q.inscriptos.forEach(i => { if (i.torneo === t.id) i.nt = d.n; }); return t.id; } const n = { id: L.codigo("TO"), est: "inscripcion", zonas: {}, partidos: [], creado: Date.now(), ...d }; q.torneos.push(n); return n.id; });
    await cierra(); if (t) X.pinta(); else { sub = "parejas"; X.ir("torneos/" + id); } aviso(t ? "Guardado" : d.publico ? "Creado. Ya se pueden anotar desde la web" : "Torneo creado");
  });
}
function hSuma(id) {
  const t = tor(D.leer(), id); abre(`<div class="hoja">${cabeza("Agregar una pareja", esc(t.n))}<form class="hoja" style="padding:0"><div class="dos"><label class="cp">Jugador<input name="nombre" autocomplete="off" autocapitalize="words" maxlength="30"></label><label class="cp">Compañero<input name="otro" autocomplete="off" autocapitalize="words" maxlength="30"></label></div><label class="cp">WhatsApp, si lo tenés<input name="tel" type="tel" inputmode="tel" data-opcional="1" autocomplete="off" maxlength="22"></label><button class="bt az">Agregar</button></form></div>`);
  formu($("form", hoja), async f => { const e = f.elements; D.cambia(q => { if (T.lugar(q, tor(q, id)) < 1) throw new Error("Ya no quedan lugares. Podés sumar más desde Editar."); q.inscriptos.push({ id: L.codigo("T"), torneo: id, nt: t.n, a: e.nombre.value.trim(), b: e.otro.value.trim(), tel: e.tel.value.trim(), est: "si", pago: null }); }); await cierra(); X.pinta(); aviso(t.partidos.length ? "Agregada. Para que juegue hay que sortear de nuevo" : "Pareja agregada"); });
}
function hPareja(id) {
  const s = D.leer(), i = s.inscriptos.find(z => z.id === id), t = i && tor(s, i.torneo); if (!t) return aviso("Esa pareja ya no está", 1);
  abre(`<div class="hoja">${cabeza(esc(T.duo(i)), esc(t.n))}${t.precio ? i.pago ? `<div class="cp">Pagaron ${pesos(i.pago.monto)}, ${X.pago(i.pago.como)}<button class="ln" data-t="paga" data-v="" data-id="${esc(id)}">Me equivoqué, falta pagar</button></div>` : `<div class="cp">Cobrar la inscripción, ${pesos(t.precio)}<div class="tres">${L.PAGOS.map(([k, n]) => `<button class="bt" data-t="paga" data-v="${k}" data-id="${esc(id)}">${n}</button>`).join("")}</div></div>` : ""}
${i.tel ? `<div class="dos">${X.waDe(i.tel, `Hola ${i.a}, te escribo de ${CLUB.nombre} por ${t.n}.`, "WhatsApp")}<a class="wa" href="tel:+${L.telWa(i.tel) || ""}">Llamar</a></div>` : `<p class="chico">${i.ej ? "Es una pareja de ejemplo, no tiene teléfono." : "No tiene teléfono cargado."}</p>`}
<form class="hoja" style="padding:0"><div class="dos"><label class="cp">Jugador<input name="nombre" autocomplete="off" maxlength="30" value="${esc(i.a)}"></label><label class="cp">Compañero<input name="otro" autocomplete="off" maxlength="30" value="${esc(i.b)}"></label></div><button class="bt li">Guardar los nombres</button></form><button class="ln rojo" data-t="baja" data-id="${esc(id)}">Sacarla del torneo</button></div>`);
  formu($("form", hoja), async f => { D.cambia(q => { const z = q.inscriptos.find(y => y.id === id); if (z) { z.a = f.elements.nombre.value.trim(); z.b = f.elements.otro.value.trim(); } }); await cierra(); X.pinta(); aviso("Guardado"); });
}

/* ---------- un partido: resultado como en el marcador, y día y hora ---------- */
function hPartido(tid, mid) {
  const s = D.leer(), t = tor(s, tid), m = t?.partidos.find(x => x.id === mid); if (!m) return; const A = T.quien(t, m.a), B = T.quien(t, m.b), v = m.sets || [], ra = T.rotulo(s, t, m.a), rb = T.rotulo(s, t, m.b), caja = (i, j) => `<input name="s${i}${j}" class="h" inputmode="numeric" autocomplete="off" maxlength="2" aria-label="Set ${i + 1}, ${j ? rb : ra}" value="${v[i]?.[j] ?? ""}">`;
  const ks = m.k || (t.k > hoy() ? t.k : hoy());
  abre(`<div class="hoja">${cabeza(T.ronda(m).replace("Semifinales", "Semifinal"), m.k ? `${diaLargo(m.k)}, ${hora(m.m)}` : "Todavía sin horario")}
${A && B ? `<form id="res" class="hoja" style="padding:0"><div class="tan"><span></span><span class="p">${ra}</span><span class="p">${rb}</span>${[0, 1, 2].map(i => `<span class="n">Set ${i + 1}</span>${caja(i, 0)}${caja(i, 1)}`).join("")}</div><button class="bt az">Guardar el resultado</button>${m.sets ? `<button type="button" class="ln" data-t="borrares" data-id="${mid}" data-tor="${esc(tid)}">Borrar el resultado</button>` : ""}</form>` : `<p>${ra} contra ${rb}.</p><p class="chico">El resultado se carga cuando se sepa quiénes juegan.</p>`}
<form id="cua" class="blo2"><div class="dos"><label class="cp">Día<input type="date" name="k" value="${ks}"></label><label class="cp">Hora<select name="m"></select></label></div><label class="marca2"><input type="checkbox" name="ocupa"${m.k && !m.ocupa ? "" : " checked"}>Ocupar la cancha en la agenda</label><button class="bt li">Guardar el horario</button></form></div>`);
  const c = $("#cua", hoja), pon = () => { const k = c.elements.k.value || hoy(), q = D.leer(), oc = L.delDia(k, q).filter(x => !(x.torneo === tid && x.partido === mid)), l = [...new Set([...L.lugares(q.ajustes), ...(m.k === k ? [m.m] : [])])].sort((a, b) => a - b), o = x => oc.some(y => L.pisa(y, x, q)), el = m.k === k ? m.m : l.find(x => !o(x)); c.elements.m.innerHTML = l.map(x => `<option value="${x}"${x === el ? " selected" : ""}${o(x) ? " disabled" : ""}>${hora(x)}${o(x) ? ", ocupada" : ""}</option>`).join(""); }; pon(); c.elements.k.onchange = pon;
  c.addEventListener("submit", async x => { x.preventDefault(); const k = c.elements.k.value, mm = c.elements.m.value; if (!k || mm === "") return aviso("Ese día no queda ninguna hora libre", 1); try { D.cambia(q => { const z = tor(q, tid).partidos.find(y => y.id === mid); delete z.d; Object.assign(z, { k, m: +mm, ocupa: c.elements.ocupa.checked, dura: q.ajustes.dura }); }); await cierra(); X.pinta(); aviso("Horario guardado"); } catch (er) { aviso(er.message, 1); } });
  const r = $("#res", hoja); if (!r) return; const cs = $$("input", r);
  /* al escribir un número salta solo al casillero que sigue, para cargar 6-4 6-3 de corrido */
  cs.forEach((i, n) => i.addEventListener("input", () => { i.value = i.value.replace(/\D/g, ""); if (i.value && (n < 4 && i.value !== "1" || i.value.length === 2)) cs[n + 1]?.focus(); }));
  r.addEventListener("submit", async x => {
    x.preventDefault(); const z = [0, 1, 2].map(i => [cs[i * 2].value, cs[i * 2 + 1].value]).filter(p => p[0] !== "" || p[1] !== ""); const err = !z.length ? "Escribí los games de cada set" : z.some(p => p[0] === "" || p[1] === "") ? "Falta un número en uno de los sets" : z.some(p => +p[0] === +p[1]) ? "Un set no puede terminar empatado" : ""; if (err) return aviso(err, 1);
    const st = z.map(p => p.map(Number)), [a, b] = T.sets({ sets: st }); if (a === b) return aviso("Van un set iguales: falta el tercero", 1); if (st.length === 3 && Math.abs(a - b) === 3) return aviso("Con dos sets ganados ya termina: borrá el tercero", 1);
    try { const g = D.cambia(q => { const w = tor(q, tid), an = T.lados(w), c0 = T.campeon(w); w.partidos.find(y => y.id === mid).sets = st; T.limpia(w, an); if (w.est === "inscripcion") w.est = "juego"; const c1 = T.campeon(w); if (c1 && !c0) w.est = "fin"; return c1 && c1 !== c0 ? T.duo(q.inscriptos.find(i => i.id === c1)) : ""; }); await cierra(); X.pinta(); aviso(g ? `Ganaron el torneo ${g}` : "Resultado guardado"); } catch (er) { aviso(er.message, 1); }
  });
}
function hHorarios(id) {
  const s = D.leer(), t = tor(s, id), l = L.lugares(s.ajustes), op = v => l.map(m => `<option value="${m}"${m === v ? " selected" : ""}>${hora(m)}</option>`).join("");
  abre(`<div class="hoja">${cabeza("Poner los horarios", "Uno atrás del otro, en las horas que la cancha está libre.")}<form class="hoja" style="padding:0"><label class="cp">Desde el día<input type="date" name="k" value="${t.k > hoy() ? t.k : hoy()}"></label><div class="dos"><label class="cp">Primer partido<select name="a">${op(l[0])}</select></label><label class="cp">Último partido<select name="b">${op(l.at(-1))}</select></label></div><div class="cp">Qué días${sg("fin", [["todos", "Todos"], ["finde", "Sábado y domingo"]], "todos", "Qué días se juega")}</div><button class="bt az">Poner los horarios</button></form></div>`);
  const f = $("form", hoja); f.addEventListener("submit", async x => {
    x.preventDefault(); const a = +f.elements.a.value, b = +f.elements.b.value, fin = $(".sg", f).dataset.v === "finde"; let k = f.elements.k.value || hoy(); if (k < hoy()) k = hoy(); if (b < a) return aviso("El último partido va después del primero", 1);
    try { const n = D.cambia(q => { const w = tor(q, id), sin = w.partidos.filter(m => !m.k && !m.sets); let n = 0; for (let i = 0; i < 90 && sin.length; i++, k = mas(k, 1)) { if (fin && L.fecha(k).getDay() % 6) continue; for (const h of L.libres(k, q).filter(h => h >= a && h <= b)) { const m = sin.shift(); if (!m) break; Object.assign(m, { k, m: h, ocupa: true, dura: q.ajustes.dura }); n++; } } return [n, sin.length]; }); await cierra(); X.pinta(); aviso(n[1] ? `Entraron ${n[0]} partidos. Faltan ${n[1]}` : `Listo, ${n[0]} partidos con horario`, n[1]); } catch (er) { aviso(er.message, 1); }
  });
}

/* ---------- toques ---------- */
const otra = (b, t) => { if (b.dataset.seguro) return false; b.dataset.seguro = 1; b.textContent = t; return true; };
export async function toca(b, d) {
  if (d.partido) { hPartido(X.id(), d.partido); return; }
  switch (d.t) {
    case "nuevo": return hEditar(null);
    case "editar": return hEditar(tor(D.leer(), d.id));
    case "sub": sub = d.v; return X.pinta();
    case "suma": return hSuma(d.id);
    case "pareja": return hPareja(d.id);
    case "horarios": return hHorarios(d.id);
    case "est": { const t = tor(D.leer(), d.id); if (t.est === d.v) return; D.cambia(q => { tor(q, d.id).est = d.v; }); X.pinta(); return aviso(d.v === "inscripcion" ? "Se pueden anotar desde la web" : d.v === "juego" ? "Se cerró la inscripción" : "Torneo terminado"); }
    case "acepta": case "rechaza": {
      const si = d.t === "acepta", r = D.cambia(q => { const i = q.inscriptos.find(z => z.id === d.id), t = tor(q, i.torneo); if (si && T.parejas(q, t.id).length >= t.cupo) throw new Error("Ya no quedan lugares. Podés sumar más desde Editar."); i.est = si ? "si" : "no"; return { i, t }; }); X.pinta();
      if (!r.i.tel) return aviso(si ? "Pareja aceptada" : "Inscripción rechazada");
      return X.avisar(si ? "Pareja aceptada" : "Inscripción rechazada", si ? "Contales que ya tienen lugar." : "Contales que no entraron.", [[T.duo(r.i), r.t.n, r.i.tel, si ? `Hola ${r.i.a}, ya están anotados con ${r.i.b} en ${r.t.n} de ${CLUB.nombre}. Empieza el ${diaLargo(r.t.k).toLowerCase()}.${r.t.precio ? ` La inscripción es de ${pesos(r.t.precio)} la pareja.` : ""}` : `Hola ${r.i.a}, te escribo de ${CLUB.nombre}. Esta vez no los pudimos sumar a ${r.t.n}. Les avisamos en el próximo.`]]);
    }
    case "paga": D.cambia(q => { const i = q.inscriptos.find(z => z.id === d.id); i.pago = d.v ? { como: d.v, k: hoy(), monto: tor(q, i.torneo).precio } : null; }); await cierra(); X.pinta(); return aviso(d.v ? "Cobrado y en la caja" : "Quedó sin pagar");
    case "baja": { const s = D.leer(), i = s.inscriptos.find(z => z.id === d.id), ju = tor(s, i.torneo).partidos.length; if (otra(b, ju ? "Ya tiene partidos. Tocá de nuevo para sacarla" : "Tocá de nuevo para sacarla")) return; D.cambia(q => { q.inscriptos = q.inscriptos.filter(z => z.id !== d.id); }); await cierra(); X.pinta(); return aviso(ju ? "Sacada. Sorteá de nuevo para acomodar los partidos" : "Pareja sacada"); }
    case "sortea": { const t = tor(D.leer(), d.id); if (t.partidos.length && otra(b, "Se borran horarios y resultados. Tocá de nuevo")) return; D.cambia(q => { const w = tor(q, d.id); Object.assign(w, T.armar(w, T.parejas(q, d.id).map(i => i.id))); if (w.est !== "juego") w.est = "juego"; }); X.pinta(1); return aviso("Partidos armados. Se cerró la inscripción"); }
    case "borrares": D.cambia(q => { const w = tor(q, d.tor), an = T.lados(w); w.partidos.find(y => y.id === d.id).sets = null; T.limpia(w, an); if (w.est === "fin") w.est = "juego"; }); await cierra(); X.pinta(); return aviso("Resultado borrado");
    case "borra": if (otra(b, "Se borra con sus parejas y partidos. Tocá de nuevo")) return; D.cambia(q => { q.torneos = q.torneos.filter(z => z.id !== d.id); q.inscriptos = q.inscriptos.filter(z => z.torneo !== d.id); }); await cierra(); X.ir("torneos"); return aviso("Torneo borrado");
  }
}
