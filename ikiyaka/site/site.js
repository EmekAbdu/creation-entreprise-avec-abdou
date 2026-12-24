// İki Yaka — page d'accueil : langue (FR dans le HTML, TR et DE dans langues.js) et démo des cartes à glisser
(function () {
  "use strict";
  var L = window.IYLangues;
  var FR = { endH: "Les vrais profils vous attendent", endP: "Inscrivez-vous gratuitement pour découvrir les membres des deux rives.", again: "Rejouer la démo" };
  var nodes = document.querySelectorAll("[data-i18n]"), arias = document.querySelectorAll("[data-i18n-aria]"), phs = document.querySelectorAll("[data-i18n-ph]");
  nodes.forEach(function (n) { var k = n.getAttribute("data-i18n"); if (!(k in FR)) FR[k] = n.textContent; });
  arias.forEach(function (n) { FR[n.getAttribute("data-i18n-aria")] = n.getAttribute("aria-label"); });
  phs.forEach(function (n) { FR[n.getAttribute("data-i18n-ph")] = n.getAttribute("placeholder"); });
  var lang = "fr";
  function connue(l) { return l === "tr" || l === "de" ? l : "fr"; }
  function t(k) { return (L[lang] || FR)[k] || FR[k] || ""; }
  function stored() { try { return localStorage.getItem("iy_lang"); } catch (e) { return null; } }
  function apply(l) {
    lang = connue(l);
    var d = L[lang] || FR;
    document.documentElement.lang = lang;
    nodes.forEach(function (n) { var k = n.getAttribute("data-i18n"); if (d[k] != null) n.textContent = d[k]; });
    arias.forEach(function (n) { var k = n.getAttribute("data-i18n-aria"); if (d[k] != null) n.setAttribute("aria-label", d[k]); });
    phs.forEach(function (n) { var k = n.getAttribute("data-i18n-ph"); if (d[k] != null) n.setAttribute("placeholder", d[k]); });
    document.querySelectorAll("[data-lang-select]").forEach(function (b) { b.value = lang; });
    try { localStorage.setItem("iy_lang", lang); } catch (e) {}
    drawDeck(); drawInbox();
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
  // En allemand : mêmes photos, profils d'Allemagne et de Turquie
  var DEMO_DE = [
    ["Elif", 29, "İzmir", ["Türkçe", "Deutsch"], "Deutschlehrerin. Sonntagsmarkt, langes Kahvaltı und Spaziergänge am Meer."],
    ["Jonas", 32, "Köln", ["Deutsch", "English"], "Ingenieur und Sonntagskoch. Seit einer Reise nach İstanbul lerne ich Türkisch."],
    ["Deniz", 27, "İstanbul", ["Türkçe", "English"], "Architektin in Kadıköy. Ich suche jemanden, der mit mir auf der Fähre den Bosporus überquert."],
    ["Emre", 31, "Berlin", ["Türkçe", "Deutsch"], "In Ankara geboren, in Berlin zu Hause. Samstags Fußball, sonntags wandern."],
    ["Lea", 30, "München", ["Deutsch", "Türkçe"], "Fotografin. Ich mag Çay, Museen und Abendessen, die lange dauern."],
    ["Mert", 34, "Bursa", ["Türkçe", "Deutsch"], "Arzt, war mit Erasmus in Heidelberg. Mein Traum: mit dem Rad am Rhein entlang."],
    ["Sarah", 28, "Hamburg", ["Deutsch", "العربية"], "Krankenschwester, immer für ein spontanes Wochenende in der Sonne zu haben."],
    ["Can", 29, "Antalya", ["Türkçe", "English"], "Tauchlehrer. Im Sommer die Ägäis, im Winter das Taurusgebirge."]
  ].map(function (x, i) { return { n: x[0], a: x[1], c: x[2], l: x[3], de: x[4], p: DEMO[i].p }; });
  function demo() { return lang === "de" ? DEMO_DE : DEMO; }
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
    var bio = document.createElement("div"); bio.className = "scard__bio"; bio.textContent = p[lang];
    var ch = document.createElement("div"); ch.className = "chips";
    p.l.forEach(function (x) { var s = document.createElement("span"); s.className = "chip"; s.textContent = x; ch.appendChild(s); });
    info.appendChild(nm); info.appendChild(mt); info.appendChild(bio); info.appendChild(ch);
    var sl = document.createElement("span"); sl.className = "stamp stamp--like"; sl.textContent = { tr: "Beğen", de: "Like", fr: "J'aime" }[lang];
    var sn = document.createElement("span"); sn.className = "stamp stamp--nope"; sn.textContent = { tr: "Geç", de: "Nein", fr: "Non" }[lang];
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
    var next = demo()[idx + 1], cur = demo()[idx];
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
    if (!c || !demo()[idx]) return;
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
  FR.demoList = ["Bir kere gittim, çok sevdim.", "On se dit samedi ?", "Vapur saat 18'de kalkıyor", "Merci pour la recette !"];
  function drawInbox() {
    if (!list) return;
    var d = demo(), x = t("demoList");
    list.textContent = ""; head.textContent = "";
    [0, 1, 2, 5].forEach(function (n, i) { list.appendChild(row(d[n], x[i], i === 0, i === 1 ? 2 : 0)); });
    var av = document.createElement("span"); av.className = "avatar"; av.textContent = "E"; photo(av, d[0]);
    var tx = document.createElement("span");
    var nm = document.createElement("span"); nm.className = "row__name"; nm.textContent = "Elif, 29";
    var ct = document.createElement("span"); ct.className = "small muted"; ct.textContent = "İzmir";
    tx.appendChild(nm); tx.appendChild(ct); head.appendChild(av); head.appendChild(tx);
  }

  // Accueil : une adresse par langue (/, /tr, /de). Autres pages : la langue change sur place.
  var CHEMIN = { fr: "/", tr: "/tr", de: "/de" };
  var page = (location.pathname.match(/^\/(tr|de)(\.html)?\/?$/) || [])[1];
  var accueil = !!deck;
  function garder(l) { try { localStorage.setItem("iy_lang", l); } catch (e) {} }
  var q = new URLSearchParams(location.search).get("lang");
  apply(page || q || stored() || (navigator.language || "").slice(0, 2).toLowerCase());
  document.querySelectorAll("[data-lang-select]").forEach(function (b) {
    b.addEventListener("change", function () { var l = connue(b.value); if (accueil) { garder(l); location.href = CHEMIN[l]; } else apply(l); });
  });
  document.querySelectorAll("a[data-lang-lien]").forEach(function (a) { a.addEventListener("click", function () { garder(a.getAttribute("data-lang-lien")); }); });
})();
