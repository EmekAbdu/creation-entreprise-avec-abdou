import { SITES, siteDemande, dire, cleServeur, utilisateurDepuisJeton, base, repondre, lireCorps, lireFichier, ecrireFichier, supprimerFichier, journal } from './_commun.js';
import { analyserPhoto, typeImage } from './_photos.js';
import { marquer } from './_filigrane.js';
import { prevenirAdmin } from './_mail.js';

export const config = { maxDuration: 60 };
const MAX_PAR_JOUR = 150; // au-delà, plus d'analyse automatique pour ce compte : l'administrateur regarde

// Vérifie les photos en attente d'une annonce, puis publie l'annonce si tout est bon
export default async function handler(req, res) {
  const site = siteDemande(req);
  if (req.method !== 'POST') return repondre(res, 405, { erreur: dire(site, 'Méthode non autorisée') });
  if (!cleServeur()) return repondre(res, 503, { erreur: dire(site, 'Vérification indisponible.') });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: dire(site, 'Connectez-vous pour continuer.') });
    const { annonceId } = await lireCorps(req);
    if (!/^[0-9a-f-]{36}$/.test(annonceId || '')) return repondre(res, 400, { erreur: dire(site, 'Demande invalide.') });
    const [a] = await base(`annonces?id=eq.${annonceId}&select=id,titre,vendeur_id,site`);
    // L'administrateur peut aussi relancer une vérification interrompue
    const admin = a && a.vendeur_id !== user.id ? (await base(`admins?user_id=eq.${user.id}&select=user_id`)).length > 0 : false;
    if (!a || a.site !== site || (a.vendeur_id !== user.id && !admin)) return repondre(res, 403, { erreur: dire(site, 'Cette annonce ne vous appartient pas.') });

    // Photos qui attendaient un paiement ou une place : on prend celles qui sont maintenant permises
    await base('rpc/liberer_photos', { method: 'POST', body: JSON.stringify({ p_annonce: a.id }) });
    const photos = await base(`photos?annonce_id=eq.${a.id}&verif=eq.attente&select=id,chemin&order=ordre&limit=15`);
    const hier = new Date(Date.now() - 86400000).toISOString();
    const recentes = await base(`photo_verifs?user_id=eq.${a.vendeur_id}&cree_le=gt.${hier}&par=eq.auto&decision=neq.texte&select=id&limit=${MAX_PAR_JOUR}`);
    // Sur Vercel, ce jeton est fourni à chaque appel : aucune clé d'IA à conserver
    const jetonIA = recentes.length >= MAX_PAR_JOUR ? null : (req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN);

    const resultats = await Promise.all(photos.map(async p => {
      let octets;
      try { octets = await lireFichier('photos-attente', p.chemin); }
      catch (e) { // fichier absent (envoi interrompu) : la photo ne sera jamais affichable
        journal(e);
        await base(`photos?id=eq.${p.id}&verif=eq.attente`, { method: 'PATCH', body: JSON.stringify({ verif: 'refusee', motif: dire(site, "La photo n'est pas arrivée jusqu'au site"), verif_le: new Date().toISOString() }) });
        return 'refusee';
      }
      let { decision, motif, scores } = await analyserPhoto(octets, jetonIA);
      const type = typeImage(octets);
      // Photo acceptée : on pose le filigrane sur les octets analysés. Si c'est impossible, l'administrateur regarde.
      let aEcrire = octets, typeEcrit = type;
      if (decision === 'validee' && type) {
        try { aEcrire = await marquer(octets, site); typeEcrit = 'image/webp'; }
        catch (e) { journal(e); decision = 'doute'; motif = "Le filigrane n'a pas pu être posé"; }
      }
      motif = dire(site, motif);
      // On écrit la photo analysée (jamais une nouvelle lecture) dans un dossier où le membre ne peut pas écrire :
      // il ne peut donc pas remplacer la photo après la vérification.
      let chemin = p.chemin;
      if (type) {
        const ext = typeEcrit.split('/')[1];
        chemin = decision === 'validee' ? `valide/${a.id}/${p.id}.${ext}` : `verif/${a.id}/${p.id}.${ext}`;
        await ecrireFichier(decision === 'validee' ? 'photos' : 'photos-attente', chemin, aEcrire, typeEcrit);
      }
      const maj = await base(`photos?id=eq.${p.id}&verif=eq.attente`, { method: 'PATCH', body: JSON.stringify({ verif: decision, motif, chemin, verif_le: new Date().toISOString() }) });
      if (!maj?.length) return null; // retirée ou déjà traitée entre-temps
      if (chemin !== p.chemin) await supprimerFichier('photos-attente', p.chemin);
      await base('photo_verifs', { method: 'POST', body: JSON.stringify({ user_id: a.vendeur_id, annonce_id: a.id, photo_id: p.id, decision, motif, scores }) });
      return decision;
    }));

    const etat = await base('rpc/recalcul_verif', { method: 'POST', body: JSON.stringify({ p_annonce: a.id }) });
    const doutes = resultats.filter(r => r === 'doute').length;
    if (doutes) await prevenirAdmin(`${SITES[site].nom} : ${doutes} photo(s) à vérifier`, `Annonce : ${a.titre}\n\n${doutes} photo(s) attendent votre décision. L'annonce reste cachée en attendant.\n\nOuvrir : ${SITES[site].url}/moderation`);
    return repondre(res, 200, { etat, validees: resultats.filter(r => r === 'validee').length, doutes, refusees: resultats.filter(r => r === 'refusee').length });
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: dire(site, 'La vérification des photos a échoué. Elle sera relancée depuis « Mes annonces ».') });
  }
}
