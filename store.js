// Capa de datos de MOSS: usa Firebase si está configurado, si no un modo demo local.
(function () {
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const load = src => new Promise((ok, err) => { const s = document.createElement("script"); s.crossOrigin = "anonymous"; s.src = src; s.onload = ok; s.onerror = err; document.head.appendChild(s); });
  const now = () => Date.now();
  const rid = () => Math.random().toString(36).slice(2, 10) + now().toString(36);

  // ---------- MODO DEMO (localStorage, se sincroniza entre pestañas del mismo navegador) ----------
  function demoStore() {
    const KEY = "moss_demo_db_v1";
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const db = () => { const d = read(); d.orders ||= {}; d.calls ||= {}; d.menu ||= {}; return d; };
    const write = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { } fire(); };
    const subs = new Set();
    const fire = () => subs.forEach(f => f());
    addEventListener("storage", e => { if (e.key === KEY) fire(); });
    setInterval(fire, 2000);
    // avisa solo cuando el dato realmente cambió (evita redibujar la página sin motivo)
    const sub = (get, cb) => { let last; const f = () => { const v = get(); const k = JSON.stringify(v ?? null); if (k !== last) { last = k; cb(v); } }; subs.add(f); f(); return () => subs.delete(f); };
    let user = null; const authSubs = new Set();
    try { user = JSON.parse(sessionStorage.getItem("moss_demo_user")); } catch (e) { }
    return {
      mode: "demo",
      ready: Promise.resolve(),
      onMenu: cb => sub(() => db().menu, cb),
      saveMenu: async patch => { const d = db(); d.menu = { ...d.menu, ...patch }; write(d); },
      createOrder: async o => { const d = db(); const id = rid(); d.orders[id] = { ...o, id, createdAt: now(), updatedAt: now() }; write(d); return id; },
      onOrder: (id, cb) => sub(() => db().orders[id] || null, cb),
      onOrders: (since, cb) => sub(() => Object.values(db().orders).filter(o => o.createdAt >= since).sort((a, b) => a.createdAt - b.createdAt), cb),
      updateOrder: async (id, patch) => { const d = db(); if (d.orders[id]) { d.orders[id] = { ...d.orders[id], ...patch, updatedAt: now() }; write(d); } },
      createCall: async c => { const d = db(); const id = rid(); d.calls[id] = { ...c, id, createdAt: now(), done: false }; write(d); return id; },
      onCalls: cb => sub(() => Object.values(db().calls).filter(c => !c.done).sort((a, b) => a.createdAt - b.createdAt), cb),
      updateCall: async (id, patch) => { const d = db(); if (d.calls[id]) { d.calls[id] = { ...d.calls[id], ...patch }; write(d); } },
      onAuth: cb => { authSubs.add(cb); cb(user); },
      login: async (email, pass) => { if (!email || !pass) throw new Error("Completá email y contraseña"); user = { email }; sessionStorage.setItem("moss_demo_user", JSON.stringify(user)); authSubs.forEach(f => f(user)); },
      logout: async () => { user = null; sessionStorage.removeItem("moss_demo_user"); authSubs.forEach(f => f(null)); },
      resetPassword: async () => {},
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
    const docs = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
    return {
      mode: "firebase",
      ready,
      onMenu: wrap(cb => fs.doc("config/menu").onSnapshot(s => cb(s.exists ? s.data() : {}), () => cb({}))),
      saveMenu: async patch => { await ready; await fs.doc("config/menu").set(patch, { merge: true }); },
      createOrder: async o => { await ready; const ref = fs.collection("orders").doc(); await ref.set({ ...o, createdAt: now(), updatedAt: now() }); return ref.id; },
      onOrder: wrap((id, cb) => fs.doc("orders/" + id).onSnapshot(s => cb(s.exists ? { id: s.id, ...s.data() } : null), () => cb(null))),
      onOrders: wrap((since, cb, err) => fs.collection("orders").where("createdAt", ">=", since).orderBy("createdAt").onSnapshot(s => cb(docs(s)), e => { console.error(e); err && err(e); })),
      updateOrder: async (id, patch) => { await ready; await fs.doc("orders/" + id).update({ ...patch, updatedAt: now() }); },
      createCall: async c => { await ready; const ref = fs.collection("calls").doc(); await ref.set({ ...c, createdAt: now(), done: false }); return ref.id; },
      onCalls: wrap((cb, err) => fs.collection("calls").where("done", "==", false).onSnapshot(s => cb(docs(s).sort((a, b) => a.createdAt - b.createdAt)), e => { console.error(e); err && err(e); })),
      updateCall: async (id, patch) => { await ready; await fs.doc("calls/" + id).update(patch); },
      onAuth: cb => { ready.then(() => auth.onAuthStateChanged(u => cb(u ? { email: u.email } : null))); },
      login: async (email, pass) => { await ready; await auth.signInWithEmailAndPassword(email, pass); },
      resetPassword: async email => { await ready; auth.languageCode = "es"; await auth.sendPasswordResetEmail(email); },
      logout: async () => { await ready; await auth.signOut(); }
    };
  }

  window.mossStore = window.MOSS_FIREBASE ? fireStore(window.MOSS_FIREBASE) : demoStore();
})();
