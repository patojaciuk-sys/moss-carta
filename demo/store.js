// Capa de datos de MOSS: usa Firebase si está configurado, si no un modo demo local.
// Todas las funciones devuelven promesas o un "desuscribir" para las escuchas en vivo.
(function () {
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const load = src => new Promise((ok, err) => { const s = document.createElement("script"); s.crossOrigin = "anonymous"; s.src = src; s.onload = ok; s.onerror = err; document.head.appendChild(s); });
  const now = () => Date.now();
  const rid = () => Math.random().toString(36).slice(2, 10) + now().toString(36);
  const deepMerge = (a, b) => { const o = { ...(a || {}) }; for (const k in b) o[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? deepMerge(o[k], b[k]) : b[k]; return o; };

  // ---------- MODO DEMO (localStorage, se sincroniza entre pestañas del mismo navegador) ----------
  function demoStore() {
    const KEY = "moss_demo_db_v2";
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const write = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } fire(); };
    const subs = new Set(), fire = () => subs.forEach(f => f());
    addEventListener("storage", e => { if (e.key === KEY) fire(); });
    setInterval(fire, 2000);
    // avisa solo cuando el dato realmente cambió (evita redibujar sin motivo)
    const sub = (get, cb) => { let last; const f = () => { const v = get(); const k = JSON.stringify(v ?? null); if (k !== last) { last = k; cb(v); } }; subs.add(f); f(); return () => subs.delete(f); };
    const col = (d, c) => Object.entries(d).filter(([p]) => p.startsWith(c + "/") && !p.slice(c.length + 1).includes("/")).map(([p, v]) => ({ ...v, id: p.slice(c.length + 1) }));
    let user = null; const authSubs = new Set();
    try { user = JSON.parse(sessionStorage.getItem("moss_demo_user")); } catch (e) { }
    return {
      mode: "demo", ready: Promise.resolve(),
      onDoc: (path, cb) => sub(() => read()[path] || null, cb),
      saveDoc: async (path, data, merge = true) => { const d = read(); d[path] = merge ? deepMerge(d[path], data) : data; write(d); },
      updateDoc: async (path, patch) => { const d = read(); if (d[path]) { d[path] = { ...d[path], ...patch }; write(d); } },
      deleteDoc: async path => { const d = read(); delete d[path]; write(d); },
      addDoc: async (c, data) => { const d = read(), id = rid(); d[c + "/" + id] = { createdAt: now(), ...data }; write(d); return id; },
      onQuery: (c, q, cb) => sub(() => col(read(), c).filter(o => (q.since == null || o.createdAt >= q.since) && (!q.eq || o[q.eq[0]] === q.eq[1])).sort((a, b) => a.createdAt - b.createdAt), cb),
      onAuth: cb => { authSubs.add(cb); cb(user); },
      login: async (email, pass) => { if (!email || !pass) throw new Error("Completá email y contraseña"); user = { email: email.toLowerCase(), uid: "demo-owner" }; sessionStorage.setItem("moss_demo_user", JSON.stringify(user)); authSubs.forEach(f => f(user)); },
      logout: async () => { user = null; sessionStorage.removeItem("moss_demo_user"); authSubs.forEach(f => f(null)); },
      resetPassword: async () => { },
      resetDemo: () => { localStorage.removeItem(KEY); fire(); }
    };
  }

  // ---------- FIREBASE (Firestore + Auth) ----------
  function fireStore(cfg) {
    let fs, auth;
    const ready = (async () => {
      await load(SDK + "firebase-app-compat.js");
      await Promise.all([load(SDK + "firebase-firestore-compat.js"), load(SDK + "firebase-auth-compat.js")]);
      firebase.initializeApp(cfg);
      fs = firebase.firestore(); auth = firebase.auth();
    })();
    const wrap = fn => (...a) => { let un = null, dead = false; ready.then(() => { if (!dead) un = fn(...a); }); return () => { dead = true; un && un(); }; };
    const docs = s => s.docs.map(d => ({ ...d.data(), id: d.id }));
    const fail = err => e => { console.error(e); err && err(e); };
    return {
      mode: "firebase", ready,
      onDoc: wrap((path, cb, err) => fs.doc(path).onSnapshot(s => cb(s.exists ? { ...s.data() } : null), fail(err || (() => cb(null))))),
      saveDoc: async (path, data, merge = true) => { await ready; await fs.doc(path).set(data, { merge }); },
      updateDoc: async (path, patch) => { await ready; await fs.doc(path).update(patch); },
      deleteDoc: async path => { await ready; await fs.doc(path).delete(); },
      addDoc: async (c, data) => { await ready; const ref = fs.collection(c).doc(); await ref.set({ createdAt: now(), ...data }); return ref.id; },
      onQuery: wrap((c, q, cb, err) => {
        let r = fs.collection(c);
        if (q.eq) r = r.where(q.eq[0], "==", q.eq[1]);
        if (q.since != null) r = r.where("createdAt", ">=", q.since).orderBy("createdAt");
        return r.onSnapshot(s => cb(docs(s).sort((a, b) => a.createdAt - b.createdAt)), fail(err));
      }),
      onAuth: cb => { ready.then(() => auth.onAuthStateChanged(u => cb(u ? { email: (u.email || "").toLowerCase(), uid: u.uid } : null))); },
      login: async (email, pass) => { await ready; await auth.signInWithEmailAndPassword(email, pass); },
      logout: async () => { await ready; await auth.signOut(); },
      resetPassword: async email => { await ready; auth.languageCode = "es"; await auth.sendPasswordResetEmail(email); }
    };
  }

  const S = window.MOSS_FIREBASE ? fireStore(window.MOSS_FIREBASE) : demoStore();
  // atajos que usan las páginas
  S.onMenu = cb => S.onDoc("config/menu", d => cb(d || {}));
  S.saveMenu = patch => S.saveDoc("config/menu", patch);
  S.createOrder = o => S.addDoc("orders", { ...o, updatedAt: now() });
  S.onOrder = (id, cb) => S.onDoc("orders/" + id, d => cb(d ? { ...d, id } : null));
  S.onOrders = (since, cb, err) => S.onQuery("orders", { since }, cb, err);
  S.updateOrder = (id, patch) => S.updateDoc("orders/" + id, { ...patch, updatedAt: now() });
  S.createCall = c => S.addDoc("calls", { ...c, done: false });
  S.onCalls = (cb, err) => S.onQuery("calls", { eq: ["done", false] }, cb, err);
  S.updateCall = (id, patch) => S.updateDoc("calls/" + id, patch);
  window.mossStore = S;
})();
