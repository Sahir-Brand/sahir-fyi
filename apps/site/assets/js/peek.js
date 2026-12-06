/* Hover and tap cards for the roadmap tags and demos on the template pages.
   A trigger is any element with data-peek. It may carry data-img, data-video,
   data-alt, data-kicker, data-text, data-note, data-link and data-link-text. */
(function () {
  "use strict";
  var card = null, cur = null, hideTimer = null, shownAt = 0;
  var canHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function make() {
    card = el("div", "peek-card");
    card.id = "peek-card";
    card.setAttribute("role", "tooltip");
    card.hidden = true;
    card.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
    card.addEventListener("mouseleave", hideSoon);
    document.body.appendChild(card);
  }

  function place() {
    if (!cur || card.hidden) return;
    var r = cur.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, m = 8;
    var x = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), window.innerWidth - w - m);
    var y = r.bottom + 8;
    if (y + h > window.innerHeight - m && r.top - h - 8 > m) y = r.top - h - 8;
    card.style.left = Math.round(x) + "px";
    card.style.top = Math.round(Math.max(m, y)) + "px";
  }

  function show(t) {
    if (!card) make();
    clearTimeout(hideTimer);
    if (cur === t && !card.hidden) return;
    if (cur) cur.setAttribute("aria-expanded", "false");
    cur = t;
    card.textContent = "";
    var img = t.getAttribute("data-img"), vid = t.getAttribute("data-video");
    if (vid) {
      var v = el("video");
      v.src = vid; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
      if (img) v.poster = img;
      v.setAttribute("aria-label", t.getAttribute("data-alt") || "");
      v.addEventListener("loadedmetadata", place);
      card.appendChild(v);
    } else if (img) {
      var i = el("img");
      i.src = img; i.alt = t.getAttribute("data-alt") || "";
      i.addEventListener("load", place);
      card.appendChild(i);
    }
    var k = t.getAttribute("data-kicker");
    if (k) card.appendChild(el("p", "peek-card__kicker", k));
    card.appendChild(el("p", "peek-card__text", t.getAttribute("data-text") || ""));
    var href = t.getAttribute("data-link");
    if (href) {
      var lp = el("p", "peek-card__link"), la = el("a", "inline", t.getAttribute("data-link-text") || "Read more");
      la.href = href; lp.appendChild(la); card.appendChild(lp);
    }
    var n = t.getAttribute("data-note");
    if (n) card.appendChild(el("p", "peek-card__note", n));
    card.hidden = false;
    shownAt = Date.now();
    t.setAttribute("aria-describedby", "peek-card");
    t.setAttribute("aria-expanded", "true");
    place();
  }

  function hide() {
    if (!card || card.hidden) return;
    card.hidden = true;
    var v = card.querySelector("video");
    if (v) v.pause();
    if (cur) { cur.setAttribute("aria-expanded", "false"); cur.removeAttribute("aria-describedby"); }
    cur = null;
  }

  function hideSoon() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 150);
  }

  var triggers = document.querySelectorAll("[data-peek]");
  Array.prototype.forEach.call(triggers, function (t) {
    t.setAttribute("aria-expanded", "false");
    if (canHover) {
      t.addEventListener("mouseenter", function () { show(t); });
      t.addEventListener("mouseleave", hideSoon);
    }
    t.addEventListener("focus", function () { show(t); });
    t.addEventListener("blur", hideSoon);
    t.addEventListener("click", function (e) {
      e.stopPropagation();
      if (cur === t && card && !card.hidden) { if (!canHover && Date.now() - shownAt > 400) hide(); } else show(t);
    });
  });

  document.addEventListener("click", function (e) {
    if (card && !card.hidden && !card.contains(e.target)) hide();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  window.addEventListener("resize", place);
  window.addEventListener("scroll", function () { if (canHover) hide(); else place(); }, { passive: true });
  Array.prototype.forEach.call(document.querySelectorAll(".roadmap__list"), function (l) {
    l.addEventListener("scroll", hide, { passive: true });
  });
})();
