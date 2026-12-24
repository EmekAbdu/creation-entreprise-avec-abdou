// Crée ou complète les tables à chaque mise en ligne (sans effet si tout existe déjà)
import { readFileSync } from 'node:fs';
import pg from 'pg';
const url = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '').replace(/\s+/g, '').replace('sslmode=require', 'sslmode=verify-full');
if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') console.log('Base : rien à faire hors production');
else if (!url) console.log('Base : pas encore branchée');
else {
  const c = new pg.Client({ connectionString: url, connectionTimeoutMillis: 20000 });
  try {
    await c.connect();
    await c.query('begin'); await c.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')); await c.query('commit');
    console.log('Base : tables à jour');
  } catch (e) { console.error('Base : échec', e.code || '', String(e.message).replace(/postgres(ql)?:\/\/\S+/g, '[masqué]')); process.exitCode = 1; }
  finally { await c.end().catch(() => {}); }
}
