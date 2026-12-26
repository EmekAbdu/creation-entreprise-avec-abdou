// Informations que la loi ou les acheteurs attendent selon la catégorie. Elles s'écrivent en tête de la description.
const CLASSES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const HORS = 'Non concerné (terrain, garage, local sans chauffage…)';
const liste = (nom, titre, choix) => `<div class="champ"><label for="${nom}">${titre}</label><select id="${nom}" name="${nom}"><option value="">Choisissez</option>${choix.map(c => `<option>${c}</option>`).join('')}</select></div>`;
const texte = (nom, titre, exemple, aide = '') => `<div class="champ"><label for="${nom}">${titre}</label><input id="${nom}" name="${nom}" type="text" inputmode="numeric" maxlength="9" placeholder="${exemple}">${aide ? `<span class="aide">${aide}</span>` : ''}</div>`;

export function infosCategorieHtml(slug) {
  if (slug === 'vehicules') return liste('v_type', 'Vous vendez', ['Un véhicule', 'Une pièce ou un accessoire'])
    + texte('v_annee', 'Année de mise en circulation', 'Ex. 2018') + texte('v_km', 'Kilométrage au compteur', 'Ex. 85000')
    + liste('v_ct', 'Contrôle technique', ['Moins de 6 mois', 'À faire avant la vente', 'Non obligatoire pour ce véhicule'])
    + '<p class="aide">Pour une pièce ou un accessoire, laissez les trois dernières cases vides.</p>';
  if (slug === 'immobilier') return texte('i_surface', 'Surface en m²', 'Ex. 65')
    + liste('i_dpe', 'Classe énergie du diagnostic (DPE)', [...CLASSES, HORS]) + liste('i_ges', 'Classe climat du diagnostic (GES)', [...CLASSES, HORS])
    + '<p class="aide">Ces deux classes figurent sur le diagnostic de performance énergétique. Elles sont obligatoires dans une annonce de vente ou de location de logement.</p>';
  return '';
}

export function lireInfosCategorie(slug, lire) {
  const v = n => String(lire(n) || '').trim(), nombre = n => v(n).replace(/[\s.]/g, '');
  if (slug === 'vehicules') {
    if (!v('v_type')) return { erreur: 'Indiquez si vous vendez un véhicule ou une pièce.' };
    if (v('v_type') !== 'Un véhicule') return {};
    const an = Number(nombre('v_annee')), km = nombre('v_km');
    if (!(an >= 1900 && an <= new Date().getFullYear() + 1)) return { erreur: "Indiquez l'année de mise en circulation, par exemple 2018." };
    if (!/^\d{1,7}$/.test(km)) return { erreur: 'Indiquez le kilométrage au compteur, par exemple 85000.' };
    if (!v('v_ct')) return { erreur: 'Indiquez où en est le contrôle technique.' };
    return { texte: `Mise en circulation : ${an}\nKilométrage : ${Number(km).toLocaleString('fr-FR')} km\nContrôle technique : ${v('v_ct').toLowerCase()}` };
  }
  if (slug === 'immobilier') {
    const m = nombre('i_surface').replace(',', '.');
    if (!(Number(m) > 0)) return { erreur: 'Indiquez la surface en m².' };
    if (!v('i_dpe') || !v('i_ges')) return { erreur: 'Indiquez les classes énergie et climat du diagnostic.' };
    const lignes = [`Surface : ${m.replace('.', ',')} m²`];
    if (v('i_dpe') !== HORS) lignes.push(`Classe énergie (DPE) : ${v('i_dpe')}`);
    if (v('i_ges') !== HORS) lignes.push(`Classe climat (GES) : ${v('i_ges')}`);
    if (v('i_dpe') === HORS) lignes.push('Diagnostic énergétique : bien non concerné');
    return { texte: lignes.join('\n') };
  }
  return {};
}
