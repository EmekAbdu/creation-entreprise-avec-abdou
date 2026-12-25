/* kbis-pascher.fr : interface du site, sans dépendance */
(() => {
'use strict';
const PDF = '__PDF__', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const param = n => new URLSearchParams(location.search).get(n);
const siren = s => String(s || '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
const euros = n => n === null || n === undefined || n === '' ? 'non publié' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' €';
const pluriel = (n, t) => `${n} ${t.replace(/\*/g, n > 1 ? 's' : '')}`;
const connecte = () => /(^|; )kbp_ici=1/.test(document.cookie);
async function api(chemin, corps) {
  try {
    const r = await fetch('/api/' + chemin, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {});
    const d = await r.json().catch(() => ({ ok: false, message: 'Réponse inattendue. Réessayez dans un instant.' }));
    return { ...d, statut: r.status };
  } catch { return { ok: false, message: 'Connexion impossible. Vérifiez votre accès à Internet.' }; }
}
function occupe(b, oui, t = 'Patientez…') { if (oui) { b.dataset.t = b.textContent; b.textContent = t; b.disabled = true; } else { b.textContent = b.dataset.t || b.textContent; b.disabled = false; } }
const erreur = (f, m = '') => { const p = $('.erreur', f); p.textContent = m; p.hidden = !m; };
const donnees = f => { const o = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()])); $$('input[type=checkbox]', f).forEach(c => o[c.name] = c.checked); return o; };
const mailOk = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e || '');
const ligne = (a, b) => b ? `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>` : '';

/* ─── Recherche ─── */
function recherche(box) {
  const f = $('form', box), champ = $('input[name=q]', f), etat = $('.etat', box), liste = $('.resultats', box), zone = $('.zone-fiche', box);
  let tour = 0;
  const dire = (h, alerte) => { etat.className = 'etat' + (alerte ? ' alerte' : ''); etat.innerHTML = h; };
  const aller = (p, garder) => { if (!garder) history.pushState({}, '', '?' + new URLSearchParams(p)); };
  f.addEventListener('submit', e => { e.preventDefault(); const q = champ.value.trim(); if (q.length < 3) { dire('Tapez au moins 3 caractères.', true); champ.focus(); return; } lancer(q, 1); });
  function lancer(q, page, garder) {
    const n = q.replace(/\s+/g, '');
    if (/^(\d{9}|\d{14})$/.test(n)) return ouvrir(n.slice(0, 9), garder);
    return chercher(q, page, garder);
  }
  async function chercher(q, page, garder) {
    const t = ++tour; aller(page > 1 ? { q, page } : { q }, garder); liste.innerHTML = zone.innerHTML = ''; dire('Recherche en cours…');
    const d = await api('recherche?' + new URLSearchParams({ q, page })); if (t !== tour) return;
    if (!d.ok) return dire(esc(d.message), true);
    if (!d.total) return dire(`Aucune entreprise trouvée pour « ${esc(q)} ». Vérifiez l’orthographe ou essayez son numéro SIREN.`, true);
    const max = Math.min(d.pages, 100);
    dire(`${pluriel(d.total, 'résultat*').replace(/^\d+/, x => (+x).toLocaleString('fr-FR'))} pour « ${esc(q)} »${max > 1 ? `, page ${d.page} sur ${max}` : ''}`);
    liste.innerHTML = `<ul class="liste-res">${d.resultats.map(r => `<li><a href="?siren=${esc(r.siren)}" data-siren="${esc(r.siren)}"><strong>${esc(r.nom)}</strong>${r.actif ? '' : ' <em class="etat-non">fermée</em>'}<span>SIREN ${siren(esc(r.siren))}${r.forme ? ', ' + esc(r.forme) : ''}${r.ville ? ', ' + esc(r.ville) : ''}</span>${r.activite ? `<span>${esc(r.activite)}</span>` : ''}</a></li>`).join('')}</ul>${max > 1 ? `<div class="pages">${d.page > 1 ? `<button class="btn second" data-page="${d.page - 1}">Page précédente</button>` : ''}${d.page < max ? `<button class="btn second" data-page="${d.page + 1}">Page suivante</button>` : ''}</div>` : ''}`;
    $$('[data-siren]', liste).forEach(a => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ouvrir(a.dataset.siren); }));
    $$('[data-page]', liste).forEach(b => b.addEventListener('click', () => { chercher(q, +b.dataset.page); box.scrollIntoView(); }));
  }
  async function ouvrir(s, garder) {
    const t = ++tour; aller({ siren: s }, garder); liste.innerHTML = zone.innerHTML = ''; dire('Chargement de la fiche…');
    const d = await api('entreprise?siren=' + s); if (t !== tour) return;
    if (!d.ok) {
      if (!d.limite) return dire(esc(d.message), true);
      dire(''); zone.innerHTML = `<div class="limite"><h2>Vos fiches gratuites du jour sont épuisées</h2><p>${esc(d.message)}</p><div class="actions"><a class="btn" href="/abonnement/">Commencer l’essai</a>${connecte() ? '' : '<a href="/mon-compte/">J’ai déjà un compte</a>'}</div></div>`; return;
    }
    dire(d.abonne ? '' : `${pluriel(d.quota, 'fiche* gratuite* restante*')} aujourd’hui. <a href="/abonnement/">Accès illimité</a>`);
    zone.innerHTML = rendre(d.fiche, d); brancher(zone, d); $('h2', zone).focus({ preventScroll: true }); $('.fiche', zone).scrollIntoView({ block: 'start' });
  }
  function depart(garder) { const s = param('siren'), q = param('q'); if (/^\d{9}$/.test(s || '')) { champ.value = siren(s); ouvrir(s, garder); } else if (q) { champ.value = q; lancer(q, Math.max(1, +param('page') || 1), garder); } else { tour++; liste.innerHTML = zone.innerHTML = ''; dire(''); champ.focus({ preventScroll: true }); } }
  addEventListener('popstate', () => depart(true)); depart(true);
}
function rendre(f, d) {
  return `<article class="fiche"><header class="fiche-tete"><div><h2 tabindex="-1">${esc(f.nom)}${f.sigle && !f.nom.includes(f.sigle) ? ` (${esc(f.sigle)})` : ''}</h2><p>SIREN ${esc(siren(f.siren))}</p></div><span class="${f.actif ? 'etat-ok' : 'etat-non'}">${f.actif ? 'En activité' : 'Fermée' + (f.dateFermeture ? ' le ' + esc(f.dateFermeture) : '')}</span></header>
${f.diffusible ? '' : '<p class="note">Cette entreprise a demandé que ses informations ne soient pas diffusées. Seuls son SIREN, sa forme et son activité sont publics.</p>'}
<div class="grille"><section><h3>Identité</h3><dl class="lignes">${ligne('SIRET du siège', f.siret)}${ligne('Forme juridique', f.forme)}${ligne('Date de création', f.dateCreation)}${ligne('Numéro de TVA', f.tva)}${ligne('Catégorie', f.categorie)}</dl></section>
<section><h3>Activité et siège</h3><dl class="lignes">${ligne('Activité principale', f.activite + (f.naf ? ` (${f.naf})` : ''))}${ligne('Adresse du siège', f.adresse)}${ligne('Effectif', f.effectif + (f.effectifAnnee ? ` (${f.effectifAnnee})` : ''))}${ligne('Établissements ouverts', f.etablissements ? Number(f.etablissements).toLocaleString('fr-FR') : '')}</dl></section></div>
${f.dirigeants.length ? `<section><h3>${f.entrepreneurIndividuel ? 'Entrepreneur' : 'Dirigeants'}</h3><ul class="dirigeants">${f.dirigeants.slice(0, 12).map(x => `<li><strong>${esc(x.nom)}</strong>, ${esc(x.qualite)}</li>`).join('')}${f.dirigeants.length > 12 ? `<li>et ${f.dirigeants.length - 12} de plus, visibles dans le PDF</li>` : ''}</ul></section>` : ''}
${f.finances.length ? `<section><h3>Chiffres publiés</h3><div class="defile"><table class="chiffres"><thead><tr><th scope="col">Exercice</th><th scope="col">Chiffre d’affaires</th><th scope="col">Résultat net</th></tr></thead><tbody>${f.finances.map(x => `<tr><td>${esc(x.annee)}</td><td>${euros(x.ca)}</td><td>${euros(x.resultat)}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
<div class="actions"><button class="btn" data-act="pdf">Télécharger en PDF</button>${d.abonne ? `<button class="btn second" data-act="alerte"${d.alerte ? ' disabled' : ''}>${d.alerte ? 'Alerte déjà activée' : 'Me prévenir si elle change'}</button>` : '<a class="btn second" href="/abonnement/">Me prévenir si elle change</a>'}<a href="https://www.infogreffe.fr/" target="_blank" rel="noopener">Kbis officiel sur Infogreffe</a></div><p class="retour" role="status"></p>
<p class="source">Source : ${esc(f.source)}${f.miseAJour ? `, mise à jour du ${esc(f.miseAJour)}` : ''}. Cette fiche ne remplace pas un extrait Kbis délivré par le greffe.</p></article>`;
}
function brancher(z, d) {
  const msg = $('.retour', z), b = $('[data-act=pdf]', z), a = $('[data-act=alerte]', z);
  b.addEventListener('click', async () => { occupe(b, true, 'Préparation…'); try { await pdf(d.fiche); msg.textContent = 'La fiche est téléchargée.'; } catch { msg.textContent = 'Le PDF n’a pas pu être créé. Rechargez la page et réessayez.'; } occupe(b, false); });
  a?.addEventListener('click', async () => { occupe(a, true); const r = await api('alertes', { siren: d.fiche.siren }); if (r.ok) a.textContent = 'Alerte activée'; else occupe(a, false); msg.textContent = r.message; });
}
/* ─── PDF ─── */
const charger = () => window.jspdf ? Promise.resolve() : new Promise((ok, non) => { const s = document.createElement('script'); s.src = PDF; s.onload = ok; s.onerror = non; document.head.append(s); });
async function pdf(f) {
  await charger();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), G = 18, D = 192; let y = 40;
  const net = t => String(t ?? '').replace(/[\u202f\u00a0]/g, ' ').replace(/[’‘]/g, "'").replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/[–—]/g, '-');
  const encre = c => doc.setTextColor(...c), BLEU = [15, 31, 61], VERT = [15, 122, 67], GRIS = [86, 99, 122], NOIR = [20, 24, 33];
  const place = h => { if (y + h > 272) { doc.addPage(); y = 20; } };
  doc.setFillColor(...BLEU); doc.rect(0, 0, 210, 26, 'F'); encre([255, 255, 255]); doc.setFont('helvetica', 'bold').setFontSize(15).text('kbis-pascher.fr', G, 16);
  const m = new Date(); doc.setFont('helvetica', 'normal').setFontSize(9).text('Fiche entreprise, informations publiques', D, 12, { align: 'right' }).text(net(`Éditée le ${m.toLocaleDateString('fr-FR')} à ${m.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`), D, 18, { align: 'right' });
  encre(BLEU); doc.setFont('helvetica', 'bold').setFontSize(17); const t = doc.splitTextToSize(net(f.nom), D - G); doc.text(t, G, y); y += t.length * 7;
  encre(GRIS); doc.setFont('helvetica', 'normal').setFontSize(10).text(net(`SIREN ${siren(f.siren)}, ${f.actif ? 'en activité' : 'fermée' + (f.dateFermeture ? ' le ' + f.dateFermeture : '')}`), G, y); y += 9;
  const section = s => { place(20); doc.setDrawColor(...VERT).setLineWidth(.5).line(G, y, D, y); y += 6; encre(VERT); doc.setFont('helvetica', 'bold').setFontSize(11.5).text(net(s), G, y); y += 7; };
  const champ = (a, v) => { if (!v) return; doc.setFont('helvetica', 'normal').setFontSize(10); const l = doc.splitTextToSize(net(v), D - 75), h = Math.max(6, l.length * 5 + 1); place(h); encre(GRIS); doc.setFontSize(9).text(net(a), G, y); encre(NOIR); doc.setFontSize(10).text(l, 75, y); y += h; };
  section('Identité'); champ('Dénomination', f.nom); champ('SIREN', siren(f.siren)); champ('SIRET du siège', f.siret); champ('Forme juridique', f.forme); champ('Date de création', f.dateCreation); champ('Numéro de TVA', f.tva); champ('Catégorie', f.categorie);
  section('Activité et siège'); champ('Activité principale', f.activite + (f.naf ? ` (${f.naf})` : '')); champ('Adresse du siège', f.adresse); champ('Effectif', f.effectif + (f.effectifAnnee ? ` (${f.effectifAnnee})` : '')); champ('Établissements ouverts', f.etablissements ? String(f.etablissements) : '');
  if (f.dirigeants.length) { section(f.entrepreneurIndividuel ? 'Entrepreneur' : 'Dirigeants'); f.dirigeants.forEach(x => { doc.setFont('helvetica', 'normal').setFontSize(10); encre(NOIR); const l = doc.splitTextToSize(net(`${x.nom}, ${x.qualite}`), D - G), h = l.length * 5 + .6; place(h); doc.text(l, G, y); y += h; }); y += 3; }
  if (f.finances.length) { section('Chiffres publiés'); f.finances.forEach(x => champ('Exercice ' + x.annee, `Chiffre d'affaires : ${euros(x.ca)}. Résultat net : ${euros(x.resultat)}`)); }
  const p = doc.setFontSize(8).splitTextToSize(net(`Source : ${f.source}${f.miseAJour ? `, mise à jour du ${f.miseAJour}` : ''}. Document d'information établi à partir de données publiques. Il n'a pas la valeur d'un extrait Kbis, que seul le greffe du tribunal de commerce délivre (infogreffe.fr). kbis-pascher.fr, service édité par TOUTAVENDRE.`), D - G);
  place(22); y = Math.max(y + 6, 262); doc.setDrawColor(200, 205, 215).setLineWidth(.2).line(G, y, D, y); encre(GRIS); doc.text(p, G, y + 5);
  doc.save(`fiche-entreprise-${f.siren}.pdf`);
}
/* ─── Code reçu par e-mail ─── */
function etapeCode(f, email, envoi, suite, retour) {
  f.innerHTML = `<h2>Vérifiez vos e-mails</h2><p>${envoi.creation ? 'Un code à 6 chiffres vient d’être envoyé à' : 'Si un compte existe, un code à 6 chiffres vient d’être envoyé à'} <strong>${esc(email)}</strong>. Pensez à regarder les courriers indésirables.</p><div class="champ"><label for="code-recu">Code à 6 chiffres</label><input class="code" id="code-recu" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></div><button class="btn large" type="submit">Valider le code</button><p class="erreur" role="alert" hidden></p><p class="petit"><button type="button" class="lien" data-act="renvoyer">Envoyer un nouveau code</button> <button type="button" class="lien" data-act="retour">Changer d’adresse</button></p>`;
  f.hidden = false; $('input', f).focus();
  f.onsubmit = async e => { e.preventDefault(); erreur(f); const b = $('[type=submit]', f), code = $('input', f).value.replace(/\D/g, ''); if (code.length !== 6) return erreur(f, 'Tapez les 6 chiffres du code.'); occupe(b, true); const r = await api('connexion', { email, code }); if (r.ok) { suite(b); return; } occupe(b, false); erreur(f, r.message); };
  $('[data-act=renvoyer]', f).onclick = async e => { const b = e.target; occupe(b, true); const r = await api('code', envoi); occupe(b, false); erreur(f, r.ok ? '' : r.message); if (r.ok) b.textContent = 'Nouveau code envoyé'; };
  $('[data-act=retour]', f).onclick = () => { f.hidden = true; retour(); };
}
/* ─── Abonnement ─── */
async function abonnement(box) {
  const f = $('[data-etape=profil]', box), fc = $('[data-etape=code]', box); let compte = null;
  if (param('annule')) $('.annule', box).hidden = false;
  const payer = async (b, form) => { occupe(b, true, 'Ouverture du paiement…'); const r = await api('paiement', { cgv: true }); if (r.ok) { location.href = r.url; return; } if (r.actif) { location.href = '/mon-compte/?synchro=1'; return; } occupe(b, false); erreur(form, r.message); };
  f.addEventListener('submit', async e => {
    e.preventDefault(); erreur(f); const d = donnees(f), b = $('[type=submit]', f);
    if (!compte) { if (d.nom.length < 2) return erreur(f, 'Indiquez votre prénom et votre nom.'); if (!mailOk(d.email)) return erreur(f, 'Indiquez une adresse e-mail valide.'); }
    if (!d.cgv) return erreur(f, 'Merci d’accepter les conditions générales de vente.');
    if (compte) return payer(b, f);
    const envoi = { ...d, creation: true }; occupe(b, true); const r = await api('code', envoi); occupe(b, false);
    if (!r.ok) return erreur(f, r.message);
    f.hidden = true; etapeCode(fc, d.email, envoi, bt => payer(bt, fc), () => { f.hidden = false; });
  });
  if (connecte()) { const r = await api('compte'); if (r.ok) { compte = r; if (r.abonne) { box.innerHTML = '<p class="note">Votre abonnement est actif. <a href="/mon-compte/">Aller à mon compte</a></p>'; return; } $$('.profil', f).forEach(x => x.hidden = true); const n = $('.connecte', f); n.innerHTML = `Connecté avec <strong>${esc(r.email)}</strong>.${r.essaiPossible ? '' : ' Votre essai gratuit a déjà été utilisé : le premier mois est débité tout de suite.'}`; n.hidden = false; if (!r.essaiPossible) $('.texte-essai', f).textContent = 'L’abonnement coûte 39,90 € par mois, résiliable à tout moment.'; } }
}
/* ─── Mon compte ─── */
async function monCompte(box) {
  const etat = $('.etat', box), fe = $('[data-etape=email]', box), fc = $('[data-etape=code]', box), zone = $('.zone-compte', box), bienvenue = param('bienvenue'), synchro = bienvenue || param('synchro'); let essais = 0, message = '';
  const demander = () => { etat.textContent = ''; zone.innerHTML = ''; fc.hidden = true; fe.hidden = false; };
  fe.addEventListener('submit', async e => { e.preventDefault(); erreur(fe); const d = donnees(fe), b = $('[type=submit]', fe); if (!mailOk(d.email)) return erreur(fe, 'Indiquez une adresse e-mail valide.'); occupe(b, true); const r = await api('code', d); occupe(b, false); if (!r.ok) return erreur(fe, r.message); fe.hidden = true; etapeCode(fc, d.email, d, () => { fc.hidden = true; charger(); }, () => { fe.hidden = false; }); });
  async function charger() {
    const d = await api('compte' + (synchro ? '?synchro=1' : ''));
    if (d.statut === 401 || d.message && !d.ok && d.statut === 401) return demander();
    if (!d.ok) { etat.textContent = d.message; return; }
    if (bienvenue && !d.abonne && essais++ < 6) { etat.textContent = 'Confirmation de votre abonnement…'; setTimeout(charger, 2500); return; }
    etat.textContent = ''; if (location.search) history.replaceState({}, '', location.pathname); rendreCompte(d);
  }
  function rendreCompte(d) {
    const enCours = d.abonne && !d.resiliationPrevue;
    zone.innerHTML = `${bienvenue && d.abonne ? '<p class="note">Bienvenue ! Votre accès complet est ouvert.</p>' : ''}${bienvenue && !d.abonne ? '<p class="note">Votre paiement n’est pas encore confirmé. Rechargez cette page dans quelques minutes.</p>' : ''}
<section class="carte"><h2>Mon abonnement</h2><dl class="lignes">${ligne('Titulaire', `${d.nom}, ${d.email}`)}${ligne('Statut', d.statutTexte + (d.resiliationPrevue ? `, résilié : accès jusqu’au ${d.finEssai || d.finPeriode}` : ''))}${d.finEssai && !d.resiliationPrevue ? ligne('Fin de l’essai gratuit', `${d.finEssai}, ensuite ${d.prix} par mois`) : ''}${!d.finEssai && enCours ? ligne('Prochain paiement', `${d.finPeriode}, ${d.prix}`) : ''}</dl>
<div class="actions">${d.abonne ? '<a class="btn" href="/recherche/">Rechercher une entreprise</a>' : `<a class="btn" href="/abonnement/">${d.essaiPossible ? 'Commencer l’essai' : 'Reprendre l’abonnement'}</a>`}${d.aUnClientStripe ? '<button class="btn second" data-act="portail">Carte et factures</button>' : ''}${enCours ? '<button class="lien" data-act="resilier">Résilier mon abonnement</button>' : ''}${d.aUnClientStripe ? '<a class="lien" href="/retractation/">Renoncer au contrat ici</a>' : ''}</div>
<div class="note confirmer" hidden><p>${d.finEssai ? 'Vous gardez l’accès jusqu’à la fin de l’essai et vous ne payez rien.' : `Vous gardez l’accès jusqu’au ${esc(d.finPeriode)}. Il n’y aura plus de paiement.`}</p><div class="actions"><button class="btn" data-act="oui">Confirmer la résiliation</button><button class="lien" data-act="non">Garder mon abonnement</button></div></div><p class="retour" role="status">${esc(message)}</p></section>
<section class="carte"><h2>Mes alertes</h2>${!d.abonne ? '<p>Les alertes de changement sont comprises dans l’abonnement.</p>' : !d.alertes.length ? '<p>Vous ne surveillez aucune entreprise. Ouvrez une fiche, puis choisissez « Me prévenir si elle change ».</p>' : `<p>${pluriel(d.alertes.length, 'entreprise* surveillée*')} sur ${d.alertesMax}.</p><ul class="surveillees">${d.alertes.map(a => `<li><a href="/recherche/?siren=${esc(a.siren)}">${esc(a.nom || a.siren)}</a><span>depuis le ${esc(a.depuis)}</span><button class="lien" data-retirer="${esc(a.siren)}" aria-label="Retirer ${esc(a.nom)}">Retirer</button></li>`).join('')}</ul>`}</section>
${d.suivi ? `<section class="carte"><h2>Suivi du site</h2><p>${pluriel(d.suivi.comptes.length, 'compte*')}</p><div class="defile"><table class="chiffres"><thead><tr><th>Nom</th><th>E-mail</th><th>Statut</th><th>Fin</th></tr></thead><tbody>${d.suivi.comptes.map(c => `<tr><td>${esc(c.nom)}</td><td>${esc(c.email)}</td><td>${esc(c.statut)}</td><td>${esc(c.fin)}</td></tr>`).join('')}</tbody></table></div><h3>Journal</h3>${d.suivi.journal.map(j => `<div class="petit">${esc(j)}</div>`).join('')}</section>` : ''}
<section class="carte"><button class="lien" data-act="sortir">Me déconnecter</button></section>`;
    message = '';
    const msg = $('.retour', zone), act = (n, f) => $(`[data-act=${n}]`, zone)?.addEventListener('click', f), conf = $('.confirmer', zone);
    act('portail', async e => { const b = e.currentTarget; occupe(b, true); const r = await api('portail', {}); if (r.ok) location.href = r.url; else { occupe(b, false); msg.textContent = r.message; } });
    act('resilier', () => { conf.hidden = false; $('[data-act=oui]', conf).focus(); }); act('non', () => { conf.hidden = true; });
    act('oui', async e => { const b = e.currentTarget; occupe(b, true); const r = await api('resilier', {}); if (r.ok) { message = r.message; charger(); } else { occupe(b, false); msg.textContent = r.message; } });
    act('sortir', async () => { await api('deconnexion', {}); location.href = '/mon-compte/'; });
    $$('[data-retirer]', zone).forEach(b => b.addEventListener('click', async () => { b.disabled = true; await api('alertes', { siren: b.dataset.retirer, retirer: true }); charger(); }));
  }
  if (connecte() || synchro) charger(); else demander();
}
/* ─── Contact ─── */
function contact(box) {
  const f = $('form', box);
  f.addEventListener('submit', async e => { e.preventDefault(); erreur(f); const d = donnees(f), b = $('[type=submit]', f); if (d.nom.length < 2 || !mailOk(d.email) || d.message.length < 5) return erreur(f, 'Merci de remplir votre nom, un e-mail valide et votre message.'); occupe(b, true, 'Envoi…'); const r = await api('contact', d); if (r.ok) { f.innerHTML = `<p class="note" role="status">${esc(r.message)}</p>`; return; } occupe(b, false); erreur(f, r.message); });
}
/* ─── Rétractation : remplir, relire, confirmer ─── */
function retractation(box) {
  const f = $('form', box), suite = $('[type=submit]', f), conf = $('[data-act=confirmer]', f), modif = $('[data-act=modifier]', f), relire = $('.relire', f), champs = $$('input', f);
  $('[name=achat]', f).max = new Date().toISOString().slice(0, 10);
  const relecture = oui => { champs.forEach(c => c.readOnly = oui); suite.hidden = oui; conf.hidden = modif.hidden = relire.hidden = !oui; };
  f.addEventListener('submit', e => { e.preventDefault(); if (suite.hidden) return; erreur(f); const d = donnees(f);
    if (!/^(?=.*\p{L} \p{L})[\p{L}\p{M}' ’-]{3,100}$/u.test(d.nom)) return erreur(f, 'Écrivez votre prénom et votre nom, en lettres.'); if (!mailOk(d.email)) return erreur(f, 'Écrivez une adresse e-mail valide.'); if (!$('[name=achat]', f).validity.valid) return erreur(f, 'Vérifiez la date de souscription.');
    relecture(true); conf.focus(); });
  modif.addEventListener('click', () => { relecture(false); champs[0].focus(); });
  conf.addEventListener('click', async () => { erreur(f); occupe(conf, true, 'Envoi…'); const r = await api('retractation', donnees(f)); occupe(conf, false);
    if (!r.ok) { relecture(false); return erreur(f, r.message); }
    box.innerHTML = `<p class="note" role="status">Votre rétractation est enregistrée sous la référence <strong>${esc(r.reference)}</strong>. ${r.accuse ? 'L’accusé de réception vient de partir par e-mail.' : 'L’e-mail de confirmation n’est pas parti : notez cette référence.'}${r.arret ? ' Votre abonnement est arrêté : aucun nouveau paiement ne sera prélevé.' : ''}</p>`; });
}
const blocs = { recherche, abonnement, compte: monCompte, contact, retractation };
$$('[data-bloc]').forEach(b => blocs[b.dataset.bloc](b));
})();
