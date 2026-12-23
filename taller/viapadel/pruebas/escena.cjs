// el escenario: fotos, vuelos entre secciones, luz por hora y entrada filmada
const { corre, ok } = require('./base.cjs');
corre('escena', async ({ nueva, x, b }) => {
  const p = await nueva('#inicio'); await p.waitForFunction('window.__e3', null, { timeout: 30000 }); const n = () => p.evaluate('__e3.act&&__e3.act.n'), llega = (f, t = 9000) => p.waitForFunction(q => __e3.act?.n === q && !__e3.filmando, f, { timeout: t }).then(() => 1, () => 0);
  ok(await n() === 'inicio', 'inicio muestra la cancha'); await p.evaluate(() => Promise.all(['v-reservar', 'v-falta', 'v-torneos', 'v-cuenta', 'v-bar', 'entrada'].map(q => __e3.rollo(q))));
  for (const [s, f] of [['falta', 'falta'], ['torneos', 'torneos'], ['bar', 'birra'], ['cuenta', 'cuenta']]) { await p.click(s === 'cuenta' ? '.mia' : `.barra [data-ir=${s}]`); await p.waitForTimeout(120); const v = await p.evaluate('__e3.filmando'); ok(await llega(f), `${s}: ${v ? 'llega volando' : 'llega fundiendo'} a su foto`, await n()); await p.click('#volver'); await llega('inicio'); }
  await p.click('.barra [data-ir=bar]'); await llega('birra'); await p.click('[data-v=comida]'); ok(await llega('picada'), 'elegir comida trae la picada'); await p.click('[data-v=sin]'); ok(await llega('gaseosa'), 'elegir sin alcohol trae la gaseosa');
  await p.click('.barra [data-ir=reservar]'); await p.waitForTimeout(1800); await p.click('.dia:nth-of-type(4)'); const h = p.locator('.horas [data-hora]'); await h.first().click(); await p.waitForTimeout(1600); const a = await n(); await h.last().click(); await p.waitForTimeout(1900); const z = await n(); ok(a !== z && /^dia/.test(a) && /^dia/.test(z), 'la luz cambia con la hora', [a, z]);
  // cambiar de sección muy rápido no deja nada trabado
  for (const s of ['inicio', 'bar', 'torneos', 'falta', 'inicio', 'reservar', 'inicio', 'torneos']) { await p.click(`.barra [data-ir=${s}]`); await p.waitForTimeout(60); } ok(await llega('torneos'), 'ir y venir rápido termina en la última', await n());
  // quieta: a los segundos deja de dibujar
  await p.waitForTimeout(16000); const q = await p.evaluate(() => new Promise(r => { let c = 0; const o = WebGLRenderingContext.prototype.drawArrays; WebGLRenderingContext.prototype.drawArrays = function (...z) { c++; return o.apply(this, z); }; setTimeout(() => { WebGLRenderingContext.prototype.drawArrays = o; r(c); }, 1000); })); ok(q === 0, 'sin tocarla deja de gastar batería', q);
}, { con3d: 1 });
