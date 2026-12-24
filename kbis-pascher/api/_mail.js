import nodemailer from 'nodemailer';
import { CONTACT, adresse, journalErreur } from './_commun.js';
export const mailActif = () => Boolean(process.env.SMTP_PASS || adresse('SMTP_ESSAI', ''));
let transport;
export async function envoyer(a, sujet, corps, repondreA = CONTACT) {
  if (!mailActif() || !a) return false;
  try {
    const essai = adresse('SMTP_ESSAI', '');
    transport ||= nodemailer.createTransport(essai ? { host: '127.0.0.1', port: +essai, secure: false, ignoreTLS: true } : { host: 'smtp.hostinger.com', port: 465, secure: true, auth: { user: process.env.SMTP_USER || CONTACT, pass: process.env.SMTP_PASS }, connectionTimeout: 8000, socketTimeout: 12000 });
    await transport.sendMail({ from: { name: 'kbis-pascher.fr', address: process.env.SMTP_USER || CONTACT }, to: { name: '', address: a }, replyTo: repondreA, subject: sujet, text: `${corps}\n\n--\nkbis-pascher.fr, service édité par TOUTAVENDRE\nQuestions : ${CONTACT}` });
    return true;
  } catch (e) { transport = null; journalErreur(e, 'E-mail'); return false; }
}
