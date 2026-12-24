// İki Yaka — geste « glisser la carte » (souris, doigt, clavier) partagé par la démo et l'application
(function () {
  "use strict";
  function stamps(el) { return { like: el.querySelector(".stamp--like"), nope: el.querySelector(".stamp--nope") }; }
  function fling(el, liked, done) {
    var w = Math.max(window.innerWidth, 600);
    el.classList.remove("is-back", "is-drag");
    el.classList.add("is-out");
    var s = stamps(el);
    if (s.like) s.like.style.opacity = liked ? 1 : 0;
    if (s.nope) s.nope.style.opacity = liked ? 0 : 1;
    el.style.transform = "translate(" + (liked ? w : -w) + "px, -40px) rotate(" + (liked ? 28 : -28) + "deg)";
    el.style.opacity = "0";
    setTimeout(function () { if (done) done(); }, 340);
  }
  function attach(el, decide) {
    var startX = 0, startY = 0, dx = 0, dy = 0, active = false, id = null, s = stamps(el);
    function move(e) {
      if (!active || e.pointerId !== id) return;
      dx = e.clientX - startX; dy = e.clientY - startY;
      el.style.transform = "translate(" + dx + "px," + dy * 0.3 + "px) rotate(" + dx / 16 + "deg)";
      if (s.like) s.like.style.opacity = Math.max(0, Math.min(1, dx / 90));
      if (s.nope) s.nope.style.opacity = Math.max(0, Math.min(1, -dx / 90));
    }
    function end(e) {
      if (!active || e.pointerId !== id) return;
      active = false;
      el.classList.remove("is-drag");
      try { el.releasePointerCapture(id); } catch (x) {}
      if (Math.abs(dx) > 110) { decide(dx > 0); return; }
      el.classList.add("is-back");
      el.style.transform = "";
      if (s.like) s.like.style.opacity = 0;
      if (s.nope) s.nope.style.opacity = 0;
    }
    el.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest("button, a")) return;
      active = true; id = e.pointerId; startX = e.clientX; startY = e.clientY; dx = dy = 0;
      el.classList.remove("is-back");
      el.classList.add("is-drag");
      try { el.setPointerCapture(id); } catch (x) {}
    });
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.tabIndex = 0;
    el.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); decide(true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); decide(false); }
    });
  }
  var ICON_NOPE = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var ICON_LIKE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.5 2.3 4.5 6.2 4.1c2.2-.2 4 .9 5.8 3 1.8-2.1 3.6-3.2 5.8-3 3.9.4 5.8 4.4 4.2 7.6C19.5 16.4 12 21 12 21z"/></svg>';
  window.IYSwipe = { attach: attach, fling: fling, ICON_NOPE: ICON_NOPE, ICON_LIKE: ICON_LIKE };
})();
