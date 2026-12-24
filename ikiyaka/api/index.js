import { application, Erreur, envoyer, ip, journal, limite, lireLangue, lireMail, sql } from '../serveur/socle.js';

const SITE = process.env.VERCEL ? 'https://ikiyaka.fr' : (process.env.SITE || 'http://localhost:3000');
const fr = (l, a, b, c) => ({ tr: b, de: c }[l] || a);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PIED = (l) => fr(l, 'Si vous n’êtes pas à l’origine de cette demande, ne cliquez pas : ignorez ce message.', 'Bu isteği siz yapmadıysanız bağlantıya tıklamayın, bu mesajı dikkate almayın.', 'Wenn du das nicht angefordert hast, klicke nicht und ignoriere diese Nachricht.');

export const app = {
  nom: 'İki Yaka', boite: 'contact@ikiyaka.fr', couleur: '#ff4f7b', page: `${SITE}/app.html`,
  editeur: 'İki Yaka est édité par TOUTAVENDRE (M. Abdurrahman CAKIR), 903 341 949 R.C.S. Melun.',
  motDePasse: 8,
  tables: ['profiles', 'matches', 'messages', 'reports', 'payments'],
  fonctions: { block_user: 'rien', delete_my_account: 'rien', mark_read: 'rien', discover_profiles: 'lignes', likes_received: 'lignes', my_matches: 'lignes', likes_received_count: 'valeur', swipe: 'valeur' },
  seaux: { photos: { max: 4e6, types: ['image/jpeg', 'image/png', 'image/webp'], nombre: 8 } },
  textes: {
    confirmer: (l, u) => ({ sujet: fr(l, 'Confirmez votre compte İki Yaka', 'İki Yaka hesabınızı onaylayın', 'Bestätige dein İki-Yaka-Konto'), titre: fr(l, 'Bienvenue sur İki Yaka !', 'İki Yaka’ya hoş geldiniz!', 'Willkommen bei İki Yaka!'),
      lignes: [fr(l, 'Cliquez sur le bouton pour activer votre compte. Le lien est valable 24 heures.', 'Hesabınızı etkinleştirmek için düğmeye tıklayın. Bağlantı 24 saat geçerlidir.', 'Klicke auf den Button, um dein Konto zu aktivieren. Der Link ist 24 Stunden gültig.')], bouton: [fr(l, 'Activer mon compte', 'Hesabımı etkinleştir', 'Konto aktivieren'), u], pied: PIED(l) }),
    dejaInscrit: (l, u) => ({ sujet: fr(l, 'Vous avez déjà un compte İki Yaka', 'Zaten bir İki Yaka hesabınız var', 'Du hast schon ein İki-Yaka-Konto'), titre: fr(l, 'Vous avez déjà un compte', 'Zaten bir hesabınız var', 'Du hast schon ein Konto'),
      lignes: [fr(l, 'Une inscription vient d’être demandée avec cette adresse, mais elle a déjà un compte. Connectez-vous, ou utilisez « Mot de passe oublié ».', 'Bu adresle yeni bir kayıt istendi, ancak zaten bir hesap var. Giriş yapın veya « Şifremi unuttum » seçeneğini kullanın.', 'Mit dieser Adresse wurde gerade eine Registrierung angefordert, es gibt aber schon ein Konto. Logge dich ein oder nutze „Passwort vergessen“.')], bouton: [fr(l, 'Me connecter', 'Giriş yap', 'Einloggen'), u], pied: PIED(l) }),
    oubli: (l, u) => ({ sujet: fr(l, 'Nouveau mot de passe İki Yaka', 'İki Yaka yeni şifre', 'Neues Passwort für İki Yaka'), titre: fr(l, 'Choisir un nouveau mot de passe', 'Yeni şifre belirleyin', 'Neues Passwort wählen'),
      lignes: [fr(l, 'Le lien est valable 1 heure et ne sert qu’une fois.', 'Bağlantı 1 saat geçerlidir ve yalnızca bir kez kullanılabilir.', 'Der Link ist 1 Stunde gültig und kann nur einmal benutzt werden.')], bouton: [fr(l, 'Choisir mon mot de passe', 'Şifremi belirle', 'Passwort wählen'), u], pied: PIED(l) })
  },
  // Rétractation en ligne (article L221-21 du Code de la consommation, § 356a BGB) : ouverte sans compte, enregistrée puis confirmée par e-mail
  publiques: {
    async retractation({ req, corps }) {
      const l = lireLangue(corps.langue); const email = lireMail(corps.email);
      const nom = typeof corps.nom === 'string' ? corps.nom.trim().replace(/\s+/g, ' ') : '';
      if (!/^[\p{L}\p{M}' ’-]{2,80}$/u.test(nom)) throw new Erreur('Nom invalide.', 400, 'nom');
      const achat = corps.achat || null;
      if (achat !== null && (!/^20\d\d-\d\d-\d\d$/.test(achat) || Number.isNaN(Date.parse(achat)) || new Date(achat).toISOString().slice(0, 10) !== achat)) throw new Erreur('Date invalide.', 400, 'date');
      await limite('retractation-ip', ip(req), 6, 60); await limite('retractation', email, 3, 60);
      const [d] = await sql('insert into public.withdrawals (name, email, bought_on, lang) values ($1, $2, $3, $4) returning id, received_at', [nom, email, achat, l]);
      const date = (v, o) => new Date(v).toLocaleString({ fr: 'fr-FR', tr: 'tr-TR', de: 'de-DE' }[l], { timeZone: 'Europe/Paris', dateStyle: 'long', ...o });
      const quand = date(d.received_at, { timeStyle: 'short' }) + fr(l, ' (heure de Paris)', ' (Paris saati)', ' (Pariser Zeit)');
      const contenu = [`${fr(l, 'Nom', 'Ad soyad', 'Name')} : ${nom}`, `E-mail : ${email}`, ...(achat ? [`${fr(l, 'Date d’achat', 'Satın alma tarihi', 'Kaufdatum')} : ${date(achat)}`] : []), `${fr(l, 'Référence', 'Referans', 'Referenz')} : R-${d.id}`];
      const envois = await Promise.allSettled([
        envoyer(app, { a: email, langue: l, sujet: fr(l, 'Votre rétractation est bien reçue', 'Cayma bildiriminiz alındı', 'Eingangsbestätigung deines Widerrufs'), titre: fr(l, 'Rétractation reçue', 'Cayma bildirimi alındı', 'Widerruf eingegangen'),
          lignes: [fr(l, `Nous avons reçu votre déclaration le ${quand} :`, `Bildiriminizi şu tarihte aldık: ${quand}`, `Wir haben deine Erklärung am ${quand} erhalten:`), fr(l, '« Je vous notifie ma rétractation du contrat portant sur la formule İki Yaka Premium. »', '« İki Yaka Premium paketine ilişkin sözleşmeden caydığımı bildiriyorum. »', '„Hiermit widerrufe ich den Vertrag über İki Yaka Premium.“'), ...contenu,
            fr(l, 'Si votre droit de rétractation est ouvert, le remboursement est fait dans les 14 jours, sur le moyen de paiement utilisé.', 'Cayma hakkınız geçerliyse iade, 14 gün içinde ödemede kullandığınız yöntemle yapılır.', 'Besteht dein Widerrufsrecht, erstatten wir innerhalb von 14 Tagen auf das benutzte Zahlungsmittel.')],
          pied: fr(l, 'Vous n’êtes pas à l’origine de cette demande ? Répondez à ce message.', 'Bu isteği siz yapmadıysanız bu mesajı yanıtlayın.', 'Das warst du nicht? Antworte auf diese Nachricht.') }),
        envoyer(app, { a: app.boite, sujet: `İki Yaka : rétractation R-${d.id} à traiter`, titre: 'Un client se rétracte de Premium', lignes: [`Reçue le ${quand}.`, ...contenu, 'À faire : vérifier l’achat dans Stripe et rembourser sous 14 jours si la rétractation est dans les délais.'] })
      ]);
      envois.forEach((x) => x.status === 'rejected' && journal('[mail rétractation]', x.reason));
      return { reference: `R-${d.id}`, recu: d.received_at, accuse: envois[0].status === 'fulfilled' };
    }
  },
  // Paiement confirmé par Stripe : Premium activé (une seule fois par paiement, la base s'en assure)
  async stripe(ev) {
    if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(ev.type)) return { received: true };
    const s = ev.data.object; const mois = Number(s.metadata?.months);
    if (s.metadata?.app !== 'iki-yaka' || s.payment_status !== 'paid' || ![1, 3, 6].includes(mois)) return { received: true };
    const ref = UUID.test(s.client_reference_id || '') ? s.client_reference_id : null;
    const [r] = await sql('select public.grant_premium($1,$2,$3,$4,$5,$6) as fin', [s.id, ref, s.customer_details?.email || s.customer_email || null, mois, s.amount_total, s.currency]);
    if (!r.fin) journal('[paiement sans compte]', s.id);
    return { received: true, premium_until: r.fin };
  },
  actions: {
    // Prévient l'équipe d'un signalement (le contenu reste dans la base)
    async signalement({ user }) {
      const [n] = await sql("select count(*)::int as n from public.reports where not handled and reporter = $1 and created_at > now() - interval '5 minutes'", [user.id]);
      if (n.n) await envoyer(app, { a: app.boite, sujet: 'İki Yaka : un profil a été signalé', titre: 'Un membre a signalé un profil', lignes: ['Un nouveau signalement attend d’être examiné dans la base (table « reports »).'] }).catch((e) => journal('[mail signalement]', e));
      return {};
    }
  }
};
export default application(app);
