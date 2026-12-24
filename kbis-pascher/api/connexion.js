import { Erreur, base, courriel, empreinte, exigerBase, inserer, limiter, modifier, noter, ouvrirSession, route, rpc, texte } from './_commun.js';
import { clientExistant, synchroniser } from './_abonnement.js';
const MOTIFS = { expire: 'Ce code a expiré. Demandez-en un nouveau.', essais: 'Trop d’essais avec ce code. Demandez-en un nouveau.', faux: 'Ce code n’est pas le bon. Vérifiez le dernier e-mail reçu.' };
export default route('POST', async ({ req, res, corps }) => {
  exigerBase();
  await limiter(req, 'cnx', 20, 900, 'Trop de tentatives. Réessayez dans 15 minutes.');
  const email = courriel(corps.email), code = texte(corps.code, 12).replace(/\D/g, '');
  if (!email || code.length !== 6) throw new Erreur('Tapez les 6 chiffres du code.');
  const r = await rpc('verifier_code', { p_email: email, p_hash: empreinte(`${email}:${code}`) });
  if (!r.ok) throw new Erreur(MOTIFS[r.motif] || MOTIFS.faux, 401);
  const p = r.profil || {};
  let c = (await base(`comptes?email=eq.${encodeURIComponent(email)}&select=*`))[0];
  if (!c) {
    const ancien = p.client ? { id: p.client } : await clientExistant(email).catch(() => null);
    c = (await inserer('comptes', { email, nom: p.nom || email.split('@')[0], entreprise: p.entreprise || '', siren: p.siren || '', client_stripe: ancien?.id || null, cgv_le: p.cgv ? new Date().toISOString() : null }, '?on_conflict=email'))[0];
    await noter(`Compte créé : ${email}`);
    if (ancien) c = await synchroniser(c).catch(() => c);
  } else if (p.cgv) c = (await modifier('comptes', `id=eq.${c.id}`, { cgv_le: new Date().toISOString() }))[0];
  await ouvrirSession(res, c.id);
  return {};
});
