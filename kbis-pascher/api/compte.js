import { OFFRE, compteCourant, courriel, dateFr, journalErreur, limiter, route, sql } from './_commun.js';
import { LIBELLES, aJour, bienvenue, vueCompte } from './_abonnement.js';
export default route('GET', async ({ req, q }) => {
  let c = await compteCourant(req, true);
  if (q.synchro) await limiter(req, 'synchro', 30, 600);
  try { c = await aJour(c, Boolean(q.synchro)); await bienvenue(c); } catch (e) { journalErreur(e, 'Stripe'); }
  const alertes = await sql('select siren, nom, depuis from alertes where compte_id = $1 order by nom', [c.id]);
  const r = { ...vueCompte(c), prix: OFFRE.prix, alertesMax: OFFRE.alertesMax, alertes: alertes.map(a => ({ siren: a.siren, nom: a.nom, depuis: dateFr(a.depuis) })) };
  // Suivi réservé à l'éditeur du site
  if (process.env.ADMIN_EMAIL && courriel(process.env.ADMIN_EMAIL) === c.email) {
    const l = await sql('select nom, email, entreprise, statut, fin_essai, fin_periode, resiliation_prevue, cree_le from comptes order by cree_le desc limit 200');
    r.suivi = { comptes: l.map(x => ({ nom: x.nom, email: x.email, entreprise: x.entreprise, statut: (LIBELLES[x.statut] || x.statut) + (x.resiliation_prevue ? ' (résiliation prévue)' : ''), fin: dateFr(x.statut === 'trialing' ? x.fin_essai : x.fin_periode), depuis: dateFr(x.cree_le) })), journal: (await sql('select le, ligne from journal order by id desc limit 50')).map(x => `${dateFr(x.le)} : ${x.ligne}`) };
  }
  return r;
});
