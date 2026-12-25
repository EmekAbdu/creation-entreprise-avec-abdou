// Rétractation en ligne (articles L221-21 et D221-5 du Code de la consommation) : ouverte sans compte, enregistrée, puis confirmée par e-mail
import { CONTACT, Erreur, compteCourant, courriel, dateFr, dateHeure, inserer, journalErreur, limiter, noter, route, sha, texte, exigerBase } from './_commun.js';
import { abonnementsDuSite, stripe, synchroniser } from './_abonnement.js';
import { envoyer } from './_mail.js';
export default route('POST', async ({ req, corps }) => {
  exigerBase();
  const nom = texte(corps.nom, 100), email = courriel(corps.email), achat = texte(corps.achat, 10);
  if (!/^(?=.*\p{L} \p{L})[\p{L}\p{M}' ’-]{3,100}$/u.test(nom)) throw new Erreur('Écrivez votre prénom et votre nom, en lettres.');
  if (!email) throw new Erreur('Écrivez une adresse e-mail valide.');
  if (achat && (!/^20\d\d-\d\d-\d\d$/.test(achat) || Number.isNaN(Date.parse(achat)) || new Date(achat).toISOString().slice(0, 10) !== achat)) throw new Erreur("Vérifiez la date de souscription.");
  await limiter(req, 'retract', 6, 3600, `Trop de demandes. Réessayez dans une heure ou écrivez à ${CONTACT}.`);
  await limiter(req, 'retract-mail', 3, 3600, `Trop de demandes pour cette adresse. Réessayez dans une heure ou écrivez à ${CONTACT}.`, sha(email).slice(0, 32));
  const [d] = await inserer('retractations', { nom, email, achat: achat || null });
  const ref = `R-${d.id}`, quand = dateHeure(d.recue_le);
  // Client connecté : on arrête aussi l'abonnement, pour qu'aucun paiement ne parte en attendant
  let arret = false;
  try {
    const c = await compteCourant(req);
    if (c?.client_stripe && c.email === email) {
      const actifs = (await abonnementsDuSite(c.client_stripe)).filter(s => ['active', 'trialing', 'past_due', 'unpaid'].includes(s.status));
      for (const s of actifs) if (!s.cancel_at_period_end) await stripe('POST', `subscriptions/${s.id}`, { cancel_at_period_end: true });
      arret = actifs.length > 0; if (arret) await synchroniser(c);
    }
  } catch (e) { arret = false; journalErreur(e, 'rétractation'); }
  const contenu = `Nom : ${nom}\nE-mail : ${email}${achat ? `\nDate de souscription : ${dateFr(achat)}` : ''}\nRéférence : ${ref}`;
  await noter(`${email} : rétractation ${ref}`);
  const [accuse] = await Promise.all([
    envoyer(email, 'Votre rétractation est bien reçue', `Bonjour,\n\nNous avons reçu votre déclaration le ${quand} (heure de Paris) :\n\n« Je vous notifie ma rétractation du contrat portant sur l'abonnement kbis-pascher.fr. »\n\n${contenu}\n\n${arret ? 'Votre abonnement est arrêté : aucun nouveau paiement ne sera prélevé.\n\n' : ''}Si votre droit de rétractation est ouvert, nous vous remboursons dans les 14 jours, sur votre moyen de paiement.\n\nVous n'êtes pas à l'origine de cette demande ? Répondez à ce message.`),
    envoyer(CONTACT, `[kbis-pascher.fr] Rétractation ${ref} à traiter`, `Reçue le ${quand}.\n\n${contenu}\nAbonnement : ${arret ? 'arrêté automatiquement, plus aucun paiement' : 'NON arrêté : à vérifier tout de suite dans Stripe'}\n\nÀ faire : vérifier la date de souscription dans Stripe et rembourser sous 14 jours si la demande est dans les délais.`, email),
  ]);
  return { reference: ref, accuse, arret };
});
