// Fonctions serveur partagées (jamais envoyées au navigateur)
export const SUPABASE_URL = 'https://fkdypqncaharqjqpsoaw.supabase.co';
export const SUPABASE_PUBLIC_KEY = 'sb_publishable_BcYZ1QUq1ySltnQnsIJhng_gYCfJgoR';
export const SITE_URL = 'https://toutavendre.fr';

// Options payantes : prix en centimes, toujours sous le minimum relevé chez leboncoin (décembre 2026)
export const OPTIONS = {
  remontee: { centimes: 79, nom: 'Remontée en tête de liste' },
  urgent: { centimes: 199, nom: 'Logo « Urgent » pendant 30 jours' },
  une_7j: { centimes: 449, nom: 'À la une pendant 7 jours' },
  une_30j: { centimes: 1090, nom: 'À la une pendant 30 jours' },
};
// Les prix des photos supplémentaires et des annonces professionnelles sont dans la base (table categories)
export const FORFAIT = { centimes: 2990, nom: 'Forfait Pro mensuel' };

// Espaces ou retours à la ligne ajoutés par un copier-coller : retirés
export function cleServeur() { return (process.env.SUPABASE_SECRET_KEY || '').trim(); }
export function cleStripe() { return (process.env.STRIPE_SECRET_KEY || '').trim(); }
// Aide au diagnostic quand une clé est refusée : décrit sa forme, jamais son contenu
const forme = c => `${c.length} caractères, début ${c.startsWith('sb_secret_') ? 'correct' : 'incorrect'}${c.startsWith('sb_publishable_') ? ' (clé publique)' : c.startsWith('eyJ') ? ' (ancienne clé)' : ''}${/[^\x21-\x7e]/.test(c) ? ', contient des caractères anormaux (clé masquée ?)' : ''}`;

export async function utilisateurDepuisJeton(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_PUBLIC_KEY, Authorization: auth } });
  if (!r.ok) return null;
  return r.json();
}

export async function base(chemin, options = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${chemin}`, {
    ...options,
    headers: { apikey: cleServeur(), Authorization: `Bearer ${cleServeur()}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(options.headers || {}) },
  });
  const texte = await r.text();
  if (r.status === 401) console.error('Clé SUPABASE_SECRET_KEY refusée :', forme(cleServeur()));
  if (!r.ok) throw new Error(`Base ${r.status}: ${texte.slice(0, 200)}`);
  return texte ? JSON.parse(texte) : null;
}

// Fichiers (stockage Supabase), avec la clé du serveur
const cheminFichier = (espace, chemin) => `${SUPABASE_URL}/storage/v1/object/${espace}/${chemin.split('/').map(encodeURIComponent).join('/')}`;
const enTetes = () => ({ apikey: cleServeur(), Authorization: `Bearer ${cleServeur()}` });

export async function lireFichier(espace, chemin) {
  const r = await fetch(cheminFichier(espace, chemin), { headers: enTetes() });
  if (!r.ok) throw new Error(`Lecture photo ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
export async function ecrireFichier(espace, chemin, octets, type) {
  const r = await fetch(cheminFichier(espace, chemin), { method: 'POST', headers: { ...enTetes(), 'Content-Type': type, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }, body: octets });
  if (!r.ok) throw new Error(`Écriture photo ${r.status}: ${(await r.text()).slice(0, 150)}`);
}
export async function supprimerFichier(espace, chemin) {
  const r = await fetch(cheminFichier(espace, chemin), { method: 'DELETE', headers: enTetes() });
  if (!r.ok) console.error('Suppression photo', r.status);
}

export async function stripe(chemin, params = null) {
  const r = await fetch(`https://api.stripe.com/v1/${chemin}`, {
    method: params ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${cleStripe()}`, ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: params ? new URLSearchParams(params).toString() : undefined,
  });
  const json = await r.json();
  if (!r.ok) throw new Error(`Stripe ${r.status}: ${json?.error?.message || ''}`);
  return json;
}

export function repondre(res, statut, corps) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(statut).json(corps);
}

export async function lireCorps(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
