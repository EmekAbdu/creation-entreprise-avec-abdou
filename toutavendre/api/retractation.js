import { SITE_URL, base, cleServeur, journal, lireCorps, repondre } from './_commun.js';
import { prevenirAdmin, prevenirMembre } from './_mail.js';

// Rétractation en ligne (articles L221-21 et D221-5 du Code de la consommation) : ouverte sans compte,
// gardée avec les messages reçus (page Modération), puis confirmée par e-mail.
export const SERVICES = { options: 'Option de visibilité (remontée, urgent, à la une)', photos: 'Photos supplémentaires', autre: 'Autre service payant' };
const NOM = /^(?=.*\p{L} \p{L})[\p{L}\p{M}' ’-]{3,100}$/u, MAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
const quandFr = d => new Date(d).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' });
const depuis = min => new Date(Date.now() - min * 60000).toISOString();
const DEBUT = 'RÉTRACTATION';

export default async function handler(req, res) {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'Méthode non autorisée' });
  const o = req.headers.origin;
  if (o && o !== SITE_URL && !/^https:\/\/toutavendre-[a-z0-9-]+\.vercel\.app$/.test(o)) return repondre(res, 403, { erreur: 'Demande refusée.' });
  if (!cleServeur()) return repondre(res, 503, { erreur: 'Service indisponible. Écrivez à contact@toutavendre.fr.' });
  try {
    const d = await lireCorps(req), txt = v => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');
    const nom = txt(d?.nom), email = txt(d?.email).toLowerCase(), achat = txt(d?.achat);
    if (!NOM.test(nom)) return repondre(res, 400, { erreur: 'Écrivez votre prénom et votre nom, en lettres.' });
    if (email.length > 200 || !MAIL.test(email)) return repondre(res, 400, { erreur: 'Écrivez une adresse e-mail valide.' });
    if (typeof d.service !== 'string' || !Object.hasOwn(SERVICES, d.service)) return repondre(res, 400, { erreur: 'Choisissez le service concerné.' });
    if (achat && (!/^20\d\d-\d\d-\d\d$/.test(achat) || Number.isNaN(Date.parse(achat)) || new Date(achat).toISOString().slice(0, 10) !== achat)) return repondre(res, 400, { erreur: "Vérifiez la date d'achat." });
    // Limites : 3 demandes par heure et par adresse. Au-delà de 40 par heure sur tout le site, la demande reste enregistrée mais aucun e-mail ne part.
    const recentes = await base(`contacts?site=eq.toutavendre&message=like.${encodeURIComponent(DEBUT)}*&cree_le=gt.${depuis(60)}&select=email&limit=41`);
    if (recentes.filter(c => c.email === email).length >= 3) return repondre(res, 429, { erreur: 'Trop de demandes. Réessayez dans une heure ou écrivez à contact@toutavendre.fr.' });
    const contenu = `Nom : ${nom}\nE-mail : ${email}\nService : ${SERVICES[d.service]}${achat ? `\nDate d'achat : ${achat.split('-').reverse().join('/')}` : ''}`;
    const [c] = await base('contacts', { method: 'POST', body: JSON.stringify({ site: 'toutavendre', nom, email, message: `${DEBUT} à traiter sous 14 jours.\n${contenu}` }) });
    const reference = `R-${c.id.slice(0, 8).toUpperCase()}`, quand = quandFr(c.cree_le);
    const [accuse] = recentes.length >= 40 ? [false] : await Promise.all([
      prevenirMembre(email, 'Votre rétractation est bien reçue', `Bonjour,\n\nNous avons reçu votre déclaration le ${quand} (heure de Paris) :\n\n« Je vous notifie ma rétractation du contrat portant sur un service payant de toutavendre.fr. »\n\n${contenu}\nRéférence : ${reference}\n\nSi votre droit de rétractation est ouvert, nous vous remboursons dans les 14 jours, sur votre moyen de paiement.\n\nVous n'êtes pas à l'origine de cette demande ? Répondez à ce message.\n\nL'équipe toutavendre\n${SITE_URL}`),
      prevenirAdmin(`toutavendre : rétractation ${reference} à traiter`, `Reçue le ${quand}.\n\n${contenu}\n\nÀ faire : vérifier l'achat dans Stripe et rembourser sous 14 jours si la demande est dans les délais.\nLa demande est aussi dans ${SITE_URL}/moderation`),
    ]);
    return repondre(res, 200, { reference, accuse });
  } catch (e) {
    journal(e);
    return repondre(res, 500, { erreur: "La demande n'a pas été enregistrée. Réessayez, ou écrivez à contact@toutavendre.fr." });
  }
}
