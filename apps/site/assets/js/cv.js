/* CV page: the side column shows a picture of whichever entry is being read, with a caption,
   and crossfades as the reader scrolls. On phones each picture sits under its entry instead.
   Entries opt in with data-frame (an image) or data-frame-tile (a plain name tile). */
(function () {
  "use strict";
  var frame = document.querySelector("[data-cv-frame]");
  var targets = Array.prototype.slice.call(document.querySelectorAll("[data-frame],[data-frame-tile]"));
  if (!frame || !targets.length) return;

  // Inline pictures for phones (images only, tiles would just repeat the text)
  targets.forEach(function (el) {
    var src = el.getAttribute("data-frame");
    if (!src) return;
    var fig = document.createElement("div");
    fig.className = "tl__pic" + (el.hasAttribute("data-frame-logo") ? " is-logo" : "") + (el.tagName === "H2" ? " cv-head-pic" : "");
    var im = document.createElement("img");
    im.src = src; im.alt = el.getAttribute("data-frame-alt") || ""; im.loading = "lazy"; im.decoding = "async";
    fig.appendChild(im);
    if (el.tagName === "H2") el.parentNode.insertBefore(fig, el.nextSibling);
    else {
      var where = el.querySelector(".tl__where");
      el.insertBefore(fig, where ? where.nextSibling : el.firstChild);
    }
  });

  // The side frame: two layers that take turns, so each change is a crossfade
  frame.hidden = false;
  frame.setAttribute("aria-hidden", "true");
  frame.innerHTML = '<div class="cv-frame__box"><div class="cv-frame__layer"></div><div class="cv-frame__layer"></div></div><p class="cv-frame__cap"></p>';
  var layers = frame.querySelectorAll(".cv-frame__layer");
  var cap = frame.querySelector(".cv-frame__cap");
  var front = 0, current = null;
  var desktop = window.matchMedia("(min-width: 981px)");

  function caption(el) {
    if (el.tagName === "H2") return { when: "", text: el.getAttribute("data-frame-cap") || el.textContent };
    var when = el.querySelector(".tl__when"), what = el.querySelector(".tl__what");
    return {
      when: when ? when.textContent : "",
      text: el.getAttribute("data-frame-cap") || (what ? what.textContent : "")
    };
  }
  function show(el) {
    if (el === current) return;
    current = el;
    front = 1 - front;
    var layer = layers[front], src = el.getAttribute("data-frame");
    layer.className = "cv-frame__layer";
    layer.innerHTML = "";
    if (src) {
      var im = new Image();
      im.alt = ""; im.decoding = "async"; im.src = src;
      if (el.hasAttribute("data-frame-logo")) layer.classList.add("is-logo");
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
    var c = caption(el);
    cap.innerHTML = "";
    if (c.when) {
      var w = document.createElement("span");
      w.className = "cv-frame__when";
      w.textContent = c.when;
      cap.appendChild(w);
    }
    cap.appendChild(document.createTextNode(c.text));
  }
  function pick() {
    if (!desktop.matches) return;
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
    targets.forEach(function (t) { var s = t.getAttribute("data-frame"); if (s) { var i = new Image(); i.src = s; } });
  }, 1500);
})();
