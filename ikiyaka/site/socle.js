// Client des comptes, données et fichiers : même écriture que l'ancienne bibliothèque, mais notre propre serveur.
(function () {
  "use strict";
  async function appel(chemin, corps, brut) {
    try {
      var r = await fetch("/api/" + chemin, { method: "POST", credentials: "same-origin", headers: brut ? { "Content-Type": "application/octet-stream" } : { "Content-Type": "application/json" }, body: brut || JSON.stringify(corps || {}) });
      var j = await r.json().catch(function () { return { error: { message: "HTTP " + r.status } }; });
      if (!r.ok && !j.error) j = { error: { message: "HTTP " + r.status } };
      if (j.error && j.error.code === "session") perdue();
      return j;
    } catch (e) { return { error: { message: "Failed to fetch" } }; }
  }
  var ecoutes = [], session = null, recuperation = null, pret;
  function dire(ev) { ecoutes.forEach(function (f) { f(ev, session); }); }
  function poser(user, ev) { session = user ? { user: user } : null; dire(ev); }
  function perdue() { if (session && !recuperation) poser(null, "SIGNED_OUT"); }
  var langue = function () { var l = document.documentElement.lang; return l === "tr" || l === "de" ? l : "fr"; };

  // Arrivée par un lien reçu par e-mail
  async function demarrer() {
    var p = new URLSearchParams(location.hash.slice(1)), jeton = p.get("jeton"), type = p.get("type");
    if (jeton) {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
      if (type === "recovery") {
        var r = await appel("compte/recuperation", { jeton: jeton });
        if (r.user) { recuperation = jeton; session = { user: r.user }; return "PASSWORD_RECOVERY"; }
      } else {
        var c = await appel("compte/confirmer", { jeton: jeton });
        if (c.user) { session = { user: c.user }; return "SIGNED_IN"; }
      }
      window.lienExpire = true;
    }
    var s = await appel("compte/session");
    session = s.user ? { user: s.user } : null;
    return "INITIAL_SESSION";
  }

  var auth = {
    onAuthStateChange: function (f) { ecoutes.push(f); pret.then(function (ev) { f(ev, session); }); return { data: { subscription: { unsubscribe: function () { ecoutes = ecoutes.filter(function (x) { return x !== f; }); } } } }; },
    getSession: async function () { await pret; return { data: { session: session }, error: null }; },
    signUp: async function (o) { var r = await appel("compte/inscription", { email: o.email, password: o.password, langue: langue() }); return { data: { user: null, session: null }, error: r.error || null }; },
    signInWithPassword: async function (o) { var r = await appel("compte/connexion", o); if (r.user) poser(r.user, "SIGNED_IN"); return { data: { session: session }, error: r.error || null }; },
    signInWithOtp: async function (o) { var r = await appel("compte/lien", { email: o.email }); return { data: {}, error: r.error || null }; },
    resetPasswordForEmail: async function (email) { var r = await appel("compte/oubli", { email: email, langue: langue() }); return { data: {}, error: r.error || null }; },
    updateUser: async function (o) {
      if (!recuperation) return { data: null, error: { message: "Lien invalide ou expiré." } };
      var r = await appel("compte/nouveau-mot-de-passe", { jeton: recuperation, password: o.password });
      if (r.user) { recuperation = null; session = { user: r.user }; }
      return { data: { user: r.user }, error: r.error || null };
    },
    signOut: async function () { await appel("compte/deconnexion"); recuperation = null; poser(null, "SIGNED_OUT"); return { error: null }; }
  };

  function Requete(table) { this.c = { table: table, op: "select", filtres: [] }; }
  Requete.prototype = {
    select: function (cols) { this.c.colonnes = cols || "*"; if (this.c.op !== "select") this.c.retour = true; return this; },
    insert: function (v) { this.c.op = "insert"; this.c.valeurs = v; return this; },
    update: function (v) { this.c.op = "update"; this.c.valeurs = v; return this; },
    delete: function () { this.c.op = "delete"; return this; },
    order: function (col, o) { this.c.ordre = [col, !o || o.ascending !== false]; return this; },
    limit: function (n) { this.c.limite = n; return this; },
    single: function () { this.un = "un"; return this; },
    maybeSingle: function () { this.un = "peut-etre"; return this; },
    then: function (ok, ko) {
      var un = this.un;
      return appel("donnees/requete", this.c).then(function (r) {
        if (r.error) return { data: null, error: r.error };
        if (!un) return { data: r.data, error: null };
        if (r.data && r.data.length === 1) return { data: r.data[0], error: null };
        if (un === "peut-etre" && (!r.data || !r.data.length)) return { data: null, error: null };
        return { data: null, error: { message: "Résultat inattendu" } };
      }).then(ok, ko);
    }
  };
  ["eq", "gt", "lt", "gte", "lte", "neq"].forEach(function (o) { Requete.prototype[o] = function (c, v) { this.c.filtres.push([c, o, v]); return this; }; });

  window.supabase = { createClient: function () {
    pret = pret || demarrer();
    return {
      auth: auth,
      from: function (t) { return new Requete(t); },
      rpc: function (nom, args) { return appel("donnees/fonction", { nom: nom, args: args || {} }).then(function (r) { return { data: r.error ? null : r.data, error: r.error || null }; }); },
      storage: { from: function (seau) { return {
        upload: async function (n, blob) { var r = await appel("fichiers/envoyer?" + new URLSearchParams({ b: seau, n: n }), null, blob); return { data: r.data || null, error: r.error || null }; },
        createSignedUrl: async function (n, s, o) { var r = await appel("fichiers/lien", { seau: seau, chemin: n, secondes: s, telecharger: !!(o && o.download) }); return { data: r.data || null, error: r.error || null }; },
        remove: async function (l) { var r = await appel("fichiers/supprimer", { seau: seau, chemins: l }); return { data: null, error: r.error || null }; },
        list: async function (d) { var r = await appel("fichiers/lister", { seau: seau, dossier: d }); return { data: r.data || null, error: r.error || null }; }
      }; } },
      functions: { invoke: async function (nom, o) { var r = await appel("action/" + nom, o && o.body); return { data: r.error ? null : r, error: r.error || null }; } }
    };
  } };
})();
