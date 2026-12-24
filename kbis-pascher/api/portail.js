import { Erreur, compteCourant, limiter, route, site } from './_commun.js';
import { portail, stripe } from './_abonnement.js';
export default route('POST', async ({ req }) => {
  const c = await compteCourant(req, true);
  await limiter(req, 'portail', 20, 3600);
  if (!c.client_stripe) throw new Erreur('Aucun abonnement associé à ce compte.', 404);
  const racine = site(req);
  return { url: (await stripe('POST', 'billing_portal/sessions', { customer: c.client_stripe, configuration: await portail(racine), return_url: `${racine}/mon-compte/?synchro=1`, locale: 'fr' })).url };
});
