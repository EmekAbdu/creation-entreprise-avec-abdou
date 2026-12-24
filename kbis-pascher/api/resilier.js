// Résiliation en un clic : l'accès reste ouvert jusqu'à la fin de l'essai ou du mois payé
import { Erreur, compteCourant, dateHeure, limiter, noter, route } from './_commun.js';
import { abonnementsDuSite, stripe, synchroniser } from './_abonnement.js';
import { envoyer } from './_mail.js';
export default route('POST', async ({ req }) => {
  let c = await compteCourant(req, true);
  await limiter(req, 'resil', 10, 3600);
  if (!c.client_stripe) throw new Erreur('Aucun abonnement associé à ce compte.', 404);
  const actifs = (await abonnementsDuSite(c.client_stripe)).filter(s => ['active', 'trialing', 'past_due', 'unpaid'].includes(s.status));
  if (!actifs.length) throw new Erreur("Il n'y a pas d'abonnement en cours à résilier.", 409);
  for (const s of actifs) if (!s.cancel_at_period_end) await stripe('POST', `subscriptions/${s.id}`, { cancel_at_period_end: true });
  c = await synchroniser(c);
  const fin = dateHeure(c.statut === 'trialing' ? c.fin_essai : c.fin_periode);
  await noter(`${c.email} : résiliation demandée`);
  await envoyer(c.email, 'Votre résiliation est enregistrée', `Bonjour,\n\nVotre abonnement kbis-pascher.fr est résilié. Vous gardez l'accès jusqu'au ${fin}. Aucun nouveau paiement ne sera prélevé.\n\nVous pouvez revenir quand vous voulez : https://kbis-pascher.fr/mon-compte/`);
  return { message: `Résiliation enregistrée. Vous gardez l'accès jusqu'au ${fin}, sans nouveau paiement.` };
});
