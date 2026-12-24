import { siteDemande, dire, cleServeur, utilisateurDepuisJeton, base, repondre, lireCorps, journal } from './_commun.js';
import { rangerTexte, TEXTE_MAX } from './_texte.js';

export const config = { maxDuration: 30 };
const MAX_PAR_JOUR = 40, MAX_SITE = 1000; // au-delà, le texte est rendu sans passer par l'IA

// La personne colle le texte de sa propre annonce : on lui rend les cases remplies. Rien n'est publié ni enregistré ici.
export default async function handler(req, res) {
  const site = siteDemande(req);
  if (req.method !== 'POST') return repondre(res, 405, { erreur: dire(site, 'Méthode non autorisée') });
  if (!cleServeur()) return repondre(res, 503, { erreur: dire(site, 'Service indisponible. Remplissez les cases ci-dessous.') });
  try {
    const user = await utilisateurDepuisJeton(req);
    if (!user?.id) return repondre(res, 401, { erreur: dire(site, 'Connectez-vous pour continuer.') });
    const { texte } = await lireCorps(req);
    const t = typeof texte === 'string' ? texte.trim() : '';
    if (t.length > TEXTE_MAX) return repondre(res, 400, { erreur: site === 'gelsendesat' ? `Bu metin çok uzun. Yalnızca ilanı yapıştırın (en fazla ${TEXTE_MAX} karakter).` : `Ce texte est trop long. Collez seulement l'annonce (${TEXTE_MAX} caractères au maximum).` });
    if (/^\S+$/.test(t) && /^(https?:\/\/|www\.)/i.test(t)) return repondre(res, 400, { erreur: dire(site, "Collez le texte de l'annonce, pas son lien.") });
    if (t.length < 15) return repondre(res, 400, { erreur: dire(site, "Collez d'abord le texte de votre annonce.") });
    // Chaque essai est compté avant l'appel (même table que les vérifications de photos, sans le texte)
    const hier = new Date(Date.now() - 86400000).toISOString();
    const compte = (filtre, max) => base(`photo_verifs?decision=eq.texte&cree_le=gt.${hier}${filtre}&select=id&limit=${max}`);
    const [a, b] = await Promise.all([compte(`&user_id=eq.${user.id}`, MAX_PAR_JOUR), compte('', MAX_SITE)]);
    const permis = a.length < MAX_PAR_JOUR && b.length < MAX_SITE;
    if (permis) await base('photo_verifs', { method: 'POST', body: JSON.stringify({ user_id: user.id, decision: 'texte' }) });
    return repondre(res, 200, await rangerTexte(t, permis ? (req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN) : null, site));
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: dire(site, "Le texte n'a pas pu être lu. Remplissez les cases ci-dessous.") });
  }
}
