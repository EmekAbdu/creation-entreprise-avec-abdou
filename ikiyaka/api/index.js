import { application, envoyer, journal, sql } from '../serveur/socle.js';

const SITE = process.env.VERCEL ? 'https://ikiyaka.fr' : (process.env.SITE || 'http://localhost:3000');
const fr = (l, a, b) => (l === 'tr' ? b : a);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PIED = (l) => fr(l, 'Si vous n’êtes pas à l’origine de cette demande, ne cliquez pas : ignorez ce message.', 'Bu isteği siz yapmadıysanız bağlantıya tıklamayın, bu mesajı dikkate almayın.');

export const app = {
  nom: 'İki Yaka', boite: 'contact@ikiyaka.fr', couleur: '#ff4f7b', page: `${SITE}/app.html`,
  editeur: 'İki Yaka est édité par TOUTAVENDRE (M. Abdurrahman CAKIR), 903 341 949 R.C.S. Melun.',
  motDePasse: 8,
  tables: ['profiles', 'matches', 'messages', 'reports', 'payments'],
  fonctions: { block_user: 'rien', delete_my_account: 'rien', mark_read: 'rien', discover_profiles: 'lignes', likes_received: 'lignes', my_matches: 'lignes', likes_received_count: 'valeur', swipe: 'valeur' },
  seaux: { photos: { max: 4e6, types: ['image/jpeg', 'image/png', 'image/webp'], nombre: 8 } },
  textes: {
    confirmer: (l, u) => ({ sujet: fr(l, 'Confirmez votre compte İki Yaka', 'İki Yaka hesabınızı onaylayın'), titre: fr(l, 'Bienvenue sur İki Yaka !', 'İki Yaka’ya hoş geldiniz!'),
      lignes: [fr(l, 'Cliquez sur le bouton pour activer votre compte. Le lien est valable 24 heures.', 'Hesabınızı etkinleştirmek için düğmeye tıklayın. Bağlantı 24 saat geçerlidir.')], bouton: [fr(l, 'Activer mon compte', 'Hesabımı etkinleştir'), u], pied: PIED(l) }),
    dejaInscrit: (l, u) => ({ sujet: fr(l, 'Vous avez déjà un compte İki Yaka', 'Zaten bir İki Yaka hesabınız var'), titre: fr(l, 'Vous avez déjà un compte', 'Zaten bir hesabınız var'),
      lignes: [fr(l, 'Une inscription vient d’être demandée avec cette adresse, mais elle a déjà un compte. Connectez-vous, ou utilisez « Mot de passe oublié ».', 'Bu adresle yeni bir kayıt istendi, ancak zaten bir hesap var. Giriş yapın veya « Şifremi unuttum » seçeneğini kullanın.')], bouton: [fr(l, 'Me connecter', 'Giriş yap'), u], pied: PIED(l) }),
    oubli: (l, u) => ({ sujet: fr(l, 'Nouveau mot de passe İki Yaka', 'İki Yaka yeni şifre'), titre: fr(l, 'Choisir un nouveau mot de passe', 'Yeni şifre belirleyin'),
      lignes: [fr(l, 'Le lien est valable 1 heure et ne sert qu’une fois.', 'Bağlantı 1 saat geçerlidir ve yalnızca bir kez kullanılabilir.')], bouton: [fr(l, 'Choisir mon mot de passe', 'Şifremi belirle'), u], pied: PIED(l) })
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
