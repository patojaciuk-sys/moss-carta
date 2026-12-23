// lo común de las pruebas: abre la web como un celular y avisa cualquier error de la página
const { chromium } = require('playwright'); const U = process.env.URL || 'http://localhost:8791/';
exports.U = U; let mal = 0; exports.ok = (c, t, d) => { console.log((c ? 'bien  ' : 'MAL   ') + t + (c || d === undefined ? '' : '  -> ' + JSON.stringify(d))); if (!c) mal++; };
exports.corre = async (nombre, f, op = {}) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), x = await b.newContext({ viewport: { width: 390, height: 745 }, hasTouch: true, isMobile: true, locale: 'es-AR', timezoneId: 'America/Argentina/Cordoba', ...op });
  // sin 3D salvo que la prueba lo pida: lo que se prueba es el funcionamiento
  if (!op.con3d) await x.route('**/escena.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'throw new Error("sin 3D en la prueba")' }));
  if (!op.entrada) await x.addInitScript(() => { sessionStorage.vpEntro = 1; });
  const nueva = async h => { const p = await x.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => exports.ok(false, 'error en la página', e.message)); await p.goto(U + (h || '')); return p; };
  try { await f({ x, nueva, b }); } catch (e) { exports.ok(false, 'se cortó', e.message.slice(0, 400)); } await b.close(); console.log(mal ? `${nombre}: ${mal} MAL` : `${nombre}: TODO BIEN`); process.exit(mal ? 1 : 0);
};
