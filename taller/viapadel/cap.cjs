// capturas: node cap.cjs carpeta ancho alto dpr "nombre=pagina#seccion|click:sel|fill:sel~texto|js" ...
const { chromium } = require('playwright'); const [dir, w, h, d, ...cs] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const una = async c => {
    const i = c.indexOf('='), n = c.slice(0, i), [url, ...js] = c.slice(i + 1).split('|'), x = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +d, hasTouch: +w < 900, isMobile: +w < 900, locale: 'es-AR', timezoneId: 'America/Argentina/Cordoba' }), g = await x.newPage();
    g.setDefaultTimeout(20000); g.on('pageerror', e => console.log(n, 'ERROR', e.message)); g.on('console', m => /error|warn/.test(m.type()) && !/Driver|GPU stall/.test(m.text()) && console.log(n, m.type(), m.text().slice(0, 300)));
    await g.addInitScript(() => { sessionStorage.vpEntro = 1; }); await g.goto((process.env.URL || 'http://localhost:8791/') + url);
    if (!url.startsWith('panel') && !url.startsWith('legal')) await g.waitForFunction('window.__e3', null, { timeout: 15000 }).catch(() => console.log(n, 'sin escena'));
    for (const j of js) { if (j.startsWith('click:')) await g.click(j.slice(6)); else if (j.startsWith('fill:')) { const [s, v] = j.slice(5).split('~'); await g.fill(s, v); } else await g.evaluate(j); await g.waitForTimeout(500); }
    await g.waitForTimeout(+(process.env.ESPERA || 1200)); await g.screenshot({ path: `${dir}/${n}.png`, fullPage: !!process.env.ENTERA });
    const o = await g.evaluate('document.documentElement.scrollWidth>innerWidth+1'); if (o) console.log(n, 'SE PASA DE ANCHO'); await x.close();
  };
  const cola = [...cs]; await Promise.all([0, 1, 2].map(async () => { while (cola.length) { const c = cola.shift(); await una(c).catch(e => console.log(c.slice(0, 30), 'FALLA', e.message.slice(0, 300))); } })); await b.close();
})();
