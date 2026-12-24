// İki Yaka — application (comptes, profils, swipe, matchs, messagerie)
(function () {
  "use strict";
  var APP_VERSION = "2.2.0";
  var sb = window.supabase.createClient();
  var UNS = function (id, w, h) { return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&crop=faces&w=" + w + "&h=" + h + "&q=70"; };

  var T = {
    fr: {
      tDiscover: "Découvrir", tMatches: "Matchs", tLikes: "J'aime reçus", tProfile: "Profil",
      loading: "Chargement…", save: "Enregistrer", cancel: "Annuler", send: "Envoyer", back: "← Retour",
      loginTitle: "Bon retour parmi nous", loginLead: "Connectez-vous pour retrouver vos matchs et vos messages.",
      signupTitle: "Créez votre compte gratuit", signupLead: "Deux minutes pour commencer à swiper, en français, en turc ou en allemand.",
      artText: "D'Europe en Asie, une rencontre à un swipe.", illus: "Photo d'illustration",
      email: "Adresse e-mail", password: "Mot de passe",
      pwdHint: "8 caractères au minimum", adult: "J'ai 18 ans ou plus et j'accepte les ", terms: "conditions générales et la politique de confidentialité",
      btnLogin: "Me connecter", btnSignup: "Créer mon compte", toSignup: "Pas encore de compte ? Inscription gratuite", toLogin: "Déjà inscrit ? Me connecter",
      forgot: "Mot de passe oublié", resetSent: "Un lien de réinitialisation vient d'être envoyé à cette adresse.",
      confirmSent: "C'est presque fini : ouvrez l'e-mail de confirmation que nous venons d'envoyer pour activer votre compte.",
      errCreds: "E-mail ou mot de passe incorrect.", errAdult: "Cochez la case pour confirmer votre âge et accepter les conditions.",
      errEmail: "Écrivez une adresse e-mail avec un @.", errPwd: "Le mot de passe doit compter 8 caractères au minimum.",
      errGeneric: "Une erreur est survenue. Réessayez dans un instant.", errNotConfirmed: "Confirmez d'abord votre adresse avec le lien reçu par e-mail.",
      errExists: "Un compte existe déjà avec cette adresse.", errRate: "Trop de tentatives. Patientez quelques minutes.",
      newPwdTitle: "Nouveau mot de passe", newPwdBtn: "Enregistrer le mot de passe", pwdSaved: "Mot de passe enregistré.",
      obTitle: "Votre profil", obLead: "Une belle photo et quelques mots font toute la différence. Votre date de naissance reste privée : seul votre âge s'affiche.",
      name: "Prénom", birth: "Date de naissance", gender: "Je suis", g_homme: "Un homme", g_femme: "Une femme", g_autre: "Autre",
      looking: "Je recherche", l_hommes: "Des hommes", l_femmes: "Des femmes", l_tous: "Tout le monde",
      country: "Pays", c_FR: "France", c_DE: "Allemagne", c_TR: "Turquie", c_OTHER: "Autre pays", city: "Ville", langs: "Langues parlées",
      lg_fr: "Français", lg_tr: "Turc", lg_en: "Anglais", lg_de: "Allemand", lg_ar: "Arabe",
      bio: "Présentation", bioHint: "500 caractères au maximum",
      consent: "J'accepte que ma recherche (hommes, femmes ou tout le monde) soit utilisée pour me proposer des profils.",
      ageRange: "Tranche d'âge recherchée", ageMin: "Âge minimum", ageMax: "Âge maximum", photo: "Photo", choosePhoto: "Choisir une photo",
      photoHint: "JPEG, PNG ou WebP. Visible des seuls membres connectés.", create: "C'est parti !", saved: "Profil enregistré.",
      errAge: "Il faut avoir 18 ans ou plus pour s'inscrire.", errName: "Écrivez votre prénom (2 à 30 caractères).", errCity: "Écrivez votre ville.",
      errBirth: "Indiquez votre date de naissance.", errPick: "Répondez à « Je suis » et « Je recherche ».", errConsent: "Cochez la case de consentement pour continuer.",
      errRange: "Tranche d'âge : de 18 à 99 ans, le minimum sous le maximum.", errPhoto: "La photo n'a pas pu être envoyée. Essayez un autre fichier.",
      emptyDeckH: "Vous avez vu tous les profils du moment", emptyDeckP: "De nouveaux membres arrivent chaque jour. Revenez bientôt ou élargissez votre tranche d'âge dans Profil.", reload: "Actualiser",
      demoNote: "Le site vient d'ouvrir : voici des profils d'exemple pour essayer le swipe. Vos choix ne sont pas enregistrés. Les vrais membres apparaîtront ici.",
      demoTag: "Profil d'exemple · photo d'illustration", demoDone: "Bravo, vous avez essayé le swipe !",
      pass: "Passer", like: "J'aime", report: "Signaler", block: "Bloquer", nope: "NON", yes: "J'AIME",
      limit: "Vous avez utilisé vos 20 « J'aime » des dernières 24 heures. Revenez plus tard ou passez à Premium.",
      matchH: "C'est un match !", matchP: "{name} vous a aimé aussi. Écrivez le premier message.", write: "Envoyer un message", later: "Continuer à swiper",
      emptyMatchH: "Pas encore de match", emptyMatchP: "Quand une personne que vous aimez vous aime en retour, elle apparaît ici.", goDiscover: "Découvrir des profils",
      newMatch: "Nouveau match : dites bonjour 👋", you: "Vous : ", msgPh: "Votre message", pickChat: "Choisissez une conversation dans la liste.",
      unmatch: "Retirer le match", confirmUnmatch: "Retirer ce match ? La conversation sera effacée pour vous deux.",
      likesH: "J'aime reçus", likesN: "{n} personne(s) vous ont aimé", premiumP: "Avec Premium, voyez qui vous a aimé, matchez d'un geste et likez sans limite.",
      buy1: "1 mois · 12,99 €", buy3: "3 mois · 29,99 €", buy6: "6 mois · 47,99 €", payNote: "Prix TTC, paiement unique par carte, sans renouvellement automatique.",
      paidOk: "Merci ! Votre paiement est reçu, Premium s'active.", paidWait: "Paiement reçu. L'activation peut prendre une minute : rechargez la page.", premiumUntil: "Premium jusqu'au {d}",
      premiumPrices: "1 mois 12,99 € · 3 mois 29,99 € · 6 mois 47,99 €", noLikes: "Personne dans la liste pour l'instant.",
      reportH: "Signaler {name}", r_fake: "Faux profil", r_harassment: "Harcèlement ou insultes", r_inappropriate: "Photo ou texte déplacé", r_minor: "Personne mineure",
      r_scam: "Arnaque ou demande d'argent", r_other: "Autre raison", reason: "Motif", details: "Précisions (facultatif)", alsoBlock: "Bloquer aussi ce profil",
      sendReport: "Envoyer le signalement", reported: "Signalement envoyé.", blocked: "Profil bloqué.",
      confirmBlock: "Bloquer {name} ? Vous ne vous verrez plus et la conversation sera effacée.",
      settings: "Réglages du compte", hide: "Masquer mon profil dans Découvrir", plan: "Formule", planFree: "Gratuite", planPremium: "Premium",
      logout: "Me déconnecter", del: "Supprimer mon compte", confirmDel: "Supprimer définitivement votre compte, vos photos et vos conversations ?",
      legal: "Conditions et confidentialité", withdraw: "Se rétracter du contrat",
      banned: "Ce compte a été suspendu.", photoOf: "Photo de {name}", version: "Version"
    },
    tr: {
      tDiscover: "Keşfet", tMatches: "Eşleşmeler", tLikes: "Beğenenler", tProfile: "Profil",
      loading: "Yükleniyor…", save: "Kaydet", cancel: "Vazgeç", send: "Gönder", back: "← Geri",
      loginTitle: "Tekrar hoş geldiniz", loginLead: "Eşleşmelerinize ve mesajlarınıza ulaşmak için giriş yapın.",
      signupTitle: "Ücretsiz hesabınızı oluşturun", signupLead: "Kaydırmaya başlamak için iki dakika: Türkçe, Fransızca ya da Almanca.",
      artText: "Avrupa'dan Asya'ya, bir kaydırma uzağınızda.", illus: "Temsilî fotoğraf",
      email: "E-posta adresi", password: "Şifre",
      pwdHint: "En az 8 karakter", adult: "18 yaşında ya da daha büyüğüm ve şunları kabul ediyorum: ", terms: "kullanım koşulları ve gizlilik politikası",
      btnLogin: "Giriş yap", btnSignup: "Hesabımı oluştur", toSignup: "Hesabınız yok mu? Ücretsiz üye olun", toLogin: "Zaten üye misiniz? Giriş yapın",
      forgot: "Şifremi unuttum", resetSent: "Bu adrese bir sıfırlama bağlantısı gönderildi.",
      confirmSent: "Neredeyse bitti: hesabınızı etkinleştirmek için az önce gönderdiğimiz onay e-postasını açın.",
      errCreds: "E-posta ya da şifre hatalı.", errAdult: "Yaşınızı onaylamak ve koşulları kabul etmek için kutuyu işaretleyin.",
      errEmail: "@ içeren bir e-posta adresi yazın.", errPwd: "Şifre en az 8 karakter olmalı.",
      errGeneric: "Bir hata oluştu. Birazdan yeniden deneyin.", errNotConfirmed: "Önce e-postadaki bağlantıyla adresinizi onaylayın.",
      errExists: "Bu adresle zaten bir hesap var.", errRate: "Çok fazla deneme. Birkaç dakika bekleyin.",
      newPwdTitle: "Yeni şifre", newPwdBtn: "Şifreyi kaydet", pwdSaved: "Şifre kaydedildi.",
      obTitle: "Profiliniz", obLead: "Güzel bir fotoğraf ve birkaç söz her şeyi değiştirir. Doğum tarihiniz gizli kalır: yalnızca yaşınız görünür.",
      name: "Ad", birth: "Doğum tarihi", gender: "Ben", g_homme: "Erkeğim", g_femme: "Kadınım", g_autre: "Diğer",
      looking: "Aradığım", l_hommes: "Erkekler", l_femmes: "Kadınlar", l_tous: "Herkes",
      country: "Ülke", c_FR: "Fransa", c_DE: "Almanya", c_TR: "Türkiye", c_OTHER: "Başka ülke", city: "Şehir", langs: "Konuştuğum diller",
      lg_fr: "Fransızca", lg_tr: "Türkçe", lg_en: "İngilizce", lg_de: "Almanca", lg_ar: "Arapça",
      bio: "Tanıtım", bioHint: "En fazla 500 karakter",
      consent: "Aradığım kişi bilgisinin (erkekler, kadınlar ya da herkes) bana profil önermek için kullanılmasını kabul ediyorum.",
      ageRange: "Aranan yaş aralığı", ageMin: "En küçük yaş", ageMax: "En büyük yaş", photo: "Fotoğraf", choosePhoto: "Fotoğraf seç",
      photoHint: "JPEG, PNG ya da WebP. Yalnızca giriş yapmış üyeler görür.", create: "Hadi başlayalım!", saved: "Profil kaydedildi.",
      errAge: "Üye olmak için 18 yaşında ya da daha büyük olmalısınız.", errName: "Adınızı yazın (2-30 karakter).", errCity: "Şehrinizi yazın.",
      errBirth: "Doğum tarihinizi girin.", errPick: "« Ben » ve « Aradığım » sorularını yanıtlayın.", errConsent: "Devam etmek için onay kutusunu işaretleyin.",
      errRange: "Yaş aralığı: 18-99, en küçük yaş en büyükten küçük olmalı.", errPhoto: "Fotoğraf gönderilemedi. Başka bir dosya deneyin.",
      emptyDeckH: "Şu anki tüm profilleri gördünüz", emptyDeckP: "Her gün yeni üyeler geliyor. Yakında tekrar bakın ya da Profil sayfasından yaş aralığınızı genişletin.", reload: "Yenile",
      demoNote: "Site yeni açıldı: kaydırmayı denemeniz için örnek profiller. Seçimleriniz kaydedilmez. Gerçek üyeler burada görünecek.",
      demoTag: "Örnek profil · temsilî fotoğraf", demoDone: "Tebrikler, kaydırmayı denediniz!",
      pass: "Geç", like: "Beğen", report: "Şikâyet et", block: "Engelle", nope: "HAYIR", yes: "BEĞEN",
      limit: "Son 24 saatteki 20 beğeni hakkınızı kullandınız. Daha sonra gelin ya da Premium'a geçin.",
      matchH: "Eşleştiniz!", matchP: "{name} de sizi beğendi. İlk mesajı siz yazın.", write: "Mesaj gönder", later: "Kaydırmaya devam et",
      emptyMatchH: "Henüz eşleşme yok", emptyMatchP: "Beğendiğiniz biri sizi de beğendiğinde burada görünür.", goDiscover: "Profilleri keşfet",
      newMatch: "Yeni eşleşme: merhaba deyin 👋", you: "Siz: ", msgPh: "Mesajınız", pickChat: "Listeden bir sohbet seçin.",
      unmatch: "Eşleşmeyi kaldır", confirmUnmatch: "Bu eşleşme kaldırılsın mı? Sohbet ikiniz için de silinir.",
      likesH: "Beğenenler", likesN: "{n} kişi sizi beğendi", premiumP: "Premium ile sizi kimin beğendiğini görün, tek dokunuşla eşleşin ve sınırsız beğenin.",
      buy1: "1 ay · 12,99 €", buy3: "3 ay · 29,99 €", buy6: "6 ay · 47,99 €", payNote: "Fiyatlara KDV dahildir, kartla tek seferlik ödeme, otomatik yenileme yoktur.",
      paidOk: "Teşekkürler! Ödemeniz alındı, Premium etkinleşiyor.", paidWait: "Ödeme alındı. Etkinleşme bir dakika sürebilir: sayfayı yenileyin.", premiumUntil: "Premium bitiş tarihi: {d}",
      premiumPrices: "1 ay 12,99 € · 3 ay 29,99 € · 6 ay 47,99 €", noLikes: "Şimdilik listede kimse yok.",
      reportH: "{name} adlı üyeyi şikâyet et", r_fake: "Sahte profil", r_harassment: "Taciz ya da hakaret", r_inappropriate: "Uygunsuz fotoğraf ya da yazı", r_minor: "18 yaşından küçük",
      r_scam: "Dolandırıcılık ya da para isteği", r_other: "Başka neden", reason: "Neden", details: "Açıklama (isteğe bağlı)", alsoBlock: "Bu profili ayrıca engelle",
      sendReport: "Şikâyeti gönder", reported: "Şikâyet gönderildi.", blocked: "Profil engellendi.",
      confirmBlock: "{name} engellensin mi? Birbirinizi artık görmezsiniz ve sohbet silinir.",
      settings: "Hesap ayarları", hide: "Profilimi Keşfet bölümünde gizle", plan: "Paket", planFree: "Ücretsiz", planPremium: "Premium",
      logout: "Çıkış yap", del: "Hesabımı sil", confirmDel: "Hesabınız, fotoğraflarınız ve sohbetleriniz kalıcı olarak silinsin mi?",
      legal: "Koşullar ve gizlilik", withdraw: "Sözleşmeden cayma",
      banned: "Bu hesap askıya alındı.", photoOf: "{name} fotoğrafı", version: "Sürüm"
    },
    de: {
      tDiscover: "Entdecken", tMatches: "Matches", tLikes: "Likes", tProfile: "Profil",
      loading: "Wird geladen…", save: "Speichern", cancel: "Abbrechen", send: "Senden", back: "← Zurück",
      loginTitle: "Schön, dass du wieder da bist", loginLead: "Logge dich ein, um deine Matches und Nachrichten zu sehen.",
      signupTitle: "Erstelle dein kostenloses Konto", signupLead: "In zwei Minuten kannst du loswischen, auf Deutsch, Türkisch oder Französisch.",
      artText: "Von Europa nach Asien, nur einen Wisch entfernt.", illus: "Beispielfoto",
      email: "E-Mail-Adresse", password: "Passwort",
      pwdHint: "Mindestens 8 Zeichen", adult: "Ich bin mindestens 18 Jahre alt und akzeptiere die ", terms: "AGB und die Datenschutzerklärung",
      btnLogin: "Einloggen", btnSignup: "Konto erstellen", toSignup: "Noch kein Konto? Kostenlos registrieren", toLogin: "Schon registriert? Einloggen",
      forgot: "Passwort vergessen", resetSent: "Ein Link zum Zurücksetzen wurde an diese Adresse geschickt.",
      confirmSent: "Fast geschafft: Öffne die Bestätigungs-E-Mail, die wir dir gerade geschickt haben, um dein Konto zu aktivieren.",
      errCreds: "E-Mail oder Passwort ist falsch.", errAdult: "Setze das Häkchen, um dein Alter zu bestätigen und die Bedingungen zu akzeptieren.",
      errEmail: "Gib eine E-Mail-Adresse mit @ ein.", errPwd: "Das Passwort muss mindestens 8 Zeichen haben.",
      errGeneric: "Es ist ein Fehler aufgetreten. Versuche es gleich noch einmal.", errNotConfirmed: "Bestätige zuerst deine Adresse mit dem Link aus der E-Mail.",
      errExists: "Mit dieser Adresse gibt es schon ein Konto.", errRate: "Zu viele Versuche. Warte ein paar Minuten.",
      newPwdTitle: "Neues Passwort", newPwdBtn: "Passwort speichern", pwdSaved: "Passwort gespeichert.",
      obTitle: "Dein Profil", obLead: "Ein schönes Foto und ein paar Worte machen den Unterschied. Dein Geburtsdatum bleibt privat: Nur dein Alter wird angezeigt.",
      name: "Vorname", birth: "Geburtsdatum", gender: "Ich bin", g_homme: "Ein Mann", g_femme: "Eine Frau", g_autre: "Divers",
      looking: "Ich suche", l_hommes: "Männer", l_femmes: "Frauen", l_tous: "Alle",
      country: "Land", c_FR: "Frankreich", c_DE: "Deutschland", c_TR: "Türkei", c_OTHER: "Anderes Land", city: "Stadt", langs: "Sprachen, die ich spreche",
      lg_fr: "Französisch", lg_tr: "Türkisch", lg_en: "Englisch", lg_de: "Deutsch", lg_ar: "Arabisch",
      bio: "Über mich", bioHint: "Höchstens 500 Zeichen",
      consent: "Ich bin einverstanden, dass meine Suche (Männer, Frauen oder alle) genutzt wird, um mir Profile vorzuschlagen.",
      ageRange: "Gesuchte Altersspanne", ageMin: "Mindestalter", ageMax: "Höchstalter", photo: "Foto", choosePhoto: "Foto auswählen",
      photoHint: "JPEG, PNG oder WebP. Nur für eingeloggte Mitglieder sichtbar.", create: "Los geht's!", saved: "Profil gespeichert.",
      errAge: "Du musst mindestens 18 Jahre alt sein, um dich zu registrieren.", errName: "Gib deinen Vornamen ein (2 bis 30 Zeichen).", errCity: "Gib deine Stadt ein.",
      errBirth: "Gib dein Geburtsdatum an.", errPick: "Beantworte „Ich bin“ und „Ich suche“.", errConsent: "Setze das Häkchen bei der Einwilligung, um fortzufahren.",
      errRange: "Altersspanne: 18 bis 99 Jahre, das Mindestalter unter dem Höchstalter.", errPhoto: "Das Foto konnte nicht gesendet werden. Versuche eine andere Datei.",
      emptyDeckH: "Du hast alle aktuellen Profile gesehen", emptyDeckP: "Schau bald wieder vorbei oder erweitere deine Altersspanne unter „Profil“.", reload: "Aktualisieren",
      demoNote: "Die Seite ist neu: Hier sind Beispielprofile, um das Wischen auszuprobieren. Deine Auswahl wird nicht gespeichert. Echte Mitglieder erscheinen hier.",
      demoTag: "Beispielprofil · Beispielfoto", demoDone: "Super, du hast das Wischen ausprobiert!",
      pass: "Weiter", like: "Gefällt mir", report: "Melden", block: "Blockieren", nope: "NEIN", yes: "LIKE",
      limit: "Du hast deine 20 Likes der letzten 24 Stunden verbraucht. Komm später wieder oder hol dir Premium.",
      matchH: "Es ist ein Match!", matchP: "{name} mag dich auch. Schreib die erste Nachricht.", write: "Nachricht senden", later: "Weiter wischen",
      emptyMatchH: "Noch kein Match", emptyMatchP: "Wenn dich jemand, den du magst, auch mag, erscheint die Person hier.", goDiscover: "Profile entdecken",
      newMatch: "Neues Match: Sag Hallo 👋", you: "Du: ", msgPh: "Deine Nachricht", pickChat: "Wähle ein Gespräch aus der Liste.",
      unmatch: "Match auflösen", confirmUnmatch: "Dieses Match auflösen? Das Gespräch wird für euch beide gelöscht.",
      likesH: "Erhaltene Likes", likesN: "Du gefällst {n} Person(en)", premiumP: "Mit Premium siehst du, wem du gefällst, matchst mit einem Klick und likst unbegrenzt.",
      buy1: "1 Monat · 12,99 €", buy3: "3 Monate · 29,99 €", buy6: "6 Monate · 47,99 €", payNote: "Endpreise, einmalige Kartenzahlung, keine automatische Verlängerung.",
      paidOk: "Danke! Deine Zahlung ist eingegangen, Premium wird aktiviert.", paidWait: "Zahlung eingegangen. Die Aktivierung kann eine Minute dauern: Lade die Seite neu.", premiumUntil: "Premium bis {d}",
      premiumPrices: "1 Monat 12,99 € · 3 Monate 29,99 € · 6 Monate 47,99 €", noLikes: "Im Moment ist niemand auf der Liste.",
      reportH: "{name} melden", r_fake: "Falsches Profil", r_harassment: "Belästigung oder Beleidigung", r_inappropriate: "Unangemessenes Foto oder Text", r_minor: "Minderjährige Person",
      r_scam: "Betrug oder Geldforderung", r_other: "Anderer Grund", reason: "Grund", details: "Details (freiwillig)", alsoBlock: "Dieses Profil auch blockieren",
      sendReport: "Meldung senden", reported: "Meldung gesendet.", blocked: "Profil blockiert.",
      confirmBlock: "{name} blockieren? Ihr seht euch nicht mehr und das Gespräch wird gelöscht.",
      settings: "Kontoeinstellungen", hide: "Mein Profil in „Entdecken“ verstecken", plan: "Tarif", planFree: "Kostenlos", planPremium: "Premium",
      logout: "Ausloggen", del: "Mein Konto löschen", confirmDel: "Konto, Fotos und Gespräche endgültig löschen?",
      legal: "AGB und Datenschutz", withdraw: "Vertrag widerrufen",
      banned: "Dieses Konto wurde gesperrt.", photoOf: "Foto von {name}", version: "Version"
    }
  };

  // Profils d'exemple, affichés seulement quand aucun vrai profil n'est disponible (choix non enregistrés)
  var DEMO = [
    { id: "d1", display_name: "Elif", age: 29, country: "TR", city: "İzmir", languages: ["tr", "fr"], img: UNS("1662850886700-4ec19bd30d11", 700, 980), bio: { fr: "Professeure de français. Marchés du dimanche et longs petits-déjeuners.", tr: "Fransızca öğretmeni. Pazar pazarları ve uzun kahvaltılar.", de: "Französischlehrerin. Sonntagsmarkt und langes Frühstück." } },
    { id: "d2", display_name: "Julien", age: 32, country: "FR", city: "Lyon", languages: ["fr", "en"], img: UNS("1522529599102-193c0d76b5b6", 700, 980), bio: { fr: "Cuisinier. Je rêve de voir le Bosphore au coucher du soleil.", tr: "Aşçı. Gün batımında Boğaz'ı görmeyi hayal ediyorum.", de: "Koch. Ich träume davon, den Bosporus bei Sonnenuntergang zu sehen." } },
    { id: "d3", display_name: "Deniz", age: 27, country: "FR", city: "Strasbourg", languages: ["tr", "fr", "de"], img: UNS("1594756154841-ac5d160dbf46", 700, 980), bio: { fr: "Entre Strasbourg et Istanbul. Randonnée, photo et çay.", tr: "Strazburg ile İstanbul arasında. Doğa yürüyüşü, fotoğraf ve çay.", de: "Zwischen Straßburg und İstanbul. Wandern, Fotografie und Çay." } },
    { id: "d4", display_name: "Emre", age: 31, country: "TR", city: "İstanbul", languages: ["tr", "en"], img: UNS("1564564244660-5d73c057f2d2", 700, 980), bio: { fr: "Ingénieur à Kadıköy. J'apprends le français, aidez-moi !", tr: "Kadıköy'de mühendis. Fransızca öğreniyorum, yardım edin!", de: "Ingenieur in Kadıköy. Ich lerne Französisch, helft mir!" } }
  ];

  var S = { lang: "fr", user: null, me: null, view: "discover", deck: [], demo: false, demoLeft: [], matches: [], chat: null, channel: null, poll: null, recovery: false, booted: false };
  var root = document.getElementById("app"), tabsEl = document.getElementById("tabs"), barEl = document.getElementById("bottombar"), langBtn = document.getElementById("lang");
  var urlCache = {};

  function t(k, vars) {
    var s = T[S.lang][k] || T.fr[k] || k, v;
    if (vars) for (v in vars) s = s.replace("{" + v + "}", vars[v]);
    return s;
  }
  function add(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(e, x); });
    else e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function h(tag, props) {
    var e = document.createElement(tag), k, v, i;
    if (props) for (k in props) {
      v = props[k];
      if (v == null || v === false) continue;
      if (k === "class") e.className = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (k === "value") e.value = v;
      else if (v === true) e.setAttribute(k, "");
      else e.setAttribute(k, v);
    }
    for (i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function svg(path, fill, stroke) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    p.setAttribute("fill", fill || "none");
    if (stroke) { p.setAttribute("stroke", stroke); p.setAttribute("stroke-width", "3"); p.setAttribute("stroke-linecap", "round"); }
    s.appendChild(p);
    return s;
  }
  var ICON_X = "M6 6l12 12M18 6L6 18", ICON_HEART = "M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z";
  function show() { root.textContent = ""; for (var i = 0; i < arguments.length; i++) add(root, arguments[i]); }
  function toast(msg) {
    var el = h("div", { class: "toast", role: "status" }, msg);
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }
  function modal(cls) {
    var box = h("div", { class: "modal__box" + (cls ? " " + cls : ""), role: "dialog", "aria-modal": "true" });
    for (var i = 1; i < arguments.length; i++) add(box, arguments[i]);
    var m = h("div", { class: "modal" }, box);
    function close() { m.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    m.addEventListener("click", function (e) { if (e.target === m) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(m);
    var f = box.querySelector("button, input, select, textarea");
    if (f) f.focus();
    return close;
  }
  function errMsg(e) {
    var m = (e && e.message) || "";
    if (/Invalid login credentials/i.test(m)) return t("errCreds");
    if (/not confirmed/i.test(m)) return t("errNotConfirmed");
    if (/already registered/i.test(m)) return t("errExists");
    if (/rate limit|too many|security purposes/i.test(m)) return t("errRate");
    if (/AGE_18/.test(m)) return t("errAge");
    if (/LIKE_LIMIT/.test(m)) return t("limit");
    if (/BANNED/.test(m)) return t("banned");
    if (/Password should/i.test(m)) return t("errPwd");
    return t("errGeneric");
  }
  function premium() { var m = S.me; return !!(m && m.is_premium && (!m.premium_until || new Date(m.premium_until) > new Date())); }
  var PAY = { 1: "https://buy.stripe.com/5kQ8wP2Hg1bl9pKgFz4F20y", 3: "https://buy.stripe.com/cNiaEXdlU2fpdG0fBv4F20z", 6: "https://buy.stripe.com/9B6aEXdlUdY79pK0GB4F20A" };
  function payUrl(n) {
    return PAY[n] + "?client_reference_id=" + encodeURIComponent(S.user.id) + "&prefilled_email=" + encodeURIComponent(S.user.email || "") + "&locale=" + S.lang;
  }
  function premiumBox() {
    return h("div", { class: "panel", style: "background:var(--grad);color:#fff;border:0" },
      h("h2", { style: "font-size:28px;color:#fff" }, "Premium"), h("p", null, t("premiumP")),
      h("div", { style: "display:grid;gap:10px" }, [1, 3, 6].map(function (n) {
        return h("a", { class: "btn" + (n === 3 ? " btn--primary" : ""), href: payUrl(n), style: n === 3 ? "background:#fff;color:var(--coral-d)" : "background:transparent;color:#fff;border-color:#fff" }, t("buy" + n));
      })),
      h("p", { class: "small", style: "opacity:.9" }, t("payNote"), " ", h("a", { href: "legal.html#cgv", target: "_blank", rel: "noopener", style: "color:#fff" }, t("legal")), " · ", h("a", { href: "retractation.html", target: "_blank", rel: "noopener", style: "color:#fff" }, t("withdraw"))));
  }
  function untilText() { return S.me && S.me.premium_until ? t("premiumUntil", { d: new Date(S.me.premium_until).toLocaleDateString({ tr: "tr-TR", de: "de-DE", fr: "fr-FR" }[S.lang]) }) : ""; }
  function initial(p) { return (p.display_name || "?").charAt(0).toUpperCase(); }
  async function photoUrl(path) {
    if (!path) return null;
    var c = urlCache[path];
    if (c && c.exp > Date.now()) return c.url;
    var r = await sb.storage.from("photos").createSignedUrl(path, 3600);
    if (r.error || !r.data) return null;
    urlCache[path] = { url: r.data.signedUrl, exp: Date.now() + 3300000 };
    return r.data.signedUrl;
  }
  function putImg(holder, url, alt, clear) {
    var img = h("img", { src: url, alt: alt || "", onerror: function () { img.remove(); } });
    if (clear) holder.textContent = "";
    holder.insertBefore(img, holder.firstChild);
  }
  function fillPhoto(holder, p, alt, clear) {
    if (p.img) return putImg(holder, p.img, alt, clear);
    if (!p.photo_path) return;
    photoUrl(p.photo_path).then(function (u) { if (u) putImg(holder, u, alt, clear); });
  }
  function avatar(p) { var a = h("span", { class: "avatar" }, initial(p)); fillPhoto(a, p, "", true); return a; }
  function bioOf(p) { return p.bio && typeof p.bio === "object" ? p.bio[S.lang] : p.bio; }

  // Carte de profil façon appli de rencontre
  function scard(p, tag) {
    var bio = bioOf(p);
    var c = h("div", { class: "scard" },
      h("span", { class: "scard__initial" }, initial(p)),
      tag ? h("span", { class: "tag" }, tag) : null,
      h("span", { class: "stamp stamp--like" }, t("yes")),
      h("span", { class: "stamp stamp--nope" }, t("nope")),
      h("div", { class: "scard__shade" }),
      h("div", { class: "scard__info" },
        h("div", { class: "scard__name" }, p.display_name + ", " + p.age),
        h("div", { class: "scard__meta" }, "📍 " + p.city + " · " + t("c_" + p.country)),
        bio ? h("div", { class: "scard__bio" }, bio) : null,
        p.languages && p.languages.length ? h("div", { class: "chips" }, p.languages.map(function (l) { return h("span", { class: "chip" }, t("lg_" + l)); })) : null));
    fillPhoto(c, p, t("photoOf", { name: p.display_name }));
    return c;
  }

  // ---------- Langue et onglets ----------
  function setLang(l, persist) {
    S.lang = T[l] ? l : "fr";
    document.documentElement.lang = S.lang;
    try { localStorage.setItem("iy_lang", S.lang); } catch (e) {}
    langBtn.value = S.lang; langBtn.setAttribute("aria-label", { fr: "Langue", tr: "Dil", de: "Sprache" }[S.lang]);
    if (persist && S.me && S.me.lang !== S.lang) { S.me.lang = S.lang; sb.from("profiles").update({ lang: S.lang }).eq("id", S.user.id).then(function () {}); }
  }
  function unread() { return S.matches.reduce(function (n, m) { return n + (m.unread || 0); }, 0); }
  function drawTabs() {
    var on = !!(S.user && S.me && !S.me.is_banned && !S.recovery);
    [tabsEl, barEl].forEach(function (box) {
      box.textContent = "";
      box.hidden = !on;
      if (!on) return;
      [["discover", "tDiscover", "🔥"], ["matches", "tMatches", "💬"], ["likes", "tLikes", "⭐"], ["profile", "tProfile", "👤"]].forEach(function (x) {
        var n = x[0] === "matches" ? unread() : 0;
        box.appendChild(h("button", { class: "tab", type: "button", "aria-current": S.view === x[0] ? "page" : null, onclick: function () { go(x[0]); } },
          h("span", { class: "ico", "aria-hidden": "true" }, x[2]), t(x[1]), n ? h("span", { class: "badge" }, n) : null));
      });
    });
  }
  function leaveChat() {
    if (S.poll) { clearInterval(S.poll); S.poll = null; }
    S.chat = null;
  }
  function go(view, arg) {
    leaveChat();
    S.view = view;
    drawTabs();
    window.scrollTo(0, 0);
    ({ discover: viewDiscover, matches: viewMatches, likes: viewLikes, profile: viewProfile })[view](arg);
  }

  // ---------- Connexion ----------
  function field(label, input, id, hint) {
    input.id = id;
    return h("div", { class: "field" }, h("label", { for: id }, label), input, hint ? h("span", { class: "small muted" }, hint) : null);
  }
  function viewAuth(mode) {
    var signup = mode === "signup";
    var email = h("input", { type: "email", autocomplete: "email", required: true });
    var pwd = h("input", { type: "password", autocomplete: signup ? "new-password" : "current-password", required: true, minlength: signup ? "8" : null });
    var adult = h("input", { type: "checkbox", id: "adult" });
    var status = h("p", { class: "status", role: "status" });
    var btn = h("button", { class: "btn btn--primary btn--block", type: "submit" }, t(signup ? "btnSignup" : "btnLogin"));
    function say(msg, ok) { status.textContent = msg; status.className = "status " + (ok ? "status--ok" : "status--err"); }
    var form = h("form", { class: "narrow", novalidate: true, style: "margin:0;width:100%", onsubmit: async function (e) {
      e.preventDefault();
      var em = email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(em)) { email.focus(); return say(t("errEmail")); }
      if (pwd.value.length < (signup ? 8 : 1)) { pwd.focus(); return say(t("errPwd")); }
      if (signup && !adult.checked) { adult.focus(); return say(t("errAdult")); }
      btn.disabled = true; say("");
      var r;
      if (signup) {
        r = await sb.auth.signUp({ email: em, password: pwd.value, options: { emailRedirectTo: location.origin + "/app.html" } });
        if (!r.error && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) r = { error: { message: "already registered" } };
        if (!r.error && !r.data.session) { btn.disabled = false; form.reset(); return say(t("confirmSent"), true); }
      } else {
        r = await sb.auth.signInWithPassword({ email: em, password: pwd.value });
      }
      btn.disabled = false;
      if (r.error) say(errMsg(r.error));
    } },
      h("h1", { style: "font-size:40px" }, t(signup ? "signupTitle" : "loginTitle")),
      h("p", { class: "muted" }, t(signup ? "signupLead" : "loginLead")),
      field(t("email"), email, "email"),
      field(t("password"), pwd, "pwd", signup ? t("pwdHint") : null),
      signup ? h("label", { class: "check", for: "adult" }, adult, h("span", null, t("adult"), h("a", { class: "link", href: "legal.html#cgv", target: "_blank", rel: "noopener" }, t("terms")), ".")) : null,
      btn, status,
      h("button", { class: "link", type: "button", onclick: function () { viewAuth(signup ? "login" : "signup"); } }, t(signup ? "toLogin" : "toSignup")),
      signup ? null : h("button", { class: "link", type: "button", style: "color:var(--muted)", onclick: async function () {
        var em = email.value.trim();
        if (!/^\S+@\S+\.\S+$/.test(em)) { email.focus(); return say(t("errEmail")); }
        var r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + "/app.html" });
        if (r.error) say(errMsg(r.error)); else say(t("resetSent"), true);
      } }, t("forgot")));
    var art = h("div", { class: "authart" }, h("small", null, t("illus")), h("p", null, t("artText")));
    putImg(art, "https://images.unsplash.com/photo-1466979939565-131c4b39a51b?auto=format&fit=crop&w=900&h=1100&q=70", "");
    show(h("div", { class: "authgrid" }, art, form));
  }
  function viewNewPassword() {
    var pwd = h("input", { type: "password", autocomplete: "new-password", minlength: "8", required: true });
    var status = h("p", { class: "status status--err", role: "status" });
    show(h("form", { class: "narrow panel", novalidate: true, onsubmit: async function (e) {
      e.preventDefault();
      if (pwd.value.length < 8) { status.textContent = t("errPwd"); return; }
      var r = await sb.auth.updateUser({ password: pwd.value });
      if (r.error) { status.textContent = errMsg(r.error); return; }
      S.recovery = false; toast(t("pwdSaved")); boot();
    } }, h("h1", { style: "font-size:34px" }, t("newPwdTitle")), field(t("password"), pwd, "npwd", t("pwdHint")),
      h("button", { class: "btn btn--primary btn--block", type: "submit" }, t("newPwdBtn")), status));
  }

  // ---------- Profil ----------
  function options(name, values, prefix, current, multi) {
    return h("div", { class: "opts" }, values.map(function (v) {
      var inp = h("input", { type: multi ? "checkbox" : "radio", name: name, value: v });
      inp.checked = multi ? (current || []).indexOf(v) >= 0 : current === v;
      return h("label", null, inp, t(prefix + v));
    }));
  }
  function resize(file) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1080 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        c.toBlob(function (b) { b ? res(b) : rej(new Error("blob")); }, "image/jpeg", 0.85);
      };
      img.onerror = rej;
      img.src = URL.createObjectURL(file);
    });
  }
  async function uploadPhoto(file, oldPath) {
    var blob = await resize(file), path = S.user.id + "/" + Date.now() + ".jpg";
    var r = await sb.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
    if (r.error) throw r.error;
    if (oldPath) sb.storage.from("photos").remove([oldPath]).then(function () {});
    return path;
  }
  function adultLimit() { var d = new Date(); d.setFullYear(d.getFullYear() - 18); return d.toISOString().slice(0, 10); }
  function profileForm(isNew) {
    var me = S.me || {}, file = null;
    var name = h("input", { type: "text", autocomplete: "given-name", maxlength: "30", value: me.display_name || "" });
    var birth = h("input", { type: "date", max: adultLimit(), min: "1900-01-01" });
    var country = h("select", null, ["FR", "DE", "TR", "OTHER"].map(function (c) { return h("option", { value: c }, t("c_" + c)); }));
    country.value = me.country || S.lang.toUpperCase();
    var city = h("input", { type: "text", maxlength: "60", autocomplete: "address-level2", value: me.city || "" });
    var bio = h("textarea", { maxlength: "500" }); bio.value = me.bio || "";
    var min = h("input", { type: "number", inputmode: "numeric", min: "18", max: "99", value: me.pref_min_age || 18 });
    var max = h("input", { type: "number", inputmode: "numeric", min: "18", max: "99", value: me.pref_max_age || 99 });
    var consent = h("input", { type: "checkbox", id: "consent" });
    var av = h("span", { class: "avatar" }, initial({ display_name: me.display_name || "?" }));
    if (me.photo_path) fillPhoto(av, me, "", true);
    var pick = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: true, onchange: function () {
      file = pick.files[0] || null;
      if (file) putImg(av, URL.createObjectURL(file), "", true);
    } });
    var status = h("p", { class: "status", role: "status" });
    var btn = h("button", { class: "btn btn--primary btn--block", type: "submit" }, t(isNew ? "create" : "save"));
    function say(msg, ok) { status.textContent = msg; status.className = "status " + (ok ? "status--ok" : "status--err"); }
    var form = h("form", { class: isNew ? "narrow panel" : "panel", novalidate: true, onsubmit: async function (e) {
      e.preventDefault();
      var g = form.querySelector("[name=gender]:checked"), l = form.querySelector("[name=looking]:checked");
      var langs = Array.prototype.map.call(form.querySelectorAll("[name=langs]:checked"), function (i) { return i.value; });
      var nm = name.value.trim(), ct = city.value.trim(), a = parseInt(min.value, 10), b = parseInt(max.value, 10);
      if (nm.length < 2 || nm.length > 30) { name.focus(); return say(t("errName")); }
      if (isNew && !birth.value) { birth.focus(); return say(t("errBirth")); }
      if (isNew && birth.value > adultLimit()) { birth.focus(); return say(t("errAge")); }
      if (!g || !l) return say(t("errPick"));
      if (!ct) { city.focus(); return say(t("errCity")); }
      if (!(a >= 18 && b <= 99 && a <= b)) { min.focus(); return say(t("errRange")); }
      if (isNew && !consent.checked) { consent.focus(); return say(t("errConsent")); }
      btn.disabled = true; say("");
      var data = { display_name: nm, gender: g.value, looking_for: l.value, country: country.value, city: ct, bio: bio.value.trim(), languages: langs, pref_min_age: a, pref_max_age: b, lang: S.lang };
      try {
        if (file) data.photo_path = await uploadPhoto(file, me.photo_path);
      } catch (err) { btn.disabled = false; return say(t("errPhoto")); }
      var r;
      if (isNew) { data.id = S.user.id; data.birthdate = birth.value; r = await sb.from("profiles").insert(data); }
      else r = await sb.from("profiles").update(data).eq("id", S.user.id);
      btn.disabled = false;
      if (r.error) return say(errMsg(r.error));
      if (isNew) return boot();
      for (var k in data) S.me[k] = data[k];
      file = null; S.deck = [];
      say(t("saved"), true);
    } },
      isNew ? [h("h1", { style: "font-size:36px" }, t("obTitle")), h("p", { class: "muted" }, t("obLead"))] : h("h2", { style: "font-size:28px" }, t("obTitle")),
      h("div", { class: "field" }, h("span", { class: "small", style: "font-weight:600" }, t("photo")),
        h("div", { class: "photo-edit" }, av, h("div", null, h("button", { class: "btn", type: "button", onclick: function () { pick.click(); } }, "📷 " + t("choosePhoto")), pick)),
        h("span", { class: "small muted" }, t("photoHint"))),
      field(t("name"), name, "name"),
      isNew ? field(t("birth"), birth, "birth") : null,
      h("fieldset", { class: "field" }, h("legend", null, t("gender")), options("gender", ["femme", "homme", "autre"], "g_", me.gender)),
      h("fieldset", { class: "field" }, h("legend", null, t("looking")), options("looking", ["hommes", "femmes", "tous"], "l_", me.looking_for)),
      h("div", { class: "two" }, field(t("country"), country, "country"), field(t("city"), city, "city")),
      h("fieldset", { class: "field" }, h("legend", null, t("langs")), options("langs", ["fr", "tr", "en", "de", "ar"], "lg_", me.languages || [S.lang], true)),
      field(t("bio"), bio, "bio", t("bioHint")),
      h("fieldset", { class: "field" }, h("legend", null, t("ageRange")), h("div", { class: "two" }, field(t("ageMin"), min, "amin"), field(t("ageMax"), max, "amax"))),
      isNew ? h("label", { class: "check", for: "consent" }, consent, h("span", null, t("consent"))) : null,
      btn, status);
    return form;
  }
  function viewProfile() {
    var hide = h("input", { type: "checkbox", id: "hide", onchange: async function () {
      var r = await sb.from("profiles").update({ is_hidden: hide.checked }).eq("id", S.user.id);
      if (r.error) { hide.checked = !hide.checked; toast(errMsg(r.error)); } else S.me.is_hidden = hide.checked;
    } });
    hide.checked = !!S.me.is_hidden;
    show(h("div", { class: "narrow", style: "max-width:560px" }, profileForm(false),
      h("div", { class: "panel" }, h("h2", { style: "font-size:24px" }, t("settings")),
        h("label", { class: "check", for: "hide" }, hide, h("span", null, t("hide"))),
        h("p", null, t("plan") + (S.lang === "fr" ? " : " : ": "), h("strong", null, t(premium() ? "planPremium" : "planFree")), premium() && S.me.premium_until ? " (" + untilText() + ")" : ""),
        premium() ? null : premiumBox(),
        h("p", { class: "small muted" }, S.user.email),
        h("div", { class: "btn-row" },
          h("button", { class: "btn", type: "button", onclick: function () { sb.auth.signOut(); } }, t("logout")),
          h("a", { class: "btn", href: "legal.html", target: "_blank", rel: "noopener" }, t("legal")),
          h("a", { class: "btn", href: "retractation.html", target: "_blank", rel: "noopener" }, t("withdraw"))),
        h("button", { class: "link", type: "button", style: "justify-self:start", onclick: async function () {
          if (!confirm(t("confirmDel"))) return;
          var l = await sb.storage.from("photos").list(S.user.id);
          if (l.data && l.data.length) await sb.storage.from("photos").remove(l.data.map(function (f) { return S.user.id + "/" + f.name; }));
          var r = await sb.rpc("delete_my_account");
          if (r.error) return toast(errMsg(r.error));
          try { await sb.auth.signOut({ scope: "local" }); } catch (e) {}
          location.href = "index.html";
        } }, t("del")),
        h("p", { class: "small muted" }, t("version") + " " + APP_VERSION))));
  }

  // ---------- Signalement et blocage ----------
  function actionsMenu(p, after, extra) {
    return h("div", { class: "menu" }, extra || null,
      h("button", { class: "link", type: "button", onclick: function () { reportDialog(p, after); } }, t("report")),
      h("button", { class: "link", type: "button", onclick: async function () {
        if (!confirm(t("confirmBlock", { name: p.display_name }))) return;
        var r = await sb.rpc("block_user", { p_target: p.id });
        if (r.error) return toast(errMsg(r.error));
        toast(t("blocked")); after();
      } }, t("block")));
  }
  function reportDialog(p, after) {
    var reason = h("select", null, ["fake", "harassment", "inappropriate", "minor", "scam", "other"].map(function (r) { return h("option", { value: r }, t("r_" + r)); }));
    var details = h("textarea", { maxlength: "1000" });
    var also = h("input", { type: "checkbox", id: "also" }); also.checked = true;
    var close = modal("", h("h2", { style: "font-size:26px" }, t("reportH", { name: p.display_name })),
      field(t("reason"), reason, "reason"), field(t("details"), details, "details"),
      h("label", { class: "check", for: "also" }, also, h("span", null, t("alsoBlock"))),
      h("div", { class: "btn-row" },
        h("button", { class: "btn btn--primary", type: "button", onclick: async function () {
          var r = await sb.from("reports").insert({ reporter: S.user.id, reported: p.id, reason: reason.value, details: details.value.trim() });
          if (r.error) return toast(errMsg(r.error));
          sb.functions.invoke("signalement");
          if (also.checked) await sb.rpc("block_user", { p_target: p.id });
          close(); toast(t("reported"));
          if (also.checked) after();
        } }, t("sendReport")),
        h("button", { class: "btn", type: "button", onclick: function () { close(); } }, t("cancel"))));
  }

  // ---------- Découvrir (swipe) ----------
  async function viewDiscover() {
    if (!S.deck.length && !S.demo) {
      show(h("p", { class: "narrow muted" }, t("loading")));
      var r = await sb.rpc("discover_profiles", { p_limit: 20 });
      if (S.view !== "discover") return;
      if (r.error) return show(h("p", { class: "narrow status--err" }, errMsg(r.error)));
      S.deck = r.data || [];
      if (!S.deck.length && !S.demoSeen) { S.demo = true; S.demoLeft = DEMO.slice(); }
    }
    drawDeck();
  }
  function drawDeck() {
    var list = S.demo ? S.demoLeft : S.deck;
    if (!list.length) {
      var done = S.demo;
      S.demo = false; S.demoSeen = true;
      return show(h("div", { class: "narrow" }, h("div", { class: "empty" },
        done ? h("p", { style: "font:700 18px/1.3 var(--display)" }, "🎉 " + t("demoDone")) : null,
        h("h1", { style: "font-size:28px" }, t("emptyDeckH")), h("p", { class: "muted" }, t("emptyDeckP")),
        h("div", null, h("button", { class: "btn btn--primary", type: "button", onclick: function () { S.deck = []; viewDiscover(); } }, t("reload"))))));
    }
    var deck = h("div", { class: "deck" });
    var shown = list.slice(0, 3);
    shown.forEach(function (p, i) {
      var c = scard(p, S.demo ? t("demoTag") : null);
      c.style.zIndex = String(10 - i);
      if (i) c.style.transform = "scale(" + (1 - i * 0.04) + ") translateY(" + i * 12 + "px)";
      deck.appendChild(c);
    });
    var top = deck.firstChild, p = shown[0], busy = false;
    var bPass = h("button", { class: "rbtn rbtn--big", type: "button", "aria-label": t("pass"), onclick: function () { decide(false); } }, svg(ICON_X, "none", "#ff6b6b"));
    var bLike = h("button", { class: "rbtn rbtn--big rbtn--like", type: "button", "aria-label": t("like"), onclick: function () { decide(true); } }, svg(ICON_HEART, "#fff"));
    function fly(liked, cb) {
      top.style.transition = "transform .35s ease-in, opacity .35s ease-in";
      top.style.transform = "translateX(" + (liked ? 1 : -1) * 600 + "px) rotate(" + (liked ? 24 : -24) + "deg)";
      top.style.opacity = "0";
      setTimeout(cb, 300);
    }
    function reset() { top.style.transition = "transform .25s"; top.style.transform = ""; stamps(0); }
    function stamps(dx) {
      top.querySelector(".stamp--like").style.opacity = Math.max(0, Math.min(1, dx / 100));
      top.querySelector(".stamp--nope").style.opacity = Math.max(0, Math.min(1, -dx / 100));
    }
    async function decide(liked) {
      if (busy) return;
      busy = true; bPass.disabled = bLike.disabled = true;
      stamps(liked ? 120 : -120);
      if (S.demo) { fly(liked, function () { S.demoLeft.shift(); drawDeck(); }); return; }
      var r = await sb.rpc("swipe", { p_target: p.id, p_liked: liked });
      if (r.error) { toast(errMsg(r.error)); busy = false; bPass.disabled = bLike.disabled = false; reset(); return; }
      fly(liked, function () {
        S.deck.shift();
        if (r.data && r.data.matched) matchDialog(p, r.data.match_id);
        if (S.view === "discover") viewDiscover();
      });
    }
    // Glisser la carte du dessus
    var sx = 0, sy = 0, dx = 0, drag = false;
    top.addEventListener("pointerdown", function (e) { if (busy) return; drag = true; sx = e.clientX; sy = e.clientY; dx = 0; top.style.transition = "none"; top.setPointerCapture(e.pointerId); });
    top.addEventListener("pointermove", function (e) {
      if (!drag) return;
      dx = e.clientX - sx;
      top.style.transform = "translate(" + dx + "px," + (e.clientY - sy) * 0.2 + "px) rotate(" + dx / 18 + "deg)";
      stamps(dx);
    });
    function end() { if (!drag) return; drag = false; if (Math.abs(dx) > 110) decide(dx > 0); else reset(); }
    top.addEventListener("pointerup", end);
    top.addEventListener("pointercancel", end);
    var keys = function (e) {
      if (S.view !== "discover" || document.querySelector(".modal") || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return;
      if (e.key === "ArrowRight") decide(true); else if (e.key === "ArrowLeft") decide(false);
    };
    if (S.keyHandler) document.removeEventListener("keydown", S.keyHandler);
    S.keyHandler = keys; document.addEventListener("keydown", keys);
    show(h("div", { class: "narrow", style: "gap:18px" },
      S.demo ? h("p", { class: "demo-note" }, "✨ " + t("demoNote")) : null,
      deck,
      h("div", { class: "deck-actions" }, bPass, bLike),
      S.demo ? null : actionsMenu(p, function () { S.deck.shift(); if (S.view === "discover") viewDiscover(); })));
  }
  function matchDialog(p, matchId) {
    var mine = avatar(S.me), theirs = avatar(p);
    var close = modal("modal__box--match", h("div", { class: "match-pair" }, mine, theirs),
      h("h2", { style: "font-size:36px;color:#fff" }, t("matchH")), h("p", null, t("matchP", { name: p.display_name })),
      h("button", { class: "btn btn--block", type: "button", onclick: function () { close(); go("matches", matchId); } }, "💬 " + t("write")),
      h("button", { class: "btn btn--ghost btn--block", type: "button", onclick: function () { close(); } }, t("later")));
  }

  // ---------- Matchs et messagerie ----------
  async function loadMatches() {
    var r = await sb.rpc("my_matches");
    if (!r.error) S.matches = r.data || [];
    drawTabs();
    return r;
  }
  async function viewMatches(openId) {
    show(h("p", { class: "narrow muted" }, t("loading")));
    var r = await loadMatches();
    if (S.view !== "matches") return;
    if (r.error) return show(h("p", { class: "narrow status--err" }, errMsg(r.error)));
    if (!S.matches.length) return show(h("div", { class: "narrow" }, h("div", { class: "empty" }, h("p", { style: "font-size:44px;line-height:1" }, "💞"),
      h("h1", { style: "font-size:28px" }, t("emptyMatchH")), h("p", { class: "muted" }, t("emptyMatchP")),
      h("div", null, h("button", { class: "btn btn--primary", type: "button", onclick: function () { go("discover"); } }, t("goDiscover"))))));
    var list = h("div", { class: "window__list" }), pane = h("div", { class: "chat" }, h("p", { class: "muted", style: "padding:24px" }, t("pickChat")));
    var win = h("div", { class: "window" }, list, pane);
    function drawList() {
      list.textContent = "";
      S.matches.forEach(function (m) {
        var last = m.last_body ? (m.last_sender === S.user.id ? t("you") : "") + m.last_body : t("newMatch");
        list.appendChild(h("button", { class: "row" + (S.chat && S.chat.id === m.match_id ? " is-active" : ""), type: "button", onclick: function () { open(m); } },
          avatar(m), h("span", { class: "row__main" }, h("span", { class: "row__name" }, m.display_name + ", " + m.age), h("span", { class: "row__last" }, last)),
          m.unread ? h("span", { class: "badge" }, m.unread) : null));
      });
    }
    function open(m) {
      leaveChat();
      var ids = {}, lastId = 0, other = { id: m.other_id, display_name: m.display_name, photo_path: m.photo_path };
      var msgs = h("div", { class: "chat__msgs", "aria-live": "polite" });
      var input = h("input", { type: "text", maxlength: "2000", autocomplete: "off", "aria-label": t("msgPh"), placeholder: t("msgPh") });
      S.chat = { id: m.match_id };
      m.unread = 0;
      win.classList.add("has-chat");
      function push(x) {
        if (ids[x.id]) return;
        ids[x.id] = 1; if (x.id > lastId) lastId = x.id;
        msgs.appendChild(h("div", { class: "msg" + (x.sender === S.user.id ? " msg--me" : "") }, x.body));
        msgs.scrollTop = msgs.scrollHeight;
        m.last_body = x.body; m.last_sender = x.sender;
      }
      function gone() { leaveChat(); S.matches = S.matches.filter(function (y) { return y.match_id !== m.match_id; }); viewMatches(); }
      pane.textContent = "";
      add(pane, [
        h("div", { class: "chat__head" },
          h("button", { class: "link back", type: "button", onclick: function () { leaveChat(); win.classList.remove("has-chat"); drawList(); drawTabs(); } }, t("back")),
          avatar(m), h("span", { style: "flex:1;min-width:0" }, h("span", { class: "row__name" }, m.display_name + ", " + m.age), h("span", { class: "small muted" }, m.city + " · " + t("c_" + m.country))),
          actionsMenu(other, gone, h("button", { class: "link", type: "button", onclick: async function () {
            if (!confirm(t("confirmUnmatch"))) return;
            var r = await sb.from("matches").delete().eq("id", m.match_id);
            if (r.error) return toast(errMsg(r.error));
            gone();
          } }, t("unmatch")))),
        msgs,
        h("form", { class: "chat__form", onsubmit: async function (e) {
          e.preventDefault();
          var body = input.value.trim();
          if (!body) return;
          input.value = "";
          var r = await sb.from("messages").insert({ match_id: m.match_id, sender: S.user.id, body: body }).select("id,sender,body,created_at").single();
          if (r.error) { input.value = body; return toast(errMsg(r.error)); }
          push(r.data);
        } }, input, h("button", { class: "btn btn--primary", type: "submit" }, t("send")))
      ]);
      drawList(); drawTabs();
      async function fetchNew() {
        var q = sb.from("messages").select("id,sender,body,created_at").eq("match_id", m.match_id).order("id", { ascending: true }).limit(300);
        if (lastId) q = q.gt("id", lastId);
        var r = await q;
        if (!S.chat || S.chat.id !== m.match_id || r.error) return;
        var fromOther = false;
        r.data.forEach(function (x) { if (!ids[x.id] && x.sender !== S.user.id) fromOther = true; push(x); });
        if (fromOther) sb.rpc("mark_read", { p_match: m.match_id }).then(function () {});
      }
      fetchNew();
      S.poll = setInterval(function () { if (!document.hidden) fetchNew(); }, 4000);
      input.focus();
    }
    drawList();
    show(win);
    var first = openId && S.matches.filter(function (m) { return m.match_id === openId; })[0];
    if (first) open(first);
    else if (window.matchMedia("(min-width:640px)").matches) open(S.matches[0]);
  }

  // ---------- J'aime reçus ----------
  async function viewLikes() {
    show(h("p", { class: "narrow muted" }, t("loading")));
    var c = await sb.rpc("likes_received_count");
    if (S.view !== "likes") return;
    var n = c.error ? 0 : c.data;
    var head = [h("h1", { style: "font-size:34px" }, t("likesH")), h("p", { class: "lead" }, "⭐ " + t("likesN", { n: n }))];
    if (!premium()) return show(h("div", { class: "narrow" }, head, premiumBox()));
    var r = await sb.rpc("likes_received");
    if (S.view !== "likes") return;
    if (r.error) return show(h("p", { class: "narrow status--err" }, errMsg(r.error)));
    if (!r.data.length) return show(h("div", { class: "narrow" }, head, h("p", { class: "muted" }, t("noLikes"))));
    show(h("div", { style: "display:grid;gap:24px" }, head, h("div", { class: "tiles" }, r.data.map(function (p) {
      var tile = h("div", { class: "tile" });
      async function act(liked) {
        var x = await sb.rpc("swipe", { p_target: p.id, p_liked: liked });
        if (x.error) return toast(errMsg(x.error));
        tile.remove();
        if (x.data && x.data.matched) matchDialog(p, x.data.match_id);
      }
      add(tile, [scard(p), h("div", { class: "deck-actions" },
        h("button", { class: "rbtn", type: "button", "aria-label": t("pass"), onclick: function () { act(false); } }, svg(ICON_X, "none", "#ff6b6b")),
        h("button", { class: "rbtn rbtn--like", type: "button", "aria-label": t("like"), onclick: function () { act(true); } }, svg(ICON_HEART, "#fff")))]);
      return tile;
    }))));
  }

  // ---------- Démarrage ----------
  async function boot() {
    leaveChat();
    if (!S.user) { S.me = null; S.deck = []; S.matches = []; drawTabs(); return viewAuth(new URLSearchParams(location.search).get("mode") === "signup" ? "signup" : "login"); }
    if (S.recovery) { drawTabs(); return viewNewPassword(); }
    show(h("p", { class: "narrow muted" }, t("loading")));
    var r = await sb.from("profiles").select("*").eq("id", S.user.id).maybeSingle();
    if (r.error) return show(h("p", { class: "narrow status--err" }, errMsg(r.error)));
    S.me = r.data;
    if (!S.me) { drawTabs(); return show(profileForm(true)); }
    if (S.me.is_banned) { drawTabs(); return show(h("div", { class: "narrow" }, h("p", null, t("banned")), h("button", { class: "btn", type: "button", onclick: function () { sb.auth.signOut(); } }, t("logout")))); }
    sb.from("profiles").update({ last_active: new Date().toISOString() }).eq("id", S.user.id).then(function () {});
    if (new URLSearchParams(location.search).get("paid") === "1") {
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      if (!premium()) {
        toast(t("paidOk"));
        for (var i = 0; i < 8 && !premium(); i++) {
          await new Promise(function (res) { setTimeout(res, 3000); });
          var q = await sb.from("profiles").select("*").eq("id", S.user.id).maybeSingle();
          if (q.data) S.me = q.data;
        }
        toast(premium() ? untilText() : t("paidWait"));
        if (premium()) S.view = "likes";
      }
    }
    loadMatches();
    go(S.view);
  }
  var stored = null;
  try { stored = localStorage.getItem("iy_lang"); } catch (e) {}
  setLang(stored || (navigator.language || "").slice(0, 2).toLowerCase());
  langBtn.addEventListener("change", function () {
    setLang(langBtn.value, true);
    if (!S.user) return boot();
    if (S.recovery) return viewNewPassword();
    if (!S.me) return show(profileForm(true));
    go(S.view);
  });
  sb.auth.onAuthStateChange(function (ev, session) {
    var user = session ? session.user : null, changed = (user && user.id) !== (S.user && S.user.id);
    if (ev === "PASSWORD_RECOVERY") S.recovery = true;
    if (!S.booted || changed || ev === "PASSWORD_RECOVERY") {
      S.booted = true; S.user = user;
      if (changed) { S.view = "discover"; S.deck = []; S.demo = false; S.demoSeen = false; }
      setTimeout(boot, 0);
    }
  });
})();
