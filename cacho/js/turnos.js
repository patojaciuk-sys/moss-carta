/* Lógica compartida entre la web y el panel. Hoy guarda en el dispositivo (demo);
   para pasar a producción se reemplazan leer() y guardar() por la base de datos. */
const Cacho = (() => {
  const OFICIAL = false;                       // true recién cuando Cacho apruebe la web
  const TEL = "5493472439576";
  const KEY = "cacho_v4";
  const PASO = 30;
  /* Horario real, tomado de su web actual (dic 2026): de lunes a viernes corta de 12 a 14, los sábados
     de 11:30 a 14 y los miércoles tampoco da el turno de las 16. "ult" es el último turno del día. */
  const dia = (...c) => ({ on: true, ini: 540, ult: 1320, cortes: c });
  const HORARIO = { 0: { on: false, ini: 540, ult: 1320, cortes: [] }, 1: dia([720, 840]), 2: dia([720, 840]), 3: dia([720, 840], [960, 990]), 4: dia([720, 840]), 5: dia([720, 840]), 6: dia([690, 840]) };
  const FERIADO = ["12-24", "12-25", "12-31", "01-01"];   // días que hoy tiene cerrados
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const DIAS3 = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const BASE = { corte: 15000, barba2: 16000, escolar: 14000, barba: 7000, fijo: 13000 };
  const SERV = [
    { id: "corte", n: "Corte" },
    { id: "barba2", n: "Corte y barba" },
    { id: "escolar", n: "Corte escolar", d: "Secundaria" },
    { id: "barba", n: "Barba" },
  ];
  const CORTES = { burst: "Burst fade", buzz: "Buzz cut", mid: "Mid fade", mullet: "Mullet", modern: "Modern mullet", text: "Texturizado" };

  const vacio = () => ({ turnos: [], fijos: [], precios: {}, cerrados: [], libres: [], cobrados: {}, ejemplo: true, horario: {} });
  function leer() { try { return Object.assign(vacio(), JSON.parse(localStorage.getItem(KEY))); } catch (e) { return vacio(); } }
  function guardar(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function cambiar(fn) { const s = leer(); fn(s); guardar(s); return s; }

  const dosd = n => String(n).padStart(2, "0");
  const hora = m => Math.floor(m / 60) + ":" + dosd(m % 60);
  const clave = d => d.getFullYear() + "-" + dosd(d.getMonth() + 1) + "-" + dosd(d.getDate());
  const fecha = k => { const [y, m, d] = k.split("-"); return new Date(+y, m - 1, +d); };
  const mas = (k, n) => { const d = fecha(k); d.setDate(d.getDate() + n); return clave(d); };
  const hoy = () => clave(new Date());
  const pesos = n => "$" + Math.round(n).toLocaleString("es-AR");
  const precio = id => leer().precios[id] ?? BASE[id];
  const servicio = id => id === "fijo" ? { id: "fijo", n: "Corte, cliente fijo" } : SERV.find(s => s.id === id) || SERV[0];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function nombreDia(k, corto) {
    const h = hoy(); if (k === h) return "Hoy"; if (k === mas(h, 1)) return "Mañana";
    const d = fecha(k); return corto ? DIAS3[d.getDay()] + " " + d.getDate() : cap(DIAS[d.getDay()]) + " " + d.getDate();
  }

  /* ---------- horario de trabajo ---------- */
  const horario = (dow, s = leer()) => (s.horario || {})[dow] || HORARIO[dow];
  function lugares(dow, s = leer()) {
    const h = horario(dow, s), out = []; if (!h.on) return out;
    for (let m = h.ini; m <= h.ult; m += PASO) if (!h.cortes.some(([a, b]) => m >= a && m < b)) out.push(m);
    return out;
  }
  const hr = m => m % 60 ? hora(m) : String(m / 60);
  /* "de 9 a 12 y de 14 a 22": los cortes de menos de una hora no se cuentan */
  function tramos(h) {
    let a = h.ini; const t = [];
    h.cortes.filter(([x, y]) => y - x >= 60).sort((p, q) => p[0] - q[0]).forEach(([x, y]) => { if (x > a) t.push([a, x]); a = Math.max(a, y); });
    if (h.ult > a) t.push([a, h.ult]); return t;
  }
  function textoHorario(s = leer()) {
    const g = []; [1, 2, 3, 4, 5, 6, 0].forEach(d => { const h = horario(d, s); if (!h.on) return; const t = tramos(h).map(([a, b]) => `de ${hr(a)} a ${hr(b)}`).join(" y "), u = g[g.length - 1]; u && u.t === t ? u.d.push(d) : g.push({ t, d: [d] }); });
    return g.map(({ t, d }) => `${cap(d.length === 1 ? DIAS[d[0]] + (d[0] % 6 ? "" : "s") : d.length === 2 ? DIAS[d[0]] + " y " + DIAS[d[1]] : DIAS[d[0]] + " a " + DIAS[d[d.length - 1]])} ${t}.`).join(" ");
  }
  /* cómo está ahora: abierto, en el corte del mediodía o cerrado */
  function ahora() {
    const s = leer(), n = new Date(), m = n.getHours() * 60 + n.getMinutes(), k = hoy(), h = horario(n.getDay(), s);
    if (!cierra(k, s)) { const t = tramos(h); for (const [a, b] of t) { if (m < a) return { ab: false, k, m: a }; if (m < b) return { ab: true, m: b }; } }
    for (let i = 1; i < 40; i++) { const x = mas(k, i); if (!cierra(x, s)) return { ab: false, k: x, m: horario(fecha(x).getDay(), s).ini }; }
    return { ab: false };
  }

  /* Agenda de ejemplo: siempre igual para un mismo día, así la web y el panel coinciden */
  const GENTE = ["Tomás R.", "Lautaro G.", "Bruno M.", "Facu P.", "Santi L.", "Joaquín V.", "Mateo F.", "Nico B.", "Ramiro C.", "Agus D.", "Valentín S.", "Ian T.", "Gino A.", "Franco O.", "Lucas N.", "Benja Q.", "Thiago E.", "Ezequiel H."];
  function azar(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function ejemplos(k, s) {
    if (!s.ejemplo || feriado(k, s)) return [];
    const out = [], lejos = Math.max(0, (fecha(k) - fecha(hoy())) / 864e5);
    for (const m of lugares(fecha(k).getDay(), s)) {
      const pico = m >= 1080 ? .84 : m >= 960 ? .7 : m < 660 ? .42 : .55;
      if (azar(k + "|" + m) < pico - Math.min(lejos, 14) * .028) {
        const r = azar(k + "s" + m);
        out.push({ id: "ej" + k + m, k, m, nombre: GENTE[Math.floor(azar(m + "n" + k) * GENTE.length)], serv: r < .5 ? "corte" : r < .72 ? "barba2" : r < .84 ? "fijo" : r < .94 ? "escolar" : "barba", ej: true });
      }
    }
    return out.filter(t => !s.libres.includes(t.id));
  }
  function delDia(k, s = leer()) {
    const dow = fecha(k).getDay();
    const fijos = s.fijos.filter(f => f.dow === dow && k >= f.desde && !(f.saltos || []).includes(k)).map(f => ({ id: f.id + "@" + k, k, m: f.m, nombre: f.nombre, tel: f.tel, serv: "fijo", fijo: f.id, cumple: f.cumple === fecha(k).getMonth() + 1 }));
    const reales = s.turnos.filter(t => t.k === k).concat(fijos), usados = new Set(reales.map(t => t.m));
    return reales.concat(ejemplos(k, s).filter(t => !usados.has(t.m))).sort((a, b) => a.m - b.m);
  }
  const feriado = (k, s) => FERIADO.includes(k.slice(5)) && !(s.abiertos || []).includes(k);
  const cierra = (k, s = leer()) => !lugares(fecha(k).getDay(), s).length || feriado(k, s) || s.cerrados.includes(k);
  function libres(k, s = leer()) {
    if (cierra(k, s) || k < hoy()) return [];
    const n = new Date(), min = k === hoy() ? n.getHours() * 60 + n.getMinutes() + 15 : 0;
    const oc = new Set(delDia(k, s).map(t => t.m));
    return lugares(fecha(k).getDay(), s).filter(m => m >= min && !oc.has(m));
  }
  function proximos(n) {
    const s = leer(), out = [], h = hoy();
    for (let i = 0; i < 21 && out.length < n; i++) {
      const k = mas(h, i), l = libres(k, s); if (!l.length) continue;
      const cupo = Math.min(l.length, n - out.length, i === 0 ? 2 : n);
      // repartidos en el día, no los tres primeros pegados
      for (let j = 0; j < cupo; j++) out.push({ k, m: l[Math.floor(j * l.length / cupo)] });
    }
    return out;
  }
  /* un horario sirve como fijo si está libre las próximas 4 semanas */
  function libresFijo(dow) {
    const s = leer(); let k = hoy(); while (fecha(k).getDay() !== dow || k === hoy()) k = mas(k, 1);
    const sem = [0, 7, 14, 21].map(d => mas(k, d)), out = [];
    for (const m of lugares(dow, s)) {
      const choca = sem.some(x => (cierra(x, s) && !FERIADO.includes(x.slice(5))) || delDia(x, s).some(t => t.m === m && !(t.ej && azar(dow + "f" + m) > .5)));
      if (!choca) out.push(m);
    }
    return { desde: k, horas: out };
  }
  const codigo = p => p + "-" + Array.from({ length: 5 }, () => "ACDEFGHJKLMNPRTUVWXY34679"[Math.floor(Math.random() * 25)]).join("");
  function reservar(t) {
    if (!libres(t.k).includes(t.m)) return null;
    const r = { id: codigo("CB"), at: Date.now(), ...t }; cambiar(s => s.turnos.push(r)); return r;
  }
  function pedirFijo(f) {
    const l = libresFijo(f.dow); if (!l.horas.includes(f.m)) return null;
    const r = { id: codigo("FJ"), at: Date.now(), desde: l.desde, ...f };
    cambiar(s => { s.fijos.push(r); for (let i = 0; i < 26; i++) s.libres.push("ej" + mas(l.desde, i * 7) + f.m); });
    return r;
  }
  function cancelar(id) {
    let q = null;
    cambiar(s => {
      const i = s.turnos.findIndex(t => t.id === id); if (i > -1) { q = s.turnos.splice(i, 1)[0]; return; }
      const j = s.fijos.findIndex(f => f.id === id); if (j > -1) q = s.fijos.splice(j, 1)[0];
    });
    return q;
  }
  const soloNum = t => String(t).replace(/\D/g, "");
  /* 3472 15 123456, 03472..., +54 9 3472... => formato que entiende WhatsApp */
  function telWa(t) {
    let n = soloNum(t).replace(/^00/, ""); if (n.startsWith("54")) n = n.slice(2); if (n.startsWith("9") && n.length === 11) n = n.slice(1); n = n.replace(/^0/, "");
    if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d{6,8})$/, (x, a, b) => a.length + b.length === 10 ? a + b : x);
    return n.length === 10 ? "549" + n : null;
  }
  const waLink = (tel, txt) => "https://wa.me/" + tel + (txt ? "?text=" + encodeURIComponent(txt) : "");
  function oir(fn) { addEventListener("storage", e => { if (e.key === KEY || e.key === null) fn(); }); }
  return { OFICIAL, TEL, DIAS, DIAS3, MESES, SERV, CORTES, BASE, leer, guardar, cambiar, hora, clave, fecha, mas, hoy, pesos, precio, servicio, esc, cap, nombreDia, delDia, cierra, libres, libresFijo, proximos, reservar, pedirFijo, cancelar, codigo, soloNum, telWa, waLink, oir, HORARIO, horario, lugares, textoHorario, tramos, ahora, PASO };
})();
