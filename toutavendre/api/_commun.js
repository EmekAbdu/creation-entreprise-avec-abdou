// Fonctions serveur partagées (jamais envoyées au navigateur)
export const SUPABASE_URL = 'https://fkdypqncaharqjqpsoaw.supabase.co';
export const SUPABASE_PUBLIC_KEY = 'sb_publishable_BcYZ1QUq1ySltnQnsIJhng_gYCfJgoR';
export const SITE_URL = 'https://toutavendre.fr';

// Options payantes : prix en centimes, toujours sous le minimum relevé chez leboncoin (décembre 2026)
export const OPTIONS = {
  remontee: { centimes: 349, nom: 'Remontée en tête de liste', jours: 0 },
  urgent: { centimes: 199, nom: 'Logo « Urgent » pendant 30 jours', jours: 30 },
  une_7j: { centimes: 449, nom: 'À la une pendant 7 jours', jours: 7 },
  une_30j: { centimes: 1090, nom: 'À la une pendant 30 jours', jours: 30 },
};

export function cleServeur() { return process.env.SUPABASE_SECRET_KEY || ''; }
export function cleStripe() { return process.env.STRIPE_SECRET_KEY || ''; }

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
  if (!r.ok) throw new Error(`Base ${r.status}: ${texte.slice(0, 200)}`);
  return texte ? JSON.parse(texte) : null;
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
