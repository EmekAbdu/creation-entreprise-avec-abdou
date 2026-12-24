import { Erreur, OFFRE, base, compteCourant, fichesRestantes, limiter, route, sirenValide } from './_commun.js';
import { entreprise, fiche } from './_donnees.js';
import { aJour, abonne } from './_abonnement.js';
export default route('GET', async ({ req, q }) => {
  const siren = String(q.siren || '');
  if (!sirenValide(siren)) throw new Erreur("Ce numéro SIREN n'est pas valide. Vérifiez les 9 chiffres.");
  await limiter(req, 'fiche', 120, 3600, "Trop de fiches consultées d'affilée. Patientez un peu.");
  const c = await aJour(await compteCourant(req)), acces = abonne(c);
  const epuise = () => new Erreur(`Vous avez consulté vos ${OFFRE.gratuites} fiches gratuites du jour. L'abonnement donne un accès illimité.`, 402, { limite: true });
  if (!acces && (await fichesRestantes(req, siren, true)) < 0) throw epuise();
  const e = await entreprise(siren);
  // La fiche n'est décomptée que si elle existe vraiment
  const quota = acces ? null : await fichesRestantes(req, siren, false);
  if (quota !== null && quota < 0) throw epuise();
  const alerte = acces ? (await base(`alertes?compte_id=eq.${c.id}&siren=eq.${siren}&select=siren`)).length > 0 : false;
  return { fiche: fiche(e), abonne: acces, quota, alerte };
});
