/* Pedidos al servidor, datos que recuerda este celular y avisos. Lo usan la web, la página del turno y el panel. */
const MI = "cacho_yo";
export const yo = () => { try { return JSON.parse(localStorage.getItem(MI)) || {}; } catch (e) { return {}; } };
export const setYo = o => { try { localStorage.setItem(MI, JSON.stringify({ ...yo(), ...o })); } catch (e) {} };
export const guardado = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
export const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* devuelve los datos, null si no hubo cambios, o tira un error con un texto que se le puede mostrar a la persona */
export async function api(ruta, datos) {
  const h = { "content-type": "application/json" }, t = yo().token; if (t) h["x-cuenta"] = t; let r;
  try { r = await fetch("/api/" + ruta, { method: datos ? "POST" : "GET", headers: h, body: datos ? JSON.stringify(datos) : undefined, credentials: "same-origin" }); }
  catch (e) { throw Object.assign(new Error("Sin conexión. Fijate internet y probá de nuevo."), { st: 0 }); }
  if (r.status === 204) return null;
  const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(j && j.error || "Algo falló. Probá de nuevo."), { st: r.status });
  /* una respuesta cortada nunca cuenta como buena: antes se guardaba vacía y la web quedaba trabada */
  if (!j || typeof j !== "object") throw Object.assign(new Error(datos ? "No nos llegó la respuesta. Fijate en Mi cuenta si quedó anotado antes de probar de nuevo." : "Sin conexión. Fijate internet y probá de nuevo."), { st: 0 });
  if (j.token) setYo({ token: j.token }); return j;
}

export const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const instalada = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
/* "si": se pueden pedir. "ya": están. "instalar": iPhone sin la app en la pantalla de inicio. "bloqueado" o "no": no hay forma */
export async function estadoAvisos() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return iphone && !instalada() ? "instalar" : "no";
  if (Notification.permission === "denied") return "bloqueado"; if (Notification.permission !== "granted") return "si";
  const r = await navigator.serviceWorker.getRegistration("/"); return r && await r.pushManager.getSubscription() ? "ya" : "si";
}
export async function pedirAvisos(panel) {
  const e = await estadoAvisos(); if (e === "instalar" || e === "no" || e === "bloqueado") return e;
  if (await Notification.requestPermission() !== "granted") return "bloqueado";
  await navigator.serviceWorker.register("/sw.js"); const r = await navigator.serviceWorker.ready, { pub } = await api("clave");
  const bytes = Uint8Array.from(atob(pub.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  let s = await r.pushManager.getSubscription(); if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  await api("suscribir", { panel: panel ? 1 : 0, sub: s.toJSON() }); return "ya";
}

/* deja el botón ocupado mientras viaja el pedido, así nadie toca dos veces */
export async function conBoton(b, fn) {
  if (b.getAttribute("aria-busy") === "true") return; b.setAttribute("aria-busy", "true"); b.disabled = true;
  try { return await fn(); } finally { b.removeAttribute("aria-busy"); b.disabled = false; }
}

/* con una hoja abierta, el "atrás" del celular la cierra y no se va de la página. Va antes que cualquier otro "popstate" */
export function atrasCierra(hoja) {
  const abre = hoja.showModal.bind(hoja), es = () => !!(history.state && history.state.hoja); let propia = false;
  hoja.showModal = () => { abre(); if (!es()) history.pushState({ hoja: 1 }, ""); };
  hoja.addEventListener("close", () => { if (!hoja.open && es()) { propia = true; history.back(); } });
  addEventListener("popstate", e => {
    if (propia) { propia = false; e.stopImmediatePropagation(); }
    else if (es()) { if (!hoja.open) history.back(); }
    else if (hoja.open) { e.stopImmediatePropagation(); hoja.close(); }
  });
  if (es()) history.replaceState(null, "");
}
