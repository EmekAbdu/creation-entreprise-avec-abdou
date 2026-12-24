// Banc d'essai local : vrai serveur du site, vraie base (Postgres + PostgREST), faux Stripe, faux service public, fausse boîte mail
import http from 'node:http'; import net from 'node:net'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname } from 'node:path'; import { createHmac, randomUUID } from 'node:crypto'; import { execFileSync, spawn } from 'node:child_process';
const RACINE = new URL('..', import.meta.url).pathname;
const lire = f => JSON.parse(readFileSync(join(RACINE, 'tests', f), 'utf8').replace(/^\uFEFF/, ''));
const SQL = (q, b = 'kbp') => execFileSync('psql', ['-h', '/tmp', '-p', '5499', '-U', 'postgres', '-d', b, '-qAt', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
export const sql = SQL;
const ecoute = (s, p) => new Promise(r => s.listen(p, '127.0.0.1', r));
const corpsDe = req => new Promise(r => { let b = ''; req.on('data', x => b += x); req.on('end', () => r(b)); });
export const etat = { mails: [], entreprises: {}, stripe: { clients: {}, subs: {}, sessions: {}, prix: [], portails: [], appels: [] }, panneApi: false, panneMail: false };
const arbre = p => { const o = {}; for (const [k, v] of new URLSearchParams(p)) { const c = k.replace(/\]/g, '').split('['); let x = o; c.forEach((n, i) => i === c.length - 1 ? x[n] = v : x = x[n] ??= {}); } return o; };

export async function demarrer(port = 3100) {
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), sec = 'un-secret-de-test-assez-long-pour-hs256-123456';
  const h = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role: 'service_role' })}`, jeton = `${h}.${createHmac('sha256', sec).update(h).digest('base64url')}`;
  SQL('drop database if exists kbp with (force)', 'postgres'); SQL('create database kbp', 'postgres');
  for (const r of ['anon', 'authenticated', 'service_role']) try { SQL(`create role ${r} ${r === 'service_role' ? 'bypassrls' : ''}`, 'postgres'); } catch {}
  SQL('grant usage on schema public to anon, authenticated, service_role; alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;');
  execFileSync('psql', ['-h', '/tmp', '-p', '5499', '-U', 'postgres', '-d', 'kbp', '-q', '-v', 'ON_ERROR_STOP=1', '-1', '-f', join(RACINE, 'sql/schema.sql')], { stdio: ['ignore', 'ignore', 'inherit'] });
  const conf = '/tmp/kbp-pgrst.conf'; (await import('node:fs')).writeFileSync(conf, `db-uri = "postgres://postgres@localhost:5499/kbp"\ndb-schemas = "public"\ndb-anon-role = "anon"\njwt-secret = "${sec}"\nserver-port = ${port + 3}\n`);
  const pg = spawn('/tmp/banc/postgrest', [conf], { stdio: 'ignore' });

  const edf = lire('kbis-pascher-exemple-fiche.json').results[0], liste = lire('kbis-pascher-exemple-recherche.json');
  etat.entreprises[edf.siren] = edf; for (const e of liste.results) etat.entreprises[e.siren] = e;
  const pub = http.createServer((req, res) => {
    if (etat.panneApi) { res.writeHead(500); return res.end('x'); }
    const q = new URL(req.url, 'http://x').searchParams, t = q.get('q'), page = +q.get('page');
    const r = /^\d{9}$/.test(t) ? { results: etat.entreprises[t] ? [etat.entreprises[t]] : [], total_results: etat.entreprises[t] ? 1 : 0, page: 1, total_pages: 1 } : /introuvable/.test(t) ? { results: [], total_results: 0, page: 1, total_pages: 0 } : { ...liste, page };
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(r));
  });
  const S = etat.stripe, maintenant = () => Math.floor(Date.now() / 1000);
  const str = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), c = u.pathname.slice(4), p = arbre(req.method === 'GET' ? u.search : await corpsDe(req)); S.appels.push([req.method, c, p]);
    const rep = (o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); }, l = a => rep({ data: a });
    if (req.headers.authorization !== 'Bearer sk_test_banc') return rep({ error: { message: 'clé' } }, 401);
    if (req.method === 'GET') {
      if (c === 'prices') return l(S.prix); if (c === 'customers') return l(Object.values(S.clients).filter(x => x.email === p.email));
      if (c === 'subscriptions') return l(Object.values(S.subs).filter(x => x.customer === p.customer)); if (c === 'billing_portal/configurations') return l(S.portails);
      if (c === 'checkout/sessions') return l(Object.values(S.sessions).filter(x => x.customer === p.customer && x.status === p.status));
    }
    if (c === 'products') return rep({ id: 'prod_1' });
    if (c === 'prices') { const x = { id: 'price_1', unit_amount: +p.unit_amount, currency: p.currency, recurring: p.recurring, lookup_key: p.lookup_key }; S.prix.push(x); return rep(x); }
    if (c === 'customers') { const id = 'cus_' + randomUUID().slice(0, 8); return rep(S.clients[id] = { id, email: p.email, name: p.name, metadata: p.metadata }); }
    if (c === 'checkout/sessions') { const id = 'cs_' + randomUUID().slice(0, 8); return rep(S.sessions[id] = { id, customer: p.customer, status: 'open', params: p, url: `http://127.0.0.1:${port}/essai-stripe/?${id}` }); }
    let m; if (m = c.match(/^checkout\/sessions\/(.+)\/expire$/)) { S.sessions[m[1]].status = 'expired'; return rep({}); }
    if (m = c.match(/^subscriptions\/(.+)$/)) { S.subs[m[1]].cancel_at_period_end = p.cancel_at_period_end === 'true'; return rep(S.subs[m[1]]); }
    if (c === 'billing_portal/configurations') { const x = { id: 'bpc_1', metadata: p.metadata }; S.portails.push(x); return rep(x); }
    if (c === 'billing_portal/sessions') return rep({ url: `http://127.0.0.1:${port}/essai-stripe/?portail` });
    rep({ error: { message: 'inconnu ' + c } }, 404);
  });
  // Paiement réussi sur la page Stripe
  etat.payer = client => { const s = Object.values(S.sessions).find(x => x.customer === client && x.status === 'open'); s.status = 'complete'; const essai = +s.params.subscription_data?.trial_end || null, id = 'sub_' + randomUUID().slice(0, 8);
    return S.subs[id] = { id, customer: client, status: essai ? 'trialing' : 'active', trial_end: essai, current_period_end: essai || maintenant() + 30 * 86400, created: maintenant(), cancel_at_period_end: false, items: { data: [{ price: S.prix[0] }] } }; };
  const smtp = net.createServer(s => { let data = false, tampon = ''; s.on('error', () => {}); s.write('220 essai\r\n'); s.on('data', d => { tampon += d; for (;;) {
    if (data) { const i = tampon.indexOf('\r\n.\r\n'); if (i < 0) return; const brut = tampon.slice(0, i); tampon = tampon.slice(i + 5); data = false; if (etat.panneMail) { s.write('550 non\r\n'); continue; } etat.mails.push(decoder(brut)); s.write('250 ok\r\n'); continue; }
    const i = tampon.indexOf('\r\n'); if (i < 0) return; const l = tampon.slice(0, i); tampon = tampon.slice(i + 2); if (/^DATA/i.test(l)) { data = true; s.write('354 go\r\n'); } else if (/^QUIT/i.test(l)) { s.end('221 bye\r\n'); } else s.write('250 ok\r\n'); } }); });
  function decoder(b) { const [e, ...c] = b.split('\r\n\r\n'); const tete = e.replace(/\r\n[ \t]+/g, ' '), g = n => (tete.match(new RegExp(`^${n}: (.*)$`, 'mi')) || [])[1] || ''; let t = c.join('\r\n\r\n'); const m = g('Content-Transfer-Encoding'); if (/base64/i.test(m)) t = Buffer.from(t, 'base64').toString(); else if (/quoted/i.test(m)) t = Buffer.from(t.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, x) => String.fromCharCode(parseInt(x, 16))), 'latin1').toString();
    const suj = g('Subject').replace(/\?=\s+=\?/g, '?==?').replace(/=\?UTF-8\?([QB])\?(.*?)\?=/gi, (_, k, v) => k.toUpperCase() === 'B' ? Buffer.from(v, 'base64').toString() : Buffer.from(v.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/g, (_, x) => String.fromCharCode(parseInt(x, 16))), 'latin1').toString()); return { a: g('To').replace(/[<>]/g, '').trim(), de: g('From'), repondre: g('Reply-To'), sujet: suj, texte: t }; }

  Object.assign(process.env, { SUPABASE_URL: `http://127.0.0.1:${port + 3}`, BASE_PREFIXE: '/', SUPABASE_SECRET_KEY: jeton, STRIPE_SECRET_KEY: 'sk_test_banc', STRIPE_ESSAI: `http://127.0.0.1:${port + 1}`, API_PUBLIQUE: `http://127.0.0.1:${port + 2}`, SMTP_ESSAI: String(port + 4), CRON_SECRET: 'secret-taches', ADMIN_EMAIL: 'patron@exemple.fr' });
  const conf2 = JSON.parse(readFileSync(join(RACINE, 'vercel.json'))), entetes = conf2.headers[0].headers;
  const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'text/xml', '.txt': 'text/plain' };
  const web = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'); for (const h of entetes) if (!/Strict/.test(h.key)) res.setHeader(h.key, h.value.replace('; upgrade-insecure-requests', ''));
    let m; if (m = u.pathname.match(/^\/api\/([a-z]+)$/)) {
      if (!existsSync(join(RACINE, 'api', m[1] + '.js'))) { res.writeHead(404); return res.end(); }
      const t = await corpsDe(req); req.query = Object.fromEntries(u.searchParams); try { req.body = t ? JSON.parse(t) : undefined; } catch { req.body = t; }
      res.status = s => { res.statusCode = s; return res; }; res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
      return (await import(join(RACINE, 'api', m[1] + '.js'))).default(req, res);
    }
    if (u.pathname === '/essai-stripe/') { res.setHeader('Content-Type', 'text/html'); return res.end('<h1>Page Stripe simulée</h1>'); }
    let f = join(RACINE, 'dist', decodeURIComponent(u.pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { res.statusCode = 404; f = join(RACINE, 'dist/404.html'); }
    res.setHeader('Content-Type', TYPES[extname(f)] || 'application/octet-stream'); res.end(readFileSync(f));
  });
  await Promise.all([ecoute(web, port), ecoute(str, port + 1), ecoute(pub, port + 2), ecoute(smtp, port + 4)]);
  for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${port + 3}/comptes`, { headers: { Authorization: `Bearer ${jeton}` } })).ok) break; } catch {} await new Promise(r => setTimeout(r, 150)); }
  return { url: `http://127.0.0.1:${port}`, base: `http://127.0.0.1:${port + 3}`, fin: () => { pg.kill(); web.close(); str.close(); pub.close(); smtp.close(); setTimeout(() => process.exit(process.exitCode || 0), 100); } };
}
let ko = 0, n = 0; export const ok = (c, m) => { n++; if (!c) { ko++; process.exitCode = 1; } console.log((c ? '✅ ' : '❌ ') + m); }; export const total = () => console.log(`\n${n} contrôles, ${ko} échec(s)`);
export const dernierCode = a => etat.mails.filter(m => m.a === a && /votre code/.test(m.sujet)).at(-1)?.sujet.slice(0, 6);
