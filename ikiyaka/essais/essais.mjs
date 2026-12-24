import { createHmac, randomBytes } from 'node:crypto';
Object.assign(process.env, { NODE_ENV: 'test', SITE: 'http://localhost:4100', STRIPE_WEBHOOK_SECRET: 'whsec_essai' });
const { demarrer } = await import('./serveur.mjs'); const { courriers, sql, base } = await import('../serveur/socle.js');
const B = 'http://localhost:4100'; const srv = await demarrer(4100);
let ok = 0, ko = 0; const v = (c, m) => { if (c) ok++; else { ko++; console.log('ÉCHEC', m); } };
const zero = () => sql('delete from auth.limits');
await sql('delete from auth.users'); await sql('delete from auth.tokens'); await sql('delete from storage.objects'); await sql('delete from payments'); await zero();
const P = async (c, corps, cookie, h = {}) => { const r = await fetch(`${B}/api/${c}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: B, ...(cookie ? { Cookie: cookie } : {}), ...h }, body: Buffer.isBuffer(corps) ? corps : JSON.stringify(corps || {}) }); return { s: r.status, j: await r.json().catch(() => null), c: r.headers.get('set-cookie')?.split(';')[0], brut: r.headers.get('set-cookie') }; };
const jet = (m) => [...courriers].reverse().find((x) => x.a === m).texte.match(/jeton=([\w-]{43})/)[1];
const inscrire = async (m) => { await zero(); await P('compte/inscription', { email: m, password: 'motdepasse1' }); const r = await P('compte/confirmer', { jeton: jet(m) }); return { c: r.c, id: r.j.user.id }; };
const D = (c, x) => P('donnees/requete', x, c); const F = (c, nom, args) => P('donnees/fonction', { nom, args }, c);
const profil = (id, o = {}) => ({ table: 'profiles', op: 'insert', valeurs: { id, display_name: 'Testeur', birthdate: '1990-05-02', gender: 'homme', looking_for: 'tous', country: 'FR', city: 'Lyon', bio: 'Salut', languages: ['fr', 'tr'], pref_min_age: 18, pref_max_age: 99, lang: 'fr', ...o } });

// Comptes
v((await P('compte/inscription', { email: 'x', password: 'motdepasse1' })).s === 400, 'mail'); v(/Password should/.test((await P('compte/inscription', { email: 'a@b.fr', password: 'court' })).j.error.message), 'mdp court');
await P('compte/inscription', { email: 'Ali@Ex.fr', password: 'motdepasse1', langue: 'tr' });
v(/onaylay/.test(courriers.at(-1).sujet), 'mail turc'); v((await P('compte/connexion', { email: 'ali@ex.fr', password: 'motdepasse1' })).s === 401, 'pas avant confirmation');
await P('compte/inscription', { email: 'uwe@ex.de', password: 'motdepasse1', langue: 'de' }); v(/Bestätige/.test(courriers.at(-1).sujet) && /lang="de"/.test(courriers.at(-1).html), 'mail allemand'); await P('compte/inscription', { email: 'x@ex.de', password: 'motdepasse1', langue: '__proto__' }); v(/Confirmez/.test(courriers.at(-1).sujet), 'langue inconnue : français');
const jA = jet('ali@ex.fr'); const a1 = await P('compte/confirmer', { jeton: jA }); v(a1.s === 200 && /HttpOnly; SameSite=Strict/.test(a1.brut), 'confirmation'); v((await P('compte/confirmer', { jeton: jA })).s === 400, 'lien unique');
const A = { c: a1.c, id: a1.j.user.id };
const e1 = await P('compte/inscription', { email: 'ali@ex.fr', password: 'autremotdepasse' }); v(e1.s === 200 && /déjà/.test(courriers.at(-1).sujet), 'compte existant : réponse identique'); v((await P('compte/connexion', { email: 'ali@ex.fr', password: 'motdepasse1' })).s === 200, 'connexion');
v((await P('compte/connexion', { email: 'ali@ex.fr', password: 'faux' })).j.error.message === 'Invalid login credentials', 'mauvais mdp');
v((await P('compte/lien', { email: 'ali@ex.fr' })).s === 404, 'lien magique fermé ici');
v((await P('compte/connexion', { email: 'ali@ex.fr', password: 'motdepasse1' }, null, { Origin: 'https://pirate.fr' })).s === 403, 'origine');
const B2 = await inscrire('bea@ex.fr'), C = await inscrire('can@ex.fr');
// Profils
v((await D(null, { table: 'profiles', op: 'select', filtres: [] })).s === 401, 'sans session');
v((await D(A.c, profil(B2.id))).s === 403, 'profil pour un autre'); v(/AGE_18/.test((await D(A.c, profil(A.id, { birthdate: '2015-01-01' }))).j.error.message), 'mineur refusé');
v((await D(A.c, profil(A.id, { is_premium: true }))).s === 403, 'premium auto-attribué');
v((await D(A.c, profil(A.id))).s === 200, 'profil A'); v((await D(B2.c, profil(B2.id, { display_name: 'Béa', gender: 'femme' }))).s === 200, 'profil B'); v((await D(C.c, profil(C.id, { display_name: 'Can' }))).s === 200, 'profil C');
const moi = (await D(A.c, { table: 'profiles', op: 'select', colonnes: '*', filtres: [['id', 'eq', A.id]] })).j.data; v(moi.length === 1 && moi[0].birthdate === '1990-05-02' && moi[0].languages.length === 2, 'lecture profil');
v((await D(A.c, { table: 'profiles', op: 'select', filtres: [] })).j.data.length === 1, 'ne voit que soi'); v((await D(A.c, { table: 'profiles', op: 'update', valeurs: { bio: 'pirate' }, filtres: [['id', 'eq', B2.id]] })).s === 200 && (await sql('select bio from profiles where id=$1', [B2.id]))[0].bio === 'Salut', 'modif d’un autre sans effet');
v((await D(A.c, { table: 'profiles', op: 'update', valeurs: { is_premium: true }, filtres: [['id', 'eq', A.id]] })).s === 403, 'premium gratuit refusé'); v((await D(A.c, { table: 'profiles', op: 'update', valeurs: { bio: 'Merhaba', languages: ['de'] }, filtres: [['id', 'eq', A.id]] })).s === 200, 'modif soi'); v((await D(A.c, { table: 'profiles', op: 'update', valeurs: { bio: 'x' }, filtres: [] })).s === 400, 'modif sans filtre');
v((await D(A.c, { table: 'profiles', op: 'update', valeurs: { lang: 'de', country: 'DE' }, filtres: [['id', 'eq', A.id]] })).s === 200, 'allemand et Allemagne'); v((await D(A.c, { table: 'profiles', op: 'update', valeurs: { lang: 'xx' }, filtres: [['id', 'eq', A.id]] })).s === 400, 'langue inconnue refusée');
// Rétractation sans compte
await sql('delete from withdrawals'); const W = (o, h) => P('public/retractation', { nom: 'Ali Öz', email: 'ali@ex.fr', achat: '2026-12-20', langue: 'tr', ...o }, null, h); const w = await W(); v(w.s === 200 && /^R-\d+$/.test(w.j.reference) && w.j.accuse, 'rétractation'); v(courriers.some((x) => x.a === 'ali@ex.fr' && /Cayma/.test(x.sujet) && x.texte.includes('20 Aralık 2026') && x.texte.includes(w.j.reference)), 'accusé turc daté');
for (const x of [{ nom: 'http://pirate.fr' }, { nom: '<b>x</b>' }, { nom: 'a' }, { nom: null }, { achat: '2026-02-31' }, { achat: 'x' }, { email: 'x' }]) v((await W(x)).s === 400, 'rétractation refusée ' + JSON.stringify(x)); v((await W({}, { Origin: 'https://pirate.fr' })).s === 403, 'rétractation autre site'); await W(); await W(); v((await W()).s === 429, 'rétractation limitée'); await zero();
v((await D(A.c, { table: 'withdrawals', op: 'select', filtres: [] })).s === 400 && (await P('public/constructor', {})).s === 404, 'registre fermé');
// Injections
for (const x of [{ table: 'users' }, { table: 'swipes' }, { table: 'profiles', colonnes: '*; drop table x' }, { table: 'profiles', filtres: [['id" or 1=1 --', 'eq', 1]] }, { table: 'profiles', ordre: ['id;x', true] }, { table: 'profiles', filtres: [['id', 'or', 1]] }, { table: 'profiles', op: 'truncate' }]) v((await D(A.c, { op: 'select', ...x })).s === 400, 'injection ' + JSON.stringify(x));
v((await F(A.c, 'grant_premium', {})).s === 400, 'fonction interne'); v((await F(A.c, 'constructor', {})).s === 400, 'prototype');
// Rencontres
const dec = (await F(A.c, 'discover_profiles', { p_limit: 20 })).j.data; v(dec.length === 2 && dec[0].age > 30 && !('birthdate' in dec[0]), 'découvrir');
v((await F(A.c, 'swipe', { p_target: B2.id, p_liked: true })).j.data.matched === false, 'like'); v((await F(B2.c, 'likes_received_count')).j.data === 1, 'compteur'); v(/PREMIUM_REQUIRED/.test((await F(B2.c, 'likes_received')).j.error.message), 'likes réservés');
const m = (await F(B2.c, 'swipe', { p_target: A.id, p_liked: true })).j.data; v(m.matched && m.match_id, 'match');
const msg = await D(A.c, { table: 'messages', op: 'insert', valeurs: { match_id: m.match_id, sender: A.id, body: 'Bonjour <b>' }, retour: true, colonnes: 'id,sender,body,created_at' }); v(msg.j.data[0].body === 'Bonjour <b>' && typeof msg.j.data[0].id === 'number', 'message');
v((await D(C.c, { table: 'messages', op: 'select', filtres: [['match_id', 'eq', m.match_id]] })).j.data.length === 0, 'C ne lit pas'); v((await D(C.c, { table: 'messages', op: 'insert', valeurs: { match_id: m.match_id, sender: C.id, body: 'x' } })).s === 403, 'C n’écrit pas'); v((await D(B2.c, { table: 'messages', op: 'insert', valeurs: { match_id: m.match_id, sender: A.id, body: 'x' } })).s === 403, 'usurpation');
const mm = (await F(B2.c, 'my_matches')).j.data; v(mm[0].unread === 1 && mm[0].last_body, 'non lus'); await F(B2.c, 'mark_read', { p_match: m.match_id }); v((await F(B2.c, 'my_matches')).j.data[0].unread === 0, 'lu');
v((await D(B2.c, { table: 'messages', op: 'select', colonnes: 'id,body', filtres: [['match_id', 'eq', m.match_id], ['id', 'gt', 0]], ordre: ['id', true], limite: 300 })).j.data.length === 1, 'nouveaux messages');
for (let i = 0; i < 19; i++) { const [u] = await sql("insert into auth.users(email) values ($1) returning id", [`z${i}@ex.fr`]); await sql("insert into profiles(id,display_name,birthdate,gender,looking_for,country,city) values ($1,'Zed','1990-01-01','femme','tous','TR','Izmir')", [u.id]); await F(A.c, 'swipe', { p_target: u.id, p_liked: true }); }
v(/LIKE_LIMIT/.test((await F(A.c, 'swipe', { p_target: C.id, p_liked: true })).j.error?.message), '20 likes par jour');
// Photos
const jpg = Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), randomBytes(200000)]); const n = `${A.id}/1.jpg`; const E = (c, nom, b) => P(`fichiers/envoyer?b=photos&n=${encodeURIComponent(nom)}`, b, c);
v((await E(A.c, n, jpg)).s === 200, 'photo'); v((await E(B2.c, `${A.id}/2.jpg`, jpg)).s === 403, 'photo chez un autre'); v((await E(A.c, `${A.id}/3.jpg`, Buffer.from('<script>alert(1)</script>'))).s === 415, 'faux fichier'); v((await E(A.c, `${A.id}/../x.jpg`, jpg)).s === 400, 'chemin'); v((await E(A.c, `${A.id}/4.jpg`, Buffer.concat([jpg, Buffer.alloc(4.05e6)]))).s === 413, 'trop lourd');
const l = (await P('fichiers/lien', { seau: 'photos', chemin: n, secondes: 3600 }, B2.c)).j.data.signedUrl; const im = await fetch(B + l); v(im.status === 200 && im.headers.get('content-type') === 'image/jpeg' && Buffer.from(await im.arrayBuffer()).equals(jpg), 'photo lisible'); v((await fetch(B + l.replace('1.jpg', '9.jpg'))).status === 403, 'lien falsifié'); v((await P('fichiers/lien', { seau: 'photos', chemin: n }, null)).s === 401, 'lien sans compte');
await P('fichiers/supprimer', { seau: 'photos', chemins: [n] }, B2.c); v((await fetch(B + l)).status === 200, 'suppression par un autre'); v((await P('fichiers/lister', { seau: 'photos', dossier: A.id }, A.c)).j.data[0].name === '1.jpg', 'liste');
// Signalement et blocage
v((await D(A.c, { table: 'reports', op: 'insert', valeurs: { reporter: A.id, reported: B2.id, reason: 'fake', details: '' } })).s === 200, 'signalement'); await P('action/signalement', {}, A.c); v(courriers.at(-1).a === 'contact@ikiyaka.fr', 'alerte'); v((await F(A.c, 'block_user', { p_target: B2.id })).s === 200 && (await F(A.c, 'my_matches')).j.data.length === 0, 'blocage');
// Paiement
const st = (o, t = Math.floor(Date.now() / 1000), cle = 'whsec_essai') => { const b = JSON.stringify(o); return fetch(`${B}/api/stripe`, { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', cle).update(`${t}.${b}`).digest('hex')}` }, body: b }); };
const ev = (o = {}) => ({ type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'paid', client_reference_id: B2.id, amount_total: 2999, currency: 'eur', metadata: { app: 'iki-yaka', months: '3' }, ...o } } });
v((await st(ev(), undefined, 'faux')).status === 400, 'fausse signature'); v((await st(ev(), 1000)).status === 400, 'vieux message'); v((await st(ev({ metadata: {} }))).status === 200 && (await sql('select 1 from payments')).length === 0, 'autre site ignoré'); v((await st(ev({ payment_status: 'unpaid' }))).status === 200 && (await sql('select 1 from payments')).length === 0, 'impayé');
v((await st(ev())).status === 200, 'paiement'); await st(ev()); const [b] = await sql('select is_premium, premium_until from profiles where id=$1', [B2.id]); const j = (new Date(b.premium_until) - Date.now()) / 864e5; v(b.is_premium && j > 85 && j < 95, 'premium 3 mois, une seule fois'); v((await F(B2.c, 'likes_received')).s === 200, 'likes visibles');
// Oubli, session, limites, suppression
await zero(); await P('compte/oubli', { email: 'ali@ex.fr' }); const r = jet('ali@ex.fr'); v((await P('compte/recuperation', { jeton: r })).j.user.id === A.id, 'lien oubli'); const nv = await P('compte/nouveau-mot-de-passe', { jeton: r, password: 'nouveau12345' }); v(nv.s === 200 && (await P('compte/session', {}, A.c)).j.user === null, 'anciennes sessions fermées'); v((await P('compte/nouveau-mot-de-passe', { jeton: r, password: 'nouveau12345' })).s === 400, 'oubli unique');
const nb = courriers.length; v((await P('compte/oubli', { email: 'inconnu@ex.fr' })).s === 200 && courriers.length === nb, 'inconnu');
await zero(); const rr = await Promise.all(Array.from({ length: 25 }, () => P('compte/connexion', { email: 'can@ex.fr', password: 'x' }))); v(rr.filter((x) => x.s === 401).length === 10, 'essais limités');
v((await F(nv.c, 'delete_my_account')).s === 200 && (await sql('select 1 from auth.users where id=$1', [A.id])).length === 0 && (await P('compte/session', {}, nv.c)).j.user === null, 'suppression');
await P('compte/deconnexion', {}, B2.c); v((await P('compte/session', {}, B2.c)).j.user === null, 'déconnexion');
console.log(`Serveur : ${ok} réussis, ${ko} échecs`); srv.close(); await base().end(); process.exit(ko ? 1 : 0);
