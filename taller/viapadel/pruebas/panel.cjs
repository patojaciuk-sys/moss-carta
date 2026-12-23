// el panel del dueño, de punta a punta y junto con la web
const { corre, ok } = require('./base.cjs');
corre('panel', async ({ nueva }) => {
  const tx = (p, s) => p.locator(s).innerText(), av = p => tx(p, '#aviso'), hay = async (p, s) => (await p.locator(s).count()) > 0, le = p => p.evaluate(() => JSON.parse(localStorage['viapadel-1'] || '{}'));
  const p = await nueva('panel.html'); ok(await hay(p, '.ren .f'), 'la agenda muestra turnos'); await p.click('[data-dia="1"]'); await p.click('[data-dia="1"]'); const dia = await p.inputValue('#fecha');
  // anotar sin teléfono
  const m = await p.getAttribute('[data-libre]', 'data-libre'); await p.click(`[data-libre="${m}"]`); await p.click('#hoja .bt.az'); ok(await hay(p, '#hoja .er'), 'pide el nombre'); await p.fill('[name=nombre]', 'Carla'); await p.click('#hoja .bt.az'); await p.waitForSelector('#hoja:not([open])', { state: 'attached' });
  let s = await le(p); ok(s.turnos.length === 1 && s.turnos[0].k === dia && s.turnos[0].m === +m, 'anota un turno sin teléfono', s.turnos);
  // la web lo da por ocupado
  const w = await nueva('#reservar'); const lib = await w.evaluate(async ([k, m]) => { const L = await import('/js/logica.js?v=2'), D = await import('/js/datos.js?v=2'); return L.libres(k, D.leer()).includes(m); }, [dia, +m]); ok(!lib, 'la web ya no ofrece esa hora');
  // cobrar y deshacer
  const id = s.turnos[0].id; await p.click(`[data-turno="${id}"]`); await p.click('[data-cobra=efectivo]'); await p.waitForTimeout(200); ok((await le(p)).turnos[0].pago === 'efectivo', 'cobra en efectivo'); await p.click(`[data-turno="${id}"]`); await p.click('[data-cobra=""]'); await p.waitForTimeout(200); ok(!(await le(p)).turnos[0].pago, 'deshace el cobro');
  // mover
  await p.click(`[data-turno="${id}"]`); await p.click('[data-mover]'); const m2 = await p.locator('[name=m] option').last().getAttribute('value'); await p.selectOption('[name=m]', m2); await p.click('#hoja .bt.az'); await p.waitForTimeout(300); s = await le(p); ok(s.turnos[0].m === +m2, 'mueve el turno', [m2, s.turnos[0].m]); await p.click('#hoja .x2'); await p.waitForTimeout(200);
  // cancelar pide confirmar
  await p.click(`[data-turno="${id}"]`); await p.click('[data-cancelar]'); ok((await le(p)).turnos.length === 1, 'cancelar pregunta antes'); await p.click('[data-sicancela]'); await p.waitForTimeout(200); ok((await le(p)).turnos.length === 0, 'cancela'); await p.click('#hoja .x2'); await p.waitForTimeout(200);
  // un turno de ejemplo se cancela y no vuelve
  const ej = await p.getAttribute('[data-turno^=ej]', 'data-turno'); await p.click(`[data-turno="${ej}"]`); await p.click('[data-cancelar]'); await p.click('[data-sicancela]'); await p.click('#hoja .x2'); await p.waitForTimeout(200); ok(!(await hay(p, `[data-turno="${ej}"]`)), 'cancela uno de ejemplo');
  // bloquear y liberar
  const l2 = await p.getAttribute('[data-libre]', 'data-libre'); await p.click(`[data-libre="${l2}"]`); await p.click('[data-bloquear]'); await p.fill('[name=motivo]', 'Clase'); await p.click('#hoja .bt.az'); await p.waitForTimeout(250); ok(await hay(p, '[data-bloqueo]'), 'bloquea una hora'); await p.click('[data-bloqueo]'); await p.click('[data-desbloquear]'); await p.waitForTimeout(250); ok(!(await hay(p, '[data-bloqueo]')), 'la libera');
  // cerrar el día
  await p.click('[data-cerrar]'); await p.click('[data-sicierra]'); await p.waitForTimeout(250); ok((await le(p)).cerrados.includes(dia), 'cierra el día'); const lc = await w.evaluate(async k => { const L = await import('/js/logica.js?v=2'), D = await import('/js/datos.js?v=2'); return L.libres(k, D.leer()).length; }, dia); ok(lc === 0, 'la web no ofrece nada ese día', lc); await p.click('[data-abrir]'); ok(!(await le(p)).cerrados.length, 'lo vuelve a abrir');
  // fijos
  await p.click('[data-ir=fijos]'); await p.waitForSelector('[data-nuevofijo]'); await p.click('[data-nuevofijo]'); await p.selectOption('[name=dow]', '4'); await p.selectOption('[name=m]', '1200'); await p.fill('[name=nombre]', 'Los jueves'); await p.fill('[name=tel]', '3472 551234'); await p.click('#hoja .bt.az'); await p.waitForTimeout(300); ok((await le(p)).fijos.length === 1, 'agrega un fijo');
  await p.click('[data-nuevofijo]'); await p.selectOption('[name=dow]', '4'); await p.selectOption('[name=m]', '1200'); await p.fill('[name=nombre]', 'Otros'); await p.click('#hoja .bt.az'); await p.waitForTimeout(200); ok((await le(p)).fijos.length === 1 && /ya es de/.test(await av(p)), 'no deja dos fijos en la misma hora'); await p.click('#hoja .x'); await p.waitForTimeout(200);
  await p.click('[data-fijo]'); await p.click('[data-salto]'); await p.waitForTimeout(150); ok((await le(p)).fijos[0].saltos.length === 1, 'saltea una fecha'); await p.click('[data-bajafijo]'); ok((await le(p)).fijos.length === 1, 'la baja pide un segundo toque'); await p.click('[data-bajafijo]'); await p.waitForTimeout(250); ok((await le(p)).fijos.length === 0, 'da de baja el fijo');
  // pedido del bar desde la web hasta la caja
  await w.evaluate(async () => { const D = await import('/js/datos.js?v=2'), L = await import('/js/logica.js?v=2'); D.cambia(q => { q.pedidos.unshift({ id: 'B-1', t: Date.now(), k: L.hoy(), nombre: 'Ana', donde: 'la cancha', l: [{ n: 2, t: 'Agua' }], total: 4400, estado: 'nuevo', pago: null }); D.aviso(q, 'bar', 'Ana pidió', 'B-1'); }); });
  await p.waitForTimeout(300); ok(await p.isVisible('#nuevos'), 'el panel se entera solo del pedido'); await p.click('.barra [data-ir=avisos]'); await p.click('[data-listo]'); await p.click('[data-como=efectivo]'); await p.waitForTimeout(150); await p.click('.barra [data-ir=caja]'); await p.waitForTimeout(150); ok(/Pedidos del bar \(1\)\s*\$4\.400/.test(await tx(p, '.det')), 'el pedido entra en la caja', await tx(p, '.det'));
  await p.click('[data-mov]'); await p.click('#hoja [data-v=g]'); await p.fill('[name=nombre]', 'Hielo'); await p.fill('[name=monto]', '$ 3.000'); await p.click('#hoja .bt.az'); await p.waitForTimeout(250); ok(/Gastos\s*-\$3\.000/.test(await tx(p, '.det')), 'anota un gasto');
  // ajustes
  await p.click('.barra [data-ir=ajustes]'); await p.waitForSelector('#aj'); await p.fill('[name=precio]', '32.000'); await p.click('[data-dow="1"]'); await p.click('#aj .bt'); await p.waitForTimeout(150); s = await le(p); ok(s.ajustes.precio === 32000 && s.ajustes.cerrado[0] === 1, 'guarda precio y días', s.ajustes);
  await p.click('[data-ejemplo]'); ok((await le(p)).ejemplo === false, 'saca los ejemplos'); await p.click('.barra [data-ir=agenda]'); await p.waitForTimeout(150); ok(!(await hay(p, '[data-turno^=ej]')), 'no queda ningún ejemplo');
  // atrás cierra la hoja, no la web
  await p.goBack().catch(() => { }); await p.click('.barra [data-ir=fijos]'); await p.click('[data-nuevofijo]'); await p.goBack(); await p.waitForTimeout(200); ok(!(await p.evaluate(() => document.querySelector('#hoja').open)) && p.url().includes('panel'), 'atrás cierra la hoja');
  await p.evaluate(() => { localStorage['viapadel-1'] = '{"turnos":[{"id":1}],"fijos":"x","movs":[null],"pedidos":[{}]'; }); for (const z of ['agenda', 'avisos', 'fijos', 'caja', 'ajustes']) { await p.evaluate(h => { location.hash = h; }, z); await p.reload(); await p.waitForTimeout(150); ok((await tx(p, 'h1')).length > 2, 'aguanta datos cortados en ' + z); };
});
