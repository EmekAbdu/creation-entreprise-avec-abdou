import { SITE } from './config.js';
import { esc } from './outils.js';

const E = SITE.editeur;
const MAJ = '24 Aralık 2026';

function page(main, titreDoc, html) {
  document.title = `${titreDoc} — GelSendeSat`;
  main.innerHTML = `<article class="texte-legal">${html}<p class="petit gris" style="margin-top:2em">Son güncelleme: ${MAJ}</p></article>`;
}

export function mentions(main) {
  page(main, 'Künye', `
  <h1>Künye</h1>
  <h2>Site sahibi</h2>
  <p>${esc(SITE.domaine)} sitesi ${esc(E.nom)} tarafından işletilmektedir.<br>
  Adres: ${esc(E.adresse)}<br>
  Vergi dairesi: ${esc(E.vergiDairesi)}<br>
  İletişim: <a href="/contact">iletişim formu</a> veya WhatsApp ${esc(E.whatsapp)}</p>
  <h2>Barındırma</h2>
  <p>Site: Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, ABD.<br>
  Veritabanı ve fotoğraflar: Supabase Inc., sunucular Frankfurt (Almanya).</p>
  <h2>Kullanıcı içerikleri</h2>
  <p>İlanlar, fotoğraflar ve mesajlar, bunları yayınlayan kullanıcıların sorumluluğundadır. GelSendeSat bu içerikler bakımından yer sağlayıcı ve aracı hizmet sağlayıcıdır: hukuka aykırı olduğu bildirilen içerikleri inceler ve kaldırır. Bir ilanı bildirmek için ilan sayfasındaki « Bu ilanı şikâyet et » bağlantısını veya <a href="/contact">iletişim formunu</a> kullanın.</p>
  <h2>Fikri mülkiyet</h2>
  <p>GelSendeSat adı, logosu ve site tasarımı korunmaktadır. İzinsiz kullanılamaz.</p>`);
}

export function cgu(main) {
  page(main, 'Kullanım koşulları', `
  <h1>Kullanım koşulları</h1>
  <p>Bu koşullar, ${esc(E.nom)} tarafından işletilen ${esc(SITE.domaine)} sitesini (« site ») kullanan herkes için geçerlidir. Hesap oluşturarak veya ilan yayınlayarak bu koşulları kabul etmiş olursunuz.</p>
  <h2>1. Hizmet</h2>
  <p>Site; ilan yayınlamayı, ilanlara göz atmayı ve üyeler arasında site içi mesajlaşmayı sağlar. İlanlara bakmak, hesap açmak ve ilan vermek ücretsizdir.</p>
  <p>GelSendeSat satıcı veya alıcı değildir. Satışlar doğrudan üyeler arasında yapılır; fiyatı ve koşulları üyeler belirler. Site ödeme almaz ve satılan ürün veya hizmetler için garanti vermez.</p>
  <h2>2. Hesabınız</h2>
  <p>Hesap oluşturmak için 18 yaşını doldurmuş olmanız gerekir. Geçerli bir e-posta adresi vermeli ve şifrenizi gizli tutmalısınız. Hesabınızla yapılan işlemlerden siz sorumlusunuz.</p>
  <h2>3. Bireysel ve kurumsal satıcılar</h2>
  <p>Ticari amaçla satış yapıyorsanız hesabınızda « Kurumsal » seçeneğini işaretlemeli ve vergi numaranızı girmelisiniz. Bu durumda 6502 sayılı Tüketicinin Korunması Hakkında Kanun başta olmak üzere ilgili mevzuattan doğan yükümlülükler size aittir. Her ilanda satıcının bireysel mi kurumsal mı olduğu gösterilir.</p>
  <h2>4. İlanlarınız</h2>
  <ul>
    <li>İlan, satma hakkınız olan gerçek bir ürünü veya hizmeti, gerçek bir fiyatla anlatmalıdır.</li>
    <li>Fotoğraflar size ait olmalı veya kullanım hakkına sahip olmalısınız; satılan ürünü göstermelidir.</li>
    <li>Bir ilana en fazla 10 fotoğraf eklenebilir. Fotoğraflı bir ilan, bütün fotoğrafları kontrol edildikten sonra yayına girer (madde 7).</li>
    <li>İlan, <a href="/regles-de-diffusion">ilan verme kurallarına</a> ve yasalara uygun olmalıdır.</li>
    <li>Metin ve fotoğraflarınız size aittir. İlan yayında kaldığı sürece GelSendeSat'ın bunları sitede göstermesine ve ilanı tanıtmak için paylaşmasına izin verirsiniz. Yayınlanan fotoğraflara küçük « gelsendesat.com » yazısı eklenmesini de kabul edersiniz. Site, yazısız sürümü saklamaz: asıl fotoğraflarınızı kendinizde tutun.</li>
    <li>İlan, siz satıldı olarak işaretleyene, yayından kaldırana veya silene kadar yayında kalır.</li>
  </ul>
  <h2>5. İlanların sıralanması</h2>
  <p>Sonuçlar, fiyata göre sıralamayı seçmediğiniz sürece en yeniden en eskiye doğru listelenir. Hiçbir ilan ücret karşılığında öne çıkarılmaz.</p>
  <h2>6. Mesajlaşma</h2>
  <p>Mesajlaşma yalnızca bir ilanla ilgili iletişim içindir. Reklam, toplu mesaj, hakaret ve dolandırıcılık girişimleri yasaktır.</p>
  <h2>7. Fotoğraf kontrolü, şikâyet ve moderasyon</h2>
  <p>Fotoğraflar ilan yayına girmeden önce kontrol edilir. Otomatik bir araç yasak içerikleri arar (çıplaklık, şiddet, silah, yasak ürünler, nefret sembolleri, kişisel belgeler). Sorun yoksa ilan hemen yayınlanır. Şüphe varsa ekibimizden biri fotoğrafa bakar ve karar verir. Cinsel veya şiddet içerdiği neredeyse kesin olan bir fotoğraf otomatik olarak reddedilir. Ret nedeni ilan sahibine gösterilir; <a href="/contact">bize yazarak</a> fotoğrafa bir kişinin bakmasını isteyebilirsiniz.</p>
  <p>Her ilanda « Bu ilanı şikâyet et » bağlantısı bulunur. Şikâyetleri inceleriz; bu koşullara, ilan kurallarına veya yasalara aykırı ilanları kaldırabilir veya engelleyebilir, hesapları askıya alabiliriz. Engellenen ilan « İlanlarım » sayfasında belirtilir. Kararın nedenini <a href="/contact">iletişim formundan</a> sorabilir veya itiraz edebilirsiniz.</p>
  <h2>8. Sorumluluk</h2>
  <p>Üyelerin yayınladığı içerikler bakımından GelSendeSat, 5651 sayılı Kanun kapsamında yer sağlayıcı ve 6563 sayılı Kanun kapsamında aracı hizmet sağlayıcıdır: içerikleri yayından önce kontrol etmekle yükümlü değildir. Fotoğraf kontrolü yasak içerikleri ayıklamak içindir; ilanların doğruluğunu, ürünlerin kalitesini veya kaynağını garanti etmez. GelSendeSat hukuka aykırı olduğu bildirilen içerikleri kaldırır. Üyeler arasındaki satışlardan, ürünlerin kalitesinden veya teslimatından sorumlu değildir. Sitenin çalışması için gereken özeni gösteririz, ancak kesintisiz çalışmayı garanti edemeyiz.</p>
  <h2>9. Kişisel veriler</h2>
  <p><a href="/confidentialite">KVKK aydınlatma metnine</a> bakın.</p>
  <h2>10. Hesabın kapatılması</h2>
  <p>Hesabınızın silinmesini istediğiniz zaman <a href="/contact">iletişim formundan</a> talep edebilirsiniz. İlanlarınız, fotoğraflarınız ve mesajlarınız silinir; yasal olarak saklamamız gereken veriler hariç.</p>
  <h2>11. Değişiklikler</h2>
  <p>Bu koşullar değişebilir. Güncelleme tarihi sayfanın altında yer alır.</p>
  <h2>12. Uygulanacak hukuk</h2>
  <p>Bu koşullar Türkiye Cumhuriyeti hukukuna tabidir. Bir anlaşmazlıkta önce bizimle iletişime geçin.</p>`);
}

export function regles(main) {
  page(main, 'İlan verme kuralları', `
  <h1>İlan verme kuralları</h1>
  <p>Bu kurallar alıcıları ve satıcıları korur. Kurallara uymayan ilanlar haber verilmeden kaldırılabilir.</p>
  <p>Fotoğraflar yayından önce kontrol edilir. Bir fotoğraf onaylanana kadar ilan başkalarına görünmez.</p>
  <h2>Bir ilan = gerçek bir ürün</h2>
  <ul>
    <li>Her ilanda tek ürün veya tek parti, doğru kategoride.</li>
    <li>Gerçek bir fiyat: dikkat çekmek için sembolik fiyat (1 TL gibi) yazmayın; ücretsiz vermek için 0 yazın.</li>
    <li>Satılan ürünün fotoğrafları; üzerinde reklam yazısı veya iletişim bilgisi olmadan.</li>
    <li>Aynı ilanı birden fazla kez yayınlamayın.</li>
    <li>Metinde başka sitelere bağlantı veya firma reklamı koymayın.</li>
  </ul>
  <h2>Yasak olanlar</h2>
  <ul>
    <li>Silah, mühimmat ve patlayıcılar; uyuşturucu maddeler.</li>
    <li>Reçeteli ilaçlar ve tıbbi cihazlar.</li>
    <li>Alkollü içki ve tütün ürünleri, elektronik sigara dahil.</li>
    <li>Sahte, kopya, çalıntı veya size ait olmayan ürünler.</li>
    <li>Canlı hayvanlar (şimdilik kabul edilmiyor).</li>
    <li>Cinsel, şiddet içeren, nefret söylemi veya ayrımcılık içeren içerikler.</li>
    <li>Ayrımcı iş ilanları veya kayıt dışı çalıştırma teklifleri.</li>
    <li>Başka birinin kişisel verilerini izinsiz paylaşmak.</li>
    <li>Yanıltıcı veya yasa dışı her türlü teklif.</li>
  </ul>
  <h2>Güvenli alım satım için</h2>
  <ul>
    <li>Mümkünse kalabalık bir yerde buluşun ve ödeme yapmadan önce ürünü kontrol edin.</li>
    <li>Kart bilgilerinizi, SMS ile gelen kodları veya şifrenizi asla paylaşmayın.</li>
    <li>Fiyattan fazlasını ödemeyi teklif eden veya tanımadığınız bir aracı öneren alıcılara dikkat edin.</li>
    <li>Şüphelendiğinizde ilanı veya üyeyi şikâyet edin.</li>
  </ul>`);
}

export function confidentialite(main) {
  page(main, 'KVKK aydınlatma metni', `
  <h1>Kişisel verilerin korunması hakkında aydınlatma metni</h1>
  <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında sizi bilgilendirmek isteriz.</p>
  <h2>Veri sorumlusu</h2>
  <p>${esc(E.nom)}, ${esc(E.adresse)}. Başvurular için: <a href="/contact">iletişim formu</a>.</p>
  <h2>İşlenen veriler ve amaçları</h2>
  <ul>
    <li><strong>Hesap</strong>: e-posta adresi, şifre (şifrelenmiş olarak saklanır), görünen ad, il, bireysel/kurumsal bilgisi ve vergi numarası. Hesabınızı oluşturmak ve yönetmek için (KVKK md. 5/2-c, sözleşmenin ifası).</li>
    <li><strong>İlanlar ve fotoğraflar</strong>: yayınlamak için (md. 5/2-c). Yayında oldukları sürece herkes görebilir.</li>
    <li><strong>Fotoğraf kontrolü</strong>: her fotoğraf yayından önce yasak içerikleri ayıklamak için otomatik olarak incelenir, şüphe varsa bir kişi bakar (md. 5/2-f, ziyaretçileri korumaya yönelik meşru menfaat). Kontrolün sonucunu saklarız, fotoğrafın ayrı bir kopyasını saklamayız. İnceleme kişileri tanımak için kullanılmaz.</li>
    <li><strong>Yapıştırılan ilan metni</strong>: « Alanları doldur » butonunu kullanırsanız metin, alanları doldurmak için otomatik olarak okunur (md. 5/2-c). Bu metni saklamayız.</li>
    <li><strong>Mesajlar</strong>: üyeler arası iletişim için (md. 5/2-c). Sitede yalnızca konuşmanın iki tarafı okuyabilir. Kanunen gerekli olduğunda yetkili makamlarla paylaşılabilir (md. 5/2-ç).</li>
    <li><strong>Telefon</strong>: yalnızca bir ilanda siz yazarsanız, giriş yapmış üyelere gösterilir.</li>
    <li><strong>Şikâyetler ve iletişim mesajları</strong>: moderasyon ve size yanıt vermek için (md. 5/2-f, meşru menfaat; md. 5/2-ç, hukuki yükümlülük).</li>
    <li><strong>Bağlantı kayıtları</strong>: site güvenliği ve yer sağlayıcıların yasal yükümlülükleri için (md. 5/2-ç).</li>
  </ul>
  <p>E-posta adresiniz sitede asla gösterilmez. Verilerinizi satmıyoruz ve hedefli reklam kullanmıyoruz.</p>
  <h2>Saklama süresi</h2>
  <p>Hesap verileri hesap var olduğu sürece saklanır. Silinen bir ilan fotoğraflarıyla birlikte silinir. Mevzuatın öngördüğü kayıtlar, ilgili mevzuatta belirtilen süre boyunca saklanır.</p>
  <h2>Aktarım</h2>
  <p>Veriler yalnızca siteyi çalıştıran teknik hizmet sağlayıcılarımıza aktarılır: Supabase (veritabanı ve fotoğraflar, sunucular Almanya'da), Vercel (sitenin yayınlanması, ABD) ve OpenAI (fotoğrafların otomatik kontrolü ve yapıştırılan metinlerin okunması, Vercel aracılığıyla, ABD; yalnızca fotoğraf veya yapıştırdığınız metin iletilir, adınız iletilmez). Yurt dışına aktarım KVKK'nın 9. maddesine uygun olarak yapılır.</p>
  <h2>Çerezler</h2>
  <p>Sitede reklam çerezi veya ziyaretçi ölçüm aracı kullanılmaz. Tarayıcınıza yalnızca oturumunuzu açık tutmak için gerekli bilgiler kaydedilir.</p>
  <h2>Haklarınız (KVKK md. 11)</h2>
  <p>Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, aktarıldığı kişileri öğrenme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. Bilgilerinizin bir kısmını « Hesabım » sayfasından kendiniz değiştirebilirsiniz. Diğer talepler için <a href="/contact">iletişim formunu</a> kullanın.</p>`);
}
