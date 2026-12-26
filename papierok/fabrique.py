#!/usr/bin/env python3
"""Pages « guide » de papierok.fr : même en-tête et même pied que aide-dossier-retraite.html. À relancer après une modification."""
import json,re,pathlib
D=pathlib.Path(__file__).parent; M=(D/'aide-dossier-retraite.html').read_text()
ul=lambda x:'<ul>'+''.join(f'<li>{i}</li>' for i in x)+'</ul>'
ol=lambda x:'<ol>'+''.join(f'<li>{i}</li>' for i in x)+'</ol>'
DROIT='<p class="source">Nous mettons vos explications en forme, nous ne donnons pas de conseil juridique. Pour savoir si votre contestation est fondée, voyez un avocat ou un <a href="https://www.justice.fr/recherche/annuaires" target="_blank" rel="noopener">point-justice</a>, gratuit.</p>'
PRIX='<h2>Le prix</h2>\n<p>Vous recevez d’abord un devis gratuit et écrit. Rien ne commence sans votre accord, et vous pouvez arrêter à tout moment.</p>'
lien=lambda u,t:f'<a href="{u}" target="_blank" rel="noopener">{t}</a>'
G={
'aide-courrier-france-travail':('Courrier France Travail : comprendre et répondre','Trop-perçu, radiation, refus d’allocation : on lit le courrier avec vous et on prépare la réponse, à distance, partout en France. Devis gratuit.',
 'Un courrier de France Travail vous réclame de l’argent, annonce une radiation ou refuse une allocation ? Regardez d’abord la date : les délais pour répondre sont courts.',
 '<h2>On vous réclame un trop-perçu</h2><p>Vous avez trois possibilités, et le courrier doit les rappeler :</p>'+ul(['<strong>contester</strong>, par écrit et avec vos raisons, dans les deux mois qui suivent la notification ;','<strong>demander à payer en plusieurs fois</strong> ;','<strong>demander un effacement</strong>, total ou partiel, si vous ne pouvez pas rembourser.'])
 +'<p>Si vous recevez ensuite une « contrainte », le délai tombe à quinze jours. Ne laissez pas passer cette lettre.</p>'
 +'<h2>On peut vous aider à</h2>'+ul(['comprendre ce qu’on vous reproche et sur quelle période ;','retrouver les bulletins de paie et attestations utiles ;','mettre au propre, avec vos mots, votre contestation, votre demande de délai ou d’effacement ;','remplir une inscription ou une actualisation difficile.'])
 +'<h2>À préparer</h2>'+ol(['La photo du courrier, toutes les pages, avec la date.','Vos bulletins de paie de la période concernée.','Ce que vous avez déjà répondu, même par message.'])+PRIX
 +f'<p class="source">Règles vérifiées le 26 décembre 2026 : {lien("https://www.service-public.gouv.fr/particuliers/vosdroits/F31592","trop-perçu, fiche Service-Public")}. Vous pouvez aussi saisir gratuitement le médiateur de France Travail.</p>'+DROIT),
'aide-loyer-impaye':('Loyer impayé : que faire et à qui écrire','Retard de loyer ou commandement de payer : les délais, les aides gratuites et les courriers à envoyer. On les prépare avec vous à distance.',
 'Un retard de loyer se règle plus facilement dans les premières semaines. Écrivez au propriétaire avant qu’il ne vous écrive.',
 '<h2>Tout de suite</h2>'+ol(['Payez ce que vous pouvez, même une partie, et gardez la preuve.','Proposez par écrit un plan de remboursement réaliste.','Prévenez la CAF ou la MSA si vous touchez une aide au logement.','Demandez l’aide du Fonds de solidarité pour le logement (FSL) de votre département.'])
 +'<h2>Vous avez reçu un commandement de payer</h2><p>Il est remis par un commissaire de justice. Vous avez alors <strong>six semaines</strong> pour payer ou trouver un accord ; deux mois pour certains baux signés avant le 29 juillet 2023. Le délai exact est écrit sur le document.</p><p>Appelez sans attendre le numéro gratuit de prévention des expulsions, le <strong>0 805 160 075</strong>, du lundi au vendredi. Votre ADIL conseille aussi gratuitement.</p>'
 +'<h2>On peut vous aider à</h2>'+ul(['écrire au propriétaire ou à l’agence et proposer un échéancier ;','constituer le dossier FSL ;','rassembler les papiers pour un dossier de surendettement ;','répondre à un état des lieux ou à une régularisation de charges.'])+PRIX
 +f'<p class="source">Règles vérifiées le 26 décembre 2026 : {lien("https://www.service-public.gouv.fr/particuliers/vosdroits/F31272","loyers impayés, fiche Service-Public")}. Si vous êtes convoqué au tribunal, il faut un avocat ou un point-justice : nous vous orientons.</p>'),
'aide-impots-en-retard':('Impôts en retard : demander un délai de paiement','Vous ne pouvez pas payer vos impôts à temps ? Comment demander un délai, ce que coûte le retard et comment on prépare le courrier avec vous.',
 'Vous ne pouvez pas payer à la date prévue ? Écrivez au service des impôts avant cette date. Une demande claire, avec des chiffres, a plus de chances d’être acceptée.',
 '<h2>Ce que coûte un retard</h2><p>Une majoration de 10 % s’ajoute aux sommes non payées à temps. Si vous obtenez un délai et que vous le respectez, vous pouvez demander à l’administration d’annuler tout ou partie de cette majoration. Ce n’est pas automatique.</p>'
 +'<h2>Ce que la demande doit contenir</h2>'+ul(['le numéro de l’avis et votre numéro fiscal ;','la raison : chômage, séparation, maladie, baisse de revenus ;','vos revenus et vos charges du mois, avec les justificatifs ;','le montant que vous pouvez vraiment payer chaque mois.'])
 +'<p>Elle s’envoie gratuitement depuis la messagerie de votre espace sur impots.gouv.fr, ou par courrier.</p>'
 +'<h2>Vous avez reçu une SATD</h2><p>C’est une saisie sur votre salaire ou votre compte. Des délais courts s’appliquent pour contester : envoyez-nous la photo du document le jour même.</p>'
 +'<h2>On peut vous aider à</h2>'+ul(['écrire la demande de délai et préparer le budget à joindre ;','demander la remise d’une majoration ;','remplir et mettre en forme votre réclamation ;','comprendre une mise en demeure ou une SATD.'])+PRIX
 +f'<p class="source">Règles vérifiées le 26 décembre 2026 : {lien("https://www.impots.gouv.fr/particulier/questions/si-jobtiens-un-delai-de-paiement-aurai-je-des-penalites","délai de paiement, impots.gouv.fr")}.</p>'+DROIT),
}
B='<p class="suite"><a class="btn btn-primary" href="https://wa.me/33745281828" target="_blank" rel="noopener">Envoyer mon courrier sur WhatsApp</a><a class="btn btn-ghost" href="/">Tous les domaines</a></p>'
esc=lambda s:s.replace('&','&amp;').replace('"','&quot;')
def un(rx,rep,s,f=0):
    s,n=re.subn(rx,lambda m:rep,s,flags=f); assert n,rx; return s
for slug,(titre,desc,lead,corps) in G.items():
    url=f'https://papierok.fr/{slug}'; t=f'{titre} | Papier OK' if len(titre)<48 else titre
    s=M
    s=un(r'<title>.*?</title>',f'<title>{t}</title>',s)
    s=un(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{esc(desc)}">',s)
    s=un(r'<link rel="canonical" href="[^"]*">',f'<link rel="canonical" href="{url}">',s)
    for k,v in (('title',t),('description',desc),('url',url)): s=un(rf'<meta property="og:{k}" content="[^"]*">',f'<meta property="og:{k}" content="{esc(v)}">',s)
    ld=json.dumps({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Papier OK","item":"https://papierok.fr/"},{"@type":"ListItem","position":2,"name":titre,"item":url}]},ensure_ascii=False)
    s=un(r'<script type="application/ld\+json">.*?</script>',f'<script type="application/ld+json">{ld}</script>',s,re.S)
    s=un(r'<main class="guide">.*?</main>',f'<main class="guide"><div class="wrap"><h1>{titre}</h1>\n<p class="lead">{lead}</p>\n{corps}{B}</div></main>',s,re.S)
    (D/f'{slug}.html').write_text(s)
pages=['','aide-courrier-caf-impots','aide-dossier-retraite',*G,'turkce','mentions-legales']
(D/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>https://papierok.fr/{p}</loc><lastmod>2026-12-26</lastmod></url>\n' for p in pages)+'</urlset>\n')
