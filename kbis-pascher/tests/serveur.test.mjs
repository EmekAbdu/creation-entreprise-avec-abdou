import { demarrer, etat, ok, total, sql, dernierCode } from './banc.mjs';
const { url, fin } = await demarrer(3100);
class Visiteur { constructor(ip) { this.ip = ip; this.jar = {}; }
  async api(c, corps, h = {}) { const r = await fetch(`${url}/api/${c}`, { method: corps === undefined ? 'GET' : 'POST', body: corps === undefined ? undefined : JSON.stringify(corps), headers: { 'x-real-ip': this.ip, cookie: Object.entries(this.jar).map(x => x.join('=')).join('; '), ...(corps === undefined ? {} : { 'Content-Type': 'application/json', Origin: url }), ...h } });
    for (const s of r.headers.getSetCookie()) { const [k, v] = s.split(';')[0].split('='); if (v) this.jar[k] = v; else delete this.jar[k]; } this.cookies = r.headers.getSetCookie(); const d = await r.json().catch(() => ({})); d.s = r.status; d.cache = r.headers.get('cache-control'); return d; } }
const compte = e => JSON.parse(sql(`select row_to_json(c) from comptes c where email='${e}'`) || 'null');
const taches = async () => (await fetch(`${url}/api/taches`, { headers: { Authorization: 'Bearer secret-taches' } })).json();
const EDF = '552081317', autres = Object.keys(etat.entreprises).filter(s => s !== EDF);
try {
  const v = new Visiteur('1.1.1.1');
  let r = await v.api('recherche?q=carrefour'); ok(r.ok && r.resultats.length === 10 && r.total > 10, 'recherche : 10 résultats'); ok(/no-store/.test(r.cache), 'réponses jamais mises en cache');
  ok((await v.api('recherche?q=ab')).s === 400, 'recherche trop courte refusée'); ok((await v.api('recherche?q=introuvable')).total === 0, 'aucun résultat');
  r = await v.api('entreprise?siren=' + EDF); ok(r.ok && r.fiche.nom.startsWith('ELECTRICITE') && r.fiche.activite === 'Production d’électricité' && r.fiche.tva === 'FR03552081317', 'fiche EDF complète'); ok(r.quota === 4 && !r.abonne, '4 fiches restantes');
  ok(!JSON.stringify(r).includes('date_de_naissance') && !/1965/.test(JSON.stringify(r.fiche.dirigeants)), 'aucune date de naissance transmise');
  ok((await v.api('entreprise?siren=' + EDF)).quota === 4, 'même fiche revue : pas décomptée');
  ok((await v.api('entreprise?siren=123456789')).s === 400, 'SIREN invalide refusé'); ok((await v.api('entreprise?siren=732829320')).s === 404, 'SIREN inconnu : 404');
  for (const s of autres.slice(0, 4)) r = await v.api('entreprise?siren=' + s); ok(r.quota === 0, 'cinquième fiche : 0 restante, et le SIREN inconnu n’a pas compté');
  r = await v.api('entreprise?siren=' + autres[5]); ok(r.s === 402 && r.limite && !r.fiche, 'sixième fiche refusée'); ok((await v.api('entreprise?siren=' + EDF)).ok, 'fiche déjà vue toujours accessible');
  ok((await new Visiteur('2001:db8:1:2:3:4:5:6').api('entreprise?siren=' + EDF)).quota === 4 && (await new Visiteur('2001:db8:1:2:ffff::9').api('entreprise?siren=' + autres[0])).quota === 3, 'même box IPv6 : même compteur');
  ok((await new Visiteur('1.1.1.2').api('entreprise?siren=' + EDF)).quota === 4, 'autre visiteur : compteur séparé');
  const p = new Visiteur('1.1.1.3'); const lot = await Promise.all(autres.slice(0, 9).map(s => p.api('entreprise?siren=' + s))); ok(lot.filter(x => x.ok).length === 5, 'neuf demandes simultanées : cinq fiches seulement');
  etat.entreprises['356000000'] = { siren: '356000000', statut_diffusion: 'P', nom_complet: 'JEAN SECRET', nature_juridique: '1000', etat_administratif: 'A', siege: { adresse: '1 RUE CACHEE', siret: '35600000000001', libelle_commune: 'PARIS' }, dirigeants: [{ nom: 'SECRET', prenoms: 'JEAN' }] };
  r = await new Visiteur('1.1.1.4').api('entreprise?siren=356000000'); ok(r.ok && !/SECRET|CACHEE|35600000000001/.test(JSON.stringify(r)), 'entreprise non diffusible : rien de personnel');
  etat.panneApi = true; r = await new Visiteur('1.1.1.5').api('entreprise?siren=356000000'); etat.panneApi = false; ok(r.s === 200 || r.s === 503, 'panne du service public : message propre');

  // Protections
  const a = new Visiteur('2.2.2.2');
  ok((await a.api('code', { email: 'a@exemple.fr' }, { Origin: 'https://pirate.fr' })).s === 403, 'demande venue d’un autre site refusée'); ok((await a.api('code', { email: 'a@exemple.fr' }, { 'Content-Type': 'text/plain' })).s === 415, 'formulaire externe refusé');
  ok((await a.api('code')).s === 405, 'mauvaise méthode refusée'); for (const c of ['compte']) ok((await a.api(c)).s === 401, `${c} : connexion demandée`); for (const c of ['paiement', 'portail', 'resilier', 'alertes']) ok((await a.api(c, { siren: EDF })).s === 401, `${c} : connexion demandée`);
  ok((await fetch(`${url}/api/taches`)).status === 401, 'tâches planifiées fermées au public');
  const refuse = q => { try { sql(`set role visiteur; ${q}`); return false; } catch (e) { return /permission denied/.test(String(e.stderr)); } };
  for (const t of ['comptes', 'codes', 'sessions', 'alertes', 'compteurs', 'journal', 'retractations']) ok(refuse(`select * from ${t}`), `base : ${t} fermée aux autres utilisateurs`);
  for (const f of ["compter('x',1,1)", "consommer_fiche('x','x',1,true)", "verifier_code('x','x')"]) ok(refuse(`select ${f}`), `base : ${f.split('(')[0]} fermée aux autres utilisateurs`);
  const C = await import('../api/_commun.js'); ok((await C.lire('comptes', { email: "x' or '1'='1" })).length === 0, 'injection : valeur traitée comme du texte');
  for (const f of [() => C.modifier('comptes', {}, { nom: 'x' }), () => C.supprimer('comptes', {}), () => C.lire('comptes; drop', { email: 'x' }), () => C.lire('comptes', { 'email = email or 1': 1 })]) { let r = false; try { await f(); } catch { r = true; } ok(r, 'requête sans filtre ou nom détourné : refusée'); }

  // Inscription
  const e1 = 'client@exemple.fr', profil = { creation: true, nom: 'Jeanne Client', email: 'Client@Exemple.fr', entreprise: 'Ma Boîte', siren: '903 341 949', cgv: true };
  ok((await a.api('code', { ...profil, cgv: false })).s === 400, 'conditions non acceptées : refus'); ok((await a.api('code', { ...profil, siren: '123456789' })).s === 400, 'SIREN faux : refus'); ok((await a.api('code', { ...profil, email: 'pas un mail' })).s === 400, 'e-mail faux : refus'); ok((await a.api('code', { ...profil, site_web: 'x' })).s === 400, 'robot : refus');
  const avant = etat.mails.length; ok((await a.api('code', { email: 'inconnu@exemple.fr' })).ok && etat.mails.length === avant, 'adresse inconnue : même réponse, aucun e-mail');
  ok((await a.api('code', profil)).ok, 'code demandé'); const code = dernierCode(e1); ok(/^\d{6}$/.test(code || ''), 'code reçu par e-mail'); ok(!compte(e1), 'compte pas encore créé sans le code'); ok(!sql('select code_hash from codes').includes(code), 'code jamais stocké en clair');
  const faux = String((+code + 1) % 1e6).padStart(6, '0'); ok((await a.api('connexion', { email: e1, code: faux })).s === 401, 'mauvais code refusé'); r = await a.api('connexion', { email: e1, code }); ok(r.ok, 'bon code accepté');
  ok(a.cookies.some(c => /HttpOnly/.test(c) && /SameSite=Lax/.test(c)), 'session protégée'); ok((await a.api('connexion', { email: e1, code })).s === 401, 'code utilisable une seule fois');
  let c = compte(e1); ok(c.nom === 'Jeanne Client' && c.siren === '903341949' && c.cgv_le, 'compte créé avec les bonnes informations'); ok(!sql('select hash from sessions').includes(a.jar.kbp), 'jeton de session jamais stocké en clair');
  r = await a.api('compte'); ok(r.ok && r.statut === 'aucun' && !r.abonne && r.essaiPossible && !r.suivi, 'mon compte : sans abonnement'); ok((await a.api('alertes', { siren: EDF })).s === 403, 'alertes refusées sans abonnement');

  // Codes : force brute
  const b = new Visiteur('3.3.3.3'); await b.api('code', { email: e1 }); const bon = dernierCode(e1); for (let i = 0; i < 5; i++) await b.api('connexion', { email: e1, code: String((+bon + 1 + i) % 1e6).padStart(6, '0') }); ok((await b.api('connexion', { email: e1, code: bon })).s === 401, 'après 5 mauvais essais, même le bon code est refusé');
  await b.api('code', { email: e1 }); sql("update codes set expire_le = now() - interval '1 minute'"); ok((await b.api('connexion', { email: e1, code: dernierCode(e1) })).s === 401, 'code expiré refusé');
  for (let i = 0; i < 4; i++) r = await new Visiteur('3.3.4.' + i).api('code', { email: e1 }); ok(r.s === 429, 'trop de codes pour une même adresse : bloqué');

  // Paiement
  r = await a.api('paiement', {}); ok(r.ok && r.url, 'page de paiement ouverte'); let s = Object.values(etat.stripe.sessions).at(-1), q = s.params;
  ok(q.mode === 'subscription' && q.payment_method_collection === 'always' && q.locale === 'fr' && q.line_items[0].price === 'price_1', 'paiement : bonne offre'); ok(etat.stripe.prix[0].unit_amount === 3990 && etat.stripe.prix[0].currency === 'eur', 'prix : 39,90 €');
  ok(q.adaptive_pricing.enabled === 'false', 'prix toujours en euros'); ok(q.branding_settings.display_name === 'kbis-pascher.fr' && /logo-kbis-pascher\.png$/.test(q.branding_settings.logo.url), 'nom et logo du site sur la page de paiement');
  const h = (+q.subscription_data.trial_end - Date.now() / 1000) / 3600; ok(h > 48 && h < 48.3, 'essai de 48 h'); ok(/Aucun débit pendant 48 h/.test(q.custom_text.submit.message) && /39,90/.test(q.custom_text.submit.message), 'conditions rappelées sur la page de paiement');
  await a.api('paiement', {}); ok(Object.values(etat.stripe.sessions).filter(x => x.status === 'open').length === 1, 'une seule page de paiement ouverte à la fois'); ok(Object.keys(etat.stripe.clients).length === 1, 'un seul client Stripe');
  ok(!(await a.api('compte?synchro=1')).abonne, 'revenir sans payer ne donne pas l’accès'); c = compte(e1); const sub = etat.payer(c.client_stripe); r = await a.api('compte?synchro=1'); ok(r.abonne && r.statut === 'trialing' && r.finEssai, 'après paiement : essai ouvert');
  ok(etat.mails.some(m => m.a === e1 && /essai kbis-pascher.fr a commencé/.test(m.sujet) && /39,90/.test(m.texte)), 'e-mail de bienvenue'); await a.api('compte?synchro=1'); ok(etat.mails.filter(m => /a commencé/.test(m.sujet)).length === 1, 'bienvenue envoyée une seule fois'); ok(etat.mails.some(m => m.a === 'info@kbis-pascher.fr' && /Nouvel essai/.test(m.sujet)), 'éditeur prévenu');
  ok((await a.api('paiement', {})).s === 409, 'deuxième abonnement impossible'); a.ip = '1.1.1.1'; r = await a.api('entreprise?siren=' + autres[6]); ok(r.ok && r.abonne && r.quota === null, 'abonné : fiches illimitées');

  // Alertes
  ok((await a.api('alertes', { siren: EDF })).ok && (await a.api('alertes', { siren: autres[0] })).ok, 'alertes activées'); ok((await a.api('entreprise?siren=' + EDF)).alerte === true, 'fiche : alerte déjà active');
  let t = await taches(); ok(t.ok && t.erreurs === 0 && t.alertes === 0, 'tâches : rien à signaler'); sql("update alertes set verifie_le = now() - interval '1 day'"); t = await taches(); ok(t.verifiees === 2 && t.alertes === 0, 'tâches : 2 entreprises vérifiées, aucun changement');
  etat.entreprises[EDF] = structuredClone(etat.entreprises[EDF]); etat.entreprises[EDF].siege.adresse = '1 PLACE NEUVE 69001 LYON'; etat.panneMail = true; sql("update alertes set verifie_le = now() - interval '1 day'"); t = await taches(); ok(t.alertes === 0, 'e-mail en panne : alerte gardée pour plus tard'); etat.panneMail = false; t = await taches(); const al = etat.mails.filter(m => /une entreprise a changé/.test(m.sujet)); ok(t.alertes === 1 && al.length === 1 && /PLACE NEUVE/.test(al[0].texte) && /WAGRAM/.test(al[0].texte), 'alerte envoyée avec avant et maintenant'); sql("update alertes set verifie_le = now() - interval '1 day'"); t = await taches(); ok(t.alertes === 0, 'même changement : pas de deuxième alerte');
  sql(`insert into alertes select id, lpad(g::text,9,'0'), 'x', '{}'::jsonb from comptes, generate_series(1,48) g where email='${e1}'`); ok((await a.api('alertes', { siren: autres[1] })).s === 400, '51e alerte refusée'); sql("delete from alertes where nom='x'");
  ok((await a.api('alertes', { siren: autres[0], retirer: true })).ok && (await a.api('compte')).alertes.length === 1, 'alerte retirée');

  // Rappel la veille
  t = await taches(); ok(t.rappels === 0, 'pas de rappel trop tôt'); sub.trial_end = sub.current_period_end = Math.floor(Date.now() / 1000) + 20 * 3600; await a.api('compte?synchro=1'); t = await taches(); ok(t.rappels === 1 && etat.mails.some(m => m.a === e1 && /se termine demain/.test(m.sujet)), 'rappel la veille de la fin'); ok((await taches()).rappels === 0, 'rappel envoyé une seule fois');

  // Résiliation
  { const x = await a.api('retractation', { nom: 'Jeanne Client', email: 'autre@exemple.fr' }); ok(x.ok && !x.arret && !sub.cancel_at_period_end, 'rétractation pour une autre adresse : abonnement intact');
    const y = await new Visiteur('8.7.7.9').api('retractation', { nom: 'Pirate Client', email: 'client@exemple.fr' }); ok(y.ok && !y.arret && !sub.cancel_at_period_end, 'un inconnu ne peut pas arrêter l’abonnement d’un client');
    const z = await a.api('retractation', { nom: 'Jeanne Client', email: 'client@exemple.fr' }); ok(z.ok && z.arret && sub.cancel_at_period_end, 'client connecté : abonnement arrêté'); sub.cancel_at_period_end = false; }
  r = await a.api('resilier', {}); ok(r.ok && sub.cancel_at_period_end && /Vous gardez l'accès/.test(r.message), 'résiliation en un clic'); r = await a.api('compte'); ok(r.resiliationPrevue && r.abonne, 'accès gardé jusqu’à la fin'); ok(etat.mails.some(m => /résiliation est enregistrée/.test(m.sujet)), 'confirmation de résiliation par e-mail'); sub.status = 'canceled'; await taches(); r = await a.api('compte'); ok(r.statut === 'canceled' && !r.abonne, 'essai terminé : accès fermé'); ok((await a.api('resilier', {})).s === 409, 'rien à résilier : message clair');
  sql("update alertes set verifie_le = now() - interval '1 day'"); ok((await taches()).verifiees === 0, 'plus d’alertes après la fin');
  r = await a.api('paiement', {}); s = Object.values(etat.stripe.sessions).at(-1); ok(r.ok && !s.params.subscription_data.trial_end, 'essai gratuit une seule fois'); const s2 = etat.payer(c.client_stripe); r = await a.api('compte?synchro=1'); ok(r.statut === 'active' && r.abonne, 'réabonnement payant actif');
  s2.status = 'past_due'; await a.api('compte?synchro=1'); ok(etat.mails.some(m => /Paiement refusé/.test(m.sujet)), 'paiement refusé : client prévenu'); s2.status = 'unpaid'; ok(!(await a.api('compte?synchro=1')).abonne, 'impayé : accès suspendu');
  s2.status = 'active'; await a.api('compte?synchro=1'); etat.stripe.subs.autre = { id: 'autre', customer: c.client_stripe, status: 'active', created: 9e9, current_period_end: 9e9, items: { data: [{ price: { lookup_key: 'autre_site' } }] } }; s2.status = 'canceled'; ok(!(await a.api('compte?synchro=1')).abonne, 'abonnement d’un autre site ignoré');
  ok((await a.api('portail', {})).url && etat.stripe.portails.length === 1, 'espace carte et factures ouvert');

  // Ancien client, éditeur, étanchéité
  etat.stripe.clients.cus_ancien = { id: 'cus_ancien', email: 'ancien@exemple.fr', name: 'Paul Ancien', metadata: { site: 'kbis-pascher.fr' } }; etat.stripe.subs.sub_anc = { id: 'sub_anc', customer: 'cus_ancien', status: 'active', created: 1, current_period_end: Math.floor(Date.now() / 1000) + 9e5, items: { data: [{ price: etat.stripe.prix[0] }] } };
  const d = new Visiteur('5.5.5.5'); await d.api('code', { email: 'ancien@exemple.fr' }); ok((await d.api('connexion', { email: 'ancien@exemple.fr', code: dernierCode('ancien@exemple.fr') })).ok, 'ancien abonné reconnu'); r = await d.api('compte'); ok(r.abonne && r.nom === 'Paul Ancien' && r.alertes.length === 0, 'ancien abonné : abonnement retrouvé, rien des autres');
  const ed = new Visiteur('6.6.6.6'); await ed.api('code', { ...profil, email: 'patron@exemple.fr' }); await ed.api('connexion', { email: 'patron@exemple.fr', code: dernierCode('patron@exemple.fr') }); r = await ed.api('compte'); ok(r.suivi?.comptes.length === 3 && !r.abonne, 'éditeur : suivi visible, lui seul'); ok(!(await d.api('compte')).suivi, 'client : suivi invisible');
  { const x = compte(e1), avant = x.client_stripe; delete etat.stripe.clients[avant]; const p = await a.api('paiement', { cgv: true }); const y = compte(e1); ok(p.ok && p.url && y.client_stripe && y.client_stripe !== avant && y.statut === 'aucun', 'client Stripe disparu : le compte repart proprement'); }
  ok((await a.api('deconnexion', {})).ok && (await a.api('compte')).s === 401, 'déconnexion'); const vol = new Visiteur('7.7.7.7'); vol.jar.kbp = 'x' + d.jar.kbp.slice(1) + 'a'; ok((await vol.api('compte')).s === 401, 'faux jeton refusé'); sql("update sessions set expire_le = now() - interval '1 second'"); ok((await d.api('compte')).s === 401, 'session expirée refusée');

  // Contact
  { const w = new Visiteur('8.7.7.1'), W = (o, h) => w.api('retractation', { nom: 'Zoé Martin', email: 'zoe@exemple.fr', achat: '2026-12-20', ...o }, h); const n = etat.mails.length; let z = await W();
    ok(z.ok && /^R-\d+$/.test(z.reference) && z.accuse && !z.arret, 'rétractation sans compte'); const deux = etat.mails.slice(n); ok(deux.length === 2 && deux.some(m => m.a === 'zoe@exemple.fr' && /20\/12\/2026/.test(JSON.stringify(m))) && deux.some(m => m.a === 'info@kbis-pascher.fr' && /NON arr/.test(JSON.stringify(m))), 'accusé au client et alerte au site');
    for (const x of [{ nom: 'Zoé' }, { nom: '<b>x</b> y' }, { nom: 'www.pirate.fr ici' }, { nom: null }, { email: 'x' }, { achat: '2026-02-31' }, { achat: 'hier' }]) ok((await new Visiteur('8.7.7.2').api('retractation', { nom: 'Zoé Martin', email: 'zoe@exemple.fr', ...x })).s === 400, 'rétractation refusée ' + JSON.stringify(x));
    ok((await W({}, { Origin: 'https://pirate.fr' })).s === 403, 'rétractation depuis un autre site refusée'); await W(); await W(); ok((await W()).s === 429, 'rétractation limitée par adresse'); ok(sql("select count(*) from retractations where email='zoe@exemple.fr'") === '3', 'registre exact');
    etat.panneMail = true; z = await new Visiteur('8.7.7.3').api('retractation', { nom: 'Léa Petit', email: 'lea@exemple.fr' }); etat.panneMail = false; ok(z.ok && z.accuse === false, 'panne e-mail : demande gardée et client prévenu'); }
  const k = new Visiteur('8.8.8.8'), msg = { nom: 'Luc\r\nBcc: x@y.fr', email: 'luc@exemple.fr', sujet: 'Autre question', message: 'Bonjour,\nune question.' }; ok((await k.api('contact', msg)).ok, 'message de contact envoyé'); const m = etat.mails.at(-1); ok(m.a === 'info@kbis-pascher.fr' && /luc@exemple.fr/.test(m.repondre) && !etat.mails.some(x => /x@y.fr/.test(x.a)), 'contact : bon destinataire, pas d’injection'); const nb = etat.mails.length; await k.api('contact', { ...msg, site_web: 'spam' }); ok(etat.mails.length === nb, 'robot ignoré'); for (let i = 0; i < 5; i++) r = await k.api('contact', msg); ok(r.s === 429, 'contact : pas plus de 5 messages par heure');
  etat.panneMail = true; ok((await new Visiteur('8.8.8.9').api('contact', msg)).s === 502, 'panne e-mail : le visiteur est prévenu'); etat.panneMail = false;
} catch (e) { ok(false, 'arrêt : ' + e.stack); }
total(); fin();
