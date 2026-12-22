// Réglages du site. La clé ci-dessous est la clé publique de Supabase :
// elle est faite pour être dans le navigateur, la sécurité est assurée par les règles de la base.
export const SUPABASE_URL = 'https://fkdypqncaharqjqpsoaw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_BcYZ1QUq1ySltnQnsIJhng_gYCfJgoR';

export const SITE = {
  code: 'toutavendre',
  nom: 'toutavendre',
  domaine: 'toutavendre.fr',
  devise: 'EUR',
  langue: 'fr-FR',
  editeur: {
    nom: 'Abdurrahman CAKIR, entrepreneur individuel (TOUTAVENDRE)',
    adresse: '23 square Beauregard, 77140 Nemours',
    siren: '903 341 949',
    siret: '903 341 949 00019',
    rcs: 'RCS Melun',
    whatsapp: '+33 7 45 28 18 28',
  },
};

export const PAR_PAGE = 30;
// Limites aussi appliquées par la base de données (migration 6)
export const PHOTOS_GRATUITES = 5; // particulier, dans les catégories où le pack est payant
export const MAX_PHOTOS = 15;
export const MAX_IMPORT = 200;
