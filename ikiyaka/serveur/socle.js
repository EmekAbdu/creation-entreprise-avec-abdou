// Moteur commun : comptes, sessions, données et fichiers, sur une base Postgres.
// Les données sont lues et écrites avec le rôle « authenticated » : les règles de sécurité par ligne de la base s'appliquent toujours.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';

const EN_LIGNE = Boolean(process.env.VERCEL);
const ESSAI = process.env.NODE_ENV === 'test';
const COUT = ESSAI ? 4 : 12;
const LEURRE = '$2a$12$voh74qjD3FutZQVPrKUQXOtnYIBNK.90f6xVQB4.d1aAl7rbU29Gu';
const JOURS = 30;
const sha = (v) => createHash('sha256').update(v).digest('hex');
const jeton = () => randomBytes(32).toString('base64url');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export const urlBase = () => (process.env.DATABASE_URL || '').trim();

export class Erreur extends Error { constructor(message, statut = 400, code) { super(message); this.statut = statut; this.code = code; } }
export const journal = (contexte, e) => console.error(contexte, String(e?.message || e)
  .replace(/(postgres(?:ql)?:\/\/)\S+/g, '$1[masquée]').replace(/(whsec_|sk_live_|rk_live_|sk_test_)\S+/g, '$1[masquée]'));

/* ─── Base ─── */
let bassin;
export function base() {
  if (!bassin) {
    if (!urlBase()) throw new Error('DATABASE_URL manquant');
    const u = new URL(urlBase());
    for (const k of ['sslmode', 'channel_binding']) u.searchParams.delete(k);
    const local = ['localhost', '127.0.0.1'].includes(u.hostname);
    bassin = new pg.Pool({ connectionString: u.toString(), ssl: local ? false : { rejectUnauthorized: true }, max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 15000 });
    bassin.on('error', (e) => journal('[base]', e));
  }
  return bassin;
}
export const sql = async (t, v) => (await base().query(t, v)).rows;
export async function transaction(fn) {
  const c = await base().connect();
  try { await c.query('begin'); const r = await fn(c); await c.query('commit'); return r; }
  catch (e) { await c.query('rollback').catch(() => {}); throw e; }
  finally { c.release(); }
}
/** Exécute avec les droits du membre connecté, jamais avec ceux du propriétaire. */
export const commeMembre = (uid, fn) => transaction(async (c) => {
  await c.query("select set_config('app.uid', $1, true), set_config('statement_timeout', '8000', true)", [uid]);
  await c.query('set local role authenticated');
  return fn(c);
});

/* ─── Courrier ─── */
export const courriers = [];
let transport;
export async function envoyer(app, { a, sujet, titre, lignes, bouton, pied, langue = 'fr' }) {
  const e = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const texte = [titre, '', ...lignes, ...(bouton ? ['', `${bouton[0]} : ${bouton[1]}`] : []), '', pied || ''].join('\n');
  const html = `<!doctype html><html lang="${langue}"><body style="margin:0;background:#f6f3f7;font-family:Arial,Helvetica,sans-serif;color:#222"><table role="presentation" width="100%" style="padding:24px 12px"><tr><td align="center"><table role="presentation" width="100%" style="max-width:540px;background:#fff;border-radius:16px;overflow:hidden"><tr><td style="background:${app.couleur};padding:18px 24px;color:#fff;font-size:20px;font-weight:bold">${e(app.nom)}</td></tr><tr><td style="padding:24px;font-size:15px;line-height:1.6"><h1 style="font-size:20px;margin:0 0 12px">${e(titre)}</h1>${lignes.map((l) => `<p>${e(l)}</p>`).join('')}${bouton ? `<p style="margin:24px 0"><a href="${e(bouton[1])}" style="background:${app.couleur};color:#fff;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:bold;display:inline-block">${e(bouton[0])}</a></p>` : ''}</td></tr><tr><td style="padding:14px 24px;color:#777;font-size:12px">${e(pied || '')}<br>${e(app.editeur)}</td></tr></table></td></tr></table></body></html>`;
  if (ESSAI) { courriers.push({ a, sujet, texte, html }); return; }
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  if (!pass) throw new Error('SMTP_PASS manquant');
  transport ??= nodemailer.createTransport({ host: 'smtp.hostinger.com', port: 465, secure: true, auth: { user: app.boite, pass }, connectionTimeout: 10000, socketTimeout: 20000 });
  await transport.sendMail({ from: { name: app.nom, address: app.boite }, to: a, subject: sujet, text: texte, html });
}

/* ─── Contrôles ─── */
const RE_MAIL = /^[^\s@<>()",;:]{1,64}@[^\s@<>()",;:]{1,190}\.[a-z]{2,24}$/i;
export const lireMail = (v) => { const m = typeof v === 'string' ? v.trim().toLowerCase() : ''; if (m.length > 254 || !RE_MAIL.test(m)) throw new Erreur('Invalid email'); return m; };
export const lireLangue = (v) => (v === 'tr' || v === 'de' ? v : 'fr');
const lireMdp = (v, min) => { if (typeof v !== 'string' || v.length < min || Buffer.byteLength(v) > 72) throw new Erreur(`Password should be at least ${min} characters`); return v; };
const lireJeton = (v) => { if (typeof v !== 'string' || !/^[\w-]{43}$/.test(v)) throw new Erreur('Lien invalide ou expiré.', 400, 'lien'); return sha(v); };
const ident = (v) => { if (typeof v !== 'string' || !/^[a-z_][a-z0-9_]{0,50}$/.test(v)) throw new Erreur('Demande invalide.'); return `"${v}"`; };
export async function limite(genre, valeur, max, minutes) {
  const [r] = await sql(`insert into auth.limits as l (key, count) values ($1, 1) on conflict (key) do update set
    count = case when l.window_start < now() - make_interval(mins => $2) then 1 else l.count + 1 end,
    window_start = case when l.window_start < now() - make_interval(mins => $2) then now() else l.window_start end returning count`, [sha(`${genre}:${valeur}`), minutes]);
  if (r.count > max) throw new Erreur('rate limit', 429);
}
export const ip = (req) => String((EN_LIGNE && (req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0])) || req.socket?.remoteAddress || '').slice(0, 64);

/* ─── Sessions ─── */
const NOM_COOKIE = EN_LIGNE ? '__Host-session' : 'session';
const poserCookie = (res, v, age) => res.setHeader('Set-Cookie', `${NOM_COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${EN_LIGNE ? '; Secure' : ''}`);
const lireCookie = (req) => { const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${NOM_COOKIE}=([\\w-]{43})(?:;|$)`)); return m && m[1]; };
export async function membre(req) {
  const t = lireCookie(req);
  if (!t) return null;
  const [u] = await sql('select u.id, u.email from auth.sessions s join auth.users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()', [sha(t)]);
  return u || null;
}
async function ouvrir(res, uid) {
  const t = jeton();
  await sql(`insert into auth.sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '${JOURS} days')`, [sha(t), uid]);
  poserCookie(res, t, JOURS * 86400);
}

/* ─── Comptes ─── */
const comptes = {
  async session({ req }) { return { user: await membre(req) }; },

  // Rien n'est créé avant le clic sur le lien reçu ; la réponse est la même que l'adresse soit connue ou non.
  async inscription({ req, corps, app }) {
    if (!app.motDePasse) throw new Erreur('Introuvable.', 404);
    const email = lireMail(corps.email); const mdp = lireMdp(corps.password, app.motDePasse);
    await limite('inscription-ip', ip(req), 10, 60); await limite('inscription', email, 4, 60);
    const h = await bcrypt.hash(mdp, COUT);
    await sql('delete from auth.tokens where expires_at < now()');
    const langue = lireLangue(corps.langue);
    if ((await sql('select 1 from auth.users where email = $1', [email])).length) await envoyer(app, { a: email, langue, ...app.textes.dejaInscrit(langue, app.page) });
    else {
      const t = jeton();
      await sql("insert into auth.tokens (token_hash, kind, email, payload, expires_at) values ($1, 'signup', $2, $3, now() + interval '24 hours')", [sha(t), email, { h }]);
      await envoyer(app, { a: email, langue, ...app.textes.confirmer(langue, `${app.page}#jeton=${t}&type=signup`) });
    }
    return {};
  },
  // Connexion par lien (sans mot de passe)
  async lien({ req, corps, app }) {
    if (!app.parLien) throw new Erreur('Introuvable.', 404);
    const email = lireMail(corps.email);
    await limite('lien-ip', ip(req), 15, 60); await limite('lien', email, 5, 60);
    await sql('delete from auth.tokens where expires_at < now()');
    const t = jeton();
    await sql("insert into auth.tokens (token_hash, kind, email, expires_at) values ($1, 'login', $2, now() + interval '1 hour')", [sha(t), email]);
    await envoyer(app, { a: email, ...app.textes.lien('fr', `${app.page}#jeton=${t}&type=login`) });
    return {};
  },
  async confirmer({ req, res, corps }) {
    const h = lireJeton(corps.jeton);
    await limite('jeton-ip', ip(req), 40, 15);
    const u = await transaction(async (c) => {
      const t = (await c.query("delete from auth.tokens where token_hash = $1 and kind in ('signup','login') and expires_at > now() returning kind, email, payload", [h])).rows[0];
      if (!t) throw new Erreur('Lien invalide ou expiré.', 400, 'lien');
      const r = t.kind === 'signup'
        ? await c.query('insert into auth.users (email, password_hash) values ($1, $2) on conflict (email) do nothing returning id, email', [t.email, t.payload.h])
        : await c.query('insert into auth.users (email) values ($1) on conflict (email) do update set email = excluded.email returning id, email', [t.email]);
      if (!r.rows[0]) throw new Erreur('already registered', 409);
      await c.query('delete from auth.tokens where email = $1 and kind = $2', [t.email, t.kind]);
      return r.rows[0];
    });
    await ouvrir(res, u.id);
    return { user: u };
  },
  async connexion({ req, res, corps, app }) {
    if (!app.motDePasse) throw new Erreur('Introuvable.', 404);
    const email = lireMail(corps.email);
    await limite('connexion-ip', ip(req), 40, 15); await limite('connexion', email, 10, 15);
    const [u] = await sql('select id, email, password_hash from auth.users where email = $1', [email]);
    const ok = await bcrypt.compare(typeof corps.password === 'string' ? corps.password.slice(0, 200) : '', u?.password_hash || LEURRE);
    if (!u?.password_hash || !ok) throw new Erreur('Invalid login credentials', 401);
    await sql("delete from auth.limits where key = $1 or window_start < now() - interval '1 day'", [sha(`connexion:${email}`)]);
    await sql('delete from auth.sessions where expires_at < now()');
    await ouvrir(res, u.id);
    return { user: { id: u.id, email: u.email } };
  },
  async deconnexion({ req, res }) {
    const t = lireCookie(req);
    if (t) await sql('delete from auth.sessions where token_hash = $1', [sha(t)]);
    poserCookie(res, '', 0);
    return {};
  },
  async oubli({ req, corps, app }) {
    if (!app.motDePasse) throw new Erreur('Introuvable.', 404);
    const email = lireMail(corps.email); const langue = lireLangue(corps.langue);
    await limite('oubli-ip', ip(req), 10, 60); await limite('oubli', email, 4, 60);
    const [u] = await sql('select id from auth.users where email = $1', [email]);
    if (u) {
      const t = jeton();
      await sql("insert into auth.tokens (token_hash, kind, email, user_id, expires_at) values ($1, 'reset', $2, $3, now() + interval '1 hour')", [sha(t), email, u.id]);
      await envoyer(app, { a: email, langue, ...app.textes.oubli(langue, `${app.page}#jeton=${t}&type=recovery`) }).catch((e) => journal('[mail oubli]', e));
    } else if (!ESSAI) await pause(400 + Math.random() * 900);
    return {};
  },
  async recuperation({ req, corps }) { // le lien est-il encore bon ? (il n'est pas consommé ici)
    const h = lireJeton(corps.jeton);
    await limite('jeton-ip', ip(req), 40, 15);
    const [u] = await sql("select u.id, u.email from auth.tokens t join auth.users u on u.id = t.user_id where t.token_hash = $1 and t.kind = 'reset' and t.expires_at > now()", [h]);
    if (!u) throw new Erreur('Lien invalide ou expiré.', 400, 'lien');
    return { user: u };
  },
  async 'nouveau-mot-de-passe'({ req, res, corps, app }) {
    const mdp = lireMdp(corps.password, app.motDePasse || 10); const h = lireJeton(corps.jeton);
    await limite('jeton-ip', ip(req), 40, 15);
    const empreinte = await bcrypt.hash(mdp, COUT);
    const u = await transaction(async (c) => {
      const t = (await c.query("delete from auth.tokens where token_hash = $1 and kind = 'reset' and expires_at > now() returning user_id", [h])).rows[0];
      if (!t) throw new Erreur('Lien invalide ou expiré.', 400, 'lien');
      await c.query("delete from auth.tokens where user_id = $1", [t.user_id]);
      await c.query('delete from auth.sessions where user_id = $1', [t.user_id]);
      return (await c.query('update auth.users set password_hash = $2 where id = $1 returning id, email', [t.user_id, empreinte])).rows[0];
    });
    await ouvrir(res, u.id);
    return { user: u };
  }
};

/* ─── Données ─── */
const OPS = { eq: '=', gt: '>', lt: '<', gte: '>=', lte: '<=', neq: '<>' };
async function requete({ user, corps, app }) {
  const { table, op } = corps;
  if (!app.tables.includes(table)) throw new Erreur('Demande invalide.');
  const t = `public.${ident(table)}`; const v = [];
  const p = (x) => { if (x !== null && !['string', 'number', 'boolean'].includes(typeof x)) throw new Erreur('Demande invalide.'); v.push(x); return `$${v.length}`; };
  const cols = !corps.colonnes || corps.colonnes === '*' ? '*' : String(corps.colonnes).split(',').map((c) => ident(c.trim())).join(', ');
  const filtres = Array.isArray(corps.filtres) ? corps.filtres : [];
  const ou = () => filtres.length ? ' where ' + filtres.map(([c, o, x]) => { if (!OPS[o]) throw new Erreur('Demande invalide.'); return `${ident(c)} ${OPS[o]} ${p(x)}`; }).join(' and ') : '';
  let q;
  if (op === 'select') {
    q = `select ${cols} from ${t}${ou()}`;
    if (corps.ordre) q += ` order by ${ident(corps.ordre[0])} ${corps.ordre[1] === false ? 'desc' : 'asc'}`;
    q += ` limit ${Math.min(Math.max(parseInt(corps.limite, 10) || 1000, 1), 1000)}`;
  } else {
    if (op !== 'insert' && !filtres.length) throw new Erreur('Demande invalide.'); // jamais de modification de toute une table
    const val = corps.valeurs; let champs = '';
    if (op !== 'delete') {
      if (!val || typeof val !== 'object' || Array.isArray(val) || !Object.keys(val).length) throw new Erreur('Demande invalide.');
      champs = Object.keys(val).map(ident).join(', '); v.push(JSON.stringify(val));
    }
    const src = `(select ${champs} from jsonb_populate_record(null::${t}, $1::jsonb))`;
    if (op === 'insert') q = `insert into ${t} (${champs}) ${src.slice(1, -1)}`;
    else if (op === 'update') q = `update ${t} set (${champs}) = ${Object.keys(val).length === 1 ? src : src}${ou()}`;
    else if (op === 'delete') q = `delete from ${t}${ou()}`;
    else throw new Erreur('Demande invalide.');
    if (corps.retour) q += ` returning ${cols}`;
  }
  return commeMembre(user.id, async (c) => {
    if (op !== 'select' && !corps.retour) { await c.query(q, v); return { data: null }; }
    const r = await c.query(op === 'select' ? `select coalesce(jsonb_agg(to_jsonb(x)), '[]') as d from (${q}) x` : `with x as (${q}) select coalesce(jsonb_agg(to_jsonb(x)), '[]') as d from x`, v);
    return { data: r.rows[0].d };
  });
}
async function fonction({ user, corps, app }) {
  const genre = Object.hasOwn(app.fonctions, corps.nom) ? app.fonctions[corps.nom] : null;
  if (!genre) throw new Erreur('Demande invalide.');
  const args = corps.args && typeof corps.args === 'object' ? corps.args : {}; const v = [];
  const liste = Object.entries(args).map(([k, x]) => { v.push(x); return `${ident(k)} => $${v.length}`; }).join(', ');
  const appel = `public.${ident(corps.nom)}(${liste})`;
  return commeMembre(user.id, async (c) => {
    if (genre === 'rien') { await c.query(`select ${appel}`, v); return { data: null }; }
    const r = await c.query(genre === 'lignes' ? `select coalesce(jsonb_agg(to_jsonb(x)), '[]') as d from ${appel} x` : `select to_jsonb(${appel}) as d`, v);
    return { data: r.rows[0].d };
  });
}

/* ─── Fichiers ─── */
const cleLiens = () => createHmac('sha256', urlBase()).update('liens-de-fichiers:v1').digest();
const signature = (b, n, e, d) => createHmac('sha256', cleLiens()).update(JSON.stringify([b, n, String(e), d])).digest('hex');
const lireSeau = (app, b) => { if (!Object.hasOwn(app.seaux, b)) throw new Erreur('Demande invalide.'); return app.seaux[b]; };
const lireChemin = (n) => { if (typeof n !== 'string' || !/^[\w-]+(\/[\w-]+)*\/[\w.-]{1,120}$/.test(n) || n.includes('..')) throw new Erreur('Demande invalide.'); return n; };
function typeReel(d) {
  if (d.length > 12 && d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff) return 'image/jpeg';
  if (d.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (d.subarray(0, 4).toString() === 'RIFF' && d.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (d.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  return null;
}
const fichiers = {
  async envoyer({ user, q, brut, app }) {
    const s = lireSeau(app, q.get('b')); const n = lireChemin(q.get('n'));
    if (!brut.length || brut.length > s.max) throw new Erreur('Fichier trop lourd.', 413);
    const type = typeReel(brut);
    if (!s.types.includes(type)) throw new Erreur('Format refusé.', 415);
    await limite('envoi', user.id, 60, 60);
    const [{ n: deja }] = await sql('select count(*)::int as n from storage.objects where bucket_id = $1 and starts_with(name, $2)', [q.get('b'), `${n.split('/')[0]}/`]);
    if (deja >= s.nombre) throw new Erreur('Trop de fichiers.', 413);
    await commeMembre(user.id, (c) => c.query('insert into storage.objects (bucket_id, name, content_type, size, data) values ($1,$2,$3,$4,$5)', [q.get('b'), n, type, brut.length, brut]));
    return { data: { path: n } };
  },
  async lien({ user, corps, app }) {
    lireSeau(app, corps.seau); const n = lireChemin(corps.chemin);
    const r = await commeMembre(user.id, (c) => c.query('select 1 from storage.objects where bucket_id = $1 and name = $2', [corps.seau, n]));
    if (!r.rowCount) throw new Erreur('Object not found', 404);
    const e = Date.now() + Math.min(Math.max(Number(corps.secondes) || 60, 10), 3600) * 1000; const d = corps.telecharger ? '1' : '';
    return { data: { signedUrl: `/api/fichier?${new URLSearchParams({ b: corps.seau, n, e: String(e), d, s: signature(corps.seau, n, e, d) })}` } };
  },
  async supprimer({ user, corps, app }) {
    lireSeau(app, corps.seau);
    const l = (Array.isArray(corps.chemins) ? corps.chemins : []).slice(0, 50).map(lireChemin);
    await commeMembre(user.id, (c) => c.query('delete from storage.objects where bucket_id = $1 and name = any($2)', [corps.seau, l]));
    return { data: null };
  },
  async lister({ user, corps, app }) {
    lireSeau(app, corps.seau);
    const d = String(corps.dossier || ''); if (!/^[\w-]{1,80}$/.test(d)) throw new Erreur('Demande invalide.');
    const r = await commeMembre(user.id, (c) => c.query('select substr(name, length($2) + 1) as name from storage.objects where bucket_id = $1 and starts_with(name, $2) limit 100', [corps.seau, `${d}/`]));
    return { data: r.rows };
  }
};
async function servir({ q, res, app }) {
  const [b, n, e, d, s] = ['b', 'n', 'e', 'd', 's'].map((k) => q.get(k) || '');
  if (!/^[0-9a-f]{64}$/.test(s) || !/^\d{13}$/.test(e) || Number(e) < Date.now() || !timingSafeEqual(Buffer.from(signature(b, n, e, d), 'hex'), Buffer.from(s, 'hex'))) throw new Erreur('Lien invalide ou expiré.', 403);
  lireSeau(app, b);
  const [f] = await sql('select content_type, data from storage.objects where bucket_id = $1 and name = $2', [b, n]);
  if (!f) throw new Erreur('Introuvable.', 404);
  res.setHeader('Content-Type', f.content_type);
  res.setHeader('Content-Disposition', d ? `attachment; filename="${n.split('/').pop()}"` : 'inline');
  res.setHeader('Cache-Control', 'private, max-age=3000');
  res.statusCode = 200; res.end(f.data);
}

/* ─── Paiements : message de Stripe, signature vérifiée ─── */
export function evenementStripe(req, brut) {
  const cle = (process.env.STRIPE_WEBHOOK_SECRET || '').replace(/\s+/g, '');
  if (!cle) throw new Erreur('Liaison Stripe non configurée.', 503);
  const parts = String(req.headers['stripe-signature'] || '').split(',').map((x) => x.trim().split('='));
  const t = parts.find((x) => x[0] === 't')?.[1];
  const attendu = createHmac('sha256', cle).update(`${t}.`).update(brut).digest();
  const ok = t && Math.abs(Date.now() / 1000 - Number(t)) < 600 && parts.some(([k, x]) => k === 'v1' && /^[0-9a-f]{64}$/.test(x || '') && timingSafeEqual(Buffer.from(x, 'hex'), attendu));
  if (!ok) throw new Erreur('Signature invalide.', 400);
  return JSON.parse(brut.toString('utf8'));
}

/* ─── Aiguillage ─── */
async function lireCorps(req, max) {
  const m = []; let n = 0;
  for await (const b of req) { n += b.length; if (n > max) throw new Erreur('Demande trop volumineuse.', 413); m.push(b); }
  return Buffer.concat(m);
}
export const application = (app) => async (req, res) => {
  const repondre = (statut, o) => { res.statusCode = statut; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const u = new URL(req.url, 'http://x'); const chemin = u.pathname.replace(/^\/api\/?/, '');
  try {
    if (req.method === 'GET' && chemin === 'fichier') return await servir({ q: u.searchParams, res, app });
    if (req.method === 'POST' && chemin === 'stripe' && app.stripe) return repondre(200, await app.stripe(evenementStripe(req, await lireCorps(req, 1e6))));
    if (req.method !== 'POST') return repondre(req.method === 'GET' ? 404 : 405, { error: { message: 'Introuvable.' } });
    // Uniquement depuis nos propres pages
    let memeSite = false; try { memeSite = new URL(req.headers.origin).host === String(req.headers['x-forwarded-host'] || req.headers.host); } catch { /* absente */ }
    if (!memeSite) throw new Erreur('Demande refusée.', 403);
    const [groupe, action] = chemin.split('/');
    const envoi = groupe === 'fichiers' && action === 'envoyer';
    const brut = await lireCorps(req, envoi ? 4.2e6 : 2e5);
    let corps = {};
    if (!envoi) {
      if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new Erreur('Demande refusée.', 415);
      try { corps = JSON.parse(brut.toString('utf8') || '{}'); } catch { throw new Erreur('Demande invalide.'); }
      if (!corps || typeof corps !== 'object' || Array.isArray(corps)) throw new Erreur('Demande invalide.');
    }
    const x = { req, res, corps, brut, q: u.searchParams, app };
    if (groupe === 'compte' && Object.hasOwn(comptes, action)) return repondre(200, await comptes[action](x));
    if (groupe === 'public' && Object.hasOwn(app.publiques || {}, action)) return repondre(200, await app.publiques[action](x)); // sans compte, avec limites
    const f = groupe === 'donnees' ? { requete, fonction }[action] : groupe === 'fichiers' && Object.hasOwn(fichiers, action) ? fichiers[action] : groupe === 'action' && Object.hasOwn(app.actions || {}, action) ? app.actions[action] : null;
    if (!f) throw new Erreur('Introuvable.', 404);
    x.user = await membre(req);
    if (!x.user) throw new Erreur('Session expirée.', 401, 'session');
    return repondre(200, await f(x));
  } catch (e) {
    if (res.headersSent) return res.end();
    if (e instanceof Erreur) return repondre(e.statut, { error: { message: e.message, code: e.code } });
    if (e.code === 'P0001') return repondre(400, { error: { message: e.message, code: e.code } }); // refus prévu par la base (AGE_18, LIKE_LIMIT…)
    if (/^(22|23|42501)/.test(e.code || '')) { journal(`[refus ${chemin}]`, e); return repondre(e.code === '42501' ? 403 : 400, { error: { message: 'Demande refusée.', code: e.code } }); }
    journal(`[erreur ${chemin}]`, e);
    repondre(500, { error: { message: 'Erreur interne.' } });
  }
};
