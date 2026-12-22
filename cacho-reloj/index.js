/* Reloj de Cacho Barber: cada 10 minutos le avisa al servidor que revise los recordatorios de mañana
   y los lugares guardados de la lista de espera. No tiene datos ni claves. */
export default {
  async scheduled(evento, env, ctx) {
    ctx.waitUntil(fetch(env.WEB + "/api/cron", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).then(r => { if (!r.ok) console.error("cron", r.status); }));
  },
  fetch: () => new Response("Reloj de Cacho Barber", { headers: { "content-type": "text/plain; charset=utf-8" } }),
};
