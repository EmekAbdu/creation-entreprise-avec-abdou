import { SITE } from './config.js';
import { esc } from './outils.js';

const E = SITE.editeur;
const MAJ = '25 décembre 2026';

function page(main, titreDoc, html, maj = MAJ) {
  document.title = `${titreDoc} — toutavendre`;
  main.innerHTML = `<article class="texte-legal">${html}<p class="petit gris" style="margin-top:2em">Dernière mise à jour : ${maj}</p></article>`;
}

export function mentions(main) {
  page(main, 'Mentions légales', `
  <h1>Mentions légales</h1>
  <h2>Éditeur du site</h2>
  <p>Le site ${esc(SITE.domaine)} est édité par ${esc(E.nom)}.<br>
  Adresse : ${esc(E.adresse)}<br>
  SIREN : ${esc(E.siren)} · SIRET : ${esc(E.siret)} · ${esc(E.rcs)}<br>
  Directeur de la publication : Abdurrahman CAKIR<br>
  E-mail : <a href="mailto:contact@toutavendre.fr">contact@toutavendre.fr</a><br>
  Téléphone (WhatsApp) : ${esc(E.whatsapp)}<br>
  Vous pouvez aussi utiliser le <a href="/contact">formulaire de contact</a>.</p>
  <h2>Hébergement</h2>
  <p>Site : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.<br>
  Base de données et photos : Supabase Inc., serveurs situés à Francfort (Allemagne).<br>
  Paiements : Stripe Payments Europe, Ltd. (Irlande).</p>
  <h2>Contenus publiés par les utilisateurs</h2>
  <p>Les annonces, photos et messages sont publiés sous la seule responsabilité de leurs auteurs. Pour ces contenus, toutavendre agit en qualité d'hébergeur : nous retirons promptement tout contenu manifestement illicite qui nous est signalé. Pour signaler une annonce, utilisez le lien « Signaler cette annonce » présent sur chaque annonce, ou le <a href="/contact">formulaire de contact</a>.</p>
  <h2>Propriété intellectuelle</h2>
  <p>Le nom et le logo toutavendre, ainsi que la présentation du site, sont protégés. Toute reproduction sans autorisation est interdite.</p>`, '26 décembre 2026');
}

export function cgu(main) {
  page(main, "Conditions générales d'utilisation", `
  <h1>Conditions générales d'utilisation</h1>
  <p>Ces conditions s'appliquent à toute personne qui utilise le site ${esc(SITE.domaine)} (ci-après « le site »), édité par ${esc(E.nom)}. En créant un compte ou en publiant une annonce, vous les acceptez.</p>
  <h2>1. Ce que propose le site</h2>
  <p>Le site permet de publier et de consulter des petites annonces, et d'échanger avec les autres membres par une messagerie. La consultation des annonces, la création d'un compte et le dépôt d'annonce par un particulier sont gratuits. Sont payants : la publication des annonces des professionnels, les photos supplémentaires dans certaines catégories et les options de visibilité (article 6).</p>
  <p>toutavendre n'est ni vendeur ni acheteur : les ventes se concluent directement entre les membres, qui fixent librement le prix et les conditions. Le site n'encaisse aucun paiement et ne garantit pas les objets ou services proposés.</p>
  <h2>2. Votre compte</h2>
  <p>Il faut avoir au moins 18 ans pour créer un compte. Vous devez donner une adresse e-mail valide et garder votre mot de passe secret. Vous êtes responsable de ce qui est fait avec votre compte.</p>
  <h2>3. Particuliers et professionnels</h2>
  <p>Si vous vendez dans le cadre d'une activité professionnelle, vous devez l'indiquer dans votre compte (choix « Professionnel ») et renseigner votre numéro SIRET. Vous respectez alors les obligations du droit de la consommation envers vos acheteurs (information sur le prix, garanties, droit de rétractation pour la vente à distance, etc.). Le site indique sur chaque annonce si le vendeur est un particulier ou un professionnel.</p>
  <h2>4. Vos annonces</h2>
  <ul>
    <li>L'annonce doit décrire un bien ou un service réel, que vous avez le droit de vendre, avec un prix réel.</li>
    <li>Les photos doivent être les vôtres ou libres de droits, et montrer l'objet proposé.</li>
    <li>Une annonce de particulier comprend 5 photos gratuites. Selon la catégorie, 10 photos de plus sont gratuites ou payantes (voir les <a href="/tarifs">tarifs</a>). Les photos ajoutées mais non payées ne sont pas publiées et sont effacées après 30 jours.</li>
    <li>Une annonce de professionnel comprend 15 photos.</li>
    <li>Une annonce avec photos est visible par les autres seulement quand toutes ses photos ont été vérifiées (article 8).</li>
    <li>L'annonce doit respecter les <a href="/regles-de-diffusion">règles de diffusion</a> et la loi.</li>
    <li>Vous restez propriétaire de vos textes et photos. Vous autorisez toutavendre à les afficher sur le site et à les partager pour faire connaître votre annonce, tant qu'elle est en ligne. Vous acceptez aussi que la mention « toutavendre.fr » soit ajoutée en petit sur les photos publiées. Le site ne garde pas la version sans mention : conservez vos originaux.</li>
    <li>L'annonce d'un particulier reste en ligne jusqu'à ce qu'il la marque vendue, la retire ou la supprime. L'annonce d'un professionnel reste en ligne 60 jours, ou tant que son forfait est en cours. Elle peut ensuite être renouvelée.</li>
    <li>Une annonce payée ne peut pas être déplacée vers une catégorie plus chère.</li>
  </ul>
  <h2>5. Classement des annonces</h2>
  <p>Les résultats sont classés de l'annonce la plus récente à la plus ancienne, selon la date de publication ou de la dernière remontée payante, sauf si vous choisissez un tri par prix. Les annonces « À la une » sont affichées dans des emplacements réservés grâce à une option payante et portent la mention « À la une ».</p>
  <h2>6. Services payants</h2>
  <p>Les prix sont ceux de la page <a href="/tarifs">Tarifs</a> au jour de la commande. Ils sont en euros ; la TVA n'est pas applicable (article 293 B du Code général des impôts). Le prix exact est toujours affiché avant le paiement.</p>
  <ul>
    <li><strong>Photos supplémentaires</strong> (particuliers) : un seul paiement par annonce, pour 10 photos de plus. Le pack est lié à la catégorie de l'annonce.</li>
    <li><strong>Annonce professionnelle</strong> : 60 jours de publication, sans renouvellement automatique.</li>
    <li><strong>Forfait Pro</strong> (professionnels) : jusqu'à 200 annonces en ligne en même temps. Il est payé d'avance chaque mois et se renouvelle chaque mois jusqu'à ce que vous l'arrêtiez. Vous pouvez l'arrêter à tout moment dans « Mon compte » : il reste valable jusqu'à la fin du mois payé, et les annonces publiées avec le forfait ne sont ensuite plus visibles. Si un paiement est refusé, les annonces cessent d'être visibles quelques jours après la fin du dernier mois payé. Un changement de prix vous est annoncé par e-mail au moins 30 jours avant ; vous pouvez alors arrêter le forfait.</li>
    <li><strong>Options de visibilité</strong> : remontée en tête de liste (appliquée une fois, immédiatement), logo « Urgent » pendant 30 jours, « À la une » pendant 7 ou 30 jours avec une remontée en tête de liste.</li>
  </ul>
  <p><strong>Offre de lancement.</strong> Pendant le lancement du site, la publication des annonces professionnelles est offerte pour 60 jours. L'offre prend fin quand le nombre d'annonces en ligne prévu est atteint, ou plus tôt sur décision de l'éditeur ; la page Tarifs indique si elle est en cours. Les annonces déjà publiées gratuitement vont au bout de leurs 60 jours. Leur première prolongation payante à l'unité bénéficie de la remise affichée sur la page de publication. Rien n'est débité automatiquement à la fin de la période offerte.</p>
  <p>Le paiement se fait par carte bancaire via Stripe ; toutavendre n'a jamais accès à vos données bancaires. Le service commence dès la confirmation du paiement et une facture est disponible dans « Mon compte ». En commandant, vous demandez son exécution immédiate. Pour un service rendu en une fois, vous reconnaissez perdre votre droit de rétractation une fois le service rendu (article L221-28 du Code de la consommation). Aucun service payant ne garantit la vente. Si l'annonce est supprimée par son auteur ou retirée pour non-respect des règles, le service n'est pas remboursé. Si toutes les photos d'un pack sont refusées par erreur, ou en cas de problème de paiement, contactez-nous par le <a href="/contact">formulaire de contact</a>.</p>
  <p><strong>Rétractation.</strong> Si vous achetez à titre personnel, vous avez 14 jours à compter de l'achat pour vous rétracter, sans donner de motif, tant que le service n'est pas entièrement rendu (par exemple une option de 30 jours). Le formulaire en ligne est gratuit et accessible en bas de chaque page : <a href="/retractation"><strong>Renoncer au contrat ici</strong></a>. Un accusé de réception vous est envoyé par e-mail. Nous vous remboursons dans les 14 jours ; la partie du service déjà fournie à votre demande reste due, au prorata.</p>
  <h2>7. Messagerie</h2>
  <p>La messagerie sert uniquement à échanger au sujet d'une annonce. Sont interdits : la publicité, les messages en masse, les insultes, les demandes de paiement hors de toute vente réelle et les tentatives d'arnaque.</p>
  <h2>8. Vérification des photos, signalement et modération</h2>
  <p>Les photos sont vérifiées avant la publication de l'annonce. Un outil automatique recherche les contenus interdits (nudité, violence, armes, produits interdits, symboles haineux, documents personnels). Si le contrôle est bon, l'annonce est publiée aussitôt. En cas de doute, une personne de notre équipe regarde la photo et décide. Une photo dont le caractère sexuel ou violent ne fait presque aucun doute est refusée automatiquement. La raison d'un refus est indiquée dans « Mes annonces » : vous pouvez remplacer la photo, ou demander qu'une personne réexamine la décision par le <a href="/contact">formulaire de contact</a>.</p>
  <p>Chaque annonce comporte un lien « Signaler cette annonce ». Nous examinons les signalements et pouvons retirer ou bloquer une annonce, ou suspendre un compte, en cas de non-respect de ces conditions, des règles de diffusion ou de la loi. Une annonce bloquée est indiquée comme telle dans « Mes annonces ». Vous pouvez nous demander les raisons d'une décision, ou la contester, par le <a href="/contact">formulaire de contact</a>.</p>
  <h2>9. Responsabilité</h2>
  <p>Pour les contenus publiés par les membres, toutavendre est hébergeur. La vérification des photos avant publication sert à écarter les contenus interdits : elle ne garantit ni l'exactitude des annonces, ni la qualité ou l'origine des objets. toutavendre retire promptement les contenus manifestement illicites qui lui sont signalés. toutavendre ne peut pas être tenu responsable des ventes conclues entre membres, ni de la qualité, de la conformité ou de la livraison des biens. Nous faisons le nécessaire pour que le site fonctionne, sans pouvoir garantir l'absence d'interruption.</p>
  <h2>10. Données personnelles</h2>
  <p>Voir la page <a href="/confidentialite">Données personnelles</a>.</p>
  <h2>11. Fermeture du compte</h2>
  <p>Vous pouvez demander la suppression de votre compte à tout moment par le <a href="/contact">formulaire de contact</a>. Vos annonces, photos et messages sont alors supprimés, sous réserve des données que la loi nous oblige à conserver.</p>
  <h2>12. Modification des conditions</h2>
  <p>Ces conditions peuvent évoluer. La date de mise à jour figure en bas de page. Les nouvelles conditions s'appliquent dès leur publication.</p>
  <h2>13. Droit applicable</h2>
  <p>Ces conditions sont soumises au droit français. En cas de désaccord, contactez-nous d'abord pour trouver une solution amiable.</p>`);
}

export function regles(main) {
  page(main, 'Règles de diffusion', `
  <h1>Règles de diffusion des annonces</h1>
  <p>Ces règles protègent les acheteurs et les vendeurs. Une annonce qui ne les respecte pas peut être retirée sans préavis.</p>
  <p>Les photos sont vérifiées avant la publication. Tant qu'une photo n'est pas validée, l'annonce n'est pas visible par les autres.</p>
  <h2>Une annonce = un objet ou un service réel</h2>
  <ul>
    <li>Un seul objet ou un seul lot par annonce, dans la bonne catégorie.</li>
    <li>Un prix réel : pas de prix symbolique pour attirer l'attention (1 €, 123 €…), sauf don à 0 €.</li>
    <li>Des photos de l'objet vendu, sans texte publicitaire ni coordonnées dessus.</li>
    <li>Pas de doublon : ne publiez pas plusieurs fois la même annonce.</li>
    <li>Pas de lien vers d'autres sites ni de publicité pour une entreprise dans le texte, sauf dans la catégorie Services pour les professionnels (voir ci-dessous).</li>
  </ul>
  <h2>Professionnels : présenter votre activité dans Services</h2>
  <p>Un compte professionnel peut faire connaître son activité dans la catégorie Services, aux conditions suivantes.</p>
  <ul>
    <li>L'annonce décrit un service que vous proposez vraiment, avec son prix, un prix de départ ou la mention « sur devis ».</li>
    <li>Vous pouvez citer le nom de votre entreprise et l'adresse de votre propre site. Pas de lien raccourci ni de lien vers le site de quelqu'un d'autre.</li>
    <li>L'image peut être votre logo ou un visuel qui présente le service.</li>
    <li>Une annonce par service. Un même service peut avoir plusieurs annonces seulement si chacune s'adresse à une clientèle différente, avec un texte différent.</li>
    <li>Si le site ou le service appartient à l'éditeur de toutavendre, l'annonce le dit.</li>
    <li>Pour une activité réglementée, vous devez avoir le diplôme, l'autorisation ou l'assurance exigés par la loi.</li>
  </ul>
  <h2>Ce qui est interdit</h2>
  <ul>
    <li>Armes, munitions et explosifs ; drogues et produits stupéfiants.</li>
    <li>Médicaments et dispositifs médicaux soumis à prescription.</li>
    <li>Alcool et tabac, y compris cigarettes électroniques et recharges.</li>
    <li>Contrefaçons, copies, objets volés ou dont vous n'êtes pas propriétaire.</li>
    <li>Animaux vivants (non acceptés pour le moment).</li>
    <li>Billets de spectacle ou de sport revendus plus cher que leur prix d'origine.</li>
    <li>Contenus à caractère sexuel, violent, haineux ou discriminatoire.</li>
    <li>Annonces d'emploi discriminatoires ou proposant un travail non déclaré.</li>
    <li>Données personnelles d'une autre personne sans son accord.</li>
    <li>Toute offre trompeuse ou illégale.</li>
  </ul>
  <h2>Pour vendre et acheter sans risque</h2>
  <ul>
    <li>Rencontrez-vous de préférence dans un lieu public et vérifiez l'objet avant de payer.</li>
    <li>Ne communiquez jamais de code de carte bancaire, de code reçu par SMS ni de mot de passe.</li>
    <li>Méfiez-vous des acheteurs qui proposent de payer plus que le prix ou par un intermédiaire inconnu.</li>
    <li>En cas de doute, signalez l'annonce ou le membre avec le lien prévu.</li>
  </ul>`, '24 décembre 2026');
}

export function confidentialite(main) {
  page(main, 'Données personnelles', `
  <h1>Données personnelles</h1>
  <h2>Qui est responsable de vos données ?</h2>
  <p>${esc(E.nom)}, ${esc(E.adresse)}. Pour toute question : <a href="/contact">formulaire de contact</a>.</p>
  <h2>Quelles données et pourquoi ?</h2>
  <ul>
    <li><strong>Compte</strong> : adresse e-mail, mot de passe (enregistré sous forme chiffrée), nom affiché, ville, statut particulier ou professionnel et SIRET. Pour créer et gérer votre compte (exécution du contrat).</li>
    <li><strong>Annonces et photos</strong> : pour les publier (exécution du contrat). Elles sont visibles par tous tant qu'elles sont en ligne.</li>
    <li><strong>Vérification des photos</strong> : chaque photo est analysée automatiquement avant la publication pour écarter les contenus interdits, puis regardée par une personne en cas de doute (intérêt légitime : protéger les visiteurs du site). Nous gardons le résultat du contrôle, pas une copie de la photo. L'analyse ne sert pas à reconnaître les personnes.</li>
    <li><strong>Messages</strong> : pour permettre les échanges entre membres (exécution du contrat). Seuls les deux membres de la conversation peuvent les lire sur le site. Ils peuvent être communiqués aux autorités si la loi l'exige.</li>
    <li><strong>Téléphone</strong> : seulement si vous le donnez dans une annonce, pour être montré aux membres connectés.</li>
    <li><strong>Signalements, messages de contact et demandes des professionnels</strong> : pour la modération et pour vous répondre (intérêt légitime et obligations légales). Une demande de contact sans suite est effacée au plus tard un an après.</li>
    <li><strong>Demandes de rétractation</strong> : nom, e-mail, service, date d'achat, date et heure de réception. Pour traiter la demande et en garder la preuve (obligation légale). Conservées 5 ans.</li>
    <li><strong>E-mails de service</strong> : pour prévenir un professionnel que ses annonces arrivent à échéance (exécution du contrat).</li>
    <li><strong>Paiements</strong> : service acheté, montant, date, identifiant du paiement Stripe, nom et adresse de facturation, SIRET pour un professionnel, pour rendre le service et pour la comptabilité (obligation légale, conservation 10 ans, même après la fermeture du compte).</li>
    <li><strong>Données techniques de connexion</strong> : pour la sécurité du site et pour répondre aux obligations légales des hébergeurs.</li>
  </ul>
  <p>Votre adresse e-mail n'est jamais affichée sur le site. Nous ne vendons pas vos données et nous n'utilisons pas de publicité ciblée.</p>
  <h2>Combien de temps ?</h2>
  <p>Les données du compte sont conservées tant que le compte existe. Une annonce supprimée est effacée avec ses photos. Les données permettant d'identifier l'auteur d'un contenu sont conservées un an après sa publication, comme la loi l'impose aux hébergeurs.</p>
  <h2>Qui les reçoit ?</h2>
  <p>Seuls nos prestataires techniques, pour faire fonctionner le site : Supabase (base de données et photos, serveurs en Allemagne), Vercel (affichage du site, société américaine ; les transferts hors de l'Union européenne sont encadrés par les garanties prévues par le RGPD), OpenAI (analyse automatique des photos et lecture des textes d'annonces collés, par l'intermédiaire de Vercel, société américaine ; seule la photo est transmise, sans votre nom ni votre annonce ; si vous collez le texte d'une annonce pour remplir le formulaire, ce texte est transmis aussi, tel que vous l'avez collé ; nous demandons que rien ne soit conservé après l'analyse), Hostinger (e-mails du site) et Stripe (paiement des services payants : Stripe reçoit directement vos données de carte, toutavendre n'y a pas accès). Lorsque vous saisissez une ville dans une annonce, le texte tapé est envoyé au service public geo.api.gouv.fr pour proposer les communes.</p>
  <h2>Cookies</h2>
  <p>Le site n'utilise ni cookie publicitaire ni outil de mesure d'audience. Il enregistre seulement dans votre navigateur les informations nécessaires pour vous garder connecté. Ces informations sont indispensables au service et ne demandent pas de consentement.</p>
  <h2>Vos droits</h2>
  <p>Vous pouvez accéder à vos données, les corriger, les faire effacer, en limiter l'utilisation, vous y opposer et les récupérer. Vous pouvez modifier vous-même vos informations dans « Mon compte ». Pour les autres demandes, écrivez-nous par le <a href="/contact">formulaire de contact</a>. Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (cnil.fr).</p>`);
}
