// Pages lisibles par Google et par les réseaux sociaux : annonce, catégorie, informations, plan du site.
// Le navigateur affiche ensuite le site habituel. Ici, seule la clé publique est utilisée :
// la base ne montre donc que ce qu'un visiteur non connecté a le droit de voir.
import { T } from '../src/textes.js';
import { SUPABASE_URL, SUPABASE_KEY } from '../src/config.js';
import * as L from '../src/legal.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
const court = (s, n = 155) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
const prix = c => (c === null || c === undefined ? T.mots.prixLibre : c === 0 ? T.mots.gratuit : new Intl.NumberFormat(T.langue, { style: 'currency', currency: T.devise, maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100));
const photo = p => `${SUPABASE_URL}/storage/v1/object/public/photos/${p.chemin.split('/').map(encodeURIComponent).join('/')}`;
const photos = a => (a.photos || []).filter(p => p.verif === 'validee').sort((x, y) => x.ordre - y.ordre).map(photo);

// Le modèle est la page nue du site (app.html), lue sur le site lui-même. Il n'est gardé en mémoire que s'il
// vient de la même version que cette fonction : pendant une mise en ligne, les deux peuvent différer.
let modele = null, courant = '';
const VERSION = process.env.VERCEL_GIT_COMMIT_SHA || '';
const lireModele = () => modele || courant;
async function chargerModele(req) {
  if (modele) return;
  const essai = process.env.VERCEL_ENV === 'preview';
  const r = await fetch(`${essai ? `https://${process.env.VERCEL_URL}` : T.url}/app.html`, { headers: essai && req.headers.cookie ? { cookie: req.headers.cookie } : {}, signal: AbortSignal.timeout(6000) });
  const t = await r.text();
  if (!r.ok || !t.includes('<!--corps-->')) throw new Error(`Modèle ${r.status}`);
  courant = t;
  if (VERSION && t.includes(`content="${VERSION}"`)) modele = t;
}

async function lire(chemin) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`Base ${r.status}`);
  return r.json();
}
const visibles = () => `site=eq.${T.code}&statut=eq.en_ligne&verif=eq.validee${T.expire ? `&or=(expire_le.is.null,expire_le.gt.${new Date().toISOString()})` : ''}`;
const categories = () => lire(`categories?select=id,slug,nom&site=eq.${T.code}&order=ordre`);
const LISTE = 'id,titre,prix_centimes,ville,photos(chemin,ordre,verif)';

export function gabarit({ titre, desc, canonique, noindex, image, ld, corps }) {
  const tete = `<title>${esc(titre)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonique)}">`}
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image || T.image)}">
${canonique ? `<meta property="og:url" content="${esc(canonique)}">\n` : ''}${ld ? `<script type="application/ld+json">${json(ld)}</script>` : ''}`;
  // Remplacements par fonction : un « $ » écrit par un vendeur ne doit rien déclencher
  return lireModele()
    .replace(/<!--tete-->[\s\S]*?<!--\/tete-->/, () => tete)
    .replace('<!--corps-->', () => `<main class="conteneur" id="contenu">${corps}</main>`);
}
const fil = etapes => ({ '@type': 'BreadcrumbList', itemListElement: etapes.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: T.url + item })) });
const liens = cats => `<nav aria-label="${esc(T.mots.categories)}"><ul>${cats.map(c => `<li><a href="/${T.dossier}/${esc(c.slug)}">${esc(c.nom)}</a></li>`).join('')}</ul></nav>`;
const liste = annonces => `<ul>${annonces.map(a => `<li><a href="/annonce/${esc(a.id)}">${esc(a.titre)}</a> ${esc(prix(a.prix_centimes))}, ${esc(a.ville)}</li>`).join('')}</ul>`;

// Google coupe un titre après 60 caractères environ : la ville puis le nom du site ne sont ajoutés que s'ils tiennent.
// « partout en France » n'est jamais dans le titre : c'est la même suite pour toutes les annonces.
export function titreAnnonce(a) {
  const t = court(a.titre, 60), ville = /^(partout|tüm|türkiye)/i.test(a.ville || '') ? '' : T.mots.a(a.ville);
  for (const x of [`${t}${ville} — ${T.nom}`, `${t} — ${T.nom}`, `${t}${ville}`]) if (x.length <= 62) return x;
  return t;
}

export async function pageAnnonce(id) {
  const [a] = await lire(`annonces?select=id,titre,description,prix_centimes,ville,code_postal,cree_le,categories(slug,nom),photos(chemin,ordre,verif),profils!annonces_vendeur_id_fkey(pseudo,pro)&id=eq.${id}&${visibles()}`);
  if (!a) return { statut: 404, html: gabarit({ titre: `${T.mots.introuvable} — ${T.nom}`, desc: T.toutes.desc, noindex: true, corps: `<h1>${esc(T.mots.introuvable)}</h1><p><a href="/recherche">${esc(T.mots.autres)}</a></p>` }) };
  const p = photos(a), url = `${T.url}/annonce/${a.id}`, objet = !['services', 'emploi', 'immobilier', 'hizmetler', 'is-ilanlari', 'emlak'].includes(a.categories?.slug);
  const graphe = [fil([[T.mots.accueil, '/'], [a.categories?.nom, `/${T.dossier}/${a.categories?.slug}`], [a.titre, `/annonce/${a.id}`]])];
  // Fiche « produit » : seulement pour un objet qui a une photo et un prix
  if (objet && p.length && a.prix_centimes > 0) graphe.push({ '@type': 'Product', name: a.titre, description: court(a.description, 500), image: p, url, offers: { '@type': 'Offer', price: (a.prix_centimes / 100).toFixed(2), priceCurrency: T.devise, availability: 'https://schema.org/InStock', url } });
  return { statut: 200, html: gabarit({
    titre: titreAnnonce(a), desc: court(`${prix(a.prix_centimes)}. ${a.description || a.titre}`), canonique: url, image: p[0], ld: { '@context': 'https://schema.org', '@graph': graphe },
    corps: `<nav><a href="/">${esc(T.mots.accueil)}</a> › <a href="/${T.dossier}/${esc(a.categories?.slug)}">${esc(a.categories?.nom)}</a></nav><h1>${esc(a.titre)}</h1><p>${esc(prix(a.prix_centimes))}, ${esc(a.ville)}${a.code_postal ? ' ' + esc(a.code_postal) : ''}</p>${p[0] ? `<img src="${esc(p[0])}" alt="${esc(a.titre)}" width="480">` : ''}<p style="white-space:pre-line">${esc(a.description)}</p><p>${esc(a.profils?.pro ? T.mots.pro : T.mots.part)}</p>`,
  }) };
}

export async function pageCategorie(slug) {
  const cats = await categories(), c = cats.find(x => x.slug === slug);
  if (!c) return introuvable();
  const annonces = await lire(`annonces?select=${LISTE}&categorie_id=eq.${c.id}&${visibles()}&order=${T.champTri}.desc&limit=30`);
  const t = T.categories[slug] || { titre: c.nom, texte: '' }, url = `${T.url}/${T.dossier}/${slug}`;
  return { statut: 200, html: gabarit({
    // Une catégorie encore vide n'est pas proposée à Google : elle le sera dès la première annonce
    titre: `${t.titre} — ${T.nom}`, desc: court(t.texte), canonique: url, noindex: !annonces.length, ld: { '@context': 'https://schema.org', '@graph': [fil([[T.mots.accueil, '/'], [c.nom, `/${T.dossier}/${slug}`]])] },
    corps: `<h1>${esc(t.titre)}</h1><p>${esc(t.texte)}</p>${annonces.length ? liste(annonces) : `<p>${esc(T.mots.aucune)}</p>`}${liens(cats)}`,
  }) };
}

async function pageToutes() {
  const [cats, annonces] = await Promise.all([categories(), lire(`annonces?select=${LISTE}&${visibles()}&order=${T.champTri}.desc&limit=30`)]);
  return { statut: 200, html: gabarit({ titre: `${T.toutes.titre} — ${T.nom}`, desc: T.toutes.desc, canonique: `${T.url}/recherche`, corps: `<h1>${esc(T.toutes.h1)}</h1><p>${esc(T.toutes.desc)}</p>${liste(annonces)}${liens(cats)}` }) };
}
// Pages légales : le même texte que celui affiché par le site, écrit d'avance pour les moteurs de recherche
const LEGALES = { '/cgu': L.cgu, '/regles-de-diffusion': L.regles, '/mentions-legales': L.mentions, '/confidentialite': L.confidentialite };
function texteEntier(chemin) {
  if (!Object.hasOwn(LEGALES, chemin)) return '';
  globalThis.document ??= { title: '' };
  const cadre = { innerHTML: '' }; LEGALES[chemin](cadre); return cadre.innerHTML;
}
function pageInfo(chemin) {
  const p = Object.hasOwn(T.pages, chemin) && T.pages[chemin];
  return p ? { statut: 200, html: gabarit({ titre: `${p[0]} — ${T.nom}`, desc: p[1], canonique: T.url + chemin, corps: texteEntier(chemin) || `<h1>${esc(p[0])}</h1><p>${esc(p[1])}</p>` }) } : introuvable();
}
const introuvable = () => ({ statut: 404, html: gabarit({ titre: `404 — ${T.nom}`, desc: T.toutes.desc, noindex: true, corps: `<h1>404</h1><p><a href="/">${esc(T.mots.accueil)}</a></p>` }) });

export async function plan() {
  const [cats, annonces] = await Promise.all([categories(), lire(`annonces?select=id,categorie_id,cree_le&${visibles()}&order=cree_le.desc&limit=20000`)]);
  const jour = d => new Date(d).toISOString().slice(0, 10), pleines = cats.filter(c => annonces.some(a => a.categorie_id === c.id));
  const u = (loc, d) => `<url><loc>${esc(T.url + loc)}</loc>${d ? `<lastmod>${jour(d)}</lastmod>` : ''}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    u('/', annonces[0]?.cree_le), u('/recherche', annonces[0]?.cree_le),
    ...pleines.map(c => u(`/${T.dossier}/${c.slug}`, annonces.find(a => a.categorie_id === c.id).cree_le)),
    ...Object.keys(T.pages).map(p => u(p)), ...annonces.map(a => u(`/annonce/${a.id}`, a.cree_le)),
  ].join('\n')}\n</urlset>\n`;
}

export default async function handler(req, res) {
  const q = new URL(req.url, 'http://x').searchParams, type = q.get('type'), v = q.get('v') || '';
  const envoyer = (statut, genre, corps, cache) => { res.statusCode = statut; res.setHeader('Content-Type', genre); res.setHeader('Cache-Control', cache); res.end(corps); };
  if (!['GET', 'HEAD'].includes(req.method)) return envoyer(405, 'text/plain', '', 'no-store');
  try {
    // Ancienne adresse d'une catégorie (/recherche?cat=3) : on renvoie vers la nouvelle
    if (type === 'toutes' && /^\d+$/.test(q.get('cat') || '') && [...q.keys()].every(k => ['type', 'cat'].includes(k))) {
      const c = (await categories()).find(x => String(x.id) === q.get('cat'));
      if (c) { res.setHeader('Location', `/${T.dossier}/${c.slug}`); return envoyer(308, 'text/plain', '', 'public, max-age=0, s-maxage=600'); }
    }
    if (type === 'plan') return envoyer(200, 'application/xml; charset=utf-8', await plan(), 'public, max-age=0, s-maxage=600');
    await chargerModele(req);
    const p = type === 'annonce' ? (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v) ? await pageAnnonce(v) : introuvable())
      : type === 'categorie' ? await pageCategorie(v) : type === 'toutes' ? await pageToutes() : type === 'inconnue' ? introuvable() : pageInfo('/' + v);
    return envoyer(p.statut, 'text/html; charset=utf-8', p.html, p.statut === 200 ? 'public, max-age=0, s-maxage=120' : 'no-store');
  } catch (e) {
    console.error('page', type, e.message);
    // La base ne répond pas : le site s'affiche quand même, et Google revient plus tard
    if (type === 'plan') return envoyer(503, 'text/plain', '', 'no-store');
    if (lireModele()) return envoyer(200, 'text/html; charset=utf-8', lireModele(), 'no-store');
    // Modèle illisible : on laisse le navigateur ouvrir la page par l'adresse de secours
    res.setHeader('Location', '/app.html?vers=' + encodeURIComponent(type === 'annonce' ? `/annonce/${v}` : type === 'categorie' ? `/${T.dossier}/${v}` : type === 'toutes' ? '/recherche' : `/${v}`));
    return envoyer(302, 'text/plain', '', 'no-store');
  }
}
