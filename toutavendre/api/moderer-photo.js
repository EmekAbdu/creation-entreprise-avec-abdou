import { siteDemande, dire, cleServeur, utilisateurDepuisJeton, base, repondre, lireCorps, lireFichier, ecrireFichier, supprimerFichier, journal } from './_commun.js';
import { typeImage } from './_photos.js';
import { marquer } from './_filigrane.js';

// Décision de l'administrateur sur une photo en attente ou douteuse
export default async function handler(req, res) {
  const site = siteDemande(req);
  if (req.method !== 'POST') return repondre(res, 405, { erreur: dire(site, 'Méthode non autorisée') });
  if (!cleServeur()) return repondre(res, 503, { erreur: dire(site, 'Modération indisponible : la clé du serveur manque.') });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: dire(site, 'Connectez-vous pour continuer.') });
    const [admin] = await base(`admins?user_id=eq.${user.id}&select=user_id`);
    if (!admin) return repondre(res, 403, { erreur: dire(site, "Réservé à l'administrateur.") });
    const { photoId, accepter } = await lireCorps(req);
    if (!/^[0-9a-f-]{36}$/.test(photoId || '') || typeof accepter !== 'boolean') return repondre(res, 400, { erreur: dire(site, 'Demande invalide.') });
    const [p] = await base(`photos?id=eq.${photoId}&select=id,chemin,verif,motif,annonce_id,annonces(vendeur_id,site)`);
    if (!p || p.annonces.site !== site) return repondre(res, 404, { erreur: dire(site, 'Cette photo a été retirée par son auteur.') });
    if (p.verif === 'validee') return repondre(res, 200, { etat: 'validee' });

    // Une photo encore « en attente » peut être remplacée par son auteur : elle passe d'abord par la vérification
    if (p.verif === 'a_payer') return repondre(res, 409, { erreur: dire(site, 'Cette photo attend le paiement de son auteur.') });
    if (accepter && p.verif === 'attente') return repondre(res, 409, { erreur: dire(site, 'Lancez d’abord la vérification de cette photo.') });

    let maj = { verif: 'refusee', motif: p.motif || dire(site, 'Photo contraire aux règles de diffusion'), verif_le: new Date().toISOString() };
    if (accepter) {
      const octets = await lireFichier('photos-attente', p.chemin);
      const type = typeImage(octets);
      if (!type) return repondre(res, 400, { erreur: dire(site, "Ce fichier n'est pas une photo lisible.") });
      let photo;
      try { photo = await marquer(octets, site); }
      catch (e) { journal(e); return repondre(res, 422, { erreur: dire(site, "Le filigrane n'a pas pu être posé : ce fichier est abîmé. Refusez la photo, le vendeur pourra en envoyer une autre.") }); }
      const chemin = `valide/${p.annonce_id}/${p.id}.webp`;
      await ecrireFichier('photos', chemin, photo, 'image/webp');
      maj = { verif: 'validee', motif: null, chemin, verif_le: new Date().toISOString() };
    }
    // Le chemin fait partie de la condition : on ne valide que le fichier que l'administrateur a vu
    const fait = await base(`photos?id=eq.${p.id}&chemin=eq.${encodeURIComponent(p.chemin)}`, { method: 'PATCH', body: JSON.stringify(maj) });
    if (!fait?.length) return repondre(res, 409, { erreur: dire(site, 'La photo a changé entre-temps. Rechargez la page.') });
    if (accepter) await supprimerFichier('photos-attente', p.chemin);
    await base('photo_verifs', { method: 'POST', body: JSON.stringify({ user_id: p.annonces.vendeur_id, annonce_id: p.annonce_id, photo_id: p.id, decision: maj.verif, motif: maj.motif, par: 'admin' }) });
    const etat = await base('rpc/recalcul_verif', { method: 'POST', body: JSON.stringify({ p_annonce: p.annonce_id }) });
    return repondre(res, 200, { etat });
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: dire(site, "La décision n'a pas pu être enregistrée. Réessayez.") });
  }
}
