// İki Yaka — page d'accueil : langue (FR par défaut dans le HTML, TR ici) et démo des cartes à glisser
(function () {
  "use strict";
  var TR = {
    title: "İki Yaka: Fransa ile Türkiye arasında tanışma sitesi",
    skip: "İçeriğe geç",
    n1: "Mesajlar", n2: "Nasıl çalışır", n3: "Güvenlik", n4: "Ücretler", n5: "Sorular",
    login: "Giriş yap", ctaShort: "Üye ol", cta: "Ücretsiz profilimi oluştur", cta2: "Ücretsiz başla",
    h1a: "Karşı yakadan", h1b: "biriyle tanışın",
    lead: "Fransa ile Türkiye arasındaki tanışma sitesi. Beğenmek için sağa, geçmek için sola kaydırın: ilgi karşılıklı olduğunda sohbet açılır, Fransızca ya da Türkçe.",
    f1: "Üyelik ücretsiz", f2: "Fransızca ve Türkçe", f3: "Günde 20 beğeni hediye", f4: "Yalnızca 18 yaş ve üzeri",
    demo: "Denemelik demo", deckAria: "Demo: kaydırılacak profil kartları", pass: "Geç", like: "Beğen",
    hint: "Kartı kaydırın ya da düğmeleri kullanın",
    endH: "Gerçek profiller sizi bekliyor", endP: "Ücretsiz üye olun, iki yakadan üyeleri keşfedin.", again: "Demoyu yeniden başlat",
    k2: "Nasıl çalışır", s2h: "İlk mesaja üç adım",
    st1h: "Profilinizi oluşturun", st1p: "Bir fotoğraf, adınız, şehriniz, konuştuğunuz diller ve kendiniz hakkında birkaç söz. İki dakika yeter.",
    st2h: "Sağa ya da sola kaydırın", st2p: "Aradığınız kişiye ve yaş aralığınıza uyan profiller, Boğaz'ın iki yakasından, tek tek gösterilir.",
    st3h: "Karşılıklı mı? Yazın", st3p: "İkiniz de birbirinizi beğendiğinizde eşleşme oluşur ve sohbet ikiniz için de açılır.",
    k1: "Mesajlar", s1h: "Kendi dilinizde, özel bir sohbet",
    s1p: "Siz beğenmeden kimse size yazamaz. Herkes Fransızca ya da Türkçe yazar, mesajlar anında gelir.",
    winAria: "Mesaj ekranı önizlemesi: eşleşme listesi ve açık sohbet", msgPh: "Mesajınız", send: "Gönder",
    k3: "Güvenlik", s3h: "Güven içinde tanışmalar", s3p: "Bu kurallar üyelikle başlar; her profilde ve her sohbette elinizin altındadır.",
    c1h: "Yalnızca yetişkinler", c1p: "Üyelikte doğum tarihi istenir: 18 yaşından önce profil oluşturulamaz.",
    c2h: "Fotoğrafları yalnızca üyeler görür", c2p: "Profil fotoğrafları yalnızca hesabına giriş yapmış kişilere gösterilir.",
    c3h: "Engelle ve şikâyet et", c3p: "Engellenen profil kaybolur ve size artık yazamaz. Her şikâyet incelenir.",
    c4h: "Kontrol sizde", c4p: "Profilinizi gizleyin ya da hesabınızı, fotoğraflarınızı ve sohbetlerinizi tek tıkla silin.",
    k4: "Ücretler", s4h: "Tanışmak ücretsiz, Premium daha hızlı",
    p1h: "Ücretsiz", p1a: "Fotoğraflı tam profil", p1b: "24 saatte 20 beğeni", p1c: "Eşleşmelerinizle sınırsız mesajlaşma", p1d: "Engelleme ve şikâyet",
    perMonth: "/ ay", p2a: "Sınırsız beğeni", p2b: "Sizi kimin beğendiğini görün", p2c: "Ücretsiz paketin tüm özellikleri",
    p2note: "Ya da 3 ay 29,99 €, 6 ay 47,99 €. Fiyatlar her şey dahil, otomatik yenileme yok.",
    k5: "Sorular", s5h: "Sık sorulan sorular",
    q1: "Üyelik ücretsiz mi?", a1: "Evet. Profil oluşturmak, günde 20 beğeni ve eşleşmelerinizle mesajlaşmak ücretsizdir; kart gerekmez.",
    q2: "İki Yaka hangi dillerde kullanılır?", a2: "Fransızca ve Türkçe. Dili istediğiniz an değiştirirsiniz; her üye konuştuğu dilleri belirtir.",
    q3: "Profilimi kimler görebilir?", a3: "Aradığı kişi profilinize uyan, giriş yapmış üyeler. Profilinizi Profil sayfasından gizleyebilirsiniz.",
    q4: "Hesabımı nasıl silerim?", a4: "Profil sayfasındaki « Hesabımı sil » düğmesiyle. Profil, fotoğraflar ve sohbetler silinir.",
    clh: "Bir sonraki tanışmanız belki karşı yakada.", clp: "Profilinizi iki dakikada oluşturun: kaydedildiği anda görünür olur.",
    fo1: "Site", fo2: "Hesap", fo3: "Yasal bilgiler", fo3a: "Yasal bildirimler", fo3b: "Genel koşullar", fo3d: "Gizlilik",
    credits: "Demo fotoğrafları: Unsplash görselleri"
  };
  var FR = { endH: "Les vrais profils vous attendent", endP: "Inscrivez-vous gratuitement pour découvrir les membres des deux rives.", again: "Rejouer la démo" };
  var nodes = document.querySelectorAll("[data-i18n]"), arias = document.querySelectorAll("[data-i18n-aria]"), phs = document.querySelectorAll("[data-i18n-ph]");
  nodes.forEach(function (n) { var k = n.getAttribute("data-i18n"); if (!(k in FR)) FR[k] = n.textContent; });
  arias.forEach(function (n) { FR[n.getAttribute("data-i18n-aria")] = n.getAttribute("aria-label"); });
  phs.forEach(function (n) { FR[n.getAttribute("data-i18n-ph")] = n.getAttribute("placeholder"); });
  var lang = "fr";
  function t(k) { return (lang === "tr" ? TR : FR)[k] || FR[k] || ""; }
  function stored() { try { return localStorage.getItem("iy_lang"); } catch (e) { return null; } }
  function apply(l) {
    lang = l === "tr" ? "tr" : "fr";
    var d = lang === "tr" ? TR : FR;
    document.documentElement.lang = lang;
    nodes.forEach(function (n) { var k = n.getAttribute("data-i18n"); if (d[k] != null) n.textContent = d[k]; });
    arias.forEach(function (n) { var k = n.getAttribute("data-i18n-aria"); if (d[k] != null) n.setAttribute("aria-label", d[k]); });
    phs.forEach(function (n) { var k = n.getAttribute("data-i18n-ph"); if (d[k] != null) n.setAttribute("placeholder", d[k]); });
    document.querySelectorAll("[data-lang-toggle]").forEach(function (b) { b.textContent = lang === "tr" ? "Français" : "Türkçe"; });
    try { localStorage.setItem("iy_lang", lang); } catch (e) {}
    drawDeck();
  }

  // ---------- Démo (profils d'illustration, photos Unsplash) ----------
  function img(id) { return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&crop=faces&w=680&h=900&q=70"; }
  var DEMO = [
    { n: "Elif", a: 29, c: "İzmir", p: "1494790108377-be9c29b29330", l: ["Türkçe", "Français"], fr: "Professeure de français. Marchés du dimanche, long kahvaltı et balades au bord de l'eau.", tr: "Fransızca öğretmeniyim. Pazar pazarları, uzun kahvaltılar ve sahil yürüyüşleri." },
    { n: "Julien", a: 32, c: "Lyon", p: "1507003211169-0a1dd7228f2d", l: ["Français", "English"], fr: "Ingénieur, cuisinier du dimanche. J'apprends le turc depuis un voyage à İstanbul.", tr: "Mühendisim, pazar aşçısıyım. İstanbul gezisinden beri Türkçe öğreniyorum." },
    { n: "Deniz", a: 27, c: "İstanbul", p: "1438761681033-6461ffad8d80", l: ["Türkçe", "English"], fr: "Architecte à Kadıköy. Je cherche quelqu'un pour traverser le Bosphore en vapur.", tr: "Kadıköy'de mimarım. Vapurla Boğaz'ı birlikte geçecek birini arıyorum." },
    { n: "Emre", a: 31, c: "Strasbourg", p: "1500648767791-00dcc994a43e", l: ["Türkçe", "Français", "Deutsch"], fr: "Né à Ankara, installé en Alsace. Football le samedi, randonnée le dimanche.", tr: "Ankara doğumluyum, Alsace'ta yaşıyorum. Cumartesi futbol, pazar doğa yürüyüşü." },
    { n: "Camille", a: 30, c: "Paris", p: "1534528741775-53994a69daeb", l: ["Français", "Türkçe"], fr: "Photographe. Fan de çay, de musées et de dîners qui durent tard.", tr: "Fotoğrafçıyım. Çay, müzeler ve geç saate kadar süren akşam yemekleri." },
    { n: "Mert", a: 34, c: "Bursa", p: "1506794778202-cad84cf45f1d", l: ["Türkçe", "Français"], fr: "Médecin, ancien Erasmus à Montpellier. Je rêve d'un tour de France à vélo.", tr: "Doktorum, Montpellier'de Erasmus yaptım. Bisikletle Fransa turu hayalim." },
    { n: "Sarah", a: 28, c: "Marseille", p: "1524504388940-b1c1722653e1", l: ["Français", "العربية"], fr: "Infirmière, toujours partante pour un week-end improvisé au soleil.", tr: "Hemşireyim, güneşte plansız bir hafta sonuna her zaman varım." },
    { n: "Can", a: 29, c: "Antalya", p: "1539571696357-5a69c17a67c6", l: ["Türkçe", "English"], fr: "Moniteur de plongée. La mer Égée l'été, les montagnes du Taurus l'hiver.", tr: "Dalış eğitmeniyim. Yazın Ege, kışın Toros dağları." }
  ];
  var deck = document.getElementById("demoDeck"), idx = 0, busy = false;
  function initial(n) { return n.charAt(0); }
  function photo(holder, p, cls) {
    var i = document.createElement("img");
    i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.src = img(p.p);
    if (cls) i.className = cls;
    i.onerror = function () { i.remove(); };
    holder.appendChild(i);
  }
  function card(p, top) {
    var c = document.createElement("div");
    c.className = "scard";
    c.setAttribute("role", "group");
    c.setAttribute("aria-label", p.n + ", " + p.a + ", " + p.c);
    var ph = document.createElement("div"); ph.className = "scard__photo";
    var ini = document.createElement("span"); ini.className = "scard__initial"; ini.textContent = initial(p.n);
    ph.appendChild(ini); photo(ph, p);
    var shade = document.createElement("div"); shade.className = "scard__shade";
    var info = document.createElement("div"); info.className = "scard__info";
    var nm = document.createElement("div"); nm.className = "scard__name"; nm.textContent = p.n + " ";
    var ag = document.createElement("span"); ag.textContent = p.a; nm.appendChild(ag);
    var mt = document.createElement("div"); mt.className = "scard__meta"; mt.textContent = p.c;
    var bio = document.createElement("div"); bio.className = "scard__bio"; bio.textContent = lang === "tr" ? p.tr : p.fr;
    var ch = document.createElement("div"); ch.className = "chips";
    p.l.forEach(function (x) { var s = document.createElement("span"); s.className = "chip"; s.textContent = x; ch.appendChild(s); });
    info.appendChild(nm); info.appendChild(mt); info.appendChild(bio); info.appendChild(ch);
    var sl = document.createElement("span"); sl.className = "stamp stamp--like"; sl.textContent = lang === "tr" ? "Beğen" : "J'aime";
    var sn = document.createElement("span"); sn.className = "stamp stamp--nope"; sn.textContent = lang === "tr" ? "Geç" : "Non";
    c.appendChild(ph); c.appendChild(shade); c.appendChild(info); c.appendChild(sl); c.appendChild(sn);
    if (!top) { c.style.transform = "scale(.95) translateY(12px)"; c.style.pointerEvents = "none"; }
    return c;
  }
  function endCard() {
    var e = document.createElement("div"); e.className = "deck__end";
    var h = document.createElement("h3"); h.textContent = t("endH");
    var p = document.createElement("p"); p.textContent = t("endP");
    var a = document.createElement("a"); a.className = "btn btn--primary"; a.href = "app.html?mode=signup"; a.textContent = t("cta");
    var b = document.createElement("button"); b.className = "link"; b.type = "button"; b.textContent = t("again");
    b.addEventListener("click", function () { idx = 0; drawDeck(); });
    e.appendChild(h); e.appendChild(p); e.appendChild(a); e.appendChild(b);
    return e;
  }
  function drawDeck() {
    if (!deck) return;
    deck.textContent = "";
    deck.appendChild(endCard());
    var next = DEMO[idx + 1], cur = DEMO[idx];
    if (next) deck.appendChild(card(next, false));
    if (cur) {
      var c = card(cur, true);
      deck.appendChild(c);
      window.IYSwipe.attach(c, decide);
    }
    var on = !!cur;
    ["demoNope", "demoLike"].forEach(function (id) { var b = document.getElementById(id); if (b) b.disabled = !on; });
  }
  function decide(liked) {
    if (busy) return;
    var c = deck.querySelector(".scard:last-of-type");
    if (!c || !DEMO[idx]) return;
    busy = true;
    window.IYSwipe.fling(c, liked, function () { idx++; busy = false; drawDeck(); });
  }
  if (deck) {
    var bn = document.getElementById("demoNope"), bl = document.getElementById("demoLike");
    bn.innerHTML = window.IYSwipe.ICON_NOPE; bl.innerHTML = window.IYSwipe.ICON_LIKE;
    bn.addEventListener("click", function () { decide(false); });
    bl.addEventListener("click", function () { decide(true); });
  }
  // Liste de la messagerie d'aperçu
  var list = document.getElementById("demoList"), head = document.getElementById("demoChatHead");
  function row(p, last, active, badge) {
    var r = document.createElement("div"); r.className = "row" + (active ? " is-active" : "");
    var av = document.createElement("span"); av.className = "avatar"; av.textContent = initial(p.n); photo(av, p);
    var m = document.createElement("span"); m.className = "row__main";
    var nm = document.createElement("span"); nm.className = "row__name"; nm.textContent = p.n;
    var ls = document.createElement("span"); ls.className = "row__last"; ls.textContent = last;
    m.appendChild(nm); m.appendChild(ls); r.appendChild(av); r.appendChild(m);
    if (badge) { var b = document.createElement("span"); b.className = "badge"; b.textContent = badge; r.appendChild(b); }
    return r;
  }
  if (list) {
    list.appendChild(row(DEMO[0], "Bir kere gittim, çok sevdim.", true));
    list.appendChild(row(DEMO[1], "On se dit samedi ?", false, 2));
    list.appendChild(row(DEMO[2], "Vapur saat 18'de kalkıyor", false));
    list.appendChild(row(DEMO[5], "Merci pour la recette !", false));
    var av = document.createElement("span"); av.className = "avatar"; av.textContent = "E"; photo(av, DEMO[0]);
    var tx = document.createElement("span");
    var nm = document.createElement("span"); nm.className = "row__name"; nm.textContent = "Elif, 29";
    var ct = document.createElement("span"); ct.className = "small muted"; ct.textContent = "İzmir";
    tx.appendChild(nm); tx.appendChild(ct); head.appendChild(av); head.appendChild(tx);
  }

  var q = new URLSearchParams(location.search).get("lang");
  var pageTurque = /^\/tr(\.html)?\/?$/.test(location.pathname);
  var start = pageTurque ? "tr" : q || stored() || ((navigator.language || "").toLowerCase().indexOf("tr") === 0 ? "tr" : "fr");
  apply(start === "tr" ? "tr" : "fr");
  document.querySelectorAll("[data-lang-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (pageTurque) { try { localStorage.setItem("iy_lang", "fr"); } catch (e) {} location.href = "/?lang=fr"; return; }
      apply(lang === "tr" ? "fr" : "tr");
    });
  });
})();
