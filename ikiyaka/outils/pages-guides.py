# Fabrique les pages d'arrivée (Google) de İki Yaka. Usage : python3 outils/pages-guides.py
import json, html, pathlib
K = pathlib.Path(__file__).resolve().parent.parent / 'site'
U = 'https://ikiyaka.fr/'
e = lambda t: html.escape(t, quote=True)
T = {
 'fr': dict(skip='Aller au contenu', login='Se connecter', cta="Créer mon profil gratuitement", court="S'inscrire", accueil='/', site='Site', compte='Compte', legal='Informations légales', ml='Mentions légales', cgv='Conditions générales (CGU-CGV)', conf='Confidentialité', ret='Se rétracter du contrat', guides='À lire', note="Gratuit, sans carte bancaire. Réservé aux 18 ans et plus."),
 'de': dict(skip='Zum Inhalt', login='Einloggen', cta='Kostenloses Profil erstellen', court='Anmelden', accueil='/de', site='Website', compte='Konto', legal='Rechtliches', ml='Impressum', cgv='AGB', conf='Datenschutz', ret='Vertrag widerrufen', guides='Zum Lesen', note='Kostenlos, ohne Kreditkarte. Ab 18 Jahren.'),
 'tr': dict(skip='İçeriğe geç', login='Giriş yap', cta='Ücretsiz profilimi oluştur', court='Üye ol', accueil='/tr', site='Site', compte='Hesap', legal='Yasal bilgiler', ml='Künye', cgv='Genel koşullar', conf='Gizlilik', ret='Sözleşmeden cayma', guides='Okuyun', note='Ücretsiz, kredi kartı gerekmez. 18 yaş ve üzeri.'),
}
MENU = {
 'fr': [('rencontre-franco-turque', 'Rencontre franco-turque'), ('rencontre-franco-allemande', 'Rencontre franco-allemande'), ('conseils-rencontre-en-ligne', 'Éviter les arnaques')],
 'de': [('deutsch-franzoesische-partnersuche', 'Deutsch-französische Partnersuche')],
 'tr': [('fransa-turk-tanisma-sitesi', "Fransa'da Türk tanışma sitesi")],
}
PRIX_FR = "<p>Le profil, 20 « J'aime » par jour et la messagerie avec vos affinités sont gratuits. Premium est facultatif : 12,99 € pour 1 mois, 29,99 € pour 3 mois ou 47,99 € pour 6 mois, sans renouvellement automatique.</p>"
PAGES = {
'rencontre-franco-turque': dict(l='fr', paire={'fr': 'rencontre-franco-turque', 'tr': 'fransa-turk-tanisma-sitesi'},
  t='Rencontre franco-turque : le site entre deux rives', d='Site de rencontre franco-turc : célibataires de France et de Turquie, en français et en turc. Inscription gratuite, messagerie dès que c’est réciproque.',
  h='Rencontre franco-turque : trouvez quelqu’un qui comprend vos deux cultures', c="""
<p class="lead">Vous vivez en France et votre famille est à Konya ? Vous êtes à İzmir et vous parlez français ? İki Yaka veut dire « les deux rives ». C'est un site de rencontres fait pour les personnes qui vivent entre la France et la Turquie.</p>
{CTA}
<h2>Pourquoi un site entre la France et la Turquie ?</h2>
<p>Sur un grand site, il faut souvent expliquer pourquoi la famille compte autant, pourquoi on passe l'été en Turquie ou pourquoi on change de langue au milieu d'une phrase. Ici, tout le monde le sait déjà.</p>
<ul><li>Chacun indique son pays, sa ville et les langues qu'il parle.</li><li>Le site existe en français, en turc et en allemand.</li><li>Vous choisissez qui vous cherchez et la tranche d'âge.</li></ul>
<h2>Trois sujets à aborder tôt</h2>
<ol><li><strong>Le pays où vivre.</strong> Dites si vous êtes prêt à déménager, ou non.</li><li><strong>La place de la famille.</strong> Parlez des visites, des fêtes et de ce que vos parents attendent.</li><li><strong>La religion et les habitudes.</strong> Une question simple évite un malentendu plus tard.</li></ol>
<h2>Premier message : trois idées</h2>
<ul><li>« Tu passes l'été dans quelle ville en Turquie ? »</li><li>« Plutôt thé ou café le matin ? »</li><li>« Quel plat de chez toi me ferais-tu goûter en premier ? »</li></ul>
<h2>Combien ça coûte ?</h2>
{PRIX}
<h2>Le site vient d'ouvrir</h2>
<p>Les profils arrivent peu à peu. Il y en a encore peu, donc le vôtre sera bien visible : c'est le bon moment pour le créer.</p>"""),
'fransa-turk-tanisma-sitesi': dict(l='tr', paire={'fr': 'rencontre-franco-turque', 'tr': 'fransa-turk-tanisma-sitesi'},
  t="Fransa'da Türk tanışma sitesi | İki Yaka", d="Fransa'da yaşayan Türkler ve Türkiye'deki bekârlar için tanışma sitesi. Türkçe ve Fransızca. Üyelik ücretsiz, ilgi karşılıklıysa sohbet açılır.",
  h="Fransa'da Türk tanışma sitesi: iki yakadan birini bulun", c="""
<p class="lead">Fransa'da yaşıyorsunuz ama aileniz Türkiye'de mi? Ya da Türkiye'desiniz ve Fransızca biliyor musunuz? İki Yaka, iki ülke arasında yaşayan bekârlar için hazırlandı.</p>
{CTA}
<h2>Neden İki Yaka?</h2>
<ul><li>Herkes ülkesini, şehrini ve konuştuğu dilleri yazar.</li><li>Site Türkçe, Fransızca ve Almanca çalışır.</li><li>Siz beğenmeden kimse size mesaj yazamaz.</li><li>Fotoğrafları yalnızca giriş yapmış üyeler görür.</li></ul>
<h2>Baştan konuşulması iyi olan üç konu</h2>
<ol><li><strong>Nerede yaşamak istiyorsunuz?</strong> Taşınmaya hazır olup olmadığınızı açıkça söyleyin.</li><li><strong>Aile.</strong> Ziyaretlerden, bayramlardan ve beklentilerden söz edin.</li><li><strong>İnanç ve alışkanlıklar.</strong> Basit bir soru, sonraki yanlış anlamaları önler.</li></ol>
<h2>Güvenliğiniz için</h2>
<p>Tanımadığınız birine asla para göndermeyin. İlk buluşmayı kalabalık bir yerde yapın ve bir yakınınıza haber verin. Şüpheli bir profili sitedeki düğmeyle bildirin.</p>
<h2>Ücretler</h2>
<p>Profil, günde 20 beğeni ve eşleştiğiniz kişilerle mesajlaşma ücretsizdir. Premium isteğe bağlıdır: 1 ay 12,99 €, 3 ay 29,99 €, 6 ay 47,99 €. Otomatik yenilenmez.</p>
<h2>Site yeni açıldı</h2>
<p>Üyeler yavaş yavaş geliyor. Henüz az profil olduğu için sizinki daha kolay görülür.</p>"""),
'rencontre-franco-allemande': dict(l='fr', paire={'fr': 'rencontre-franco-allemande', 'de': 'deutsch-franzoesische-partnersuche'},
  t='Rencontre franco-allemande : célibataires des deux pays', d='Site de rencontre franco-allemand : célibataires de France et d’Allemagne, en français et en allemand. Profil gratuit, messagerie dès que c’est réciproque.',
  h='Rencontre franco-allemande : le Rhin n’est pas une frontière', c="""
<p class="lead">Strasbourg et Kehl, Forbach et Sarrebruck, Mulhouse et Fribourg : des milliers de personnes passent d'un pays à l'autre chaque jour. İki Yaka aide les célibataires de France et d'Allemagne à se trouver, en français ou en allemand.</p>
{CTA}
<h2>Pour qui ?</h2>
<ul><li>Vous habitez près de la frontière et vous travaillez de l'autre côté.</li><li>Vous êtes français et vous vivez à Berlin, Cologne ou Munich.</li><li>Vous êtes allemand et vous vivez à Paris, Lyon ou Strasbourg.</li><li>Vous aimez la langue et la culture de l'autre pays, et vous voulez la partager à deux.</li></ul>
<p>Le site est aussi ouvert aux familles franco-turques et germano-turques.</p>
<h2>Comment trouver quelqu'un du bon côté ?</h2>
<ol><li>Indiquez votre pays, votre ville et vos langues dans votre profil.</li><li>Écrivez votre présentation dans les deux langues, même avec des fautes. Deux phrases suffisent.</li><li>Dites jusqu'où vous êtes prêt à vous déplacer. Pour une première fois, une ville à mi-chemin est une bonne idée.</li></ol>
<h2>Trois sujets à aborder tôt</h2>
<ul><li><strong>La distance.</strong> Combien de week-ends par mois êtes-vous prêts à faire la route ?</li><li><strong>La langue.</strong> Laquelle parlerez-vous à deux ? Et avec la famille ?</li><li><strong>Le pays où vivre.</strong> Travail, impôts, école : la réponse compte plus qu'on ne le pense.</li></ul>
<h2>Premier message : trois idées</h2>
<ul><li>« Quel mot allemand n'existe pas en français et te manque ? »</li><li>« Marché de Noël : Strasbourg ou Cologne ? »</li><li>« Ton plus beau trajet en train entre les deux pays ? »</li></ul>
<h2>Combien ça coûte ?</h2>
{PRIX}
<h2>Le site vient d'ouvrir</h2>
<p>Les profils arrivent peu à peu. Il y en a encore peu, donc le vôtre sera bien visible.</p>"""),
'deutsch-franzoesische-partnersuche': dict(l='de', paire={'fr': 'rencontre-franco-allemande', 'de': 'deutsch-franzoesische-partnersuche'},
  t='Deutsch-französische Partnersuche: Singles beider Länder', d='Deutsch-französische Partnersuche: Triff Singles aus Deutschland und Frankreich, auf Deutsch und Französisch. Profil kostenlos, Chat bei Interesse beider.',
  h='Deutsch-französische Partnersuche: Der Rhein ist keine Grenze', c="""
<p class="lead">Kehl und Straßburg, Saarbrücken und Forbach, Freiburg und Mülhausen: Viele Menschen wechseln jeden Tag das Land. İki Yaka bringt Singles aus Deutschland und Frankreich zusammen, auf Deutsch oder auf Französisch.</p>
{CTA}
<h2>Für wen ist das?</h2>
<ul><li>Du wohnst nahe der Grenze und arbeitest auf der anderen Seite.</li><li>Du kommst aus Deutschland und lebst in Paris, Lyon oder Straßburg.</li><li>Du kommst aus Frankreich und lebst in Berlin, Köln oder München.</li><li>Du magst die Sprache und die Kultur des anderen Landes und möchtest sie zu zweit erleben.</li></ul>
<p>Auch deutsch-türkische und französisch-türkische Singles sind hier richtig.</p>
<h2>So findest du jemanden auf der anderen Seite</h2>
<ol><li>Gib in deinem Profil dein Land, deine Stadt und deine Sprachen an.</li><li>Schreib ein paar Worte in beiden Sprachen, auch mit Fehlern. Zwei Sätze reichen.</li><li>Sag, wie weit du fahren würdest. Eine Stadt auf halbem Weg passt gut für das erste Treffen.</li></ol>
<h2>Drei Themen für den Anfang</h2>
<ul><li><strong>Die Entfernung.</strong> An wie vielen Wochenenden im Monat würdet ihr fahren?</li><li><strong>Die Sprache.</strong> Welche sprecht ihr zu zweit? Und mit der Familie?</li><li><strong>Das Land.</strong> Arbeit, Steuern, Schule: Die Antwort ist wichtiger, als man denkt.</li></ul>
<h2>Drei Ideen für die erste Nachricht</h2>
<ul><li>„Welches französische Wort fehlt dir im Deutschen?“</li><li>„Weihnachtsmarkt: Straßburg oder Köln?“</li><li>„Deine schönste Zugfahrt zwischen den beiden Ländern?“</li></ul>
<h2>Was kostet es?</h2>
<p>Das Profil, 20 Likes pro Tag und der Chat mit deinen Matches sind kostenlos. Premium ist freiwillig: 12,99 € für 1 Monat, 29,99 € für 3 Monate oder 47,99 € für 6 Monate, ohne automatische Verlängerung.</p>
<h2>Die Website ist neu</h2>
<p>Die Profile kommen nach und nach dazu. Noch sind es wenige, deshalb fällt deines besonders auf.</p>"""),
'conseils-rencontre-en-ligne': dict(l='fr', paire=None,
  t='Rencontre en ligne : reconnaître une arnaque à temps', d='Les signes d’un faux profil, ce qu’il ne faut jamais envoyer, comment préparer un premier rendez-vous et qui prévenir en cas d’arnaque.',
  h='Rencontre en ligne : reconnaître une arnaque et se protéger', c="""
<p class="lead">Une règle suffit presque toujours : n'envoyez jamais d'argent à quelqu'un que vous n'avez pas rencontré. Voici comment repérer le reste.</p>
<h2>Les signes d'un faux profil</h2>
<ul><li>La personne tombe amoureuse en quelques jours.</li><li>Elle refuse l'appel vidéo, ou sa caméra est toujours cassée.</li><li>Elle veut quitter le site très vite pour une autre messagerie.</li><li>Un malheur arrive : douane, hôpital, billet d'avion, compte bloqué. Elle a besoin d'argent.</li><li>Elle propose un placement ou une cryptomonnaie qui rapporte beaucoup.</li></ul>
<h2>Ce que vous n'envoyez jamais</h2>
<ul><li>De l'argent, une carte cadeau ou un code reçu par SMS.</li><li>Une photo de votre pièce d'identité ou de votre carte bancaire.</li><li>Une image intime. Elle peut servir à vous faire chanter.</li></ul>
<h2>Vérifier en deux minutes</h2>
<ol><li>Demandez un court appel vidéo.</li><li>Cherchez la photo du profil avec la recherche d'images de votre navigateur.</li><li>Posez deux fois la même question, à quelques jours d'écart.</li></ol>
<h2>Le premier rendez-vous</h2>
<ul><li>Choisissez un café fréquenté, en journée.</li><li>Dites à un proche où vous allez et à quelle heure vous rentrez.</li><li>Venez et repartez par vos propres moyens.</li></ul>
<h2>Vous avez déjà payé ?</h2>
<p>Ce n'est pas une honte, ces personnes en font leur métier. Prévenez votre banque tout de suite, gardez les messages, puis demandez de l'aide sur <a href="https://www.cybermalveillance.gouv.fr" rel="noopener">cybermalveillance.gouv.fr</a>, le service public d'aide aux victimes. Vous pouvez aussi porter plainte.</p>
<h2>Sur İki Yaka</h2>
<p>Personne ne peut vous écrire sans que vous l'ayez aimé en retour. Chaque profil a un bouton « Signaler » avec le motif « Arnaque ou demande d'argent », et un bouton « Bloquer ».</p>
{CTA}"""),
}
for slug, p in PAGES.items():
    l, t = p['l'], T[p['l']]
    assert 25 <= len(p['t']) <= 62 and 100 <= len(p['d']) <= 158, (slug, len(p['t']), len(p['d']))
    cta = f'<div class="btn-row"><a class="btn btn--primary" href="/app.html?mode=signup">{t["cta"]}</a></div><p class="guide-note">{t["note"]}</p>'
    corps = p['c'].strip().replace('{CTA}', cta).replace('{PRIX}', PRIX_FR)
    alt = ''.join(f'\n<link rel="alternate" hreflang="{k}" href="{U}{v}">' for k, v in (p['paire'] or {}).items())
    ld = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'İki Yaka', 'item': U + t['accueil'].lstrip('/')}, {'@type': 'ListItem', 'position': 2, 'name': p['t'].split(' :')[0].split(':')[0]}]}
    autres = ''.join(f'<a href="/{a}">{e(b)}</a>' for a, b in MENU[l] if a != slug)
    langue = ''.join(f'<a href="/{v}" lang="{k}">{ {"fr":"Français","de":"Deutsch","tr":"Türkçe"}[k] }</a>' for k, v in (p['paire'] or {}).items() if k != l)
    (K / f'{slug}.html').write_text(f'''<!doctype html>
<html lang="{l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(p['t'])}</title>
<meta name="description" content="{e(p['d'])}">
<link rel="canonical" href="{U}{slug}">{alt}
<meta property="og:url" content="{U}{slug}"><meta property="og:title" content="{e(p['t'])}"><meta property="og:description" content="{e(p['d'])}"><meta property="og:type" content="article"><meta property="og:image" content="{U}{'partage-de.png' if l == 'de' else 'partage.png'}">
<meta name="theme-color" content="#ff4f7b">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700&family=Fredoka:wght@500;600&family=Nunito:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css?v=25">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body class="landing">
<header class="nav"><div class="wrap"><a class="skip" href="#top">{t['skip']}</a><a class="logo" href="{t['accueil']}"><img src="/logo.svg" alt="" width="40" height="40">İki Yaka</a><nav class="nav__links" aria-label="{t['guides']}">{''.join(f'<a href="/{a}">{e(b)}</a>' for a, b in MENU[l])}</nav><div class="nav__actions"><a class="word" href="/app.html">{t['login']}</a><a class="btn btn--primary" href="/app.html?mode=signup">{t['court']}</a></div></div></header>
<main id="top"><section class="guide-page"><div class="wrap"><article><h1>{p['h']}</h1>
{corps}
</article></div></section></main>
<footer class="closing"><div class="wrap"><div class="foot"><div><a class="logo" href="{t['accueil']}"><img src="/logo.svg" alt="" width="40" height="40">İki Yaka</a></div><div><h3>{t['guides']}</h3>{autres}{langue}</div><div><h3>{t['compte']}</h3><a href="/app.html?mode=signup">{t['court']}</a><a href="/app.html">{t['login']}</a></div><div><h3>{t['legal']}</h3><a href="/legal.html#mentions">{t['ml']}</a><a href="/legal.html#cgv">{t['cgv']}</a><a href="/legal.html#confidentialite">{t['conf']}</a><a href="/retractation.html">{t['ret']}</a></div></div><p class="legalrow"><span>© 2026 İki Yaka · TOUTAVENDRE, EI Abdurrahman CAKIR</span></p></div></footer>
</body>
</html>
''')
j = '2026-12-26'
u = [('', 1), ('tr', 1), ('de', 1)] + [(s, 1) for s in PAGES] + [('legal.html', 0)]
(K / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{U}{a}</loc>' + (f'<lastmod>{j}</lastmod>' if d else '') + '</url>\n' for a, d in u) + '</urlset>\n')
print(len(PAGES), 'pages')
