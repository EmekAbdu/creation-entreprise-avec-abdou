// Arama motorlarının ve ziyaretçilerin okuduğu tanıtım metinleri.
// Hem site (tarayıcı) hem de sunucu (api/page.js) kullanır.
export const T = {
  code: 'gelsendesat', nom: 'GelSendeSat', url: 'https://gelsendesat.com', langue: 'tr-TR', locale: 'tr_TR', devise: 'TRY', image: 'https://gelsendesat.com/og-image.png',
  dossier: 'ilanlar', champTri: 'cree_le', expire: false,
  accueil: { titre: 'GelSendeSat — Ücretsiz İlan Ver, İkinci El Al Sat | Satılık İlanlar', desc: "Ücretsiz ilan ver, ikinci el eşya, araba, emlak, elektronik ve daha fazlasını yakınında al sat. Bireysel ve kurumsal satılık ilanlar GelSendeSat'ta.",
    h1: 'Gel, sen de sat.', texte: 'Türkiye genelinde ücretsiz ilan sitesi. Birkaç fotoğraf, bir fiyat ve bulunduğunuz il yeterli: ilanınız fotoğraf kontrolünden sonra yayına girer.' },
  toutes: { titre: 'Tüm satılık ilanlar', desc: "Türkiye'nin her yerinden bireysel ve kurumsal satıcıların en yeni ilanları. Kategoriye, ile ve fiyata göre filtreleyin.", h1: 'Tüm ilanlar' },
  categories: {
    vasita: { titre: 'Vasıta ilanları', texte: 'Araç ilanları. Satın almadan önce ruhsatı ve ekspertiz raporunu isteyin, aracı görmeden kapora göndermeyin.' },
    emlak: { titre: 'Emlak ilanları', texte: 'Emlak ilanları. Yeri görmeden kapora veya kira ödemesi göndermeyin, tapu bilgisini kontrol edin.' },
    elektronik: { titre: 'İkinci el telefon, bilgisayar ve elektronik', texte: 'İkinci el telefon, bilgisayar, televizyon, oyun konsolu ve diğer elektronik ürünler. Telefonda IMEI kaydını kontrol edin, cihazı satıcının yanında açın.' },
    'ev-bahce': { titre: 'İkinci el mobilya, beyaz eşya ve bahçe', texte: 'İkinci el koltuk, masa, beyaz eşya, dekorasyon ve bahçe ürünleri. Gitmeden önce ölçüleri sorun ve nakliyeyi planlayın.' },
    giyim: { titre: 'İkinci el giyim, ayakkabı ve aksesuar', texte: 'Kadın, erkek ve çocuk için ikinci el giyim, ayakkabı, çanta ve aksesuar. Bedeni ve etiketin fotoğrafını isteyin.' },
    hobi: { titre: 'Spor, kitap, müzik ve hobi ürünleri', texte: 'İkinci el bisiklet, spor malzemesi, kitap, müzik aleti, oyuncak ve koleksiyon ürünleri.' },
    'is-makineleri': { titre: 'İş makineleri ve mesleki ekipman', texte: 'Şantiye, atölye, lokanta ve mağaza için ikinci el makine ve ekipman. Çalışır durumda görmeden satın almayın.' },
    hizmetler: { titre: 'Hizmet ilanları', texte: 'Tadilat, nakliye, özel ders, temizlik ve diğer hizmetler. İşe başlamadan önce yazılı fiyat teklifi isteyin.' },
    'is-ilanlari': { titre: 'İş ilanları', texte: 'İşverenlerin yayınladığı iş ilanları. Ciddi bir işveren adaydan para istemez.' },
    diger: { titre: 'Diğer ilanlar', texte: 'Diğer kategorilere girmeyen ikinci el ve yeni ürünler.' },
  },
  pages: {
    '/cgu': ['Kullanım koşulları', 'GelSendeSat ilan sitesinin kullanım koşulları.'],
    '/regles-de-diffusion': ['İlan verme kuralları', "GelSendeSat'ta neler satılabilir, neler yasaktır ve fotoğraflar nasıl kontrol edilir."],
    '/mentions-legales': ['Künye', 'gelsendesat.com sitesinin sahibi, barındırma ve iletişim bilgileri.'],
    '/confidentialite': ['KVKK aydınlatma metni', 'GelSendeSat hangi kişisel verileri, neden ve ne kadar süre kullanır, haklarınızı nasıl kullanırsınız.'],
    '/contact': ['Bize ulaşın', 'Sorunuz mu var, bir ilanla ilgili sorun mu yaşadınız? GelSendeSat ekibine yazın.'],
  },
  mots: { accueil: 'Ana sayfa', introuvable: 'Bu ilan artık yayında değil', autres: 'Diğer ilanları gör', prixLibre: 'Fiyat sorunuz', categories: 'Kategoriler', dernieres: 'Son ilanlar', deposer: 'İlan ver', aucune: 'Bu kategoride henüz ilan yok.', gratuit: 'Ücretsiz', a: v => `, ${v}`, pro: 'Kurumsal satıcı', part: 'Bireysel satıcı', suffixe: 'ilanlar' },
};
export const texteCategorie = c => T.categories[c?.slug] || { titre: c?.nom || '', texte: '' };
export const lienCategorie = c => (c?.slug ? `/${T.dossier}/${c.slug}` : '/recherche');
