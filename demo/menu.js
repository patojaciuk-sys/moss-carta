// Carta base de BRISA. Los precios y el stock se pueden cambiar desde el panel (se guardan en el servidor).
// Formato de cada producto: [nombre, precio, descripción opcional]
window.MOSS_CATS = [
  { id: "cafe", name: "Cafetería", icon: "cup", hue: "#7a4b2c", items: [
    ["Café chico", 2500], ["Cortado chico", 2500], ["Lágrima jarrito", 3000], ["Café jarrito", 3000],
    ["Doble café c/leche", 3500], ["Expresso", 2700], ["Café al paso", 2500]] },
  { id: "chocolate", name: "Chocolate", icon: "choco", hue: "#5a3423", items: [
    ["Chocolatada", 4000], ["Submarino", 4500, "Leche caliente con barra de chocolate para hundir"], ["Cappuccino", 4000]] },
  { id: "infusiones", name: "Infusiones", icon: "tea", hue: "#8a6a1f", items: [
    ["Té negro / rojo / limón / verde", 1800], ["Té con leche", 2000], ["Mate cocido", 1800], ["Mate cocido c/leche", 2000]] },
  { id: "desayunos", name: "Desayunos y meriendas", icon: "croissant", hue: "#b7782a", items: [
    ["Brisa simple", 8500, "Infusión + 2 medialunas o 2 criollos + soda + jugo"],
    ["Brisa clásico", 10000, "Infusión + 2 tostadas de pan + mermelada + queso crema + jugo chico"],
    ["Brisa café y torta", 14000, "Café o infusión + porción de torta"],
    ["Brisa mafalda", 9000, "Infusión + 2 medialunas de jamón y queso"],
    ["Brisa completo", 14500, "Infusión + 2 tostadas grandes de pan + jamón cocido + queso feta + mermeladas + queso crema + jugo + soda"],
    ["Brisa tostado", 12000, "Infusión + tostado de jamón y queso con papas copetín (4 mitades)"],
    ["Brisa al paso", 4000, "Café + 1 medialuna o 2 criollitos"]] },
  { id: "sin-alcohol", name: "Bebidas sin alcohol", icon: "bottle", hue: "#1f6f8b", items: [
    ["Agua", 3500], ["Agua c/gas", 3500], ["Agua saborizada", 3000], ["Coca-Cola 500 ml", 3500], ["Coca-Cola Zero", 4000],
    ["Fanta 500 ml", 4000], ["Sprite 500 ml", 4000], ["Baggio", 2500], ["Levité pomelo 500 ml", 3500], ["Levité manzana 500 ml", 3500],
    ["Full Sport Fresh Blue 500 ml", 3000], ["Villavicencio 1,5 L", 4500], ["Coca-Cola PET 2,25 L", 9500], ["Sprite PET 1,5 L", 6500],
    ["Schweppes pomelo 1,5 L", 6500], ["Schweppes tónica 1,5 L", 6500], ["Fanta 1,5 L", 6500], ["Coca-Cola vidrio 1,25 L", 7000],
    ["Jugo de naranja mediano", 4000, "Exprimido"]] },
  { id: "limonadas", name: "Limonadas", icon: "lemon", hue: "#7f9a1c", items: [
    ["Limonada clásica individual", 4000], ["Limonada menta y jengibre (jarra)", 6000, "Para compartir"]] },
  { id: "tragos", name: "Brisa night", sub: "Bebidas con alcohol", icon: "cocktail", hue: "#b4442e", items: [
    ["Aperol con naranja", 7000], ["Campari con naranja", 8000], ["Gancia c/soda", 6000], ["Gancia c/Sprite", 7000], ["Gancia med", 4000],
    ["Aperol c/soda", 6000], ["Aperol c/tónica", 7000], ["Campari c/jugo", 9000], ["Campari c/tónica", 8000], ["Cynar c/soda", 6000],
    ["Cynar c/tónica", 7000], ["Cynar c/pomelo", 7000], ["Amargo Obrero c/soda", 6000], ["Amargo Obrero c/tónica", 6000],
    ["Amargo Obrero c/pomelo", 6000], ["Fernet c/coca", 8500, "El clásico cordobés"]] },
  { id: "vinos", name: "Vinos", icon: "wine", hue: "#6e1f33", items: [
    ["Santa Julia Chenin Dulce 750 ml", 12000], ["Santa Julia Malbec", 10000], ["Las Perdices Malbec", 14500],
    ["Portillo Malbec", 13000], ["Benjamín Malbec", 13000]] },
  { id: "birras", name: "Birras", icon: "beer", hue: "#c58a12", items: [
    ["Imperial Stout lata 473 ml", 7000], ["Imperial Rubia lata 473 ml", 6000], ["Imperial IPA lata 473 ml", 6000],
    ["Heineken botella 330 ml", 7000], ["Miller 473 ml", 6000], ["Imperial Golden 1 L", 8000], ["Heineken retornable 1 L", 10500],
    ["Brahma lata 473 ml", 5000], ["Amstel Lager lata 473 ml", 6000]] },
  { id: "para-dos", name: "Brisa para dos", icon: "pizza", hue: "#c0392b", items: [
    ["Pizza especial + Imperial grande o 2 gaseosas", 25000, "Pizza especial con Imperial grande o 2 gaseosas de 500 ml"],
    ["Pizza muzza + Imperial grande o 2 gaseosas", 25000, "Pizza de muzzarella con Imperial grande o 2 gaseosas de 500 ml"],
    ["Pizza muzzarella", 21000], ["Pizza especial", 21000]] },
  { id: "snacks", name: "Snacks", icon: "bowl", hue: "#9a6b2f", items: [
    ["Platito de maní salado", 2500], ["Platito de maní saborizado", 3000], ["Papas de copetín acanaladas", 4000],
    ["Platito de aceitunas verdes", 5000], ["Platito de aceitunas negras", 5000]] },
  { id: "licuados", name: "Licuados", icon: "shake", hue: "#c2417a", items: [
    ["Licuado de frutilla", 7500], ["Licuado de banana", 7500], ["Licuado de durazno", 7500]] },
  { id: "sandwiches", name: "Sándwiches y calentitos", icon: "sandwich", hue: "#a0522d", items: [
    ["Sándwich de miga jamón y queso", 3500], ["Tostado jamón y queso", 11000], ["Mafaldas", 3000]] }
];

// Destacados por defecto (se cambian desde el panel)
window.MOSS_FEATURED = ["moss-completo", "submarino", "fernet-c-coca", "pizza-especial-imperial-grande-o-2-gaseosas", "licuado-de-frutilla", "moss-tostado"];
window.MOSS_TABLES = 9;
// Dónde se prepara cada categoría (se puede cambiar desde el panel)
window.MOSS_STATIONS = { cafe: "barra", chocolate: "barra", infusiones: "barra", "sin-alcohol": "barra", limonadas: "barra", tragos: "barra", vinos: "barra", birras: "barra", licuados: "barra", desayunos: "cocina", "para-dos": "cocina", snacks: "cocina", sandwiches: "cocina" };
// Sugerencias "combina bien con" por categoría
window.MOSS_PAIRS = { cafe: ["mafaldas", "sandwich-de-miga-jamon-y-queso"], chocolate: ["mafaldas", "sandwich-de-miga-jamon-y-queso"], infusiones: ["mafaldas", "sandwich-de-miga-jamon-y-queso"], desayunos: ["jugo-de-naranja-mediano", "agua"], tragos: ["papas-de-copetin-acanaladas", "platito-de-mani-salado"], birras: ["papas-de-copetin-acanaladas", "platito-de-aceitunas-verdes"], vinos: ["platito-de-aceitunas-negras", "papas-de-copetin-acanaladas"], "para-dos": ["imperial-golden-1-l", "coca-cola-pet-2-25-l"], snacks: ["fernet-c-coca", "imperial-rubia-lata-473-ml"], sandwiches: ["cafe-jarrito", "coca-cola-500-ml"], licuados: ["mafaldas", "tostado-jamon-y-queso"], "sin-alcohol": ["tostado-jamon-y-queso", "papas-de-copetin-acanaladas"], limonadas: ["tostado-jamon-y-queso", "mafaldas"] };
// Etiquetas que se pueden poner a un producto
window.MOSS_TAGS = { nuevo: ["Nuevo", "New"], recomendado: ["Recomendado", "Recommended"], picante: ["Picante", "Spicy"], "sin-tacc": ["Sin TACC", "Gluten free"], vegano: ["Vegano", "Vegan"], vegetariano: ["Vegetariano", "Vegetarian"] };
window.MOSS_DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

window.mossSlug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// minutos desde la medianoche de una hora "HH:MM"
const toMin = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(h || ""); return m ? +m[1] * 60 + +m[2] : null; };
// ¿el momento t cae dentro de [desde, hasta) en el día d? (soporta pasar la medianoche, ej. 18:00 a 00:30)
function inRange(days, from, to, t) {
  const d = new Date(t), mins = d.getHours() * 60 + d.getMinutes(), a = toMin(from), b = toMin(to), day = d.getDay(), prev = (day + 6) % 7;
  if (a == null || b == null) return false;
  if (a < b) return days.includes(day) && mins >= a && mins < b;
  return (days.includes(day) && mins >= a) || (days.includes(prev) && mins < b);
}
window.mossInRange = inRange;

// Promo activa para un producto en el momento t (la de mayor descuento)
window.mossPromo = function (it, over, t) {
  let best = null;
  (over.promos || []).forEach(p => {
    if (!p.on || !p.pct) return;
    const hits = (p.cats || []).includes(it.cat) || (p.items || []).includes(it.id);
    if (hits && inRange(p.days || [0, 1, 2, 3, 4, 5, 6], p.from || "00:00", p.to || "23:59", t) && (!best || p.pct > best.pct)) best = p;
  });
  return best;
};
const priceWith = (base, pct) => pct ? Math.round(base * (1 - pct / 100) / 50) * 50 : base;
window.mossPriceAt = (it, over, t) => { const p = window.mossPromo(it, over, t); return priceWith(it.price, p ? p.pct : 0); };

// Horarios de un día como lista de [desde, hasta] (se guardan como {a, b} porque el servidor no acepta listas dentro de listas)
window.mossRanges = (H, d) => ((H && H[d]) || []).map(r => Array.isArray(r) ? r : [r && r.a, r && r.b]).filter(r => r[0] && r[1]);
// ¿Está abierto? Devuelve { open, label }
window.mossOpen = function (info, t = Date.now()) {
  info = info || {};
  if (info.closed) return { open: false, label: info.closedMsg || "Cerrado por el momento" };
  const H = info.hours; if (!H) return { open: true, label: "" };
  const d = new Date(t), day = d.getDay();
  const ranges = dd => window.mossRanges(H, dd);
  for (const dd of [day, (day + 6) % 7]) for (const [a, b] of ranges(dd)) if (inRange([dd], a, b, t)) return { open: true, label: "Abierto · cierra " + b };
  for (let k = 0; k < 7; k++) { const dd = (day + k) % 7, mins = d.getHours() * 60 + d.getMinutes(); const next = ranges(dd).map(r => r[0]).filter(a => k > 0 || toMin(a) > mins).sort((x, y) => toMin(x) - toMin(y))[0]; if (next) return { open: false, label: "Cerrado · abre " + (k === 0 ? "hoy " : k === 1 ? "mañana " : window.MOSS_DAYS[dd].toLowerCase() + " ") + next }; }
  return { open: false, label: "Cerrado" };
};

// Construye la carta final mezclando la base con los cambios guardados en el servidor
window.mossBuildMenu = function (over, t = Date.now()) {
  over = over || {};
  const ov = over.items || {};
  const featured = over.featured || window.MOSS_FEATURED;
  const stations = { ...window.MOSS_STATIONS, ...(over.stations || {}) };
  const cats = window.MOSS_CATS.map(c => ({ ...c, station: stations[c.id] || "barra", items: [] }));
  const byId = {};
  const mk = (id, c, o, name, price, desc) => {
    const it = { id, name: o.name || name, base: o.price ?? price, price: o.price ?? price, desc: o.desc ?? desc ?? "", cat: c.id, tags: o.tags || [], qty: o.qty ?? null, stock: o.stock !== false && !(o.qty != null && o.qty <= 0) };
    const p = window.mossPromo(it, over, t); if (p) { it.promo = p.name || "Promo"; it.pct = p.pct; it.price = priceWith(it.base, p.pct); }
    return it;
  };
  window.MOSS_CATS.forEach((c, ci) => c.items.forEach(([name, price, desc]) => {
    const id = window.mossSlug(name), o = ov[id] || {};
    if (o.deleted) return;
    const it = mk(id, c, o, name, price, desc); cats[ci].items.push(it); byId[id] = it;
  }));
  Object.entries(ov).forEach(([id, o]) => {
    if (byId[id] || o.deleted || !o.added) return;
    const c = cats.find(x => x.id === o.cat) || cats[0];
    const it = mk(id, c, o, o.name, o.price, o.desc); c.items.push(it); byId[id] = it;
  });
  return { cats, byId, featured: featured.filter(id => byId[id]), info: over.info || {}, promos: (over.promos || []).filter(p => p.on), wait: over.wait || null };
};

window.mossMoney = n => "$\u00a0" + Math.round(n || 0).toLocaleString("es-AR");
window.mossEsc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
