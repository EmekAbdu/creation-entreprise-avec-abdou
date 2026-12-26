// Fabrique le site : une vraie page par adresse, sans outil externe
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pages, articles, dateLongue } from './src/pages.mjs';
import { legal } from './src/legal.mjs';
const D = 'dist', RACINE = 'https://kbis-pascher.fr';
rmSync(D, { recursive: true, force: true }); mkdirSync(D + '/fichiers', { recursive: true }); cpSync('public', D, { recursive: true });
const fichier = (nom, contenu) => { const [b, e] = nom.split(/\.(?=[^.]+$)/), n = `/fichiers/${b}-${createHash('sha256').update(contenu).digest('hex').slice(0, 8)}.${e}`; writeFileSync(D + n, contenu); return n; };
const P = 'node_modules/@fontsource-variable/figtree/files/';
const police = fichier('figtree.woff2', readFileSync(P + 'figtree-latin-wght-normal.woff2'));
const css = fichier('site.css', readFileSync('src/site.css', 'utf8').replace('__POLICE__', police));
const pdf = fichier('jspdf.js', readFileSync('node_modules/jspdf/dist/jspdf.umd.min.js'));
const js = fichier('site.js', readFileSync('src/site.js', 'utf8').replace('__PDF__', pdf));
const esc = s => s.replace(/&(?!\w+;|#)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// En français, « : ; ? ! » ne doivent jamais passer seuls à la ligne
const espaces = h => h.replace(/>[^<]+</g, t => t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=€|\d{3}\b)/g, '$1\u00a0'));
const menu = [['recherche', 'Recherche', '/recherche/'], ['abonnement', 'Abonnement', '/abonnement/'], ['blog', 'Guides', '/blog/'], ['contact', 'Contact', '/contact/']];
const gabarit = p => `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-site-verification" content="LZjZK726nFOOUU6ESlxMOaYgFrQcFeInd-y939c6Hx4">
<title>${esc(p.titre)}</title><meta name="description" content="${esc(p.desc)}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${RACINE}${p.url}">`}
<meta property="og:title" content="${esc(p.titre)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${RACINE}${p.url}"><meta property="og:image" content="${RACINE}/images/partage.png"><meta property="og:locale" content="fr_FR">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#ffffff">
<link rel="preload" href="${police}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${css}">${p.ld ? `<script type="application/ld+json">${JSON.stringify(p.ld).replace(/</g, '\\u003c')}</script>` : ''}
<script src="${js}" defer></script></head><body>
<header class="entete"><div class="cadre"><a class="saut" href="#contenu">Aller au contenu</a>
<a class="logo" href="/"><img src="/images/logo-kbis-pascher.png" width="269" height="68" alt="kbis-pascher.fr, accueil"></a>
<nav aria-label="Menu principal">${menu.map(([k, t, u]) => `<a href="${u}"${p.menu === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><a class="btn second compte" href="/mon-compte/">Mon compte</a></div></header>
<main id="contenu">${espaces(p.html)}</main>
<footer><div class="cadre"><p>kbis-pascher.fr est un site privé, édité par TOUTAVENDRE. Il ne délivre pas d’extrait Kbis.</p>
<nav aria-label="Liens légaux"><a href="/mentions-legales/">Mentions légales</a><a href="/cgv/">Conditions de vente</a><a href="/confidentialite/">Confidentialité</a><a href="/mon-compte/">Résilier un abonnement</a><a href="/retractation/">Renoncer au contrat ici</a><a href="/kbis-pas-cher/">Prix d’un Kbis</a><a href="/verifier-un-sous-traitant/">Vérifier un sous-traitant</a><a href="/contact/">Contact</a></nav>
<p class="petit">Données publiques : Annuaire des Entreprises (INSEE, INPI), Licence Ouverte 2.0.</p></div></footer></body></html>`;
const verifier = '<aside class="encart"><h2>Vérifiez vos futurs partenaires</h2><p>Avant de signer avec un client, un fournisseur ou un associé, regardez si son entreprise est active et qui la dirige. 5 fiches gratuites par jour, sans inscription.</p><p><a class="btn" href="/recherche/">Rechercher une entreprise</a></p></aside><p class="petit">Ce guide donne une information générale. Il ne remplace pas l’avis d’un avocat ou d’un expert-comptable sur votre situation.</p>';
// Titres courts : Google coupe après 60 caractères environ
const COURTS = { 'creer-une-entreprise-sans-argent-est-ce-vraiment-possible-en-2026': 'Créer une entreprise sans argent : est-ce possible ?', 'les-10-erreurs-a-eviter-lors-de-la-creation-dune-entreprise-en-2026': 'Création d’entreprise : les 10 erreurs à éviter', 'capital-social-quel-montant-choisir-pour-votre-entreprise-en-2026': 'Capital social : quel montant choisir ?', 'comment-changer-de-forme-juridique-sans-tout-perdre-en-2026': 'Changer de forme juridique : les étapes et les coûts' };
const titreSeo = a => { const t = COURTS[a.slug] || a.titre; return t.length <= 43 ? `${t} | kbis-pascher.fr` : t; };
// Chaque guide renvoie vers trois autres : aucun guide n'est isolé
const aussi = a => { const i = articles.indexOf(a); return `<h2>À lire aussi</h2><ul>${[1, 2, 3].map(k => articles[(i + k) % articles.length]).map(b => `<li><a href="/${b.slug}/">${b.titre}</a></li>`).join('')}<li><a href="/verifier-un-sous-traitant/">Vérifier un sous-traitant : les documents obligatoires</a></li></ul>`; };
const tout = [...pages, ...legal,
  { url: '/blog/', menu: 'blog', titre: 'Guides : créer et gérer une entreprise | kbis-pascher.fr', desc: 'SARL, SAS, micro-entreprise, capital, immatriculation : des guides simples pour créer et gérer votre entreprise.', html: `<section class="page"><div class="cadre etroit"><h1>Guides pour créer et gérer une entreprise</h1><ul class="articles"><li><h2><a href="/kbis-pas-cher/">Kbis pas cher : le vrai prix, et quand il est gratuit</a></h2><p>Gratuit pour le dirigeant, 3,06 € en ligne : les prix officiels et les pièges.</p></li><li><h2><a href="/verifier-un-sous-traitant/">Vérifier un sous-traitant : ce que la loi vous demande</a></h2><p>Les documents à réclamer à partir de 5 000 € HT, puis tous les six mois.</p></li>${articles.map(a => `<li><h2><a href="/${a.slug}/">${a.titre}</a></h2><p>${a.resume}</p></li>`).join('')}</ul></div></section>` },
  ...articles.map(a => ({ url: `/${a.slug}/`, menu: 'blog', titre: titreSeo(a), desc: a.resume, ld: { '@context': 'https://schema.org', '@type': 'Article', headline: a.titre, image: `${RACINE}/images/partage.png`, datePublished: a.date, dateModified: '2026-12-24', author: { '@type': 'Organization', name: 'kbis-pascher.fr' }, mainEntityOfPage: `${RACINE}/${a.slug}/` }, html: `<article class="page"><div class="cadre etroit prose"><p class="petit"><a href="/blog/">Guides</a></p><h1>${a.titre}</h1><p class="petit">Relu et mis à jour le ${dateLongue('2026-12-24')}.</p>${a.html}${verifier}${aussi(a)}</div></article>` })),
];
for (const p of tout) { mkdirSync(D + p.url, { recursive: true }); writeFileSync(`${D}${p.url}index.html`, gabarit(p)); }
writeFileSync(D + '/404.html', gabarit({ url: '/', noindex: true, titre: 'Page introuvable | kbis-pascher.fr', desc: 'Cette page n’existe pas ou a changé d’adresse.', html: '<section class="page"><div class="cadre etroit prose"><h1>Cette page n’existe pas</h1><p>Elle a peut-être changé d’adresse.</p><p><a class="btn" href="/recherche/">Rechercher une entreprise</a></p></div></section>' }));
writeFileSync(D + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${tout.filter(p => !p.noindex).map(p => `<url><loc>${RACINE}${p.url}</loc><lastmod>2026-12-26</lastmod></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(D + '/robots.txt', `User-agent: *\nDisallow: /api/\n\nSitemap: ${RACINE}/sitemap.xml\n`);
console.log(`${tout.length} pages, ${readdirSync(D + '/fichiers').length} fichiers`);
