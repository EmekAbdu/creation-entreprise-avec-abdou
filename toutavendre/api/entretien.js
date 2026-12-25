import { SITE_URL, SUPABASE_URL, cleServeur, cleStripe, base, repondre, supprimerFichier, journal } from './_commun.js';
import { mailActif, prevenirMembre } from './_mail.js';
import { filigraneOk } from './_filigrane.js';
import { confirmer, synchroniserForfait } from './_paiements.js';

export const config = { maxDuration: 60 };
const ilYA = jours => new Date(Date.now() - jours * 86400000).toISOString();

// Passage automatique chaque nuit (voir « crons » dans vercel.json). Sans danger s'il est appelé par quelqu'un d'autre :
// il ne fait que relire Stripe et la base, et pas plus d'une fois par heure.
export default async function handler(req, res) {
  if (!cleServeur()) return repondre(res, 503, { erreur: 'Indisponible' });
  try {
    const pris = await base(`reglages?site=eq.toutavendre&entretien_le=lt.${ilYA(1 / 24)}`, { method: 'PATCH', body: JSON.stringify({ entretien_le: new Date().toISOString() }) });
    // Début de la clé seulement, celui que Supabase affiche lui-même : dit laquelle est en service
    console.log('Clé en service :', cleServeur().slice(0, 15) + '…');
    console.log('Filigrane :', await filigraneOk().catch(e => { journal(e); return false; }) ? 'en service' : 'EN PANNE');
    if (!pris?.length) return repondre(res, 200, { fait: false });
    const bilan = { paiements: 0, forfaits: 0, photos: 0, rappels: 0, erreurs: 0 };
    if (cleStripe()) {
      // Paiements réussis dont la fenêtre a été fermée avant le retour sur le site
      for (const p of await base(`paiements?statut=in.(en_attente,paye)&stripe_session_id=not.is.null&cree_le=gt.${ilYA(4)}&select=*&limit=100`)) {
        try { if (await confirmer(p) === 'applique') bilan.paiements++; } catch (e) { bilan.erreurs++; journal(e); }
      }
      // Forfaits : mois suivant payé, carte refusée, arrêt
      for (const f of await base(`forfaits?statut=neq.termine&select=stripe_abonnement&order=maj_le&limit=100`)) {
        try { await synchroniserForfait(f.stripe_abonnement); bilan.forfaits++; } catch (e) { bilan.erreurs++; journal(e); }
      }
    }
    // Photos supplémentaires jamais payées : effacées après 30 jours
    for (const ph of await base(`photos?verif=eq.a_payer&cree_le=lt.${ilYA(30)}&select=id,chemin&limit=200`)) {
      await supprimerFichier('photos-attente', ph.chemin);
      await base(`photos?id=eq.${ph.id}&verif=eq.a_payer`, { method: 'DELETE' });
      bilan.photos++;
    }
    // Demandes de contact de plus d'un an ; les rétractations servent de preuve et sont gardées 5 ans
    await base(`contacts?site=eq.toutavendre&message=not.like.${encodeURIComponent('RÉTRACTATION')}*&cree_le=lt.${ilYA(365)}`, { method: 'DELETE' });
    await base(`contacts?site=eq.toutavendre&cree_le=lt.${ilYA(1826)}`, { method: 'DELETE' });
    // Professionnels : un seul e-mail par vendeur quand ses annonces arrivent au bout des 60 jours
    if (mailActif()) bilan.rappels = await rappeler();
    return repondre(res, 200, { fait: true, ...bilan });
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: 'Entretien interrompu' });
  }
}

const euros = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
async function rappeler() {
  const dans = j => new Date(Date.now() + j * 86400000).toISOString();
  const liste = await base(`annonces?site=eq.toutavendre&statut=eq.en_ligne&forfait=is.false&rappel_le=is.null&expire_le=gt.${dans(0)}&expire_le=lt.${dans(4)}&select=id,titre,vendeur_id,expire_le,offerte,prix_publication&order=expire_le&limit=500`);
  if (!liste.length) return 0;
  const [r] = await base('reglages?site=eq.toutavendre&select=lancement,remise');
  const parVendeur = Map.groupBy(liste, a => a.vendeur_id);
  let envoyes = 0;
  for (const [id, annonces] of [...parVendeur].slice(0, 40)) {
    const u = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${id}`, { headers: { apikey: cleServeur(), Authorization: `Bearer ${cleServeur()}` } }).then(x => (x.ok ? x.json() : null)).catch(() => null);
    if (!u?.email) continue;
    const n = annonces.length;
    const lignes = annonces.slice(0, 30).map(a => `- ${a.titre} (jusqu'au ${new Date(a.expire_le).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })})${r.lancement ? '' : ` : ${euros(a.prix_publication)} pour 60 jours de plus${a.offerte && r.remise ? `, remise de ${r.remise} % comprise` : ''}`}`).join('\n');
    const texte = `Bonjour,

${n > 1 ? `${n} de vos annonces arrivent` : 'Une de vos annonces arrive'} bientôt au bout de ${n > 1 ? 'leur' : 'sa'} période de publication sur toutavendre :

${lignes}${n > 30 ? `\n- et ${n - 30} autres` : ''}

${r.lancement ? 'Vous pouvez encore les prolonger gratuitement de 60 jours :' : 'Pour les garder en ligne :'}
${SITE_URL}/publier

Si vous ne faites rien, ${n > 1 ? 'elles ne seront plus visibles' : 'elle ne sera plus visible'} après cette date. Rien n'est débité automatiquement.

L'équipe toutavendre
${SITE_URL}/contact`;
    if (await prevenirMembre(u.email, `${n > 1 ? 'Vos annonces' : 'Votre annonce'} sur toutavendre arrive${n > 1 ? 'nt' : ''} à échéance`, texte)) {
      for (let i = 0; i < n; i += 50) await base(`annonces?id=in.(${annonces.slice(i, i + 50).map(a => a.id).join(',')})`, { method: 'PATCH', body: JSON.stringify({ rappel_le: new Date().toISOString() }) });
      envoyes++;
    }
  }
  return envoyes;
}
