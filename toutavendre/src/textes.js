// Textes de présentation lus par les moteurs de recherche et par les visiteurs.
// Utilisés à la fois par le site (navigateur) et par le serveur (api/page.js).
export const T = {
  code: 'toutavendre', nom: 'toutavendre', url: 'https://toutavendre.fr', langue: 'fr-FR', locale: 'fr_FR', devise: 'EUR', image: 'https://toutavendre.fr/partage.png',
  dossier: 'annonces', champTri: 'remontee_le', expire: true,
  accueil: { titre: "toutavendre — Petites annonces gratuites : achat, vente d'occasion entre particuliers", desc: "Site de petites annonces gratuites : déposez votre annonce en 2 minutes et vendez d'occasion partout en France. Voitures, immobilier, meubles, téléphones, vêtements, entre particuliers et professionnels.",
    h1: 'Achetez et vendez partout en France', texte: "Petites annonces entre particuliers et professionnels. Le dépôt est gratuit pour les particuliers : quelques photos, un prix, votre ville, et l'annonce part en ligne après vérification des photos." },
  toutes: { titre: "Toutes les annonces d'occasion en France", desc: "Les dernières petites annonces déposées partout en France par des particuliers et des professionnels. Filtrez par catégorie, par ville et par prix.", h1: 'Toutes les annonces' },
  categories: {
    vehicules: { titre: "Véhicules d'occasion : voitures, motos, utilitaires", texte: "Voitures, motos, utilitaires, caravanes et pièces détachées d'occasion, vendus par des particuliers et des professionnels partout en France. Demandez le certificat de situation administrative et le contrôle technique avant d'acheter." },
    immobilier: { titre: 'Immobilier : ventes et locations', texte: "Maisons, appartements, terrains et locaux à vendre ou à louer partout en France. Visitez toujours le bien avant de verser de l'argent, même pour réserver." },
    multimedia: { titre: "Téléphones, ordinateurs et consoles d'occasion", texte: "Smartphones, ordinateurs, consoles, télévisions et appareils photo d'occasion. Allumez l'appareil devant le vendeur et vérifiez qu'il n'est lié à aucun compte." },
    maison: { titre: "Meubles, électroménager et jardin d'occasion", texte: "Canapés, tables, électroménager, décoration, bricolage et jardin d'occasion. Demandez les dimensions et prévoyez le transport avant de vous déplacer." },
    mode: { titre: "Vêtements, chaussures et accessoires d'occasion", texte: "Vêtements, chaussures, sacs, montres et bijoux d'occasion pour femmes, hommes et enfants. Demandez la taille exacte et une photo de l'étiquette." },
    loisirs: { titre: "Sport, livres, musique et jeux d'occasion", texte: "Vélos, matériel de sport, livres, instruments, jeux et objets de collection d'occasion, entre passionnés, partout en France." },
    'materiel-pro': { titre: "Matériel professionnel d'occasion", texte: "Outillage, équipement de chantier, matériel de restaurant, de bureau ou de magasin d'occasion, pour les artisans et les entreprises." },
    services: { titre: 'Services : artisans, aide et prestations', texte: "Travaux, déménagement, cours, aide administrative, informatique : des prestations proposées par des particuliers et des professionnels. Demandez un devis écrit avant de commencer." },
    emploi: { titre: "Offres d'emploi", texte: "Offres d'emploi publiées par des entreprises et des particuliers employeurs. Un recruteur sérieux ne demande jamais d'argent à un candidat." },
    divers: { titre: 'Annonces diverses', texte: "Tout ce qui ne rentre pas dans les autres catégories, d'occasion ou neuf, partout en France." },
  },
  pages: {
    '/professionnels': ['Vendeurs professionnels : publiez vos annonces', 'Publiez vos annonces de professionnel sur toutavendre : import depuis un fichier, forfait mensuel, visibilité partout en France.'],
    '/tarifs': ['Tarifs des annonces', "Dépôt gratuit pour les particuliers. Prix des options et des annonces professionnelles sur toutavendre, affichés clairement."],
    '/cgu': ["Conditions générales d'utilisation", "Conditions générales d'utilisation du site de petites annonces toutavendre.fr."],
    '/regles-de-diffusion': ['Règles de diffusion des annonces', "Ce qu'il est possible de vendre sur toutavendre.fr, ce qui est interdit, et comment les photos sont vérifiées."],
    '/mentions-legales': ['Mentions légales', 'Éditeur, hébergeur et contact du site toutavendre.fr.'],
    '/confidentialite': ['Données personnelles', 'Quelles données toutavendre.fr utilise, pourquoi, combien de temps, et comment exercer vos droits.'],
    '/contact': ['Nous contacter', "Une question, un problème avec une annonce ? Écrivez à l'équipe de toutavendre.fr."],
  },
  mots: { accueil: 'Accueil', introuvable: "Cette annonce n'est plus disponible", autres: 'Voir les autres annonces', prixLibre: 'Prix à discuter', categories: 'Catégories', dernieres: 'Dernières annonces', deposer: 'Déposer une annonce', aucune: 'Aucune annonce dans cette catégorie pour le moment.', gratuit: 'Gratuit', a: v => (/^partout/i.test(v) ? ', partout en France' : ` à ${v}`), pro: 'Vendeur professionnel', part: 'Vendeur particulier', suffixe: 'annonces' },
};
export const texteCategorie = c => T.categories[c?.slug] || { titre: c?.nom || '', texte: '' };
export const lienCategorie = c => (c?.slug ? `/${T.dossier}/${c.slug}` : '/recherche');
