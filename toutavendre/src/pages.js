import { infosCategorieHtml, lireInfosCategorie } from './infos-categorie.js';
import * as api from './api.js';
import { esc, prix, versCentimes, depuis, moisAnnee, siretValide, $, $$, message, reduirePhoto, erreurLisible } from './outils.js';
import { ICONES } from './icones.js';
import { T, lienCategorie, texteCategorie } from './textes.js';
import { SITE, PAR_PAGE, MAX_PHOTOS, PHOTOS_GRATUITES, MAX_IMPORT } from './config.js';

const titre = t => { document.title = t ? `${t} — toutavendre` : T.accueil.titre; };

// ---------- Morceaux réutilisés ----------
function vignette(a, favoris) {
  const img = api.premierePhoto(a);
  const fav = favoris?.has(a.id);
  const maintenant = new Date().toISOString();
  const statut = a.statut === 'vendue' ? '<span class="etiquette-statut">Vendu</span>'
    : a.urgent_jusqu && a.urgent_jusqu > maintenant ? '<span class="etiquette-statut etiquette-urgent">Urgent</span>' : '';
  const une = a.a_la_une_jusqu && a.a_la_une_jusqu > maintenant;
  return `<article class="vignette">
    <a href="/annonce/${a.id}">
      <div class="image">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ICONES.photo}</div>
      <div class="corps">
        <div class="titre">${esc(a.titre)}</div>
        <div class="prix">${prix(a.prix_centimes)}</div>
        <div class="meta">${esc(a.ville)}${a.code_postal ? ' ' + esc(a.code_postal) : ''}</div>
        <div class="meta">${depuis(a.remontee_le || a.cree_le)}${a.profils?.pro ? '<span class="badge-pro">Pro</span>' : ''}${une ? '<span class="badge-une" title="Annonce mise en avant grâce à une option payante">À la une</span>' : ''}</div>
      </div>
    </a>${statut}
    <button class="btn-favori" type="button" data-fav="${a.id}" aria-pressed="${fav ? 'true' : 'false'}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${ICONES.coeur}</button>
  </article>`;
}

function grille(annonces, favoris) {
  return `<div class="grille">${annonces.map(a => vignette(a, favoris)).join('')}</div>`;
}

function brancherFavoris(racine, aller) {
  $$('[data-fav]', racine).forEach(b => b.addEventListener('click', async e => {
    e.preventDefault();
    if (!(await api.utilisateur())) return aller('/connexion?retour=' + encodeURIComponent(location.pathname + location.search));
    const actif = b.getAttribute('aria-pressed') === 'true';
    try {
      const nouveau = await api.basculerFavori(b.dataset.fav, actif);
      b.setAttribute('aria-pressed', String(nouveau));
      b.setAttribute('aria-label', nouveau ? 'Retirer des favoris' : 'Ajouter aux favoris');
      message(nouveau ? 'Annonce ajoutée à vos favoris.' : 'Annonce retirée de vos favoris.');
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
}

function initiale(pseudo) { return esc((pseudo || '?').trim().charAt(0).toUpperCase()); }

// État de vérification des photos, vu par l'auteur de l'annonce
const VERIF = {
  attente: ['Vérification en cours', "Vos photos sont en cours de vérification. L'annonce sera visible dès qu'elles seront validées."],
  doute: ['En attente de validation', "Une photo doit être regardée par notre équipe. L'annonce sera visible dès qu'elle sera validée."],
  refusee: ['Photo refusée', "Une photo a été refusée. Retirez-la ou remplacez-la pour que l'annonce soit visible."],
};
function etiquetteStatut(a, LIB) {
  if (a.statut === 'en_ligne' && VERIF[a.verif]) return `<span class="statut statut-verif-${a.verif}">${VERIF[a.verif][0]}</span>`;
  if (a.statut === 'en_ligne' && !api.estActive(a)) return `<span class="statut statut-verif-doute">${api.jamaisPubliee(a) ? 'Pas encore publiée' : 'Expirée'}</span>`;
  return `<span class="statut statut-${a.statut}">${LIB[a.statut]}</span>`;
}
export const jour = d => new Date(d).toLocaleDateString('fr-FR');
function messageVerif(etat) {
  if (etat === 'validee') message('Votre annonce est en ligne.');
  else message(VERIF[etat]?.[1] || VERIF.attente[1], etat === 'refusee' ? 'erreur' : 'ok');
}

function retourVers(query, defaut = '/') {
  const r = query.get('retour') || defaut;
  return r.startsWith('/') && !r.startsWith('//') ? r : defaut;
}

export function boutonOccupe(btn, occupe, texte) {
  if (occupe) { btn.dataset.texte = btn.textContent; btn.disabled = true; btn.textContent = texte || 'Patientez…'; }
  else { btn.disabled = false; btn.textContent = btn.dataset.texte || btn.textContent; }
}

// ---------- Accueil ----------
export async function accueil(main, { aller }) {
  titre('');
  const [cats, dernieres, favs, une] = await Promise.all([api.categories(), api.dernieres(12), api.mesFavorisIds(), api.aLaUne({ n: 4 }).catch(() => [])]);
  main.innerHTML = `
  <section class="accueil-haut">
    <div>
      <h1>Achetez et vendez partout en France</h1>
      <p>Véhicules, immobilier, multimédia, maison, mode et bien plus, entre particuliers et professionnels.</p>
      <form class="form-accueil" id="form-accueil">
        <label class="cache" for="q-accueil">Que recherchez-vous ?</label>
        <input id="q-accueil" name="q" type="search" placeholder="Que recherchez-vous ?">
        <label class="cache" for="ville-accueil">Ville ou code postal</label>
        <input id="ville-accueil" name="ville" type="text" placeholder="Ville ou code postal">
        <button class="btn" type="submit">${ICONES.loupe}<span>Rechercher</span></button>
      </form>
    </div>
    <div class="accueil-depot">
      <h2>Vous avez quelque chose à vendre&nbsp;?</h2>
      <p>Déposez votre annonce en quelques minutes. C'est gratuit. Déjà en ligne ailleurs ? Collez son texte, les cases se remplissent.</p>
      <a class="btn" href="/deposer">${ICONES.plus}<span>Déposer une annonce</span></a>
    </div>
  </section>
  <h2>Catégories</h2>
  <div class="grille-categories">${cats.map(c => `<a href="${lienCategorie(c)}">${ICONES[c.slug] || ICONES.divers}<span>${esc(c.nom)}</span></a>`).join('')}</div>
  ${une.length ? `<div class="titre-section"><h2>À la une</h2><span class="petit gris">Annonces mises en avant (option payante)</span></div>${grille(une, favs)}<div style="height:24px"></div>` : ''}
  <div class="titre-section"><h2>Dernières annonces</h2><a href="/recherche">Voir toutes les annonces</a></div>
  ${dernieres.length ? grille(dernieres, favs) : `<div class="vide carte"><p>Aucune annonce pour le moment. Soyez le premier à déposer la vôtre.</p><a class="btn" href="/deposer">Déposer une annonce</a></div>`}`;
  $('#form-accueil').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const p = new URLSearchParams();
    if (f.get('q').trim()) p.set('q', f.get('q').trim());
    if (f.get('ville').trim()) p.set('ville', f.get('ville').trim());
    aller('/recherche' + (p.toString() ? '?' + p : ''));
  });
  brancherFavoris(main, aller);
}

// ---------- Recherche ----------
export async function recherche(main, { params, query, aller }) {
  const cats = await api.categories();
  // Page d'une catégorie : /annonces/nom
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
  titre(presentation ? presentation.titre : crit.q ? `${crit.q} — annonces` : 'Toutes les annonces');
  const [{ annonces, total }, favs, une] = await Promise.all([api.chercher(crit), api.mesFavorisIds(),
    crit.page === 1 && !crit.q ? api.aLaUne({ cat: crit.cat, n: 3 }).catch(() => []) : Promise.resolve([])]);
  const pages = Math.max(1, Math.ceil(total / PAR_PAGE));
  const lienPage = n => { const p = new URLSearchParams(query); p.set('page', n); return '/recherche?' + p; };

  main.innerHTML = `
  <h1>${presentation ? esc(presentation.titre) : cat ? esc(cat.nom) : crit.q ? `Annonces « ${esc(crit.q)} »` : 'Toutes les annonces'}</h1>
  ${presentation ? `<p class="gris" style="max-width:70ch">${esc(presentation.texte)}</p>` : ''}
  <div class="mise-en-page-recherche">
    <button class="btn btn-second btn-filtres" type="button" id="btn-filtres" aria-expanded="false" aria-controls="filtres">Filtres et tri</button>
    <form class="filtres carte ferme" id="filtres">
      <div class="champ"><label for="f-q">Mots-clés</label><input id="f-q" name="q" type="search" value="${esc(crit.q)}"></div>
      <div class="champ"><label for="f-cat">Catégorie</label>
        <select id="f-cat" name="cat"><option value="">Toutes les catégories</option>${cats.map(c => `<option value="${c.id}" ${c.id === crit.cat ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></div>
      <div class="champ"><label for="f-ville">Ville, code postal ou département</label><input id="f-ville" name="ville" type="text" value="${esc(crit.ville)}" placeholder="Ex. Lyon, 69003 ou 69"></div>
      <div class="champ"><span style="font-weight:600">Prix en euros</span>
        <div class="rangee">
          <div><label class="cache" for="f-min">Prix minimum</label><input id="f-min" name="min" type="text" inputmode="decimal" placeholder="Min" value="${esc(query.get('min') || '')}"></div>
          <div><label class="cache" for="f-max">Prix maximum</label><input id="f-max" name="max" type="text" inputmode="decimal" placeholder="Max" value="${esc(query.get('max') || '')}"></div>
        </div></div>
      <div class="champ"><label for="f-pro">Vendeur</label>
        <select id="f-pro" name="pro"><option value="">Particuliers et professionnels</option><option value="particulier" ${crit.pro === 'particulier' ? 'selected' : ''}>Particuliers</option><option value="pro" ${crit.pro === 'pro' ? 'selected' : ''}>Professionnels</option></select></div>
      <input type="hidden" name="tri" value="${esc(crit.tri)}">
      <button class="btn" type="submit" style="width:100%">Afficher les annonces</button>
    </form>
    <section>
      <div class="barre-resultats">
        <p class="gris" style="margin:0">${total} annonce${total > 1 ? 's' : ''}</p>
        <label class="petit gris">Trier par
          <select id="tri"><option value="recent">Plus récentes</option><option value="prix_asc" ${crit.tri === 'prix_asc' ? 'selected' : ''}>Prix croissant</option><option value="prix_desc" ${crit.tri === 'prix_desc' ? 'selected' : ''}>Prix décroissant</option></select>
        </label>
      </div>
      ${une.length ? `<p class="petit gris" style="margin:0 0 8px">À la une · annonces mises en avant (option payante)</p>${grille(une, favs)}<hr style="border:0;border-top:1px solid var(--bord);margin:18px 0">` : ''}
      ${annonces.length ? grille(annonces, favs) : `<div class="vide carte"><p>Aucune annonce ne correspond à votre recherche.</p><p class="petit">Essayez avec moins de mots ou une zone plus large.</p><a class="btn btn-second" href="/recherche">Voir toutes les annonces</a></div>`}
      ${pages > 1 ? `<nav class="pagination" aria-label="Pages">
        ${crit.page > 1 ? `<a class="btn btn-second" href="${lienPage(crit.page - 1)}">Page précédente</a>` : ''}
        <span class="gris" style="align-self:center">Page ${crit.page} sur ${pages}</span>
        ${crit.page < pages ? `<a class="btn btn-second" href="${lienPage(crit.page + 1)}">Page suivante</a>` : ''}
      </nav>` : ''}
      <p class="petit gris" style="margin-top:20px">Les annonces sont classées de la plus récente à la plus ancienne (date de publication ou de remontée payante), sauf si vous choisissez un tri par prix. Les annonces « À la une » sont mises en avant grâce à une option payante et sont signalées comme telles.</p>
    </section>
  </div>`;

  const lancer = () => {
    const f = new FormData($('#filtres'));
    const p = new URLSearchParams();
    for (const [k, v] of f.entries()) if (String(v).trim() && !(k === 'tri' && v === 'recent')) p.set(k, String(v).trim());
    for (const k of ['min', 'max']) if (p.has(k) && Number.isNaN(versCentimes(p.get(k)))) { message('Le prix doit être un nombre, par exemple 150 ou 12,50.', 'erreur'); return; }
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
    titre('Annonce introuvable');
    main.innerHTML = `<div class="vide"><h1>Cette annonce n'est plus disponible</h1><p>Elle a peut-être été vendue ou supprimée.</p><a class="btn" href="/recherche">Voir les autres annonces</a></div>`;
    return;
  }
  titre(a.titre);
  const v = a.profils;
  const proprio = moi && moi.id === a.vendeur_id;
  const enPlus = (a.photos || []).filter(p => p.verif === 'a_payer').length;
  const active = api.estActive(a);
  const photos = (await api.avecAdresses((a.photos || []).filter(p => p.verif !== 'a_payer'))).map(p => p.url).filter(Boolean);
  const favs = await api.mesFavorisIds();
  const fav = favs.has(a.id);
  let i = 0;

  main.innerHTML = `
  <nav class="fil" aria-label="Fil d'Ariane"><a href="/">Accueil</a> › <a href="${lienCategorie(a.categories)}">${esc(a.categories?.nom)}</a> › ${esc(a.titre)}</nav>
  ${a.statut !== 'en_ligne' ? `<p class="carte" style="margin-bottom:16px"><span class="statut statut-${a.statut}">${{ vendue: 'Vendu', retiree: 'Retirée', bloquee: 'Bloquée par la modération', brouillon: 'Brouillon' }[a.statut]}</span> ${a.statut === 'bloquee' ? "Cette annonce n'est plus visible par les autres utilisateurs." : ''}</p>` : ''}
  ${a.statut === 'en_ligne' && VERIF[a.verif] ? `<p class="carte" style="margin-bottom:16px"><span class="statut statut-verif-${a.verif}">${VERIF[a.verif][0]}</span> ${VERIF[a.verif][1]} Pour l'instant, vous seul la voyez.</p>` : ''}
  ${proprio && a.statut === 'en_ligne' && !active ? `<p class="carte" style="margin-bottom:16px"><span class="statut statut-verif-doute">${api.jamaisPubliee(a) ? 'Pas encore publiée' : 'Expirée'}</span> ${api.jamaisPubliee(a) ? "Cette annonce n'est pas encore visible par les autres." : `Cette annonce n'est plus visible depuis le ${jour(a.expire_le)}.`} <a href="/publier">${api.jamaisPubliee(a) ? 'La publier' : 'La renouveler'}</a></p>` : ''}
  ${proprio && enPlus ? `<p class="carte" style="margin-bottom:16px">${enPlus} photo${enPlus > 1 ? 's' : ''} en plus ${enPlus > 1 ? 'attendent' : 'attend'} le pack de photos (${prix(a.categories?.prix_photos)}). Vous seul le${enPlus > 1 ? 's' : ''} voyez dans « Modifier mon annonce ». <a href="/photos-plus/${a.id}">Ajouter ces photos</a></p>` : ''}
  <div class="page-annonce">
    <div>
      ${photos.length ? `<div class="galerie">
        <div class="principale"><img id="photo-principale" src="${esc(photos[0])}" alt="Photo 1 de l'annonce ${esc(a.titre)}"></div>
        ${photos.length > 1 ? `<button class="fleche g" type="button" id="prec" aria-label="Photo précédente">${ICONES.gauche}</button><button class="fleche d" type="button" id="suiv" aria-label="Photo suivante">${ICONES.droite}</button><span class="compteur" id="compteur">1 / ${photos.length}</span>` : ''}
      </div>
      ${photos.length > 1 ? `<div class="miniatures">${photos.map((p, n) => `<button type="button" data-n="${n}" aria-label="Voir la photo ${n + 1}" ${n === 0 ? 'aria-current="true"' : ''}><img src="${esc(p)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}`
      : `<div class="sans-photo">${ICONES.photo}<span>Pas de photo</span></div>`}
      <div class="bloc-titre">
        <h1>${esc(a.titre)}</h1>
        <p class="prix">${prix(a.prix_centimes)}</p>
        <ul class="criteres"><li>${esc(a.ville)}${a.code_postal ? ' ' + esc(a.code_postal) : ''}</li><li>Publiée ${depuis(a.cree_le)}</li><li>${esc(a.categories?.nom)}</li></ul>
      </div>
      <hr style="border:0;border-top:1px solid var(--bord);margin:20px 0">
      <h2>Description</h2>
      <p class="description">${esc(a.description)}</p>
      <hr style="border:0;border-top:1px solid var(--bord);margin:20px 0">
      <p class="petit gris">Annonce n° ${esc(a.id.slice(0, 8))}</p>
    </div>
    <aside class="colonne-vendeur">
      <div class="carte">
        <a class="vendeur" href="/vendeur/${v.id}" style="text-decoration:none">
          <span class="avatar">${initiale(v.pseudo)}</span>
          <span><strong>${esc(v.pseudo)}</strong>${v.pro ? '<span class="badge-pro">Pro</span>' : ''}<br><span class="petit gris">Membre depuis ${moisAnnee(v.cree_le)}</span></span>
        </a>
        ${v.pro ? `<p class="petit gris" style="margin-top:0">Vendeur professionnel${v.siret ? ` · SIRET ${esc(v.siret)}` : ''}</p>` : `<p class="petit gris" style="margin-top:0">Vendeur particulier : le droit de rétractation ne s'applique pas aux ventes entre particuliers.</p>`}
        <div class="actions-annonce">
          ${proprio ? `<a class="btn" href="/modifier/${a.id}">Modifier mon annonce</a>${a.statut === 'en_ligne' && a.verif === 'validee' && active ? `<a class="btn btn-second" href="/booster/${a.id}">Booster mon annonce</a>` : ''}<a class="btn btn-second" href="/mes-annonces">Gérer mes annonces</a>`
          : a.statut === 'en_ligne' ? `<button class="btn" type="button" id="contacter">${ICONES.bulle}<span>Envoyer un message</span></button>
            ${a.telephone ? `<button class="btn btn-second" type="button" id="voir-tel">${ICONES.tel}<span>Voir le numéro</span></button>` : ''}` : ''}
          <button class="btn btn-second" type="button" id="fav" aria-pressed="${fav}">${ICONES.coeur}<span>${fav ? 'Dans vos favoris' : 'Ajouter aux favoris'}</span></button>
          <button class="btn btn-second" type="button" id="partager">${ICONES.partage}<span>Partager</span></button>
        </div>
      </div>
      <div class="carte securite">
        <strong>Pour acheter en toute sécurité</strong>
        <ul><li>Voyez l'objet avant de payer, dans un lieu public si possible.</li><li>N'envoyez jamais d'argent ni de code de carte avant d'avoir vu l'objet.</li><li>Méfiez-vous des prix trop bas et des vendeurs pressés.</li></ul>
      </div>
      ${!proprio ? `<button class="btn-lien petit" type="button" id="signaler">${ICONES.drapeau.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} Signaler cette annonce</button>` : ''}
    </aside>
  </div>
  <dialog id="dlg-signaler">
    <form method="dialog" id="form-signaler">
      <h2>Signaler l'annonce</h2>
      <p class="petit gris">Votre signalement est envoyé à l'équipe de modération. Nous retirons les annonces contraires aux règles de diffusion ou à la loi.</p>
      <div class="champ"><label for="motif">Motif</label>
        <select id="motif" name="motif" required><option value="">Choisissez un motif</option><option>Arnaque ou fraude</option><option>Produit interdit ou illégal</option><option>Contrefaçon</option><option>Contenu choquant ou offensant</option><option>Mauvaise catégorie ou doublon</option><option>Annonce déjà vendue</option><option>Autre</option></select></div>
      <div class="champ"><label for="precision">Précisions (facultatif)</label><textarea id="precision" name="precision" maxlength="1000" style="min-height:90px"></textarea></div>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btn-second" value="annuler" formnovalidate>Annuler</button><button class="btn" value="envoyer">Envoyer le signalement</button></div>
    </form>
  </dialog>`;

  const montrer = n => {
    i = (n + photos.length) % photos.length;
    $('#photo-principale').src = photos[i];
    $('#photo-principale').alt = `Photo ${i + 1} de l'annonce ${a.titre}`;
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
      b.querySelector('span').textContent = n ? 'Dans vos favoris' : 'Ajouter aux favoris';
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  $('#partager').addEventListener('click', async () => {
    const url = `https://${SITE.domaine}/annonce/${a.id}`;
    if (navigator.share) { try { await navigator.share({ title: a.titre, url }); } catch {} }
    else { await navigator.clipboard.writeText(url); message("Lien de l'annonce copié."); }
  });
  $('#signaler')?.addEventListener('click', async () => {
    if (!(await exigerCompte())) return;
    $('#dlg-signaler').showModal();
  });
  $('#form-signaler')?.addEventListener('submit', async e => {
    if (e.submitter?.value !== 'envoyer') return;
    e.preventDefault();
    const f = new FormData(e.target);
    if (!f.get('motif')) { message('Choisissez un motif.', 'erreur'); return; }
    try {
      await api.signaler(a.id, f.get('motif') + (f.get('precision').trim() ? ' — ' + f.get('precision').trim() : ''));
      $('#dlg-signaler').close();
      e.target.reset();
      message('Merci, votre signalement a été envoyé à la modération.');
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  return () => document.removeEventListener('keydown', clavier);
}

// ---------- Déposer / modifier une annonce ----------
export async function deposer(main, { params, aller }) {
  const id = params[0] || null;
  const [cats, profil] = await Promise.all([api.categories(), api.monProfil()]);
  let a = null;
  if (id) {
    a = await api.annonce(id);
    const moi = await api.utilisateur();
    if (!a || a.vendeur_id !== moi.id) { main.innerHTML = `<div class="vide"><h1>Annonce introuvable</h1><a class="btn" href="/mes-annonces">Mes annonces</a></div>`; return; }
    if (a.statut === 'bloquee') { main.innerHTML = `<div class="vide"><h1>Annonce bloquée</h1><p>Cette annonce a été bloquée par la modération et ne peut plus être modifiée. Écrivez-nous depuis la page contact si vous pensez qu'il s'agit d'une erreur.</p><a class="btn" href="/contact">Nous contacter</a></div>`; return; }
  }
  titre(id ? 'Modifier mon annonce' : 'Déposer une annonce');
  // Photos : existantes (déjà en ligne) + nouvelles (pas encore envoyées)
  let photos = (await api.avecAdresses(a?.photos)).map(p => ({ ...p, existante: true }));
  const pro = a ? a.expire_le !== null : Boolean(profil?.pro);
  const [conf, regl] = await Promise.all([api.optionsPayantes().catch(() => ({ actif: false })), pro ? api.reglages().catch(() => null) : null]);
  // Photos permises selon la catégorie : comprises, puis éventuellement 10 de plus avec le pack
  const droit = () => {
    const c = cats.find(x => x.id === Number($('#categorie')?.value || a?.categorie_id));
    const pack = c?.prix_photos || 0;
    const incluses = pro || (c && (pack === 0 || (a?.photos_payees || 0) >= pack)) ? MAX_PHOTOS : PHOTOS_GRATUITES;
    return { c, pack, incluses, max: incluses === MAX_PHOTOS || (conf.actif && (pack || !c)) ? MAX_PHOTOS : incluses };
  };
  const aRetirer = [];

  main.innerHTML = `
  <div class="moyen">
    <h1>${id ? 'Modifier mon annonce' : 'Déposer une annonce'}</h1>
    ${id ? '' : `<section class="carte coller" style="margin-bottom:16px">
      <h2>Votre annonce est déjà sur un autre site ?</h2>
      <p style="margin-top:0">Copiez son texte et collez-le ici : les cases se remplissent toutes seules. Vous vérifiez, vous ajoutez vos photos, c'est tout.</p>
      <div class="champ"><label for="colle">Texte de votre annonce</label>
        <textarea id="colle" rows="4" maxlength="12000" placeholder="Collez ici le titre, le prix et la description"></textarea>
        <span class="aide">Seulement vos propres annonces et vos propres photos.</span></div>
      <button class="btn" type="button" id="remplir">Remplir les cases</button>
      <p id="etat-colle" class="petit" role="status" style="margin:10px 0 0"></p>
    </section>`}
    <form id="form-annonce" novalidate>
      <section class="carte" style="margin-bottom:16px">
        <h2>Ce que vous vendez</h2>
        <div class="champ"><label for="titre">Titre de l'annonce</label>
          <input id="titre" name="titre" type="text" maxlength="100" required value="${esc(a?.titre)}" placeholder="Ex. Vélo de ville 28 pouces, très bon état">
          <span class="aide">Entre 3 et 100 caractères. Soyez précis : marque, modèle, taille.</span></div>
        <div class="champ"><label for="categorie">Catégorie</label>
          <select id="categorie" name="categorie" required><option value="">Choisissez une catégorie</option>${cats.map(c => `<option value="${c.id}" ${a?.categorie_id === c.id ? 'selected' : ''}>${esc(c.nom)}</option>`).join('')}</select>
          ${pro ? `<span class="aide">Dans Services, vous pouvez présenter votre activité et citer l'adresse de votre site. <a href="/regles-de-diffusion" target="_blank">Voir les règles</a></span>` : ''}</div>
        <div id="infos-categorie"></div>
        <div class="champ"><label for="description">Description</label>
          <textarea id="description" name="description" maxlength="4000" required placeholder="État, dimensions, défauts éventuels, raison de la vente, modalités de remise…">${esc(a?.description)}</textarea>
          <span class="aide"><span id="nb-car">0</span> / 4000 caractères</span></div>
        <div class="champ"><label for="prix">Prix en euros</label>
          <input id="prix" name="prix" type="text" inputmode="decimal" value="${a && a.prix_centimes !== null ? (a.prix_centimes / 100).toString().replace('.', ',') : ''}" placeholder="Ex. 150">
          <span class="aide">Mettez 0 pour un don. Laissez vide si le prix est à discuter.</span></div>
      </section>
      <section class="carte" style="margin-bottom:16px">
        <h2>Photos</h2>
        <p class="aide gris" style="margin-top:0"><strong id="regle-photos"></strong> Formats JPG, PNG ou WebP. La première est la photo principale. Chaque photo est vérifiée avant la mise en ligne de l'annonce, et « toutavendre.fr » y est ajouté en petit, en bas à droite.</p>
        <div class="zone-photos" id="zone-photos"></div>
        <p id="photos-en-plus" class="petit" style="margin:10px 0 0" role="status"></p>
        ${(a?.photos || []).filter(p => p.verif === 'refusee').map(p => `<p class="petit" style="color:var(--rouge);margin-bottom:0">Photo refusée : ${esc(p.motif || 'contraire aux règles de diffusion')}. Retirez-la pour que votre annonce soit visible. Si c'est une erreur, <a href="/contact">écrivez-nous</a>.</p>`).slice(0, 1).join('')}
        <input id="fichiers" type="file" accept="image/jpeg,image/png,image/webp" multiple class="cache">
      </section>
      <section class="carte" style="margin-bottom:16px">
        <h2>Où se trouve l'objet ?</h2>
        <div class="champ" style="position:relative"><label for="ville">Ville</label>
          <input id="ville" name="ville" type="text" required autocomplete="off" value="${esc(a?.ville || profil?.ville || '')}" placeholder="Commencez à taper le nom de la ville">
          <div id="suggestions"></div></div>
        <div class="champ"><label for="cp">Code postal</label>
          <input id="cp" name="cp" type="text" inputmode="numeric" maxlength="5" value="${esc(a?.code_postal || '')}" placeholder="Ex. 69003"></div>
      </section>
      <section class="carte" style="margin-bottom:16px">
        <h2>Vos coordonnées</h2>
        <p class="petit gris" style="margin-top:0">Les acheteurs vous écrivent par la messagerie du site. Votre adresse e-mail n'est jamais affichée.</p>
        <div class="champ"><label for="tel">Téléphone (facultatif)</label>
          <input id="tel" name="tel" type="tel" maxlength="20" value="${esc(a?.telephone || '')}" placeholder="Ex. 06 12 34 56 78">
          <span class="aide">S'il est rempli, il est montré aux membres connectés qui cliquent sur « Voir le numéro ».</span></div>
      </section>
      ${pro && !id && regl ? `<p class="carte" style="margin-bottom:16px">${regl.lancement ? '<strong>Publication offerte pendant le lancement du site</strong>, pour 60 jours.' : 'Annonce professionnelle en ligne 60 jours. Le prix dépend de la catégorie, et rien n\'est débité avant votre accord.'} <a href="/tarifs" target="_blank">Voir les tarifs</a></p>` : ''}
      <p class="petit gris">En publiant, vous acceptez les <a href="/cgu" target="_blank">conditions générales d'utilisation</a> et les <a href="/regles-de-diffusion" target="_blank">règles de diffusion</a>.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" type="submit" id="publier">${id ? 'Enregistrer les modifications' : 'Publier mon annonce'}</button>
        <a class="btn btn-second" href="${id ? '/annonce/' + id : '/'}">Annuler</a>
      </div>
      <p id="etat-envoi" class="gris petit" role="status"></p>
    </form>
  </div>`;

  const desc = $('#description');
  const compter = () => { $('#nb-car').textContent = desc.value.length; };
  desc.addEventListener('input', compter); compter();

  const dessinerPhotos = () => {
    const d = droit(), plus = photos.length - d.incluses;
    $('#regle-photos').textContent = pro ? `Jusqu'à ${MAX_PHOTOS} photos comprises.`
      : !d.c ? `${PHOTOS_GRATUITES} photos gratuites, ou ${MAX_PHOTOS} selon la catégorie.`
      : d.incluses === MAX_PHOTOS ? `Jusqu'à ${MAX_PHOTOS} photos${d.pack ? ' (pack payé).' : ' gratuites dans cette catégorie.'}`
      : `${PHOTOS_GRATUITES} photos gratuites.${conf.actif ? ` Jusqu'à 10 de plus pour ${prix(d.pack)}.` : ''}`;
    $('#photos-en-plus').textContent = d.c && plus > 0 ? (d.max > d.incluses
      ? `${plus} photo${plus > 1 ? 's' : ''} en plus : pack à ${prix(d.pack)}, à payer après l'envoi. Sans paiement, seules les ${d.incluses} premières sont publiées.`
      : `Cette catégorie accepte ${d.max} photos : retirez-en ${photos.length - d.max}.`) : '';
    $('#zone-photos').innerHTML = photos.map((p, n) => `<div class="ph"><img src="${esc(p.url)}" alt="Photo ${n + 1}">
      ${p.verif === 'refusee' ? `<span class="tag-refus" title="${esc(p.motif || '')}">Refusée</span>` : p.verif === 'doute' ? '<span class="tag-refus tag-doute">À valider</span>' : d.c && n >= d.incluses ? '<span class="tag-refus tag-doute">En plus</span>' : ''}
      ${n === 0 ? '<span class="principale-tag">Principale</span>' : `<button type="button" class="monter" data-monter="${n}">Mettre en premier</button>`}
      <button type="button" class="retirer" data-retirer="${n}" aria-label="Retirer la photo ${n + 1}">✕</button></div>`).join('')
      + (photos.length < d.max ? `<label class="ajout-photo" for="fichiers">${ICONES.photo}<span>Ajouter des photos</span></label>` : '');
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
  $('#categorie').addEventListener('change', dessinerPhotos);
  const slugChoisi = () => cats.find(x => x.id === Number($('#categorie').value))?.slug;
  // À la modification, ces lignes sont déjà dans la description : on ne les redemande pas.
  const dessinerInfos = () => { $('#infos-categorie').innerHTML = a ? '' : infosCategorieHtml(slugChoisi()); };
  $('#categorie').addEventListener('change', dessinerInfos); dessinerInfos();
  $('#fichiers').addEventListener('change', e => {
    const maxPhotos = droit().max, place = Math.max(0, maxPhotos - photos.length);
    const choisis = [...e.target.files];
    for (const f of choisis.slice(0, place)) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { message(`« ${f.name} » n'est pas une photo JPG, PNG ou WebP.`, 'erreur'); continue; }
      if (f.size > 20 * 1024 * 1024) { message(`« ${f.name} » est trop lourde (plus de 20 Mo).`, 'erreur'); continue; }
      photos.push({ fichier: f, url: URL.createObjectURL(f), existante: false });
    }
    if (choisis.length > place) message(`${maxPhotos} photos maximum : ${choisis.length - place} photo(s) non ajoutée(s).`, 'erreur');
    e.target.value = '';
    dessinerPhotos();
  });

  // Suggestions de communes (service public geo.api.gouv.fr)
  let minuteur;
  const villeInput = $('#ville');
  villeInput.addEventListener('input', () => {
    clearTimeout(minuteur);
    const t = villeInput.value.trim();
    if (t.length < 2) { $('#suggestions').innerHTML = ''; return; }
    minuteur = setTimeout(async () => {
      try {
        const champ = /^\d+$/.test(t) ? 'codePostal' : 'nom';
        if (champ === 'codePostal' && t.length < 5) return;
        const r = await fetch(`https://geo.api.gouv.fr/communes?${champ}=${encodeURIComponent(t)}&fields=nom,codesPostaux&boost=population&limit=6`);
        const liste = await r.json();
        $('#suggestions').innerHTML = liste.length ? `<div class="suggestions">${liste.flatMap(c => c.codesPostaux.slice(0, 2).map(cp => `<button type="button" data-ville="${esc(c.nom)}" data-cp="${cp}">${esc(c.nom)} (${cp})</button>`)).join('')}</div>` : '';
        $$('#suggestions button').forEach(b => b.addEventListener('click', () => {
          villeInput.value = b.dataset.ville; $('#cp').value = b.dataset.cp; $('#suggestions').innerHTML = '';
        }));
      } catch { /* sans suggestions, la saisie libre reste possible */ }
    }, 250);
  });

  // Annonce déjà publiée ailleurs : son auteur colle le texte, les cases se remplissent
  $('#remplir')?.addEventListener('click', async e => {
    const btn = e.currentTarget, etat = $('#etat-colle'), texte = $('#colle').value.trim();
    if (texte.length < 15) { message("Collez d'abord le texte de votre annonce.", 'erreur'); $('#colle').focus(); return; }
    const deja = $('#titre').value.trim() || desc.value.trim();
    if (deja && !confirm('Remplacer ce que vous avez déjà écrit dans les cases ?')) return;
    boutonOccupe(btn, true, 'Lecture du texte…');
    etat.textContent = '';
    try {
      const { champs: c, partiel } = await api.remplirAnnonce(texte);
      if (!btn.isConnected) return;
      const vus = [];
      const mettre = (sel, v, nom) => { if (v === null || v === undefined || v === '') { vus.push(nom); return; } $(sel).value = v; };
      mettre('#titre', c.titre, 'le titre');
      mettre('#categorie', cats.some(x => x.id === c.categorie) ? String(c.categorie) : null, 'la catégorie');
      mettre('#description', c.description, 'la description');
      mettre('#prix', c.prix === null ? null : String(c.prix).replace('.', ','), 'le prix');
      if (c.ville) { $('#ville').value = c.ville; $('#cp').value = c.code_postal || ''; if (!c.code_postal) $('#ville').dispatchEvent(new Event('input')); }
      if (!$('#ville').value.trim()) vus.push('la ville');
      compter(); dessinerPhotos();
      const liste = vus.length > 1 ? vus.slice(0, -1).join(', ') + ' et ' + vus.at(-1) : vus[0];
      etat.textContent = partiel ? 'Le texte est dans la description. Complétez les autres cases vous-même.'
        : `C'est rempli. ${vus.length ? `Il manque ${liste}. ` : ''}Vérifiez les cases, puis ajoutez vos photos.`;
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
      ville: f.get('ville').trim(),
      code_postal: f.get('cp').trim() || null,
      telephone: f.get('tel').trim() || null,
    };
    const erreurs = [];
    if (champs.titre.length < 3) erreurs.push('Le titre doit contenir au moins 3 caractères.');
    if (!champs.categorie_id) erreurs.push('Choisissez une catégorie.');
    if (champs.description.length < 10) erreurs.push('La description doit contenir au moins 10 caractères.');
    if (Number.isNaN(champs.prix_centimes)) erreurs.push('Le prix doit être un nombre, par exemple 150 ou 12,50.');
    if (!champs.ville) erreurs.push('Indiquez la ville.');
    if (!a && !cree) {
      const infos = lireInfosCategorie(slugChoisi(), n => f.get(n));
      if (infos.erreur) erreurs.push(infos.erreur);
      else if (infos.texte) champs.description = `${infos.texte}\n\n${champs.description}`.slice(0, 4000);
    }
    if (champs.code_postal && !/^\d{5}$/.test(champs.code_postal)) erreurs.push('Le code postal doit contenir 5 chiffres.');
    if (photos.length > droit().max) erreurs.push(`Cette catégorie accepte ${droit().max} photos. Retirez-en ${photos.length - droit().max}.`);
    if (erreurs.length) { message(erreurs[0], 'erreur'); return; }

    const btn = $('#publier');
    const etat = $('#etat-envoi');
    boutonOccupe(btn, true, 'Envoi en cours…');
    let enreg = null;
    try {
      while (aRetirer.length) { await api.retirerPhoto(aRetirer[0]); aRetirer.shift(); }
      enreg = await api.enregistrerAnnonce(champs, id || cree);
      cree = enreg.id; // si l'envoi d'une photo échoue, un nouvel essai ne crée pas une deuxième annonce
      const nouvelles = photos.filter(p => !p.existante);
      let n = 0;
      for (const [ordre, p] of photos.entries()) {
        if (p.existante) continue;
        n++; etat.textContent = `Envoi de la photo ${n} sur ${nouvelles.length}…`;
        const blob = await reduirePhoto(p.fichier);
        const ph = await api.ajouterPhoto(enreg.id, blob, ordre);
        Object.assign(p, ph, { existante: true });
      }
      await api.reordonnerPhotos(photos);
      etat.textContent = 'Vérification des photos…';
      // Si la vérification est indisponible, l'annonce reste cachée et sera revérifiée depuis « Mes annonces »
      const v = await api.verifierPhotos(enreg.id).catch(err => { console.error(err); return { etat: 'attente' }; });
      // Nouvelle annonce de professionnel : on la publie (une annonce expirée se renouvelle depuis « Mes annonces »)
      const etatPro = pro && (!a || (a.statut === 'en_ligne' && !api.estActive(a) && api.jamaisPubliee(a))) ? await api.mettreEnLigne(enreg.id) : 'gratuite';
      if (v.etat === 'refusee') { messageVerif(v.etat); aller('/modifier/' + enreg.id); return; }
      if (etatPro === 'a_payer' || etatPro === 'forfait_plein') { message('Annonce enregistrée. Il reste à la publier.'); aller('/publier'); return; }
      const reste = pro ? 0 : ((await api.annonce(enreg.id))?.photos || []).filter(p => p.verif === 'a_payer').length;
      if (id && v.etat === 'validee') message('Annonce modifiée.'); else messageVerif(v.etat);
      aller(reste ? '/photos-plus/' + enreg.id : '/annonce/' + enreg.id);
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
  titre('Se connecter');
  if (await api.utilisateur()) return aller(retourVers(query, '/profil'), true);
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Bonjour !</h1>
    <p class="gris">Connectez-vous pour déposer une annonce, écrire aux vendeurs et retrouver vos favoris.</p>
    <form id="form-connexion">
      <div class="champ"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" required autocomplete="email"></div>
      <div class="champ"><label for="mdp">Mot de passe</label><input id="mdp" name="mdp" type="password" required autocomplete="current-password"></div>
      <button class="btn" type="submit" style="width:100%">Se connecter</button>
    </form>
    <p class="petit"><a href="/mot-de-passe-oublie">Mot de passe oublié ?</a></p>
    <hr style="border:0;border-top:1px solid var(--bord);margin:18px 0">
    <p style="margin:0">Pas encore de compte ? <a href="/inscription${query.get('retour') ? '?retour=' + encodeURIComponent(query.get('retour')) : ''}">Créer un compte</a></p>
  </div>`;
  $('#form-connexion').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector('button');
    boutonOccupe(btn, true, 'Connexion…');
    try {
      await api.connecter(f.get('email').trim(), f.get('mdp'));
      message('Vous êtes connecté.');
      aller(retourVers(query, '/'), true);
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function inscription(main, { query, aller }) {
  titre('Créer un compte');
  if (await api.utilisateur()) return aller(retourVers(query, '/profil'), true);
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Créer un compte</h1>
    <form id="form-inscription" novalidate>
      <fieldset class="champ" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;margin-bottom:6px">Vous êtes</legend>
        <div class="choix">
          <label><input type="radio" name="pro" value="non" checked><span>Un particulier</span></label>
          <label><input type="radio" name="pro" value="oui"><span>Un professionnel</span></label>
        </div>
      </fieldset>
      <div class="champ" id="bloc-siret" hidden><label for="siret">SIRET (14 chiffres)</label><input id="siret" name="siret" type="text" inputmode="numeric" maxlength="17" autocomplete="off"><span class="aide">Il est affiché sur vos annonces, comme la loi le demande. Vous pourrez publier plusieurs annonces à la fois depuis un fichier Excel.</span></div>
      <div class="champ"><label for="pseudo">Nom affiché sur vos annonces</label><input id="pseudo" name="pseudo" type="text" required minlength="2" maxlength="40" autocomplete="nickname"><span class="aide" id="aide-pseudo">Par exemple votre prénom. Il est visible par les autres membres.</span></div>
      <div class="champ"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" required autocomplete="email"><span class="aide">Elle n'est jamais affichée sur le site.</span></div>
      <div class="champ"><label for="mdp">Mot de passe</label><input id="mdp" name="mdp" type="password" required minlength="8" autocomplete="new-password"><span class="aide">8 caractères minimum.</span></div>
      <div class="champ"><label for="ville">Ville (facultatif)</label><input id="ville" name="ville" type="text" maxlength="80" autocomplete="address-level2"></div>
      <label class="petit" style="display:flex;gap:8px;align-items:flex-start;margin-bottom:16px"><input type="checkbox" name="cgu" required style="margin-top:4px"> <span>J'accepte les <a href="/cgu" target="_blank">conditions générales d'utilisation</a> et j'ai lu la page <a href="/confidentialite" target="_blank">données personnelles</a>.</span></label>
      <button class="btn" type="submit" style="width:100%">Créer mon compte</button>
    </form>
    <p style="margin:16px 0 0">Déjà un compte ? <a href="/connexion">Se connecter</a></p>
  </div>`;
  const majPro = () => {
    const pro = $('[name=pro]:checked').value === 'oui';
    $('#bloc-siret').hidden = !pro;
    $('#aide-pseudo').textContent = pro ? 'Le nom de votre entreprise ou de votre magasin.' : 'Par exemple votre prénom. Il est visible par les autres membres.';
  };
  if (query.get('pro')) { $('[name=pro][value=oui]').checked = true; majPro(); }
  $$('[name=pro]').forEach(x => x.addEventListener('change', majPro));
  $('#form-inscription').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const pseudo = f.get('pseudo').trim(), email = f.get('email').trim(), mdp = f.get('mdp');
    if (pseudo.length < 2) return message('Le nom affiché doit contenir au moins 2 caractères.', 'erreur');
    if (!/^\S+@\S+\.\S+$/.test(email)) return message("L'adresse e-mail n'est pas valide.", 'erreur');
    if (mdp.length < 8) return message('Le mot de passe doit contenir au moins 8 caractères.', 'erreur');
    const pro = f.get('pro') === 'oui', siret = (f.get('siret') || '').replace(/\s/g, '');
    if (pro && !siretValide(siret)) return message("Ce SIRET n'est pas valide. Il compte 14 chiffres et figure sur votre Kbis ou vos factures.", 'erreur');
    if (!f.get('cgu')) return message("Cochez la case pour accepter les conditions d'utilisation.", 'erreur');
    const btn = e.target.querySelector('button');
    boutonOccupe(btn, true, 'Création du compte…');
    try {
      const r = await api.inscrire({ email, motDePasse: mdp, pseudo, ville: f.get('ville').trim(), pro, siret: pro ? siret : null });
      if (r.confirmer) {
        main.innerHTML = `<div class="etroit carte"><h1>Vérifiez votre boîte mail</h1><p>Nous avons envoyé un lien à <strong>${esc(email)}</strong>. Cliquez dessus pour activer votre compte, puis connectez-vous.</p><a class="btn" href="/connexion">Se connecter</a></div>`;
        return;
      }
      message('Votre compte est créé. Bienvenue !');
      aller(retourVers(query, '/'), true);
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function motDePasseOublie(main) {
  titre('Mot de passe oublié');
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Mot de passe oublié</h1>
    <p class="gris">Indiquez l'adresse e-mail de votre compte. Vous recevrez un lien pour choisir un nouveau mot de passe.</p>
    <form id="form-oubli">
      <div class="champ"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" required autocomplete="email"></div>
      <button class="btn" type="submit" style="width:100%">Recevoir le lien</button>
    </form>
    <p class="petit"><a href="/connexion">Retour à la connexion</a></p>
  </div>`;
  $('#form-oubli').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    boutonOccupe(btn, true, 'Envoi…');
    try {
      await api.motDePasseOublie(new FormData(e.target).get('email').trim());
      main.querySelector('.carte').innerHTML = `<h1>E-mail envoyé</h1><p>Si un compte existe avec cette adresse, vous allez recevoir un lien. Pensez à regarder dans les courriers indésirables.</p><a class="btn" href="/connexion">Retour à la connexion</a>`;
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function nouveauMotDePasse(main, { aller }) {
  titre('Nouveau mot de passe');
  main.innerHTML = `
  <div class="etroit carte">
    <h1>Choisir un nouveau mot de passe</h1>
    <form id="form-nouveau">
      <div class="champ"><label for="mdp">Nouveau mot de passe</label><input id="mdp" name="mdp" type="password" required minlength="8" autocomplete="new-password"><span class="aide">8 caractères minimum.</span></div>
      <button class="btn" type="submit" style="width:100%">Enregistrer</button>
    </form>
  </div>`;
  $('#form-nouveau').addEventListener('submit', async e => {
    e.preventDefault();
    const mdp = new FormData(e.target).get('mdp');
    if (mdp.length < 8) return message('Le mot de passe doit contenir au moins 8 caractères.', 'erreur');
    if (!(await api.utilisateur())) return message('Le lien a expiré. Demandez un nouveau lien depuis « Mot de passe oublié ».', 'erreur');
    try { await api.changerMotDePasse(mdp); message('Mot de passe modifié.'); aller('/profil', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  });
}

// ---------- Mon compte ----------
export async function profil(main, { aller }) {
  titre('Mon compte');
  const [p, u, admin, forfait, factures] = await Promise.all([api.monProfil(), api.utilisateur(), api.estAdmin(), api.monForfait().catch(() => null), api.mesFactures().catch(() => [])]);
  main.innerHTML = `
  <div class="moyen">
    <h1>Mon compte</h1>
    <div class="carte" style="margin-bottom:16px">
      <div class="vendeur"><span class="avatar">${initiale(p?.pseudo)}</span><span><strong>${esc(p?.pseudo)}</strong><br><span class="petit gris">${esc(u.email)}</span></span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-second" href="/mes-annonces">Mes annonces</a>
        <a class="btn btn-second" href="/messages">Mes messages</a>
        <a class="btn btn-second" href="/favoris">Mes favoris</a>
        ${p ? `<a class="btn btn-second" href="/vendeur/${p.id}">Voir ma page vendeur</a>` : ''}
        ${p?.pro ? '<a class="btn btn-second" href="/importer">Importer des annonces</a>' : ''}
        ${admin ? '<a class="btn" href="/moderation">Modération</a>' : ''}
      </div>
    </div>
    <form class="carte" id="form-profil" style="margin-bottom:16px" novalidate>
      <h2>Mes informations</h2>
      <div class="champ"><label for="pseudo">Nom affiché</label><input id="pseudo" name="pseudo" type="text" required minlength="2" maxlength="40" value="${esc(p?.pseudo)}"></div>
      <div class="champ"><label for="ville">Ville</label><input id="ville" name="ville" type="text" maxlength="80" value="${esc(p?.ville || '')}"></div>
      <fieldset class="champ" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;margin-bottom:6px">Je vends en tant que</legend>
        <div class="choix">
          <label><input type="radio" name="pro" value="non" ${!p?.pro ? 'checked' : ''}><span>Particulier</span></label>
          <label><input type="radio" name="pro" value="oui" ${p?.pro ? 'checked' : ''}><span>Professionnel</span></label>
        </div>
        <span class="aide">Un professionnel doit l'indiquer : c'est une obligation légale. Son SIRET est alors affiché sur ses annonces.</span>
      </fieldset>
      <div class="champ" id="bloc-siret" ${p?.pro ? '' : 'hidden'}><label for="siret">SIRET (14 chiffres)</label><input id="siret" name="siret" type="text" inputmode="numeric" maxlength="17" value="${esc(p?.siret || '')}"></div>
      <button class="btn" type="submit">Enregistrer</button>
    </form>
    ${forfait || factures.length || p?.pro ? `<div class="carte" style="margin-bottom:16px">
      <h2>${p?.pro ? 'Forfait et factures' : 'Factures'}</h2>
      ${forfait ? `<p style="margin-top:0"><strong>Forfait Pro ${forfait.arret_prevu ? 'arrêté' : 'actif'}</strong><br><span class="gris">${forfait.arret_prevu ? `Il reste valable jusqu'au ${jour(forfait.fin)}. Ensuite, vos annonces ne seront plus visibles.` : forfait.statut === 'impaye' ? 'Le dernier paiement a été refusé. Une nouvelle tentative aura lieu ces prochains jours.' : 'Renouvelé chaque mois. Vous pouvez l\'arrêter à tout moment : il reste valable jusqu\'à la fin du mois payé.'}</span></p>
        <button class="btn btn-second" type="button" id="action-forfait" data-action="${forfait.arret_prevu ? 'reprendre' : 'arreter'}">${forfait.arret_prevu ? 'Garder mon forfait' : 'Arrêter mon forfait'}</button>`
      : p?.pro ? '<p class="gris" style="margin-top:0">Pas de forfait en cours. <a href="/tarifs">Voir les tarifs</a></p>' : ''}
      ${factures.length ? `<ul class="liste-factures">${factures.map(x => `<li><a href="/facture/${x.id}">${esc(x.facture_no)}</a><span class="gris petit">${jour(x.applique_le)}</span><strong>${prix(x.montant_centimes)}</strong></li>`).join('')}</ul><p class="petit gris" style="margin-bottom:0"><a href="/retractation">Renoncer au contrat ici</a> (achat de moins de 14 jours, à titre personnel)</p>` : ''}
    </div>` : ''}
    <div class="carte">
      <h2>Sécurité</h2>
      <p class="gris" style="margin-top:0">Pour changer de mot de passe, nous vous envoyons un lien par e-mail.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-second" type="button" id="changer-mdp">Changer mon mot de passe</button>
        <button class="btn btn-danger" type="button" id="deconnexion">Se déconnecter</button>
      </div>
      <p class="petit gris" style="margin-bottom:0">Pour supprimer votre compte et vos données, écrivez-nous depuis la <a href="/contact">page contact</a>.</p>
    </div>
  </div>`;
  $$('[name=pro]').forEach(r => r.addEventListener('change', () => { $('#bloc-siret').hidden = $('[name=pro]:checked').value !== 'oui'; }));
  $('#form-profil').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const pro = f.get('pro') === 'oui';
    const siret = (f.get('siret') || '').replace(/\s/g, '');
    const pseudo = f.get('pseudo').trim();
    if (pseudo.length < 2) return message('Le nom affiché doit contenir au moins 2 caractères.', 'erreur');
    if (pro && !siretValide(siret)) return message("Ce SIRET n'est pas valide. Il compte 14 chiffres et figure sur votre Kbis ou vos factures.", 'erreur');
    try {
      await api.majProfil({ pseudo, ville: f.get('ville').trim() || null, pro, siret: pro ? siret : null });
      message('Informations enregistrées.');
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  $('#action-forfait')?.addEventListener('click', async e => {
    const b = e.currentTarget, action = b.dataset.action;
    if (action === 'arreter' && !confirm("Arrêter votre forfait ? Vous ne serez plus débité. Vos annonces restent en ligne jusqu'à la fin du mois déjà payé.")) return;
    boutonOccupe(b, true);
    try { await api.actionForfait(action); message(action === 'arreter' ? 'Forfait arrêté. Vous ne serez plus débité.' : 'Votre forfait continue.'); aller('/profil', true); }
    catch (err) { message(err.message, 'erreur'); boutonOccupe(b, false); }
  });
  $('#changer-mdp').addEventListener('click', async () => {
    try { await api.motDePasseOublie(u.email); message(`Lien envoyé à ${u.email}.`); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  });
  $('#deconnexion').addEventListener('click', async () => { await api.deconnecter(); message('Vous êtes déconnecté.'); aller('/', true); });
}

// ---------- Mes annonces ----------
export async function mesAnnonces(main, { aller }) {
  titre('Mes annonces');
  // Paiements commencés mais pas encore vérifiés (fenêtre fermée trop tôt) : on les vérifie
  try { for (const sid of await api.paiementsEnAttente()) await api.verifierPaiement(sid).catch(() => {}); } catch {}
  let [liste, monProfil] = await Promise.all([api.mesAnnonces(), api.monProfil()]);
  // Vérification de photos interrompue (fenêtre fermée, coupure) : on la relance
  const enAttente = liste.filter(a => a.verif === 'attente').slice(0, 10);
  if (enAttente.length) {
    await Promise.all(enAttente.map(a => api.verifierPhotos(a.id).catch(() => {})));
    liste = await api.mesAnnonces();
  }
  const LIB = { en_ligne: 'En ligne', vendue: 'Vendu', retiree: 'Retirée', bloquee: 'Bloquée', brouillon: 'Brouillon' };
  main.innerHTML = `
  <div class="titre-section"><h1>Mes annonces</h1><span style="display:flex;gap:8px;flex-wrap:wrap">${monProfil?.pro ? '<a class="btn btn-second" href="/importer">Importer depuis Excel</a>' : ''}<a class="btn" href="/deposer">${ICONES.plus}<span>Déposer une annonce</span></a></span></div>
  ${liste.length ? `<div class="liste-lignes">${liste.map(a => {
    const img = api.premierePhoto(a);
    return `<div class="ligne">
      <a class="image" href="/annonce/${a.id}">${img ? `<img src="${esc(img)}" alt="">` : (a.photos?.length ? 'Photo en vérification' : 'Pas de photo')}</a>
      <div><a href="/annonce/${a.id}" style="font-weight:600;text-decoration:none">${esc(a.titre)}</a><br>
        <span>${prix(a.prix_centimes)}</span> · ${etiquetteStatut(a, LIB)}<br>
        <span class="petit gris">${a.statut === 'en_ligne' && VERIF[a.verif] ? VERIF[a.verif][1] : a.statut === 'en_ligne' && !api.estActive(a) ? (api.jamaisPubliee(a) ? 'Elle sera visible après sa publication.' : 'En ligne jusqu\'au ' + jour(a.expire_le) + '.') : 'Publiée ' + depuis(a.cree_le) + (a.expire_le && a.statut === 'en_ligne' ? ` · en ligne jusqu'au ${jour(a.expire_le)}` : '')}</span></div>
      <div class="boutons">
        ${a.statut !== 'bloquee' ? `<a class="btn btn-second" href="/modifier/${a.id}">Modifier</a>` : ''}
        ${a.statut === 'en_ligne' ? `${!api.estActive(a) || api.bientotFinie(a) ? `<a class="btn" href="/publier">${api.jamaisPubliee(a) ? 'Publier' : 'Renouveler'}</a>` : ''}${api.estActive(a) && a.verif === 'validee' ? `<a class="btn btn-second" href="/booster/${a.id}">Booster</a>` : ''}<button class="btn btn-second" data-statut="vendue" data-id="${a.id}">Marquer vendu</button><button class="btn btn-second" data-statut="retiree" data-id="${a.id}">Retirer</button>` : ''}
        ${a.statut === 'vendue' || a.statut === 'retiree' ? `<button class="btn btn-second" data-statut="en_ligne" data-id="${a.id}">Remettre en ligne</button>` : ''}
        <button class="btn btn-danger" data-suppr="${a.id}">Supprimer</button>
      </div>
    </div>`;
  }).join('')}</div>` : `<div class="vide carte"><p>Vous n'avez pas encore d'annonce.</p><a class="btn" href="/deposer">Déposer ma première annonce</a></div>`}`;
  $$('[data-statut]').forEach(b => b.addEventListener('click', async () => {
    try { await api.changerStatut(b.dataset.id, b.dataset.statut); message('Annonce mise à jour.'); aller('/mes-annonces', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
  $$('[data-suppr]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Supprimer définitivement cette annonce et ses photos ?')) return;
    try { await api.supprimerAnnonce(b.dataset.suppr); message('Annonce supprimée.'); aller('/mes-annonces', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
}

// ---------- Favoris ----------
export async function favoris(main, { aller }) {
  titre('Mes favoris');
  const liste = await api.mesFavoris();
  const favs = new Set(liste.map(a => a.id));
  main.innerHTML = `<h1>Mes favoris</h1>
  ${liste.length ? grille(liste, favs) : `<div class="vide carte"><p>Vous n'avez pas encore de favori. Touchez le cœur sur une annonce pour la retrouver ici.</p><a class="btn" href="/recherche">Parcourir les annonces</a></div>`}`;
  brancherFavoris(main, aller);
}

// ---------- Messagerie ----------
export async function messagerie(main, { params, aller }) {
  titre('Mes messages');
  const moi = await api.utilisateur();
  const convs = await api.mesConversations();
  const actuelle = params[0] || null;
  const autre = c => (moi.id === c.acheteur_id ? c.annonces.profils?.pseudo : c.profils?.pseudo) || 'Membre';

  main.innerHTML = `
  <h1>Mes messages</h1>
  <div class="messagerie ${actuelle ? 'avec-fil' : ''}">
    <div class="liste-conv">
      ${convs.length ? convs.map(c => {
        const img = api.premierePhoto(c.annonces);
        const nonLu = c.messages.some(m => !m.lu && m.auteur_id !== moi.id);
        return `<a href="/messages/${c.id}" class="${nonLu ? 'non-lu' : ''}" ${c.id === actuelle ? 'aria-current="page"' : ''}>
          <span class="mini">${img ? `<img src="${esc(img)}" alt="">` : ''}</span>
          <span style="min-width:0"><strong>${esc(autre(c))}</strong><br><span class="petit">${esc(c.annonces.titre)}</span>
          <span class="apercu" style="display:block">${c.dernier ? (c.dernier.auteur_id === moi.id ? 'Vous : ' : '') + esc(c.dernier.texte) : 'Pas encore de message'}</span></span></a>`;
      }).join('') : `<div class="vide"><p>Aucune conversation. Pour écrire à un vendeur, ouvrez une annonce et touchez « Envoyer un message ».</p></div>`}
    </div>
    <div class="fil-conv" id="fil-conv">${actuelle ? '<p class="chargement">Chargement…</p>' : '<div class="vide" style="margin:auto"><p>Choisissez une conversation.</p></div>'}</div>
  </div>`;
  if (!actuelle) return;

  const c = await api.conversation(actuelle);
  if (!c || !c.annonces) { $('#fil-conv').innerHTML = '<div class="vide" style="margin:auto"><p>Conversation introuvable.</p></div>'; return; }
  const img = api.premierePhoto(c.annonces);
  const interlocuteur = moi.id === c.acheteur_id ? c.annonces.profils?.pseudo : c.profils?.pseudo;
  $('#fil-conv').innerHTML = `
    <div class="tete">
      <a href="/messages" class="btn btn-second" style="padding:6px 10px;min-height:36px" aria-label="Retour aux conversations">${ICONES.gauche}</a>
      <span class="mini" style="width:56px;height:42px;border-radius:6px;overflow:hidden;background:#eceef0;flex:none">${img ? `<img src="${esc(img)}" alt="" style="width:100%;height:100%;object-fit:cover">` : ''}</span>
      <span style="min-width:0"><strong>${esc(interlocuteur || 'Membre')}</strong><br><a class="petit" href="/annonce/${c.annonces.id}">${esc(c.annonces.titre)} · ${prix(c.annonces.prix_centimes)}</a></span>
    </div>
    <div class="bulles" id="bulles" aria-live="polite"></div>
    <form id="form-msg">
      <label class="cache" for="texte">Votre message</label>
      <textarea id="texte" name="texte" maxlength="2000" placeholder="Écrivez votre message" required></textarea>
      <button class="btn" type="submit">Envoyer</button>
    </form>`;

  let dernierNb = -1;
  const charger = async () => {
    const msgs = await api.messagesDe(actuelle);
    if (msgs.length === dernierNb) return;
    dernierNb = msgs.length;
    const zone = $('#bulles');
    if (!zone) return;
    zone.innerHTML = msgs.length ? msgs.map(m => `<div class="bulle ${m.auteur_id === moi.id ? 'moi' : ''}">${esc(m.texte)}<span class="heure">${depuis(m.cree_le)}${m.auteur_id === moi.id && m.lu ? ' · lu' : ''}</span></div>`).join('')
      : `<p class="gris petit" style="text-align:center">Présentez-vous et posez vos questions sur l'annonce. Ne communiquez jamais vos codes bancaires.</p>`;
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
  if (!v) { main.innerHTML = `<div class="vide"><h1>Membre introuvable</h1><a class="btn" href="/">Accueil</a></div>`; return; }
  titre(`Annonces de ${v.pseudo}`);
  main.innerHTML = `
  <div class="carte" style="margin-bottom:20px">
    <div class="vendeur" style="margin:0"><span class="avatar">${initiale(v.pseudo)}</span>
    <span><strong style="font-size:1.2rem">${esc(v.pseudo)}</strong>${v.pro ? '<span class="badge-pro">Pro</span>' : ''}<br>
    <span class="petit gris">${v.ville ? esc(v.ville) + ' · ' : ''}Membre depuis ${moisAnnee(v.cree_le)}${v.pro && v.siret ? ' · SIRET ' + esc(v.siret) : ''}</span></span></div>
  </div>
  <h2>${liste.length} annonce${liste.length > 1 ? 's' : ''} en ligne</h2>
  ${liste.length ? grille(liste, favs) : '<div class="vide carte"><p>Aucune annonce en ligne pour le moment.</p></div>'}`;
  brancherFavoris(main, aller);
}

// ---------- Contact ----------
export async function contact(main) {
  titre('Nous contacter');
  const u = await api.utilisateur();
  main.innerHTML = `
  <div class="moyen carte">
    <h1>Nous contacter</h1>
    <p class="gris">Une question, un problème avec une annonce ou une demande sur vos données ? Écrivez-nous. Pour signaler une annonce précise, utilisez plutôt le lien « Signaler cette annonce » en bas de l'annonce.</p>
    <form id="form-contact" novalidate>
      <div class="champ"><label for="nom">Votre nom</label><input id="nom" name="nom" type="text" maxlength="100" required></div>
      <div class="champ"><label for="email">Votre adresse e-mail</label><input id="email" name="email" type="email" maxlength="200" required value="${esc(u?.email || '')}"><span class="aide">Pour pouvoir vous répondre.</span></div>
      <div class="champ"><label for="msg">Votre message</label><textarea id="msg" name="msg" maxlength="4000" required></textarea></div>
      <button class="btn" type="submit">Envoyer</button>
    </form>
  </div>`;
  $('#form-contact').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const d = { nom: f.get('nom').trim(), email: f.get('email').trim(), message: f.get('msg').trim() };
    if (!d.nom || !/^\S+@\S+\.\S+$/.test(d.email) || !d.message) return message('Remplissez votre nom, une adresse e-mail valide et votre message.', 'erreur');
    try {
      await api.envoyerContact(d);
      main.querySelector('.carte').innerHTML = '<h1>Message envoyé</h1><p>Merci. Nous vous répondrons par e-mail.</p><a class="btn" href="/">Retour à l\'accueil</a>';
    } catch (err) { message(erreurLisible(err), 'erreur'); }
  });
}

// ---------- Rétractation : remplir, relire, confirmer ----------
export async function retractation(main) {
  titre('Renoncer au contrat');
  const u = await api.utilisateur();
  main.innerHTML = `
  <div class="moyen carte">
    <h1>Renoncer au contrat</h1>
    <p class="gris">Vous avez acheté une option ou des photos supplémentaires à titre personnel, il y a 14 jours ou moins ? Vous pouvez vous rétracter ici, sans frais et sans donner de motif. L'accusé de réception arrive par e-mail.</p>
    <form id="form-retractation" novalidate>
      <div class="champ"><label for="nom">Prénom et nom</label><input id="nom" name="nom" type="text" autocomplete="name" maxlength="100" required></div>
      <div class="champ"><label for="email">Adresse e-mail de votre compte</label><input id="email" name="email" type="email" autocomplete="email" maxlength="200" required value="${esc(u?.email || '')}"></div>
      <div class="champ"><label for="service">Service concerné</label><select id="service" name="service"><option value="options">Option de visibilité (remontée, urgent, à la une)</option><option value="photos">Photos supplémentaires</option><option value="autre">Autre service payant</option></select></div>
      <div class="champ"><label for="achat">Date d'achat (facultatif)</label><input id="achat" name="achat" type="date" min="2026-01-01" max="${new Date().toISOString().slice(0, 10)}"></div>
      <p>« Je vous notifie ma rétractation du contrat portant sur un service payant de toutavendre.fr. »</p>
      <p id="relire" role="status" hidden><strong>Relisez vos informations, puis confirmez.</strong></p>
      <div class="boutons" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit" id="suite">Continuer</button><button class="btn" type="button" id="confirmer" hidden>Confirmer la rétractation</button><button class="btn btn-second" type="button" id="modifier" hidden>Modifier</button></div>
    </form>
    <p class="petit gris" style="margin-bottom:0">Le droit de rétractation est expliqué dans les <a href="/cgu">conditions générales</a>, article 6.</p>
  </div>`;
  const f = $('#form-retractation'), lire = () => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v.trim()]));
  let relu = null;
  const relecture = oui => { ['#nom', '#email', '#achat'].forEach(s => { $(s).readOnly = oui; }); $('#service').disabled = oui; $('#suite').hidden = oui; ['#confirmer', '#modifier', '#relire'].forEach(s => { $(s).hidden = !oui; }); };
  f.addEventListener('submit', e => {
    e.preventDefault();
    if ($('#suite').hidden) return;
    const d = lire();
    if (!/^(?=.*\p{L} \p{L})[\p{L}\p{M}' ’-]{3,100}$/u.test(d.nom)) return message('Écrivez votre prénom et votre nom, en lettres.', 'erreur');
    if (!/^\S+@\S+\.\S+$/.test(d.email)) return message('Écrivez une adresse e-mail valide.', 'erreur');
    if (!$('#achat').validity.valid) return message("Vérifiez la date d'achat.", 'erreur');
    relu = d; relecture(true); $('#confirmer').focus();
  });
  $('#modifier').addEventListener('click', () => { relecture(false); $('#nom').focus(); });
  $('#confirmer').addEventListener('click', async e => {
    const b = e.currentTarget; boutonOccupe(b, true, 'Envoi…');
    try {
      const r = await api.retracter(relu);
      main.querySelector('.carte').innerHTML = `<h1>Rétractation enregistrée</h1><p role="status">Votre référence : <strong>${esc(r.reference)}</strong>. ${r.accuse ? "L'accusé de réception vient de partir par e-mail." : "L'e-mail de confirmation n'est pas parti : notez cette référence."}</p><a class="btn" href="/">Retour à l'accueil</a>`;
    } catch (err) { message(err.message, 'erreur'); boutonOccupe(b, false); relecture(false); }
  });
}

// ---------- Modération (réservée à l'administrateur) ----------
export async function moderation(main, { aller }) {
  titre('Modération');
  if (!(await api.estAdmin())) { main.innerHTML = `<div class="vide"><h1>Accès réservé</h1><p>Cette page est réservée à l'équipe de modération.</p></div>`; return; }
  const [sig, contacts, photos, regl, nb] = await Promise.all([api.signalementsATraiter(), api.contactsATraiter(), api.photosAVerifier(), api.reglages(), api.nombreEnLigne()]);
  main.innerHTML = `
  <h1>Modération</h1>
  <h2>Photos à vérifier (${photos.length})</h2>
  ${photos.length ? `<p class="gris petit" style="margin-top:0">Les photos sont floutées. Touchez une photo pour la voir. L'annonce reste cachée tant que vous n'avez pas décidé.</p>
  <div class="photos-moderation">${photos.map(p => `<div class="carte">
    <button type="button" class="photo-floue" data-voir aria-label="Afficher la photo">${p.url ? `<img src="${esc(p.url)}" alt="Photo à vérifier de l'annonce ${esc(p.annonces.titre)}">` : '<span>Photo introuvable</span>'}</button>
    <p style="margin:10px 0 4px"><strong>${p.verif === 'attente' ? 'Vérification interrompue' : esc(p.motif || 'Doute')}</strong></p>
    <p class="petit" style="margin:0 0 10px"><a href="/annonce/${p.annonces.id}" target="_blank">${esc(p.annonces.titre)}</a> · ${prix(p.annonces.prix_centimes)}<br><span class="gris">${esc(p.annonces.profils?.pseudo)}${p.annonces.profils?.pro ? ' (pro)' : ''} · ${depuis(p.annonces.cree_le)}</span></p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${p.verif === 'attente' ? `<button class="btn" data-relancer="${p.annonces.id}">Relancer la vérification</button>`
      : `<button class="btn" data-photo-ok="${p.id}">Accepter</button>`}<button class="btn btn-danger" data-photo-non="${p.id}">Refuser</button></div>
  </div>`).join('')}</div>` : '<p class="gris">Aucune photo en attente.</p>'}
  <h2>Signalements à traiter (${sig.length})</h2>
  ${sig.length ? `<div class="liste-lignes">${sig.map(s => `<div class="ligne" style="grid-template-columns:1fr auto">
    <div><a href="/annonce/${s.annonces?.id}" target="_blank" style="font-weight:600">${esc(s.annonces?.titre || 'Annonce supprimée')}</a>
      ${s.annonces ? `<span class="statut statut-${s.annonces.statut}">${esc(s.annonces.statut)}</span>` : ''}<br>
      <span>${esc(s.motif)}</span><br><span class="petit gris">${depuis(s.cree_le)}</span></div>
    <div class="boutons">
      ${s.annonces && s.annonces.statut !== 'bloquee' ? `<button class="btn btn-danger" data-bloquer="${s.annonces.id}" data-sig="${s.id}">Bloquer l'annonce</button>` : ''}
      <button class="btn btn-second" data-classer="${s.id}">Classer sans suite</button>
    </div></div>`).join('')}</div>` : '<p class="gris">Aucun signalement en attente.</p>'}
  <h2 style="margin-top:28px">Messages reçus (${contacts.length})</h2>
  ${contacts.length ? `<div class="liste-lignes">${contacts.map(c => `<div class="ligne" style="grid-template-columns:1fr auto">
    <div><strong>${esc(c.nom)}</strong> · <a href="mailto:${esc(c.email)}">${esc(c.email)}</a><br><span class="description">${esc(c.message)}</span><br><span class="petit gris">${depuis(c.cree_le)}</span></div>
    <div class="boutons"><button class="btn btn-second" data-contact="${c.id}">Marquer comme traité</button></div></div>`).join('')}</div>` : '<p class="gris">Aucun message en attente.</p>'}
  <h2 style="margin-top:28px">Offre de lancement des professionnels</h2>
  <form class="carte" id="form-lancement" style="max-width:560px">
    <p style="margin-top:0"><strong>${regl.lancement ? `Active : les professionnels publient gratuitement.` : 'Terminée : les professionnels paient leurs annonces.'}</strong><br><span class="gris">${nb} annonce${nb > 1 ? 's' : ''} en ligne sur le site. L'offre s'arrête seule quand le seuil est atteint.</span></p>
    <div class="champ"><label for="seuil">Seuil (nombre d'annonces en ligne)</label><input id="seuil" name="seuil" type="number" min="0" max="1000000" step="1" value="${regl.lancement_seuil}" style="max-width:160px"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="submit">Enregistrer le seuil</button><button class="btn btn-second" type="button" id="bascule-lancement">${regl.lancement ? "Arrêter l'offre maintenant" : "Rouvrir l'offre"}</button></div>
  </form>`;
  const regler = async (champs, texte) => { try { await api.changerReglages(champs); message(texte); aller('/moderation', true); } catch (err) { message(erreurLisible(err), 'erreur'); } };
  $('#form-lancement').addEventListener('submit', e => { e.preventDefault(); const n = Number($('#seuil').value); if (Number.isInteger(n) && n >= 0) regler({ lancement_seuil: n }, 'Seuil enregistré.'); else message('Le seuil doit être un nombre entier.', 'erreur'); });
  $('#bascule-lancement').addEventListener('click', () => { if (confirm(regl.lancement ? "Arrêter l'offre ? Les professionnels devront payer leurs prochaines annonces." : "Rouvrir l'offre ? Les professionnels publieront de nouveau gratuitement.")) regler({ lancement: !regl.lancement }, 'Offre mise à jour.'); });
  $$('[data-voir]').forEach(b => b.addEventListener('click', () => b.classList.toggle('vue')));
  const decision = (sel, action, texte) => $$(sel).forEach(b => b.addEventListener('click', async () => {
    boutonOccupe(b, true);
    try { await action(b); message(texte); aller('/moderation', true); }
    catch (err) { message(err.message, 'erreur'); boutonOccupe(b, false); }
  }));
  decision('[data-photo-ok]', b => api.modererPhoto(b.dataset.photoOk, true), 'Photo acceptée.');
  decision('[data-photo-non]', b => api.modererPhoto(b.dataset.photoNon, false), "Photo refusée. L'annonce reste cachée.");
  decision('[data-relancer]', b => api.verifierPhotos(b.dataset.relancer), 'Vérification relancée.');
  $$('[data-bloquer]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm("Bloquer cette annonce ? Elle ne sera plus visible et son auteur ne pourra plus la modifier.")) return;
    try { await api.changerStatut(b.dataset.bloquer, 'bloquee'); await api.traiterSignalement(b.dataset.sig); message('Annonce bloquée.'); aller('/moderation', true); }
    catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
  $$('[data-classer]').forEach(b => b.addEventListener('click', async () => {
    try { await api.traiterSignalement(b.dataset.classer); aller('/moderation', true); } catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
  $$('[data-contact]').forEach(b => b.addEventListener('click', async () => {
    try { await api.traiterContact(b.dataset.contact); aller('/moderation', true); } catch (err) { message(erreurLisible(err), 'erreur'); }
  }));
}


// ---------- Options payantes ----------
const LIB_OPTIONS = {
  remontee: "Votre annonce repasse en tête de liste, comme si elle venait d'être publiée.",
  urgent: 'Un logo « Urgent » s’affiche sur votre annonce pendant 30 jours.',
  une_7j: 'Votre annonce s’affiche dans les emplacements « À la une » de l’accueil et de sa catégorie pendant 7 jours, et remonte en tête de liste.',
  une_30j: 'Votre annonce s’affiche dans les emplacements « À la une » de l’accueil et de sa catégorie pendant 30 jours, et remonte en tête de liste.',
};

export async function booster(main, { params, query, aller }) {
  titre('Booster mon annonce');
  const [a, moi] = await Promise.all([api.annonce(params[0]), api.utilisateur()]);
  if (!a || a.vendeur_id !== moi.id) { main.innerHTML = `<div class="vide"><h1>Annonce introuvable</h1><a class="btn" href="/mes-annonces">Mes annonces</a></div>`; return; }
  let conf = { actif: false, options: {} };
  try { conf = await api.optionsPayantes(); } catch {}
  const maintenant = new Date().toISOString();
  const encours = [
    a.a_la_une_jusqu > maintenant ? `À la une jusqu'au ${new Date(a.a_la_une_jusqu).toLocaleDateString('fr-FR')}` : '',
    a.urgent_jusqu > maintenant ? `Logo Urgent jusqu'au ${new Date(a.urgent_jusqu).toLocaleDateString('fr-FR')}` : '',
  ].filter(Boolean);
  main.innerHTML = `
  <div class="moyen">
    <h1>Booster mon annonce</h1>
    <p class="gris">« ${esc(a.titre)} » · ${prix(a.prix_centimes)}</p>
    ${query.get('annule') ? '<p class="carte" style="margin-bottom:16px">Paiement annulé : rien n’a été débité.</p>' : ''}
    ${encours.length ? `<p class="carte" style="margin-bottom:16px">Options en cours : ${encours.map(esc).join(' · ')}</p>` : ''}
    ${a.statut !== 'en_ligne' || a.verif !== 'validee' || !api.estActive(a) ? '<p class="carte">Seule une annonce en ligne peut être boostée.</p>' : `
    <form id="form-booster" class="carte">
      <fieldset style="border:0;padding:0;margin:0"><legend class="cache">Choisissez une option</legend>
      <div class="liste-options">
        ${Object.entries(conf.options).map(([cle, o], i) => `<label class="option-payante">
          <input type="radio" name="option" value="${cle}" ${i === 0 ? 'checked' : ''}>
          <span><strong>${esc(o.nom)}</strong><br><span class="petit gris">${esc(LIB_OPTIONS[cle] || '')}</span></span>
          <span class="prix-option">${prix(o.centimes)}</span>
        </label>`).join('')}
      </div></fieldset>
      <label class="petit" style="display:flex;gap:8px;align-items:flex-start;margin:16px 0"><input type="checkbox" name="accord" style="margin-top:4px">
        <span>Je demande que l’option s’applique immédiatement après le paiement et je reconnais perdre mon droit de rétractation une fois l’option appliquée.</span></label>
      <button class="btn" type="submit" id="payer" ${conf.actif ? '' : 'disabled'}>Payer par carte</button>
      ${conf.actif ? '' : '<p class="petit gris">Le paiement en ligne ouvre très bientôt.</p>'}
      <p class="petit gris" style="margin-bottom:0">Paiement sécurisé par Stripe : vos données bancaires ne passent jamais par toutavendre. Prix en euros, taxes comprises le cas échéant. Voir les <a href="/cgu" target="_blank">conditions</a>.</p>
    </form>`}
  </div>`;
  $('#form-booster')?.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (!f.get('accord')) return message("Cochez la case d'accord pour continuer.", 'erreur');
    const btn = $('#payer');
    boutonOccupe(btn, true, 'Ouverture du paiement…');
    try {
      const { url } = await api.payer({ option: f.get('option'), annonceId: a.id });
      if (!/^https:\/\/checkout\.stripe\.com\//.test(url)) throw new Error('Adresse de paiement inattendue.');
      location.href = url;
    } catch (err) { message(err.message, 'erreur'); boutonOccupe(btn, false); }
  });
}

export async function retourPaiement(main, { query, aller }) {
  titre('Paiement');
  const sid = query.get('session_id') || '';
  main.innerHTML = '<div class="etroit carte"><h1>Vérification du paiement…</h1><p class="gris">Merci de patienter quelques secondes.</p></div>';
  for (let essai = 0; essai < 6; essai++) {
    try {
      const r = await api.verifierPaiement(sid);
      if (r.statut === 'applique') {
        let texte = 'Votre option est appliquée.', lien = r.annonceId ? ['/annonce/' + r.annonceId, 'Voir mon annonce'] : ['/mes-annonces', 'Voir mes annonces'];
        if (r.option === 'insertion') texte = 'Votre commande est enregistrée : vos annonces sont en ligne pour 60 jours.';
        if (r.option === 'photos') {
          const v = await api.verifierPhotos(r.annonceId).catch(() => ({ etat: 'attente' }));
          texte = v.etat === 'validee' ? 'Vos photos supplémentaires sont en ligne.' : VERIF[v.etat]?.[1] || VERIF.attente[1];
        }
        if (r.option === 'forfait') {
          let n = 0;
          for (const x of (await api.annoncesAPublier()).filter(api.jamaisPubliee)) { if (await api.mettreEnLigne(x.id).catch(() => '') !== 'forfait') break; n++; }
          texte = `Votre forfait est actif.${n ? ` ${n} annonce${n > 1 ? 's ont été publiées' : ' a été publiée'}.` : ''}`;
        }
        main.innerHTML = `<div class="etroit carte"><h1>Paiement reçu, merci !</h1><p>${esc(texte)}</p><p><a href="/facture/${r.paiementId}">Voir ma facture</a></p><a class="btn" href="${lien[0]}">${lien[1]}</a></div>`;
        return;
      }
    } catch (err) {
      main.innerHTML = `<div class="etroit carte"><h1>Vérification impossible</h1><p>${esc(err.message)}</p><p class="petit gris">Si vous avez été débité, votre achat sera appliqué automatiquement à votre prochaine visite de « Mes annonces ».</p><a class="btn" href="/mes-annonces">Mes annonces</a></div>`;
      return;
    }
    await new Promise(r => setTimeout(r, 2500));
  }
  main.innerHTML = `<div class="etroit carte"><h1>Paiement en cours de confirmation</h1><p>Stripe n’a pas encore confirmé votre paiement. Votre achat sera appliqué dès la confirmation, à votre prochaine visite de « Mes annonces ».</p><a class="btn" href="/mes-annonces">Mes annonces</a></div>`;
}

// ---------- Import de plusieurs annonces depuis Excel (professionnels) ----------
export async function importer(main, { aller }) {
  titre('Importer des annonces');
  const [p, cats] = await Promise.all([api.monProfil(), api.categories()]);
  if (!p?.pro) { main.innerHTML = `<div class="vide"><h1>Réservé aux professionnels</h1><p>Pour importer plusieurs annonces à la fois, indiquez dans « Mon compte » que vous vendez en tant que professionnel, avec votre SIRET.</p><a class="btn" href="/profil">Mon compte</a></div>`; return; }
  main.innerHTML = `
  <div class="moyen">
    <h1>Importer des annonces</h1>
    <section class="carte" style="margin-bottom:16px">
      <h2>1. Remplissez le modèle</h2>
      <p style="margin-top:0">Une ligne = une annonce, ${MAX_IMPORT} au maximum par fichier. Les explications sont dans le fichier.</p>
      <a class="btn btn-second" href="/modele-annonces.xlsx" download>Télécharger le modèle Excel</a>
    </section>
    <section class="carte" style="margin-bottom:16px">
      <h2>2. Envoyez votre fichier</h2>
      <div class="champ" style="margin-bottom:0"><label for="xlsx">Fichier Excel (.xlsx)</label><input id="xlsx" type="file" accept=".xlsx"></div>
    </section>
    <div id="apercu" aria-live="polite"></div>
  </div>`;
  $('#xlsx').addEventListener('change', async e => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    const zone = $('#apercu');
    zone.innerHTML = '<p class="chargement">Lecture du fichier…</p>';
    let lignes;
    try {
      const { lireAnnonces } = await import('./import.js');
      lignes = await lireAnnonces(fichier, cats, p.ville);
    } catch (err) { console.error(err); zone.innerHTML = `<p class="carte">${esc(err.lisible || "Ce fichier n'a pas pu être lu. Utilisez le modèle, enregistré au format Excel (.xlsx).")}</p>`; return; }
    const bonnes = lignes.filter(l => !l.erreur), mauvaises = lignes.filter(l => l.erreur);
    zone.innerHTML = `<section class="carte">
      <h2>3. Vérifiez et publiez</h2>
      <p style="margin-top:0"><strong>${bonnes.length}</strong> annonce${bonnes.length > 1 ? 's' : ''} prête${bonnes.length > 1 ? 's' : ''}${mauvaises.length ? `, <strong>${mauvaises.length}</strong> à corriger dans le fichier` : ''}.</p>
      ${mauvaises.length ? `<ul class="petit" style="color:var(--rouge)">${mauvaises.map(l => `<li>Ligne ${l.ligne} : ${esc(l.erreur)}</li>`).join('')}</ul>` : ''}
      ${bonnes.length ? `<div class="liste-import">${bonnes.map(l => `<div><strong>${esc(l.champs.titre)}</strong><span>${prix(l.champs.prix_centimes)} · ${esc(l.champs.ville)}</span></div>`).join('')}</div>
      <p class="petit gris">Vous ajouterez les photos ensuite, annonce par annonce, depuis « Mes annonces ». En publiant, vous acceptez les <a href="/cgu" target="_blank">conditions</a> et les <a href="/regles-de-diffusion" target="_blank">règles de diffusion</a>. <a href="/tarifs" target="_blank">Tarifs des professionnels</a>.</p>
      <button class="btn" type="button" id="publier-tout">Publier ${bonnes.length} annonce${bonnes.length > 1 ? 's' : ''}</button><p id="avance" class="gris petit" role="status"></p>` : ''}
    </section>`;
    $('#publier-tout')?.addEventListener('click', async ev => {
      const b = ev.currentTarget;
      boutonOccupe(b, true, 'Publication…');
      const echecs = [];
      let aPayer = 0, faites = 0;
      const file = bonnes.slice();
      // Trois envois à la fois : assez rapide pour 200 annonces, sans surcharger le site
      await Promise.all([0, 1, 2].map(async () => { for (let l; (l = file.shift());) {
        try { const e = await api.importerAnnonce(l.champs); if (e === 'a_payer' || e === 'forfait_plein') aPayer++; }
        catch (err) { echecs.push(`Ligne ${l.ligne} : ${erreurLisible(err)}`); }
        $('#avance').textContent = `${++faites} sur ${bonnes.length}`;
      } }));
      if (!echecs.length) {
        if (aPayer) { message(`Annonces enregistrées. Il reste à en publier ${aPayer}.`); aller('/publier'); }
        else { message(`${bonnes.length} annonce(s) publiée(s).`); aller('/mes-annonces'); }
        return;
      }
      zone.innerHTML = `<section class="carte"><h2>${bonnes.length - echecs.length} annonce(s) enregistrée(s), ${echecs.length} en échec</h2><ul class="petit">${echecs.map(x => `<li>${esc(x)}</li>`).join('')}</ul><a class="btn" href="/mes-annonces">Mes annonces</a></section>`;
    });
  });
}
