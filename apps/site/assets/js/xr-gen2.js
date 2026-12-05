/* XR Device Explorer Gen 2: sourced spec charts and data table.
   Data: assets/data/xr-explorer-gen2-specs.json. Plain JS and SVG, no libraries. */
(function () {
  "use strict";
  var root = document.getElementById("xrv");
  if (!root) return;

  var GROUPS = [
    { id: "none", label: "AI glasses, no display", band: "Real world", short: "Real" },
    { id: "optical", label: "Optical see through", band: "Augmented reality", short: "Augmented" },
    { id: "video", label: "Video passthrough", band: "Mixed, via cameras", short: "Mixed" },
    { id: "vr", label: "Virtual reality", band: "Virtual world", short: "Virtual" }
  ];
  var GI = {}; GROUPS.forEach(function (g, i) { GI[g.id] = i; });

  var VIEWS = {
    price: { x: "band", y: "price", title: "Launch price against the continuum" },
    weight: { x: "band", y: "weight", title: "Weight against the continuum" },
    pixels: { x: "band", y: "pixels", title: "Pixels per eye against the continuum" },
    year: { x: "year", y: "price", title: "Launch price over time" }
  };
  var Y = {
    price: { label: "Launch price, US dollars (log scale)", ticks: [100, 300, 1000, 3000, 10000], get: function (d) { return d.p; },
      fmt: function (v) { return "$" + v.toLocaleString("en-US"); } },
    weight: { label: "Weight, grams (log scale)", ticks: [30, 100, 300, 1000], get: function (d) { return d.w; },
      fmt: function (v) { return v + " g"; } },
    pixels: { label: "Megapixels per eye (log scale)", ticks: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20],
      get: function (d) { return d.px ? d.px[0] * d.px[1] / 1e6 : null; },
      fmt: function (v) { return (v < 1 ? v.toFixed(2) : v.toFixed(1)) + " MP"; } }
  };

  var data = [], view = "price";
  var plot = root.querySelector(".xrv__plot");
  var foot = root.querySelector(".xrv__foot");
  var ylab = root.querySelector(".xrv__ylab"), xlab = root.querySelector(".xrv__xlab");
  var svgNS = "http://www.w3.org/2000/svg";

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
  function el(name, attrs, parent) { var n = document.createElementNS(svgNS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function money(d) {
    if (d.p == null) return d.pn || "";
    return "$" + d.p.toLocaleString("en-US") + (d.pn ? " (" + d.pn + ")" : "");
  }
  function weight(d) {
    if (d.w == null) return d.wn ? d.wn : "";
    var v = Array.isArray(d.w) ? d.w[0] + " to " + d.w[1] : String(d.w);
    return v + (d.wb ? " (" + d.wb + ")" : "");
  }
  function pixels(d) {
    if (!d.px) return d.pxn || "";
    return d.px[0] + " x " + d.px[1] + (d.mono ? " (one eye)" : "");
  }

  function draw() {
    var v = VIEWS[view], ya = Y[v.y];
    var W = Math.max(280, plot.clientWidth), H = Math.round(Math.min(440, Math.max(340, W * 0.6)));
    var narrow = W < 560;
    var m = { l: narrow ? 40 : 52, r: 10, t: 10, b: 28 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    plot.textContent = "";
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": v.title + ". The same data is in the table below." }, plot);

    var lo = Math.log(ya.ticks[0] * 0.8), hi = Math.log(ya.ticks[ya.ticks.length - 1] * 1.1);
    var yPos = function (val) { return m.t + ih - (Math.log(val) - lo) / (hi - lo) * ih; };

    var xPos, xTicks;
    if (v.x === "band") {
      var bw = iw / GROUPS.length;
      xPos = function (d) { return m.l + bw * (GI[d.g] + 0.18 + 0.64 * hash(d.n)); };
      xTicks = GROUPS.map(function (g, i) { return { x: m.l + bw * (i + 0.5), t: narrow ? g.short : g.band }; });
      for (var i = 1; i < GROUPS.length; i++) el("line", { x1: m.l + bw * i, x2: m.l + bw * i, y1: m.t, y2: m.t + ih, class: "xrv__sep" }, svg);
    } else {
      var y0 = 2019, y1 = 2026, span = y1 - y0 + 1;
      xPos = function (d) { return m.l + iw * ((d.y - y0) + 0.2 + 0.6 * hash(d.n)) / span; };
      xTicks = []; for (var yr = y0; yr <= y1; yr++) xTicks.push({ x: m.l + iw * (yr - y0 + 0.5) / span, t: String(yr) });
      for (var k = 1; k < span; k++) el("line", { x1: m.l + iw * k / span, x2: m.l + iw * k / span, y1: m.t, y2: m.t + ih, class: "xrv__sep" }, svg);
    }

    ya.ticks.forEach(function (t) {
      var y = yPos(t);
      el("line", { x1: m.l, x2: m.l + iw, y1: y, y2: y, class: "xrv__grid" }, svg);
      el("text", { x: m.l - 6, y: y + 4, class: "xrv__tick", "text-anchor": "end" }, svg).textContent = v.y === "price" ? (t >= 1000 ? "$" + t / 1000 + "k" : "$" + t) : String(t);
    });
    xTicks.forEach(function (t) {
      if (narrow && v.x === "year" && t.t % 2) return;
      el("text", { x: t.x, y: m.t + ih + 18, class: "xrv__tick", "text-anchor": "middle" }, svg).textContent = t.t;
    });
    ylab.textContent = ya.label;
    xlab.textContent = v.x === "band" ? "Real world to virtual world, after Milgram and colleagues (1994)" : "Year released, or announced if not yet shipped";

    if (v.y === "pixels") el("text", { x: m.l + iw / 8, y: m.t + ih / 2, class: "xrv__tick", "text-anchor": "middle" }, svg).textContent = "no display";
    var shown = 0, total = 0;
    data.forEach(function (d) {
      total++;
      var val = ya.get(d);
      if (val == null || (v.x === "year" && !d.y)) return;
      shown++;
      var x = xPos(d), g = el("g", { class: "xrv__pt xrv__pt--" + d.g }, svg);
      if (Array.isArray(val)) {
        var ya1 = yPos(val[0]), ya2 = yPos(val[1]);
        el("line", { x1: x, x2: x, y1: ya1, y2: ya2, class: "xrv__range" }, g);
        el("line", { x1: x - 4, x2: x + 4, y1: ya1, y2: ya1, class: "xrv__range" }, g);
        el("line", { x1: x - 4, x2: x + 4, y1: ya2, y2: ya2, class: "xrv__range" }, g);
        el("rect", { x: x - 10, y: Math.min(ya1, ya2) - 6, width: 20, height: Math.abs(ya1 - ya2) + 12, class: "xrv__hit" }, g);
      } else {
        var cy = yPos(val);
        el("circle", { cx: x, cy: cy, r: 5, class: "xrv__dot" }, g);
        el("circle", { cx: x, cy: cy, r: 11, class: "xrv__hit" }, g);
      }
      bind(g, d);
    });
    foot.textContent = shown + " of " + total + " devices have a confirmed value for this view. The rest are left out rather than estimated.";
  }

  /* ---- Device card: shown on hover, pinned on tap or click ---- */
  var NOUN = { none: "AI glasses without a display", optical: "see through devices", video: "video passthrough headsets", vr: "VR headsets" };
  var card = document.createElement("div");
  card.className = "xrv-card"; card.hidden = true; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Device details");
  document.body.appendChild(card);
  var pinned = false;

  function art(d) {
    var A = '<svg viewBox="0 0 120 64" aria-hidden="true" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">';
    if (d.g === "vr" || d.g === "video") {
      A += '<path class="o" d="M10 30c0-10 6-16 16-16h68c10 0 16 6 16 16v6c0 9-6 14-14 14H82c-5 0-8-6-12-10-3-2-7-2-10 0-4 4-7 10-12 10H24c-8 0-14-5-14-14z"/>' +
        '<path class="o" d="M10 28H4M110 28h6"/>';
      if (d.g === "video") A += '<circle class="a" cx="34" cy="31" r="5"/><circle class="a" cx="86" cy="31" r="5"/><circle class="f" cx="60" cy="22" r="2.5"/>';
      else A += '<path class="a" d="M30 28h60"/>';
    } else {
      A += '<path class="o" d="M8 22h104M16 22c0 18 4 26 18 26s18-8 20-18h12c2 10 6 18 20 18s18-8 18-26"/><path class="o" d="M8 22l-4-6M112 22l4-6"/>';
      if (d.g === "none") A += '<circle class="f" cx="12" cy="27" r="2.5"/>';
      else if (d.mono) A += '<path class="a" d="M78 30h18"/>';
      else A += '<path class="a" d="M24 30h18M78 30h18"/>';
    }
    return A + "</svg>";
  }

  function rank(d, key, get, lowerIsBetter) {
    var v = get(d); if (v == null || Array.isArray(v)) return "";
    var peers = data.filter(function (o) { var w = get(o); return o.g === d.g && o !== d && w != null && !Array.isArray(w); });
    if (peers.length < 3) return "";
    var beat = peers.filter(function (o) { return lowerIsBetter ? get(o) > v : get(o) < v; }).length;
    var words = { weight: ["Lighter", "lightest", "heaviest"], price: ["Cheaper", "cheapest", "most expensive"], pixels: ["More pixels per eye", "highest resolution", "lowest resolution"] }[key];
    var n = NOUN[d.g], m = peers.length + 1;
    if (beat === peers.length) return "The " + words[1] + " of the " + m + " " + n + " with a confirmed " + (key === "pixels" ? "resolution" : key === "price" ? "US price" : "weight") + ".";
    if (beat === 0 && !peers.some(function (o) { return get(o) === v; })) return "The " + words[2] + " of the " + m + " " + n + " with a confirmed " + (key === "pixels" ? "resolution" : key === "price" ? "US price" : "weight") + ".";
    return words[0] + " than " + beat + " of the " + peers.length + " other " + n + " with a confirmed " + (key === "pixels" ? "resolution" : key === "price" ? "US price" : "weight") + ".";
  }
  function insights(d) {
    var order = view === "weight" ? ["weight", "price", "pixels"] : view === "pixels" ? ["pixels", "price", "weight"] : ["price", "weight", "pixels"];
    var out = [];
    order.forEach(function (k) {
      if (out.length >= 2) return;
      var t = k === "price" ? rank(d, k, function (o) { return o.p; }, true)
        : k === "weight" ? rank(d, k, function (o) { return o.w; }, true)
        : rank(d, k, function (o) { return o.px && !o.mono ? o.px[0] * o.px[1] : null; }, false);
      if (t) out.push(t);
    });
    return out;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function fill(d) {
    var tags = [];
    if (d.g1) tags.push("In Gen 1");
    if (d.ai) tags.push("AI glasses");
    if (d.st) tags.push(d.st);
    var active = { price: "p", year: "p", weight: "w", pixels: "x" }[view];
    var rows = [
      ["y", "Year", d.y ? String(d.y) : ""],
      ["p", "Launch price", money(d)],
      ["w", "Weight", weight(d) ? weight(d).replace(/^([\d.]+( to [\d.]+)?)/, "$1 g") : ""],
      ["x", "Pixels per eye", pixels(d)]
    ];
    var h = '<div class="xrv-card__top"><div class="xrv-card__art xrv-card__art--' + d.g + '">' + art(d) + '</div><div>' +
      '<b class="xrv-card__name">' + esc(d.n) + '</b><span class="xrv-card__sub"><span class="xrx__key xrx__key--' + d.g + '"></span>' +
      esc(d.m) + ", " + esc(GROUPS[GI[d.g]].label.toLowerCase()) + "</span>" +
      (tags.length ? '<span class="xrv-card__tags">' + tags.map(function (t) { return "<i>" + esc(t) + "</i>"; }).join("") + "</span>" : "") +
      '</div><button type="button" class="xrv-card__x" aria-label="Close">&times;</button></div><dl class="xrv-card__stats">';
    rows.forEach(function (r) {
      h += '<div' + (r[0] === active ? ' class="is-on"' : "") + "><dt>" + r[1] + "</dt><dd" + (r[2] ? "" : ' class="xrv__nc"') + ">" + esc(r[2]) + "</dd></div>";
    });
    h += "</dl>";
    var ins = insights(d);
    if (ins.length) h += '<ul class="xrv-card__ins">' + ins.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    if (d.s.length) h += '<p class="xrv-card__src">Source: ' + d.s.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(new URL(u).hostname.replace(/^www\d?\./, "")) + "</a>"; }).join(", ") + "</p>";
    else h += '<p class="xrv-card__src">No maker or launch source confirmed yet.</p>';
    card.innerHTML = h;
    card.querySelector(".xrv-card__x").addEventListener("click", function () { pinned = false; hide(); });
  }
  function show(e, d, pin) {
    if (pinned && !pin) return;
    fill(d); card.hidden = false;
    pinned = !!pin; card.classList.toggle("is-pinned", pinned);
    place(e);
  }
  function place(e) {
    if (window.innerWidth < 600) { card.classList.add("is-sheet"); card.style.left = card.style.top = ""; return; }
    card.classList.remove("is-sheet");
    var cw = card.offsetWidth, ch = card.offsetHeight, x = e.clientX, y = e.clientY;
    var left = x + 16 + cw > window.innerWidth - 8 ? x - cw - 16 : x + 16;
    var top = Math.max(8, Math.min(window.innerHeight - ch - 8, y - ch / 2));
    card.style.left = Math.max(8, left) + "px"; card.style.top = top + "px";
  }
  function hide() { if (!pinned) card.hidden = true; }
  function bind(node, d) {
    node.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(e, d, false); });
    node.addEventListener("pointermove", function (e) { if (!pinned && e.pointerType === "mouse") place(e); });
    node.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
    node.addEventListener("click", function (e) { e.stopPropagation(); show(e, d, true); });
  }
  function bindList() {
    var byName = {}; data.forEach(function (d) { byName[d.n] = d; });
    document.querySelectorAll(".xrd__list li").forEach(function (li) {
      var nm = li.querySelector(".xrd__name"); var d = nm && byName[nm.textContent];
      if (!d) return;
      li.classList.add("has-card"); bind(li, d);
    });
  }

  function table() {
    var body = document.getElementById("xrv-rows"); if (!body) return;
    var frag = document.createDocumentFragment();
    var sorted = data.slice().sort(function (a, b) { return GI[a.g] - GI[b.g] || a.n.localeCompare(b.n); });
    sorted.forEach(function (d) {
      var tr = document.createElement("tr");
      var c0 = document.createElement("td");
      var key = document.createElement("span"); key.className = "xrx__key xrx__key--" + d.g; key.setAttribute("aria-hidden", "true");
      c0.appendChild(key); c0.appendChild(document.createTextNode(" " + d.n));
      if (d.st) { var st = document.createElement("small"); st.textContent = d.st; c0.appendChild(st); }
      tr.appendChild(c0);
      [d.m, GROUPS[GI[d.g]].label, d.y ? String(d.y) : "", money(d), weight(d), pixels(d)].forEach(function (t) {
        var td = document.createElement("td"); td.textContent = t; if (!t) td.className = "xrv__nc"; tr.appendChild(td);
      });
      var sc = document.createElement("td");
      d.s.forEach(function (u, i) {
        var a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener";
        a.textContent = new URL(u).hostname.replace(/^www\d?\./, "");
        if (i) sc.appendChild(document.createElement("br"));
        sc.appendChild(a);
      });
      if (!d.s.length) sc.className = "xrv__nc";
      tr.appendChild(sc);
      frag.appendChild(tr);
    });
    body.textContent = ""; body.appendChild(frag);
  }

  root.querySelectorAll("[data-view]").forEach(function (b) {
    b.addEventListener("click", function () {
      view = b.getAttribute("data-view");
      root.querySelectorAll("[data-view]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      pinned = false; hide(); draw();
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { pinned = false; hide(); } });
  document.addEventListener("click", function (e) { if (pinned && !card.contains(e.target)) { pinned = false; hide(); } });
  window.addEventListener("scroll", function () { if (!pinned) hide(); }, { passive: true });

  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 120); });

  fetch(root.getAttribute("data-src")).then(function (r) { return r.json(); }).then(function (j) {
    data = j.devices; draw(); table(); bindList();
  }).catch(function () { foot.textContent = "The chart data could not be loaded."; });
})();
