// Tarifs, publication des annonces professionnelles, photos supplémentaires, factures
import * as api from './api.js';
import { esc, prix, siretValide, $, $$, message, erreurLisible } from './outils.js';
import { SITE, MAX_PHOTOS, PHOTOS_GRATUITES } from './config.js';
import { boutonOccupe, jour } from './pages.js';

const titre = t => { document.title = `${t} — toutavendre`; };
const MENTION_STRIPE = 'Paiement sécurisé par Stripe : vos données bancaires ne passent jamais par toutavendre. TVA non applicable, article 293 B du CGI.';
const ACCORD = `<label class="petit" style="display:flex;gap:8px;align-items:flex-start;margin:16px 0"><input type="checkbox" name="accord" style="margin-top:4px">
  <span>Je demande que le service commence immédiatement après le paiement et je reconnais perdre mon droit de rétractation une fois le service rendu. J'accepte les <a href="/cgu" target="_blank">conditions</a>.</span></label>`;

async function versStripe(btn, achat, accord) {
  if (!accord) return message("Cochez la case d'accord pour continuer.", 'erreur');
  boutonOccupe(btn, true, 'Ouverture du paiement…');
  try {
    const { url } = await api.payer(achat);
    if (!/^https:\/\/checkout\.stripe\.com\//.test(url)) throw new Error('Adresse de paiement inattendue.');
    location.href = url;
  } catch (err) { message(err.message, 'erreur'); boutonOccupe(btn, false); }
}

// ---------- Tarifs ----------
export async function tarifs(main) {
  titre('Tarifs');
  const [cats, regl, conf] = await Promise.all([api.categories(), api.reglages(), api.optionsPayantes().catch(() => ({ options: {} }))]);
  const grouper = cle => {
    const g = new Map();
    for (const c of cats) { if (!g.has(c[cle])) g.set(c[cle], []); g.get(c[cle]).push(c.nom); }
    return [...g].sort((a, b) => a[0] - b[0]);
  };
  const table = (lignes, vide) => `<table class="table-prix">${lignes.map(([p, noms]) => `<tr><th scope="row">${esc(noms.join(', '))}</th><td>${p ? prix(p) : vide}</td></tr>`).join('')}</table>`;
  main.innerHTML = `
  <div class="moyen">
    <h1>Tarifs</h1>
    <section class="carte" style="margin-bottom:16px">
      <h2>Particuliers</h2>
      <p style="margin-top:0"><strong>Déposer une annonce est gratuit</strong>, avec ${PHOTOS_GRATUITES} photos. Selon la catégorie, vous pouvez en ajouter 10 de plus, en un seul paiement par annonce.</p>
      ${table(grouper('prix_photos'), `Gratuit, jusqu'à ${MAX_PHOTOS} photos`)}
    </section>
    <section class="carte" style="margin-bottom:16px">
      <h2>Professionnels</h2>
      ${regl.lancement ? '<p style="margin-top:0"><strong>Publication offerte pendant le lancement du site.</strong> Les prix ci-dessous s\'appliqueront ensuite aux nouvelles annonces. Une annonce déjà publiée gratuitement reste en ligne jusqu\'au bout de ses 60 jours' + (regl.remise ? `, puis vous avez ${regl.remise} % de remise pour la prolonger.` : '.') + '</p>' : ''}
      <p style="margin-top:0">Prix par annonce, en ligne 60 jours, avec ${MAX_PHOTOS} photos comprises. Aucune commission sur vos ventes.</p>
      ${table(grouper('prix_pro'), 'Gratuit')}
      ${conf.forfait ? `<p style="margin-bottom:0"><strong>Forfait Pro : ${prix(conf.forfait.centimes)} par mois</strong>, jusqu'à ${regl.forfait_max} annonces en ligne en même temps, toutes catégories. Sans engagement : vous l'arrêtez quand vous voulez depuis « Mon compte ».</p>` : ''}
    </section>
    <section class="carte" style="margin-bottom:16px">
      <h2>Options de visibilité</h2>
      <p style="margin-top:0">Facultatives, pour les particuliers et les professionnels.</p>
      <table class="table-prix">${Object.values(conf.options || {}).map(o => `<tr><th scope="row">${esc(o.nom)}</th><td>${prix(o.centimes)}</td></tr>`).join('')}</table>
    </section>
    <p class="petit gris">Prix en euros. TVA non applicable, article 293 B du CGI. ${conf.actif ? 'Paiement par carte bancaire via Stripe.' : 'Le paiement en ligne ouvre très bientôt.'}</p>
  </div>`;
}

// ---------- Publier ou renouveler des annonces professionnelles ----------
export async function publier(main, { query, aller }) {
  titre('Publier mes annonces');
  const [liste, regl, forfait, conf] = await Promise.all([api.annoncesAPublier(), api.reglages(), api.monForfait(), api.optionsPayantes().catch(() => ({ actif: false }))]);
  if (!liste.length) { main.innerHTML = `<div class="vide"><h1>Tout est publié</h1><p>Vous n'avez pas d'annonce à publier ou à renouveler.</p><a class="btn" href="/mes-annonces">Mes annonces</a></div>`; return; }
  const direct = regl.lancement || forfait; // rien à payer
  main.innerHTML = `
  <div class="moyen">
    <h1>Publier mes annonces</h1>
    ${query.get('annule') ? '<p class="carte" style="margin-bottom:16px">Paiement annulé : rien n’a été débité.</p>' : ''}
    <form id="form-publier">
      <section class="carte" style="margin-bottom:16px">
        <h2>${liste.length} annonce${liste.length > 1 ? 's' : ''} à publier ou à renouveler</h2>
        ${liste.length > 1 ? `<label class="petit" style="display:flex;gap:8px;margin-bottom:8px"><input type="checkbox" id="tout" checked> <span>Tout cocher</span></label>` : ''}
        <div class="liste-import">${liste.map(a => `<label><input type="checkbox" name="a" value="${a.id}" ${api.jamaisPubliee(a) || liste.length === 1 ? 'checked' : ''}>
          <span><strong>${esc(a.titre)}</strong><br><span class="petit gris">${esc(a.categories.nom)}${api.jamaisPubliee(a) ? '' : api.estActive(a) ? ` · en ligne jusqu'au ${jour(a.expire_le)}` : ` · expirée le ${jour(a.expire_le)}`}${!direct && a.offerte && regl.remise ? ` · remise de bienvenue de ${regl.remise} %` : ''}${a.verif !== 'validee' ? ' · photos en cours de vérification' : ''}</span></span>
          <span>${direct ? '' : prix(a.prix_publication)}</span></label>`).join('')}</div>
      </section>
      ${direct ? `<section class="carte">
        <p style="margin-top:0"><strong>${regl.lancement ? 'Publication offerte pendant le lancement du site, pour 60 jours.' : `Comprises dans votre forfait, jusqu'à ${regl.forfait_max} annonces en ligne.`}</strong></p>
        <button class="btn" type="submit" id="payer">Publier</button><p id="avance" class="gris petit" role="status"></p>
      </section>` : `<section class="carte">
        <h2>Comment voulez-vous payer ?</h2>
        <div class="liste-options">
          <label class="option-payante"><input type="radio" name="mode" value="insertion" checked>
            <span><strong id="lib-unite"></strong><br><span class="petit gris">En ligne 60 jours, ${MAX_PHOTOS} photos comprises, sans renouvellement automatique.</span></span><span class="prix-option" id="total"></span></label>
          <label class="option-payante"><input type="radio" name="mode" value="forfait">
            <span><strong>Forfait Pro</strong><br><span class="petit gris">Jusqu'à ${regl.forfait_max} annonces en ligne en même temps. Renouvelé chaque mois, arrêt à tout moment depuis « Mon compte ».</span></span><span class="prix-option">${prix(conf.forfait?.centimes)}<span class="petit"> / mois</span></span></label>
        </div>
        ${ACCORD}
        <button class="btn" type="submit" id="payer" ${conf.actif ? '' : 'disabled'}>Payer par carte</button>
        ${conf.actif ? '' : '<p class="petit gris">Le paiement en ligne ouvre très bientôt.</p>'}
        <p class="petit gris" style="margin-bottom:0">${MENTION_STRIPE}</p>
      </section>`}
    </form>
  </div>`;
  const coches = () => $$('[name=a]:checked').map(x => x.value);
  const totaliser = () => {
    const ids = new Set(coches());
    const t = liste.filter(a => ids.has(a.id)).reduce((s, a) => s + a.prix_publication, 0);
    if ($('#total')) { $('#total').textContent = ids.size ? prix(t) : '—'; $('#lib-unite').textContent = `${ids.size} annonce${ids.size > 1 ? 's' : ''} à l'unité`; }
    if ($('#tout')) $('#tout').checked = ids.size === liste.length;
  };
  $$('[name=a]').forEach(x => x.addEventListener('change', totaliser));
  $('#tout')?.addEventListener('change', e => { $$('[name=a]').forEach(x => { x.checked = e.target.checked; }); totaliser(); });
  totaliser();
  $('#form-publier').addEventListener('submit', async e => {
    e.preventDefault();
    const ids = coches(), btn = $('#payer'), f = new FormData(e.target);
    if (direct) {
      if (!ids.length) return message('Cochez au moins une annonce.', 'erreur');
      boutonOccupe(btn, true, 'Publication…');
      let faites = 0;
      try {
        for (const id of ids) {
          const etat = await api.mettreEnLigne(id);
          if (etat === 'a_payer') { message(`${faites} annonce(s) publiée(s). L'offre de lancement est terminée.`); aller('/publier', true); return; }
          if (etat === 'forfait_plein') { message(`${faites} annonce(s) publiée(s). Votre forfait est complet : retirez une annonce pour en publier une autre.`, 'erreur'); aller('/publier', true); return; }
          $('#avance').textContent = `${++faites} sur ${ids.length}`;
        }
        message(`${faites} annonce${faites > 1 ? 's publiées' : ' publiée'}.`); aller('/mes-annonces');
      } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
      return;
    }
    if (f.get('mode') === 'forfait') return versStripe(btn, { option: 'forfait' }, f.get('accord'));
    if (!ids.length) return message('Cochez au moins une annonce.', 'erreur');
    if (ids.length > 200) return message('200 annonces au maximum par paiement.', 'erreur');
    return versStripe(btn, { option: 'insertion', annonces: ids }, f.get('accord'));
  });
}

// ---------- 10 photos de plus (particuliers) ----------
export async function photosPlus(main, { params, query }) {
  titre('Photos supplémentaires');
  const [a, moi, conf] = await Promise.all([api.annonce(params[0]), api.utilisateur(), api.optionsPayantes().catch(() => ({ actif: false }))]);
  if (!a || a.vendeur_id !== moi.id) { main.innerHTML = `<div class="vide"><h1>Annonce introuvable</h1><a class="btn" href="/mes-annonces">Mes annonces</a></div>`; return; }
  const p = a.categories.prix_photos, enPlus = await api.avecAdresses(a.photos.filter(x => x.verif === 'a_payer'));
  if (a.expire_le || !p || a.photos_payees >= p) { main.innerHTML = `<div class="vide"><h1>Vous pouvez déjà mettre ${MAX_PHOTOS} photos</h1><p>Il n'y a rien à payer pour cette annonce.</p><a class="btn" href="/modifier/${a.id}">Ajouter des photos</a></div>`; return; }
  main.innerHTML = `
  <div class="etroit carte">
    <h1>10 photos de plus</h1>
    <p class="gris">« ${esc(a.titre)} »</p>
    ${query.get('annule') ? '<p><strong>Paiement annulé : rien n’a été débité.</strong></p>' : ''}
    ${enPlus.length ? `<p>Votre annonce est enregistrée avec ses ${PHOTOS_GRATUITES} photos gratuites. ${enPlus.length > 1 ? `Ces ${enPlus.length} photos s'ajouteront` : "Cette photo s'ajoutera"} après le paiement :</p>
      <div class="miniatures">${enPlus.map((x, n) => `<img src="${esc(x.url)}" alt="Photo supplémentaire ${n + 1}">`).join('')}</div>` : `<p>Après le paiement, vous pourrez mettre jusqu'à ${MAX_PHOTOS} photos au lieu de ${PHOTOS_GRATUITES}.</p>`}
    <form id="form-pack">
      <p style="font-size:1.2rem;margin:16px 0 0"><strong>${prix(p)}</strong> <span class="gris petit">une seule fois, pour cette annonce</span></p>
      ${ACCORD}
      <button class="btn" type="submit" id="payer" style="width:100%" ${conf.actif ? '' : 'disabled'}>Payer ${prix(p)}</button>
      ${conf.actif ? '' : '<p class="petit gris">Le paiement en ligne ouvre très bientôt.</p>'}
    </form>
    <p style="text-align:center"><a href="/annonce/${a.id}">Non merci, garder ${PHOTOS_GRATUITES} photos</a></p>
    <p class="petit gris" style="margin-bottom:0">${MENTION_STRIPE}${enPlus.length ? ' Les photos non payées sont effacées après 30 jours.' : ''}</p>
  </div>`;
  $('#form-pack').addEventListener('submit', e => { e.preventDefault(); versStripe($('#payer'), { option: 'photos', annonceId: a.id }, new FormData(e.target).get('accord')); });
}

// ---------- Facture ----------
const LIB_FACTURE = { remontee: 'Remontée en tête de liste', urgent: 'Logo « Urgent » 30 jours', une_7j: 'À la une 7 jours', une_30j: 'À la une 30 jours', photos: '10 photos supplémentaires', insertion: 'Annonce professionnelle 60 jours', forfait: 'Forfait Pro mensuel' };
export async function facture(main, { params }) {
  const f = await api.facture(params[0]);
  titre(f ? `Facture ${f.facture_no}` : 'Facture');
  if (!f) { main.innerHTML = `<div class="vide"><h1>Facture introuvable</h1><a class="btn" href="/profil">Mon compte</a></div>`; return; }
  const E = SITE.editeur, eur = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const lignes = f.facture_lignes?.length ? f.facture_lignes : [{ nom: LIB_FACTURE[f.option], prix: f.montant_centimes, nb: 1 }];
  main.innerHTML = `
  <article class="carte facture">
    <div class="facture-tete"><div><img src="/logo-toutavendre.png" alt="toutavendre" width="190" height="30"><p>${esc(E.nom)}<br>${esc(E.adresse)}<br>SIRET ${esc(E.siret)} · ${esc(E.rcs)}</p></div>
      <div><h1>Facture</h1><p>N° ${esc(f.facture_no)}<br>Date : ${jour(f.applique_le)}</p></div></div>
    <p><strong>Client</strong><br>${[f.client_nom, f.client_contact !== f.client_nom && f.client_contact, ...(f.client_adresse || '').split('\n'), f.client_siret && 'SIRET ' + f.client_siret].filter(Boolean).map(esc).join('<br>')}</p>
    <table class="table-prix"><thead><tr><th scope="col">Désignation</th><th scope="col">Qté</th><th scope="col">Prix unitaire</th><th scope="col">Total</th></tr></thead>
      <tbody>${lignes.map(l => `<tr><td>${esc(l.nom)}</td><td>${l.nb}</td><td>${eur(l.prix)}</td><td>${eur(l.prix * l.nb)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row" colspan="3">Total payé</th><td><strong>${eur(f.montant_centimes)}</strong></td></tr></tfoot></table>
    <p class="petit">TVA non applicable, article 293 B du CGI.<br>Payée par carte bancaire le ${jour(f.applique_le)}.${f.client_siret ? "<br>Pas d'escompte pour paiement anticipé. En cas de retard de paiement : pénalités égales à trois fois le taux d'intérêt légal et indemnité forfaitaire de recouvrement de 40 €." : ''}</p>
    <p class="non-imprime"><button class="btn" type="button" id="imprimer">Imprimer ou enregistrer en PDF</button> <a class="btn btn-second" href="/profil">Mon compte</a></p>
  </article>`;
  $('#imprimer').addEventListener('click', () => window.print());
}

// ---------- Page d'accueil des vendeurs professionnels : ils demandent eux-mêmes la mise en ligne ----------
export async function professionnels(main) {
  titre('Vendeurs professionnels');
  document.querySelector('meta[name=description]')?.setAttribute('content', 'Garages, magasins, artisans, agences : publiez vos annonces sur toutavendre, sans commission. 15 photos par annonce et import depuis Excel.');
  const [regl, conf] = await Promise.all([api.reglages(), api.optionsPayantes().catch(() => ({}))]);
  main.innerHTML = `
  <div class="moyen">
    <h1>Vendez vos produits et services sur toutavendre</h1>
    <p>Pour les garages, magasins, artisans et agences. ${regl.lancement ? '<strong>Vos annonces sont publiées gratuitement pendant le lancement du site</strong>, pour 60 jours.' : ''}</p>
    <section class="carte" style="margin-bottom:16px">
      <ul style="margin:0;padding-left:20px">
        <li>${MAX_PHOTOS} photos comprises par annonce.</li>
        <li>Aucune commission sur vos ventes : l'acheteur vous contacte directement.</li>
        <li>Jusqu'à 200 annonces d'un coup avec un fichier Excel.</li>
        ${regl.lancement && regl.remise ? `<li>Après la période offerte, ${regl.remise} % de remise pour prolonger les annonces publiées gratuitement. Rien n'est débité automatiquement.</li>` : ''}
        ${conf.forfait ? `<li>Forfait à ${prix(conf.forfait.centimes)} par mois pour ${regl.forfait_max} annonces en ligne, sans engagement.</li>` : ''}
      </ul>
      <p style="margin:16px 0 0;display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="/inscription?pro=1&retour=/deposer">Créer mon compte professionnel</a><a class="btn btn-second" href="/tarifs">Voir les tarifs</a></p>
    </section>
    <form class="carte" id="form-pro" novalidate>
      <h2>Pas le temps ? Nous mettons vos annonces en ligne pour vous</h2>
      <p class="gris" style="margin-top:0">Laissez-nous vos coordonnées. Nous vous écrivons pour préparer vos annonces avec vous. Rien n'est publié sans votre accord.</p>
      <div class="champ"><label for="societe">Nom de l'entreprise</label><input id="societe" name="societe" type="text" maxlength="80" required autocomplete="organization"></div>
      <div class="champ"><label for="siret">SIRET (14 chiffres)</label><input id="siret" name="siret" type="text" inputmode="numeric" maxlength="17" required autocomplete="off"></div>
      <div class="champ"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" maxlength="200" required autocomplete="email"></div>
      <div class="champ"><label for="tel">Téléphone (facultatif)</label><input id="tel" name="tel" type="tel" maxlength="20" autocomplete="tel"></div>
      <div class="champ"><label for="lien">Votre site ou votre catalogue (facultatif)</label><input id="lien" name="lien" type="url" maxlength="300" placeholder="https://"></div>
      <div class="champ"><label for="texte">Ce que vous vendez</label><textarea id="texte" name="texte" maxlength="1500" required style="min-height:90px" placeholder="Ex. une vingtaine de voitures d'occasion"></textarea></div>
      <label class="petit" style="display:flex;gap:8px;align-items:flex-start;margin-bottom:16px"><input type="checkbox" name="accord" style="margin-top:4px"> <span>Je demande à être recontacté par toutavendre pour la mise en ligne de mes annonces, et j'ai lu la page <a href="/confidentialite" target="_blank">données personnelles</a>.</span></label>
      <button class="btn" type="submit" id="envoyer">Envoyer ma demande</button>
    </form>
  </div>`;
  $('#form-pro').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target), v = k => (f.get(k) || '').trim(), siret = v('siret').replace(/\s/g, '');
    if (v('societe').length < 2) return message("Indiquez le nom de l'entreprise.", 'erreur');
    if (!siretValide(siret)) return message("Ce SIRET n'est pas valide. Il compte 14 chiffres et figure sur votre Kbis ou vos factures.", 'erreur');
    if (!/^\S+@\S+\.\S+$/.test(v('email'))) return message("L'adresse e-mail n'est pas valide.", 'erreur');
    if (v('texte').length < 3) return message('Dites-nous en quelques mots ce que vous vendez.', 'erreur');
    if (v('lien') && !/^https?:\/\/\S+\.\S+/.test(v('lien'))) return message("L'adresse du site doit commencer par https://", 'erreur');
    if (!f.get('accord')) return message('Cochez la case pour que nous puissions vous répondre.', 'erreur');
    const btn = $('#envoyer');
    boutonOccupe(btn, true, 'Envoi…');
    try {
      await api.envoyerContact({ nom: v('societe'), email: v('email'), message: `[Demande d'un professionnel]\nSIRET : ${siret}\nTéléphone : ${v('tel') || 'non indiqué'}\nSite : ${v('lien') || 'non indiqué'}\n\n${v('texte')}\n\nA demandé à être recontacté pour la mise en ligne de ses annonces.` });
      e.target.innerHTML = '<h2>Demande envoyée, merci !</h2><p>Nous vous répondons par e-mail. Si vous préférez commencer tout de suite, vous pouvez aussi <a href="/inscription?pro=1&retour=/deposer">créer votre compte professionnel</a>.</p>';
    } catch (err) { message(erreurLisible(err), 'erreur'); boutonOccupe(btn, false); }
  });
}
