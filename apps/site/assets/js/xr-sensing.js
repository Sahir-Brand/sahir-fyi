/* XR sensing technologies: the chart, the sense grid, the device card and the table. Data: assets/data/xr-sensing.json */
(function () {
  "use strict";
  var root = document.getElementById("xs"); if (!root) return;
  var PT = ["", "Places", "Objects", "Bodies", "Hands, eyes and faces", "Inside the body"];
  var PTS = ["", "Places", "Objects", "Bodies", "Hands", "Inside"];
  var LV = { c: "Consumer", p: "Professional", e: "Enterprise", r: "Research" };
  var OUT = { picture: "A picture", sound: "A sound", shape: "A 3D shape", movement: "A movement", signal: "A signal" };
  var SENSES = ["sight", "sound", "touch", "smell", "movement", "body signals"];
  var SAY = {
    year: "The first two entries are a magnetic tracker and a microphone. Places only fill up once phones and cheap lenses arrive, and signals from inside the body come last.",
    price: "Every part of the spectrum has something under $400. From $10,000 up it is mostly places.",
    weight: "Every weight I could confirm of a kilogram or more belongs to a device for places. What I found for bodies and hands stays under 100 grams.",
    sharp: "No pocket 360 camera reaches what a Quest 3 can show. The two that do cost $14,999 and $24,500, and the third only films half the world."
  };
  var FOOT = {
    year: "Years before 2005 are squeezed together. Devices with no confirmed year are left out of this view and are in the table below.",
    price: "Launch prices in US dollars, on a scale where each line is ten times the one below. Hollow dots have no US launch price that I could confirm.",
    weight: "On a scale where each line is ten times the one below. Hollow dots have no weight that I could confirm.",
    sharp: "Pixels per degree: the width of the video divided by the degrees it covers, so it is the best case. The Quest 3 figure is Meta's own."
  };
  var plot = root.querySelector(".xs-plot"), say = root.querySelector(".xs-say"), foot = root.querySelector(".xs-foot"), leg = root.querySelector(".xs-legend");
  var data = [], view = "year", lv = "", pic = "", rerun = function () {}, card, pinned = null, NS = "http://www.w3.org/2000/svg";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function host(u) { return new URL(u).hostname.replace(/^www\d?\./, ""); }
  function credit(t) {
    return "Picture" + (t.n ? " (" + esc(t.n) + ")" : "") + ": " + (t.by ? esc(t.by) + ", " : "from ") + '<a href="' + esc(t.u) + '" target="_blank" rel="noopener">' + esc(host(t.u)) + "</a>. Licence: " +
      (t.lic ? '<a href="' + esc(t.lu) + '" target="_blank" rel="noopener">' + esc(t.lic) + "</a>." : "not confirmed, rights stay with the owner.");
  }
  function full(d) { return d.m + " " + d.n; }
  function usd(n) { return "$" + (n % 1 ? n.toFixed(2) : String(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function price(d) { return d.p ? (d.pn && /^About/.test(d.pn) ? "About " : "") + usd(d.p) + (d.pn && d.pn !== "About" ? " (" + d.pn.replace(/^About, /, "").replace(/^([A-Z])(?=[a-z ])/, function (c) { return c.toLowerCase(); }) + ")" : "") : d.pn || ""; }
  function weight(d) { return d.w ? (d.w >= 1000 ? d.w / 1000 + " kg" : d.w + " g") + (d.wn ? " (" + d.wn + ")" : "") : ""; }
  function year(d) { return d.yn ? d.yn.charAt(0).toUpperCase() + d.yn.slice(1) : d.y ? String(d.y) : ""; }
  function tags(d) { return '<span class="xs-tags">' + d.lv.split("").map(function (k) { return "<i>" + LV[k] + "</i>"; }).join("") + (d.st ? "<i>" + esc(d.st) + "</i>" : "") + "</span>"; }
  function links(d) { return d.u.map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(host(u)) + "</a>"; }).join(", "); }
  function ppd(d) { return d.v / (d.half ? 180 : 360); }

  /* ---- Drawing ---- */
  function el(p, n, a, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; p.appendChild(e); return e; }
  function pack(list, step, lo, hi) { // push dots sideways until none overlap: main = fixed position, off = free one
    var mid = (lo + hi) / 2, done = [];
    list.sort(function (a, b) { return a.main - b.main; }).forEach(function (o) {
      for (var i = 0; i < 200; i++) {
        var c = mid + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4;
        if (c < lo || c > hi) { if (Math.ceil(i / 2) * 4 > (hi - lo) / 2 + 4) break; continue; }
        if (!done.some(function (q) { return Math.hypot(q.main - o.main, q.off - c) < step; })) { o.off = c; break; }
      }
      if (o.off == null) { // full row: take the spot with the most room
        var best = -1;
        for (var x = lo; x <= hi; x += 2) {
          var gap = Math.min.apply(null, done.map(function (q) { return Math.hypot(q.main - o.main, q.off - x); }));
          if (gap > best) { best = gap; o.off = x; }
        }
      }
      done.push(o);
    });
    return list;
  }
  function mark(svg, d, x, y, hollow) {
    var on = fits(d);
    var g = el(svg, "g", { "class": "xs-pt xs-c" + d.pt + (on ? "" : " is-dim"), role: "button", "aria-label": full(d) + (hollow ? ", not confirmed" : "") });
    if (on) g.setAttribute("tabindex", "0");
    var c = "xs-dot" + (hollow ? " xs-dot--nc" : "");
    if (d.ex) el(g, "rect", { "class": c, x: x - 5.2, y: y - 5.2, width: 10.4, height: 10.4, rx: 1, transform: "rotate(45 " + x + " " + y + ")" });
    else el(g, "circle", { "class": c, cx: x, cy: y, r: hollow ? 4.6 : 5.6 });
    el(g, "circle", { "class": "xs-hit", cx: x, cy: y, r: 11 });
    bind(g, d);
    return { d: d, x: x, y: y, on: on, hollow: hollow };
  }
  function names(svg, pts, W, top, max, lft) { // name the devices that matter most, where there is room
    var boxes = pts.map(function (p) { return [p.x - 16, p.y - 7, p.x + 16, p.y + 7]; }), n = 0;
    pts.filter(function (p) { return p.on && !p.hollow; }).sort(function (a, b) { return rank(b.d) - rank(a.d); }).forEach(function (p) {
      if (n >= max) return;
      var t = p.d.lab || (p.d.n.length < 5 || /^(Mini|Pro|Link|Eva|Leo|Neon|MAX2?|Odyssey|Titan)/.test(p.d.n) ? full(p.d).replace("Blackmagic Design", "Blackmagic") : p.d.n).replace(/ \(Tango\)/, "");
      var w = t.length * 6.3 + 2, own = pts.indexOf(p), tries = [[p.x + 9, p.y + 4, "start"], [p.x - 9 - w, p.y + 4, "end"], [p.x - w / 2, p.y - 10, "middle"], [p.x - w / 2, p.y + 18, "middle"]];
      for (var i = 0; i < 4; i++) {
        var b = [tries[i][0], tries[i][1] - 10, tries[i][0] + w, tries[i][1] + 3];
        if (b[0] < lft || b[2] > W - 2 || b[1] < top) continue;
        if (boxes.some(function (q, k) { return k !== own && b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; })) continue;
        el(svg, "text", { "class": "xs-name", x: i === 1 ? p.x - 9 : i > 1 ? p.x : p.x + 9, y: tries[i][1], "text-anchor": tries[i][2] }, t); boxes.push(b); n++; return;
      }
    });
  }
  function hasPic(d, v) { return !v || (v === "has" ? !!d.th : v === "open" ? !!(d.th && d.th.lic) : !!d.th && !d.th.lic); }
  function fits(d) { return (!lv || d.lv.indexOf(lv) >= 0) && hasPic(d, pic); }
  function status() { // say what the filters did, also when a match has no place on this chart
    var out = root.querySelector(".xs-count"), all = data.filter(fits), on = plot.querySelectorAll(".xs-pt:not(.is-dim)").length;
    out.hidden = !lv && !pic; if (out.hidden) return;
    out.textContent = all.length + " of " + data.length + " devices fit" + (on < all.length ? ", and " + (on || "none") + " of them can be placed on this chart. The table below lists them all." : all.length < data.length ? ". The others are faded." : ".");
  }
  function rank(d) { return (d.me ? 4 : 0) + (d.ex ? 2 : 0) + (d.era ? 1 : 0); }

  function drawYear(svg, W, small) {
    var left = small ? 6 : 150, right = W - 10, brk = left + (right - left) * 0.2, H = 0, all = [];
    var hs = small ? [210, 130, 112, 112, 100] : [190, 110, 92, 92, 84];
    var X = function (y) { return y < 2005 ? left + 10 + (y - 1969) / 36 * (brk - left - 10) : brk + (y - 2005 + 0.5) / 22.5 * (right - brk); };
    var total = hs.reduce(function (a, b) { return a + b; }, 0);
    svg.setAttribute("height", total + 30);
    (small ? [2005, 2010, 2015, 2020, 2025] : [1969, 1987, 2005, 2010, 2015, 2020, 2025]).forEach(function (y) {
      el(svg, "line", { "class": "xs-sep", x1: X(y), x2: X(y), y1: 0, y2: total });
      el(svg, "text", { "class": "xs-tick", x: X(y), y: total + 18, "text-anchor": "middle" }, y);
    });
    if (small) el(svg, "text", { "class": "xs-tick", x: X(1969), y: total + 18, "text-anchor": "start" }, "1969");
    for (var p = 1; p <= 5; p++) {
      var h = hs[p - 1], pad = small ? 24 : 12;
      if (p % 2) svg.insertBefore(el(svg, "rect", { "class": "xs-lane", x: 0, y: H, width: W, height: h }), svg.firstChild);
      el(svg, "text", { "class": "xs-lab", x: 8, y: small ? H + 16 : H + h / 2 + 4 }, PT[p]);
      pack(data.filter(function (d) { return d.pt === p && d.y; }).map(function (d) { return { d: d, main: X(d.y) }; }), 12.5, H + pad, H + h - 10)
        .forEach(function (o) { all.push([o.d, o.main, o.off]); });
      H += h;
    }
    names(svg, all.map(function (a) { return mark(svg, a[0], a[1], a[2]); }), W, 0, small ? 14 : 40, small ? 2 : 140);
  }

  function drawLog(svg, W, small, key, lo, hi, fmt) {
    var left = small ? 44 : 64, right = W - 4, share = small ? [1.8, 1.05, 0.95, 0.95, 0.85] : [1.4, 1, 0.9, 0.9, 0.8], cw, x0 = left, top = 34, H = small ? 400 : 420, strip = H + 16, pts = [];
    var Y = function (v) { return H - (Math.log10(v) - lo) / (hi - lo) * (H - top); };
    var most = 0, miss = [];
    for (var e = Math.ceil(lo); e <= hi; e++) {
      el(svg, "line", { "class": "xs-grid", x1: left, x2: right, y1: Y(Math.pow(10, e)), y2: Y(Math.pow(10, e)) });
      el(svg, "text", { "class": "xs-tick", x: left - 6, y: Y(Math.pow(10, e)) + 4, "text-anchor": "end" }, fmt(Math.pow(10, e)));
    }
    for (var p = 1; p <= 5; p++) {
      cw = share[p - 1] / share.reduce(function (a, b) { return a + b; }, 0) * (right - left); var mine = data.filter(function (d) { return d.pt === p; });
      if (p > 1) el(svg, "line", { "class": "xs-sep", x1: x0, x2: x0, y1: top - 8, y2: H });
      el(svg, "text", { "class": "xs-lab", x: x0 + cw / 2, y: 14, "text-anchor": "middle" }, small ? PTS[p] : PT[p]);
      pack(mine.filter(function (d) { return d[key]; }).map(function (d) { return { d: d, main: Y(d[key]) }; }), 12.5, x0 + 8, x0 + cw - 8).forEach(function (o) { pts.push([o.d, o.off, o.main]); });
      var per = Math.max(1, Math.floor((cw - 6) / 12));
      mine.filter(function (d) { return !d[key]; }).forEach(function (d, i) { var r = Math.floor(i / per); most = Math.max(most, r + 1); miss.push([d, x0 + 10 + (i % per) * 12, strip + 22 + r * 13]); });
      x0 += cw;
    }
    var h = most * 13 + 22;
    el(svg, "rect", { "class": "xs-lane", x: left, y: strip, width: right - left, height: h });
    el(svg, "text", { "class": "xs-tick", x: left + 6, y: strip + 12 }, "Not confirmed");
    svg.setAttribute("height", strip + h + 4);
    miss.forEach(function (m) { mark(svg, m[0], m[1], m[2], true); });
    names(svg, pts.map(function (a) { return mark(svg, a[0], a[1], a[2]); }), W, top - 14, small ? 9 : 30, left + 2);
  }

  function drawSharp(svg, W, small) {
    var left = 34, right = W - 12, top = 16, H = 400, Y = function (v) { return H - v / 50 * (H - top); }, X = function (y) { return left + (y - 2015.4) / 11.2 * (right - left); };
    svg.setAttribute("height", H + 28);
    [0, 10, 20, 30, 40, 50].forEach(function (v) {
      el(svg, "line", { "class": "xs-grid", x1: left, x2: right, y1: Y(v), y2: Y(v) });
      el(svg, "text", { "class": "xs-tick", x: left - 6, y: Y(v) + 4, "text-anchor": "end" }, v);
    });
    (small ? [2016, 2018, 2020, 2022, 2024, 2026] : [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]).forEach(function (y) { el(svg, "text", { "class": "xs-tick", x: X(y), y: H + 18, "text-anchor": "middle" }, y); });
    el(svg, "line", { "class": "xs-ref", x1: left, x2: right, y1: Y(25), y2: Y(25) });
    el(svg, "text", { "class": "xs-lab", x: left + 4, y: Y(25) - 7 }, small ? "Quest 3 shows 25" : "What a Quest 3 can show: 25 pixels per degree");
    var by = {}, pts = data.filter(function (d) { return d.v && d.y; }).map(function (d) { var k = d.y + "|" + Math.round(ppd(d)); by[k] = (by[k] || 0) + 1; return [d, k, by[k]]; });
    names(svg, pts.map(function (a) { var d = a[0]; return mark(svg, d, X(d.y) + (a[2] - 1 - (by[a[1]] - 1) / 2) * 13, Y(ppd(d)), false); }), W, top, small ? 8 : 20, left);
  }

  function draw() {
    var W = Math.max(300, plot.clientWidth), small = W < 620;
    hide(true); plot.textContent = "";
    var svg = el(plot, "svg", { width: W, role: "group", "aria-label": root.querySelector('[data-view="' + view + '"]').textContent });
    if (view === "year") drawYear(svg, W, small);
    if (view === "price") drawLog(svg, W, small, "p", 1.5, 5, function (v) { return "$" + (v >= 1000 ? v / 1000 + "k" : v); });
    if (view === "weight") drawLog(svg, W, small, "w", 0.5, 4, function (v) { return v >= 1000 ? v / 1000 + " kg" : v + " g"; });
    if (view === "sharp") drawSharp(svg, W, small);
    status(); rerun();
    say.textContent = SAY[view]; foot.textContent = FOOT[view];
    leg.innerHTML = (view === "sharp" ? "" : [1, 2, 3, 4, 5].map(function (p) { return '<li class="xs-c' + p + '"><span class="xs-key"></span>' + PT[p] + "</li>"; }).join("")) +
      '<li><span class="xs-key dia"></span>Extreme case</li>' + (view === "price" || view === "weight" ? '<li><span class="xs-key nc"></span>Not confirmed</li>' : "");
  }

  /* ---- Card ---- */
  function fill(d) {
    var rows = [["Year", year(d)], ["Launch price", price(d)], ["Weight", weight(d)], ["Into Unity", OUT[d.out]]];
    if (d.v) rows.splice(3, 0, ["In a headset", Math.round(ppd(d)) + " pixels per degree" + (d.half ? ", over half the view" : "")]);
    card.innerHTML = '<button type="button" class="xs-card__x" aria-label="Close">&times;</button>' + (d.th ? '<figure class="xs-card__pic"><img src="assets/img/xr-thumbs/' + esc(d.th.f) + '" alt="' + esc(full(d)) + '" loading="lazy"></figure>' : "") + '<h4>' + esc(full(d)) + '</h4><span class="xs-card__sub xs-c' + d.pt + '"><span class="xs-key"></span>' + esc(PT[d.pt] + ": " + d.fam.replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); })) + "</span>" + tags(d) +
      "<p>" + esc(d.k) + ".</p><dl>" + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd" + (r[1] ? ">" + esc(r[1]) : ' class="xs-none">not confirmed') + "</dd>"; }).join("") + "</dl><p>" + esc(d.why) + "</p>" +
      (d.lim ? "<p><b>Watch out:</b> " + esc(d.lim.charAt(0).toLowerCase() + d.lim.slice(1)) + "</p>" : "") + "<p>Source: " + links(d) + "</p>" +
      (d.th ? "<p>" + credit(d.th) + "</p>" : "");
    card.querySelector(".xs-card__x").addEventListener("click", function () { hide(true); });
  }
  function place(x, y) {
    var sheet = window.innerWidth < 600; card.classList.toggle("is-sheet", sheet);
    if (sheet) { card.style.left = card.style.top = ""; return; }
    var cw = card.offsetWidth, ch = card.offsetHeight;
    card.style.left = Math.max(8, x + 16 + cw > window.innerWidth - 8 ? x - cw - 16 : x + 16) + "px";
    card.style.top = Math.max(8, Math.min(window.innerHeight - ch - 8, y - ch / 2)) + "px";
  }
  function show(d, x, y, g, pin) {
    if (pinned && !pin) return;
    if (pinned) pinned.classList.remove("is-on");
    pinned = pin ? g : null; if (pin) g.classList.add("is-on");
    fill(d); card.hidden = false; card.scrollTop = 0; card.classList.toggle("is-pinned", !!pin); place(x, y);
  }
  function hide(force) { if (!card || (pinned && !force)) return; if (pinned) pinned.classList.remove("is-on"); pinned = null; card.hidden = true; }
  function bind(g, d) {
    g.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(d, e.clientX, e.clientY, g); });
    g.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
    g.addEventListener("click", function (e) { e.stopPropagation(); show(d, e.clientX, e.clientY, g, true); });
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); var b = g.getBoundingClientRect(); show(d, b.right, b.top, g, true); } });
  }

  /* ---- Sense grid and table ---- */
  function grid() {
    var t = document.getElementById("xs-grid"); if (!t) return;
    var n = function (s, p) { return data.filter(function (d) { return d.se === s && d.pt === p; }).length; };
    var max = Math.max.apply(null, SENSES.map(function (s) { return Math.max(n(s, 1), n(s, 2), n(s, 3), n(s, 4), n(s, 5)); }));
    t.innerHTML = "<thead><tr><th></th>" + PTS.slice(1).map(function (p) { return '<th scope="col">' + p + "</th>"; }).join("") + "</tr></thead><tbody>" + SENSES.map(function (s) {
      return '<tr><th scope="row">' + s.charAt(0).toUpperCase() + s.slice(1) + "</th>" + [1, 2, 3, 4, 5].map(function (p) { var c = n(s, p); return "<td" + (c ? ' style="--v:' + Math.round(12 + 48 * Math.sqrt(c / max)) + '%">' : ' class="is-0">') + c + "</td>"; }).join("") + "</tr>";
    }).join("") + "</tbody>";
  }
  function table() {
    var body = document.getElementById("xs-rows"), find = document.getElementById("xs-find"), found = document.getElementById("xs-found");
    var cell = function (v) { return v ? "<td>" + esc(v) + "</td>" : '<td class="xs-none">not confirmed</td>'; };
    body.innerHTML = data.slice().sort(function (a, b) { return a.pt - b.pt || (a.y || 9999) - (b.y || 9999); }).map(function (d) {
      return '<tr class="xs-c' + d.pt + '"><td><span class="xs-key"></span>' + esc(d.n) + "<small>" + esc(d.m) + "</small></td><td>" + PT[d.pt] + "<small>" + esc(d.fam) + "</small></td>" +
        cell(year(d)) + cell(price(d)) + cell(weight(d)) + "<td>" + esc(d.k) + (d.lim ? "<small>" + esc(d.lim) + "</small>" : "") + "</td><td>" + tags(d) + "</td><td>" + links(d) + "</td></tr>";
    }).join("");
    var rows = [].slice.call(body.rows);
    var order = data.slice().sort(function (a, b) { return a.pt - b.pt || (a.y || 9999) - (b.y || 9999); });
    var run = function () {
      var q = find.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (r, i) { var ok = fits(order[i]) && (!q || r.textContent.toLowerCase().indexOf(q) >= 0); r.hidden = !ok; if (ok) n++; });
      found.textContent = n + " of " + rows.length + " devices";
    };
    find.addEventListener("input", run); rerun = run; run();
  }

  function press(sel, b) { root.querySelectorAll(sel).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }
  root.querySelectorAll("[data-view]").forEach(function (b) { b.addEventListener("click", function () { view = b.getAttribute("data-view"); press("[data-view]", b); draw(); }); });
  root.querySelectorAll("[data-lv]").forEach(function (b) { b.addEventListener("click", function () { lv = b.getAttribute("data-lv"); press("[data-lv]", b); draw(); }); });
  root.querySelectorAll("[data-pic]").forEach(function (b) { b.addEventListener("click", function () { pic = b.getAttribute("data-pic"); press("[data-pic]", b); draw(); }); });
  document.addEventListener("click", function (e) { if (card && !card.contains(e.target)) hide(true); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(true); });
  var lastW = 0, timer; window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(function () { if (plot.clientWidth !== lastW) { lastW = plot.clientWidth; draw(); } }, 150); });

  fetch(root.getAttribute("data-src")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
    data = j.devices; card = document.createElement("div"); card.className = "xs-card xs"; card.hidden = true; document.body.appendChild(card);
    root.querySelectorAll("[data-pic]").forEach(function (b) { b.textContent += " (" + data.filter(function (d) { return hasPic(d, b.getAttribute("data-pic")); }).length + ")"; });
    lastW = plot.clientWidth; draw(); grid(); table();
  }).catch(function () { plot.textContent = "The chart could not load. Please refresh the page."; });
})();
