import { journal } from './_commun.js';
import nodemailer from 'nodemailer';
// E-mails envoyés par le site depuis la boîte contact@toutavendre.fr (Hostinger). Sans mot de passe configuré, rien ne part.
async function envoyer(a, sujet, texte) {
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS || !a) return false;
  try {
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'smtp.hostinger.com', port: 465, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 8000, socketTimeout: 10000 });
    await t.sendMail({ from: `toutavendre <${SMTP_USER}>`, to: a, subject: sujet, text: texte });
    return true;
  } catch (e) { journal(e, 'E-mail'); return false; }
}
export const mailActif = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
// Une photo attend la décision de l'administrateur
export const prevenirAdmin = (sujet, texte) => envoyer(process.env.MODERATION_EMAIL, sujet, texte);
// Message de service à un membre, au sujet de ses propres annonces
export const prevenirMembre = (email, sujet, texte) => envoyer(email, sujet, texte);
