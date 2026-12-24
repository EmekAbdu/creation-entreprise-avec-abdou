// Prépare la base à chaque mise en ligne de production. N'efface jamais rien.
import { readFileSync } from 'node:fs';
import pg from 'pg';
const lire = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') { console.log('Essai : base non modifiée.'); process.exit(0); }
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL manquant : mise en ligne arrêtée.'); process.exit(1); }
const u = new URL(url); for (const k of ['sslmode', 'channel_binding']) u.searchParams.delete(k);
const c = new pg.Client({ connectionString: u.toString(), ssl: ['localhost', '127.0.0.1'].includes(u.hostname) ? false : { rejectUnauthorized: true } });
await c.connect();
try {
  await c.query('begin');
  await c.query("select pg_advisory_xact_lock(hashtext('migration'))");
  await c.query(lire('./socle.sql'));
  await c.query('create table if not exists auth.migrations (name text primary key, at timestamptz not null default now())');
  for (const f of ['application.sql', 'allemand.sql']) {
    if ((await c.query('select 1 from auth.migrations where name = $1', [f])).rowCount) continue;
    await c.query(lire('./' + f));
    await c.query('insert into auth.migrations (name) values ($1)', [f]);
    console.log('Appliqué :', f);
  }
  await c.query('commit');
  console.log('Base prête.');
} catch (e) { await c.query('rollback'); console.error(String(e.message).replace(/postgres\S+/g, '')); process.exitCode = 1; }
await c.end();
