// İki Yaka — rétractation en ligne : remplir, relire, confirmer
(function () {
  "use strict";
  var M = {
    fr: { nom: "Écrivez votre prénom et votre nom, en lettres.", mail: "Écrivez une adresse e-mail avec un @.", date: "Vérifiez la date d'achat.", relire: "Relisez vos informations, puis confirmez.", trop: "Trop de demandes. Réessayez dans une heure ou écrivez à contact@ikiyaka.fr.", erreur: "L'envoi n'a pas abouti. Réessayez ou écrivez à contact@ikiyaka.fr.", ok: "Votre rétractation est enregistrée sous la référence {r}. L'accusé de réception part à {m}.", sansMail: "Votre rétractation est enregistrée sous la référence {r}. L'e-mail de confirmation n'est pas parti : notez cette référence." },
    tr: { nom: "Adınızı ve soyadınızı harflerle yazın.", mail: "@ içeren bir e-posta adresi yazın.", date: "Satın alma tarihini kontrol edin.", relire: "Bilgilerinizi kontrol edin, sonra onaylayın.", trop: "Çok fazla istek. Bir saat sonra yeniden deneyin ya da contact@ikiyaka.fr adresine yazın.", erreur: "Gönderilemedi. Yeniden deneyin ya da contact@ikiyaka.fr adresine yazın.", ok: "Cayma bildiriminiz {r} referansıyla kaydedildi. Onay {m} adresine gönderiliyor.", sansMail: "Cayma bildiriminiz {r} referansıyla kaydedildi. Onay e-postası gönderilemedi: bu referansı not edin." },
    de: { nom: "Gib deinen Vor- und Nachnamen in Buchstaben ein.", mail: "Gib eine E-Mail-Adresse mit @ ein.", date: "Prüfe das Kaufdatum.", relire: "Prüfe deine Angaben und bestätige dann.", trop: "Zu viele Anfragen. Versuche es in einer Stunde noch einmal oder schreibe an contact@ikiyaka.fr.", erreur: "Das Senden hat nicht geklappt. Versuche es noch einmal oder schreibe an contact@ikiyaka.fr.", ok: "Dein Widerruf ist unter der Referenz {r} gespeichert. Die Eingangsbestätigung geht an {m}.", sansMail: "Dein Widerruf ist unter der Referenz {r} gespeichert. Die Bestätigungs-E-Mail konnte nicht gesendet werden: Notiere dir diese Referenz." }
  };
  var $ = function (id) { return document.getElementById(id); };
  var f = $("retractation"), nom = $("nom"), mail = $("mail"), achat = $("achat"), etat = $("etat"), suite = $("suite"), conf = $("confirmer"), modif = $("modifier"), dernier = null;
  function langue() { var l = document.documentElement.lang; return M[l] ? l : "fr"; }
  function dire(k, genre, v) {
    dernier = [k, genre, v];
    var s = M[langue()][k] || ""; for (var x in v) s = s.replace("{" + x + "}", v[x]);
    etat.textContent = s; etat.className = "status " + (genre || "");
  }
  new MutationObserver(function () { if (dernier) dire.apply(null, dernier); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  function relecture(on) { [nom, mail, achat].forEach(function (i) { i.readOnly = on; }); suite.hidden = on; conf.hidden = modif.hidden = !on; }
  achat.max = new Date().toISOString().slice(0, 10);
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (suite.hidden) return;
    if (!/^[\p{L}\p{M}' ’-]{2,80}$/u.test(nom.value.trim())) { nom.focus(); return dire("nom", "status--err"); }
    if (!/^\S+@\S+\.\S+$/.test(mail.value.trim())) { mail.focus(); return dire("mail", "status--err"); }
    if (!achat.validity.valid) { achat.focus(); return dire("date", "status--err"); }
    relecture(true); dire("relire"); conf.focus();
  });
  modif.addEventListener("click", function () { relecture(false); dernier = null; etat.textContent = ""; nom.focus(); });
  conf.addEventListener("click", async function () {
    conf.disabled = true;
    try {
      var r = await fetch("/api/public/retractation", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nom: nom.value.trim(), email: mail.value.trim(), achat: achat.value || null, langue: langue() }) });
      var j = await r.json();
      if (!r.ok) { conf.disabled = false; relecture(false); return dire(r.status === 429 ? "trop" : j.error && j.error.code === "nom" ? "nom" : j.error && j.error.code === "date" ? "date" : j.error && j.error.message === "Invalid email" ? "mail" : "erreur", "status--err"); }
      conf.hidden = modif.hidden = true;
      dire(j.accuse ? "ok" : "sansMail", "status--ok", { r: j.reference, m: mail.value.trim() });
    } catch (e) { conf.disabled = false; dire("erreur", "status--err"); }
  });
})();
