// Chaque heure : statuts d'abonnement, rappel avant la fin de l'essai, alertes, ménage. Appelé par Vercel avec CRON_SECRET.
import { OFFRE, baseActive, cle, dateHeure, journalErreur, memeTexte, modifier, sql } from './_commun.js';
import { differences, empreinteEntreprise, entreprise } from './_donnees.js';
import { abonne, bienvenue, synchroniser } from './_abonnement.js';
import { envoyer } from './_mail.js';
export const config = { maxDuration: 300 };
const maintenant = () => new Date().toISOString();
export default async function taches(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const s = cle('CRON_SECRET');
  if (!s || !memeTexte(req.headers.authorization || '', `Bearer ${s}`)) return res.status(401).json({ ok: false });
  if (!baseActive()) return res.status(200).json({ ok: true, base: false });
  const bilan = { statuts: 0, rappels: 0, verifiees: 0, alertes: 0, erreurs: 0 }, debut = Date.now();
  const essayer = async (quoi, f) => { try { await f(); } catch (e) { bilan.erreurs++; journalErreur(e, quoi); } };

  await essayer('statuts', async () => {
    const l = await sql(`select * from comptes where client_stripe is not null and (statut in ('trialing','past_due','unpaid','incomplete') or paiement_ouvert_le > now() - interval '48 hours'
      or (statut = 'active' and (fin_periode < now() or synchro_le < now() - interval '24 hours'))) order by synchro_le asc nulls first limit 200`);
    for (const c of l) await essayer('statut', async () => { const n = await synchroniser(c); bilan.statuts++; await bienvenue(n); });
  });
  await essayer('rappels', async () => {
    const l = await sql(`select * from comptes where statut = 'trialing' and not resiliation_prevue and fin_essai > now() and fin_essai < now() + interval '26 hours' limit 500`);
    for (const c of l) if (c.rappel_pour !== c.fin_essai) await essayer('rappel', async () => {
      const ok = await envoyer(c.email, 'Votre essai kbis-pascher.fr se termine demain', `Bonjour ${c.nom},\n\nVotre essai gratuit se termine le ${dateHeure(c.fin_essai)}.\nEnsuite, votre carte sera débitée de ${OFFRE.prix} par mois (${OFFRE.tva}).\n\nPour ne pas continuer, résiliez en un clic avant cette date :\nhttps://kbis-pascher.fr/mon-compte/`);
      if (ok) { await modifier('comptes', { id: c.id }, { rappel_pour: c.fin_essai }); bilan.rappels++; }
    });
  });
  await essayer('alertes', async () => {
    const l = await sql(`select a.*, to_jsonb(c) as comptes from alertes a join comptes c on c.id = a.compte_id where a.verifie_le < now() - interval '20 hours' order by a.verifie_le limit 400`);
    const parCompte = new Map();
    for (const a of l) {
      if (Date.now() - debut > 200e3) break;
      if (!abonne(a.comptes)) { await modifier('alertes', { compte_id: a.compte_id, siren: a.siren }, { verifie_le: maintenant() }); continue; }
      await essayer('alerte', async () => {
        const e = empreinteEntreprise(await entreprise(a.siren, true)), diff = differences(a.empreinte, e);
        bilan.verifiees++;
        const maj = () => modifier('alertes', { compte_id: a.compte_id, siren: a.siren }, { empreinte: e, nom: e.nom, verifie_le: maintenant() });
        if (!diff.length) await maj();
        else { const p = parCompte.get(a.compte_id) || { email: a.comptes.email, blocs: [], maj: [] }; p.blocs.push(`${e.nom} (SIREN ${a.siren})\n${diff.join('\n')}`); p.maj.push(maj); parCompte.set(a.compte_id, p); }
        await new Promise(f => setTimeout(f, 200)); // reste sous la limite du service public
      });
    }
    // L'empreinte n'est mise à jour qu'après l'envoi : si l'e-mail échoue, l'alerte repart à l'heure suivante
    for (const p of parCompte.values()) await essayer('envoi', async () => {
      if (await envoyer(p.email, 'Alerte kbis-pascher.fr : une entreprise a changé', `Bonjour,\n\nLes données publiques des entreprises que vous surveillez ont changé :\n\n${p.blocs.join('\n\n')}\n\nVoir vos alertes : https://kbis-pascher.fr/mon-compte/`)) { for (const m of p.maj) await m(); bilan.alertes += p.blocs.length; }
    });
  });
  await essayer('ménage', async () => {
    await sql("delete from codes where expire_le < now() - interval '1 hour'"); await sql('delete from sessions where expire_le < now()');
    await sql('delete from compteurs where expire_le < now()'); await sql("delete from journal where le < now() - interval '365 days'");
  });
  console.log('Tâches', JSON.stringify(bilan));
  res.status(200).json({ ok: true, ...bilan });
}
