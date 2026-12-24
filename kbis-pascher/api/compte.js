import { OFFRE, base, compteCourant, courriel, dateFr, journalErreur, limiter, route } from './_commun.js';
import { LIBELLES, aJour, bienvenue, vueCompte } from './_abonnement.js';
export default route('GET', async ({ req, q }) => {
  let c = await compteCourant(req, true);
  if (q.synchro) await limiter(req, 'synchro', 30, 600);
  try { c = await aJour(c, Boolean(q.synchro)); await bienvenue(c); } catch (e) { journalErreur(e, 'Stripe'); }
  const alertes = await base(`alertes?compte_id=eq.${c.id}&select=siren,nom,depuis&order=nom`);
  const r = { ...vueCompte(c), prix: OFFRE.prix, alertesMax: OFFRE.alertesMax, alertes: alertes.map(a => ({ siren: a.siren, nom: a.nom, depuis: dateFr(a.depuis) })) };
  // Suivi réservé à l'éditeur du site
  if (process.env.ADMIN_EMAIL && courriel(process.env.ADMIN_EMAIL) === c.email) {
    const l = await base('comptes?select=nom,email,entreprise,statut,fin_essai,fin_periode,resiliation_prevue,cree_le&order=cree_le.desc&limit=200');
    r.suivi = { comptes: l.map(x => ({ nom: x.nom, email: x.email, entreprise: x.entreprise, statut: (LIBELLES[x.statut] || x.statut) + (x.resiliation_prevue ? ' (résiliation prévue)' : ''), fin: dateFr(x.statut === 'trialing' ? x.fin_essai : x.fin_periode), depuis: dateFr(x.cree_le) })), journal: (await base('journal?select=le,ligne&order=id.desc&limit=50')).map(x => `${dateFr(x.le)} : ${x.ligne}`) };
  }
  return r;
});
