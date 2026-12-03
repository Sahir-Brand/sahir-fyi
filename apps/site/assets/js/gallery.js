/* Mini gallery viewer.
   Markup: <section class="gallery" data-gallery> with links <a class="gallery__item" href="full.jpg"
   data-caption="..."> around a thumbnail <img>. For a clip, add data-video="clip.mp4" (href then
   points at the clip's poster). Without JavaScript each link simply opens the full size file. */
(function () {
  "use strict";
  var galleries = document.querySelectorAll("[data-gallery]");
  if (!galleries.length) return;

  var ICON = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'
  };

  var box, stage, cap, counter, items = [], index = 0, opener = null;

  function build() {
    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Gallery viewer");
    box.hidden = true;
    box.innerHTML =
      '<div class="lightbox__bar"><span class="lightbox__counter"></span>' +
      '<button class="lightbox__btn" type="button" data-close aria-label="Close">' + ICON.close + "</button></div>" +
      '<div class="lightbox__stage"></div>' +
      '<button class="lightbox__btn lightbox__nav lightbox__nav--prev" type="button" data-prev aria-label="Previous">' + ICON.prev + "</button>" +
      '<button class="lightbox__btn lightbox__nav lightbox__nav--next" type="button" data-next aria-label="Next">' + ICON.next + "</button>" +
      '<p class="lightbox__cap" aria-live="polite"></p>';
    document.body.appendChild(box);
    stage = box.querySelector(".lightbox__stage");
    cap = box.querySelector(".lightbox__cap");
    counter = box.querySelector(".lightbox__counter");
    box.querySelector("[data-close]").addEventListener("click", close);
    box.querySelector("[data-prev]").addEventListener("click", function () { go(-1); });
    box.querySelector("[data-next]").addEventListener("click", function () { go(1); });
    stage.addEventListener("click", function (e) { if (e.target === stage) close(); });

    var startX = null, startY = 0;
    stage.addEventListener("pointerdown", function (e) { startX = e.clientX; startY = e.clientY; });
    stage.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });

    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === "Tab") {
        var f = box.querySelectorAll("button, video[controls]");
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function show(i) {
    index = (i + items.length) % items.length;
    var a = items[index];
    var thumb = a.querySelector("img");
    stage.innerHTML = "";
    var el;
    if (a.getAttribute("data-video")) {
      el = document.createElement("video");
      el.src = a.getAttribute("data-video");
      el.poster = a.getAttribute("href");
      el.controls = true;
      el.loop = true;
      el.muted = true;
      el.playsInline = true;
      el.setAttribute("playsinline", "");
      var p = el.play();
      if (p && p.catch) p.catch(function () { /* the controls are there */ });
    } else {
      el = document.createElement("img");
      el.src = a.getAttribute("href");
      el.alt = thumb ? thumb.alt : "";
    }
    stage.appendChild(el);
    cap.textContent = a.getAttribute("data-caption") || (thumb ? thumb.alt : "");
    counter.textContent = (index + 1) + " / " + items.length;
    [1, -1].forEach(function (d) {
      var n = items[(index + d + items.length) % items.length];
      if (!n.getAttribute("data-video")) { var im = new Image(); im.src = n.getAttribute("href"); }
    });
  }

  function go(d) { show(index + d); }

  function open(list, i, from) {
    if (!box) build();
    items = list;
    opener = from;
    box.hidden = false;
    document.documentElement.style.overflow = "hidden";
    show(i);
    box.querySelector("[data-close]").focus();
  }

  function close() {
    box.hidden = true;
    stage.innerHTML = "";
    document.documentElement.style.overflow = "";
    if (opener) opener.focus();
  }

  galleries.forEach(function (g) {
    var list = Array.prototype.slice.call(g.querySelectorAll(".gallery__item"));
    list.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        open(list, i, a);
      });
    });
  });
})();
