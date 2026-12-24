// Outils partagés du serveur (jamais envoyés au navigateur)
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import pg from 'pg';

export const OFFRE = { centimes: 3990, prix: '39,90 €', essaiHeures: 48, gratuites: 5, alertesMax: 50, tva: 'TVA non applicable, art. 293 B du CGI' };
export const CONTACT = 'info@kbis-pascher.fr';
const EN_LIGNE = Boolean(process.env.VERCEL);
// Les adresses de remplacement ne servent qu'aux essais sur mon poste : elles sont ignorées en ligne
export const adresse = (nom, defaut) => (!EN_LIGNE && process.env[nom]) || defaut;

// Un copier-coller peut ajouter des espaces ou des retours à la ligne : on les retire
export function cle(nom) {
  const c = (process.env[nom] || '').replace(/\s+/g, '');
  if (!/[^\x21-\x7e]/.test(c)) return c;
  console.error(`Clé ${nom} illisible (${c.length} caractères)`);
  return '';
}
const urlBase = () => cle('DATABASE_URL');
export const baseActive = () => Boolean(urlBase());

export function site(req) {
  const h = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (!EN_LIGNE) return `http://${h}`;
  // Seules nos adresses d'essai sont reprises telles quelles : tout le reste revient au vrai site
  return h === 'nouveau.kbis-pascher.fr' || h === process.env.VERCEL_URL || h === 'kbis-pascher.vercel.app' ? `https://${h}` : 'https://kbis-pascher.fr';
}

export function journalErreur(e, contexte = '') {
  const t = String(e?.stack || e?.message || e).replace(/(sb_secret_|sk_live_|sk_test_|rk_live_|rk_test_|whsec_)[\s\S]{0,120}/g, '$1[masquée]')
    .replace(/(postgres(?:ql)?:\/\/)\S+/g, '$1[masquée]').replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[jeton masqué]');
  console.error(contexte, t);
}

export class Erreur extends Error { constructor(message, statut = 400, plus = {}) { super(message); this.statut = statut; this.plus = plus; } }

// Enveloppe commune : méthode, origine, erreurs, jamais de mise en cache
export const route = (methode, fn) => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  try {
    if (req.method !== methode) throw new Erreur('Méthode non autorisée.', 405);
    if (methode === 'POST') {
      const o = req.headers.origin;
      if (!o || new URL(o).host !== String(req.headers['x-forwarded-host'] || req.headers.host)) throw new Erreur('Demande refusée.', 403);
      if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new Erreur('Demande refusée.', 415);
    }
    const corps = methode === 'POST' ? (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}) : {};
    const r = await fn({ req, res, corps, q: req.query || {} });
    if (!res.headersSent) res.status(200).json({ ok: true, ...r });
  } catch (e) {
    if (res.headersSent) return;
    if (e instanceof Erreur) return res.status(e.statut).json({ ok: false, message: e.message, ...e.plus });
    journalErreur(e, req.url?.split('?')[0]);
    res.status(500).json({ ok: false, message: 'Une erreur est survenue. Réessayez dans un instant.' });
  }
};

/* ─── Base (Postgres) ─── */
// Les dates sortent en texte ISO, comme elles sont comparées et affichées ailleurs
pg.types.setTypeParser(1184, v => new Date(v).toISOString());
let bassin;
export async function sql(requete, valeurs = []) {
  if (!bassin) {
    bassin = new pg.Pool({ connectionString: urlBase().replace('sslmode=require', 'sslmode=verify-full'), max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000, query_timeout: 15000 });
    bassin.on('error', e => journalErreur(e, 'base'));
  }
  return (await bassin.query(requete, valeurs)).rows;
}
// Les noms de tables et de colonnes viennent du code, jamais du visiteur ; les valeurs passent toujours à part
const nom = n => { if (!/^[a-z_]+$/.test(n)) throw new Error('Nom de colonne refusé'); return n; };
const ou = (filtre, v) => { const k = Object.keys(filtre); if (!k.length) throw new Error('Filtre manquant'); return k.map(c => filtre[c] === null ? `${nom(c)} is null` : `${nom(c)} = $${v.push(filtre[c])}`).join(' and '); };
export const lire = (table, filtre) => { const v = []; return sql(`select * from ${nom(table)} where ${ou(filtre, v)}`, v); };
export const modifier = (table, filtre, corps) => { const v = []; const s = Object.keys(corps).map(c => `${nom(c)} = $${v.push(corps[c])}`).join(', '); return sql(`update ${nom(table)} set ${s} where ${ou(filtre, v)} returning *`, v); };
export const supprimer = (table, filtre) => { const v = []; return sql(`delete from ${nom(table)} where ${ou(filtre, v)}`, v); };
export const inserer = (table, corps, conflit = []) => { const c = Object.keys(corps).map(nom); return sql(`insert into ${nom(table)} (${c.join(', ')}) values (${c.map((_, i) => `$${i + 1}`).join(', ')})${conflit.length ? ` on conflict (${conflit.map(nom).join(', ')}) do update set ${c.filter(x => !conflit.includes(x)).map(x => `${x} = excluded.${x}`).join(', ')}` : ''} returning *`, Object.values(corps)); };
export const noter = ligne => inserer('journal', { ligne: String(ligne).slice(0, 300) }).catch(e => journalErreur(e, 'journal'));
export const exigerBase = () => { if (!baseActive()) throw new Erreur("Les comptes ouvrent bientôt sur cette version du site. La recherche fonctionne déjà.", 503); };

/* ─── Empreintes et visiteurs ─── */
const secours = randomBytes(32).toString('hex');
export const empreinte = t => createHmac('sha256', urlBase() || secours).update(t).digest('hex');
export const sha = t => createHash('sha256').update(t).digest('hex');
export function memeTexte(a, b) { const x = Buffer.from(sha(String(a))), y = Buffer.from(sha(String(b))); return timingSafeEqual(x, y); }
export function visiteur(req) {
  let ip = String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket?.remoteAddress || '0').trim();
  // Une même box change souvent la fin de son adresse IPv6 : on ne garde que le début
  if (ip.includes(':') && !ip.startsWith('::ffff:')) {
    const [d, f = ''] = ip.split('::'); const g = d.split(':').filter(Boolean), h = f.split(':').filter(Boolean);
    ip = [...g, ...Array(Math.max(0, 8 - g.length - h.length)).fill('0'), ...h].slice(0, 4).join(':');
  }
  return empreinte(ip).slice(0, 32);
}

/* ─── Limites ─── Sans base (version d'essai), un compteur en mémoire prend le relais */
const memoire = new Map();
const enMemoire = (k, secondes) => { let c = memoire.get(k); if (!c || c.fin < Date.now()) { if (memoire.size > 5000) memoire.clear(); c = { n: 0, vus: new Set(), fin: Date.now() + secondes * 1000 }; memoire.set(k, c); } return c; };
export async function limiter(req, nom, max, secondes, message = "Trop de demandes d'affilée. Patientez quelques minutes.", qui = visiteur(req)) {
  const k = `l:${nom}:${qui}`;
  const ok = baseActive() ? (await sql('select compter($1, $2, $3) as r', [k, max, secondes]))[0].r : ++enMemoire(k, secondes).n <= max;
  if (!ok) throw new Erreur(message, 429);
}
export async function fichesRestantes(req, siren, essai) {
  const k = `q:${visiteur(req)}`;
  if (baseActive()) return (await sql('select consommer_fiche($1, $2, $3, $4) as r', [k, siren, OFFRE.gratuites, Boolean(essai)]))[0].r;
  const c = enMemoire(k, 86400);
  if (c.vus.has(siren)) return OFFRE.gratuites - c.n;
  if (c.n >= OFFRE.gratuites) return -1;
  if (!essai) { c.n++; c.vus.add(siren); }
  return OFFRE.gratuites - c.n;
}

/* ─── Session ─── */
const JOURS = 30;
const lireCookie = (req, nom) => String(req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(nom + '='))?.slice(nom.length + 1) || '';
const NOM = EN_LIGNE ? '__Host-kbp' : 'kbp';
const sur = EN_LIGNE ? '; Secure' : '';
export async function ouvrirSession(res, compteId) {
  const jeton = randomBytes(32).toString('base64url');
  await inserer('sessions', { hash: sha(jeton), compte_id: compteId, expire_le: new Date(Date.now() + JOURS * 864e5).toISOString() });
  res.setHeader('Set-Cookie', [`${NOM}=${jeton}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${JOURS * 86400}${sur}`, `kbp_ici=1; Path=/; SameSite=Lax; Max-Age=${JOURS * 86400}${sur}`]);
}
export async function fermerSession(req, res) {
  const j = lireCookie(req, NOM);
  if (j && baseActive()) await supprimer('sessions', { hash: sha(j) });
  res.setHeader('Set-Cookie', [`${NOM}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${sur}`, `kbp_ici=; Path=/; SameSite=Lax; Max-Age=0${sur}`]);
}
export async function compteCourant(req, obligatoire = false) {
  const j = lireCookie(req, NOM);
  let c = null;
  if (j && baseActive()) c = (await sql('select c.* from sessions s join comptes c on c.id = s.compte_id where s.hash = $1 and s.expire_le > now()', [sha(j)]))[0] || null;
  if (!c && obligatoire) throw new Erreur('Connectez-vous pour continuer.', 401);
  return c;
}

/* ─── Textes saisis ─── */
export const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const courriel = v => { const e = texte(v, 254).toLowerCase(); return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e) ? e : ''; };
export function sirenValide(s) {
  if (!/^\d{9}$/.test(s)) return false;
  if (s === '356000000') return true; // La Poste : exception connue
  let t = 0; for (let i = 0; i < 9; i++) { let n = +s[8 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; }
  return t % 10 === 0;
}
export const dateFr = d => d ? new Date(d).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' }) : '';
export const dateHeure = d => d ? `${dateFr(d)} à ${new Date(d).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })}` : '';
