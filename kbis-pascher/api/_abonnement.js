// Abonnement : Stripe est la seule référence. Le site relit l'état chez Stripe, il ne croit jamais le navigateur.
import { OFFRE, Erreur, adresse, cle, dateFr, dateHeure, inserer, modifier, noter } from './_commun.js';
import { envoyer } from './_mail.js';
export const SITE = 'kbis-pascher.fr';

const plat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => { const c = p ? `${p}[${k}]` : k; return v === null || v === undefined ? [] : typeof v === 'object' ? plat(v, c) : [[c, String(v)]]; });
export async function stripe(methode, chemin, params = {}, idem, version = '2024-06-20') {
  const k = cle('STRIPE_SECRET_KEY');
  if (!k) throw new Erreur("Le paiement n'est pas encore ouvert sur cette version du site.", 503);
  const corps = new URLSearchParams(plat(params)).toString();
  const r = await fetch(`${adresse('STRIPE_ESSAI', 'https://api.stripe.com')}/v1/${chemin}${methode === 'GET' && corps ? '?' + corps : ''}`, {
    method: methode, body: methode === 'GET' ? undefined : corps, signal: AbortSignal.timeout(20000),
    headers: { Authorization: `Bearer ${k}`, 'Stripe-Version': version, ...(methode === 'GET' ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }), ...(idem ? { 'Idempotency-Key': idem } : {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`Stripe ${r.status} ${chemin.split('/')[0]}: ${j?.error?.message || ''}`); e.code = j?.error?.code; e.http = r.status; throw e; }
  return j;
}

/* Mise en place automatique : prix mensuel et espace client, retrouvés s'ils existent déjà */
let prixId, portailId;
export async function prix() {
  if (prixId) return prixId;
  const l = await stripe('GET', 'prices', { lookup_keys: ['kbp_mensuel_3990'], active: true, limit: 1 });
  const p = l.data[0];
  if (p) {
    if (p.unit_amount !== OFFRE.centimes || p.currency !== 'eur' || p.recurring?.interval !== 'month') throw new Error('Prix Stripe différent de l’offre affichée');
    return (prixId = p.id);
  }
  const produit = await stripe('POST', 'products', { name: 'Abonnement kbis-pascher.fr', description: 'Fiches entreprises illimitées et alertes de modification', metadata: { site: SITE } }, 'kbp3-produit');
  return (prixId = (await stripe('POST', 'prices', { product: produit.id, currency: 'eur', unit_amount: OFFRE.centimes, recurring: { interval: 'month' }, lookup_key: 'kbp_mensuel_3990', nickname: `Mensuel ${OFFRE.prix}` }, 'kbp3-prix')).id);
}
export async function portail(racine) {
  if (portailId) return portailId;
  const l = await stripe('GET', 'billing_portal/configurations', { active: true, limit: 100 });
  const p = l.data.find(x => x.metadata?.site === SITE);
  if (p) return (portailId = p.id);
  return (portailId = (await stripe('POST', 'billing_portal/configurations', {
    metadata: { site: SITE }, default_return_url: `${racine}/mon-compte/`,
    business_profile: { headline: 'kbis-pascher.fr, votre abonnement', privacy_policy_url: 'https://kbis-pascher.fr/confidentialite/', terms_of_service_url: 'https://kbis-pascher.fr/cgv/' },
    features: { invoice_history: { enabled: true }, payment_method_update: { enabled: true }, customer_update: { enabled: true, allowed_updates: ['address', 'name', 'tax_id'] }, subscription_cancel: { enabled: true, mode: 'at_period_end' } },
  })).id);
}

const ACCES = ['trialing', 'active', 'past_due'], date = s => (s ? new Date(s * 1000).toISOString() : null);
export const abonne = c => Boolean(c && ACCES.includes(c.statut) && (!c.fin_periode || Date.parse(c.fin_periode) > Date.now() - 3 * 864e5));
export const LIBELLES = { trialing: 'Essai gratuit en cours', active: 'Abonnement actif', past_due: 'Paiement en retard', canceled: 'Abonnement terminé', unpaid: 'Impayé', incomplete: 'Paiement non finalisé', incomplete_expired: 'Paiement non finalisé', paused: 'En pause', aucun: "Pas d'abonnement" };
const RANG = { active: 5, trialing: 5, past_due: 4, unpaid: 3, incomplete: 2, paused: 2, canceled: 1, incomplete_expired: 0 };

export async function abonnementsDuSite(client) {
  const l = await stripe('GET', 'subscriptions', { customer: client, status: 'all', limit: 100 });
  // Le compte Stripe sert à plusieurs sites : on ne regarde que l'offre de celui-ci
  return l.data.filter(s => s.items?.data?.some(i => i.price?.lookup_key === 'kbp_mensuel_3990'));
}
export async function synchroniser(c) {
  if (!c?.client_stripe) return c;
  let liste;
  try { liste = await abonnementsDuSite(c.client_stripe); } catch (e) {
    if (e.code !== 'resource_missing') throw e;
    // Client inconnu de Stripe (créé pendant les essais, ou supprimé) : le compte repart sans client
    return (await modifier('comptes', { id: c.id }, { client_stripe: null, abonnement_stripe: null, statut: 'aucun', fin_essai: null, fin_periode: null, resiliation_prevue: false, paiement_ouvert_le: null, synchro_le: new Date().toISOString() }))[0] || c;
  }
  const s = liste.sort((a, b) => (RANG[b.status] ?? 0) - (RANG[a.status] ?? 0) || b.created - a.created)[0];
  const maj = { synchro_le: new Date().toISOString() };
  if (s) Object.assign(maj, {
    abonnement_stripe: s.id, statut: s.status, fin_essai: date(s.trial_end), fin_periode: date(s.current_period_end ?? s.items.data[0]?.current_period_end),
    resiliation_prevue: Boolean(s.cancel_at_period_end || s.cancel_at) && ACCES.includes(s.status), essai_utilise: true, paiement_ouvert_le: null,
  });
  const n = (await modifier('comptes', { id: c.id }, maj))[0] || c;
  if (s && s.status !== c.statut) {
    await noter(`${c.email} : ${LIBELLES[c.statut] || c.statut} → ${LIBELLES[s.status] || s.status}`);
    if (s.status === 'past_due') await envoyer(c.email, 'Paiement refusé sur kbis-pascher.fr', `Bonjour,\n\nLe paiement de votre abonnement kbis-pascher.fr n'a pas pu être effectué.\nPour garder l'accès, mettez votre carte à jour depuis votre compte :\nhttps://kbis-pascher.fr/mon-compte/`);
  }
  return n;
}
// Relit chez Stripe si la période est passée ou si un paiement vient d'être ouvert
export async function aJour(c, force = false) {
  if (!c?.client_stripe) return c;
  const vieux = !c.synchro_le || Date.parse(c.synchro_le) < Date.now() - 600e3;
  const passe = c.fin_periode && Date.parse(c.fin_periode) < Date.now() && ACCES.includes(c.statut);
  return force || (vieux && (passe || c.paiement_ouvert_le)) ? synchroniser(c) : c;
}
// Un abonné de l'ancien site retrouve son abonnement avec la même adresse e-mail
export async function clientExistant(email) {
  if (!cle('STRIPE_SECRET_KEY')) return null;
  const l = await stripe('GET', 'customers', { email, limit: 100 });
  return l.data.find(x => x.metadata?.site === SITE) || null;
}
export async function bienvenue(c) {
  if (c.bienvenue_le || c.statut !== 'trialing') return;
  // La date est posée d'abord : deux demandes simultanées n'envoient qu'un seul e-mail
  const pris = await modifier('comptes', { id: c.id, bienvenue_le: null }, { bienvenue_le: new Date().toISOString() });
  if (!pris.length) return;
  const ok = await envoyer(c.email, 'Votre essai kbis-pascher.fr a commencé', `Bonjour ${c.nom},\n\nVotre essai gratuit de ${OFFRE.essaiHeures} heures a commencé. Il se termine le ${dateHeure(c.fin_essai)}.\nSans résiliation avant cette date, l'abonnement continue à ${OFFRE.prix} par mois (${OFFRE.tva}).\nNous vous enverrons un rappel la veille.\n\nVotre compte et la résiliation en un clic :\nhttps://kbis-pascher.fr/mon-compte/\n\nVous vous connectez avec votre adresse e-mail : un code vous est envoyé à chaque fois, il n'y a pas de mot de passe à retenir.`);
  if (!ok) await modifier('comptes', { id: c.id }, { bienvenue_le: null });
  else await envoyer('info@kbis-pascher.fr', 'Nouvel essai sur kbis-pascher.fr', `Nouvel essai : ${c.nom} <${c.email}>\nEntreprise : ${c.entreprise || 'non indiquée'}\nSIREN : ${c.siren || 'non indiqué'}`);
}
export const vueCompte = c => ({
  nom: c.nom, email: c.email, statut: c.statut, statutTexte: LIBELLES[c.statut] || c.statut, abonne: abonne(c), essaiPossible: !c.essai_utilise,
  finEssai: c.statut === 'trialing' ? dateHeure(c.fin_essai) : '', finPeriode: dateFr(c.fin_periode), resiliationPrevue: c.resiliation_prevue, aUnClientStripe: Boolean(c.client_stripe && c.abonnement_stripe),
});
export { inserer };
