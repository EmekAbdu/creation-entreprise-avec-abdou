// Icônes d'une seule couleur (trait), dessinées pour le site
const s = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICONES = {
  ev: s('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  loupe: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  coeur: s('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  bulle: s('<path d="M4 5h16v11H9l-5 4z"/>'),
  personne: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  liste: s('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
  plus: s('<path d="M12 5v14M5 12h14"/>'),
  gauche: s('<path d="m15 18-6-6 6-6"/>'),
  droite: s('<path d="m9 18 6-6-6-6"/>'),
  lieu: s('<path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'),
  photo: s('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 7"/>'),
  drapeau: s('<path d="M5 21V4h11l-2 4 2 4H5"/>'),
  tel: s('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  partage: s('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
  // Catégories
  vehicules: s('<path d="M3 13l2-5h14l2 5v5h-3M6 18H3v-5h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>'),
  immobilier: s('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  multimedia: s('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'),
  maison: s('<path d="M4 11h16v6H4zM6 17v3M18 17v3M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/>'),
  mode: s('<path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z"/>'),
  loisirs: s('<circle cx="12" cy="12" r="9"/><path d="M12 3a14 14 0 0 1 0 18M3 12h18"/>'),
  'materiel-pro': s('<path d="M14 7l3-3 3 3-3 3M17 4l-9 9"/><path d="M5 14l5 5-2 2-5-5z"/>'),
  services: s('<path d="M15 4a5 5 0 0 0-4.6 7L4 17.4V20h2.6l6.4-6.4A5 5 0 0 0 19.7 7L16.5 10 14 7.5 17 4.3A5 5 0 0 0 15 4z"/>'),
  emploi: s('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'),
  divers: s('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
};
Object.assign(ICONES, { vasita: ICONES.vehicules, emlak: ICONES.immobilier, elektronik: ICONES.multimedia, 'ev-bahce': ICONES.maison, giyim: ICONES.mode, hobi: ICONES.loisirs, 'is-makineleri': ICONES['materiel-pro'], hizmetler: ICONES.services, 'is-ilanlari': ICONES.emploi, diger: ICONES.divers });
