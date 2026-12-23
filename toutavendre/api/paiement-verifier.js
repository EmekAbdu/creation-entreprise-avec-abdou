import { cleServeur, cleStripe, utilisateurDepuisJeton, base, repondre, lireCorps, journal } from './_commun.js';
import { confirmer } from './_paiements.js';

// Vérifie auprès de Stripe qu'un paiement est bien encaissé, puis applique ce qui a été acheté (une seule fois)
export default async function handler(req, res) {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non autorisée' });
  if (!cleServeur() || !cleStripe()) return repondre(res, 503, { erreur: 'Paiement indisponible.' });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: 'Connectez-vous pour continuer.' });
    const { sessionId } = await lireCorps(req);
    if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId || '')) return repondre(res, 400, { erreur: 'Demande invalide.' });
    const [p] = await base(`paiements?stripe_session_id=eq.${sessionId}&select=*`);
    if (!p || p.user_id !== user.id) return repondre(res, 404, { erreur: 'Paiement introuvable.' });
    const statut = await confirmer(p);
    return repondre(res, 200, { statut, option: p.option, annonceId: p.annonce_id, paiementId: p.id });
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: 'Vérification impossible pour le moment. Réessayez dans quelques minutes.' });
  }
}
