/* Site directory and "On this page" side panels.
   Wide screens: floating widgets in the empty margins. Drag one by its title bar and it snaps
   to the nearest safe spot; Hide shrinks it to a pill. The layout is remembered.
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
    { group: "Templates", items: [
      ["SUVR, single user VR", "template-suvr.html"], ["SUMR, single user MR", "template-sumr.html"],
      ["Stylus XR, VR and MR with a stylus", "template-stylus-xr.html"], ["MUVR, multi user VR", "template-muvr.html"]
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
  css.rel = "stylesheet"; css.href = "/assets/css/sitenav.css?v=20261205d";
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
    var head = mk("div", "sn-head");
    var t = mk("p", "sn-title", title); head.appendChild(t);
    var x = mk("button", "sn-close"); x.type = "button"; x.setAttribute("aria-label", "Close " + title); x.innerHTML = "&times;";
    x.addEventListener("click", closeDrawers); head.appendChild(x);
    var h = mk("button", "sn-min", "Hide"); h.type = "button"; h.setAttribute("aria-label", "Shrink " + title); h.setAttribute("aria-expanded", "true");
    h.addEventListener("click", function () { setPill(side, !layout[side].pill); });
    head.appendChild(h);
    p.appendChild(head); p.appendChild(body);
    var reset = mk("button", "sn-reset", "Reset layout"); reset.type = "button";
    reset.addEventListener("click", function () { layout = defaults(); save(); apply(); });
    body.appendChild(reset);
    var tab = mk("button", "sn-tab sn-tab--" + side, side === "left" ? "Directory" : "Contents");
    tab.type = "button"; tab.setAttribute("aria-controls", p.id); tab.setAttribute("aria-expanded", "false");
    tab.addEventListener("click", function () { toggle(side); });
    document.body.appendChild(p); document.body.appendChild(tab);
    return { panel: p, tab: tab, head: head, min: h };
  }

  /* ---- Wide screens: floating widgets ----------------------------------- */
  /* Each panel docks to one of four safe spots in the margins: top or bottom,
     left or right. Drag it by its title bar and it snaps to the nearest spot.
     "Hide" shrinks it to a small pill. The layout is remembered. */
  var wide = window.matchMedia("(min-width: 1700px)");
  var DOCKS = ["tl", "bl", "tr", "br"];
  function defaults() { return { left: { dock: "tl", pill: false }, right: { dock: "tr", pill: false } }; }
  var layout = defaults();
  try {
    var saved = JSON.parse(localStorage.getItem("sn-layout") || "null");
    ["left", "right"].forEach(function (s) {
      if (saved && saved[s] && DOCKS.indexOf(saved[s].dock) >= 0) layout[s] = { dock: saved[s].dock, pill: !!saved[s].pill };
    });
    localStorage.removeItem("sn-min-left"); localStorage.removeItem("sn-min-right");
  } catch (e) {}
  function save() { try { localStorage.setItem("sn-layout", JSON.stringify(layout)); } catch (e) {} }
  function other(side) { return side === "left" ? "right" : "left"; }
  function sideOf(dock) { return dock.charAt(1); }

  function apply() {
    ["left", "right"].forEach(function (s) {
      var o = s === "left" ? L : R, me = layout[s], them = layout[other(s)];
      DOCKS.forEach(function (d) { o.panel.classList.remove("sn-dock-" + d); });
      o.panel.classList.add("sn-dock-" + me.dock);
      o.panel.classList.toggle("sn-pill", me.pill);
      o.min.textContent = me.pill ? "Show" : "Hide";
      o.min.setAttribute("aria-expanded", me.pill ? "false" : "true");
      /* Two panels in one margin share its height. */
      var shared = sideOf(me.dock) === sideOf(them.dock);
      o.panel.style.setProperty("--sn-mh", !shared ? "calc(100vh - 104px)" : them.pill ? "calc(100vh - 168px)" : "calc((100vh - 116px) / 2)");
    });
    var custom = JSON.stringify(layout) !== JSON.stringify(defaults());
    document.documentElement.classList.toggle("sn-custom", custom);
  }
  function setPill(side, on) { layout[side].pill = on; save(); apply(); }
  function place(side, dock) {
    var o = other(side);
    if (layout[o].dock === dock) {
      /* Spot taken: the other panel moves to the free spot on its side. */
      layout[o].dock = (dock.charAt(0) === "t" ? "b" : "t") + dock.charAt(1);
    }
    layout[side].dock = dock; save(); apply();
  }
  function nearest(x, y) { return (y < innerHeight / 2 ? "t" : "b") + (x < innerWidth / 2 ? "l" : "r"); }

  var ghost = mk("div", "sn-ghost"); ghost.setAttribute("aria-hidden", "true");
  function drag(side) {
    var o = side === "left" ? L : R, p = o.panel, start = null, moved = false, dx = 0, dy = 0;
    o.head.addEventListener("pointerdown", function (e) {
      if (!wide.matches || e.button !== 0 || e.target.closest("button")) return;
      var r = p.getBoundingClientRect(); start = { x: e.clientX, y: e.clientY }; dx = e.clientX - r.left; dy = e.clientY - r.top; moved = false;
      o.head.setPointerCapture(e.pointerId);
    });
    o.head.addEventListener("pointermove", function (e) {
      if (!start) return;
      if (!moved && Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < 6) return;
      if (!moved) {
        moved = true; var r = p.getBoundingClientRect();
        p.classList.add("is-dragging"); p.style.width = r.width + "px"; p.style.height = r.height + "px";
        ghost.style.width = r.width + "px"; ghost.style.height = Math.min(r.height, innerHeight / 2 - 24) + "px";
        document.body.appendChild(ghost);
      }
      var x = Math.max(0, Math.min(innerWidth - p.offsetWidth, e.clientX - dx));
      var y = Math.max(0, Math.min(innerHeight - 40, e.clientY - dy));
      p.style.left = x + "px"; p.style.top = y + "px";
      var d = nearest(x + p.offsetWidth / 2, y + Math.min(p.offsetHeight, 200) / 2);
      ghost.className = "sn-ghost sn-dock-" + d;
    });
    function end(e) {
      if (!start) return; start = null;
      if (!moved) return;
      var r = p.getBoundingClientRect();
      p.classList.remove("is-dragging"); ["left", "top", "width", "height"].forEach(function (k) { p.style[k] = ""; });
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
      place(side, nearest(r.left + r.width / 2, r.top + Math.min(r.height, 200) / 2));
    }
    o.head.addEventListener("pointerup", end); o.head.addEventListener("pointercancel", end);
    /* Keyboard: focus the title bar, then use the arrow keys to move it. */
    o.head.tabIndex = 0; o.head.setAttribute("aria-label", "Move " + p.getAttribute("aria-label") + " with the arrow keys");
    o.head.addEventListener("keydown", function (e) {
      if (!wide.matches || e.target !== o.head) return;
      var d = layout[side].dock, v = d.charAt(0), s = d.charAt(1);
      if (e.key === "ArrowUp") v = "t"; else if (e.key === "ArrowDown") v = "b";
      else if (e.key === "ArrowLeft") s = "l"; else if (e.key === "ArrowRight") s = "r"; else return;
      e.preventDefault(); place(side, v + s);
    });
  }

  var L = panel("left", "Site directory", buildDirectory());
  /* Start the directory scrolled to the page you are on. */
  var cur = L.panel.querySelector(".is-here"), body = L.panel.querySelector(".sn-body");
  if (cur && body) body.scrollTop = Math.max(0, cur.offsetTop - body.clientHeight / 2);
  var R = panel("right", "On this page", buildContents());
  apply(); drag("left"); drag("right");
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
