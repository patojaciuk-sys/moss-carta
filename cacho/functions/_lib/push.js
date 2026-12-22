/* Notificaciones push (RFC 8291 y VAPID) solo con lo que trae el servidor, sin librerías. */
const te = new TextEncoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const deB64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const junta = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

export async function nuevasClaves() {
  const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { pub: b64u(await crypto.subtle.exportKey("raw", p.publicKey)), priv: await crypto.subtle.exportKey("jwk", p.privateKey) };
}
async function hkdf(sal, ikm, info, n) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, n * 8));
}
export async function cifrar(texto, p256dh, auth) {
  const ua = deB64u(p256dh), par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const as = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey)), sal = crypto.getRandomValues(new Uint8Array(16));
  const uaK = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const sec = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaK }, par.privateKey, 256));
  const ikm = await hkdf(deB64u(auth), sec, junta(te.encode("WebPush: info\0"), ua, as), 32);
  const cek = await hkdf(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), non = await hkdf(sal, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: non }, k, junta(te.encode(texto), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, as.length]), as, c);
}
async function firma(origen, claves, sub) {
  const enc = o => b64u(te.encode(JSON.stringify(o))), t = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud: origen, exp: Math.floor(Date.now() / 1000) + 43200, sub });
  const k = await crypto.subtle.importKey("jwk", claves.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return t + "." + b64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, te.encode(t)));
}
/* devuelve false si el celular ya no recibe avisos (hay que borrar la suscripción) */
export async function enviarPush(sub, datos, claves, contacto) {
  const u = new URL(sub.endpoint), jwt = await firma(u.origin, claves, contacto);
  const r = await fetch(sub.endpoint, { method: "POST", headers: { TTL: "43200", Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: `vapid t=${jwt}, k=${claves.pub}` }, body: await cifrar(JSON.stringify(datos), sub.p256dh, sub.auth) });
  return !(r.status === 404 || r.status === 410);
}
