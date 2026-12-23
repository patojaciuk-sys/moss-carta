// abre cada sección con internet lento y sin nada guardado, y avisa si algo se corre solo en la pantalla
const { chromium } = require('playwright'), U = process.env.URL || 'http://localhost:8791/'; let mal = 0;
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), l = []; for (const s of ['#inicio', '#reservar', '#falta', '#torneos', '#bar', '#cuenta', 'panel.html', 'panel.html#caja', 'legal.html'].filter(q => !process.argv[2] || q === process.argv[2])) for (const w of [[390, 745], [1280, 760]]) l.push([s, w]);
  const una = async ([s, [w, h]]) => {
    const x = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 }), g = await x.newPage(); await g.addInitScript(() => { sessionStorage.vpEntro = 1; window.__s = []; const n = e => e ? (e.nodeType === 1 ? e.tagName + '#' + e.id + '.' + e.className : n(e.parentNode)) : '?'; new PerformanceObserver(q => { for (const e of q.getEntries()) if (!e.hadRecentInput) __s.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), que: e.sources.map(z => [n(z.node).slice(0, 60), Math.round(z.previousRect.y), Math.round(z.currentRect.y), Math.round(z.previousRect.height), Math.round(z.currentRect.height)].join(' ')) }); }).observe({ type: 'layout-shift', buffered: true }); });
    const c = await x.newCDPSession(g); await c.send('Network.setCacheDisabled', { cacheDisabled: true }); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 1.6e6 / 8 * .9, uploadThroughput: 75e4 / 8 });
    await g.goto(U + s, { waitUntil: 'load', timeout: 60000 }); await g.waitForTimeout(3500); const r = await g.evaluate('__s'), t = r.reduce((a, e) => a + e.v, 0); console.log(t < .01 ? 'bien ' : 'MAL  ', s, w, t.toFixed(3)); if (t >= .01) { mal++; r.slice(0, 4).forEach(e => console.log('      ', JSON.stringify(e).slice(0, 420))); } await x.close();
  };
  await Promise.all([0, 1, 2].map(async () => { while (l.length) await una(l.shift()); })); await b.close(); console.log(mal ? `saltos: ${mal} MAL` : 'saltos: TODO BIEN'); process.exit(mal ? 1 : 0);
})();
