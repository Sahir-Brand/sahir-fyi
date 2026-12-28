/* XR Device Explorer Gen 2: sourced spec charts, buyer friendly filters and the data table.
   Data: assets/data/xr-explorer-gen2-specs.json. Plain JS and SVG, no libraries.
   Every device appears on every chart. A device with no confirmed value for a view sits in the
   "not confirmed yet" strip at the bottom (or the "no year" column), never at a guessed spot.
   Filters are fixed choices only. Devices that do not match fade on the chart and leave the table.
   Up to three devices can be highlighted; the highlight follows them across every view.
   Who can get it (acc in the data) is shown as tags wherever a device is named: card, chart label,
   highlight chips, table and list. It is never a filter, and a gap says "not confirmed yet". */
(function () {
  "use strict";
  var root = document.getElementById("xrv");
  if (!root) return;

  var GROUPS = [
    { id: "none", label: "AI glasses, no display", plain: "Smart glasses, no screen", band: "Real world", short: "Real" },
    { id: "optical", label: "Optical see through", plain: "See through glasses (AR)", band: "Augmented reality", short: "AR" },
    { id: "video", label: "Video passthrough", plain: "Headset that shows the room (MR)", band: "Mixed, via cameras", short: "MR" },
    { id: "vr", label: "Virtual reality", plain: "Fully virtual headset (VR)", band: "Virtual world", short: "VR" },
    /* beyond the headset: these sit after the continuum, not on it */
    { id: "screen", label: "Glasses free 3D screen", plain: "3D screen, no headset", band: "3D screen", short: "3D", off: true },
    { id: "senses", label: "Beyond sight", plain: "Touch, smell, motion and body signals", band: "Other senses", short: "Senses", off: true }
  ];
  /* see through glasses do three different jobs. Colour and place on the chart stay shared. */
  var KINDS = {
    h: ["Heads up display", "Heads up glasses (AR)", "shows small pieces of information in view, to one eye or both."],
    w: ["Wearable screen", "Wearable screen (AR)", "shows a large virtual screen, like a monitor you wear."],
    s: ["Spatial AR", "Spatial AR glasses", "tracks where you are, so 3D content can stay in place in the room."]
  };
  function kindOf(d) { return d.g !== "optical" ? "" : d.k ? KINDS[d.k][0].replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); }) : "kind not confirmed yet"; }
  var typeOf = function (d) { return d.g === "optical" ? "optical-" + (d.k || "u") : d.g; };
  var TYPES = []; GROUPS.forEach(function (g) {
    if (g.id !== "optical") { TYPES.push([g.id, g.id, g.plain]); return; }
    ["h", "w", "s"].forEach(function (k) { TYPES.push(["optical-" + k, g.id, KINDS[k][1]]); });
    TYPES.push(["optical-u", g.id, "See through, kind not confirmed yet"]);
  });
  var GI = {}; GROUPS.forEach(function (g, i) { GI[g.id] = i; });

  var VIEWS = {
    price: { x: "band", y: "price", title: "Launch price against the continuum" },
    weight: { x: "band", y: "weight", title: "Weight against the continuum" },
    pixels: { x: "band", y: "pixels", title: "Pixels per eye against the continuum" },
    year: { x: "year", y: "price", title: "Launch price over time" }
  };
  var Y = {
    price: { label: "Launch price, US dollars (log scale)", ticks: [100, 300, 1000, 3000, 10000, 30000], get: function (d) { return d.p; },
      missing: "No confirmed US price" },
    weight: { label: "Weight, grams (log scale)", ticks: [10, 30, 100, 300, 1000], get: function (d) { return d.w; },
      missing: "No confirmed weight, or not worn" },
    pixels: { label: "Megapixels per eye (log scale)", ticks: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20],
      get: function (d) { return d.px ? d.px[0] * d.px[1] / 1e6 : null; },
      missing: "No display per eye, or not confirmed" }
  };

  /* Fixed filter choices, in plain words for buyers */
  var BANDS = {
    price: { label: "Budget", opts: [
      ["", "Any price"], ["0-500", "Under $500"], ["500-1000", "$500 to $1,000"], ["1000-2000", "$1,000 to $2,000"], ["2000-", "Over $2,000"]] },
    weight: { label: "Weight", opts: [
      ["", "Any weight"], ["0-100", "Under 100 g, like glasses"], ["100-300", "100 to 300 g"], ["300-", "Over 300 g, a headset"]] },
    year: { label: "Released", opts: [
      ["", "Any year"], ["2025-", "2025 or later"], ["2023-2024", "2023 to 2024"], ["-2022", "2022 or earlier"]] },
    buy: { label: "Can you buy it?", opts: [
      ["", "Any"], ["sale", "On sale, or was sold"], ["soon", "Announced, not shipping yet"], ["proto", "Prototype, or never sold"], ["unk", "Not confirmed yet"]] },
    photo: { label: "Photo", opts: [
      ["", "Any"], ["has", "Has a photo"], ["open", "Free licence"], ["unk", "Licence not confirmed"]] }
  };
  function avail(d) {
    if (d.proto || /will not launch|cancelled/.test(d.st || "")) return "proto";
    if (/^announced/.test(d.st || "")) return "soon";
    return d.acc ? "sale" : "unk"; // sold needs a source that names a buyer
  }
  /* who can get it: the buyers a source names for each device */
  var ACC = {
    c: ["Consumers", "On open sale to anyone, in at least one country"], e: ["Enterprise", "Sold to companies"],
    r: ["Research", "Researchers or schools are named as users, or the sensor access a study needs is documented"],
    g: ["Government", "Government or defence buyers are named"], d: ["Developers", "Sold or rented as a developer device"],
    m: ["Makers", "For companies that build it into their own product"], x: ["Not for sale", "Nobody can buy it"]
  };
  function accWords(d) { return d.acc ? d.acc.to.map(function (k) { return ACC[k][0]; }) : ["Not confirmed yet"]; }
  function accTags(d) {
    return '<span class="xrv-acc">' + (d.acc ? d.acc.to.map(function (k) {
      return '<i class="xrv-acc__t xrv-acc__t--' + k + '" title="' + esc(ACC[k][1]) + '">' + ACC[k][0] + "</i>";
    }).join("") : '<i class="xrv-acc__t xrv-acc__t--no" title="No source settles who can get it">Not confirmed yet</i>') + "</span>";
  }
  var TOGGLES = [
    ["ai", "Has an AI assistant", function (d) { return !!d.ai || (d.g === "none" && !d.proto); }],
    ["g1", "Also in Gen 1 (2022)", function (d) { return !!d.g1; }]
  ];

  var data = [], view = "price";
  var F = { makers: [], types: [], price: "", weight: "", year: "", buy: "", photo: "", ai: false, g1: false };
  var sel = [];
  var plot = root.querySelector(".xrv__plot");
  var foot = root.querySelector(".xrv__foot");
  var ylab = root.querySelector(".xrv__ylab"), xlab = root.querySelector(".xrv__xlab");
  var svgNS = "http://www.w3.org/2000/svg";

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
  function el(name, attrs, parent) { var n = document.createElementNS(svgNS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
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
    if (!d.px) return d.pxn || (d.g === "none" || d.g === "senses" ? "no display" : "");
    return d.px[0] + " x " + d.px[1] + (d.mono ? " (one eye)" : "");
  }

  /* ---- Companies: "Meta and Ray-Ban" counts for Meta and for Ray-Ban; "(then Nreal)" is an old name ---- */
  function families(m) {
    return m.split(/,\s*|\s+and\s+|\s*\(\s*|\s*\)\s*/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s && !/^then\s/i.test(s); });
  }

  /* ---- Filtering ---- */
  function inBand(v, band) {
    if (!band) return true;
    if (v == null) return false;
    var p = band.split("-"), lo = p[0] === "" ? -Infinity : +p[0], hi = p[1] === "" ? Infinity : +p[1];
    if (Array.isArray(v)) return v[1] >= lo && v[0] < hi;
    return v >= lo && v < hi;
  }
  function inYear(y, band) {
    if (!band) return true;
    if (!y) return false;
    var p = band.split("-"), lo = p[0] === "" ? -Infinity : +p[0], hi = p[1] === "" ? Infinity : +p[1];
    return y >= lo && y <= hi;
  }
  /* one choice for one filter: does device d fit value v of filter k? */
  function fits(d, k, v) {
    if (!v) return true;
    if (k === "price") return inBand(d.p, v);
    if (k === "weight") return inBand(d.w, v);
    if (k === "year") return inYear(d.y, v);
    if (k === "buy") return avail(d) === v;
    if (k === "photo") { // ph and a th with lic have a confirmed open licence
      var open = !!(d.ph || (d.th && d.th.lic));
      return v === "has" ? !!(d.ph || d.th) : v === "open" ? open : !open && !!d.th;
    }
    return true;
  }
  /* skip leaves one filter out, so its own menu can count what each choice would give */
  function matches(d, skip) {
    if (skip !== "makers" && F.makers.length && !families(d.m).some(function (f) { return F.makers.indexOf(f) >= 0; })) return false;
    if (skip !== "types" && F.types.length && F.types.indexOf(typeOf(d)) < 0) return false;
    for (var k in BANDS) if (skip !== k && !fits(d, k, F[k])) return false;
    for (var i = 0; i < TOGGLES.length; i++) if (skip !== TOGGLES[i][0] && F[TOGGLES[i][0]] && !TOGGLES[i][2](d)) return false;
    return true;
  }
  function anyFilter() {
    return F.makers.length || F.types.length || F.price || F.weight || F.year || F.buy || F.ai || F.photo || F.g1;
  }

  /* ---- Chart ---- */
  function draw() {
    var v = VIEWS[view], ya = Y[v.y];
    var W = Math.max(280, plot.clientWidth), H = Math.round(Math.min(480, Math.max(380, W * 0.64)));
    var narrow = W < 560;
    var lane = narrow ? 44 : 36, gap = 18;
    var m = { l: narrow ? 40 : 52, r: 10, t: 10, b: 28 + lane + gap };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var laneY = m.t + ih + gap + lane / 2;
    plot.textContent = "";
    var svg = el("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": v.title + ". The same data is in the table below." }, plot);

    var lo = Math.log(ya.ticks[0] * 0.7), hi = Math.log(ya.ticks[ya.ticks.length - 1] * 1.1);
    var yPos = function (val) { return m.t + ih - (Math.log(val) - lo) / (hi - lo) * ih; };

    var xPos, xTicks, cols;
    if (v.x === "band") {
      cols = GROUPS.length;
      var bw = iw / cols;
      xPos = function (d) { return m.l + bw * (GI[d.g] + 0.14 + 0.72 * hash(d.n)); };
      xTicks = GROUPS.map(function (g, i) { return { x: m.l + bw * (i + 0.5), t: narrow ? g.short : g.band }; });
    } else {
      var y0 = 2019, y1 = 2026;
      cols = y1 - y0 + 2; // one extra column for "no year"
      xPos = function (d) { var c = d.y ? d.y - y0 : cols - 1; return m.l + iw * (c + 0.18 + 0.64 * hash(d.n)) / cols; };
      xTicks = []; for (var yr = y0; yr <= y1; yr++) xTicks.push({ x: m.l + iw * (yr - y0 + 0.5) / cols, t: String(yr) });
      xTicks.push({ x: m.l + iw * (cols - 0.5) / cols, t: narrow ? "?" : "No year" });
    }
    for (var c = 1; c < cols; c++) {
      var edge = v.x === "band" && GROUPS[c].off && !GROUPS[c - 1].off; // where the continuum ends
      el("line", { x1: m.l + iw * c / cols, x2: m.l + iw * c / cols, y1: m.t, y2: m.t + ih + gap + lane, class: edge ? "xrv__sep xrv__sep--edge" : "xrv__sep" }, svg);
    }

    ya.ticks.forEach(function (t) {
      var y = yPos(t);
      el("line", { x1: m.l, x2: m.l + iw, y1: y, y2: y, class: "xrv__grid" }, svg);
      el("text", { x: m.l - 6, y: y + 4, class: "xrv__tick", "text-anchor": "end" }, svg).textContent = v.y === "price" ? (t >= 1000 ? "$" + t / 1000 + "k" : "$" + t) : String(t);
    });
    /* the strip for devices with no confirmed value */
    el("rect", { x: m.l, y: m.t + ih + gap, width: iw, height: lane, rx: 6, class: "xrv__lane" }, svg);
    el("text", { x: m.l + iw - 4, y: m.t + ih + gap - 4, class: "xrv__lanelab", "text-anchor": "end" }, svg).textContent = ya.missing + " ↓";

    xTicks.forEach(function (t) {
      if (narrow && v.x === "year" && /^\d+$/.test(t.t) && t.t % 2) return;
      el("text", { x: t.x, y: H - 8, class: "xrv__tick", "text-anchor": "middle" }, svg).textContent = t.t;
    });
    ylab.textContent = ya.label;
    xlab.textContent = v.x === "band" ? "Real world to virtual world, after Milgram and colleagues (1994), then devices beyond the headset" : "Year released, or announced if not yet shipped";

    var shown = 0, matched = 0, nc = 0, top = [];
    data.forEach(function (d) {
      var ok = matches(d); if (ok) matched++;
      var val = ya.get(d), x = xPos(d);
      var g = el("g", { class: "xrv__pt xrv__pt--" + d.g + (ok ? "" : " is-dim") + (sel.indexOf(d.n) >= 0 ? " is-sel" : "") }, null);
      var cy;
      if (val == null) {
        nc++;
        cy = laneY + (hash(d.n + "y") - 0.5) * (lane - 14);
        el("circle", { cx: x, cy: cy, r: 4.5, class: "xrv__dot xrv__dot--nc" }, g);
        el("circle", { cx: x, cy: cy, r: 10, class: "xrv__hit" }, g);
      } else if (Array.isArray(val)) {
        shown++;
        var ya1 = yPos(val[0]), ya2 = yPos(val[1]);
        cy = (ya1 + ya2) / 2;
        el("line", { x1: x, x2: x, y1: ya1, y2: ya2, class: "xrv__range" }, g);
        el("line", { x1: x - 4, x2: x + 4, y1: ya1, y2: ya1, class: "xrv__range" }, g);
        el("line", { x1: x - 4, x2: x + 4, y1: ya2, y2: ya2, class: "xrv__range" }, g);
        el("rect", { x: x - 10, y: Math.min(ya1, ya2) - 6, width: 20, height: Math.abs(ya1 - ya2) + 12, class: "xrv__hit" }, g);
      } else {
        shown++;
        cy = yPos(val);
        el("circle", { cx: x, cy: cy, r: 5, class: "xrv__dot" }, g);
        el("circle", { cx: x, cy: cy, r: 11, class: "xrv__hit" }, g);
      }
      if (sel.indexOf(d.n) >= 0) { el("circle", { cx: x, cy: cy, r: 10, class: "xrv__ring" }, g); top.push({ d: d, x: x, y: cy, g: g }); }
      else svg.appendChild(g);
      bind(g, d);
    });
    /* highlighted devices last, so they sit on top, with a name label and who can get it. Labels stay
       inside the chart, and one that would cover another moves below it. */
    var placed = [];
    top.forEach(function (t) {
      svg.appendChild(t.g);
      var right = t.x < m.l + iw * 0.7, lx = t.x + (right ? 14 : -14), words = accWords(t.d), per = narrow ? 2 : words.length;
      var lab = el("text", { x: lx, y: t.y - 1, class: "xrv__sellab", "text-anchor": right ? "start" : "end" }, svg);
      el("tspan", { x: lx }, lab).textContent = t.d.n;
      for (var w = 0; w < words.length; w += per)
        el("tspan", { x: lx, dy: 13, class: "xrv__selacc" }, lab).textContent = words.slice(w, w + per).join(", ") + (w + per < words.length ? "," : "");
      var q = lab.getBBox(), dx = Math.max(4 - q.x, 0) || Math.min(W - 4 - q.x - q.width, 0), dy = Math.min(H - 4 - q.y - q.height, 0);
      var box = { x: q.x + dx, y: q.y + dy, w: q.width, h: q.height };
      placed.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) {
        if (box.x < o.x + o.w && o.x < box.x + box.w && box.y < o.y + o.h && o.y < box.y + box.h) box.y = o.y + o.h + 2;
      });
      if (box.y + box.h > H - 4) { // no room below: go above everything already placed
        box.y = Math.max(2, Math.min.apply(null, placed.map(function (o) { return o.y; })) - box.h - 2);
      }
      placed.push(box);
      if (box.x !== q.x || box.y !== q.y) lab.setAttribute("transform", "translate(" + (box.x - q.x) + " " + (box.y - q.y) + ")");
    });

    var total = data.length;
    var msg = "All " + total + " devices are on this chart. " + shown + " have a confirmed value; " + nc +
      " sit in the strip at the bottom" + (v.x === "year" ? ", and devices with no confirmed year sit in the last column" : "") + ", rather than at a guessed spot.";
    if (anyFilter()) msg = matched + " of " + total + " devices match your choices; the rest are faded. " + msg;
    foot.textContent = msg;
    countEl.textContent = anyFilter() ? matched + " of " + total + " match" : "All " + total + " devices";
    sumEl.textContent = anyFilter() ? matched + " of " + total + " match" : "none on, all " + total + " shown";
  }

  /* ---- Device card: shown on hover, pinned on tap or click ---- */
  var NOUN = { none: "AI glasses without a display", optical: "see through devices", video: "video passthrough headsets", vr: "VR headsets", screen: "3D screens", senses: "devices for other senses" };
  var card = document.createElement("div");
  card.className = "xrv-card"; card.hidden = true; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Device details");
  document.body.appendChild(card);
  var pinned = false;

  function art(d) {
    var A = '<svg viewBox="0 0 120 64" aria-hidden="true" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">';
    if (d.g === "screen") {
      A += '<rect class="o" x="22" y="6" width="76" height="44" rx="4"/><path class="o" d="M60 50v8M44 58h32"/>' +
        '<path class="a" d="M48 34l12-7 12 7-12 7z"/><path class="a" d="M48 34v-10l12-7 12 7v10"/>';
    } else if (d.g === "senses") {
      A += '<rect class="o" x="44" y="30" width="34" height="28" rx="9"/><rect class="o" x="45" y="12" width="7" height="22" rx="3.5"/>' +
        '<rect class="o" x="54" y="8" width="7" height="26" rx="3.5"/><rect class="o" x="63" y="10" width="7" height="24" rx="3.5"/><rect class="o" x="72" y="16" width="7" height="20" rx="3.5"/>' +
        '<path class="a" d="M30 26c-4 4-4 12 0 16M22 20c-8 8-8 20 0 28M90 26c4 4 4 12 0 16M98 20c8 8 8 20 0 28"/>';
    } else if (d.g === "vr" || d.g === "video") {
      A += '<path class="o" d="M10 30c0-10 6-16 16-16h68c10 0 16 6 16 16v6c0 9-6 14-14 14H82c-5 0-8-6-12-10-3-2-7-2-10 0-4 4-7 10-12 10H24c-8 0-14-5-14-14z"/>' +
        '<path class="o" d="M10 28H4M110 28h6"/>';
      if (d.g === "video") A += '<circle class="a" cx="34" cy="31" r="5"/><circle class="a" cx="86" cy="31" r="5"/><circle class="f" cx="60" cy="22" r="2.5"/>';
      else A += '<path class="a" d="M30 28h60"/>';
    } else {
      A += '<path class="o" d="M8 22h104M16 22c0 18 4 26 18 26s18-8 20-18h12c2 10 6 18 20 18s18-8 18-26"/><path class="o" d="M8 22l-4-6M112 22l4-6"/>';
      if (d.g === "none") A += '<circle class="f" cx="12" cy="27" r="2.5"/>';
      else if (d.k === "s") A += '<path class="a" d="M52 12l8-5 8 5-8 5z"/><path class="a" d="M52 12v9l8 5 8-5v-9M60 17v9"/>';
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
    var what = key === "pixels" ? "resolution" : key === "price" ? "US price" : "weight";
    if (beat === peers.length) return "The " + words[1] + " of the " + m + " " + n + " with a confirmed " + what + ".";
    if (beat === 0 && !peers.some(function (o) { return get(o) === v; })) return "The " + words[2] + " of the " + m + " " + n + " with a confirmed " + what + ".";
    return words[0] + " than " + beat + " of the " + peers.length + " other " + n + " with a confirmed " + what + ".";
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

  /* The 9 December 2026 evidence review: a state per field (validated, qualified, open, does not apply),
     shown as a mark on the card's figures, with the notes, markets and research access folded below. */
  var EV_FIELDS = { y: ["ann", "ship"], p: ["price"], w: ["weight"], x: ["display"] };
  var EV_WORD = { v: "Validated", q: "Qualified: read the note", o: "Open: no source yet", na: "Does not apply" };
  var EV_NAME = { ann: "Announced", ship: "Shipped", life: "Status", price: "Price", weight: "Weight", display: "Display", market: "Markets", class: "What it is" };
  var EV_RANK = { o: 3, q: 2, na: 1, v: 0 };
  function evState(d, key) {
    var best = "";
    (d.ev || []).forEach(function (e) { if (EV_FIELDS[key].indexOf(e.f) >= 0 && (!best || EV_RANK[e.s] > EV_RANK[best])) best = e.s; });
    return best;
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\d?\./, ""); } catch (e) { return u; } }
  function links(us) { return us.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(host(u)) + "</a>"; }).join(", "); }
  function credit(t) {
    return "Picture" + (t.n ? " (" + esc(t.n) + ")" : "") + ": " + (t.by ? esc(t.by) + ", " : "from ") + '<a href="' + esc(t.u) + '" target="_blank" rel="noopener">' + esc(host(t.u)) + "</a>. Licence: " +
      (t.lic ? '<a href="' + esc(t.lu) + '" target="_blank" rel="noopener">' + esc(t.lic) + "</a>." : "not confirmed, rights stay with the owner.");
  }
  function evNotes(d) {
    var h = "";
    if (d.ev && d.ev.length) {
      h += '<details class="xrv-card__more"><summary>Review notes (' + d.ev.length + ")</summary><ul>" + d.ev.map(function (e) {
        return '<li><b class="xrv-ev xrv-ev--' + e.s + '">' + esc(EV_NAME[e.f]) + ", " + esc(EV_WORD[e.s].split(":")[0].toLowerCase()) + "</b> " +
          esc(e.t) + (e.n ? ". " + esc(e.n) : "") + (e.u.length ? " <span>" + links(e.u) + "</span>" : "") + "</li>";
      }).join("") + "</ul><p>Last checked " + esc(d.ev.map(function (e) { return e.d; }).sort().pop()) + ".</p></details>";
    }
    if (d.ra && d.ra.length) {
      h += '<details class="xrv-card__more"><summary>Research access (' + d.ra.length + ")</summary><ul>" + d.ra.map(function (a) {
        return "<li><b>" + esc(a.w) + ": " + esc(a.a.toLowerCase()) + ".</b> " + esc(a.c) + " " + esc(a.l) + (a.u.length ? " <span>" + links(a.u) + "</span>" : "") + "</li>";
      }).join("") + "</ul></details>";
    }
    if (d.mk) h += '<p class="xrv-card__src">Markets: ' + esc(d.mk) + "</p>";
    return h;
  }
  function fill(d) {
    var tags = [];
    if (d.g1) tags.push("In Gen 1");
    if (avail(d) === "proto" && !d.st) tags.push("prototype");
    if (d.ai) tags.push("AI glasses");
    if (d.st) tags.push(d.st);
    var active = { price: "p", year: "p", weight: "w", pixels: "x" }[view];
    var rows = [
      ["y", "Year", d.yn ? d.yn : d.y ? String(d.y) : ""],
      ["p", "Launch price", money(d)],
      ["w", "Weight", weight(d) ? weight(d).replace(/^([\d.]+( to [\d.]+)?)/, "$1 g") : ""],
      ["x", "Pixels per eye", pixels(d)]
    ];
    var isSel = sel.indexOf(d.n) >= 0;
    var h = "";
    if (d.th && !d.ph) h += '<figure class="xrv-card__photo xrv-card__photo--th"><img src="assets/img/xr-thumbs/' + esc(d.th.f) + '" alt="' + esc(d.n) + '" loading="lazy"></figure>';
    if (d.ph) h += '<figure class="xrv-card__photo"><img src="assets/img/xr-devices/' + esc(d.ph.f) + '" alt="' + esc(d.n) + '" loading="lazy"></figure>';
    h += '<div class="xrv-card__top' + (d.ph || d.th ? " xrv-card__top--photo" : "") + '">' +
      (d.ph || d.th ? "" : '<div class="xrv-card__art xrv-card__art--' + d.g + '">' + art(d) + "</div>") + "<div>" +
      '<b class="xrv-card__name">' + esc(d.n) + '</b><span class="xrv-card__sub"><span class="xrx__key xrx__key--' + d.g + '"></span>' +
      esc(d.m) + ", " + esc(GROUPS[GI[d.g]].label.toLowerCase()) + (d.g === "optical" ? ": " + esc(kindOf(d)) : "") + "</span>" +
      (tags.length ? '<span class="xrv-card__tags">' + tags.map(function (t) { return "<i>" + esc(t) + "</i>"; }).join("") + "</span>" : "") +
      '</div><button type="button" class="xrv-card__x" aria-label="Close">&times;</button></div><dl class="xrv-card__stats">';
    rows.forEach(function (r) {
      var st = evState(d, r[0]), cls = (r[2] ? "" : "xrv__nc") + (st ? " xrv-ev xrv-ev--" + st : "");
      h += "<div" + (r[0] === active ? ' class="is-on"' : "") + "><dt>" + r[1] + "</dt><dd" + (cls.trim() ? ' class="' + cls.trim() + '"' : "") +
        (st ? ' title="' + EV_WORD[st] + '"' : "") + ">" + esc(r[2]) + "</dd></div>";
    });
    h += "</dl>";
    h += '<div class="xrv-card__acc"><b>Who can get it</b>' + accTags(d) +
      (d.acc ? (d.acc.n ? "<p>" + esc(d.acc.n) + "</p>" : "") + "<p>" + links(d.acc.u) + "</p>" : "<p>No source settles this yet.</p>") + "</div>";
    if (d.k) h += '<p class="xrv-card__src">' + KINDS[d.k][0] + ": " + KINDS[d.k][2] + (d.ku ? " " + links(d.ku) : "") + "</p>";
    h += evNotes(d);
    var ins = insights(d);
    if (ins.length) h += '<ul class="xrv-card__ins">' + ins.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    h += '<button type="button" class="xrv-card__hl">' + (isSel ? "Remove the highlight" : "Highlight it on every chart") + "</button>";
    if (d.s.length) h += '<p class="xrv-card__src">Source: ' + d.s.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(new URL(u).hostname.replace(/^www\d?\./, "")) + "</a>"; }).join(", ") + "</p>";
    else h += '<p class="xrv-card__src">No maker or launch source confirmed yet.</p>';
    if (d.ph) h += '<p class="xrv-card__src">Photo: <a href="' + esc(d.ph.u) + '" target="_blank" rel="noopener">' + esc(d.ph.by) + "</a>, " + esc(d.ph.lic) + "</p>";
    if (d.th && !d.ph) h += '<p class="xrv-card__src">' + credit(d.th) + "</p>";
    card.innerHTML = h;
    card.querySelector(".xrv-card__x").addEventListener("click", function () { pinned = false; hide(); });
    card.querySelector(".xrv-card__hl").addEventListener("click", function (e) { e.stopPropagation(); toggleSel(d.n); fill(d); });
    if (window.__xrv && window.__xrv.onCard) window.__xrv.onCard(d); // test site: the review tool adds its edit button
  }
  function held() { return !!(window.__xrv && window.__xrv.hold); } // an edit is open in the card: keep it
  function show(e, d, pin) {
    if (held() || (pinned && !pin)) return;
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
      li.classList.add("has-card"); li.insertAdjacentHTML("beforeend", accTags(d)); bind(li, d);
    });
  }

  /* ---- Highlighted devices ---- */
  function toggleSel(n) {
    var i = sel.indexOf(n);
    if (i >= 0) sel.splice(i, 1); else { sel.push(n); if (sel.length > 3) sel.shift(); }
    refresh();
  }

  /* ---- Table ---- */
  var rowsByName = {};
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
      c0.insertAdjacentHTML("beforeend", accTags(d));
      tr.appendChild(c0);
      [d.m, GROUPS[GI[d.g]].label + (d.g === "optical" ? ": " + kindOf(d) : ""), d.y ? String(d.y) : "", money(d), weight(d), pixels(d)].forEach(function (t) {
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
      rowsByName[d.n] = tr;
      frag.appendChild(tr);
    });
    body.textContent = ""; body.appendChild(frag);
  }
  /* a search box, made here so the page without JavaScript stays plain */
  function searchBox(label, hint, before) {
    var wrap = document.createElement("div"); wrap.className = "xrd__find";
    wrap.innerHTML = '<input type="search" autocomplete="off" spellcheck="false"><span class="xrd__found" aria-live="polite"></span>';
    var input = wrap.querySelector("input"); input.placeholder = hint; input.setAttribute("aria-label", label);
    before.parentNode.insertBefore(wrap, before);
    return { input: input, note: wrap.querySelector(".xrd__found") };
  }
  var norm = function (t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
  var hits = function (q, d) { return !q || norm(d.n + " " + d.m).indexOf(q) >= 0; };
  var tq = "", tFind = null;
  function findInTable() {
    var t = document.querySelector(".xrv-t"); if (!t) return;
    tFind = searchBox("Search the table", "Search the table, like Quest or XREAL", t);
    tFind.input.addEventListener("input", function () { tq = norm(tFind.input.value); filterTable(); });
  }
  function findInList() {
    var list = document.querySelector(".xrd"); if (!list) return;
    var f = searchBox("Find a device in the list", "Find a device, like Vision Pro", list);
    var byName = {}; data.forEach(function (d) { byName[d.n] = d; });
    f.input.addEventListener("input", function () {
      var q = norm(f.input.value), shown = 0;
      list.querySelectorAll(".xrd__group").forEach(function (g) {
        var any = 0;
        g.querySelectorAll(".xrd__list li").forEach(function (li) {
          var nm = li.querySelector(".xrd__name"), d = byName[nm.textContent] || { n: nm.textContent, m: "" };
          var ok = hits(q, d); li.hidden = !ok; if (ok) any++;
        });
        g.querySelectorAll(".xrd__kind").forEach(function (hd) { hd.hidden = !hd.nextElementSibling.querySelector("li:not([hidden])"); });
        if (q) { if (!("was" in g.dataset)) g.dataset.was = g.open ? "1" : ""; g.open = any > 0; g.hidden = !any; }
        else restore(g);
        shown += any;
      });
      f.note.textContent = q ? (shown ? shown + " found" : "No device matches") : "";
    });
    function restore(g) { g.hidden = false; if ("was" in g.dataset) { g.open = !!g.dataset.was; delete g.dataset.was; } }
  }
  function filterTable() {
    var shown = 0;
    data.forEach(function (d) {
      var tr = rowsByName[d.n]; if (!tr) return;
      tr.hidden = !matches(d) || !hits(tq, d);
      if (!tr.hidden) shown++;
      tr.classList.toggle("is-sel", sel.indexOf(d.n) >= 0);
    });
    if (tFind) tFind.note.textContent = shown + " of " + data.length + " rows";
  }

  /* ---- Filter panel, built here so the page without JavaScript stays a plain table ---- */
  var panel = document.createElement("div");
  panel.className = "xrv__filters";
  panel.innerHTML =
    '<details class="xrv__fd" open><summary><b>Filters</b> <span class="xrv__sum"></span></summary><div class="xrv__fbody">' +
    '<p class="xrv__fhint">Narrow it down to what you need. The chart fades the devices that do not fit, and the table below keeps only the ones that do.</p>' +
    '<div class="xrv__frow"><span class="xrv__flab">What kind</span><div class="xrv__types" role="group" aria-label="What kind of device"></div></div>' +
    '<div class="xrv__frow"><span class="xrv__flab">Company</span><div class="xrv__chips" aria-live="polite"></div>' +
    '<select class="xrv__sel" aria-label="Add a company"><option value="">Add a company</option></select></div>' +
    '<div class="xrv__frow xrv__frow--bands"></div>' +
    '<div class="xrv__frow xrv__frow--toggles"></div>' +
    '<div class="xrv__frow xrv__frow--sel" hidden><span class="xrv__flab">Highlighted</span><div class="xrv__selchips"></div></div>' +
    '<div class="xrv__frow xrv__frow--end"><b class="xrv__count"></b><button type="button" class="xrv__clear">Clear all</button></div></div></details>';
  if (window.innerWidth < 600) panel.querySelector(".xrv__fd").open = false;
  var legend = root.querySelector(".xrv__legend");
  root.insertBefore(panel, legend || root.querySelector(".xrv__ylab"));
  if (legend) legend.hidden = true; // the "What kind" buttons now carry the colour key
  var countEl = panel.querySelector(".xrv__count"), sumEl = panel.querySelector(".xrv__sum");

  var typesBox = panel.querySelector(".xrv__types");
  TYPES.forEach(function (t) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-pressed", "false"); b.dataset.type = t[0];
    b.innerHTML = '<span class="xrx__key xrx__key--' + t[1] + '"></span>' + esc(t[2]) + ' <span class="xrv__n"></span>';
    b.addEventListener("click", function () {
      var i = F.types.indexOf(t[0]);
      if (i >= 0) F.types.splice(i, 1); else F.types.push(t[0]);
      refresh();
    });
    typesBox.appendChild(b);
  });

  var bandsRow = panel.querySelector(".xrv__frow--bands");
  ["price", "weight", "year", "buy", "photo"].forEach(function (k) {
    var lab = document.createElement("label"); lab.className = "xrv__band";
    var s = document.createElement("span"); s.className = "xrv__flab"; s.textContent = BANDS[k].label;
    var select = document.createElement("select"); select.className = "xrv__sel"; select.dataset.band = k;
    BANDS[k].opts.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; select.appendChild(op); });
    select.addEventListener("change", function () { F[k] = select.value; refresh(); });
    lab.appendChild(s); lab.appendChild(select); bandsRow.appendChild(lab);
  });

  var togRow = panel.querySelector(".xrv__frow--toggles");
  TOGGLES.forEach(function (t) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "xrv__tog"; b.setAttribute("aria-pressed", "false"); b.textContent = t[1];
    b.addEventListener("click", function () { F[t[0]] = !F[t[0]]; refresh(); });
    b.dataset.tog = t[0];
    togRow.appendChild(b);
  });

  var makerSel = panel.querySelector(".xrv__chips + .xrv__sel");
  makerSel.addEventListener("change", function () {
    var v = makerSel.value; makerSel.value = "";
    if (v && F.makers.indexOf(v) < 0) { F.makers.push(v); refresh(); }
  });
  panel.querySelector(".xrv__clear").addEventListener("click", function () {
    F = { makers: [], types: [], price: "", weight: "", year: "", buy: "", photo: "", ai: false, g1: false };
    sel = [];
    panel.querySelectorAll("select[data-band]").forEach(function (s) { s.value = ""; });
    refresh();
  });

  function chip(text, onRemove, cls) {
    var c = document.createElement("span"); c.className = "xrv__chip" + (cls ? " " + cls : "");
    c.appendChild(document.createTextNode(text));
    var x = document.createElement("button"); x.type = "button"; x.setAttribute("aria-label", "Remove " + text); x.innerHTML = "&times;";
    x.addEventListener("click", function (e) { e.stopPropagation(); onRemove(); });
    c.appendChild(x); return c;
  }
  function syncPanel() {
    var pool = data.filter(function (d) { return matches(d, "types"); });
    typesBox.querySelectorAll("button").forEach(function (b) {
      var on = F.types.indexOf(b.dataset.type) >= 0, n = pool.filter(function (d) { return typeOf(d) === b.dataset.type; }).length;
      b.setAttribute("aria-pressed", String(on));
      b.querySelector(".xrv__n").textContent = "(" + n + ")";
      b.disabled = !n && !on;
    });
    togRow.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(!!F[b.dataset.tog])); });
    var chips = panel.querySelector(".xrv__chips"); chips.textContent = "";
    F.makers.forEach(function (mk) { chips.appendChild(chip(mk, function () { F.makers.splice(F.makers.indexOf(mk), 1); refresh(); })); });
    fillMakers(); fillBands();
    var selRow = panel.querySelector(".xrv__frow--sel"), selBox = panel.querySelector(".xrv__selchips");
    selRow.hidden = !sel.length; selBox.textContent = "";
    sel.forEach(function (n) {
      var c = chip(n, function () { toggleSel(n); }, "xrv__chip--sel"), d = data.filter(function (o) { return o.n === n; })[0];
      if (d) c.insertAdjacentHTML("beforeend", accTags(d));
      selBox.appendChild(c);
    });
    panel.querySelector(".xrv__clear").disabled = !anyFilter() && !sel.length;
  }
  /* The menus follow the other filters: each choice shows how many devices it would leave, companies
     with none left drop out of the list, and choices that would leave nothing are greyed out. */
  function fillMakers() {
    var count = {};
    data.forEach(function (d) { if (matches(d, "makers")) families(d.m).forEach(function (f) { count[f] = (count[f] || 0) + 1; }); });
    var names = Object.keys(count).filter(function (f) { return F.makers.indexOf(f) < 0; }).sort(function (a, b) { return a.localeCompare(b); });
    makerSel.textContent = "";
    var first = document.createElement("option"); first.value = "";
    first.textContent = names.length ? "Add a company (" + names.length + ")" : "No other company fits";
    makerSel.appendChild(first);
    names.forEach(function (f) {
      var o = document.createElement("option"); o.value = f; o.textContent = f + " (" + count[f] + ")"; makerSel.appendChild(o);
    });
    makerSel.disabled = !names.length;
  }
  function fillBands() {
    panel.querySelectorAll("select[data-band]").forEach(function (select) {
      var k = select.dataset.band, pool = data.filter(function (d) { return matches(d, k); });
      Array.prototype.forEach.call(select.options, function (o, i) {
        var n = pool.filter(function (d) { return fits(d, k, o.value); }).length;
        o.textContent = BANDS[k].opts[i][1] + " (" + n + ")";
        o.disabled = !n && o.value !== F[k];
      });
    });
  }

  function refresh() { syncPanel(); draw(); filterTable(); }

  root.querySelectorAll("[data-view]").forEach(function (b) {
    b.addEventListener("click", function () {
      view = b.getAttribute("data-view");
      root.querySelectorAll("[data-view]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      if (!held()) { pinned = false; hide(); }
      draw();
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !held()) { pinned = false; hide(); } });
  document.addEventListener("click", function (e) { if (pinned && !held() && !card.contains(e.target)) { pinned = false; hide(); } });
  window.addEventListener("scroll", function () { if (!pinned) hide(); }, { passive: true });

  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 120); });

  /* On the test site only, load the data review tool and give it a few handles on the explorer. */
  function reviewTool() {
    if (!/^test\.sahir\.fyi$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) return;
    window.__xrv = {
      data: data,
      row: function (n) { return rowsByName[n] || null; },
      open: function (n) {
        var d = data.filter(function (o) { return o.n === n; })[0]; if (!d) return;
        var r = root.getBoundingClientRect();
        show({ clientX: Math.max(20, r.left + 40), clientY: Math.min(window.innerHeight / 2, Math.max(160, r.top + 200)) }, d, true);
      },
      card: card,
      place: function () { var q = card.getBoundingClientRect(); place({ clientX: q.left - 16, clientY: q.top + q.height / 2 }); },
      mark: function (n) { if (sel.indexOf(n) < 0) toggleSel(n); }
    };
    var s = document.createElement("script");
    s.src = "assets/js/xr-review.js?v=" + ((document.querySelector('script[src*="xr-gen2.js"]') || {}).src || "").split("v=")[1];
    s.defer = true; document.head.appendChild(s);
  }

  fetch(root.getAttribute("data-src")).then(function (r) { return r.json(); }).then(function (j) {
    data = j.devices; table(); findInTable(); findInList(); bindList(); refresh();
    reviewTool();
  }).catch(function () { foot.textContent = "The chart data could not be loaded."; });
})();
