/* Data review for the XR Device Explorer Gen 2, on the test site only. xr-gen2.js loads this file on
   every host except sahir.fyi, so visitors to the live site never see it.
   It works out every gap in the data by itself, device by device and field by field:
   - open: the evidence review says no source yet (red)
   - missing: nothing on the site and no review yet (red)
   - to check: a value with a caveat, a bound or an estimate (orange)
   Tap a device to jump to it on the chart and in the table, with its gaps outlined. Tap a gap to fill it:
   a value, its basis, links, a note and photos or screenshots. Everything stays on this device until
   Word report saves it, with a machine readable table at the end that the site bot reads back in. */
(function () {
  "use strict";
  var KEY = "ss-xr-review-v1", PHOTO_MAX = 1600;
  var X = window.__xrv; if (!X) return;
  var data = X.data;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { items: {} }; } catch (e) { return { items: {} }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // ------------------------------------------------------------ what is known, field by field
  var FIELDS = [
    { k: "y", name: "Year", ev: ["ann", "ship"], col: 3, has: function (d) { return d.y != null; }, now: function (d) { return d.yn || (d.y ? String(d.y) : ""); } },
    { k: "p", name: "Launch price", ev: ["price"], col: 4, has: function (d) { return d.p != null; }, now: function (d) { return d.p != null ? "$" + d.p.toLocaleString("en-US") + (d.pn ? " (" + d.pn + ")" : "") : d.pn || ""; },
      na: function (d) { return !!d.proto; } },
    { k: "w", name: "Weight", ev: ["weight"], col: 5, has: function (d) { return d.w != null; }, now: function (d) { return d.w != null ? (Array.isArray(d.w) ? d.w.join(" to ") : d.w) + " g" + (d.wb ? " (" + d.wb + ")" : "") : d.wn || ""; },
      na: function (d) { return /not worn/.test(d.wn || ""); } },
    { k: "x", name: "Pixels per eye", ev: ["display"], col: 6, has: function (d) { return !!d.px; }, now: function (d) { return d.px ? d.px.join(" x ") + (d.mono ? " (one eye)" : "") : d.pxn || ""; },
      na: function (d) { return d.g === "none" || d.g === "senses"; } },
    { k: "st", name: "Status", ev: ["life", "class"], has: function () { return true; }, now: function (d) { return d.st || ""; } },
    { k: "acc", name: "Who can get it", has: function (d) { return !!d.acc; }, now: function (d) {
      var W = { c: "consumers", e: "enterprise", r: "research and education", g: "government and defence", d: "developers", m: "makers who build it in", x: "not for sale" };
      return d.acc ? d.acc.to.map(function (k) { return W[k]; }).join(", ") + (d.acc.n ? ". " + d.acc.n : "") : ""; } },
    { k: "mk", name: "Where to buy (Ireland, India)", ev: ["market"], low: true, has: function (d) { return !!d.mk; }, now: function (d) { return d.mk || ""; },
      na: function (d) { return !!d.proto; } },
    { k: "s", name: "Sources", col: 7, has: function (d) { return d.s.length > 0; }, now: function (d) { return d.s.length + " linked"; } },
    { k: "ph", name: "Photo", low: true, has: function (d) { return !!d.ph; }, now: function (d) { return d.ph ? d.ph.by + ", " + d.ph.lic : ""; } }
  ];
  var RANK = { o: 3, q: 2, na: 1, v: 0 };
  function evOf(d, f) { return (d.ev || []).filter(function (e) { return (f.ev || []).indexOf(e.f) >= 0; }); }
  // One field of one device: open, missing, check, ok (reviewed), site (on the site, not reviewed) or na.
  function judge(d, f) {
    var evs = evOf(d, f), worst = "";
    evs.forEach(function (e) { if (!worst || RANK[e.s] > RANK[worst]) worst = e.s; });
    var pr = evs.reduce(function (p, e) { return e.s === worst && e.pr && (!p || e.pr < p) ? e.pr : p; }, "");
    if (worst === "o") return { s: "open", pr: pr || "P1", evs: evs };
    if (worst === "na") return { s: "na", evs: evs };
    if (worst === "q") return { s: "check", pr: pr || "P1", evs: evs };
    if (!f.has(d)) {
      if (f.na && f.na(d)) return { s: "na", evs: evs };
      var bound = (f.k === "w" && d.wn) || (f.k === "p" && d.pn) || (f.k === "x" && d.pxn);
      return { s: bound ? "check" : "missing", pr: f.low ? "P2" : "P1", evs: evs };
    }
    return { s: worst === "v" ? "ok" : "site", evs: evs };
  }
  function keyOf(d, f) { return d.n + "|" + f.k; }
  var GAP = { open: 1, missing: 1, check: 1 };
  function gapsOf(d) {
    return FIELDS.map(function (f) { var j = judge(d, f); j.f = f; j.d = d; j.key = keyOf(d, f); j.filled = !!state.items[j.key]; return j; })
      .filter(function (j) { return GAP[j.s] || j.filled; });
  }
  function all() { var out = []; data.forEach(function (d) { out = out.concat(gapsOf(d)); }); return out; }

  // ------------------------------------------------------------ photo store (IndexedDB, on this device)
  var dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (res, rej) {
      var r = indexedDB.open("ss-xr-review", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("files"); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function store(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction("files", mode), req = fn(t.objectStore("files"));
        t.oncomplete = function () { res(req && req.result); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }
  function putFile(id, v) { return store("readwrite", function (s) { s.put(v, id); }); }
  function getFile(id) { return store("readonly", function (s) { return s.get(id); }); }
  function delFiles(ids) { return ids.length ? store("readwrite", function (s) { ids.forEach(function (id) { s.delete(id); }); }) : Promise.resolve(); }
  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var s = Math.min(1, PHOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (!b) { rej(new Error("no image")); return; }
          b.arrayBuffer().then(function (buf) { res({ type: "image/jpeg", w: c.width, h: c.height, data: buf }); }, rej);
        }, "image/jpeg", 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("not an image")); };
      img.src = url;
    });
  }

  // ------------------------------------------------------------ look
  var css = document.createElement("style");
  css.textContent =
    ".xrr{position:fixed;left:14px;bottom:14px;z-index:9998;font:400 13px/1.4 system-ui,sans-serif;color:#0D1526;display:flex;flex-direction:column;align-items:flex-start;gap:8px}" +
    ".xrr-btn{border:0;border-radius:999px;padding:11px 16px;background:#B42318;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;font:600 14px/1.2 system-ui,sans-serif}" +
    ".xrr-btn--on{background:#F2C14E;color:#0D1526}" +
    ".xrr-panel{width:min(400px,calc(100vw - 28px));max-height:min(62vh,620px);display:flex;flex-direction:column;background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);overflow:hidden}" +
    ".xrr-head{padding:12px 14px 8px;border-bottom:1px solid #E3E8F0}.xrr-head h4{margin:0;font-size:15px}.xrr-head p{margin:2px 0 8px;color:#5B6578;font-size:12.5px}" +
    ".xrr-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.xrr-tabs button{border:1px solid #D9DFEA;background:#F4F6FA;border-radius:999px;padding:5px 10px;font:600 12px system-ui,sans-serif;cursor:pointer;color:#0D1526}" +
    ".xrr-tabs button[aria-pressed=true]{background:#0D1526;color:#fff;border-color:#0D1526}" +
    ".xrr-find{display:flex;gap:6px}.xrr-find input,.xrr-find select{flex:1;min-width:0;border:1px solid #D9DFEA;border-radius:8px;padding:7px 8px;font:13px system-ui,sans-serif;background:#fff;color:#0D1526}" +
    ".xrr-list{list-style:none;margin:0;padding:6px 10px;overflow:auto;flex:1}" +
    ".xrr-list>li{padding:8px 4px;border-bottom:1px solid #EEF1F6}.xrr-dev{display:block;width:100%;text-align:left;border:0;background:none;padding:0 0 5px;font:600 13.5px system-ui,sans-serif;color:#0D1526;cursor:pointer}" +
    ".xrr-dev small{font-weight:400;color:#5B6578;margin-left:6px}.xrr-dev:hover{color:#1F4FD8}" +
    ".xrr-gaps{display:flex;flex-wrap:wrap;gap:5px}.xrr-gap{border:1px solid;border-radius:999px;padding:3px 9px;font:600 11.5px system-ui,sans-serif;cursor:pointer;background:#fff}" +
    ".xrr-gap--open,.xrr-gap--missing{color:#B42318;border-color:#F3B4AE;background:#FEF0EE}.xrr-gap--check{color:#9A5B00;border-color:#F5CF95;background:#FFF6E6}" +
    ".xrr-gap--filled{color:#1849A9;border-color:#A9C2F5;background:#EEF4FF}.xrr-gap small{font-weight:500;opacity:.75;margin-left:4px}" +
    ".xrr-foot{display:flex;gap:6px;flex-wrap:wrap;padding:10px;border-top:1px solid #E3E8F0}.xrr-foot button{flex:1;border:0;border-radius:8px;padding:9px;font:600 12.5px system-ui,sans-serif;cursor:pointer;background:#E8EEF8;color:#0D1526;white-space:nowrap}" +
    ".xrr-foot .xrr-main{background:#1F4FD8;color:#fff}" +
    ".xrr-ed{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10001;width:min(420px,calc(100vw - 20px));max-height:calc(100vh - 30px);overflow:auto;background:#fff;color:#0D1526;border-radius:14px;padding:14px;box-shadow:0 14px 40px rgba(0,0,0,.4);font:400 13px/1.45 system-ui,sans-serif}" +
    ".xrr-shade{position:fixed;inset:0;z-index:10000;background:rgba(13,21,38,.35)}" +
    ".xrr-ed h4{margin:0;font-size:15px}.xrr-ed .xrr-sub{margin:0 0 10px;color:#5B6578;font-size:12.5px}" +
    ".xrr-now{background:#F4F6FA;border-radius:8px;padding:8px 10px;margin:0 0 10px;font-size:12.5px}.xrr-now p{margin:0 0 4px}.xrr-now p:last-child{margin:0}.xrr-now a{color:#1F4FD8;word-break:break-all}" +
    ".xrr-ed label.xrr-l{display:block;font:600 12px system-ui,sans-serif;margin:0 0 3px}" +
    ".xrr-ed input[type=text],.xrr-ed textarea{width:100%;box-sizing:border-box;border:1px solid #D9DFEA;border-radius:8px;padding:8px;font:13px system-ui,sans-serif;margin:0 0 9px;color:#0D1526;background:#fff}" +
    ".xrr-ed textarea{min-height:58px}" +
    ".xrr-row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}.xrr-row button,.xrr-row label{flex:1;border:0;border-radius:8px;padding:10px;font:600 13px system-ui,sans-serif;cursor:pointer;background:#E8EEF8;color:#0D1526;text-align:center;white-space:nowrap}" +
    ".xrr-row .xrr-main{background:#1F4FD8;color:#fff}.xrr-row input{display:none}.xrr-row .xrr-del{background:#FEF0EE;color:#B42318;flex:0 0 auto}" +
    ".xrr-photos{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.xrr-photos div{position:relative}.xrr-photos img{width:72px;height:72px;object-fit:cover;border-radius:8px;display:block}" +
    ".xrr-photos button{position:absolute;top:2px;right:2px;border:0;border-radius:50%;width:22px;height:22px;background:#0D1526;color:#fff;font:700 13px/22px system-ui,sans-serif;cursor:pointer;padding:0}" +
    "body.xrr-on .rv-panel{display:none}" +
    "body.xrr-on .xrv-t td.xrr-c--open,body.xrr-on .xrv-t td.xrr-c--missing{box-shadow:inset 0 0 0 2px #E5484D;background:rgba(229,72,77,.07)}" +
    "body.xrr-on .xrv-t td.xrr-c--check{box-shadow:inset 0 0 0 2px #F5A524;background:rgba(245,165,36,.08)}" +
    "body.xrr-on .xrv-t td.xrr-c--filled{box-shadow:inset 0 0 0 2px #3E7BFA;background:rgba(62,123,250,.07)}" +
    "body.xrr-on .xrv-t tr.xrr-focus td{outline:2px solid #0D1526;outline-offset:-2px}";
  document.head.appendChild(css);

  // ------------------------------------------------------------ panel
  var root = document.createElement("div"); root.className = "xrr"; root.setAttribute("data-rv-skip", "");
  var panel = document.createElement("div"); panel.className = "xrr-panel"; panel.hidden = true;
  var btn = document.createElement("button"); btn.type = "button"; btn.className = "xrr-btn";
  root.appendChild(panel); root.appendChild(btn); document.body.appendChild(root);
  var on = false, mini = false, tab = "gaps", field = "", q = "";

  function counts() {
    var c = { red: 0, orange: 0, filled: 0 };
    all().forEach(function (g) { if (g.filled) c.filled++; else if (g.s === "check") c.orange++; else c.red++; });
    return c;
  }
  function renderBtn() {
    var c = counts();
    btn.textContent = mini ? "Back to data gaps" : on ? "Close data gaps" : "Data gaps (" + (c.red + c.orange) + ")";
    btn.classList.toggle("xrr-btn--on", on);
  }
  var LABEL = { open: "open", missing: "missing", check: "to check" };
  function render() {
    renderBtn();
    document.body.classList.toggle("xrr-on", on);
    ["#xrv", ".xrv-t", ".xrd", ".xrv-card"].forEach(function (s) { var e = document.querySelector(s); if (e) e.toggleAttribute("data-rv-skip", on); });
    marks();
    panel.hidden = !on || mini;
    if (!on) return;
    var c = counts();
    var list = data.map(function (d) {
      var gs = gapsOf(d).filter(function (g) {
        if (field && g.f.k !== field) return false;
        if (tab === "gaps") return !g.filled && g.s !== "check" && !g.f.low;
        if (tab === "check") return !g.filled && g.s === "check";
        if (tab === "low") return !g.filled && g.f.low && g.s !== "check";
        if (tab === "filled") return g.filled;
        return true;
      });
      if (q && (d.n + " " + d.m).toLowerCase().indexOf(q) < 0) gs = [];
      return { d: d, gs: gs, top: gs.reduce(function (p, g) { return g.pr && (!p || g.pr < p) ? g.pr : p; }, "") };
    }).filter(function (x) { return x.gs.length; });
    list.sort(function (a, b) { return (a.top || "P9").localeCompare(b.top || "P9") || b.gs.length - a.gs.length || a.d.n.localeCompare(b.d.n); });
    var n = list.reduce(function (s, x) { return s + x.gs.length; }, 0);
    panel.innerHTML =
      "<div class='xrr-head'><h4>Data gaps</h4><p>" + c.red + " open or missing, " + c.orange + " to check, " + c.filled + " filled by you. " +
      "Tap a device to find it on the chart and in the table, or a gap to fill it.</p>" +
      "<div class='xrr-tabs' role='group' aria-label='Which gaps'>" +
      [["gaps", "Open or missing"], ["check", "To check"], ["low", "Photos and shops"], ["filled", "Filled"]].map(function (t) {
        return "<button type='button' data-tab='" + t[0] + "' aria-pressed='" + (tab === t[0]) + "'>" + t[1] + "</button>";
      }).join("") + "</div>" +
      "<div class='xrr-find'><input type='search' placeholder='Device or maker' aria-label='Find a device' value='" + esc(q) + "'>" +
      "<select aria-label='Field'><option value=''>Any field</option>" + FIELDS.map(function (f) { return "<option value='" + f.k + "'" + (field === f.k ? " selected" : "") + ">" + esc(f.name) + "</option>"; }).join("") + "</select></div></div>" +
      "<ol class='xrr-list'>" + (list.length ? list.map(function (x) {
        return "<li><button type='button' class='xrr-dev' data-n='" + esc(x.d.n) + "'>" + esc(x.d.n) + "<small>" + esc(x.d.m) + (x.top ? ", " + x.top : "") + "</small></button><div class='xrr-gaps'>" +
          x.gs.map(function (g) {
            var cls = g.filled ? "filled" : g.s;
            return "<button type='button' class='xrr-gap xrr-gap--" + cls + "' data-key='" + esc(g.key) + "'>" + esc(g.f.name) + "<small>" + (g.filled ? "filled" : LABEL[g.s]) + (g.pr ? " " + g.pr : "") + "</small></button>";
          }).join("") + "</div></li>";
      }).join("") : "<li>Nothing here.</li>") + "</ol>" +
      "<div class='xrr-foot'><button type='button' class='xrr-main xrr-word'>Word report</button><button type='button' class='xrr-json'>Data file</button><button type='button' class='xrr-clear'>Clear</button></div>";
    panel.querySelectorAll("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { tab = b.getAttribute("data-tab"); render(); }); });
    var inp = panel.querySelector(".xrr-find input");
    inp.addEventListener("input", function () { q = inp.value.trim().toLowerCase(); var pos = inp.selectionStart; render(); var i2 = panel.querySelector(".xrr-find input"); i2.focus(); i2.setSelectionRange(pos, pos); });
    panel.querySelector(".xrr-find select").addEventListener("change", function (e) { field = e.target.value; render(); });
    panel.querySelectorAll(".xrr-dev").forEach(function (b) { b.addEventListener("click", function () { focus(b.getAttribute("data-n")); }); });
    panel.querySelectorAll(".xrr-gap").forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-key"); focus(k.split("|")[0], true); edit(k); }); });
    panel.querySelector(".xrr-word").addEventListener("click", function (e) {
      var b = e.target;
      if (!Object.keys(state.items).length) { b.textContent = "Nothing filled yet"; return; }
      b.textContent = "Making the report...";
      report().then(function (blob) {
        download(blob, "xr-explorer-review-" + stamp() + ".docx");
        b.textContent = "Downloaded (" + Math.max(1, Math.round(blob.size / 1024)) + " KB). Attach it in Discord";
      }, function () { b.textContent = "Could not make the report"; });
    });
    panel.querySelector(".xrr-json").addEventListener("click", function () {
      download(new Blob([JSON.stringify(exportRows(), null, 1)], { type: "application/json" }), "xr-explorer-review-" + stamp() + ".json");
    });
    panel.querySelector(".xrr-clear").addEventListener("click", function () {
      if (!confirm("Clear everything you filled in on this device? Photos go too.")) return;
      var ids = []; Object.keys(state.items).forEach(function (k) { ids = ids.concat((state.items[k].photos || []).map(function (p) { return p.id; })); });
      delFiles(ids).catch(function () {}); state = { items: {} }; save(); render();
    });
  }
  // outline the table cells of every gap while the panel is open
  function marks() {
    data.forEach(function (d) {
      var tr = X.row(d.n); if (!tr) return;
      var cells = tr.children;
      FIELDS.forEach(function (f) {
        if (!f.col || !cells[f.col]) return;
        var td = cells[f.col]; td.classList.remove("xrr-c--open", "xrr-c--missing", "xrr-c--check", "xrr-c--filled");
        if (!on) return;
        var j = judge(d, f), filled = !!state.items[keyOf(d, f)];
        if (filled) td.classList.add("xrr-c--filled"); else if (GAP[j.s]) td.classList.add("xrr-c--" + j.s);
      });
    });
  }
  var focused = null;
  function focus(n, quiet) {
    if (focused) focused.classList.remove("xrr-focus");
    var tr = X.row(n);
    if (tr && tr.hidden) { X.clear(); tr = X.row(n); }
    X.mark(n);
    if (tr) {
      tr.classList.add("xrr-focus"); focused = tr;
      var box = tr.closest(".xrv-t");
      if (box) box.scrollTop = tr.offsetTop - box.clientHeight / 3;
    }
    if (!quiet) {
      if (window.innerWidth < 600) { mini = true; render(); } // on a phone, step the list aside so the device card shows
      var chart = document.getElementById("xrv");
      if (chart) chart.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () { X.open(n); }, 350);
    }
  }
  btn.addEventListener("click", function () { if (mini) mini = false; else on = !on; render(); });
  document.addEventListener("rv:mode", function (e) { if (e.detail && e.detail.on && !on) { on = true; render(); } });

  // ------------------------------------------------------------ editor for one gap
  var shade = null, ed = null, draft = null;
  function edit(key) {
    var parts = key.split("|"), d = data.filter(function (o) { return o.n === parts[0]; })[0];
    var f = FIELDS.filter(function (o) { return o.k === parts[1]; })[0];
    if (!d || !f) return;
    var j = judge(d, f), had = state.items[key];
    draft = had ? JSON.parse(JSON.stringify(had)) : { key: key, device: d.n, field: f.k, value: "", basis: "", links: "", note: "", photos: [] };
    close();
    shade = document.createElement("div"); shade.className = "xrr-shade"; shade.setAttribute("data-rv-skip", "");
    ed = document.createElement("div"); ed.className = "xrr-ed"; ed.setAttribute("data-rv-skip", ""); ed.setAttribute("role", "dialog"); ed.setAttribute("aria-label", "Fill a gap");
    var now = f.now(d);
    var evs = j.evs.map(function (e) {
      return "<p><b>" + esc(e.id) + " " + esc({ v: "validated", q: "qualified", o: "open", na: "does not apply" }[e.s]) + ":</b> " + esc(e.t) + (e.n ? ". " + esc(e.n) : "") +
        (e.u.length ? " " + e.u.map(function (u) { return "<a href='" + esc(u) + "' target='_blank' rel='noopener'>" + esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48)) + "</a>"; }).join(" ") : "") + "</p>";
    }).join("");
    ed.innerHTML =
      "<h4>" + esc(d.n) + ": " + esc(f.name) + "</h4><p class='xrr-sub'>" + esc(d.m) + ". " + ({ open: "Open: the review found no source yet.", missing: "Missing: nothing on the site yet.", check: "To check: there is a value with a caveat.", ok: "Reviewed and confirmed.", site: "On the site, not reviewed yet.", na: "Does not apply." })[j.s] + "</p>" +
      "<div class='xrr-now'><p><b>On the site now:</b> " + (now ? esc(now) : "nothing") + "</p>" + evs +
      (f.k === "s" || !j.evs.length ? (d.s.length ? "<p><b>Sources:</b> " + d.s.map(function (u) { return "<a href='" + esc(u) + "' target='_blank' rel='noopener'>" + esc(u.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48)) + "</a>"; }).join(" ") + "</p>" : "") : "") + "</div>" +
      "<label class='xrr-l' for='xrr-v'>What it should say</label><input type='text' id='xrr-v' placeholder='" + esc(hint(f)) + "' value='" + esc(draft.value) + "'>" +
      "<label class='xrr-l' for='xrr-b'>Basis or detail</label><input type='text' id='xrr-b' placeholder='Like: with strap, 128 GB, US list price, per eye' value='" + esc(draft.basis) + "'>" +
      "<label class='xrr-l' for='xrr-u'>Links, one per line</label><textarea id='xrr-u' placeholder='Paste the maker page or launch coverage'>" + esc(draft.links) + "</textarea>" +
      "<label class='xrr-l' for='xrr-n'>Note</label><textarea id='xrr-n' placeholder='Anything else, like where on the page the figure is'>" + esc(draft.note) + "</textarea>" +
      "<div class='xrr-photos'></div>" +
      "<div class='xrr-row'><label>Take photo<input type='file' accept='image/*' capture='environment'></label><label>Screenshot or gallery<input type='file' accept='image/*' multiple></label></div>" +
      "<div class='xrr-row'><button type='button' class='xrr-main xrr-save'>Save</button><button type='button' class='xrr-cancel'>Cancel</button>" + (had ? "<button type='button' class='xrr-del'>Delete</button>" : "") + "</div>";
    root.parentNode.appendChild(shade); root.parentNode.appendChild(ed);
    thumbs();
    ed.querySelectorAll("input[type=file]").forEach(function (i) {
      i.addEventListener("change", function () {
        var files = Array.prototype.slice.call(i.files || []); i.value = "";
        Promise.all(files.map(function (file) {
          return shrink(file).then(function (v) { var id = uid(); return putFile(id, v).then(function () { draft.photos.push({ id: id }); }); });
        })).then(thumbs, function () { alert("That photo could not be added."); });
      });
    });
    ed.querySelector(".xrr-save").addEventListener("click", function () {
      read();
      if (!draft.value && !draft.links && !draft.note && !draft.photos.length) { alert("Add a value, a link, a note or a photo first."); return; }
      draft.updated = new Date().toISOString();
      state.items[key] = draft; save(); close(); render();
    });
    ed.querySelector(".xrr-cancel").addEventListener("click", function () {
      var keep = (had && had.photos || []).map(function (p) { return p.id; });
      delFiles(draft.photos.map(function (p) { return p.id; }).filter(function (id) { return keep.indexOf(id) < 0; })).catch(function () {});
      close();
    });
    var del = ed.querySelector(".xrr-del");
    if (del) del.addEventListener("click", function () {
      if (!confirm("Delete what you filled in for this gap?")) return;
      delFiles(draft.photos.map(function (p) { return p.id; }).concat((had.photos || []).map(function (p) { return p.id; }))).catch(function () {});
      delete state.items[key]; save(); close(); render();
    });
    shade.addEventListener("click", function () { ed.querySelector(".xrr-cancel").click(); });
    setTimeout(function () { var v = ed && ed.querySelector("#xrr-v"); if (v && window.innerWidth > 600) v.focus(); }, 50);
  }
  function hint(f) {
    return { y: "Like: 2025, or announced 2025, shipped 2026", p: "Like: 499 US dollars", w: "Like: 515 g", x: "Like: 2064 x 2208", st: "Like: on sale, cancelled, prototype",
      acc: "Like: consumers, enterprise, research, government",
      mk: "Like: Ireland, sold on the maker store", s: "Paste the source below", ph: "Who took it, and its licence" }[f.k] || "";
  }
  function read() {
    if (!ed) return;
    draft.value = ed.querySelector("#xrr-v").value.trim();
    draft.basis = ed.querySelector("#xrr-b").value.trim();
    draft.links = ed.querySelector("#xrr-u").value.trim();
    draft.note = ed.querySelector("#xrr-n").value.trim();
  }
  function thumbs() {
    if (!ed) return;
    read();
    var box = ed.querySelector(".xrr-photos");
    box.innerHTML = draft.photos.map(function (p, i) { return "<div><img alt='Photo " + (i + 1) + "' data-id='" + esc(p.id) + "'><button type='button' data-i='" + i + "' aria-label='Remove photo " + (i + 1) + "'>&times;</button></div>"; }).join("");
    box.querySelectorAll("img").forEach(function (img) {
      getFile(img.getAttribute("data-id")).then(function (f) { if (f) img.src = URL.createObjectURL(new Blob([f.data], { type: f.type })); });
    });
    box.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { draft.photos.splice(+b.getAttribute("data-i"), 1); thumbs(); }); });
  }
  function close() {
    if (ed) ed.remove(); if (shade) shade.remove(); ed = shade = null;
  }

  // ------------------------------------------------------------ export
  function exportRows() {
    return Object.keys(state.items).sort().map(function (k) {
      var it = state.items[k], d = data.filter(function (o) { return o.n === it.device; })[0], f = FIELDS.filter(function (o) { return o.k === it.field; })[0];
      var j = d && f ? judge(d, f) : { s: "", evs: [] };
      return { device: it.device, field: it.field, fieldName: f ? f.name : it.field, state: j.s, evidence: j.evs.map(function (e) { return e.id; }),
        onSite: d && f ? f.now(d) : "", value: it.value, basis: it.basis, links: it.links ? it.links.split(/\s*\n\s*/).filter(Boolean) : [], note: it.note,
        photos: (it.photos || []).length, updated: it.updated };
    });
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    root.appendChild(a); a.click(); root.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }
  function stamp() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }
  // Word report (.docx, built here with no library): one entry per filled gap with its photos,
  // then a table with one JSON line per entry for the site bot to read back in.
  var CRC = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : new Uint8Array(f.data), crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(h.buffer, name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(c.buffer, name);
      offset += 30 + name.length + data.length;
    });
    var size = central.reduce(function (s, x) { return s + x.byteLength; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, size, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [e.buffer]), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  function xml(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function para(text, o) {
    o = o || {};
    var rpr = (o.bold ? "<w:b/>" : "") + (o.size ? "<w:sz w:val='" + o.size + "'/>" : "") + (o.grey ? "<w:color w:val='5B6578'/>" : "") + (o.mono ? "<w:rFonts w:ascii='Consolas' w:hAnsi='Consolas'/>" : "");
    return "<w:p>" + (o.space ? "<w:pPr><w:spacing w:before='" + o.space + "'/></w:pPr>" : "") +
      "<w:r>" + (rpr ? "<w:rPr>" + rpr + "</w:rPr>" : "") + "<w:t xml:space='preserve'>" + xml(text) + "</w:t></w:r></w:p>";
  }
  function picture(rid, n, f) {
    var emu = 914400, w = Math.min(6 * emu, f.w * 9525), h = Math.round(w * f.h / f.w);
    if (h > 7 * emu) { w = Math.round(w * 7 * emu / h); h = 7 * emu; }
    w = Math.round(w);
    return "<w:p><w:r><w:drawing><wp:inline><wp:extent cx='" + w + "' cy='" + h + "'/><wp:docPr id='" + n + "' name='Picture " + n + "'/>" +
      "<a:graphic xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main'><a:graphicData uri='http://schemas.openxmlformats.org/drawingml/2006/picture'>" +
      "<pic:pic xmlns:pic='http://schemas.openxmlformats.org/drawingml/2006/picture'><pic:nvPicPr><pic:cNvPr id='" + n + "' name='image" + n + ".jpeg'/><pic:cNvPicPr/></pic:nvPicPr>" +
      "<pic:blipFill><a:blip r:embed='" + rid + "'/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>" +
      "<pic:spPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='" + w + "' cy='" + h + "'/></a:xfrm><a:prstGeom prst='rect'><a:avLst/></a:prstGeom></pic:spPr></pic:pic>" +
      "</a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>";
  }
  function report() {
    var rows = exportRows(), keys = Object.keys(state.items).sort(), ids = [];
    keys.forEach(function (k) { ids = ids.concat((state.items[k].photos || []).map(function (p) { return p.id; })); });
    return Promise.all(ids.map(function (id) { return getFile(id).catch(function () { return null; }); })).then(function (got) {
      var files = {}, media = [], rels = [], body = [], pic = 0;
      ids.forEach(function (id, i) { files[id] = got[i]; });
      var when = new Date().toLocaleString("en-IE", { dateStyle: "long", timeStyle: "short" });
      body.push(para("XR Device Explorer Gen 2: data review", { bold: true, size: 40 }));
      body.push(para(rows.length + " gap" + (rows.length === 1 ? "" : "s") + " filled, " + when + ". Page: " + location.href.split("#")[0], { grey: true }));
      rows.forEach(function (r, i) {
        var it = state.items[keys[i]];
        body.push(para((i + 1) + ". " + r.device + ": " + r.fieldName, { bold: true, size: 28, space: 360 }));
        body.push(para("Was " + (r.state || "unknown") + (r.evidence.length ? " (" + r.evidence.join(", ") + ")" : "") + ". On the site: " + (r.onSite || "nothing"), { grey: true, size: 18 }));
        if (r.value) body.push(para("Should say: " + r.value, { bold: true }));
        if (r.basis) body.push(para("Basis: " + r.basis));
        r.links.forEach(function (u) { body.push(para("Link: " + u)); });
        if (r.note) body.push(para("Note: " + r.note));
        (it.photos || []).forEach(function (p, k) {
          var f = files[p.id]; if (!f || !f.data) return;
          pic++; var rid = "rId" + (pic + 10);
          media.push({ name: "word/media/image" + pic + ".jpeg", data: f.data });
          rels.push("<Relationship Id='" + rid + "' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/image' Target='media/image" + pic + ".jpeg'/>");
          body.push(para("Photo " + (k + 1) + ":", { grey: true, space: 120 }));
          body.push(picture(rid, pic, f));
        });
      });
      body.push(para("For the site bot: one line per gap", { bold: true, size: 28, space: 480 }));
      body.push(para("XRV-REVIEW v1", { mono: true, size: 16 }));
      rows.forEach(function (r) { body.push(para(JSON.stringify(r), { mono: true, size: 16 })); });
      var ns = "xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main' xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships' " +
        "xmlns:wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'";
      var doc = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><w:document " + ns + "><w:body>" + body.join("") +
        "<w:sectPr><w:pgSz w:w='11906' w:h='16838'/><w:pgMar w:top='1134' w:right='1134' w:bottom='1134' w:left='1134' w:header='709' w:footer='709' w:gutter='0'/></w:sectPr></w:body></w:document>";
      return zip([
        { name: "[Content_Types].xml", data: "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'>" +
          "<Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/><Default Extension='xml' ContentType='application/xml'/>" +
          "<Default Extension='jpeg' ContentType='image/jpeg'/>" +
          "<Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/></Types>" },
        { name: "_rels/.rels", data: "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'>" +
          "<Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='word/document.xml'/></Relationships>" },
        { name: "word/document.xml", data: doc },
        { name: "word/_rels/document.xml.rels", data: "<?xml version='1.0' encoding='UTF-8' standalone='yes'?><Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'>" + rels.join("") + "</Relationships>" }
      ].concat(media));
    });
  }

  window.__xrr = { all: all, gapsOf: gapsOf, open: function () { on = true; render(); }, edit: edit, report: report, rows: exportRows };
  render();
})();
