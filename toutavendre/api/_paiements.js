// Confirmation des paiements : on ne croit jamais le navigateur, on redemande toujours à Stripe
import { base, stripe, FORFAIT } from './_commun.js';

const rpc = (nom, corps) => base('rpc/' + nom, { method: 'POST', body: JSON.stringify(corps) });
const adresse = a => (a ? [a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.country && a.country !== 'FR' ? a.country : ''].filter(Boolean).join('\n') : null);
const date = s => new Date(s * 1000).toISOString();
const JOURS_GRACE = 3; // laisse à Stripe le temps de représenter une carte refusée

// p : ligne de la table paiements. Renvoie 'applique' ou 'en_attente' ; lève une erreur si le paiement n'est pas conforme.
export async function confirmer(p) {
  if (p.statut === 'applique') return 'applique';
  if (!p.stripe_session_id?.startsWith('cs_')) return 'en_attente';
  const s = await stripe(`checkout/sessions/${encodeURIComponent(p.stripe_session_id)}`);
  if (s.metadata?.site !== 'toutavendre' || s.metadata?.paiement_id !== p.id || s.amount_total !== p.montant_centimes || s.currency !== 'eur') throw new Error('Paiement non conforme ' + p.id);
  if (s.payment_status !== 'paid') {
    if (s.status === 'expired') await base(`paiements?id=eq.${p.id}&statut=eq.en_attente`, { method: 'PATCH', body: JSON.stringify({ statut: 'echoue' }) });
    return 'en_attente';
  }
  await base(`paiements?id=eq.${p.id}&statut=neq.applique`, { method: 'PATCH', body: JSON.stringify({ client_contact: s.customer_details?.name || null, client_adresse: adresse(s.customer_details?.address) }) });
  if (p.option === 'forfait') await synchroniserForfait(s.subscription, p);
  await rpc('appliquer_paiement', { p_paiement: p.id });
  return 'applique';
}

// Met le forfait à jour d'après les factures réellement payées chez Stripe, et enregistre chaque mois payé
export async function synchroniserForfait(abonnement, premierPaiement = null) {
  const id = typeof abonnement === 'string' ? abonnement : abonnement?.id;
  if (!/^sub_[A-Za-z0-9]+$/.test(id || '')) throw new Error('Abonnement illisible');
  const sub = await stripe(`subscriptions/${id}`);
  const user = sub.metadata?.user_id;
  if (sub.metadata?.site !== 'toutavendre' || !user) throw new Error('Abonnement étranger au site');
  if (premierPaiement && premierPaiement.user_id !== user) throw new Error('Abonnement non conforme');
  const { data: factures } = await stripe(`invoices?subscription=${id}&status=paid&limit=24`);
  if (!factures?.length) return null;
  const finDe = f => Math.max(...(f.lines?.data || []).map(l => l.period?.end || 0));
  const fin = Math.max(...factures.map(finDe));
  if (!(fin > 0)) throw new Error('Période du forfait illisible');
  const termine = ['canceled', 'incomplete_expired', 'unpaid'].includes(sub.status);
  // Abonnement arrêté : pas de jours de grâce après le mois payé
  const arret = Boolean(sub.cancel_at_period_end || sub.cancel_at) || termine;
  await rpc('appliquer_forfait', {
    p_user: user, p_abonnement: id, p_client: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id || null,
    p_statut: termine ? 'termine' : sub.status === 'past_due' ? 'impaye' : 'actif',
    p_fin: date(fin + (arret ? 0 : JOURS_GRACE * 86400)), p_arret: arret,
  });
  // Une ligne de paiement (donc une facture) par mois payé
  const deja = new Set((await base(`paiements?user_id=eq.${user}&option=eq.forfait&stripe_facture=not.is.null&select=stripe_facture`)).map(x => x.stripe_facture));
  const ordre = factures.slice().sort((a, b) => a.created - b.created);
  if (premierPaiement && ordre[0] && !deja.has(ordre[0].id)) {
    await base(`paiements?id=eq.${premierPaiement.id}&stripe_facture=is.null`, { method: 'PATCH', body: JSON.stringify({ stripe_facture: ordre[0].id }) });
    deja.add(ordre[0].id);
  }
  // Tant que le premier paiement n'est pas confirmé, on ne crée pas de deuxième ligne pour lui
  const attente = premierPaiement ? [] : await base(`paiements?user_id=eq.${user}&option=eq.forfait&statut=eq.en_attente&stripe_session_id=not.is.null&select=id&limit=1`);
  if (!attente.length) for (const f of ordre) {
    if (deja.has(f.id) || !(f.amount_paid > 0)) continue;
    const d = f.lines?.data?.[0]?.period;
    const jour = t => new Date(t * 1000).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
    const nom = `${FORFAIT.nom}${d ? ` du ${jour(d.start)} au ${jour(d.end)}` : ''}`;
    await base('paiements?on_conflict=stripe_facture', { method: 'POST', headers: { Prefer: 'return=representation,resolution=ignore-duplicates' },
      body: JSON.stringify({ user_id: user, option: 'forfait', montant_centimes: f.amount_paid, stripe_facture: f.id, statut: 'paye', facture_lignes: [{ nom, prix: f.amount_paid, nb: 1 }], client_contact: f.customer_name || null, client_adresse: adresse(f.customer_address) }) });
  }
  // Numéro de facture pour chaque mois enregistré (reprend aussi un passage interrompu)
  for (const l of await base(`paiements?user_id=eq.${user}&option=eq.forfait&statut=eq.paye&stripe_facture=not.is.null&select=id&order=cree_le`)) await rpc('appliquer_paiement', { p_paiement: l.id });
  return { fin: date(fin), statut: sub.status };
}

// Avant une nouvelle page de paiement : on ferme celles restées ouvertes pour le même achat, pour qu'on ne puisse pas payer deux fois
export async function fermerAnciens(userId, option) {
  const anciens = await base(`paiements?user_id=eq.${userId}&option=eq.${encodeURIComponent(option)}&statut=eq.en_attente&stripe_session_id=not.is.null&cree_le=gt.${new Date(Date.now() - 86400000).toISOString()}&select=*&limit=20`);
  for (const p of anciens) {
    try {
      await stripe(`checkout/sessions/${encodeURIComponent(p.stripe_session_id)}/expire`, { 'expand[0]': 'line_items' });
      await base(`paiements?id=eq.${p.id}&statut=eq.en_attente`, { method: 'PATCH', body: JSON.stringify({ statut: 'echoue' }) });
    } catch { await confirmer(p).catch(e => console.error(e?.message)); } // déjà payée ou déjà fermée
  }
}
