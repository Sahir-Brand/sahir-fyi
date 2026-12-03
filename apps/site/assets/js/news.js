/* News page: turns the plain list in news.html into a timeline with a year legend, plus a card
   view. The list stays the single source, so adding a post still means adding one <li> (with an
   optional data-img thumbnail). Without JavaScript the plain list shows. */
(function () {
  "use strict";
  var list = document.querySelector("[data-news-timeline]");
  if (!list) return;
  var KEY = "ss-news-view";
  var items = Array.prototype.slice.call(list.querySelectorAll(".news-item"));
  if (!items.length) return;

  // Thumbnails and years
  items.forEach(function (li) {
    var a = li.querySelector("a");
    var th = document.createElement("span");
    th.className = "news-item__thumb";
    th.setAttribute("aria-hidden", "true");
    var src = li.getAttribute("data-img");
    if (src) {
      var im = document.createElement("img");
      im.src = src; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
      th.appendChild(im);
    } else {
      th.classList.add("news-item__thumb--blank");
    }
    a.insertBefore(th, a.firstChild);
    var d = li.querySelector(".news-item__date");
    var m = d && d.textContent.match(/\b(19|20)\d\d\b/);
    li.setAttribute("data-year", m ? m[0] : "");
  });

  // Year markers inside the list
  var years = [];
  items.forEach(function (li) {
    var y = li.getAttribute("data-year");
    if (!years.length || years[years.length - 1].y !== y) {
      var mk = document.createElement("li");
      mk.className = "news-year";
      mk.id = "year-" + y;
      mk.innerHTML = '<span class="news-year__label">' + y + "</span>";
      list.insertBefore(mk, li);
      years.push({ y: y, el: mk, n: 0 });
    }
    years[years.length - 1].n++;
  });

  // Layout: legend beside the list, view switch above it
  var wrap = document.createElement("div");
  wrap.className = "newsx";
  list.parentNode.insertBefore(wrap, list);
  var legend = document.createElement("nav");
  legend.className = "newsx__legend";
  legend.setAttribute("aria-label", "Jump to a year");
  legend.innerHTML = '<p class="newsx__legend-title">Years</p><ol>' + years.map(function (o) {
    return '<li><a href="#year-' + o.y + '" data-year="' + o.y + '">' + o.y +
      ' <span class="newsx__n" aria-label="' + o.n + (o.n === 1 ? " post" : " posts") + '">' + o.n + "</span></a></li>";
  }).join("") + "</ol>";
  var main = document.createElement("div");
  main.className = "newsx__main";
  var bar = document.createElement("div");
  bar.className = "newsx__bar";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "View");
  bar.innerHTML = '<button type="button" data-view="timeline">Timeline</button><button type="button" data-view="cards">Cards</button>';
  main.appendChild(bar);
  main.appendChild(list);
  wrap.appendChild(legend);
  wrap.appendChild(main);

  function setView(v) {
    if (v !== "cards") v = "timeline";
    wrap.setAttribute("data-view", v);
    Array.prototype.forEach.call(bar.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-view") === v ? "true" : "false");
    });
    try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ }
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  setView(saved);
  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-view]");
    if (b) { setView(b.getAttribute("data-view")); markActive(); }
  });

  // Legend: jump to a year, and highlight the year being read
  var links = Array.prototype.slice.call(legend.querySelectorAll("a"));
  var current = null;
  function setActive(y) {
    if (y === current) return;
    current = y;
    links.forEach(function (l) {
      var on = l.getAttribute("data-year") === y;
      l.classList.toggle("is-active", on);
      if (on) {
        l.setAttribute("aria-current", "true");
        var ol = l.closest("ol");
        if (ol && ol.scrollWidth > ol.clientWidth) {
          ol.scrollLeft = l.parentNode.offsetLeft - (ol.clientWidth - l.offsetWidth) / 2;
        }
      } else {
        l.removeAttribute("aria-current");
      }
    });
  }
  function markActive() {
    var line = window.innerHeight * 0.35, y = years[0].y;
    years.forEach(function (o) { if (o.el.getBoundingClientRect().top < line) y = o.y; });
    setActive(y);
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; markActive(); });
  }, { passive: true });
  links.forEach(function (l) {
    l.addEventListener("click", function (e) {
      e.preventDefault();
      var y = l.getAttribute("data-year");
      var target = document.getElementById("year-" + y);
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      setActive(y);
      if (history.replaceState) history.replaceState(null, "", "#year-" + y);
    });
  });
  markActive();
  if (/^#year-\d{4}$/.test(location.hash)) {
    var t = document.getElementById(location.hash.slice(1));
    if (t) t.scrollIntoView();
  }
})();
