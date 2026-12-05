/* Site directory and "On this page" side panels.
   Wide screens: fixed in the empty margins, each with a Hide button that folds it to an edge tab.
   Laptops: slim edge tabs that slide out. Phones: "Site directory" in the menu only.
   To add a page or post, add one line to DIRECTORY below. */
(function () {
  "use strict";

  /* ---- The list. Newest news first. ------------------------------------- */
  var DIRECTORY = [
    { group: "Pages", items: [
      ["Home", "index.html"], ["About", "about.html"], ["Portfolio", "portfolio.html"],
      ["Projects", "projects.html"], ["News", "news.html"], ["CV", "cv.html"],
      ["Contact", "contact.html"], ["Brand guidelines", "brand/index.html"]
    ] },
    { group: "Portfolio case studies", items: [
      ["A no-code CAD to VR workflow", "portfolio.html#case-01"],
      ["A three-phase study of VR process transformation", "portfolio.html#case-02"],
      ["Can engineers learn to author XR?", "portfolio.html#case-03"],
      ["Replication at a second plant", "portfolio.html#case-04"],
      ["Mixed reality at full scale", "portfolio.html#case-05"],
      ["Build versus buy", "portfolio.html#case-06"]
    ] },
    { group: "Projects", items: [
      ["A multi-user XR broadcast studio", "projects.html#broadcast-studio"],
      ["Two people in one volumetric scene", "projects.html#volumetric"],
      ["Space Apps in the midlands", "projects.html#hackathlone"],
      ["Four years of the XR market", "projects.html#xr-landscape"]
    ] },
    { group: "News", years: [
      ["2027", [["XR Device Explorer Gen 2", "news-xr-device-explorer-gen2.html"]]],
      ["2026", [["CASSINI Hackathon in Dublin", "news-cassini-dublin-2026.html"], ["HackAthlone 2026", "news-hackathlone-2026.html"]]],
      ["2025", [["Building a no-code tool with engineers", "news-bsci-workshops.html"], ["The sentence that rewrote my thesis", "news-transfer-viva.html"],
        ["HackAthlone 2025", "news-hackathlone-2025.html"], ["Four months in a virtual newsroom", "news-transmixr.html"],
        ["First full paper, and Rio", "news-imx-rio.html"], ["Stylus XR at EduXR", "news-eduxr-2025.html"],
        ["TUS Engineering Expo", "news-tus-engineering-expo.html"], ["A stylus to Stellenbosch", "news-mmsys-stellenbosch.html"]]],
      ["2024", [["HackAthlone 2024", "news-hackathlone-2024.html"], ["Experiment One", "news-design-review-study.html"],
        ["Comics and medicine at TUS", "news-graphic-medicine-2024.html"], ["A cleanroom in mixed reality", "news-cleanroom-mr.html"],
        ["Three kinds of digital twin", "news-dmi-digital-twins.html"]]],
      ["2023", [["An industry award", "news-itag-award.html"], ["See through or passthrough", "news-see-through-vs-passthrough.html"],
        ["HackAthlone 2023", "news-hackathlone-2023.html"], ["A factory in seven and a half minutes", "news-factory-in-vr.html"],
        ["The thirty minute rule", "news-thirty-minute-rule.html"], ["XR Device Explorer Gen 1", "news-xr-device-explorer.html"]]],
      ["2022", [["My first conference", "news-confirm-2022.html"], ["A year before day one", "news-starting-the-phd.html"]]],
      ["2021", [["Space Apps comes to Ireland", "news-spaceapps-limerick-2021.html"]]]
    ] }
  ];

  var main = document.getElementById("main");
  if (!main || document.querySelector(".sn-rail")) return;

  /* Styles live in their own file so each page only needs this one script. */
  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "/assets/css/sitenav.css?v=20261205b";
  document.head.appendChild(css);

  function norm(p) {
    p = p.split("#")[0].split("?")[0].replace(/^\/+/, "").replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "");
    return p === "index" ? "" : p;
  }
  var here = norm(location.pathname);
  function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function link(label, href) {
    var a = mk("a", "sn-link", label); a.href = "/" + href;
    if (href.indexOf("#") < 0 && norm(href) === here) { a.setAttribute("aria-current", "page"); a.classList.add("is-here"); }
    return a;
  }

  /* ---- Left: site directory --------------------------------------------- */
  function buildDirectory() {
    var box = mk("div", "sn-body");
    DIRECTORY.forEach(function (sec) {
      var h = mk("p", "sn-group", sec.group); box.appendChild(h);
      if (sec.items) {
        var ul = mk("ul", "sn-list");
        sec.items.forEach(function (it) { var li = mk("li"); li.appendChild(link(it[0], it[1])); ul.appendChild(li); });
        box.appendChild(ul);
      } else {
        var openYear = null;
        sec.years.forEach(function (y) { y[1].forEach(function (it) { if (norm(it[1]) === here) openYear = y[0]; }); });
        if (!openYear) openYear = sec.years[0][0] === "2027" && sec.years[1] ? sec.years[1][0] : sec.years[0][0];
        sec.years.forEach(function (y) {
          var d = mk("details", "sn-year"); if (y[0] === openYear) d.open = true;
          var s = mk("summary", null, y[0]); var n = mk("span", "sn-count", String(y[1].length)); s.appendChild(n); d.appendChild(s);
          var ul = mk("ul", "sn-list");
          y[1].forEach(function (it) { var li = mk("li"); li.appendChild(link(it[0], it[1])); ul.appendChild(li); });
          d.appendChild(ul); box.appendChild(d);
        });
      }
    });
    return box;
  }

  /* ---- Right: on this page ---------------------------------------------- */
  function slug(t) { return t.toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); }
  var heads = [];
  main.querySelectorAll("h2, details.case[id]").forEach(function (h) {
    if (h.closest(".xrv, .case-modal, [hidden]")) return;
    var label, target = h;
    if (h.tagName === "DETAILS") { var t = h.querySelector(".case__title"); if (!t) return; label = t.textContent.trim(); }
    else { if (h.closest("details.case")) return; label = h.textContent.trim(); }
    if (!label) return;
    if (!target.id) { var id = slug(label) || "section"; var k = id, i = 2; while (document.getElementById(k)) k = id + "-" + i++; target.id = k; }
    heads.push({ el: target, label: label });
  });

  var progress = mk("div", "sn-progress"); var bar = mk("span"); progress.appendChild(bar);
  function buildContents() {
    var box = mk("div", "sn-body");
    box.appendChild(progress);
    if (heads.length) {
      var ul = mk("ol", "sn-list sn-toc");
      heads.forEach(function (h) {
        var li = mk("li"); var a = mk("a", "sn-link", h.label); a.href = "#" + h.el.id;
        a.addEventListener("click", function () { if (h.el.tagName === "DETAILS") h.el.open = true; closeDrawers(); });
        h.a = a; li.appendChild(a); ul.appendChild(li);
      });
      box.appendChild(ul);
    } else box.appendChild(mk("p", "sn-empty", "This page is a single section."));
    var top = mk("a", "sn-top", "Back to top"); top.href = "#";
    top.addEventListener("click", function (e) { e.preventDefault(); closeDrawers(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    box.appendChild(top);
    return box;
  }

  /* ---- Panels ------------------------------------------------------------ */
  function panel(side, title, body) {
    var p = mk("aside", "sn-rail sn-rail--" + side); p.setAttribute("aria-label", title); p.id = "sn-" + side;
    var head = mk("div", "sn-head"); head.appendChild(mk("p", "sn-title", title));
    var x = mk("button", "sn-close"); x.type = "button"; x.setAttribute("aria-label", "Close " + title); x.innerHTML = "&times;";
    x.addEventListener("click", closeDrawers); head.appendChild(x);
    var h = mk("button", "sn-min", "Hide"); h.type = "button"; h.setAttribute("aria-label", "Hide " + title);
    h.addEventListener("click", function () { setMin(side, true); tab.focus(); }); head.appendChild(h);
    p.appendChild(head); p.appendChild(body);
    var tab = mk("button", "sn-tab sn-tab--" + side, side === "left" ? "Directory" : "Contents");
    tab.type = "button"; tab.setAttribute("aria-controls", p.id); tab.setAttribute("aria-expanded", "false");
    tab.addEventListener("click", function () { if (wide.matches) setMin(side, false); else toggle(side); });
    document.body.appendChild(p); document.body.appendChild(tab);
    return { panel: p, tab: tab };
  }
  /* Wide screens: a panel can be folded away, and the choice is remembered. */
  var wide = window.matchMedia("(min-width: 1700px)");
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return localStorage.getItem(k); } catch (e) { return null; } }
  function setMin(side, on) {
    document.documentElement.classList.toggle("sn-min-" + side, on);
    store("sn-min-" + side, on ? "1" : null);
    var o = side === "left" ? L : R; if (o && wide.matches) o.tab.setAttribute("aria-expanded", on ? "false" : "true");
  }
  ["left", "right"].forEach(function (side) {
    var v = null; try { v = localStorage.getItem("sn-min-" + side); } catch (e) {}
    if (v === "1") document.documentElement.classList.add("sn-min-" + side);
  });
  var L = panel("left", "Site directory", buildDirectory());
  /* Start the directory scrolled to the page you are on. */
  var cur = L.panel.querySelector(".is-here"), body = L.panel.querySelector(".sn-body");
  if (cur && body) body.scrollTop = Math.max(0, cur.offsetTop - body.clientHeight / 2);
  var R = panel("right", "On this page", buildContents());
  var scrim = mk("div", "sn-scrim"); scrim.addEventListener("click", closeDrawers); document.body.appendChild(scrim);

  /* Phones: a menu item for the directory. */
  var navLinks = document.querySelector(".nav__links");
  if (navLinks) {
    var li = mk("li", "sn-menu-item"); var b = mk("button", "sn-menu-btn", "Site directory"); b.type = "button";
    b.addEventListener("click", function () {
      var nav = document.querySelector(".nav"), tg = document.querySelector("[data-nav-toggle]");
      if (nav) nav.classList.remove("is-open"); if (tg) tg.setAttribute("aria-expanded", "false");
      toggle("left");
    });
    li.appendChild(b);
    var theme = navLinks.querySelector(".nav__theme");
    navLinks.insertBefore(li, theme || null);
  }

  var openSide = null, lastFocus = null;
  function toggle(side) {
    if (openSide === side) return closeDrawers();
    closeDrawers(true);
    var o = side === "left" ? L : R;
    lastFocus = document.activeElement;
    document.documentElement.classList.add("sn-open-" + side);
    o.tab.setAttribute("aria-expanded", "true");
    openSide = side;
    var f = o.panel.querySelector(".is-here, .is-on, .sn-close"); if (f) f.focus({ preventScroll: false });
  }
  function closeDrawers(silent) {
    if (!openSide) return;
    document.documentElement.classList.remove("sn-open-left", "sn-open-right");
    L.tab.setAttribute("aria-expanded", "false"); R.tab.setAttribute("aria-expanded", "false");
    openSide = null;
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDrawers(); });

  /* Where am I: highlight the current section, and fill the progress line. */
  var ticking = false;
  function spy() {
    ticking = false;
    var doc = document.documentElement, max = doc.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 1) + ")";
    var cur = null, line = innerHeight * 0.3;
    heads.forEach(function (h) { if (h.el.getBoundingClientRect().top < line) cur = h; });
    heads.forEach(function (h) { h.a.classList.toggle("is-on", h === cur); if (h === cur) h.a.setAttribute("aria-current", "location"); else h.a.removeAttribute("aria-current"); });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  window.addEventListener("resize", spy);
  spy();
})();
