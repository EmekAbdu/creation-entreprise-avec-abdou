// Lecture du fichier Excel des professionnels (chargé seulement sur la page d'import)
import { readSheet } from 'read-excel-file/universal-single-thread';
import { versCentimes } from './outils.js';
import { MAX_IMPORT } from './config.js';

const simple = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const texte = v => String(v ?? '').trim();
const lisible = t => Object.assign(new Error(t), { lisible: t });
const COLONNES = { titre: 'titre', categorie: 'categorie', description: 'description', prix: 'prix', ville: 'ville', 'code postal': 'cp', telephone: 'tel' };

export async function lireAnnonces(fichier, cats, villeProfil) {
  if (fichier.size > 5 * 1024 * 1024) throw lisible('Ce fichier est trop lourd (5 Mo maximum).');
  const lignes = await readSheet(fichier);
  const debut = lignes.findIndex(l => l.some(c => simple(c) === 'titre') && l.some(c => simple(c) === 'description'));
  if (debut < 0) throw lisible('Les colonnes « Titre » et « Description » sont introuvables. Utilisez le modèle sans changer la ligne des titres.');
  const pos = {};
  lignes[debut].forEach((c, i) => { const k = Object.keys(COLONNES).find(n => simple(c) === n || simple(c).startsWith(n + ' ')); if (k && !(COLONNES[k] in pos)) pos[COLONNES[k]] = i; });
  const parNom = new Map(cats.map(c => [simple(c.nom), c.id]));
  const sortie = [];
  lignes.slice(debut + 1).forEach((l, n) => {
    const v = k => (pos[k] === undefined ? '' : l[pos[k]]);
    if (!l.some(c => texte(c))) return;
    const brut = v('prix');
    // Excel donne 1234.5 pour un nombre ; on arrondit au centime. Un texte comme « 1 200,50 € » est accepté aussi.
    const prixC = typeof brut === 'number' ? (brut >= 0 ? Math.round(brut * 100) : NaN) : versCentimes(texte(brut).replace(/€|eur(os?)?/gi, ''));
    let cp = texte(v('cp')).replace(/\s/g, ''); if (/^\d{4}$/.test(cp)) cp = '0' + cp; // Excel retire le zéro de 01000
    let tel = texte(v('tel')); if (/^[1-9]\d{8}$/.test(tel)) tel = '0' + tel;
    const champs = {
      titre: texte(v('titre')), categorie_id: parNom.get(simple(v('categorie'))), description: texte(v('description')),
      prix_centimes: prixC, ville: texte(v('ville')) || villeProfil || '', code_postal: cp || null, telephone: tel || null,
    };
    const erreurs = [];
    if (champs.titre.length < 3 || champs.titre.length > 100) erreurs.push('le titre doit faire de 3 à 100 caractères');
    if (!champs.categorie_id) erreurs.push(`catégorie inconnue « ${texte(v('categorie')) || 'vide'} »`);
    if (champs.description.length < 10 || champs.description.length > 4000) erreurs.push('la description doit faire de 10 à 4000 caractères');
    if (Number.isNaN(champs.prix_centimes)) erreurs.push(`prix illisible « ${texte(brut)} »`);
    if (!champs.ville) erreurs.push('la ville manque');
    if (champs.code_postal && !/^\d{5}$/.test(champs.code_postal)) erreurs.push('le code postal doit faire 5 chiffres');
    if (champs.telephone && champs.telephone.length > 20) erreurs.push('téléphone trop long');
    sortie.push({ ligne: debut + n + 2, champs, erreur: erreurs.join(' ; ') });
  });
  if (!sortie.length) throw lisible('Aucune annonce trouvée dans ce fichier.');
  if (sortie.length > MAX_IMPORT) throw lisible(`Ce fichier contient ${sortie.length} annonces. Le maximum est de ${MAX_IMPORT} par fichier : séparez-le en plusieurs.`);
  return sortie;
}
