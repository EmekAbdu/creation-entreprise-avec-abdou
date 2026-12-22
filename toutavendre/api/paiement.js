import { OPTIONS, SITE_URL, cleServeur, cleStripe, utilisateurDepuisJeton, base, stripe, repondre, lireCorps } from './_commun.js';

// Crée une page de paiement Stripe pour une option payante sur une annonce
export default async function handler(req, res) {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non autorisée' });
  if (!cleServeur() || !cleStripe()) return repondre(res, 503, { erreur: 'Le paiement en ligne sera disponible très bientôt.' });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: 'Connectez-vous pour continuer.' });
    const { annonceId, option, accordExecution } = await lireCorps(req);
    const opt = OPTIONS[option];
    if (!opt || !/^[0-9a-f-]{36}$/.test(annonceId || '')) return repondre(res, 400, { erreur: 'Demande invalide.' });
    if (accordExecution !== true) return repondre(res, 400, { erreur: "Cochez la case d'accord pour continuer." });

    const [a] = await base(`annonces?id=eq.${annonceId}&select=id,titre,vendeur_id,statut,verif,site`);
    if (!a || a.vendeur_id !== user.id || a.site !== 'toutavendre') return repondre(res, 403, { erreur: 'Cette annonce ne vous appartient pas.' });
    if (a.statut !== 'en_ligne' || a.verif !== 'validee') return repondre(res, 400, { erreur: "L'annonce doit être en ligne." });

    const session = await stripe('checkout/sessions', {
      mode: 'payment',
      locale: 'fr',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': String(opt.centimes),
      'line_items[0][price_data][product_data][name]': `toutavendre — ${opt.nom}`,
      'line_items[0][price_data][product_data][description]': `Annonce : ${a.titre}`.slice(0, 250),
      customer_email: user.email || '',
      client_reference_id: a.id,
      'metadata[site]': 'toutavendre',
      'metadata[annonce_id]': a.id,
      'metadata[option]': option,
      'metadata[user_id]': user.id,
      'payment_intent_data[description]': `toutavendre — ${opt.nom}`,
      success_url: `${SITE_URL}/paiement/retour?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/booster/${a.id}?annule=1`,
    });
    await base('paiements', { method: 'POST', body: JSON.stringify({ annonce_id: a.id, user_id: user.id, option, montant_centimes: opt.centimes, stripe_session_id: session.id }) });
    return repondre(res, 200, { url: session.url });
  } catch (e) {
    console.error(e);
    return repondre(res, 500, { erreur: 'Le paiement n’a pas pu démarrer. Réessayez dans quelques minutes.' });
  }
}
