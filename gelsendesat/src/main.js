import './style.css';
import { sb, utilisateur, categories, nombreNonLus, estAdmin, nombreAVerifier } from './api.js';
import { esc, $ } from './outils.js';
import { ICONES } from './icones.js';
import { SITE } from './config.js';
import * as P from './pages.js';
import * as L from './legal.js';

const ROUTES = [
  [/^\/$/, P.accueil],
  [/^\/recherche$/, P.recherche],
  [/^\/annonce\/([0-9a-f-]{36})$/, P.ficheAnnonce],
  [/^\/deposer$/, P.deposer, true],
  [/^\/modifier\/([0-9a-f-]{36})$/, P.deposer, true],
  [/^\/connexion$/, P.connexion],
  [/^\/inscription$/, P.inscription],
  [/^\/mot-de-passe-oublie$/, P.motDePasseOublie],
  [/^\/nouveau-mot-de-passe$/, P.nouveauMotDePasse],
  [/^\/mes-annonces$/, P.mesAnnonces, true],
  [/^\/favoris$/, P.favoris, true],
  [/^\/messages$/, P.messagerie, true],
  [/^\/messages\/([0-9a-f-]{36})$/, P.messagerie, true],
  [/^\/profil$/, P.profil, true],
  [/^\/vendeur\/([0-9a-f-]{36})$/, P.vendeur],
  [/^\/moderation$/, P.moderation, true],
  [/^\/contact$/, P.contact],
  [/^\/cgu$/, L.cgu],
  [/^\/regles-de-diffusion$/, L.regles],
  [/^\/mentions-legales$/, L.mentions],
  [/^\/confidentialite$/, L.confidentialite],
];

let nettoyage = null;

function cadre() {
  document.getElementById('app').innerHTML = `
  <a class="cache" href="#contenu">İçeriğe geç</a>
  <header class="entete">
    <div class="conteneur entete-ligne">
      <a class="logo" href="/" aria-label="GelSendeSat ana sayfa"><img src="/logo-gelsendesat.svg" alt="GelSendeSat" width="200" height="34"></a>
      <a class="btn btn-deposer" href="/deposer">${ICONES.plus}<span>İlan ver</span></a>
      <form class="recherche-entete" role="search" action="/recherche">
        <label class="cache" for="q-entete">Ara</label>
        <input id="q-entete" name="q" type="search" placeholder="GelSendeSat'ta ara" autocomplete="off">
        <button type="submit" aria-label="Ara">${ICONES.loupe}</button>
      </form>
      <nav class="nav-compte" aria-label="Hesabım">
        <a href="/mes-annonces">${ICONES.liste}<span class="libelle">İlanlarım</span></a>
        <a href="/favoris">${ICONES.coeur}<span class="libelle">Favoriler</span></a>
        <a href="/messages" id="lien-messages">${ICONES.bulle}<span class="libelle">Mesajlar</span></a>
        <a href="/connexion" id="lien-compte">${ICONES.personne}<span class="libelle">Giriş yap</span></a>
      </nav>
    </div>
    <nav class="bande-categories" aria-label="Kategoriler"><div class="conteneur" id="bande-cat"></div></nav>
  </header>
  <main id="contenu" class="conteneur" tabindex="-1"></main>
  <footer class="pied">
    <div class="conteneur">
      <div>
        <img src="/logo-gelsendesat.svg" alt="GelSendeSat" width="160" height="27" style="height:27px;width:auto;margin-bottom:10px">
        <p style="margin:0">Bireysel ve kurumsal ikinci el ilanlar. İlan vermek ücretsizdir.</p>
      </div>
      <ul>
        <li><a href="/deposer">İlan ver</a></li>
        <li><a href="/recherche">Tüm ilanlar</a></li>
        <li><a href="/regles-de-diffusion">İlan verme kuralları</a></li>
        <li><a href="/contact">Bize ulaşın</a></li>
      </ul>
      <ul>
        <li><a href="/cgu">Kullanım koşulları</a></li>
        <li><a href="/mentions-legales">Künye</a></li>
        <li><a href="/confidentialite">KVKK aydınlatma metni</a></li>
      </ul>
      <p class="legal">GelSendeSat — ${esc(SITE.editeur.nom)}, ${esc(SITE.editeur.adresse)} · ${esc(SITE.editeur.vergiDairesi)}</p>
    </div>
  </footer>`;
}

async function majEntete() {
  const u = await utilisateur();
  const lien = $('#lien-compte');
  if (u) {
    lien.href = '/profil';
    lien.querySelector('.libelle').textContent = 'Hesabım';
    const n = await nombreNonLus().catch(() => 0);
    const lm = $('#lien-messages');
    lm.querySelector('.pastille')?.remove();
    if (n > 0) lm.insertAdjacentHTML('beforeend', `<span class="pastille" aria-label="${n} okunmamış mesaj">${n > 99 ? '99+' : n}</span>`);
    // Yönetici için: kararını bekleyen fotoğraf sayısı
    const v = await estAdmin().then(oui => (oui ? nombreAVerifier() : 0)).catch(() => 0);
    lien.querySelector('.pastille')?.remove();
    if (v > 0) { lien.href = '/moderation'; lien.insertAdjacentHTML('beforeend', `<span class="pastille" aria-label="${v} fotoğraf kontrol bekliyor">${v}</span>`); }
  } else {
    lien.querySelector('.pastille')?.remove();
    lien.href = '/connexion';
    lien.querySelector('.libelle').textContent = 'Giriş yap';
    $('#lien-messages .pastille')?.remove();
  }
}

async function bandeCategories() {
  try {
    const cats = await categories();
    $('#bande-cat').innerHTML = cats.map(c => `<a href="/recherche?cat=${c.id}" data-cat="${c.id}">${esc(c.nom)}</a>`).join('');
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
  const chemin = location.pathname.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(location.search);


  const qEntete = $('#q-entete');
  if (qEntete) qEntete.value = chemin === '/recherche' ? (query.get('q') || '') : '';
  document.querySelectorAll('#bande-cat a').forEach(a => a.classList.toggle('actif', chemin === '/recherche' && a.dataset.cat === query.get('cat')));
  document.querySelectorAll('.nav-compte a').forEach(a => { if (a.getAttribute('href') === chemin) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });

  for (const [re, page, connecte] of ROUTES) {
    const m = chemin.match(re);
    if (!m) continue;
    if (connecte && !(await utilisateur())) {
      return aller('/connexion?retour=' + encodeURIComponent(location.pathname + location.search), true);
    }
    main.innerHTML = '<p class="chargement">Yükleniyor…</p>';
    try {
      nettoyage = await page(main, { params: m.slice(1), query, aller });
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="vide"><h1>Sayfa görüntülenemedi</h1><p>${esc(e.message || e)}</p><a class="btn" href="/">Ana sayfaya dön</a></div>`;
    }
    window.scrollTo(0, 0);
    majEntete();
    return;
  }
  document.title = 'Sayfa bulunamadı — GelSendeSat';
  main.innerHTML = `<div class="vide"><h1>Bu sayfa bulunamadı</h1><p>Adres eksik olabilir veya ilan silinmiş olabilir.</p><a class="btn" href="/">Ana sayfaya dön</a></div>`;
}

// Les liens internes changent de page sans recharger le site
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || a.hasAttribute('download') || /\.(png|xml|txt|html)$/.test(url.pathname)) return;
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
