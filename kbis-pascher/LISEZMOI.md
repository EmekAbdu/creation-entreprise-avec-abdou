# kbis-pascher.fr

Site sans WordPress : pages fixes (`build.mjs`), serveur (`api/`), base Neon (Postgres) (`sql/schema.sql`), paiement Stripe, e-mails par la boîte info@kbis-pascher.fr.

Clés à poser dans Vercel (jamais dans le code) : `DATABASE_URL` (posée par Neon), `STRIPE_SECRET_KEY`, `SMTP_PASS`, `CRON_SECRET`, `ADMIN_EMAIL`.
Sans ces clés, la recherche et les fiches fonctionnent ; les comptes et le paiement affichent « ouvrent bientôt ».

Tests : `npm run build && npm test` (demande Postgres en local, voir `tests/banc.mjs`).
Avant la bascule : reprendre les abonnés (retrouvés chez Stripe par leur e-mail), couper l'ancien webhook, garder l'ancien site en secours un mois.

La base est créée dans Vercel > Storage (Neon, Francfort, formule gratuite). Les tables se mettent à jour seules à chaque mise en ligne (`sql/appliquer.mjs`).
Après l'ajout d'une clé dans Vercel, une nouvelle mise en ligne est nécessaire pour qu'elle soit prise en compte.
La boîte info@ a la double sécurité : `SMTP_PASS` est un mot de passe d'application Hostinger, pas le mot de passe habituel.
Stripe : clé limitée « kbis-pascher_site » (6 autorisations en écriture : Customers, Products, Prices, Subscriptions, Checkout Sessions, Customer Portal), posée le 24/12/2026.
Bascule faite le 24/12/2026. Retour en arrière chez Hostinger (DNS) : ALIAS @ → kbis-pascher.fr.cdn.hstgr.net et CNAME www → www.kbis-pascher.fr.cdn.hstgr.net (retirer la ligne A @). Ancien site WordPress gardé chez Hostinger jusqu'à fin janvier 2027.
