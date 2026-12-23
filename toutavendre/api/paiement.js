import { OPTIONS, FORFAIT, SITE_URL, cleServeur, cleStripe, utilisateurDepuisJeton, base, stripe, repondre, lireCorps, journal } from './_commun.js';
import { fermerAnciens } from './_paiements.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
class Refus extends Error { constructor(statut, texte) { super(texte); this.statut = statut; } }

// Calcule ce qui est à payer. Le prix vient toujours du serveur ou de la base, jamais du navigateur.
async function preparer(user, { option, annonceId, annonces }) {
  if (option === 'forfait') {
    const [p] = await base(`profils?id=eq.${user.id}&select=pro,site`);
    if (!p?.pro || p.site !== 'toutavendre') throw new Refus(403, 'Le forfait est réservé aux comptes professionnels.');
    const [f] = await base(`forfaits?user_id=eq.${user.id}&statut=neq.termine&fin=gt.${new Date().toISOString()}&select=user_id`);
    if (f) throw new Refus(409, 'Vous avez déjà un forfait en cours.');
    return { total: FORFAIT.centimes, lignes: [{ nom: `${FORFAIT.nom} (jusqu'à 200 annonces en ligne)`, prix: FORFAIT.centimes, nb: 1 }], retour: '/publier' };
  }
  const ids = option === 'insertion' ? [...new Set(Array.isArray(annonces) ? annonces : [])] : [annonceId];
  if (!ids.length || ids.length > 200 || !ids.every(i => typeof i === 'string' && UUID.test(i))) throw new Refus(400, 'Demande invalide.');
  const liste = [];
  for (let i = 0; i < ids.length; i += 50) liste.push(...await base(`annonces?id=in.(${ids.slice(i, i + 50).join(',')})&select=id,titre,vendeur_id,statut,verif,site,expire_le,photos_payees,forfait,offerte,prix_publication,categorie_id,categories(nom,prix_photos)`));
  if (liste.length !== ids.length || liste.some(a => a.vendeur_id !== user.id || a.site !== 'toutavendre')) throw new Refus(403, 'Cette annonce ne vous appartient pas.');
  if (liste.some(a => a.statut === 'bloquee')) throw new Refus(400, 'Une annonce bloquée ne peut pas être payée.');
  const [a] = liste;
  const enLigne = x => x.statut === 'en_ligne' && x.verif === 'validee' && (!x.expire_le || new Date(x.expire_le) > new Date());

  if (option === 'photos') {
    if (a.expire_le) throw new Refus(400, 'Les 15 photos sont déjà comprises dans une annonce professionnelle.');
    const prix = a.categories.prix_photos;
    if (!prix) throw new Refus(400, 'Les 15 photos sont gratuites dans cette catégorie.');
    if (a.photos_payees >= prix) throw new Refus(409, 'Le pack de photos est déjà payé pour cette annonce.');
    return { total: prix, annonce: a.id, lignes: [{ nom: `10 photos supplémentaires — ${a.categories.nom}`, prix, nb: 1 }], detail: a.titre, retour: `/photos-plus/${a.id}` };
  }
  if (option === 'insertion') {
    const [r] = await base('reglages?site=eq.toutavendre&select=lancement');
    if (r?.lancement) throw new Refus(409, 'Pendant le lancement, vos annonces sont gratuites : rechargez la page.');
    const bientot = Date.now() + 7 * 86400000; // renouvellement possible dans les 7 derniers jours
    if (liste.some(x => !x.expire_le || x.statut !== 'en_ligne' || new Date(x.expire_le) > (x.forfait ? new Date() : bientot))) throw new Refus(409, 'Une de ces annonces est déjà en ligne : rechargez la page.');
    const groupes = {};
    for (const x of liste) (groupes[x.categorie_id + '-' + x.offerte] ||= { nom: `Annonce professionnelle 60 jours — ${x.categories.nom}${x.offerte ? ' (remise de bienvenue)' : ''}`, prix: x.prix_publication, nb: 0 }).nb++;
    const lignes = Object.values(groupes);
    if (lignes.some(l => !(l.prix > 0))) throw new Refus(400, 'Prix indisponible pour cette catégorie.');
    return { total: lignes.reduce((t, l) => t + l.prix * l.nb, 0), annonce: liste.length === 1 ? a.id : null, lignes, details: liste.map(x => ({ a: x.id, c: x.categorie_id, p: x.prix_publication })), retour: '/publier' };
  }
  const opt = OPTIONS[option];
  if (!opt) throw new Refus(400, 'Demande invalide.');
  if (!enLigne(a)) throw new Refus(400, "L'annonce doit être en ligne.");
  return { total: opt.centimes, annonce: a.id, lignes: [{ nom: opt.nom, prix: opt.centimes, nb: 1 }], detail: a.titre, retour: `/booster/${a.id}` };
}

// Crée la page de paiement Stripe
export default async function handler(req, res) {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non autorisée' });
  if (!cleServeur() || !cleStripe()) return repondre(res, 503, { erreur: 'Le paiement en ligne sera disponible très bientôt.' });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: 'Connectez-vous pour continuer.' });
    const corps = await lireCorps(req);
    if (corps.accordExecution !== true) return repondre(res, 400, { erreur: "Cochez la case d'accord pour continuer." });
    if (!['forfait', 'insertion', 'photos', ...Object.keys(OPTIONS)].includes(corps.option)) return repondre(res, 400, { erreur: 'Demande invalide.' });
    await fermerAnciens(user.id, corps.option);
    const c = await preparer(user, corps);
    const mensuel = corps.option === 'forfait';

    const [p] = await base('paiements', { method: 'POST', body: JSON.stringify({ annonce_id: c.annonce || null, user_id: user.id, option: corps.option, montant_centimes: c.total, details: c.details || null, facture_lignes: c.lignes }) });
    const params = {
      mode: mensuel ? 'subscription' : 'payment',
      locale: 'fr',
      customer_email: user.email || '',
      client_reference_id: p.id,
      billing_address_collection: corps.option === 'insertion' || mensuel ? 'required' : 'auto',
      'metadata[site]': 'toutavendre',
      'metadata[paiement_id]': p.id,
      'metadata[option]': corps.option,
      success_url: `${SITE_URL}/paiement/retour?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}${c.retour}?annule=1`,
    };
    c.lignes.forEach((l, i) => {
      params[`line_items[${i}][quantity]`] = String(l.nb);
      params[`line_items[${i}][price_data][currency]`] = 'eur';
      params[`line_items[${i}][price_data][unit_amount]`] = String(l.prix);
      params[`line_items[${i}][price_data][product_data][name]`] = `toutavendre — ${l.nom}`;
      if (c.detail) params[`line_items[${i}][price_data][product_data][description]`] = `Annonce : ${c.detail}`.slice(0, 250);
      if (mensuel) params[`line_items[${i}][price_data][recurring][interval]`] = 'month';
    });
    if (mensuel) {
      params['subscription_data[metadata][site]'] = 'toutavendre';
      params['subscription_data[metadata][user_id]'] = user.id;
      params['subscription_data[description]'] = 'toutavendre — Forfait Pro';
    } else params['payment_intent_data[description]'] = `toutavendre — ${c.lignes[0].nom}`.slice(0, 200);
    const session = await stripe('checkout/sessions', params);
    await base(`paiements?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ stripe_session_id: session.id }) });
    return repondre(res, 200, { url: session.url });
  } catch (e) {
    if (e instanceof Refus) return repondre(res, e.statut, { erreur: e.message });
    journal(e);
    return repondre(res, 500, { erreur: 'Le paiement n’a pas pu démarrer. Réessayez dans quelques minutes.' });
  }
}
