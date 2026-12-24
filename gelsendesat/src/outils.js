import { SITE } from './config.js';

// Kullanıcı metnini göstermeden önce güvenli hale getirir
export function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const fmtPrix = new Intl.NumberFormat(SITE.langue, { style: 'currency', currency: SITE.devise, maximumFractionDigits: 0 });
const fmtPrixCts = new Intl.NumberFormat(SITE.langue, { style: 'currency', currency: SITE.devise });

export function prix(centimes) {
  if (centimes === null || centimes === undefined) return 'Fiyat sorunuz';
  if (centimes === 0) return 'Ücretsiz';
  return centimes % 100 === 0 ? fmtPrix.format(centimes / 100) : fmtPrixCts.format(centimes / 100);
}

// "12,50" veya "1.200" -> kuruş (tam sayı). Boş -> null.
export function versCentimes(texte) {
  // Türkçe yazım: 1.250,50 -> 1250.50
  let t = String(texte ?? '').replace(/\s/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (t === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  const [e, d = ''] = t.split('.');
  return Number(e) * 100 + Number((d + '00').slice(0, 2));
}

export function depuis(dateIso) {
  const d = new Date(dateIso);
  const maintenant = new Date();
  const jours = Math.floor((new Date(maintenant.toDateString()) - new Date(d.toDateString())) / 86400000);
  const heure = d.toLocaleTimeString(SITE.langue, { hour: '2-digit', minute: '2-digit' });
  if (jours === 0) return `bugün, ${heure}`;
  if (jours === 1) return `dün, ${heure}`;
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

// Fotoğrafı göndermeden önce küçültür (en uzun kenar 1600 px, webp)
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
  if (/Invalid login credentials/i.test(m)) return 'E-posta adresi veya şifre hatalı.';
  if (/User already registered/i.test(m)) return 'Bu e-posta adresiyle zaten bir hesap var. Giriş yapın.';
  if (/Password should be at least/i.test(m)) return 'Şifre en az 8 karakter olmalıdır.';
  if (/weak/i.test(m) && /password/i.test(m)) return 'Bu şifre çok basit. Daha uzun bir şifre seçin.';
  if (/limite_photos/.test(m)) return 'Bu ilan için en fazla fotoğraf sayısına ulaşıldı.';
  if (/rate limit/i.test(m)) return 'Çok fazla deneme. Birkaç dakika sonra tekrar deneyin.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
  if (/row-level security/i.test(m)) return 'İşlem reddedildi: bu işlem için yetkiniz yok.';
  return 'Bir hata oluştu. Tekrar deneyin. (' + m + ')';
}
