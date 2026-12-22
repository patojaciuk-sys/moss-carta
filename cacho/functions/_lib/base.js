import { nuevasClaves } from "./push.js";
const TABLAS = [
  `CREATE TABLE IF NOT EXISTS config(clave TEXT PRIMARY KEY, valor TEXT)`,
  `CREATE TABLE IF NOT EXISTS turnos(id TEXT PRIMARY KEY, k TEXT NOT NULL, m INTEGER NOT NULL, nombre TEXT, tel TEXT, wa TEXT, serv TEXT, corte TEXT, bloq INTEGER DEFAULT 0, estado TEXT DEFAULT 'ok', cuenta TEXT, creado INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS un_turno_por_hora ON turnos(k, m) WHERE estado = 'ok'`,
  `CREATE INDEX IF NOT EXISTS turnos_wa ON turnos(wa)`,
  `CREATE TABLE IF NOT EXISTS fijos(id TEXT PRIMARY KEY, dow INTEGER, m INTEGER, nombre TEXT, tel TEXT, wa TEXT, cumple INTEGER, desde TEXT, saltos TEXT DEFAULT '[]', activo INTEGER DEFAULT 1, cuenta TEXT, creado INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS un_fijo_por_lugar ON fijos(dow, m) WHERE activo = 1`,
  /* por turno (o por fecha de un fijo, "FJ-XXXXXX@2026-12-29"): recordatorio mandado, si confirmó y si ya opinó */
  `CREATE TABLE IF NOT EXISTS avisos(id TEXT PRIMARY KEY, k TEXT, rec TEXT, conf INTEGER DEFAULT 0, opi INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS cobrados(id TEXT PRIMARY KEY, k TEXT, f TEXT, p INTEGER, no INTEGER DEFAULT 0, premio INTEGER DEFAULT 0, wa TEXT, cuenta TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS espera(id TEXT PRIMARY KEY, k TEXT, franja TEXT, nombre TEXT, tel TEXT, wa TEXT, serv TEXT, corte TEXT, estado TEXT DEFAULT 'espera', cuenta TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS ofertas(id TEXT PRIMARY KEY, k TEXT, m INTEGER, espera TEXT, vence INTEGER, dicho INTEGER DEFAULT 0, estado TEXT DEFAULT 'abierta')`,
  `CREATE TABLE IF NOT EXISTS productos(id TEXT PRIMARY KEY, nombre TEXT, detalle TEXT, precio INTEGER, stock INTEGER, foto TEXT, activo INTEGER DEFAULT 1, creado INTEGER)`,
  /* fotos que sube Cacho para la web: una por corte ("c-mid") y una por famoso ("f-fran") */
  `CREATE TABLE IF NOT EXISTS fotos(donde TEXT PRIMARY KEY, id TEXT, foto TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS pedidos(id TEXT PRIMARY KEY, prod TEXT, que TEXT, precio INTEGER, nombre TEXT, tel TEXT, wa TEXT, turno TEXT, estado TEXT DEFAULT 'apartado', cuenta TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS inscriptos(id TEXT PRIMARY KEY, nombre TEXT, tel TEXT, wa TEXT, estado TEXT DEFAULT 'nuevo', cuenta TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS resenas(id TEXT PRIMARY KEY, nombre TEXT, estrellas INTEGER, texto TEXT, publica INTEGER, visible INTEGER DEFAULT 0, cuenta TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS cuentas(id TEXT PRIMARY KEY, nombre TEXT, tel TEXT, wa TEXT, ver INTEGER, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sesiones(h TEXT PRIMARY KEY, tipo TEXT, ref TEXT, vence INTEGER)`,
  `CREATE TABLE IF NOT EXISTS subs(endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, tipo TEXT, cuenta TEXT, creado INTEGER)`,
  `CREATE TABLE IF NOT EXISTS limite(clave TEXT PRIMARY KEY, n INTEGER, hasta INTEGER)`,
];
let lista = false;
export async function preparar(db) {
  if (lista) return;
  await db.batch(TABLAS.map(q => db.prepare(q)));
  /* turnos de a dos: cada uno lleva el código del otro. La columna se agrega a las bases que ya existían */
  try { await db.prepare("SELECT par FROM turnos LIMIT 1").first(); }
  catch (e) { if (!/no such column/i.test(e.message)) throw e; await db.prepare("ALTER TABLE turnos ADD COLUMN par TEXT").run().catch(x => { if (!/duplicate column/i.test(x.message)) throw x; }); }
  if (!await db.prepare("SELECT 1 FROM config WHERE clave='claves'").first()) {
    // el servidor inventa sus propias claves la primera vez: nadie las escribe ni las ve
    const sec = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join("");
    await db.batch([["claves", await nuevasClaves()], ["secreto", sec], ["version", 1], ["tarea", 0]].map(([c, v]) => db.prepare("INSERT OR IGNORE INTO config VALUES(?,?)").bind(c, JSON.stringify(v))));
  }
  lista = true;
}
