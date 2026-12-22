import { SITE } from './config.js';

// Échappe le texte saisi par les utilisateurs avant de l'afficher
export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const fmtPrix = new Intl.NumberFormat(SITE.langue, { style: 'currency', currency: SITE.devise, maximumFractionDigits: 0 });
const fmtPrixCts = new Intl.NumberFormat(SITE.langue, { style: 'currency', currency: SITE.devise });

export function prix(centimes) {
  if (centimes === null || centimes === undefined) return 'Prix à discuter';
  if (centimes === 0) return 'Gratuit';
  return centimes % 100 === 0 ? fmtPrix.format(centimes / 100) : fmtPrixCts.format(centimes / 100);
}

// "12,50" ou "12.50" ou "1 200" -> centimes (entier). Vide -> null.
export function versCentimes(texte) {
  const t = String(texte ?? '').replace(/\s/g, '').replace(',', '.');
  if (t === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  const [e, d = ''] = t.split('.');
  return Number(e) * 100 + Number((d + '00').slice(0, 2));
}

// SIRET : 14 chiffres avec clé de contrôle (La Poste a sa propre règle)
export function siretValide(s) {
  if (!/^\d{14}$/.test(s) || /^0+$/.test(s)) return false;
  let somme = 0, chiffres = 0;
  for (let i = 0; i < 14; i++) {
    let n = Number(s[i]); chiffres += n;
    if (i % 2 === 0) { n *= 2; if (n > 9) n -= 9; }
    somme += n;
  }
  return somme % 10 === 0 || (s.startsWith('356000000') && chiffres % 5 === 0);
}

export function depuis(dateIso) {
  const d = new Date(dateIso);
  const maintenant = new Date();
  const jours = Math.floor((new Date(maintenant.toDateString()) - new Date(d.toDateString())) / 86400000);
  const heure = d.toLocaleTimeString(SITE.langue, { hour: '2-digit', minute: '2-digit' });
  if (jours === 0) return `aujourd'hui, ${heure}`;
  if (jours === 1) return `hier, ${heure}`;
  return d.toLocaleDateString(SITE.langue, { day: 'numeric', month: 'long', year: d.getFullYear() === maintenant.getFullYear() ? undefined : 'numeric' });
}

export function moisAnnee(dateIso) {
  return new Date(dateIso).toLocaleDateString(SITE.langue, { month: 'long', year: 'numeric' });
}

export function $(sel, racine = document) { return racine.querySelector(sel); }
export function $$(sel, racine = document) { return [...racine.querySelectorAll(sel)]; }

export function message(texte, type = 'ok') {
  let zone = document.getElementById('messages-flash');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'messages-flash';
    zone.setAttribute('role', 'status');
    document.body.appendChild(zone);
  }
  const el = document.createElement('div');
  el.className = `flash flash-${type}`;
  el.textContent = texte;
  zone.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}

// Réduit une photo avant l'envoi (côté le plus long : 1600 px, format webp)
export async function reduirePhoto(fichier, max = 1600) {
  const img = await createImageBitmap(fichier);
  const ratio = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(img, 0, 0, w, h);
  const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.82));
  return blob || fichier;
}

export function erreurLisible(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e);
  if (/Invalid login credentials/i.test(m)) return 'Adresse e-mail ou mot de passe incorrect.';
  if (/User already registered/i.test(m)) return 'Un compte existe déjà avec cette adresse e-mail. Connectez-vous.';
  if (/Password should be at least/i.test(m)) return 'Le mot de passe doit contenir au moins 8 caractères.';
  if (/weak/i.test(m) && /password/i.test(m)) return 'Ce mot de passe est trop simple. Choisissez-en un plus long.';
  if (/limite_photos_categorie/.test(m)) return "Cette annonce a plus de 5 photos. Dans cette catégorie, il faut d'abord en retirer, ou garder la catégorie actuelle.";
  if (/limite_photos/.test(m)) return 'Nombre maximum de photos atteint pour cette annonce.';
  if (/categorie_payee/.test(m)) return "Cette catégorie coûte plus cher que celle que vous avez payée. Déposez plutôt une nouvelle annonce.";
  if (/limite_forfait/.test(m)) return 'Votre forfait est complet : retirez une annonce avant de remettre celle-ci en ligne.';
  if (/rate limit/i.test(m)) return 'Trop de tentatives. Réessayez dans quelques minutes.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Connexion impossible. Vérifiez votre accès à internet et réessayez.';
  if (/row-level security/i.test(m)) return "Action refusée : vous n'avez pas le droit de faire cela.";
  return 'Une erreur est survenue. Réessayez. (' + m + ')';
}
