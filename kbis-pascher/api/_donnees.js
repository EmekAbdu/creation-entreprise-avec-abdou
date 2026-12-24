// Données publiques : API Recherche d'entreprises (data.gouv.fr), Licence Ouverte 2.0
import { readFileSync } from 'node:fs';
import { Erreur, adresse } from './_commun.js';
const table = f => JSON.parse(readFileSync(new URL(`../donnees/${f}.json`, import.meta.url), 'utf8'));
const FORMES = table('categories-juridiques'), NAF = table('naf-rev2'), NAF25 = table('naf-2025');
const EFFECTIFS = { NN: 'Aucun salarié', '00': '0 salarié', '01': '1 ou 2 salariés', '02': '3 à 5 salariés', '03': '6 à 9 salariés', 11: '10 à 19 salariés', 12: '20 à 49 salariés', 21: '50 à 99 salariés', 22: '100 à 199 salariés', 31: '200 à 249 salariés', 32: '250 à 499 salariés', 41: '500 à 999 salariés', 42: '1 000 à 1 999 salariés', 51: '2 000 à 4 999 salariés', 52: '5 000 à 9 999 salariés', 53: '10 000 salariés et plus' };
const CATEGORIES = { PME: 'Petite ou moyenne entreprise', ETI: 'Entreprise de taille intermédiaire', GE: 'Grande entreprise' };
const forme = c => FORMES[c] || (c ? 'Catégorie juridique ' + c : '');
const naf = c => NAF[c] || NAF25[c] || '';
const jour = d => { const p = String(d || '').slice(0, 10).split('-'); return p.length === 3 ? p.reverse().join('/') : ''; };
const diffusible = e => (e.statut_diffusion ?? 'O') === 'O';

const cache = new Map();
async function api(params, frais = false) {
  const cle = new URLSearchParams(params).toString();
  const c = cache.get(cle);
  if (!frais && c && c.fin > Date.now()) return c.d;
  for (let essai = 0; ; essai++) {
    let r;
    try { r = await fetch(`${adresse('API_PUBLIQUE', 'https://recherche-entreprises.api.gouv.fr')}/search?${cle}`, { headers: { Accept: 'application/json', 'User-Agent': 'kbis-pascher.fr' }, signal: AbortSignal.timeout(12000) }); }
    catch { throw new Erreur('Le service de données publiques ne répond pas. Réessayez dans un instant.', 503); }
    if (r.status === 429 && essai < 2) { await new Promise(f => setTimeout(f, 1100)); continue; }
    if (r.status === 400) throw new Erreur('Cette recherche n’est pas possible. Essayez un autre nom ou un SIREN.', 400);
    if (!r.ok) throw new Erreur('Le service de données publiques est momentanément indisponible. Réessayez dans un instant.', 503);
    const d = await r.json().catch(() => null);
    if (!Array.isArray(d?.results)) throw new Erreur('Réponse illisible du service de données publiques.', 503);
    if (cache.size > 300) cache.clear();
    cache.set(cle, { d, fin: Date.now() + 3600e3 });
    return d;
  }
}

export async function rechercher(q, page) {
  const brut = q.replace(/\s+/g, '');
  if (/^\d{14}$/.test(brut)) q = brut.slice(0, 9); else if (/^\d{9}$/.test(brut)) q = brut;
  if (q.length < 3) throw new Erreur('Tapez au moins 3 caractères.');
  const d = await api({ q: q.slice(0, 100), page: String(page), per_page: '10' });
  return { total: d.total_results || 0, page: d.page || 1, pages: d.total_pages || 1, resultats: d.results.map(e => {
    const s = e.siege || {}, ok = diffusible(e);
    return { siren: e.siren || '', nom: ok ? e.nom_complet || e.nom_raison_sociale || '' : 'Entreprise non diffusible', forme: forme(e.nature_juridique), ville: ok ? [s.code_postal, s.libelle_commune].filter(Boolean).join(' ') : '', activite: naf(e.activite_principale), actif: (e.etat_administratif ?? 'A') === 'A' };
  }) };
}

export async function entreprise(siren, frais = false) {
  const d = await api({ q: siren, page: '1', per_page: '1' }, frais);
  const e = d.results.find(x => x.siren === siren);
  if (!e) throw new Erreur('Aucune entreprise ne porte ce numéro SIREN.', 404);
  return e;
}

const titre = s => s.toLowerCase().replace(/(^|[-\s'])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
function nomDirigeant(d) {
  if (d.type_dirigeant === 'personne morale') return `${d.denomination || ''}${d.siren ? ` (SIREN ${d.siren})` : ''}`.trim();
  return `${titre((d.prenoms || '').trim().split(/[\s,]+/)[0] || '')} ${(d.nom || '').toUpperCase()}`.trim();
}
function adresseSiege(s) {
  if (s.adresse) return s.adresse.replace(/\s+/g, ' ').trim();
  return [s.numero_voie, s.indice_repetition, s.type_voie, s.libelle_voie, s.code_postal, s.libelle_commune].filter(Boolean).join(' ');
}

export function fiche(e) {
  const s = e.siege || {}, ok = diffusible(e), ei = e.nature_juridique === '1000', dirigeants = [], vus = new Map();
  if (ok) for (const d of e.dirigeants || []) {
    const qualite = (d.qualite || '').trim() || (ei ? 'Entrepreneur individuel' : 'Dirigeant'), nom = nomDirigeant(d);
    if (!nom) continue;
    // Une même personne peut figurer deux fois (INSEE et INPI) : on ne la montre qu'une fois
    const k = nom.toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim();
    if (vus.has(k)) { const x = vus.get(k); if (qualite.length > x.qualite.length) x.qualite = qualite; continue; }
    const x = { nom, qualite }; vus.set(k, x); dirigeants.push(x);
  }
  const code = e.activite_principale || s.activite_principale || '';
  return {
    siren: e.siren || '', siret: ok ? s.siret || '' : '', nom: ok ? e.nom_complet || e.nom_raison_sociale || '' : 'Entreprise non diffusible', sigle: ok ? e.sigle || '' : '',
    diffusible: ok, forme: forme(e.nature_juridique), entrepreneurIndividuel: ei, actif: (e.etat_administratif ?? 'A') === 'A',
    dateCreation: jour(e.date_creation), dateFermeture: jour(e.date_fermeture), adresse: ok ? adresseSiege(s) : '', naf: code, activite: naf(code),
    effectif: EFFECTIFS[e.tranche_effectif_salarie] || 'Non renseigné', effectifAnnee: e.annee_tranche_effectif_salarie || '', categorie: CATEGORIES[e.categorie_entreprise] || '',
    tva: Array.isArray(e.tva) ? e.tva.join(', ') : typeof e.tva === 'string' ? e.tva : '', etablissements: e.nombre_etablissements_ouverts || 0, dirigeants,
    finances: Object.entries(e.finances || {}).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([annee, f]) => ({ annee, ca: f?.ca ?? null, resultat: f?.resultat_net ?? null })),
    miseAJour: jour(e.date_mise_a_jour), source: 'Annuaire des Entreprises (INSEE, INPI), données publiques, Licence Ouverte 2.0',
  };
}

/* ─── Alertes : ce que l'on surveille ─── */
export function empreinteEntreprise(e) {
  const f = fiche(e);
  return { nom: f.nom, actif: f.actif, adresse: f.adresse, forme: f.forme, activite: f.naf, dirigeants: f.dirigeants.map(d => `${d.nom}, ${d.qualite}`).sort(), fermeture: f.dateFermeture };
}
const NOMS = { nom: 'Dénomination', actif: 'État', adresse: 'Adresse du siège', forme: 'Forme juridique', activite: 'Activité (code NAF)', dirigeants: 'Dirigeants', fermeture: 'Date de fermeture' };
const lisible = v => typeof v === 'boolean' ? (v ? 'en activité' : 'fermée') : Array.isArray(v) ? v.join(' ; ') || 'non renseigné' : v || 'non renseigné';
export const differences = (a, b) => Object.keys(NOMS).filter(k => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null)).map(k => `- ${NOMS[k]}\n  avant : ${lisible(a[k])}\n  maintenant : ${lisible(b[k])}`);
