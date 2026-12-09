/* CV page: the side column shows a picture of whichever entry is being read, with a caption,
   and crossfades as the reader scrolls. On phones each picture sits under its entry instead.
   Entries opt in with data-frame (an image) or data-frame-tile (a plain name tile).
   Photos from elsewhere add data-frame-credit (author), data-frame-src (source page),
   data-frame-lic (licence name) and data-frame-lic-url, shown as a credit line under the picture.
   A second photo can be added with the same attributes starting data-frame-2 (data-frame-2,
   data-frame-2-alt, data-frame-2-cap, data-frame-2-credit and so on). The side frame then takes
   turns between the two while that entry is being read, and phones show both. */
(function () {
  "use strict";
  var frame = document.querySelector("[data-cv-frame]");
  var targets = Array.prototype.slice.call(document.querySelectorAll("[data-frame],[data-frame-tile]"));
  if (!frame || !targets.length) return;
  var TURN = 6000; // ms each photo stays up when an entry has two

  // The photos of an entry: the first from data-frame-*, a second from data-frame-2-*
  function photos(el) {
    var list = [];
    ["data-frame", "data-frame-2"].forEach(function (p) {
      var src = el.getAttribute(p);
      if (!src) return;
      list.push({
        src: src,
        alt: el.getAttribute(p + "-alt") || "",
        cap: el.getAttribute(p + "-cap") || el.getAttribute("data-frame-cap"),
        credit: el.getAttribute(p + "-credit"),
        from: el.getAttribute(p + "-src"),
        lic: el.getAttribute(p + "-lic"),
        licUrl: el.getAttribute(p + "-lic-url"),
        logo: p === "data-frame" && el.hasAttribute("data-frame-logo")
      });
    });
    return list;
  }

  // "Photo: Author, CC BY-SA 4.0" with links to the source page and the licence
  function credit(ph, cls, focusable) {
    if (!ph || !ph.credit) return null;
    var p = document.createElement("p");
    p.className = cls;
    function link(text, href) {
      if (!href) return document.createTextNode(text);
      var a = document.createElement("a");
      a.className = "inline"; a.href = href; a.target = "_blank"; a.rel = "noopener"; a.textContent = text;
      if (!focusable) a.tabIndex = -1;
      return a;
    }
    p.appendChild(document.createTextNode("Photo: "));
    p.appendChild(link(ph.credit, ph.from));
    if (ph.lic) { p.appendChild(document.createTextNode(", ")); p.appendChild(link(ph.lic, ph.licUrl)); }
    p.appendChild(document.createTextNode(", via Wikimedia Commons"));
    return p;
  }

  // Inline pictures for phones (images only, tiles would just repeat the text)
  targets.forEach(function (el) {
    var after = null;
    photos(el).forEach(function (ph) {
      var fig = document.createElement("div");
      fig.className = "tl__pic" + (ph.logo ? " is-logo" : "") + (el.tagName === "H2" ? " cv-head-pic" : "");
      var im = document.createElement("img");
      im.src = ph.src; im.alt = ph.alt; im.loading = "lazy"; im.decoding = "async";
      fig.appendChild(im);
      if (after) after.parentNode.insertBefore(fig, after.nextSibling);
      else if (el.tagName === "H2") el.parentNode.insertBefore(fig, el.nextSibling);
      else {
        var where = el.querySelector(".tl__where");
        el.insertBefore(fig, where ? where.nextSibling : el.firstChild);
      }
      after = fig;
      var cr = credit(ph, "tl__credit", true);
      if (cr) { fig.parentNode.insertBefore(cr, fig.nextSibling); after = cr; }
    });
  });

  // The side frame: two layers that take turns, so each change is a crossfade
  frame.hidden = false;
  frame.setAttribute("aria-hidden", "true");
  frame.innerHTML = '<div class="cv-frame__box"><div class="cv-frame__layer"></div><div class="cv-frame__layer"></div></div><p class="cv-frame__cap"></p>';
  var layers = frame.querySelectorAll(".cv-frame__layer");
  var cap = frame.querySelector(".cv-frame__cap");
  var front = 0, current = null, shown = 0, timer = null;
  var desktop = window.matchMedia("(min-width: 981px)");

  function caption(el, ph) {
    if (el.tagName === "H2") return { when: "", text: (ph && ph.cap) || el.textContent };
    var when = el.querySelector(".tl__when"), what = el.querySelector(".tl__what");
    return {
      when: when ? when.textContent : "",
      text: (ph && ph.cap) || (what ? what.textContent : "")
    };
  }
  function draw(el, ph) {
    front = 1 - front;
    var layer = layers[front];
    layer.className = "cv-frame__layer";
    layer.innerHTML = "";
    if (ph) {
      var im = new Image();
      im.alt = ""; im.decoding = "async"; im.src = ph.src;
      if (ph.logo) layer.classList.add("is-logo");
      layer.appendChild(im);
    } else {
      layer.classList.add("is-tile");
      var t = document.createElement("span");
      t.className = "cv-frame__tile";
      t.textContent = el.getAttribute("data-frame-tile");
      layer.appendChild(t);
    }
    requestAnimationFrame(function () {
      layer.classList.add("is-on");
      layers[1 - front].classList.remove("is-on");
    });
    var c = caption(el, ph);
    cap.innerHTML = "";
    if (c.when) {
      var w = document.createElement("span");
      w.className = "cv-frame__when";
      w.textContent = c.when;
      cap.appendChild(w);
    }
    cap.appendChild(document.createTextNode(c.text));
    var cr = credit(ph, "cv-frame__credit", false);
    if (cr) cap.appendChild(cr);
  }
  function show(el) {
    if (el === current) return;
    current = el;
    shown = 0;
    clearInterval(timer);
    var list = photos(el);
    draw(el, list[0]);
    // two photos: take turns while this entry is the one being read
    if (list.length > 1) timer = setInterval(function () {
      if (document.hidden) return;
      shown = (shown + 1) % list.length;
      draw(el, list[shown]);
    }, TURN);
  }
  function pick() {
    if (!desktop.matches) { clearInterval(timer); current = null; return; }
    var line = window.innerHeight * 0.45, el = targets[0];
    targets.forEach(function (t) { if (t.getBoundingClientRect().top < line) el = t; });
    show(el);
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; pick(); });
  }, { passive: true });
  if (desktop.addEventListener) desktop.addEventListener("change", pick);
  pick();
  // Warm the cache so the first swaps are instant
  setTimeout(function () {
    targets.forEach(function (t) { photos(t).forEach(function (ph) { var i = new Image(); i.src = ph.src; }); });
  }, 1500);
})();
