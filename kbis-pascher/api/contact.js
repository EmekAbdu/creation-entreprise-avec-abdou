import { CONTACT, Erreur, courriel, limiter, route, texte } from './_commun.js';
import { envoyer } from './_mail.js';
const SUJETS = ["Question sur l'abonnement", 'Résiliation ou facture', "Donnée d'une entreprise", 'Autre question'];
export default route('POST', async ({ req, corps }) => {
  if (texte(corps.site_web, 50)) return { message: 'Merci, votre message est envoyé.' }; // robot : on ne dit rien
  await limiter(req, 'contact', 5, 3600, 'Trop de messages envoyés. Réessayez plus tard.');
  const nom = texte(corps.nom, 100), email = courriel(corps.email), msg = String(corps.message ?? '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 5000);
  if (nom.length < 2 || !email || msg.length < 5) throw new Erreur('Merci de remplir votre nom, un e-mail valide et votre message.');
  const sujet = SUJETS.includes(corps.sujet) ? corps.sujet : 'Message du site';
  if (!(await envoyer(CONTACT, `[kbis-pascher.fr] ${sujet}`, `Nom : ${nom}\nE-mail : ${email}\n\n${msg}`, email))) throw new Erreur(`L'envoi n'a pas fonctionné. Écrivez-nous directement à ${CONTACT}.`, 502);
  return { message: 'Merci, votre message est envoyé. Nous répondons sous 24 h ouvrées.' };
});
