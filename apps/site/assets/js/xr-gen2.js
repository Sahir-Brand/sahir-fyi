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
  var tip = root.querySelector(".xrv__tip");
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
      var text = Array.isArray(val) ? ya.fmt(val[0]) + " to " + ya.fmt(val[1]) : ya.fmt(val);
      g.addEventListener("pointerenter", function (e) { show(e, d, text); });
      g.addEventListener("pointermove", function (e) { place(e); });
      g.addEventListener("pointerleave", hide);
      g.addEventListener("click", function (e) { show(e, d, text); });
    });
    foot.textContent = shown + " of " + total + " devices have a confirmed value for this view. The rest are left out rather than estimated.";
  }

  function show(e, d, text) {
    var g = GROUPS[GI[d.g]].label;
    tip.innerHTML = "";
    var b = document.createElement("b"); b.textContent = d.n; tip.appendChild(b);
    var s = document.createElement("span"); s.textContent = text + (d.y ? ", " + d.y : ""); tip.appendChild(s);
    var s2 = document.createElement("span"); s2.className = "xrv__tipg"; s2.textContent = g + (d.ai ? ", AI glasses" : ""); tip.appendChild(s2);
    tip.hidden = false; place(e);
  }
  function place(e) {
    var r = root.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    var tw = tip.offsetWidth;
    tip.style.left = Math.max(6, Math.min(r.width - tw - 6, x - tw / 2)) + "px";
    tip.style.top = Math.max(6, y - tip.offsetHeight - 14) + "px";
  }
  function hide() { tip.hidden = true; }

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
      hide(); draw();
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  root.addEventListener("pointerdown", function (e) { if (!e.target.closest(".xrv__pt")) hide(); });

  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 120); });

  fetch(root.getAttribute("data-src")).then(function (r) { return r.json(); }).then(function (j) {
    data = j.devices; draw(); table();
  }).catch(function () { foot.textContent = "The chart data could not be loaded."; });
})();
