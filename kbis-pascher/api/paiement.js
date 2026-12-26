import { Erreur, OFFRE, compteCourant, exigerBase, limiter, modifier, route, site } from './_commun.js';
import { SITE, abonne, abonnementsDuSite, prix, stripe, synchroniser } from './_abonnement.js';
export default route('POST', async ({ req, corps }) => {
  exigerBase();
  let c = await compteCourant(req, true);
  await limiter(req, 'paie', 10, 3600);
  if (corps.cgv === true) c = (await modifier('comptes', { id: c.id }, { cgv_le: new Date().toISOString() }))[0];
  if (!c.cgv_le) throw new Erreur("Merci d'accepter les conditions générales de vente.");
  if (c.client_stripe) c = await synchroniser(c);
  if (!c.client_stripe) {
    const s = await stripe('POST', 'customers', { email: c.email, name: c.nom, metadata: { site: SITE, compte: c.id, entreprise: c.entreprise, siren: c.siren }, preferred_locales: ['fr'] }, `kbp3-client-${c.id}-${Math.floor(Date.now() / 6e4)}`);
    c = (await modifier('comptes', { id: c.id }, { client_stripe: s.id }))[0];
  }
  if (abonne(c)) throw new Erreur('Votre abonnement est déjà actif.', 409, { actif: true });
  // Une seule page de paiement ouverte à la fois : impossible de s'abonner deux fois
  for (const s of (await stripe('GET', 'checkout/sessions', { customer: c.client_stripe, status: 'open', limit: 20 })).data) await stripe('POST', `checkout/sessions/${s.id}/expire`).catch(() => {});
  if ((await abonnementsDuSite(c.client_stripe)).some(s => ['active', 'trialing', 'past_due'].includes(s.status))) throw new Erreur('Votre abonnement est déjà actif.', 409, { actif: true });
  const essai = !c.essai_utilise, racine = site(req);
  const suite = `${OFFRE.prix}/mois (${OFFRE.tva}), résiliable à tout moment depuis votre compte.`;
  const s = await stripe('POST', 'checkout/sessions', {
    mode: 'subscription', customer: c.client_stripe, client_reference_id: c.id, line_items: [{ price: await prix(), quantity: 1 }], metadata: { site: SITE },
    subscription_data: { metadata: { site: SITE, compte: c.id }, ...(essai ? { trial_end: Math.floor(Date.now() / 1000) + OFFRE.essaiHeures * 3600 + 600 } : {}) },
    payment_method_collection: 'always', billing_address_collection: 'required', customer_update: { address: 'auto', name: 'auto' }, tax_id_collection: { enabled: true }, locale: 'fr',
    // Le prix reste en euros partout, même pour un client à l'étranger ; la page porte le nom et le logo de ce site
    adaptive_pricing: { enabled: false },
    branding_settings: { display_name: SITE, logo: { type: 'url', url: `${racine}/images/logo-kbis-pascher.png` }, icon: { type: 'url', url: `${racine}/apple-touch-icon.png` }, button_color: '#0f7a43' },
    custom_text: { submit: { message: 'Commande avec obligation de paiement. ' + (essai ? `Aucun débit pendant ${OFFRE.essaiHeures} h. Ensuite ${suite}` : suite) } },
    success_url: `${racine}/mon-compte/?bienvenue=1`, cancel_url: `${racine}/abonnement/?annule=1`,
  }, undefined, '2025-09-30.clover');
  await modifier('comptes', { id: c.id }, { paiement_ouvert_le: new Date().toISOString() });
  return { url: s.url };
});
