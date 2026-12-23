// Essai unique de la clé Stripe, retiré juste après. Rien n'est débité.
import { stripe, cleStripe } from './api/_commun.js';
const c = cleStripe(), p = (n, r) => console.log('ESSAI STRIPE :', n, r);
const essai = async (n, f) => { try { p(n, 'OK ' + (await f() || '')); } catch (e) { p(n, 'ÉCHEC ' + String(e.message).replace(/(sk|rk)_live_\S+/g, '[clé]').slice(0, 300)); } };
if (c) {
  p('forme', `${c.slice(0, 8)}… ${c.length} caractères, fin ${c.slice(-4)}`);
  for (const mode of ['payment', 'subscription']) await essai('page ' + mode, async () => {
    const x = { mode, locale: 'fr', customer_email: 'contact@toutavendre.fr', success_url: 'https://toutavendre.fr/', cancel_url: 'https://toutavendre.fr/', 'metadata[site]': 'toutavendre-essai', 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': mode === 'payment' ? '190' : '2990', 'line_items[0][price_data][product_data][name]': 'toutavendre — Essai technique' };
    if (mode === 'subscription') { x['line_items[0][price_data][recurring][interval]'] = 'month'; x['subscription_data[metadata][site]'] = 'toutavendre-essai'; } else x['payment_intent_data[description]'] = 'Essai technique';
    const s = await stripe('checkout/sessions', x);
    const l = await stripe(`checkout/sessions/${s.id}`);
    const f = await stripe(`checkout/sessions/${s.id}/expire`, { 'expand[0]': 'line_items' });
    return `${l.amount_total} ${l.currency}, lien ${s.url ? 'oui' : 'non'}, puis ${f.status}`;
  });
  await essai('lecture abonnements', async () => { await stripe('subscriptions?limit=1'); });
  await essai('lecture factures', async () => { await stripe('invoices?limit=1'); });
  try { await stripe('balance'); p('solde', 'ATTENTION accessible'); } catch { p('solde', 'OK refusé'); }
  try { await stripe('payouts?limit=1'); p('virements', 'ATTENTION accessibles'); } catch { p('virements', 'OK refusés'); }
}
