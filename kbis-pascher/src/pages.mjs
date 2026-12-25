// Contenu des pages. Les adresses sont celles de l'ancien site, pour garder le référencement.
import { articles } from './articles.mjs';
const lienExt = (u, t, c = '') => `<a${c ? ` class="${c}"` : ''} href="${u}" target="_blank" rel="noopener">${t}</a>`;
const barre = id => `<form class="barre" role="search" novalidate action="/recherche/" method="get">
<label class="vh" for="${id}">Nom d'entreprise, SIREN, SIRET ou dirigeant</label>
<input id="${id}" name="q" type="search" autocomplete="off" maxlength="100" placeholder="Nom, SIREN ou dirigeant" required>
<button class="btn" type="submit">Rechercher</button></form>`;
const piege = '<div class="piege" aria-hidden="true"><label>Site web<input name="site_web" tabindex="-1" autocomplete="off"></label></div>';
const l = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
const services = [['https://comptarapide.com', 'Comptarapide', 'Facturation, comptabilité et paie des petites entreprises.'], ['https://www.carteprobtp.fr', 'CartePro BTP', 'Badges d’entreprise avec QR code pour vos équipes.'], ['https://toutavendre.fr', 'toutavendre.fr', 'Petites annonces partout en France.'], ['https://kbisgratuit.fr', 'Kbis gratuit', 'Où obtenir un extrait Kbis au tarif officiel, ou gratuitement.']];
const dateLongue = d => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
export { articles, dateLongue };

export const pages = [
{ url: '/', titre: 'Vérifier une entreprise : fiche SIREN gratuite et alertes | kbis-pascher.fr', desc: 'Recherchez une entreprise par nom, SIREN ou dirigeant : identité, dirigeants, adresse, activité, chiffres publiés. 5 fiches gratuites par jour, en PDF.', html: `
<section class="ouverture"><div class="cadre ouverture-in">
<div><h1>Vérifiez une entreprise avant de vous engager</h1>
<p class="chapo">Tapez un nom, un SIREN ou un dirigeant. Sa fiche s’affiche tout de suite.</p>
${barre('q-accueil')}
<p class="aide">5 fiches gratuites par jour, sans inscription.</p></div>
<figure class="exemple"><div class="papier">
<div class="papier-tete"><strong>ELECTRICITE DE FRANCE (EDF)</strong><span class="etat-ok">En activité</span></div>
<dl class="lignes">${l('SIREN', '552 081 317')}${l('Forme juridique', 'SA à conseil d’administration')}${l('Création', '01/01/1955')}${l('Siège', 'Avenue de Wagram, 75008 Paris')}${l('Activité', 'Production d’électricité')}${l('Effectif', '10 000 salariés et plus')}${l('Chiffre d’affaires 2024', '118 690 000 000 €')}</dl>
</div><figcaption>Exemple de fiche, données publiques. <a href="/recherche/?siren=552081317">Ouvrir la fiche complète</a></figcaption></figure>
</div></section>

<section class="bloc"><div class="cadre deux">
<div><h2>Ce que vous voyez sur chaque fiche</h2><p>De quoi répondre à une question simple : cette entreprise existe-t-elle vraiment, et qui la dirige ?</p></div>
<dl class="definitions">
<div><dt>Son identité</dt><dd>Dénomination, forme juridique, SIREN, SIRET du siège, numéro de TVA et date de création.</dd></div>
<div><dt>Son état</dt><dd>En activité ou fermée, avec la date de fermeture.</dd></div>
<div><dt>Ses dirigeants</dt><dd>Leur nom et leur fonction.</dd></div>
<div><dt>Son activité</dt><dd>Activité principale, adresse du siège et tranche d’effectif.</dd></div>
<div><dt>Ses chiffres</dt><dd>Chiffre d’affaires et résultat, quand l’entreprise les a publiés.</dd></div>
</dl></div></section>

<section class="bloc fond"><div class="cadre deux inverse">
<figure class="exemple"><div class="papier courrier"><p class="objet">Une entreprise a changé</p>
<p><strong>Votre fournisseur</strong> (exemple)</p>
<dl class="lignes">${l('Dirigeant, avant', 'Mme Martin, gérante')}${l('Dirigeant, maintenant', 'M. Bernard, gérant')}${l('Siège, avant', 'Lyon')}${l('Siège, maintenant', 'Marseille')}</dl></div><figcaption>Exemple d’alerte reçue par e-mail.</figcaption></figure>
<div><h2>Soyez prévenu quand une entreprise change</h2><p>Avec l’abonnement, choisissez jusqu’à 50 entreprises : clients, fournisseurs, sous-traitants. Nous relisons leurs données publiques chaque jour et nous vous écrivons si l’adresse, les dirigeants, l’activité ou l’état changent.</p><p><a class="btn" href="/abonnement/">Essayer les alertes</a></p></div>
</div></section>

<section class="bloc" id="tarifs"><div class="cadre">
<div class="tete"><h2>Gratuit pour vérifier, abonnement pour surveiller</h2></div>
<div class="tarifs"><table><thead><tr><th scope="col"><span class="vh">Ce qui est compris</span></th><th scope="col">Sans compte<strong>0 €</strong></th><th scope="col">Abonnement<strong>39,90 € <small>par mois</small></strong></th></tr></thead><tbody>
<tr><th scope="row">Fiches d’entreprises</th><td>5 par jour</td><td>Illimitées</td></tr>
<tr><th scope="row">Fiche en PDF</th><td>Oui</td><td>Oui</td></tr>
<tr><th scope="row">Alertes de changement</th><td>Non</td><td>50 entreprises</td></tr>
<tr><th scope="row">Essai gratuit</th><td>Pas nécessaire</td><td>48 heures, carte demandée</td></tr>
<tr><th scope="row">Résiliation</th><td>Rien à résilier</td><td>En un clic, à tout moment</td></tr></tbody></table></div>
<p class="rang"><a class="btn" href="/abonnement/">Commencer l’essai</a><a class="btn second" href="/recherche/">Rechercher gratuitement</a></p>
<p class="petit">TVA non applicable, art. 293 B du CGI. Aucun débit pendant l’essai, rappel par e-mail la veille de la fin.</p>
</div></section>

<section class="bloc fond"><div class="cadre deux">
<div><h2>D’où viennent les données</h2></div>
<div class="prose"><p>Du répertoire Sirene de l’INSEE et du Registre national des entreprises de l’INPI, diffusés par l’Annuaire des Entreprises de l’État.</p><p>La date de mise à jour figure sur chaque fiche. Une entreprise qui a demandé la non-diffusion apparaît sans ses informations personnelles.</p></div>
</div></section>

<section class="bloc"><div class="cadre deux">
<div><h2>Besoin d’un Kbis officiel ?</h2></div>
<div class="prose"><p>Seul le greffe du tribunal de commerce délivre un extrait Kbis. Il se commande sur Infogreffe. Nos fiches ne le remplacent pas quand une administration ou une banque vous en demande un.</p><p><a href="/commander-un-kbis-officiel/">Où commander un Kbis officiel</a></p></div>
</div></section>

<section class="bloc fond"><div class="cadre deux">
<div><h2>Questions fréquentes</h2></div>
<div class="faq">
<details><summary>Les données sont-elles fiables ?</summary><p>Elles sont affichées telles que les registres publics les publient. Elles sont donc aussi à jour que ces registres.</p></details>
<details><summary>Puis-je résilier quand je veux ?</summary><p>Oui, en un clic depuis votre compte. Si vous résiliez pendant l’essai de 48 h, vous ne payez rien.</p></details>
<details><summary>Ma carte est-elle débitée pendant l’essai ?</summary><p>Non. Vous recevez un rappel la veille. Sans résiliation, le premier paiement de 39,90 € a lieu à la fin des 48 h.</p></details>
<details><summary>Faut-il un mot de passe ?</summary><p>Non. Pour vous connecter, vous recevez un code à 6 chiffres par e-mail.</p></details>
<details><summary>Qui édite ce site ?</summary><p>TOUTAVENDRE, entreprise immatriculée en France. Voir les <a href="/mentions-legales/">mentions légales</a>. Ce site n’est pas un site de l’administration.</p></details>
</div></div></section>

<section class="bloc"><div class="cadre">
<div class="tete"><h2>Guides pour créer et gérer une entreprise</h2><p><a href="/blog/">Voir tous les guides</a></p></div>
<ul class="guides">${['immatriculation-au-rcs-tout-ce-quil-faut-savoir-en-2026', 'sarl-vs-sas-quelle-difference-et-comment-choisir-en-2026', 'auto-entrepreneur-ou-sasu-que-choisir-en-2026', 'capital-social-quel-montant-choisir-pour-votre-entreprise-en-2026'].map(s => articles.find(a => a.slug === s)).map(a => `<li><a href="/${a.slug}/">${a.titre}</a></li>`).join('')}</ul>
</div></section>

<section class="bloc fond"><div class="cadre deux">
<div><h2>Nos autres services</h2><p>Des sites du même éditeur que kbis-pascher.fr.</p></div>
<ul class="services">${services.map(([u, n, t]) => `<li>${lienExt(u, n)}<span>${t}</span></li>`).join('')}</ul>
</div></section>` },

{ url: '/recherche/', menu: 'recherche', js: true, titre: 'Recherche SIREN : trouver une entreprise par nom ou dirigeant | kbis-pascher.fr', desc: 'Trouvez une entreprise française par son nom, son SIREN, son SIRET ou le nom de son dirigeant. Données publiques INSEE et INPI, fiche PDF gratuite.', html: `
<section class="page"><div class="cadre etroit"><h1>Rechercher une entreprise</h1>
<div data-bloc="recherche">${barre('q')}
<p class="aide">Exemples : <a href="/recherche/?siren=552081317">552 081 317</a> ou <a href="/recherche/?q=boulangerie+nemours">boulangerie nemours</a></p>
<p class="etat" role="status" aria-live="polite"></p><div class="resultats"></div><div class="zone-fiche"></div>
<noscript><p class="note">Activez JavaScript pour utiliser la recherche.</p></noscript></div></div></section>` },

{ url: '/abonnement/', menu: 'abonnement', js: true, titre: 'Abonnement 39,90 €/mois, essai gratuit 48 h | kbis-pascher.fr', desc: "Fiches entreprises illimitées et alertes par e-mail en cas de changement. Essai gratuit 48 h, aucun débit pendant l'essai, résiliation en un clic.", html: `
<section class="page"><div class="cadre deux haut">
<div><h1>Essai gratuit 48 h, puis 39,90 € par mois</h1>
<ul class="liste"><li>Fiches d’entreprises illimitées, en PDF</li><li>Alertes par e-mail quand une entreprise change, jusqu’à 50 entreprises</li><li>Aucun débit pendant les 48 h, avec un rappel la veille de la fin</li><li>Résiliation en un clic depuis votre compte</li></ul>
<p class="petit">TVA non applicable, art. 293 B du CGI. Vous payez par carte sur la page sécurisée de Stripe : nous ne voyons jamais votre numéro de carte.</p></div>
<div data-bloc="abonnement"><p class="note annule" hidden>Paiement interrompu : rien n’a été débité. Vous pouvez reprendre quand vous voulez.</p>
<form class="formulaire" data-etape="profil" novalidate>
<div class="champ profil"><label for="a-nom">Prénom et nom</label><input id="a-nom" name="nom" autocomplete="name" maxlength="100"></div>
<div class="champ profil"><label for="a-email">E-mail</label><input id="a-email" name="email" type="email" autocomplete="email" maxlength="254"></div>
<div class="champ profil"><label for="a-ent">Entreprise <span>(facultatif)</span></label><input id="a-ent" name="entreprise" autocomplete="organization" maxlength="120"></div>
<div class="champ profil"><label for="a-siren">SIREN de votre entreprise <span>(facultatif)</span></label><input id="a-siren" name="siren" inputmode="numeric" maxlength="11"></div>
<p class="note connecte" hidden></p>${piege}
<label class="case"><input type="checkbox" name="cgv"><span>J’accepte les <a href="/cgv/" target="_blank">conditions générales de vente</a>. ${'<span class="texte-essai">Après l’essai, l’abonnement continue à 39,90 € par mois, résiliable à tout moment.</span>'}</span></label>
<button class="btn large" type="submit">Continuer</button><p class="erreur" role="alert" hidden></p>
<p class="petit profil">Déjà un compte ? <a href="/mon-compte/">Se connecter</a></p></form>
<form class="formulaire" data-etape="code" hidden novalidate></form></div>
</div></section>` },

{ url: '/mon-compte/', js: true, noindex: true, titre: 'Mon compte | kbis-pascher.fr', desc: 'Connectez-vous pour gérer votre abonnement, vos factures et vos alertes.', html: `
<section class="page"><div class="cadre etroit"><h1>Mon compte</h1><div data-bloc="compte"><p class="etat" role="status" aria-live="polite">Chargement…</p>
<form class="formulaire" data-etape="email" hidden novalidate><p>Entrez votre e-mail : nous vous envoyons un code à 6 chiffres. Il n’y a pas de mot de passe.</p>
<div class="champ"><label for="c-email">E-mail</label><input id="c-email" name="email" type="email" autocomplete="email" maxlength="254"></div>${piege}
<button class="btn large" type="submit">Recevoir mon code</button><p class="erreur" role="alert" hidden></p><p class="petit">Pas encore de compte ? <a href="/abonnement/">Essai gratuit de 48 h</a></p></form>
<form class="formulaire" data-etape="code" hidden novalidate></form><div class="zone-compte"></div></div></div></section>` },

{ url: '/contact/', menu: 'contact', js: true, titre: 'Contact | kbis-pascher.fr', desc: 'Une question sur kbis-pascher.fr ou votre abonnement ? Écrivez-nous, réponse sous 24 h ouvrées.', html: `
<section class="page"><div class="cadre deux haut"><div><h1>Écrivez-nous</h1><p>Avec le formulaire ou à <a href="mailto:info@kbis-pascher.fr">info@kbis-pascher.fr</a>. Nous répondons sous 24 h ouvrées.</p><p>Pour résilier, inutile de nous écrire : un clic suffit depuis <a href="/mon-compte/">votre compte</a>.</p><p>Pour un extrait Kbis officiel, adressez-vous au greffe par ${lienExt('https://www.infogreffe.fr/', 'Infogreffe')}.</p></div>
<div data-bloc="contact"><form class="formulaire" novalidate>
<div class="champ"><label for="k-nom">Votre nom</label><input id="k-nom" name="nom" autocomplete="name" maxlength="100"></div>
<div class="champ"><label for="k-email">Votre e-mail</label><input id="k-email" name="email" type="email" autocomplete="email" maxlength="254"></div>
<div class="champ"><label for="k-sujet">Sujet</label><select id="k-sujet" name="sujet"><option>Question sur l'abonnement</option><option>Résiliation ou facture</option><option>Donnée d'une entreprise</option><option>Autre question</option></select></div>
<div class="champ"><label for="k-msg">Message</label><textarea id="k-msg" name="message" rows="6" maxlength="5000"></textarea></div>${piege}
<button class="btn large" type="submit">Envoyer le message</button><p class="erreur" role="alert" hidden></p></form></div></div></section>` },

{ url: '/retractation/', js: true, noindex: true, titre: 'Renoncer au contrat | kbis-pascher.fr', desc: 'Formulaire de rétractation en ligne de kbis-pascher.fr.', html: `
<section class="page"><div class="cadre etroit"><h1>Renoncer au contrat</h1>
<p>Vous avez souscrit l’abonnement à titre personnel, il y a 14 jours ou moins ? Vous pouvez vous rétracter ici, sans frais et sans donner de motif. L’accusé de réception arrive par e-mail.</p>
<div data-bloc="retractation"><form class="formulaire" novalidate>
<div class="champ"><label for="r-nom">Prénom et nom</label><input id="r-nom" name="nom" autocomplete="name" maxlength="100"></div>
<div class="champ"><label for="r-email">E-mail de votre compte</label><input id="r-email" name="email" type="email" autocomplete="email" maxlength="254"></div>
<div class="champ"><label for="r-achat">Date de souscription <span>(facultatif)</span></label><input id="r-achat" name="achat" type="date" min="2026-01-01"></div>
<p class="note">Je vous notifie ma rétractation du contrat portant sur l’abonnement kbis-pascher.fr.</p>
<p class="relire" role="status" hidden>Relisez vos informations, puis confirmez.</p>
<div class="actions"><button class="btn large" type="submit">Continuer</button><button class="btn large" type="button" data-act="confirmer" hidden>Confirmer la rétractation</button><button class="lien" type="button" data-act="modifier" hidden>Modifier</button></div><p class="erreur" role="alert" hidden></p></form></div>
<p class="petit" style="margin-top:18px">Vous êtes professionnel ? Vous pouvez <a href="/mon-compte/">résilier en un clic</a> à tout moment. Voir aussi nos <a href="/cgv/#retractation">conditions de vente</a>.</p></div></section>` },

{ url: '/commander-un-kbis-officiel/', titre: 'Commander un extrait Kbis officiel | kbis-pascher.fr', desc: "L'extrait Kbis officiel est délivré par le greffe du tribunal de commerce sur Infogreffe. Vérifiez gratuitement une entreprise avec notre fiche SIREN.", html: `
<section class="page"><div class="cadre etroit prose"><h1>Obtenir un extrait Kbis officiel</h1>
<p>Seuls les greffes des tribunaux de commerce délivrent l’extrait Kbis officiel. Vous le commandez directement sur Infogreffe, le site des greffes. kbis-pascher.fr n’encaisse rien pour ce document.</p>
<p>${lienExt('https://www.infogreffe.fr/', 'Commander sur Infogreffe', 'btn')}</p>
<h2>Vous dirigez la société ?</h2><p>Le dirigeant d’une société commerciale obtient gratuitement le Kbis de sa propre société sur ${lienExt('https://www.monidenum.fr', 'MonIdenum')}, le service des greffes.</p>
<h2>Vous voulez seulement vérifier une entreprise ?</h2><p>Notre <a href="/recherche/">recherche</a> affiche gratuitement ses informations publiques.</p></div></section>` },
];
