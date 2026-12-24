import { Erreur, OFFRE, compteCourant, inserer, limiter, route, lire, sirenValide, supprimer } from './_commun.js';
import { empreinteEntreprise, entreprise } from './_donnees.js';
import { aJour, abonne } from './_abonnement.js';
export default route('POST', async ({ req, corps }) => {
  const c = await aJour(await compteCourant(req, true)), siren = String(corps.siren || '');
  if (!sirenValide(siren)) throw new Erreur('SIREN invalide.');
  if (corps.retirer) { await supprimer('alertes', { compte_id: c.id, siren }); return {}; }
  if (!abonne(c)) throw new Erreur('Les alertes sont réservées aux abonnés.', 403);
  await limiter(req, 'alerte', 100, 3600);
  const l = await lire('alertes', { compte_id: c.id });
  if (!l.some(a => a.siren === siren) && l.length >= OFFRE.alertesMax) throw new Erreur(`Vous surveillez déjà ${OFFRE.alertesMax} entreprises, c'est le maximum.`);
  const e = empreinteEntreprise(await entreprise(siren, true));
  await inserer('alertes', { compte_id: c.id, siren, nom: e.nom, empreinte: e }, ['compte_id', 'siren']);
  return { message: `Alerte activée. Vous recevrez un e-mail si les données publiques de ${e.nom} changent.` };
});
