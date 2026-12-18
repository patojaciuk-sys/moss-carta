// Carta base de MOSS. Los precios y el stock se pueden cambiar desde el panel (se guardan en el servidor).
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
    ["Moss simple", 8500, "Infusión + 2 medialunas o 2 criollos + soda + jugo"],
    ["Moss clásico", 10000, "Infusión + 2 tostadas de pan + mermelada + queso crema + jugo chico"],
    ["Moss café y torta", 14000, "Café o infusión + porción de torta"],
    ["Moss mafalda", 9000, "Infusión + 2 medialunas de jamón y queso"],
    ["Moss completo", 14500, "Infusión + 2 tostadas grandes de pan + jamón cocido + queso feta + mermeladas + queso crema + jugo + soda"],
    ["Moss tostado", 12000, "Infusión + tostado de jamón y queso con papas copetín (4 mitades)"],
    ["Moss al paso", 4000, "Café + 1 medialuna o 2 criollitos"]] },
  { id: "sin-alcohol", name: "Bebidas sin alcohol", icon: "bottle", hue: "#1f6f8b", items: [
    ["Agua", 3500], ["Agua c/gas", 3500], ["Agua saborizada", 3000], ["Coca-Cola 500 ml", 3500], ["Coca-Cola Zero", 4000],
    ["Fanta 500 ml", 4000], ["Sprite 500 ml", 4000], ["Baggio", 2500], ["Levité pomelo 500 ml", 3500], ["Levité manzana 500 ml", 3500],
    ["Full Sport Fresh Blue 500 ml", 3000], ["Villavicencio 1,5 L", 4500], ["Coca-Cola PET 2,25 L", 9500], ["Sprite PET 1,5 L", 6500],
    ["Schweppes pomelo 1,5 L", 6500], ["Schweppes tónica 1,5 L", 6500], ["Fanta 1,5 L", 6500], ["Coca-Cola vidrio 1,25 L", 7000],
    ["Jugo de naranja mediano", 4000, "Exprimido"]] },
  { id: "limonadas", name: "Limonadas", icon: "lemon", hue: "#7f9a1c", items: [
    ["Limonada clásica individual", 4000], ["Limonada menta y jengibre (jarra)", 6000, "Para compartir"]] },
  { id: "tragos", name: "Moss night", sub: "Bebidas con alcohol", icon: "cocktail", hue: "#b4442e", items: [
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
  { id: "para-dos", name: "Moss para dos", icon: "pizza", hue: "#c0392b", items: [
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

window.mossSlug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Construye la carta final mezclando la base con los cambios guardados en el servidor
window.mossBuildMenu = function (over) {
  over = over || {};
  const ov = over.items || {};
  const featured = over.featured || window.MOSS_FEATURED;
  const cats = window.MOSS_CATS.map(c => ({ ...c, items: [] }));
  const byId = {};
  window.MOSS_CATS.forEach((c, ci) => c.items.forEach(([name, price, desc]) => {
    const id = window.mossSlug(name);
    const o = ov[id] || {};
    if (o.deleted) return;
    const it = { id, name: o.name || name, price: o.price ?? price, desc: o.desc ?? desc ?? "", cat: c.id, stock: o.stock !== false };
    cats[ci].items.push(it); byId[id] = it;
  }));
  // productos agregados desde el panel
  Object.entries(ov).forEach(([id, o]) => {
    if (byId[id] || o.deleted || !o.added) return;
    const c = cats.find(x => x.id === o.cat) || cats[0];
    const it = { id, name: o.name, price: o.price, desc: o.desc || "", cat: c.id, stock: o.stock !== false };
    c.items.push(it); byId[id] = it;
  });
  return { cats, byId, featured: featured.filter(id => byId[id]) };
};

window.mossMoney = n => "$\u00a0" + Math.round(n || 0).toLocaleString("es-AR");
window.mossEsc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
