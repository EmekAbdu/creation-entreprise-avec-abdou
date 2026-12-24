import { T, lienCategorie } from './textes.js';

// Balises lues par Google, tenues à jour quand on change de page sans recharger le site
const balise = (sel, creer) => document.head.querySelector(sel) || document.head.appendChild(Object.assign(document.createElement(creer[0]), creer[1]));
export function referencer(chemin, query, cats, trouvee) {
  const cat = cats.find(c => chemin === lienCategorie(c)) || (query.get('cat') && cats.find(c => String(c.id) === query.get('cat')));
  const filtres = [...query.keys()].some(k => !['cat', 'utm_source', 'utm_medium', 'utm_campaign', 'fbclid', 'gclid'].includes(k));
  const public_ = chemin === '/' || chemin === '/recherche' || chemin.startsWith(`/${T.dossier}/`) || chemin.startsWith('/annonce/') || Object.hasOwn(T.pages, chemin);
  const vide = !!cat && !document.querySelector('#contenu a[href^="/annonce/"]');
  const visible = trouvee && public_ && !vide && !(filtres && (chemin === '/recherche' || cat));
  document.head.querySelectorAll('link[rel=canonical], meta[name=robots]').forEach(e => e.remove());
  if (visible) balise('link[rel=canonical]', ['link', { rel: 'canonical', href: T.url + (cat ? lienCategorie(cat) : chemin) }]);
  else balise('meta[name=robots]', ['meta', { name: 'robots', content: 'noindex' }]);
}
