// Envoie un code de connexion à 6 chiffres. Avec un profil complet, le code sert aussi à créer le compte.
import { randomInt } from 'node:crypto';
import { Erreur, base, courriel, empreinte, exigerBase, inserer, limiter, route, sirenValide, texte } from './_commun.js';
import { clientExistant } from './_abonnement.js';
import { envoyer, mailActif } from './_mail.js';
export default route('POST', async ({ req, corps }) => {
  exigerBase();
  if (!mailActif()) throw new Erreur("L'envoi des codes n'est pas encore ouvert sur cette version du site.", 503);
  if (texte(corps.site_web, 50)) throw new Erreur('Demande refusée.'); // piège à robots
  await limiter(req, 'code', 10, 3600, 'Trop de tentatives. Réessayez dans une heure.');
  const email = courriel(corps.email);
  if (!email) throw new Erreur("Cette adresse e-mail n'est pas valide.");
  await limiter(req, 'codemail', 5, 3600, 'Trop de codes demandés pour cette adresse. Réessayez dans une heure.', empreinte(email).slice(0, 32));
  let profil = null;
  if (corps.creation) {
    profil = { nom: texte(corps.nom, 100), entreprise: texte(corps.entreprise, 120), siren: texte(corps.siren, 20).replace(/\D/g, '') };
    if (profil.nom.length < 2) throw new Erreur('Indiquez votre prénom et votre nom.');
    if (profil.siren && !sirenValide(profil.siren)) throw new Erreur('Le SIREN doit compter 9 chiffres valides. Vous pouvez laisser le champ vide.');
    if (corps.cgv !== true) throw new Erreur("Merci d'accepter les conditions générales de vente.");
    profil.cgv = true;
  } else if (!(await base(`comptes?email=eq.${encodeURIComponent(email)}&select=id`)).length) {
    const ancien = await clientExistant(email);
    // Même réponse que le compte existe ou non : personne ne peut tester des adresses
    if (!ancien) return {};
    profil = { nom: texte(ancien.name, 100), client: ancien.id };
  }
  const code = String(randomInt(0, 1e6)).padStart(6, '0');
  await inserer('codes', { email, code_hash: empreinte(`${email}:${code}`), profil, expire_le: new Date(Date.now() + 15 * 60e3).toISOString() });
  if (!(await envoyer(email, `${code} : votre code kbis-pascher.fr`, `Bonjour,\n\nVotre code de connexion : ${code}\n\nIl est valable 15 minutes. Ne le donnez à personne.\nSi vous n'avez rien demandé, ignorez ce message.`))) throw new Erreur("Le code n'a pas pu être envoyé. Réessayez dans un instant.", 502);
  return {};
});
