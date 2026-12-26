import * as api from './api.js';
import { esc, prix, versCentimes, depuis, moisAnnee, $, $$, message, reduirePhoto, erreurLisible } from './outils.js';
import { ICONES } from './icones.js';
import { T, lienCategorie, texteCategorie } from './textes.js';
import { SITE, PAR_PAGE, MAX_PHOTOS, ILLER } from './config.js';

const titre = t => { document.title = t ? `${t} — GelSendeSat` : T.accueil.titre; };

// ---------- Morceaux réutilisés ----------
function satir(a, favoris) {
  const img = api.premierePhoto(a);
  const fav = favoris?.has(a.id);
  return `<article class="satir">
    <a href="/annonce/${a.id}">
      <span class="satir-foto">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ICONES.photo}${a.statut === 'vendue' ? '<span class="satildi">Satıldı</span>' : ''}</span>
      <span class="satir-metin">
        <span class="satir-baslik">${esc(a.titre)}</span>
        <span class="satir-bilgi">${esc(a.ville)}</span>
        <span class="satir-bilgi">${depuis(a.cree_le)}${a.profils?.pro ? ' · Kurumsal' : ''}</span>
      </span>
      <span class="satir-fiyat">${prix(a.prix_centimes)}</span>
    </a>
    <button class="btn-favori" type="button" data-fav="${a.id}" aria-pressed="${fav ? 'true' : 'false'}" aria-label="${fav ? 'Favorilerden çıkar' : 'Favorilere ekle'}">${ICONES.coeur}</button>
  </article>`;
}

function grille(annonces, favoris) {
  return `<div class="satirlar">${annonces.map(a => satir(a, favoris)).join('')}</div>`;
}

function brancherFavoris(racine, aller) {
  $$('[data-fav]', racine).forEach(b => b.addEventListener('click', async e => {
    e.preventDefault();
    if (!(await api.utilisateur())) return aller('/connexion?retour=' + encodeURIComponent(location.pathname + location.search));
    const actif = b.getAttribute('aria-pressed') === 'true';
    try {
      const nouveau = await api.basculerFavori(b.dataset.fav, actif);
      b.setAttribute('aria-pressed', String(nouveau));
      b.setAttribute('aria-label', nouveau ? 'Favorilerden çıkar' : 'Favorilere ekle');
      message(nouveau ? 'İlan favorilerinize eklendi.' : 'İlan favorilerinizden çıkarıldı.');
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
}

function initiale(pseudo) { return esc((pseudo || '?').trim().charAt(0).toUpperCase()); }

// Fotoğraf kontrolünün durumu (yalnızca ilan sahibi görür)
const VERIF = {
  attente: ['Kontrol ediliyor', 'Fotoğraflarınız kontrol ediliyor. Onaylandığında ilanınız yayına girecek.'],
  doute: ['Onay bekliyor', 'Bir fotoğrafa ekibimizin bakması gerekiyor. Onaylandığında ilanınız yayına girecek.'],
  refusee: ['Fotoğraf reddedildi', 'Bir fotoğraf reddedildi. İlanınızın görünmesi için onu kaldırın veya değiştirin.'],
};
function etiquetteStatut(a, LIB) {
  if (a.statut === 'en_ligne' && VERIF[a.verif]) return `<span class="statut statut-verif-${a.verif}">${VERIF[a.verif][0]}</span>`;
  return `<span class="statut statut-${a.statut}">${LIB[a.statut]}</span>`;
}
function messageVerif(etat) {
  if (etat === 'validee') message('İlanınız yayında.');
  else message(VERIF[etat]?.[1] || VERIF.attente[1], etat === 'refusee' ? 'erreur' : 'ok');
}

function retourVers(query, defaut = '/') {
  const r = query.get('retour') || defaut;
  return r.startsWith('/') && !r.startsWith('//') ? r : defaut;
}

function boutonOccupe(btn, occupe, texte) {
  if (occupe) { btn.dataset.texte = btn.textContent; btn.disabled = true; btn.textContent = texte || 'Lütfen bekleyin…'; }
  else { btn.disabled = false; btn.textContent = btn.dataset.texte || btn.textContent; }
}

// ---------- Accueil ----------
export async function accueil(main, { aller }) {
  titre('');
  const [cats, dernieres, favs] = await Promise.all([api.categories(), api.dernieres(12), api.mesFavorisIds()]);
  main.innerHTML = `
  <section class="acilis">
    <div class="acilis-ic">
      <h1>Gel, sen <br>de sat.<span class="h1-suite">Ücretsiz ilan ver, ikinci el al sat</span></h1>
      <form class="etiket-form" id="form-hizli" novalidate>
        <span class="etiket-delik" aria-hidden="true"></span>
        <div class="etiket-alan etiket-urun"><label for="h-baslik">Ne satıyorsunuz?</label>
          <input id="h-baslik" name="baslik" type="text" maxlength="100" autocomplete="off" placeholder="Örn. çamaşır makinesi"></div>
        <div class="etiket-alan etiket-para"><label for="h-fiyat">Fiyat (TL)</label>
          <input id="h-fiyat" name="fiyat" type="text" inputmode="decimal" autocomplete="off" placeholder="4.500"></div>
        <button class="btn" type="submit">İlana başla</button>
      </form>
      <p class="acilis-not">İlan vermek ücretsiz. İlanınız başka bir sitede varsa <a href="/deposer">metnini yapıştırın</a>, alanlar dolsun.</p>
    </div>
  </section>
  <div class="ana-iki">
    <nav class="kategori-listesi" aria-labelledby="b-kat">
      <h2 id="b-kat">Kategoriler</h2>
      <ul>${cats.map(c => `<li><a href="${lienCategorie(c)}">${ICONES[c.slug] || ICONES.divers}<span>${esc(c.nom)}</span></a></li>`).join('')}</ul>
    </nav>
    <section aria-labelledby="b-son">
      <div class="titre-section"><h2 id="b-son">Son ilanlar</h2>${dernieres.length ? '<a href="/recherche">Tüm ilanları gör</a>' : ''}</div>
      ${dernieres.length ? grille(dernieres, favs) : `<div class="ilk-ilan"><p>Henüz ilan yok. İlk ilanı siz verin, burada en üstte görünsün.</p><a class="btn" href="/deposer">İlan ver</a></div>`}
    </section>
  </div>
  <section class="iller" aria-labelledby="b-il">
    <h2 id="b-il">Kendi ilinizde arayın</h2>
    <ul>${ILLER.slice().sort((x, y) => x.localeCompare(y, 'tr')).map(il => `<li><a href="/recherche?ville=${encodeURIComponent(il)}">${esc(il)}</a></li>`).join('')}</ul>
  </section>
  <section class="bilgiler" aria-labelledby="b-bil">
    <h2 id="b-bil">İlanınız nasıl yayınlanır?</h2>
    <dl>
      <div><dt>Fotoğraflar önce kontrol edilir</dt><dd>Yasak içerik varsa ilan yayına girmez. Şüphe varsa ekibimizden biri bakar.</dd></div>
      <div><dt>Site adı fotoğrafa eklenir</dt><dd>Yayınlanan her fotoğrafın sağ altında küçük “gelsendesat.com” yazısı olur.</dd></div>
      <div><dt>E-postanız görünmez</dt><dd>Alıcılar size site içinden yazar. Telefon numaranızı yalnızca siz yazarsanız ve yalnızca üyelere gösteririz.</dd></div>
      <div><dt>Site ödeme almaz</dt><dd>Alıcıyla siz anlaşırsınız. Ürünü görmeden para göndermeyin.</dd></div>
    </dl>
    <p><a href="/regles-de-diffusion">İlan verme kurallarını okuyun</a></p>
  </section>`;
  $('#form-hizli').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), p = new URLSearchParams();
    if (f.get('fiyat').trim() && Number.isNaN(versCentimes(f.get('fiyat')))) { message('Fiyat bir sayı olmalıdır, örneğin 4.500.', 'erreur'); $('#h-fiyat').focus(); return; }
    for (const k of ['baslik', 'fiyat']) if (f.get(k).trim()) p.set(k, f.get(k).trim());
    aller('/deposer' + (p.toString() ? '?' + p : ''));
  });
  brancherFavoris(main, aller);
}

// ---------- Recherche ----------
export async function recherche(main, { params, query, aller }) {
  const cats = await api.categories();
  // Page d'une catégorie : /ilanlar/nom
  if (params[0]) {
    const c = cats.find(x => x.slug === params[0]);
    if (!c) return aller('/recherche', true);
    query.set('cat', c.id);
  }
  const crit = {
    q: query.get('q') || '',
    cat: query.get('cat') ? Number(query.get('cat')) : null,
    ville: query.get('ville') || '',
    min: query.get('min') ? versCentimes(query.get('min')) : null,
    max: query.get('max') ? versCentimes(query.get('max')) : null,
    tri: query.get('tri') || 'recent',
    pro: query.get('pro') || '',
    page: Math.max(1, Number(query.get('page')) || 1),
  };
  const cat = cats.find(c => c.id === crit.cat);
  const presentation = cat && !crit.q ? texteCategorie(cat) : null;
  titre(presentation ? presentation.titre : crit.q ? `${crit.q} ilanları` : 'Tüm ilanlar');
  const [{ annonces, total }, favs] = await Promise.all([api.chercher(crit), api.mesFavorisIds()]);
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lienPage = n => { const p = new URLSearchParams(query); p.set('page', n); return '/recherche?' + p; };

  main.innerHTML = `
  <h1>${presentation ? esc(presentation.titre) : cat ? esc(cat.nom) : crit.q ? `“${esc(crit.q)}” ilanları` : 'Tüm ilanlar'}</h1>
  ${presentation ? `<p class="gris" style="max-width:70ch">${esc(presentation.texte)}</p>` : ''}
  <div class="mise-en-page-recherche">
    <button class="btn btn-second btn-filtres" type="button" id="btn-filtres" aria-expanded="false" aria-controls="filtres">Filtrele ve sırala</button>
    <form class="filtres carte ferme" id="filtres">
      <div class="champ"><label for="f-q">Anahtar kelime</label><input id="f-q" name="q" type="search" value="${esc(crit.q)}"></div>
      <div class="champ"><label for="f-cat">Kategori</label>
        <select id="f-cat" name="cat"><option value="">Tüm kategoriler</option>${cats.map(c => `<option value="${c.id}" ${c.id === crit.cat ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
      <div class="champ"><label for="f-ville">İl veya ilçe</label><input id="f-ville" name="ville" type="text" value="${esc(crit.ville)}" placeholder="Örn. Balıkesir veya Karesi"></div>
      <div class="champ"><span style="font-weight:600">Fiyat (TL)</span>
        <div class="rangee">
          <div><label class="cache" for="f-min">En düşük fiyat</label><input id="f-min" name="min" type="text" inputmode="decimal" placeholder="En az" value="${esc(query.get('min') || '')}"></div>
          <div><label class="cache" for="f-max">En yüksek fiyat</label><input id="f-max" name="max" type="text" inputmode="decimal" placeholder="En çok" value="${esc(query.get('max') || '')}"></div>
        </div></div>
      <div class="champ"><label for="f-pro">Satıcı</label>
        <select id="f-pro" name="pro"><option value="">Bireysel ve kurumsal</option><option value="particulier" ${crit.pro === 'particulier' ? 'selected' : ''}>Bireysel</option><option value="pro" ${crit.pro === 'pro' ? 'selected' : ''}>Kurumsal</option></select></div>
      <input type="hidden" name="tri" value="${esc(crit.tri)}">
      <button class="btn" type="submit" style="width:100%">İlanları göster</button>
    </form>
    <section>
      <div class="barre-resultats">
        <p class="gris" style="margin:0">${total} ilan</p>
        <label class="petit gris">Sırala
          <select id="tri"><option value="recent">En yeni</option><option value="prix_asc" ${crit.tri === 'prix_asc' ? 'selected' : ''}>Fiyat (artan)</option><option value="prix_desc" ${crit.tri === 'prix_desc' ? 'selected' : ''}>Fiyat (azalan)</option></select>
        </label>
      </div>
      ${annonces.length ? grille(annonces, favs) : `<div class="vide carte"><p>Aramanıza uygun ilan bulunamadı.</p><p class="petit">Daha az kelimeyle veya daha geniş bir bölgede arayın.</p><a class="btn btn-second" href="/recherche">Tüm ilanları gör</a></div>`}
      ${pages > 1 ? `<nav class="pagination" aria-label="Sayfalar">
        ${crit.page > 1 ? `<a class="btn btn-second" href="${lienPage(crit.page - 1)}">Önceki sayfa</a>` : ''}
        <span class="gris" style="align-self:center">Sayfa ${crit.page} / ${pages}</span>
        ${crit.page < pages ? `<a class="btn btn-second" href="${lienPage(crit.page + 1)}">Sonraki sayfa</a>` : ''}
      </nav>` : ''}
      <p class="petit gris" style="margin-top:20px">İlanlar, fiyata göre sıralamayı seçmediğiniz sürece en yeniden en eskiye doğru listelenir. Hiçbir ilan ücret karşılığında öne çıkarılmaz.</p>
    </section>
  </div>`;

  const lancer = () => {
    const f = new FormData($('#filtres'));
    const p = new URLSearchParams();
    for (const [k, v] of f.entries()) if (String(v).trim() && !(k === 'tri' && v === 'recent')) p.set(k, String(v).trim());
    for (const k of ['min', 'max']) if (p.has(k) && Number.isNaN(versCentimes(p.get(k)))) { message('Fiyat bir sayı olmalıdır, örneğin 150 veya 12,50.', 'erreur'); return; }
    aller('/recherche' + (p.toString() ? '?' + p : ''));
  };
  $('#filtres').addEventListener('submit', e => { e.preventDefault(); lancer(); });
  $('#btn-filtres').addEventListener('click', e => {
    const ouvert = $('#filtres').classList.toggle('ferme') === false;
    e.currentTarget.setAttribute('aria-expanded', String(ouvert));
  });
  $('#tri').addEventListener('change', e => { $('#filtres [name=tri]').value = e.target.value; lancer(); });
  brancherFavoris(main, aller);
}

// ---------- Fiche annonce ----------
export async function ficheAnnonce(main, { params, aller }) {
  const [a, moi] = await Promise.all([api.annonce(params[0]), api.utilisateur()]);
  if (!a) {
    titre('İlan bulunamadı');
    main.innerHTML = `<div class="vide"><h1>Bu ilan artık yayında değil</h1><p>Satılmış veya silinmiş olabilir.</p><a class="btn" href="/recherche">Diğer ilanları gör</a></div>`;
    return;
  }
  titre(a.titre);
  const v = a.profils;
  const proprio = moi && moi.id === a.vendeur_id;
  const photos = (await api.avecAdresses(a.photos)).filter(p => p.url && (p.verif === 'validee' || proprio)).map(p => p.url);
  const favs = await api.mesFavorisIds();
  const fav = favs.has(a.id);
  let i = 0;

  main.innerHTML = `
  <nav class="fil" aria-label="Konum"><a href="/">Ana sayfa</a> › <a href="${lienCategorie(a.categories)}">${esc(a.categories?.nom)}</a> › ${esc(a.titre)}</nav>
  ${a.statut !== 'en_ligne' ? `<p class="carte" style="margin-bottom:16px"><span class="statut statut-${a.statut}">${{ vendue: 'Satıldı', retiree: 'Yayından kaldırıldı', bloquee: 'Moderasyon tarafından engellendi', brouillon: 'Taslak' }[a.statut]}</span> ${a.statut === 'bloquee' ? 'Bu ilan artık diğer kullanıcılar tarafından görülemez.' : ''}</p>` : VERIF[a.verif] ? `<p class="carte" style="margin-bottom:16px"><span class="statut statut-verif-${a.verif}">${VERIF[a.verif][0]}</span> ${VERIF[a.verif][1]}</p>` : ''}
  <header class="ilan-ust"><h1>${esc(a.titre)}</h1>
    <p>${esc(a.ville)} · Yayın: ${depuis(a.cree_le)} · <a href="${lienCategorie(a.categories)}">${esc(a.categories?.nom)}</a></p></header>
  <div class="page-annonce">
    <div class="ilan-foto">
      ${photos.length ? `<div class="galerie">
        <div class="principale"><img id="photo-principale" src="${esc(photos[0])}" alt="${esc(a.titre)} ilanının 1. fotoğrafı"></div>
        ${photos.length > 1 ? `<button class="fleche g" type="button" id="prec" aria-label="Önceki fotoğraf">${ICONES.gauche}</button><button class="fleche d" type="button" id="suiv" aria-label="Sonraki fotoğraf">${ICONES.droite}</button><span class="compteur" id="compteur">1 / ${photos.length}</span>` : ''}
      </div>
      ${photos.length > 1 ? `<div class="miniatures">${photos.map((p, n) => `<button type="button" data-n="${n}" aria-label="${n + 1}. fotoğrafı gör" ${n === 0 ? 'aria-current="true"' : ''}><img src="${esc(p)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}`
      : `<div class="sans-photo">${ICONES.photo}<span>Fotoğraf yok</span></div>`}
    </div>
    <div class="ilan-metin">
      <h2>Açıklama</h2>
      <p class="description">${esc(a.description)}</p>
      <p class="petit gris">İlan no: ${esc(a.id.slice(0, 8))}</p>
    </div>
    <aside class="colonne-vendeur">
      <p class="fiyat-etiketi"><span class="etiket-delik" aria-hidden="true"></span><span class="cache">Fiyat: </span>${prix(a.prix_centimes)}</p>
      <div class="satici">
        <a class="vendeur" href="/vendeur/${v.id}" style="text-decoration:none">
          <span class="avatar">${initiale(v.pseudo)}</span>
          <span><strong>${esc(v.pseudo)}</strong><br><span class="petit gris">${moisAnnee(v.cree_le)} tarihinden beri üye</span></span>
        </a>
        ${v.pro ? `<p class="petit gris" style="margin-top:0">Kurumsal satıcı${v.siret ? ` · Vergi no ${esc(v.siret)}` : ''}</p>` : `<p class="petit gris" style="margin-top:0">Bireysel satıcı</p>`}
        <div class="actions-annonce">
          ${proprio ? `<a class="btn" href="/modifier/${a.id}">İlanımı düzenle</a><a class="btn btn-second" href="/mes-annonces">İlanlarımı yönet</a>`
          : a.statut === 'en_ligne' ? `<button class="btn" type="button" id="contacter">${ICONES.bulle}<span>Mesaj gönder</span></button>
            ${a.telephone ? `<button class="btn btn-second" type="button" id="voir-tel">${ICONES.tel}<span>Numarayı gör</span></button>` : ''}` : ''}
          <button class="btn btn-second" type="button" id="fav" aria-pressed="${fav}">${ICONES.coeur}<span>${fav ? 'Favorilerinizde' : 'Favorilere ekle'}</span></button>
          <button class="btn btn-second" type="button" id="partager">${ICONES.partage}<span>Paylaş</span></button>
        </div>
      </div>
      <div class="securite">
        <strong>Güvenli alışveriş için</strong>
        <ul><li>Ödeme yapmadan önce ürünü görün, mümkünse kalabalık bir yerde buluşun.</li><li>Ürünü görmeden para veya kart bilgisi göndermeyin.</li><li>Çok düşük fiyatlara ve acele eden satıcılara dikkat edin.</li></ul>
      </div>
      ${!proprio ? `<button class="btn-lien petit" type="button" id="signaler">${ICONES.drapeau.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} Bu ilanı şikâyet et</button>` : ''}
    </aside>
  </div>
  <dialog id="dlg-signaler">
    <form method="dialog" id="form-signaler">
      <h2>İlanı şikâyet et</h2>
      <p class="petit gris">Şikâyetiniz moderasyon ekibine iletilir. İlan kurallarına veya yasalara aykırı ilanlar kaldırılır.</p>
      <div class="champ"><label for="motif">Neden</label>
        <select id="motif" name="motif" required><option value="">Bir neden seçin</option><option>Dolandırıcılık</option><option>Yasak veya yasa dışı ürün</option><option>Sahte ürün</option><option>Rahatsız edici içerik</option><option>Yanlış kategori veya tekrar eden ilan</option><option>Ürün zaten satılmış</option><option>Diğer</option></select></div>
      <div class="champ"><label for="precision">Açıklama (isteğe bağlı)</label><textarea id="precision" name="precision" maxlength="1000" style="min-height:90px"></textarea></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-second" value="annuler" formnovalidate>Vazgeç</button><button class="btn" value="envoyer">Şikâyeti gönder</button></div>
    </form>
  </dialog>`;

  const montrer = n => {
    i = (n + photos.length) % photos.length;
    $('#photo-principale').src = photos[i];
    $('#photo-principale').alt = `${a.titre} ilanının ${i + 1}. fotoğrafı`;
    if ($('#compteur')) $('#compteur').textContent = `${i + 1} / ${photos.length}`;
    $$('.miniatures button').forEach(b => b.setAttribute('aria-current', String(Number(b.dataset.n) === i)));
  };
  $('#prec')?.addEventListener('click', () => montrer(i - 1));
  $('#suiv')?.addEventListener('click', () => montrer(i + 1));
  $$('.miniatures button').forEach(b => b.addEventListener('click', () => montrer(Number(b.dataset.n))));
  const clavier = e => { if (photos.length > 1 && !document.querySelector('dialog[open]')) { if (e.key === 'ArrowLeft') montrer(i - 1); if (e.key === 'ArrowRight') montrer(i + 1); } };
  document.addEventListener('keydown', clavier);

  const exigerCompte = async () => {
    if (await api.utilisateur()) return true;
    aller('/connexion?retour=' + encodeURIComponent(location.pathname));
    return false;
  };
  $('#contacter')?.addEventListener('click', async () => {
    if (!(await exigerCompte())) return;
    try { const id = await api.ouvrirConversation(a.id); aller('/messages/' + id); }
    catch (e) { message(erreurLisible(e), 'erreur'); }
  });
  $('#voir-tel')?.addEventListener('click', async e => {
    if (!(await exigerCompte())) return;
    e.currentTarget.outerHTML = `<a class="btn btn-second" href="tel:${esc(a.telephone.replace(/\s/g, ''))}">${ICONES.tel}<span>${esc(a.telephone)}</span></a>`;
  });
  $('#fav').addEventListener('click', async e => {
    if (!(await exigerCompte())) return;
    const b = e.currentTarget;
    const actif = b.getAttribute('aria-pressed') === 'true';
    try {
      const n = await api.basculerFavori(a.id, actif);
      b.setAttribute('aria-pressed', String(n));
      b.querySelector('span').textContent = n ? 'Favorilerinizde' : 'Favorilere ekle';
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  $('#partager').addEventListener('click', async () => {
    const url = `https://${SITE.domaine}/annonce/${a.id}`;
    if (navigator.share) { try { await navigator.share({ title: a.titre, url }); } catch {} }
    else { await navigator.clipboard.writeText(url); message('İlan bağlantısı kopyalandı.'); }
  });
  $('#signaler')?.addEventListener('click', async () => {
    if (!(await exigerCompte())) return;
    $('#dlg-signaler').showModal();
  });
  $('#form-signaler')?.addEventListener('submit', async e => {
    if (e.submitter?.value !== 'envoyer') return;
    e.preventDefault();
    const f = new FormData(e.target);
    if (!f.get('motif')) { message('Bir neden seçin.', 'erreur'); return; }
    try {
      await api.signaler(a.id, f.get('motif') + (f.get('precision').trim() ? ' — ' + f.get('precision').trim() : ''));
      $('#dlg-signaler').close();
      e.target.reset();
      message('Teşekkürler, şikâyetiniz moderasyona iletildi.');
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  return () => document.removeEventListener('keydown', clavier);
}

// ---------- Déposer / modifier une annonce ----------
export async function deposer(main, { params, query, aller }) {
  const id = params[0] || null;
  const [cats, profil] = await Promise.all([api.categories(), api.monProfil()]);
  let a = null;
  if (id) {
    a = await api.annonce(id);
    const moi = await api.utilisateur();
    if (!a || a.vendeur_id !== moi.id) { main.innerHTML = `<div class="vide"><h1>İlan bulunamadı</h1><a class="btn" href="/mes-annonces">İlanlarım</a></div>`; return; }
    if (a.statut === 'bloquee') { main.innerHTML = `<div class="vide"><h1>İlan engellendi</h1><p>Bu ilan moderasyon tarafından engellendi ve artık düzenlenemez. Bir hata olduğunu düşünüyorsanız iletişim sayfasından bize yazın.</p><a class="btn" href="/contact">Bize ulaşın</a></div>`; return; }
  }
  titre(id ? 'İlanımı düzenle' : 'İlan ver');
  // Photos : existantes (déjà en ligne) + nouvelles (pas encore envoyées)
  let photos = (await api.avecAdresses(a?.photos)).map(p => ({ ...p, existante: true }));
  const aRetirer = [];
  const lieu = (a?.ville || profil?.ville || '').split(',').map(x => x.trim());
  const ilActuel = lieu.length > 1 ? lieu[1] : lieu[0];
  const ilceActuel = lieu.length > 1 ? lieu[0] : '';

  main.innerHTML = `
  <div class="moyen">
    <h1>${id ? 'İlanımı düzenle' : 'İlan ver'}</h1>
    ${id ? '' : `<section class="carte coller" id="metin" style="margin-bottom:16px">
      <h2>İlanınız başka bir sitede var mı?</h2>
      <p style="margin-top:0">Metnini kopyalayıp buraya yapıştırın: alanlar kendiliğinden dolar. Siz kontrol eder, fotoğraflarınızı eklersiniz.</p>
      <div class="champ"><label for="colle">İlanınızın metni</label>
        <textarea id="colle" rows="4" maxlength="12000" placeholder="Başlığı, fiyatı ve açıklamayı buraya yapıştırın"></textarea>
        <span class="aide">Yalnızca kendi ilanlarınız ve kendi fotoğraflarınız.</span></div>
      <button class="btn" type="button" id="remplir">Alanları doldur</button>
      <p id="etat-colle" class="petit" role="status" style="margin:10px 0 0"></p>
    </section>`}
    <form id="form-annonce" novalidate>
      <section class="carte" style="margin-bottom:16px">
        <h2>Ne satıyorsunuz?</h2>
        <div class="champ"><label for="titre">İlan başlığı</label>
          <input id="titre" name="titre" type="text" maxlength="100" required value="${esc(a?.titre ?? (id ? '' : (query.get('baslik') || '').slice(0, 100)))}" placeholder="Örn. 28 jant şehir bisikleti, çok temiz">
          <span class="aide">3 ile 100 karakter arası. Marka, model ve ölçü yazın.</span></div>
        <div class="champ"><label for="categorie">Kategori</label>
          <select id="categorie" name="categorie" required><option value="">Kategori seçin</option>${cats.map(c => `<option value="${c.id}" ${a?.categorie_id === c.id ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
        <div class="champ"><label for="description">Açıklama</label>
          <textarea id="description" name="description" maxlength="4000" required placeholder="Durumu, ölçüleri, varsa kusurları, satış nedeni, teslim şekli…">${esc(a?.description)}</textarea>
          <span class="aide"><span id="nb-car">0</span> / 4000 karakter</span></div>
        <div class="champ"><label for="prix">Fiyat (TL)</label>
          <input id="prix" name="prix" type="text" inputmode="decimal" value="${a && a.prix_centimes !== null ? (a.prix_centimes / 100).toString().replace('.', ',') : id ? '' : esc((query.get('fiyat') || '').slice(0, 20))}" placeholder="Örn. 1.500">
          <span class="aide">Ücretsiz vermek için 0 yazın. Fiyat sorulacaksa boş bırakın.</span></div>
      </section>
      <section class="carte" style="margin-bottom:16px">
        <h2>Fotoğraflar</h2>
        <p class="aide gris" style="margin-top:0">En fazla ${MAX_PHOTOS} fotoğraf (JPG, PNG veya WebP). İlk fotoğraf vitrin fotoğrafıdır. Her fotoğraf yayından önce kontrol edilir ve sağ alt köşesine küçük “gelsendesat.com” yazısı eklenir.</p>
        <div class="zone-photos" id="zone-photos"></div>
        ${(a?.photos || []).filter(p => p.verif === 'refusee').map(p => `<p class="petit" style="color:var(--rouge);margin-bottom:0">Reddedilen fotoğraf: ${esc(p.motif || 'ilan kurallarına aykırı')}. İlanınızın görünmesi için kaldırın. Bir hata olduğunu düşünüyorsanız <a href="/contact">bize yazın</a>.</p>`).slice(0, 1).join('')}
        <input id="fichiers" type="file" accept="image/jpeg,image/png,image/webp" multiple class="cache">
      </section>
      <section class="carte" style="margin-bottom:16px">
        <h2>Ürün nerede?</h2>
        <div class="champ"><label for="il">İl</label>
          <select id="il" name="il" required><option value="">İl seçin</option>${ILLER.map(il => `<option ${il === ilActuel ? 'selected' : ''}>${esc(il)}</option>`).join('')}</select></div>
        <div class="champ"><label for="ilce">İlçe (isteğe bağlı)</label>
          <input id="ilce" name="ilce" type="text" maxlength="60" value="${esc(ilceActuel)}" placeholder="Örn. Karesi"></div>
      </section>
      <section class="carte" style="margin-bottom:16px">
        <h2>İletişim bilgileriniz</h2>
        <p class="petit gris" style="margin-top:0">Alıcılar size site içi mesajla yazar. E-posta adresiniz asla gösterilmez.</p>
        <div class="champ"><label for="tel">Telefon (isteğe bağlı)</label>
          <input id="tel" name="tel" type="tel" maxlength="20" value="${esc(a?.telephone || '')}" placeholder="Örn. 0532 123 45 67">
          <span class="aide">Doldurursanız, “Numarayı gör” butonuna tıklayan giriş yapmış üyelere gösterilir.</span></div>
      </section>
      <p class="petit gris">Yayınlayarak <a href="/cgu" target="_blank">kullanım koşullarını</a> ve <a href="/regles-de-diffusion" target="_blank">ilan verme kurallarını</a> kabul etmiş olursunuz.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" type="submit" id="publier">${id ? 'Değişiklikleri kaydet' : 'İlanımı yayınla'}</button>
        <a class="btn btn-second" href="${id ? '/annonce/' + id : '/'}">Vazgeç</a>
      </div>
      <p id="etat-envoi" class="gris petit" role="status"></p>
    </form>
  </div>`;

  const desc = $('#description');
  const compter = () => { $('#nb-car').textContent = desc.value.length; };
  desc.addEventListener('input', compter); compter();

  const dessinerPhotos = () => {
    $('#zone-photos').innerHTML = photos.map((p, n) => `<div class="ph"><img src="${esc(p.url)}" alt="Fotoğraf ${n + 1}">
      ${p.verif === 'refusee' ? '<span class="tag-refus">Reddedildi</span>' : p.verif === 'doute' ? '<span class="tag-refus tag-doute">Onay bekliyor</span>' : ''}
      ${n === 0 ? '<span class="principale-tag">Vitrin</span>' : `<button type="button" class="monter" data-monter="${n}">Başa al</button>`}
      <button type="button" class="retirer" data-retirer="${n}" aria-label="${n + 1}. fotoğrafı kaldır">✕</button></div>`).join('')
      + (photos.length < MAX_PHOTOS ? `<label class="ajout-photo" for="fichiers">${ICONES.photo}<span>Fotoğraf ekle</span></label>` : '');
    $$('[data-retirer]').forEach(b => b.addEventListener('click', () => {
      const [p] = photos.splice(Number(b.dataset.retirer), 1);
      if (p.existante) aRetirer.push(p); else URL.revokeObjectURL(p.url);
      dessinerPhotos();
    }));
    $$('[data-monter]').forEach(b => b.addEventListener('click', () => {
      const [p] = photos.splice(Number(b.dataset.monter), 1);
      photos.unshift(p); dessinerPhotos();
    }));
  };
  dessinerPhotos();
  $('#fichiers').addEventListener('change', e => {
    const place = MAX_PHOTOS - photos.length;
    const choisis = [...e.target.files];
    for (const f of choisis.slice(0, place)) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { message(`“${f.name}” JPG, PNG veya WebP fotoğrafı değil.`, 'erreur'); continue; }
      if (f.size > 20 * 1024 * 1024) { message(`“${f.name}” çok büyük (20 MB üzeri).`, 'erreur'); continue; }
      photos.push({ fichier: f, url: URL.createObjectURL(f), existante: false });
    }
    if (choisis.length > place) message(`En fazla ${MAX_PHOTOS} fotoğraf: ${choisis.length - place} fotoğraf eklenmedi.`, 'erreur');
    e.target.value = '';
    dessinerPhotos();
  });

  // Başka sitede yayınlanmış kendi ilanı: metin yapıştırılır, alanlar dolar
  $('#remplir')?.addEventListener('click', async e => {
    const btn = e.currentTarget, etat = $('#etat-colle'), texte = $('#colle').value.trim();
    if (texte.length < 15) { message('Önce ilanınızın metnini yapıştırın.', 'erreur'); $('#colle').focus(); return; }
    if (($('#titre').value.trim() || desc.value.trim()) && !confirm('Alanlara yazdıklarınızın yerine bu metin konsun mu?')) return;
    boutonOccupe(btn, true, 'Metin okunuyor…');
    etat.textContent = '';
    try {
      const { champs: c, partiel } = await api.remplirAnnonce(texte);
      if (!btn.isConnected) return;
      const eksik = [];
      const koy = (sel, v, ad) => { if (v === null || v === undefined || v === '') eksik.push(ad); else $(sel).value = v; };
      koy('#titre', c.titre, 'başlık');
      koy('#categorie', cats.some(x => x.id === c.categorie) ? String(c.categorie) : null, 'kategori');
      koy('#description', c.description, 'açıklama');
      koy('#prix', c.prix === null ? null : c.prix.toLocaleString('tr-TR', { maximumFractionDigits: 2 }), 'fiyat');
      const sade = t => String(t || '').toLocaleLowerCase('tr-TR').trim();
      const il = ILLER.find(x => sade(x) === sade(c.il));
      if (il) { $('#il').value = il; $('#ilce').value = sade(c.ilce) !== sade(il) ? (c.ilce || '') : ''; }
      if (!$('#il').value) eksik.push('il');
      compter();
      etat.textContent = partiel ? 'Metin açıklamaya kondu. Diğer alanları kendiniz doldurun.'
        : `Alanlar dolduruldu. ${eksik.length ? `Eksik: ${eksik.join(', ')}. ` : ''}Kontrol edin, sonra fotoğraflarınızı ekleyin.`;
      $('#form-annonce').scrollIntoView({ behavior: 'smooth', block: 'start' });
      message(etat.textContent);
    } catch (err) { etat.textContent = erreurLisible(err); message(erreurLisible(err), 'erreur'); }
    boutonOccupe(btn, false);
  });

  let cree = null;
  $('#form-annonce').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const champs = {
      titre: f.get('titre').trim(),
      categorie_id: Number(f.get('categorie')),
      description: f.get('description').trim(),
      prix_centimes: versCentimes(f.get('prix')),
      ville: f.get('ilce').trim() ? `${f.get('ilce').trim()}, ${f.get('il')}` : f.get('il'),
      code_postal: null,
      telephone: f.get('tel').trim() || null,
    };
    const erreurs = [];
    if (champs.titre.length < 3) erreurs.push('Başlık en az 3 karakter olmalıdır.');
    if (!champs.categorie_id) erreurs.push('Bir kategori seçin.');
    if (champs.description.length < 10) erreurs.push('Açıklama en az 10 karakter olmalıdır.');
    if (Number.isNaN(champs.prix_centimes)) erreurs.push('Fiyat bir sayı olmalıdır, örneğin 150 veya 12,50.');
    if (!champs.ville) erreurs.push('İli seçin.');
    if (erreurs.length) { message(erreurs[0], 'erreur'); return; }

    const btn = $('#publier');
    const etat = $('#etat-envoi');
    boutonOccupe(btn, true, 'Gönderiliyor…');
    try {
      while (aRetirer.length) { await api.retirerPhoto(aRetirer[0]); aRetirer.shift(); }
      const enreg = await api.enregistrerAnnonce(champs, id || cree);
      cree = enreg.id; // bir fotoğraf gönderilemezse yeni deneme ikinci bir ilan oluşturmaz
      const nouvelles = photos.filter(p => !p.existante);
      let n = 0;
      for (const [ordre, p] of photos.entries()) {
        if (p.existante) continue;
        n++; etat.textContent = `${nouvelles.length} fotoğraftan ${n}. gönderiliyor…`;
        const blob = await reduirePhoto(p.fichier);
        const ph = await api.ajouterPhoto(enreg.id, blob, ordre);
        Object.assign(p, ph, { existante: true });
      }
      await api.reordonnerPhotos(photos);
      etat.textContent = 'Fotoğraflar kontrol ediliyor…';
      // Kontrol yapılamazsa ilan gizli kalır, “İlanlarım” açıldığında yeniden denenir
      const v = await api.verifierPhotos(enreg.id).catch(err => { console.error(err); return { etat: 'attente' }; });
      if (v.etat === 'refusee') { messageVerif(v.etat); aller('/modifier/' + enreg.id); return; }
      if (id && v.etat === 'validee') message('İlan güncellendi.'); else messageVerif(v.etat);
      aller('/annonce/' + enreg.id);
    } catch (err) {
      console.error(err);
      message(erreurLisible(err), 'erreur');
      boutonOccupe(btn, false);
      etat.textContent = '';
    }
  });
}

// ---------- Connexion / inscription ----------
export async function connexion(main, { query, aller }) {
  titre('Giriş yap');
  if (await api.utilisateur()) return aller(retourVers(query, '/profil'), true);
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Merhaba!</h1>
    <p class="gris">İlan vermek, satıcılara yazmak ve favorilerinizi görmek için giriş yapın.</p>
    <form id="form-connexion">
      <div class="champ"><label for="email">E-posta adresi</label><input id="email" name="email" type="email" required autocomplete="email"></div>
      <div class="champ"><label for="mdp">Şifre</label><input id="mdp" name="mdp" type="password" required autocomplete="current-password"></div>
      <button class="btn" type="submit" style="width:100%">Giriş yap</button>
    </form>
    <p class="petit"><a href="/mot-de-passe-oublie">Şifremi unuttum</a></p>
    <hr style="border:0;border-top:1px solid var(--bord);margin:18px 0">
    <p style="margin:0">Hesabınız yok mu? <a href="/inscription${query.get('retour') ? '?retour=' + encodeURIComponent(query.get('retour')) : ''}">Hesap oluştur</a></p>
  </div>`;
  $('#form-connexion').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector('button');
    boutonOccupe(btn, true, 'Giriş yapılıyor…');
    try {
      await api.connecter(f.get('email').trim(), f.get('mdp'));
      message('Giriş yaptınız.');
      aller(retourVers(query, '/'), true);
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function inscription(main, { query, aller }) {
  titre('Hesap oluştur');
  if (await api.utilisateur()) return aller(retourVers(query, '/profil'), true);
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Hesap oluştur</h1>
    <form id="form-inscription" novalidate>
      <div class="champ"><label for="pseudo">İlanlarınızda görünecek ad</label><input id="pseudo" name="pseudo" type="text" required minlength="2" maxlength="40" autocomplete="nickname"><span class="aide">Örneğin adınız. Diğer üyeler görebilir.</span></div>
      <div class="champ"><label for="email">E-posta adresi</label><input id="email" name="email" type="email" required autocomplete="email"><span class="aide">Sitede asla gösterilmez.</span></div>
      <div class="champ"><label for="mdp">Şifre</label><input id="mdp" name="mdp" type="password" required minlength="8" autocomplete="new-password"><span class="aide">En az 8 karakter.</span></div>
      <div class="champ"><label for="ville">İl (isteğe bağlı)</label><input id="ville" name="ville" type="text" maxlength="80" autocomplete="address-level2"></div>
      <label class="petit" style="display:flex;gap:8px;align-items:flex-start;margin-bottom:16px"><input type="checkbox" name="cgu" required style="margin-top:4px"> <span><a href="/cgu" target="_blank">Kullanım koşullarını</a> kabul ediyorum ve <a href="/confidentialite" target="_blank">KVKK aydınlatma metnini</a> okudum.</span></label>
      <button class="btn" type="submit" style="width:100%">Hesabımı oluştur</button>
    </form>
    <p style="margin:16px 0 0">Zaten hesabınız var mı? <a href="/connexion">Giriş yap</a></p>
  </div>`;
  $('#form-inscription').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const pseudo = f.get('pseudo').trim(), email = f.get('email').trim(), mdp = f.get('mdp');
    if (pseudo.length < 2) return message('Görünen ad en az 2 karakter olmalıdır.', 'erreur');
    if (!/^\S+@\S+\.\S+$/.test(email)) return message('E-posta adresi geçerli değil.', 'erreur');
    if (mdp.length < 8) return message('Şifre en az 8 karakter olmalıdır.', 'erreur');
    if (!f.get('cgu')) return message('Kullanım koşullarını kabul etmek için kutuyu işaretleyin.', 'erreur');
    const btn = e.target.querySelector('button');
    boutonOccupe(btn, true, 'Hesap oluşturuluyor…');
    try {
      const r = await api.inscrire({ email, motDePasse: mdp, pseudo, ville: f.get('ville').trim() });
      if (r.confirmer) {
        main.innerHTML = `<div class="etroit carte"><h1>E-postanızı kontrol edin</h1><p><strong>${esc(email)}</strong> adresine bir bağlantı gönderdik. Hesabınızı etkinleştirmek için tıklayın, sonra giriş yapın.</p><a class="btn" href="/connexion">Giriş yap</a></div>`;
        return;
      }
      message('Hesabınız oluşturuldu. Hoş geldiniz!');
      aller(retourVers(query, '/'), true);
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function motDePasseOublie(main) {
  titre('Şifremi unuttum');
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Şifremi unuttum</h1>
    <p class="gris">Hesabınızın e-posta adresini yazın. Yeni şifre belirlemeniz için bir bağlantı gönderilecek.</p>
    <form id="form-oubli">
      <div class="champ"><label for="email">E-posta adresi</label><input id="email" name="email" type="email" required autocomplete="email"></div>
      <button class="btn" type="submit" style="width:100%">Bağlantıyı gönder</button>
    </form>
    <p class="petit"><a href="/connexion">Girişe dön</a></p>
  </div>`;
  $('#form-oubli').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    boutonOccupe(btn, true, 'Gönderiliyor…');
    try {
      await api.motDePasseOublie(new FormData(e.target).get('email').trim());
      main.querySelector('.carte').innerHTML = `<h1>E-posta gönderildi</h1><p>Bu adrese ait bir hesap varsa bir bağlantı alacaksınız. Gereksiz (spam) klasörünü de kontrol edin.</p><a class="btn" href="/connexion">Girişe dön</a>`;
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function nouveauMotDePasse(main, { aller }) {
  titre('Yeni şifre');
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Yeni şifre belirleyin</h1>
    <form id="form-nouveau">
      <div class="champ"><label for="mdp">Yeni şifre</label><input id="mdp" name="mdp" type="password" required minlength="8" autocomplete="new-password"><span class="aide">En az 8 karakter.</span></div>
      <button class="btn" type="submit" style="width:100%">Kaydet</button>
    </form>
  </div>`;
  $('#form-nouveau').addEventListener('submit', async e => {
    e.preventDefault();
    const mdp = new FormData(e.target).get('mdp');
    if (mdp.length < 8) return message('Şifre en az 8 karakter olmalıdır.', 'erreur');
    if (!(await api.utilisateur())) return message('Bağlantının süresi dolmuş. “Şifremi unuttum” sayfasından yeni bir bağlantı isteyin.', 'erreur');
    try { await api.changerMotDePasse(mdp); message('Şifreniz değiştirildi.'); aller('/profil', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  });
}

// ---------- Mon compte ----------
export async function profil(main, { aller }) {
  titre('Hesabım');
  const [p, u, admin] = await Promise.all([api.monProfil(), api.utilisateur(), api.estAdmin()]);
  main.innerHTML = `
  <div class="moyen">
    <h1>Hesabım</h1>
    <div class="carte" style="margin-bottom:16px">
      <div class="vendeur"><span class="avatar">${initiale(p?.pseudo)}</span><span><strong>${esc(p?.pseudo)}</strong><br><span class="petit gris">${esc(u.email)}</span></span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-second" href="/mes-annonces">İlanlarım</a>
        <a class="btn btn-second" href="/messages">Mesajlarım</a>
        <a class="btn btn-second" href="/favoris">Favorilerim</a>
        ${p ? `<a class="btn btn-second" href="/vendeur/${p.id}">Satıcı sayfamı gör</a>` : ''}
        ${admin ? '<a class="btn" href="/moderation">Moderasyon</a>' : ''}
      </div>
    </div>
    <form class="carte" id="form-profil" style="margin-bottom:16px" novalidate>
      <h2>Bilgilerim</h2>
      <div class="champ"><label for="pseudo">Görünen ad</label><input id="pseudo" name="pseudo" type="text" required minlength="2" maxlength="40" value="${esc(p?.pseudo)}"></div>
      <div class="champ"><label for="ville">İl</label><input id="ville" name="ville" type="text" maxlength="80" value="${esc(p?.ville || '')}"></div>
      <fieldset class="champ" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;margin-bottom:6px">Satış yapan</legend>
        <div class="choix">
          <label><input type="radio" name="pro" value="non" ${!p?.pro ? 'checked' : ''}><span>Bireysel</span></label>
          <label><input type="radio" name="pro" value="oui" ${p?.pro ? 'checked' : ''}><span>Kurumsal (firma)</span></label>
        </div>
        <span class="aide">Ticari satış yapıyorsanız bunu belirtmeniz gerekir. Vergi numaranız ilanlarınızda gösterilir. T.C. kimlik numaranızı yazmayın.</span>
      </fieldset>
      <div class="champ" id="bloc-siret" ${p?.pro ? '' : 'hidden'}><label for="siret">Vergi numarası (10 hane)</label><input id="siret" name="siret" type="text" inputmode="numeric" maxlength="10" value="${esc(p?.siret || '')}"></div>
      <button class="btn" type="submit">Kaydet</button>
    </form>
    <div class="carte">
      <h2>Güvenlik</h2>
      <p class="gris" style="margin-top:0">Şifrenizi değiştirmek için e-posta ile bir bağlantı gönderiyoruz.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-second" type="button" id="changer-mdp">Şifremi değiştir</button>
        <button class="btn btn-danger" type="button" id="deconnexion">Çıkış yap</button>
      </div>
      <p class="petit gris" style="margin-bottom:0">Hesabınızı ve verilerinizi silmek için <a href="/contact">iletişim sayfasından</a> bize yazın.</p>
    </div>
  </div>`;
  $$('[name=pro]').forEach(r => r.addEventListener('change', () => { $('#bloc-siret').hidden = $('[name=pro]:checked').value !== 'oui'; }));
  $('#form-profil').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const pro = f.get('pro') === 'oui';
    const siret = (f.get('siret') || '').replace(/\s/g, '');
    const pseudo = f.get('pseudo').trim();
    if (pseudo.length < 2) return message('Görünen ad en az 2 karakter olmalıdır.', 'erreur');
    if (pro && !/^\d{10}$/.test(siret)) return message('Vergi numarası 10 haneli olmalıdır.', 'erreur');
    try {
      await api.majProfil({ pseudo, ville: f.get('ville').trim() || null, pro, siret: pro ? siret : null });
      message('Bilgileriniz kaydedildi.');
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  $('#changer-mdp').addEventListener('click', async () => {
    try { await api.motDePasseOublie(u.email); message(`Bağlantı ${u.email} adresine gönderildi.`); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  $('#deconnexion').addEventListener('click', async () => { await api.deconnecter(); message('Çıkış yaptınız.'); aller('/', true); });
}

// ---------- Mes annonces ----------
export async function mesAnnonces(main, { aller }) {
  titre('İlanlarım');
  let liste = await api.mesAnnonces();
  // Yarıda kalan fotoğraf kontrolü yeniden başlatılır
  const bekleyen = liste.filter(a => a.verif === 'attente').slice(0, 10);
  if (bekleyen.length) {
    await Promise.all(bekleyen.map(a => api.verifierPhotos(a.id).catch(() => {})));
    liste = await api.mesAnnonces();
  }
  const LIB = { en_ligne: 'Yayında', vendue: 'Satıldı', retiree: 'Kaldırıldı', bloquee: 'Engellendi', brouillon: 'Taslak' };
  main.innerHTML = `
  <div class="titre-section"><h1>İlanlarım</h1><a class="btn" href="/deposer">${ICONES.plus}<span>İlan ver</span></a></div>
  ${liste.length ? `<div class="liste-lignes">${liste.map(a => {
    const img = api.premierePhoto(a);
    return `<div class="ligne">
      <a class="image" href="/annonce/${a.id}">${img ? `<img src="${esc(img)}" alt="">` : (a.photos?.length ? 'Kontrol ediliyor' : 'Fotoğraf yok')}</a>
      <div><a href="/annonce/${a.id}" style="font-weight:600;text-decoration:none">${esc(a.titre)}</a><br>
        <span>${prix(a.prix_centimes)}</span> · ${etiquetteStatut(a, LIB)}<br>
        <span class="petit gris">${a.statut === 'en_ligne' && VERIF[a.verif] ? VERIF[a.verif][1] : 'Yayın: ' + depuis(a.cree_le)}</span></div>
      <div class="boutons">
        ${a.statut !== 'bloquee' ? `<a class="btn btn-second" href="/modifier/${a.id}">Düzenle</a>` : ''}
        ${a.statut === 'en_ligne' ? `<button class="btn btn-second" data-statut="vendue" data-id="${a.id}">Satıldı olarak işaretle</button><button class="btn btn-second" data-statut="retiree" data-id="${a.id}">Yayından kaldır</button>` : ''}
        ${a.statut === 'vendue' || a.statut === 'retiree' ? `<button class="btn btn-second" data-statut="en_ligne" data-id="${a.id}">Tekrar yayınla</button>` : ''}
        <button class="btn btn-danger" data-suppr="${a.id}">Sil</button>
      </div>
    </div>`;
  }).join('')}</div>` : `<div class="vide carte"><p>Henüz ilanınız yok.</p><a class="btn" href="/deposer">İlk ilanımı ver</a></div>`}`;
  $$('[data-statut]').forEach(b => b.addEventListener('click', async () => {
    try { await api.changerStatut(b.dataset.id, b.dataset.statut); message('İlan güncellendi.'); aller('/mes-annonces', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
  $$('[data-suppr]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Bu ilan ve fotoğrafları kalıcı olarak silinsin mi?')) return;
    try { await api.supprimerAnnonce(b.dataset.suppr); message('İlan silindi.'); aller('/mes-annonces', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
}

// ---------- Favoris ----------
export async function favoris(main, { aller }) {
  titre('Favorilerim');
  const liste = await api.mesFavoris();
  const favs = new Set(liste.map(a => a.id));
  main.innerHTML = `<h1>Favorilerim</h1>
  ${liste.length ? grille(liste, favs) : `<div class="vide carte"><p>Henüz favoriniz yok. Bir ilandaki kalbe dokunun, burada görünsün.</p><a class="btn" href="/recherche">İlanlara göz at</a></div>`}`;
  brancherFavoris(main, aller);
}

// ---------- Messagerie ----------
export async function messagerie(main, { params, aller }) {
  titre('Mesajlarım');
  const moi = await api.utilisateur();
  const convs = await api.mesConversations();
  const actuelle = params[0] || null;
  const autre = c => (moi.id === c.acheteur_id ? c.annonces.profils?.pseudo : c.profils?.pseudo) || 'Üye';

  main.innerHTML = `
  <h1>Mesajlarım</h1>
  <div class="messagerie ${actuelle ? 'avec-fil' : ''}">
    <div class="liste-conv">
      ${convs.length ? convs.map(c => {
        const img = api.premierePhoto(c.annonces);
        const nonLu = c.messages.some(m => !m.lu && m.auteur_id !== moi.id);
        return `<a href="/messages/${c.id}" class="${nonLu ? 'non-lu' : ''}" ${c.id === actuelle ? 'aria-current="page"' : ''}>
          <span class="mini">${img ? `<img src="${esc(img)}" alt="">` : ''}</span>
          <span style="min-width:0"><strong>${esc(autre(c))}</strong><br><span class="petit">${esc(c.annonces.titre)}</span>
          <span class="apercu" style="display:block">${c.dernier ? (c.dernier.auteur_id === moi.id ? 'Siz: ' : '') + esc(c.dernier.texte) : 'Henüz mesaj yok'}</span></span></a>`;
      }).join('') : `<div class="vide"><p>Henüz konuşma yok. Bir satıcıya yazmak için ilanı açıp “Mesaj gönder” butonuna dokunun.</p></div>`}
    </div>
    <div class="fil-conv" id="fil-conv">${actuelle ? '<p class="chargement">Yükleniyor…</p>' : '<div class="vide" style="margin:auto"><p>Bir konuşma seçin.</p></div>'}</div>
  </div>`;
  if (!actuelle) return;

  const c = await api.conversation(actuelle);
  if (!c || !c.annonces) { $('#fil-conv').innerHTML = '<div class="vide" style="margin:auto"><p>Konuşma bulunamadı.</p></div>'; return; }
  const img = api.premierePhoto(c.annonces);
  const interlocuteur = moi.id === c.acheteur_id ? c.annonces.profils?.pseudo : c.profils?.pseudo;
  $('#fil-conv').innerHTML = `
    <div class="tete">
      <a href="/messages" class="btn btn-second" style="padding:6px 10px;min-height:36px" aria-label="Konuşmalara dön">${ICONES.gauche}</a>
      <span class="mini" style="width:56px;height:42px;border-radius:6px;overflow:hidden;background:#eceef0;flex:none">${img ? `<img src="${esc(img)}" alt="" style="width:100%;height:100%;object-fit:cover">` : ''}</span>
      <span style="min-width:0"><strong>${esc(interlocuteur || 'Üye')}</strong><br><a class="petit" href="/annonce/${c.annonces.id}">${esc(c.annonces.titre)} · ${prix(c.annonces.prix_centimes)}</a></span>
    </div>
    <div class="bulles" id="bulles" aria-live="polite"></div>
    <form id="form-msg">
      <label class="cache" for="texte">Mesajınız</label>
      <textarea id="texte" name="texte" maxlength="2000" placeholder="Mesajınızı yazın" required></textarea>
      <button class="btn" type="submit">Gönder</button>
    </form>`;

  let dernierNb = -1;
  const charger = async () => {
    const msgs = await api.messagesDe(actuelle);
    if (msgs.length === dernierNb) return;
    dernierNb = msgs.length;
    const zone = $('#bulles');
    if (!zone) return;
    zone.innerHTML = msgs.length ? msgs.map(m => `<div class="bulle ${m.auteur_id === moi.id ? 'moi' : ''}">${esc(m.texte)}<span class="heure">${depuis(m.cree_le)}${m.auteur_id === moi.id && m.lu ? ' · okundu' : ''}</span></div>`).join('')
      : `<p class="gris petit" style="text-align:center">Kendinizi tanıtın ve ilanla ilgili sorularınızı sorun. Kart bilgilerinizi asla paylaşmayın.</p>`;
    zone.scrollTop = zone.scrollHeight;
    if (msgs.some(m => !m.lu && m.auteur_id !== moi.id)) await api.marquerLus(actuelle);
  };
  await charger();
  const minuterie = setInterval(() => { if (document.visibilityState === 'visible') charger().catch(() => {}); }, 8000);

  const form = $('#form-msg');
  const zoneTexte = $('#texte');
  zoneTexte.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const texte = zoneTexte.value.trim();
    if (!texte) return;
    const btn = form.querySelector('button');
    btn.disabled = true;
    try { await api.envoyerMessage(actuelle, texte); zoneTexte.value = ''; dernierNb = -1; await charger(); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
    btn.disabled = false; zoneTexte.focus();
  });
  return () => clearInterval(minuterie);
}

// ---------- Page vendeur ----------
export async function vendeur(main, { params, aller }) {
  const [v, liste, favs] = await Promise.all([api.profilPublic(params[0]), api.annoncesDuVendeur(params[0]), api.mesFavorisIds()]);
  if (!v) { main.innerHTML = `<div class="vide"><h1>Üye bulunamadı</h1><a class="btn" href="/">Ana sayfa</a></div>`; return; }
  titre(`${v.pseudo} ilanları`);
  main.innerHTML = `
  <div class="carte" style="margin-bottom:20px">
    <div class="vendeur" style="margin:0"><span class="avatar">${initiale(v.pseudo)}</span>
    <span><strong style="font-size:1.2rem">${esc(v.pseudo)}</strong>${v.pro ? '<span class="badge-pro">Kurumsal</span>' : ''}<br>
    <span class="petit gris">${v.ville ? esc(v.ville) + ' · ' : ''}${moisAnnee(v.cree_le)} tarihinden beri üye${v.pro && v.siret ? ' · Vergi no ' + esc(v.siret) : ''}</span></span></div>
  </div>
  <h2>Yayında ${liste.length} ilan</h2>
  ${liste.length ? grille(liste, favs) : '<div class="vide carte"><p>Şu anda yayında ilan yok.</p></div>'}`;
  brancherFavoris(main, aller);
}

// ---------- Contact ----------
export async function contact(main) {
  titre('Bize ulaşın');
  const u = await api.utilisateur();
  main.innerHTML = `
  <div class="moyen carte">
    <h1>Bize ulaşın</h1>
    <p class="gris">Bir sorunuz, bir ilanla ilgili sorununuz veya kişisel verilerinizle ilgili talebiniz mi var? Bize yazın. Belirli bir ilanı şikâyet etmek için ilanın altındaki “Bu ilanı şikâyet et” bağlantısını kullanın.</p>
    <form id="form-contact" novalidate>
      <div class="champ"><label for="nom">Adınız</label><input id="nom" name="nom" type="text" maxlength="100" required></div>
      <div class="champ"><label for="email">E-posta adresiniz</label><input id="email" name="email" type="email" maxlength="200" required value="${esc(u?.email || '')}"><span class="aide">Size yanıt verebilmemiz için.</span></div>
      <div class="champ"><label for="msg">Mesajınız</label><textarea id="msg" name="msg" maxlength="4000" required></textarea></div>
      <button class="btn" type="submit">Gönder</button>
    </form>
  </div>`;
  $('#form-contact').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const d = { nom: f.get('nom').trim(), email: f.get('email').trim(), message: f.get('msg').trim() };
    if (!d.nom || !/^\S+@\S+\.\S+$/.test(d.email) || !d.message) return message('Adınızı, geçerli bir e-posta adresini ve mesajınızı yazın.', 'erreur');
    try {
      await api.envoyerContact(d);
      main.querySelector('.carte').innerHTML = '<h1>Mesajınız gönderildi</h1><p>Teşekkürler. Size e-posta ile yanıt vereceğiz.</p><a class="btn" href="/">Ana sayfaya dön</a>';
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
}

// ---------- Modération (réservée à l'administrateur) ----------
export async function moderation(main, { aller }) {
  titre('Moderasyon');
  if (!(await api.estAdmin())) { main.innerHTML = `<div class="vide"><h1>Erişim kısıtlı</h1><p>Bu sayfa yalnızca moderasyon ekibine açıktır.</p></div>`; return; }
  const [sig, contacts, photos] = await Promise.all([api.signalementsATraiter(), api.contactsATraiter(), api.photosAVerifier()]);
  main.innerHTML = `
  <h1>Moderasyon</h1>
  <h2>Kontrol edilecek fotoğraflar (${photos.length})</h2>
  ${photos.length ? `<p class="gris petit" style="margin-top:0">Fotoğraflar bulanık gösterilir. Görmek için dokunun. Siz karar verene kadar ilan gizli kalır.</p>
  <div class="photos-moderation">${photos.map(p => `<div class="carte">
    <button type="button" class="photo-floue" data-voir aria-label="Fotoğrafı göster">${p.url ? `<img src="${esc(p.url)}" alt="${esc(p.annonces.titre)} ilanının kontrol edilecek fotoğrafı">` : '<span>Fotoğraf bulunamadı</span>'}</button>
    <p style="margin:10px 0 4px"><strong>${p.verif === 'attente' ? 'Kontrol yarıda kaldı' : esc(p.motif || 'Şüpheli')}</strong></p>
    <p class="petit" style="margin:0 0 10px"><a href="/annonce/${p.annonces.id}" target="_blank">${esc(p.annonces.titre)}</a> · ${prix(p.annonces.prix_centimes)}<br><span class="gris">${esc(p.annonces.profils?.pseudo)}${p.annonces.profils?.pro ? ' (kurumsal)' : ''} · ${depuis(p.annonces.cree_le)}</span></p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${p.verif === 'attente' ? `<button class="btn" data-relancer="${p.annonces.id}">Kontrolü yeniden başlat</button>`
      : `<button class="btn" data-photo-ok="${p.id}">Kabul et</button>`}<button class="btn btn-danger" data-photo-non="${p.id}">Reddet</button></div>
  </div>`).join('')}</div>` : '<p class="gris">Bekleyen fotoğraf yok.</p>'}
  <h2 style="margin-top:28px">Bekleyen şikâyetler (${sig.length})</h2>
  ${sig.length ? `<div class="liste-lignes">${sig.map(s => `<div class="ligne" style="grid-template-columns:1fr auto">
    <div><a href="/annonce/${s.annonces?.id}" target="_blank" style="font-weight:600">${esc(s.annonces?.titre || 'Silinmiş ilan')}</a>
      ${s.annonces ? `<span class="statut statut-${s.annonces.statut}">${esc(s.annonces.statut)}</span>` : ''}<br>
      <span>${esc(s.motif)}</span><br><span class="petit gris">${depuis(s.cree_le)}</span></div>
    <div class="boutons">
      ${s.annonces && s.annonces.statut !== 'bloquee' ? `<button class="btn btn-danger" data-bloquer="${s.annonces.id}" data-sig="${s.id}">İlanı engelle</button>` : ''}
      <button class="btn btn-second" data-classer="${s.id}">İşlem yapmadan kapat</button>
    </div></div>`).join('')}</div>` : '<p class="gris">Bekleyen şikâyet yok.</p>'}
  <h2 style="margin-top:28px">Gelen mesajlar (${contacts.length})</h2>
  ${contacts.length ? `<div class="liste-lignes">${contacts.map(c => `<div class="ligne" style="grid-template-columns:1fr auto">
    <div><strong>${esc(c.nom)}</strong> · <a href="mailto:${esc(c.email)}">${esc(c.email)}</a><br><span class="description">${esc(c.message)}</span><br><span class="petit gris">${depuis(c.cree_le)}</span></div>
    <div class="boutons"><button class="btn btn-second" data-contact="${c.id}">İşlendi olarak işaretle</button></div></div>`).join('')}</div>` : '<p class="gris">Bekleyen mesaj yok.</p>'}`;
  $$('[data-voir]').forEach(b => b.addEventListener('click', () => b.classList.toggle('vue')));
  const karar = (sel, islem, metin) => $$(sel).forEach(b => b.addEventListener('click', async () => {
    boutonOccupe(b, true);
    try { await islem(b); message(metin); aller('/moderation', true); }
    catch (err) { message(err.message, 'erreur'); boutonOccupe(b, false); }
  }));
  karar('[data-photo-ok]', b => api.modererPhoto(b.dataset.photoOk, true), 'Fotoğraf kabul edildi.');
  karar('[data-photo-non]', b => api.modererPhoto(b.dataset.photoNon, false), 'Fotoğraf reddedildi. İlan gizli kalıyor.');
  karar('[data-relancer]', b => api.verifierPhotos(b.dataset.relancer), 'Kontrol yeniden başlatıldı.');
  $$('[data-bloquer]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Bu ilan engellensin mi? Artık görünmeyecek ve sahibi düzenleyemeyecek.')) return;
    try { await api.changerStatut(b.dataset.bloquer, 'bloquee'); await api.traiterSignalement(b.dataset.sig); message('İlan engellendi.'); aller('/moderation', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
  $$('[data-classer]').forEach(b => b.addEventListener('click', async () => {
    try { await api.traiterSignalement(b.dataset.classer); aller('/moderation', true); } catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
  $$('[data-contact]').forEach(b => b.addEventListener('click', async () => {
    try { await api.traiterContact(b.dataset.contact); aller('/moderation', true); } catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
}
