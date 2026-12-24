# İki Yaka (ikiyaka.fr)

Site de rencontres en français, turc et allemand (/, /tr, /de). Pages dans `site/`, moteur dans `serveur/` et `api/`.

- **Base** : Neon « iki-yaka » (Francfort, offre gratuite), reliée à Vercel (production seulement). `serveur/migrer.mjs` prépare les tables à chaque mise en ligne, sans rien effacer.
- **Sécurité** : les demandes des membres passent par le rôle `authenticated` ; les règles d'accès de `serveur/application.sql` s'appliquent toujours.
- **Clés dans Vercel** : `DATABASE_URL` (posée par Neon), `SMTP_PASS` (boîte contact@ikiyaka.fr), `STRIPE_WEBHOOK_SECRET` (liaison Stripe « İki Yaka : activation du Premium », adresse https://ikiyaka.fr/api/stripe).
- **Essais** : `essais/essais.mjs` (serveur) et `essais/navigateur.mjs` (navigateur), sur une base Postgres locale. À lancer avant toute mise en ligne.
- **Ancienne base** : Supabase « iki-yaka », en pause et vide de membres au 17/12/2026, non effacée.
- **Langues** : français dans `site/index.html`, turc et allemand dans `site/langues.js` et `site/app.js`. Après une modification : `python3 outils/pages-langues.py`.
- **Rétractation en ligne** : `site/retractation.html`, demandes dans la table `withdrawals`, alerte à contact@ikiyaka.fr, remboursement à faire dans Stripe sous 14 jours.
