import nodemailer from 'nodemailer';
// Prévient l'administrateur qu'une photo attend sa décision (boîte contact@toutavendre.fr, chez Hostinger)
export async function prevenirAdmin(sujet, texte) {
  const { SMTP_USER, SMTP_PASS, MODERATION_EMAIL } = process.env;
  if (!SMTP_USER || !SMTP_PASS || !MODERATION_EMAIL) return false;
  try {
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST || 'smtp.hostinger.com', port: 465, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 8000, socketTimeout: 10000 });
    await t.sendMail({ from: `toutavendre <${SMTP_USER}>`, to: MODERATION_EMAIL, subject: sujet, text: texte });
    return true;
  } catch (e) { console.error('E-mail modération', e?.message || e); return false; }
}
