import { OPTIONS, cleServeur, cleStripe, utilisateurDepuisJeton, base, stripe, repondre, lireCorps } from './_commun.js';

// Vérifie auprès de Stripe qu'un paiement est bien encaissé, puis applique l'option (une seule fois)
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
    if (p.statut === 'applique') return repondre(res, 200, { statut: 'applique', annonceId: p.annonce_id });

    const s = await stripe(`checkout/sessions/${encodeURIComponent(sessionId)}`);
    if (s.metadata?.site !== 'toutavendre' || s.metadata?.annonce_id !== p.annonce_id || s.metadata?.option !== p.option || s.amount_total !== p.montant_centimes || s.currency !== 'eur') {
      return repondre(res, 400, { erreur: 'Paiement non conforme.' });
    }
    if (s.payment_status !== 'paid') return repondre(res, 200, { statut: 'en_attente', annonceId: p.annonce_id });

    // On « réserve » le paiement : une seule requête peut passer de payé à appliqué
    const pris = await base(`paiements?id=eq.${p.id}&statut=neq.applique`, { method: 'PATCH', body: JSON.stringify({ statut: 'applique', applique_le: new Date().toISOString() }) });
    if (!pris?.length) return repondre(res, 200, { statut: 'applique', annonceId: p.annonce_id });

    const [a] = await base(`annonces?id=eq.${p.annonce_id}&select=id,a_la_une_jusqu,urgent_jusqu`);
    if (a) {
      const maintenant = new Date();
      const prolonger = (actuel, jours) => {
        const depart = actuel && new Date(actuel) > maintenant ? new Date(actuel) : maintenant;
        return new Date(depart.getTime() + jours * 86400000).toISOString();
      };
      const opt = OPTIONS[p.option];
      const champs = { remontee_le: maintenant.toISOString() };
      if (p.option === 'urgent') champs.urgent_jusqu = prolonger(a.urgent_jusqu, opt.jours);
      if (p.option === 'une_7j' || p.option === 'une_30j') champs.a_la_une_jusqu = prolonger(a.a_la_une_jusqu, opt.jours);
      await base(`annonces?id=eq.${a.id}`, { method: 'PATCH', body: JSON.stringify(champs) });
    }
    return repondre(res, 200, { statut: 'applique', annonceId: p.annonce_id });
  } catch (e) {
    console.error(e);
    return repondre(res, 500, { erreur: 'Vérification impossible pour le moment. Réessayez dans quelques minutes.' });
  }
}
