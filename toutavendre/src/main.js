import './style.css';
import { sb, utilisateur, categories, nombreNonLus, estAdmin, nombreAVerifier } from './api.js';
import { esc, $ } from './outils.js';
import { ICONES } from './icones.js';
import { SITE } from './config.js';
import { referencer } from './referencement.js';
import { lienCategorie } from './textes.js';
import * as P from './pages.js';
import * as T from './pro.js';
import * as L from './legal.js';

const ROUTES = [
  [/^\/$/, P.accueil],
  [/^\/recherche$/, P.recherche],
  [/^\/annonces\/([a-z-]+)$/, P.recherche],
  [/^\/annonce\/([0-9a-f-]{36})$/, P.ficheAnnonce],
  [/^\/deposer$/, P.deposer, true],
  [/^\/modifier\/([0-9a-f-]{36})$/, P.deposer, true],
  [/^\/connexion$/, P.connexion],
  [/^\/inscription$/, P.inscription],
  [/^\/mot-de-passe-oublie$/, P.motDePasseOublie],
  [/^\/nouveau-mot-de-passe$/, P.nouveauMotDePasse],
  [/^\/mes-annonces$/, P.mesAnnonces, true],
  [/^\/importer$/, P.importer, true],
  [/^\/tarifs$/, T.tarifs],
  [/^\/professionnels$/, T.professionnels],
  [/^\/publier$/, T.publier, true],
  [/^\/photos-plus\/([0-9a-f-]{36})$/, T.photosPlus, true],
  [/^\/facture\/([0-9a-f-]{36})$/, T.facture, true],
  [/^\/favoris$/, P.favoris, true],
  [/^\/messages$/, P.messagerie, true],
  [/^\/messages\/([0-9a-f-]{36})$/, P.messagerie, true],
  [/^\/profil$/, P.profil, true],
  [/^\/vendeur\/([0-9a-f-]{36})$/, P.vendeur],
  [/^\/moderation$/, P.moderation, true],
  [/^\/booster\/([0-9a-f-]{36})$/, P.booster, true],
  [/^\/paiement\/retour$/, P.retourPaiement, true],
  [/^\/contact$/, P.contact],
  [/^\/retractation$/, P.retractation],
  [/^\/cgu$/, L.cgu],
  [/^\/regles-de-diffusion$/, L.regles],
  [/^\/mentions-legales$/, L.mentions],
  [/^\/confidentialite$/, L.confidentialite],
];

let nettoyage = null;

function cadre() {
  document.getElementById('app').innerHTML = `
  <a class="cache" href="#contenu">Aller au contenu</a>
  <header class="entete">
    <div class="conteneur entete-ligne">
      <a class="logo" href="/" aria-label="toutavendre, accueil"><img src="/logo-toutavendre.png" alt="toutavendre" width="216" height="34"></a>
      <a class="btn btn-deposer" href="/deposer">${ICONES.plus}<span>Déposer<span class="long"> une annonce</span></span></a>
      <form class="recherche-entete" role="search" action="/recherche">
        <label class="cache" for="q-entete">Rechercher</label>
        <input id="q-entete" name="q" type="search" placeholder="Rechercher sur toutavendre" autocomplete="off">
        <button type="submit" aria-label="Rechercher">${ICONES.loupe}</button>
      </form>
      <nav class="nav-compte" aria-label="Mon espace">
        <a href="/mes-annonces">${ICONES.liste}<span class="libelle">Mes annonces</span></a>
        <a href="/favoris">${ICONES.coeur}<span class="libelle">Favoris</span></a>
        <a href="/messages" id="lien-messages">${ICONES.bulle}<span class="libelle">Messages</span></a>
        <a href="/connexion" id="lien-compte">${ICONES.personne}<span class="libelle">Se connecter</span></a>
      </nav>
    </div>
    <nav class="bande-categories" aria-label="Catégories"><div class="conteneur" id="bande-cat"></div></nav>
  </header>
  <main id="contenu" class="conteneur" tabindex="-1"></main>
  <footer class="pied">
    <div class="conteneur">
      <div>
        <img src="/logo-toutavendre.png" alt="toutavendre" width="160" height="25" style="height:25px;width:auto;margin-bottom:10px">
        <p style="margin:0">Petites annonces entre particuliers et professionnels. Le dépôt est gratuit pour les particuliers.</p>
      </div>
      <ul>
        <li><a href="/deposer">Déposer une annonce</a></li>
        <li><a href="/recherche">Toutes les annonces</a></li>
        <li><a href="/professionnels">Vendeurs professionnels</a></li>
        <li><a href="/tarifs">Tarifs</a></li>
        <li><a href="/regles-de-diffusion">Règles de diffusion</a></li>
        <li><a href="/contact">Nous contacter</a></li>
      </ul>
      <ul>
        <li><a href="/cgu">Conditions générales d'utilisation</a></li>
        <li><a href="/mentions-legales">Mentions légales</a></li>
        <li><a href="/confidentialite">Données personnelles</a></li>
        <li><a href="/retractation">Renoncer au contrat ici</a></li>
        <li><a href="https://www.facebook.com/profile.php?id=61597941692498" target="_blank" rel="noopener">Notre page Facebook</a></li>
      </ul>
      <p class="freres"><strong>Du même éditeur :</strong>
        <a href="https://comptarapide.com" target="_blank" rel="noopener">Comptarapide</a>, facturation, comptabilité et paie des petites entreprises ·
        <a href="https://papierok.fr" target="_blank" rel="noopener">Papier OK</a>, aide pour vos courriers et démarches ·
        <a href="https://www.carteprobtp.fr" target="_blank" rel="noopener">CartePro BTP</a>, badges d'entreprise pour les chantiers</p>
      <p class="legal">toutavendre — ${esc(SITE.editeur.nom)}, ${esc(SITE.editeur.adresse)} · SIRET ${esc(SITE.editeur.siret)}, ${esc(SITE.editeur.rcs)}</p>
    </div>
  </footer>`;
}

async function majEntete() {
  const u = await utilisateur();
  const lien = $('#lien-compte');
  if (u) {
    lien.href = '/profil';
    lien.querySelector('.libelle').textContent = 'Mon compte';
    const n = await nombreNonLus().catch(() => 0);
    const lm = $('#lien-messages');
    lm.querySelector('.pastille')?.remove();
    if (n > 0) lm.insertAdjacentHTML('beforeend', `<span class="pastille" aria-label="${n} message(s) non lu(s)">${n > 99 ? '99+' : n}</span>`);
    // Pour l'administrateur : nombre de photos qui attendent sa décision
    const v = await estAdmin().then(oui => (oui ? nombreAVerifier() : 0)).catch(() => 0);
    lien.querySelector('.pastille')?.remove();
    if (v > 0) { lien.href = '/moderation'; lien.insertAdjacentHTML('beforeend', `<span class="pastille" aria-label="${v} photo(s) à vérifier">${v}</span>`); }
  } else {
    lien.querySelector('.pastille')?.remove();
    lien.href = '/connexion';
    lien.querySelector('.libelle').textContent = 'Se connecter';
    $('#lien-messages .pastille')?.remove();
  }
}

async function bandeCategories() {
  try {
    const cats = await categories();
    $('#bande-cat').innerHTML = cats.map(c => `<a href="${lienCategorie(c)}" data-cat="${c.id}">${esc(c.nom)}</a>`).join('');
  } catch { /* la page reste utilisable sans la bande */ }
}

export function aller(url, remplacer = false) {
  if (remplacer) history.replaceState(null, '', url); else history.pushState(null, '', url);
  afficher();
}

async function afficher() {
  if (typeof nettoyage === 'function') { try { nettoyage(); } catch {} }
  nettoyage = null;
  const main = $('#contenu');
  // Adresse de secours utilisée par api/page.js
  if (location.pathname === '/app.html') { const v = new URLSearchParams(location.search).get('vers') || '/'; return aller(/^\/(?!\/)[\w/-]*$/.test(v) ? v : '/', true); }
  const chemin = location.pathname.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(location.search);
  // Ancienne page d'attente : on renvoie vers l'accueil
  if (chemin === '/attente.html') return aller('/', true);
  const qEntete = $('#q-entete');
  if (qEntete) qEntete.value = chemin === '/recherche' ? (query.get('q') || '') : '';
  document.querySelectorAll('#bande-cat a').forEach(a => a.classList.toggle('actif', a.getAttribute('href') === chemin || (chemin === '/recherche' && a.dataset.cat === query.get('cat'))));
  document.querySelectorAll('.nav-compte a').forEach(a => { if (a.getAttribute('href') === chemin) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });

  for (const [re, page, connecte] of ROUTES) {
    const m = chemin.match(re);
    if (!m) continue;
    if (connecte && !(await utilisateur())) {
      return aller('/connexion?retour=' + encodeURIComponent(location.pathname + location.search), true);
    }
    main.innerHTML = '<p class="chargement">Chargement…</p>';
    try {
      nettoyage = await page(main, { params: m.slice(1), query, aller });
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="vide"><h1>La page n'a pas pu s'afficher</h1><p>${esc(e.message || e)}</p><a class="btn" href="/">Retour à l'accueil</a></div>`;
    }
    window.scrollTo(0, 0);
    referencer(chemin, query, await categories().catch(() => []), !main.querySelector('.vide > h1'));
    majEntete();
    return;
  }
  document.title = 'Page introuvable — toutavendre';
  referencer(chemin, query, [], false);
  main.innerHTML = `<div class="vide"><h1>Cette page n'existe pas</h1><p>L'adresse est peut-être incomplète, ou l'annonce a été supprimée.</p><a class="btn" href="/">Retour à l'accueil</a></div>`;
}

// Les liens internes changent de page sans recharger le site
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || a.hasAttribute('download') || /\.(png|xml|txt|html|xlsx)$/.test(url.pathname)) return;
  if (url.hash && url.pathname === location.pathname) return;
  e.preventDefault();
  aller(url.pathname + url.search);
});
document.addEventListener('submit', e => {
  const f = e.target;
  if (f.matches('.recherche-entete')) {
    e.preventDefault();
    const q = new FormData(f).get('q').trim();
    aller('/recherche' + (q ? '?q=' + encodeURIComponent(q) : ''));
  }
});
window.addEventListener('popstate', afficher);
sb.auth.onAuthStateChange((evt) => {
  if (evt === 'SIGNED_IN' || evt === 'SIGNED_OUT') majEntete();
  if (evt === 'PASSWORD_RECOVERY' && location.pathname !== '/nouveau-mot-de-passe') aller('/nouveau-mot-de-passe');
});
setInterval(() => { if (document.visibilityState === 'visible') majEntete(); }, 30000);

cadre();
bandeCategories();
afficher();
