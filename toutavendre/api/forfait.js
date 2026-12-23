import { cleServeur, cleStripe, utilisateurDepuisJeton, base, stripe, repondre, lireCorps, journal } from './_commun.js';
import { synchroniserForfait } from './_paiements.js';

// Le professionnel arrête son forfait (il reste valable jusqu'à la fin du mois payé) ou annule cet arrêt
export default async function handler(req, res) {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non autorisée' });
  if (!cleServeur() || !cleStripe()) return repondre(res, 503, { erreur: 'Service indisponible.' });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: 'Connectez-vous pour continuer.' });
    const { action } = await lireCorps(req);
    if (!['arreter', 'reprendre'].includes(action)) return repondre(res, 400, { erreur: 'Demande invalide.' });
    const [f] = await base(`forfaits?user_id=eq.${user.id}&select=stripe_abonnement,statut`);
    if (!f || f.statut === 'termine') return repondre(res, 404, { erreur: "Vous n'avez pas de forfait en cours." });
    await stripe(`subscriptions/${f.stripe_abonnement}`, { cancel_at_period_end: action === 'arreter' ? 'true' : 'false' });
    await synchroniserForfait(f.stripe_abonnement);
    return repondre(res, 200, { ok: true });
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: "La demande n'a pas abouti. Réessayez dans quelques minutes, ou écrivez-nous." });
  }
}
