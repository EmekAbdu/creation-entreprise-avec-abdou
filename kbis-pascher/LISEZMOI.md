# kbis-pascher.fr

Site sans WordPress : pages fixes (`build.mjs`), serveur (`api/`), base Supabase (`sql/schema.sql`), paiement Stripe, e-mails par la boîte info@kbis-pascher.fr.

Clés à poser dans Vercel (jamais dans le code) : `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `STRIPE_SECRET_KEY`, `SMTP_PASS`, `CRON_SECRET`, `ADMIN_EMAIL`.
Sans ces clés, la recherche et les fiches fonctionnent ; les comptes et le paiement affichent « ouvrent bientôt ».

Tests : `npm run build && npm test` (demande Postgres et PostgREST en local, voir `tests/banc.mjs`).
Avant la bascule : reprendre les abonnés (retrouvés chez Stripe par leur e-mail), couper l'ancien webhook, garder l'ancien site en secours un mois.
