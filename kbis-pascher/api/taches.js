// Chaque heure : statuts d'abonnement, rappel avant la fin de l'essai, alertes, ménage. Appelé par Vercel avec CRON_SECRET.
import { OFFRE, base, baseActive, cle, dateHeure, journalErreur, memeTexte, modifier, supprimer } from './_commun.js';
import { differences, empreinteEntreprise, entreprise } from './_donnees.js';
import { abonne, bienvenue, synchroniser } from './_abonnement.js';
import { envoyer } from './_mail.js';
export const config = { maxDuration: 300 };
const dans = ms => new Date(Date.now() + ms).toISOString(), H = 3600e3;
export default async function taches(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const s = cle('CRON_SECRET');
  if (!s || !memeTexte(req.headers.authorization || '', `Bearer ${s}`)) return res.status(401).json({ ok: false });
  if (!baseActive()) return res.status(200).json({ ok: true, base: false });
  const bilan = { statuts: 0, rappels: 0, verifiees: 0, alertes: 0, erreurs: 0 }, debut = Date.now();
  const essayer = async (quoi, f) => { try { await f(); } catch (e) { bilan.erreurs++; journalErreur(e, quoi); } };

  await essayer('statuts', async () => {
    const l = await base(`comptes?client_stripe=not.is.null&or=(statut.in.(trialing,past_due,unpaid,incomplete),paiement_ouvert_le.gt.${dans(-48 * H)},and(statut.eq.active,fin_periode.lt.${dans(0)}),and(statut.eq.active,synchro_le.lt.${dans(-24 * H)}))&select=*&order=synchro_le.asc.nullsfirst&limit=200`);
    for (const c of l) await essayer('statut', async () => { const n = await synchroniser(c); bilan.statuts++; await bienvenue(n); });
  });
  await essayer('rappels', async () => {
    const l = await base(`comptes?statut=eq.trialing&resiliation_prevue=is.false&fin_essai=gt.${dans(0)}&fin_essai=lt.${dans(26 * H)}&select=*&limit=500`);
    for (const c of l) if (c.rappel_pour !== c.fin_essai) await essayer('rappel', async () => {
      const ok = await envoyer(c.email, 'Votre essai kbis-pascher.fr se termine demain', `Bonjour ${c.nom},\n\nVotre essai gratuit se termine le ${dateHeure(c.fin_essai)}.\nEnsuite, votre carte sera débitée de ${OFFRE.prix} par mois (${OFFRE.tva}).\n\nPour ne pas continuer, résiliez en un clic avant cette date :\nhttps://kbis-pascher.fr/mon-compte/`);
      if (ok) { await modifier('comptes', `id=eq.${c.id}`, { rappel_pour: c.fin_essai }); bilan.rappels++; }
    });
  });
  await essayer('alertes', async () => {
    const l = await base(`alertes?verifie_le=lt.${dans(-20 * H)}&select=*,comptes(*)&order=verifie_le.asc&limit=400`);
    const parCompte = new Map();
    for (const a of l) {
      if (Date.now() - debut > 200e3) break;
      if (!abonne(a.comptes)) { await modifier('alertes', `compte_id=eq.${a.compte_id}&siren=eq.${a.siren}`, { verifie_le: dans(0) }); continue; }
      await essayer('alerte', async () => {
        const e = empreinteEntreprise(await entreprise(a.siren, true)), diff = differences(a.empreinte, e);
        bilan.verifiees++;
        const maj = () => modifier('alertes', `compte_id=eq.${a.compte_id}&siren=eq.${a.siren}`, { empreinte: e, nom: e.nom, verifie_le: dans(0) });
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
    await supprimer('codes', `expire_le=lt.${dans(-H)}`); await supprimer('sessions', `expire_le=lt.${dans(0)}`);
    await supprimer('compteurs', `expire_le=lt.${dans(0)}`); await supprimer('journal', `le=lt.${dans(-365 * 24 * H)}`);
  });
  res.status(200).json({ ok: true, ...bilan });
}
