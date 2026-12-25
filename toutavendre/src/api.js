import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY, SITE, PAR_PAGE } from './config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

function ok({ data, error, count }) {
  if (error) throw error;
  return count !== undefined && count !== null ? { data, count } : data;
}

// ---------- Compte ----------
export async function utilisateur() {
  const { data } = await sb.auth.getSession();
  return data.session?.user || null;
}

export async function monProfil() {
  const u = await utilisateur();
  if (!u) return null;
  const { data } = await sb.from('profils').select('*').eq('id', u.id).maybeSingle();
  return data;
}

export async function inscrire({ email, motDePasse, pseudo, ville, pro = false, siret = null }) {
  const r = await sb.auth.signUp({ email, password: motDePasse, options: { data: { pseudo, site: SITE.code, ville: ville || null, pro, siret } } });
  if (r.error) throw r.error;
  if (!r.data.session) return { confirmer: true };
  const { error } = await sb.from('profils').insert({ id: r.data.user.id, site: SITE.code, pseudo, ville: ville || null, pro, siret: pro ? siret : null });
  if (error) throw error;
  return { confirmer: false };
}

export async function connecter(email, motDePasse) {
  const { error } = await sb.auth.signInWithPassword({ email, password: motDePasse });
  if (error) throw error;
  // Profil manquant (cas d'une inscription confirmée plus tard) : on le crée
  const u = await utilisateur();
  const p = await monProfil();
  if (!p) {
    const m = u.user_metadata || {};
    const pseudo = m.pseudo || u.email.split('@')[0].slice(0, 40);
    const pro = m.pro === true && /^\d{14}$/.test(m.siret || '');
    await sb.from('profils').insert({ id: u.id, site: SITE.code, pseudo: pseudo.length >= 2 ? pseudo : 'Membre', ville: m.ville || null, pro, siret: pro ? m.siret : null });
  }
}

export async function deconnecter() { await sb.auth.signOut(); }

export async function motDePasseOublie(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/nouveau-mot-de-passe` });
  if (error) throw error;
}

export async function changerMotDePasse(motDePasse) {
  const { error } = await sb.auth.updateUser({ password: motDePasse });
  if (error) throw error;
}

export async function majProfil(champs) {
  const u = await utilisateur();
  return ok(await sb.from('profils').update(champs).eq('id', u.id).select().single());
}

// ---------- Catégories ----------
let cacheCategories = null;
export async function categories() {
  if (!cacheCategories) {
    cacheCategories = ok(await sb.from('categories').select('*').eq('site', SITE.code).order('ordre'));
  }
  return cacheCategories;
}

// ---------- Annonces ----------
const CHAMPS_LISTE = 'id,titre,prix_centimes,ville,code_postal,cree_le,remontee_le,a_la_une_jusqu,urgent_jusqu,statut,verif,expire_le,forfait,categorie_id,vendeur_id,photos(chemin,ordre,verif),profils!annonces_vendeur_id_fkey(pseudo,pro)';

// Annonces visibles de tous : en ligne, photos vérifiées, et pas expirées (professionnels)
const enLigne = req => req.eq('site', SITE.code).eq('statut', 'en_ligne').eq('verif', 'validee')
  .or(`expire_le.is.null,expire_le.gt.${new Date().toISOString()}`);
export const estActive = a => !a.expire_le || new Date(a.expire_le) > new Date();

export function urlPhoto(chemin) {
  return sb.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
}

export function premierePhoto(a) {
  const p = (a.photos || []).filter(x => !x.verif || x.verif === 'validee').sort((x, y) => x.ordre - y.ordre)[0];
  return p ? urlPhoto(p.chemin) : null;
}

// Ajoute à chaque photo son adresse d'affichage. Une photo pas encore validée est dans l'espace privé :
// seuls son auteur et l'administrateur obtiennent une adresse, valable une heure.
export async function avecAdresses(photos) {
  const liste = (photos || []).slice().sort((x, y) => x.ordre - y.ordre);
  const privees = liste.filter(p => p.verif && p.verif !== 'validee');
  const signees = {};
  if (privees.length) {
    const { data } = await sb.storage.from('photos-attente').createSignedUrls(privees.map(p => p.chemin), 3600);
    for (const d of data || []) if (d.signedUrl) signees[d.path] = d.signedUrl;
  }
  return liste.map(p => ({ ...p, url: !p.verif || p.verif === 'validee' ? urlPhoto(p.chemin) : (signees[p.chemin] || '') }));
}

function nettoyerRecherche(q) {
  // Retire les caractères qui ont un sens particulier pour le filtre
  return q.replace(/[%,()*\\]/g, ' ').trim().slice(0, 80);
}

export async function chercher({ q, cat, ville, min, max, tri = 'recent', page = 1, pro }) {
  const champs = pro ? CHAMPS_LISTE.replace('profils!annonces_vendeur_id_fkey(', 'profils!annonces_vendeur_id_fkey!inner(') : CHAMPS_LISTE;
  let req = enLigne(sb.from('annonces').select(champs, { count: 'exact' }));
  if (pro === 'pro') req = req.eq('profils.pro', true);
  if (pro === 'particulier') req = req.eq('profils.pro', false);
  if (q) {
    const mots = nettoyerRecherche(q).split(/\s+/).filter(Boolean);
    for (const m of mots) req = req.or(`titre.ilike.%${m}%,description.ilike.%${m}%`);
  }
  if (cat) req = req.eq('categorie_id', cat);
  if (ville) {
    const v = nettoyerRecherche(ville);
    if (/^\d{2,5}$/.test(v)) req = req.like('code_postal', `${v}%`);
    else if (v) req = req.ilike('ville', `%${v}%`);
  }
  if (min !== null && min !== undefined && !Number.isNaN(min)) req = req.gte('prix_centimes', min);
  if (max !== null && max !== undefined && !Number.isNaN(max)) req = req.lte('prix_centimes', max);
  if (tri === 'prix_asc') req = req.order('prix_centimes', { ascending: true, nullsFirst: false });
  else if (tri === 'prix_desc') req = req.order('prix_centimes', { ascending: false, nullsFirst: false });
  req = req.order('remontee_le', { ascending: false });
  const debut = (page - 1) * PAR_PAGE;
  const { data, count, error } = await req.range(debut, debut + PAR_PAGE - 1);
  if (error) throw error;
  return { annonces: data || [], total: count ?? (data || []).length };
}

export async function dernieres(n = 12) {
  return ok(await enLigne(sb.from('annonces').select(CHAMPS_LISTE))
    .order('remontee_le', { ascending: false }).limit(n));
}

// Annonces « À la une » (option payante en cours), éventuellement d'une catégorie
export async function aLaUne({ cat = null, n = 4 } = {}) {
  let req = enLigne(sb.from('annonces').select(CHAMPS_LISTE))
    .gt('a_la_une_jusqu', new Date().toISOString());
  if (cat) req = req.eq('categorie_id', cat);
  const data = ok(await req.order('remontee_le', { ascending: false }).limit(20));
  return data.sort(() => Math.random() - 0.5).slice(0, n);
}

// ---------- Options payantes (paiement par Stripe, côté serveur) ----------
async function appelServeur(chemin, corps) {
  const { data } = await sb.auth.getSession();
  const r = await fetch(chemin, {
    method: corps ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(json.erreur || 'Erreur ' + r.status);
  return json;
}
export const optionsPayantes = () => appelServeur('/api/options');
// achat : { option, annonceId } ou { option: 'insertion', annonces: [...] } ou { option: 'forfait' }. Le prix est fixé par le serveur.
export const payer = achat => appelServeur('/api/paiement', { ...achat, accordExecution: true });
export const actionForfait = action => appelServeur('/api/forfait', { action });
export const verifierPaiement = sessionId => appelServeur('/api/paiement-verifier', { sessionId });
export async function paiementsEnAttente() {
  const u = await utilisateur();
  if (!u) return [];
  const { data } = await sb.from('paiements').select('stripe_session_id').eq('user_id', u.id).eq('statut', 'en_attente')
    .gt('cree_le', new Date(Date.now() - 2 * 86400000).toISOString());
  return (data || []).map(p => p.stripe_session_id).filter(Boolean);
}

export async function annonce(id) {
  return ok(await sb.from('annonces')
    .select('*,photos(id,chemin,ordre,verif,motif),categories(nom,slug,prix_photos,prix_pro),profils!annonces_vendeur_id_fkey(id,pseudo,ville,pro,siret,cree_le)')
    .eq('id', id).maybeSingle());
}

export async function annoncesDuVendeur(vendeurId) {
  return ok(await enLigne(sb.from('annonces').select(CHAMPS_LISTE)).eq('vendeur_id', vendeurId)
    .order('cree_le', { ascending: false }).limit(60));
}

export async function profilPublic(id) {
  return ok(await sb.from('profils').select('id,pseudo,ville,pro,siret,cree_le').eq('id', id).maybeSingle());
}

export async function mesAnnonces() {
  const u = await utilisateur();
  return ok(await sb.from('annonces').select(CHAMPS_LISTE).eq('vendeur_id', u.id).order('cree_le', { ascending: false }));
}

export async function enregistrerAnnonce(champs, id = null) {
  const u = await utilisateur();
  if (id) return ok(await sb.from('annonces').update(champs).eq('id', id).select().single());
  return ok(await sb.from('annonces').insert({ ...champs, site: SITE.code, vendeur_id: u.id }).select().single());
}

export async function changerStatut(id, statut) {
  return ok(await sb.from('annonces').update({ statut }).eq('id', id).select().single());
}

export async function supprimerAnnonce(id) {
  const a = await annonce(id);
  for (const p of a?.photos || []) await sb.storage.from(espace(p)).remove([p.chemin]);
  ok(await sb.from('annonces').delete().eq('id', id));
}

const espace = p => (!p.verif || p.verif === 'validee' ? 'photos' : 'photos-attente');

// Demande au serveur de vérifier les photos en attente ; renvoie l'état de l'annonce
// Range le texte d'une annonce collée dans les cases du formulaire
export const remplirAnnonce = texte => appelServeur('/api/remplir-annonce', { texte });
export const verifierPhotos = annonceId => appelServeur('/api/verifier-photos', { annonceId });

export async function ajouterPhoto(annonceId, blob, ordre) {
  const u = await utilisateur();
  const chemin = `${u.id}/${annonceId}/${crypto.randomUUID()}.webp`;
  const { error } = await sb.storage.from('photos-attente').upload(chemin, blob, { contentType: blob.type || 'image/webp', upsert: false });
  if (error) throw error;
  return ok(await sb.from('photos').insert({ annonce_id: annonceId, chemin, ordre }).select().single());
}

export async function retirerPhoto(photo) {
  await sb.storage.from(espace(photo)).remove([photo.chemin]);
  ok(await sb.from('photos').delete().eq('id', photo.id));
}

export async function reordonnerPhotos(liste) {
  for (const [i, p] of liste.entries()) {
    if (p.ordre !== i) ok(await sb.from('photos').update({ ordre: i }).eq('id', p.id));
  }
}

// ---------- Favoris ----------
export async function mesFavorisIds() {
  const u = await utilisateur();
  if (!u) return new Set();
  const data = ok(await sb.from('favoris').select('annonce_id').eq('user_id', u.id));
  return new Set(data.map(f => f.annonce_id));
}

export async function basculerFavori(annonceId, actif) {
  const u = await utilisateur();
  if (actif) ok(await sb.from('favoris').delete().eq('user_id', u.id).eq('annonce_id', annonceId));
  else ok(await sb.from('favoris').insert({ user_id: u.id, annonce_id: annonceId }));
  return !actif;
}

export async function mesFavoris() {
  const u = await utilisateur();
  const data = ok(await sb.from('favoris').select(`cree_le,annonces(${CHAMPS_LISTE})`).eq('user_id', u.id).order('cree_le', { ascending: false }));
  return data.map(f => f.annonces).filter(a => a && (a.statut === 'en_ligne' || a.statut === 'vendue'));
}

// ---------- Messagerie ----------
export async function ouvrirConversation(annonceId) {
  const u = await utilisateur();
  const existe = ok(await sb.from('conversations').select('id').eq('annonce_id', annonceId).eq('acheteur_id', u.id).maybeSingle());
  if (existe) return existe.id;
  return ok(await sb.from('conversations').insert({ annonce_id: annonceId, acheteur_id: u.id }).select('id').single()).id;
}

export async function mesConversations() {
  const data = ok(await sb.from('conversations')
    .select('id,cree_le,acheteur_id,annonces(id,titre,prix_centimes,vendeur_id,statut,photos(chemin,ordre,verif),profils!annonces_vendeur_id_fkey(pseudo)),profils!conversations_acheteur_id_fkey(pseudo),messages(texte,cree_le,auteur_id,lu)')
    .order('cree_le', { ascending: false }));
  return data.map(c => {
    const msgs = (c.messages || []).slice().sort((a, b) => a.cree_le.localeCompare(b.cree_le));
    return { ...c, dernier: msgs[msgs.length - 1] || null, messages: msgs };
  }).filter(c => c.annonces)
    .sort((a, b) => (b.dernier?.cree_le || b.cree_le).localeCompare(a.dernier?.cree_le || a.cree_le));
}

export async function conversation(id) {
  return ok(await sb.from('conversations')
    .select('id,acheteur_id,annonces(id,titre,prix_centimes,vendeur_id,statut,photos(chemin,ordre,verif),profils!annonces_vendeur_id_fkey(id,pseudo)),profils!conversations_acheteur_id_fkey(id,pseudo)')
    .eq('id', id).maybeSingle());
}

export async function messagesDe(conversationId) {
  return ok(await sb.from('messages').select('*').eq('conversation_id', conversationId).order('cree_le'));
}

export async function envoyerMessage(conversationId, texte) {
  const u = await utilisateur();
  return ok(await sb.from('messages').insert({ conversation_id: conversationId, auteur_id: u.id, texte }).select().single());
}

export async function marquerLus(conversationId) {
  const u = await utilisateur();
  await sb.from('messages').update({ lu: true }).eq('conversation_id', conversationId).neq('auteur_id', u.id).eq('lu', false);
}

export async function nombreNonLus() {
  const u = await utilisateur();
  if (!u) return 0;
  const { count } = await sb.from('messages').select('id', { count: 'exact', head: true }).eq('lu', false).neq('auteur_id', u.id);
  return count || 0;
}

// ---------- Signalements, contact, modération ----------
export async function signaler(annonceId, motif) {
  const u = await utilisateur();
  ok(await sb.from('signalements').insert({ annonce_id: annonceId, auteur_id: u.id, motif }));
}

export async function envoyerContact({ nom, email, message }) {
  ok(await sb.from('contacts').insert({ site: SITE.code, nom, email, message }));
}

export async function estAdmin() {
  const u = await utilisateur();
  if (!u) return false;
  const { data } = await sb.rpc('is_admin');
  return data === true;
}

export async function signalementsATraiter() {
  return ok(await sb.from('signalements').select('*,annonces(id,titre,statut,vendeur_id)').eq('traite', false).order('cree_le', { ascending: false }));
}

export async function traiterSignalement(id) {
  ok(await sb.from('signalements').update({ traite: true }).eq('id', id));
}

export async function retracter(d) {
  const r = await fetch('/api/retractation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erreur || "La demande n'a pas été enregistrée. Réessayez, ou écrivez à contact@toutavendre.fr.");
  return j;
}
export async function contactsATraiter() {
  return ok(await sb.from('contacts').select('*').eq('site', SITE.code).eq('traite', false).order('cree_le', { ascending: false }));
}

export async function traiterContact(id) {
  ok(await sb.from('contacts').update({ traite: true }).eq('id', id));
}

// Photos que l'administrateur doit regarder (doute), ou dont la vérification a été interrompue
export async function photosAVerifier() {
  const il_y_a = new Date(Date.now() - 3 * 60000).toISOString();
  const data = ok(await sb.from('photos')
    .select('id,chemin,ordre,verif,motif,annonces!inner(id,titre,description,prix_centimes,site,cree_le,mis_a_jour_le,profils!annonces_vendeur_id_fkey(id,pseudo,pro))')
    .eq('annonces.site', SITE.code).in('verif', ['doute', 'attente']).limit(100));
  return avecAdresses(data.filter(p => p.verif === 'doute' || p.annonces.mis_a_jour_le < il_y_a));
}
export async function nombreAVerifier() {
  const { count } = await sb.from('photos').select('id,annonces!inner(site)', { count: 'exact', head: true }).eq('annonces.site', SITE.code).eq('verif', 'doute');
  return count || 0;
}
export const modererPhoto = (photoId, accepter) => appelServeur('/api/moderer-photo', { photoId, accepter });

// ---------- Import de plusieurs annonces (professionnels) ----------
export async function importerAnnonce(champs) {
  const a = await enregistrerAnnonce(champs);
  await verifierPhotos(a.id);
  return mettreEnLigne(a.id);
}

// ---------- Professionnels : mise en ligne, forfait, factures ----------
// Renvoie 'lancement' | 'forfait' | 'active' | 'gratuite' (en ligne), ou 'a_payer' | 'forfait_plein'
export async function mettreEnLigne(annonceId) {
  return ok(await sb.rpc('mettre_en_ligne', { p_annonce: annonceId }));
}
export async function reglages() {
  return ok(await sb.from('reglages').select('lancement,lancement_seuil,forfait_max,remise').eq('site', SITE.code).maybeSingle()) || { lancement: false, lancement_seuil: 0, forfait_max: 200, remise: 0 };
}
export async function changerReglages(champs) {
  ok(await sb.from('reglages').update(champs).eq('site', SITE.code).select('site').single());
}
export async function nombreEnLigne() {
  const { count } = await enLigne(sb.from('annonces').select('id', { count: 'exact', head: true }));
  return count || 0;
}
export async function monForfait() {
  const u = await utilisateur();
  if (!u) return null;
  const f = ok(await sb.from('forfaits').select('statut,fin,arret_prevu').eq('user_id', u.id).maybeSingle());
  return f && new Date(f.fin) > new Date() ? f : null;
}
// Annonces de professionnel à publier pour la première fois, expirées, ou dans leurs 7 derniers jours
export async function annoncesAPublier() {
  const u = await utilisateur();
  return ok(await sb.from('annonces').select('id,titre,statut,verif,expire_le,offerte,prix_publication,categories(nom)').eq('vendeur_id', u.id).eq('statut', 'en_ligne')
    .or(`expire_le.lt.${new Date().toISOString()},and(forfait.is.false,expire_le.lt.${new Date(Date.now() + 7 * 86400000).toISOString()})`).order('cree_le', { ascending: false }).limit(1000));
}
export const bientotFinie = a => a.expire_le && !a.forfait && estActive(a) && new Date(a.expire_le) < new Date(Date.now() + 7 * 86400000);
export const jamaisPubliee = a => new Date(a.expire_le).getFullYear() < 1971;
export async function mesFactures() {
  const u = await utilisateur();
  return ok(await sb.from('paiements').select('id,option,montant_centimes,facture_no,applique_le').eq('user_id', u.id).eq('statut', 'applique').order('applique_le', { ascending: false }).limit(100));
}
export async function facture(id) {
  return ok(await sb.from('paiements').select('*').eq('id', id).eq('statut', 'applique').maybeSingle());
}
