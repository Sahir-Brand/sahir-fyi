/* Data review for the XR Device Explorer Gen 2, on the test site only. xr-gen2.js loads this file on
   every host except sahir.fyi, so visitors to the live site never see it.
   One simple flow, all inside the device card: tap a device, tap a value or "Edit or add details",
   change or fill in anything, save. Everything stays on this device until Export makes one Word file,
   with a machine readable part at the end that the site bot reads back in. */
(function () {
  "use strict";
  var KEY = "ss-xr-review-v2", OLD = "ss-xr-review-v1", PHOTO_MAX = 1600;
  var X = window.__xrv; if (!X) return;
  var data = X.data, card = X.card, byName = {};
  data.forEach(function (d) { byName[d.n] = d; });

  var ACC = [["c", "Consumers"], ["e", "Enterprise"], ["r", "Research"], ["g", "Government"], ["d", "Developers"], ["m", "Makers"], ["x", "Not for sale"]];
  var BUYER = {}; ACC.forEach(function (a) { BUYER[a[0]] = a[1]; });
  function arr(v) { return Array.isArray(v) ? v.join(" to ") : String(v); }
  // What the card shows now, one text per field. The form starts from these.
  var FIELDS = [
    { k: "y", name: "Year", ev: ["ann", "ship"], like: "2025, or announced 2025, shipped 2026", now: function (d) { return d.yn || (d.y ? String(d.y) : ""); }, gap: function (d) { return d.y == null; } },
    { k: "p", name: "Launch price", ev: ["price"], like: "499 US dollars", now: function (d) { return d.p != null ? "$" + d.p.toLocaleString("en-US") + (d.pn ? " (" + d.pn + ")" : "") : d.pn || ""; }, gap: function (d) { return d.p == null && !d.proto; } },
    { k: "w", name: "Weight", ev: ["weight"], like: "515 g, with strap", now: function (d) { return d.w != null ? arr(d.w) + " g" + (d.wb ? " (" + d.wb + ")" : "") : d.wn || ""; }, gap: function (d) { return d.w == null && !/not worn/.test(d.wn || ""); } },
    { k: "x", name: "Pixels per eye", ev: ["display"], like: "2064 x 2208", now: function (d) { return d.px ? d.px.join(" x ") + (d.mono ? " (one eye)" : "") : d.pxn || ""; }, gap: function (d) { return !d.px && d.g !== "none" && d.g !== "senses"; } },
    { k: "k", name: "Kind of see through glasses", wide: true, only: "optical", like: "Heads up display, wearable screen or spatial AR", now: function (d) { return { h: "Heads up display", w: "Wearable screen", s: "Spatial AR" }[d.k] || ""; }, gap: function (d) { return !d.k; } },
    { k: "acc", name: "Who can get it", tags: true, now: function (d) { return d.acc ? d.acc.to.map(function (k) { return BUYER[k]; }).join(", ") : ""; }, gap: function (d) { return !d.acc; } },
    { k: "accn", name: "How to get it, or its limits", wide: true, like: "Through a sales team, in India only", now: function (d) { return (d.acc && d.acc.n) || ""; } },
    { k: "st", name: "Status", wide: true, ev: ["life", "class"], like: "on sale, cancelled, prototype", now: function (d) { return d.st || ""; } },
    { k: "mk", name: "Countries it is sold in", wide: true, ev: ["market"], like: "Ireland, on the maker's own store", now: function (d) { return d.mk || ""; } },
    { k: "s", name: "Sources, one link per line", wide: true, rows: 3, like: "Paste the maker page or launch coverage", now: function (d) { return d.s.join("\n"); }, gap: function (d) { return !d.s.length; } },
    { k: "note", name: "Anything else", wide: true, rows: 2, like: "A missing detail, a correction, where you found it", now: function () { return ""; } }
  ];
  function openEv(d, f) { return (d.ev || []).filter(function (e) { return (f.ev || []).indexOf(e.f) >= 0 && (e.s === "o" || e.s === "q"); }); }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  // items: device name -> { vals: { field: new text }, photos: [{ id }], updated }. Only what changed is kept.
  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); if (v && v.items) return v; } catch (e) {}
    return fromOld();
  }
  // entries made with the first version of this tool, one per gap, become one entry per device
  function fromOld() {
    var out = { items: {} }, was;
    try { was = JSON.parse(localStorage.getItem(OLD)); } catch (e) {}
    if (!was || !was.items) return out;
    Object.keys(was.items).forEach(function (k) {
      var i = was.items[k], d = byName[i.device]; if (!d) return;
      var it = out.items[i.device] || (out.items[i.device] = { vals: {}, photos: [], updated: i.updated });
      var f = FIELDS.filter(function (o) { return o.k === i.field; })[0], tag = f && f.tags, extra = [];
      if (i.value && f && !tag && i.field !== "s") it.vals[i.field] = i.value + (i.basis ? " (" + i.basis + ")" : "");
      else extra = [i.value, i.basis];
      if (i.links) it.vals.s = (it.vals.s || d.s.join("\n")) + "\n" + i.links;
      extra = extra.concat(i.note).filter(Boolean);
      if (extra.length) it.vals.note = (it.vals.note ? it.vals.note + "\n" : "") + (f ? f.name : i.field) + ": " + extra.join(". ");
      it.photos = it.photos.concat(i.photos || []);
    });
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }
  var state = load();
  function names() { return Object.keys(state.items).sort(); }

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

  // ------------------------------------------------------------ look: the site's own colours, so it follows light and dark
  var css = document.createElement("style");
  css.textContent =
    ".xrr{position:fixed;left:14px;bottom:14px;z-index:998;display:flex;flex-direction:column;align-items:flex-start;gap:8px;max-width:calc(100vw - 28px);font-size:13.5px}" +
    ".xrr-bar{display:flex;gap:6px;padding:6px;border-radius:100px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--shadow)}" +
    ".xrr button{font:inherit;border:1px solid var(--line);border-radius:100px;padding:8px 13px;background:transparent;color:var(--text);cursor:pointer}" +
    ".xrr button.xrr-main,.xrv-card .xrr-f button.xrr-main{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}" +
    ".xrr-list{width:min(320px,calc(100vw - 28px));max-height:45vh;overflow:auto;padding:8px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--shadow)}" +
    ".xrr-list button{display:block;width:100%;text-align:left;border:0;border-radius:6px;padding:8px 4px}.xrr-list .xrr-clear{color:var(--muted);border-top:1px solid var(--line);border-radius:0;margin-top:4px}" +
    ".xrr-edit{margin-top:10px;width:100%;font:inherit;font-size:13.5px;padding:9px;border-radius:8px;border:1px solid var(--accent);background:var(--accent-wash);color:var(--text);cursor:pointer}" +
    ".xrv-card:not(.is-pinned) .xrr-edit{display:none}" +
    ".xrv-card.is-pinned .xrv-card__stats div{cursor:pointer}" +
    ".xrr-mine{margin:10px 0 0;padding:7px 9px;border-left:3px solid var(--accent);background:var(--accent-wash);font-size:12.5px;color:var(--text-2)}.xrr-mine p{margin:2px 0 0;white-space:pre-line;overflow-wrap:anywhere}" +
    ".xrv-card.is-pinned{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:auto}" +
    ".xrv-card.xrr-on{width:360px}.xrv-card.xrr-on.is-sheet{width:auto}" +
    ".xrr-f{display:grid;grid-template-columns:1fr 1fr;gap:9px 10px;margin:0}.xrr-f h4{grid-column:1/-1;margin:0;font-size:15px}" +
    ".xrr-f>div{min-width:0}.xrr-f .xrr-w{grid-column:1/-1}" +
    ".xrr-f label,.xrr-f .xrr-l{display:block;font-size:12px;color:var(--text-2);margin-bottom:3px}.xrr-f label em,.xrr-f .xrr-l em{font-style:normal;color:#c2410c}:root[data-theme=dark] .xrr-f em{color:#fdba74}" +
    ".xrr-f input[type=text],.xrr-f textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;line-height:1.35;padding:7px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text)}.xrr-f textarea{resize:vertical;overflow-wrap:anywhere}" +
    "@media (min-width:600px){.xrr-f input[type=text],.xrr-f textarea{font-size:13.5px}}" +
    ".xrr-f .is-new{border-color:var(--accent)!important;box-shadow:0 0 0 1px var(--accent)}" +
    ".xrr-f small{display:block;margin-top:3px;font-size:11.5px;color:var(--muted)}" +
    ".xrr-tags{display:flex;flex-wrap:wrap;gap:6px}.xrr-tags button,.xrr-f .xrr-row>*{font:inherit;font-size:13px;padding:7px 11px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--text);cursor:pointer;margin:0}" +
    ".xrr-tags button[aria-pressed=true]{background:var(--accent-wash);border-color:var(--accent);font-weight:600}" +
    ".xrr-f .xrr-row{display:flex;flex-wrap:wrap;gap:8px;grid-column:1/-1}.xrr-f .xrr-row input{display:none}.xrr-f .xrr-end{position:sticky;bottom:-12px;margin:0 -14px -12px;padding:10px 14px 12px;background:var(--surface);border-top:1px solid var(--line)}.xrr-f .xrr-end .xrr-main{flex:1;background:var(--accent)}" +
    ".xrr-photos{display:flex;flex-wrap:wrap;gap:6px;grid-column:1/-1}.xrr-photos:empty{display:none}.xrr-photos div{position:relative}.xrr-photos img{width:64px;height:64px;object-fit:cover;border-radius:8px;display:block}" +
    ".xrr-photos button{position:absolute;top:2px;right:2px;width:24px;height:24px;border:0;border-radius:50%;background:#0D1526;color:#fff;padding:0;cursor:pointer}" +
    "body:has(.xrv-card.is-pinned.is-sheet:not([hidden])) :is(.rv-bar,.xrr),body:has(.xrv-card.xrr-on) :is(.rv-bar,.xrr){display:none}" + // nothing sits on top of an open card
    ".xrv-t tbody tr{cursor:pointer}.xrv-t tr.xrr-has td:first-child{box-shadow:inset 3px 0 0 var(--accent)}";
  document.head.appendChild(css);

  // ------------------------------------------------------------ the bar: how many devices are edited, and Export
  var root = document.createElement("div"); root.className = "xrr"; root.setAttribute("data-rv-skip", "");
  document.body.appendChild(root);
  card.setAttribute("data-rv-skip", "");
  var listOpen = false, said = "";
  function bar() {
    var ns = names(); if (!ns.length) listOpen = false;
    data.forEach(function (d) { var tr = X.row(d.n); if (tr) tr.classList.toggle("xrr-has", !!state.items[d.n]); });
    root.hidden = !ns.length; root.innerHTML = "";
    if (!ns.length) return;
    root.innerHTML = (listOpen ? "<div class='xrr-list'>" + ns.map(function (n) { return "<button type='button' data-n='" + esc(n) + "'>" + esc(n) + "</button>"; }).join("") +
      "<button type='button' class='xrr-clear'>Clear all edits</button></div>" : "") +
      "<div class='xrr-bar'><button type='button' class='xrr-count' aria-expanded='" + listOpen + "'>" + ns.length + (ns.length === 1 ? " device" : " devices") + " edited</button>" +
      "<button type='button' class='xrr-main xrr-word'>" + (said || "Export Word file") + "</button></div>";
    root.querySelector(".xrr-count").addEventListener("click", function () { listOpen = !listOpen; bar(); });
    root.querySelectorAll("[data-n]").forEach(function (b) { b.addEventListener("click", function () { listOpen = false; bar(); openCard(b.getAttribute("data-n")); }); });
    var clear = root.querySelector(".xrr-clear");
    if (clear) clear.addEventListener("click", function () {
      if (!confirm("Clear every edit saved on this device? Photos go too.")) return;
      var ids = []; names().forEach(function (n) { ids = ids.concat(state.items[n].photos.map(function (p) { return p.id; })); });
      delFiles(ids).catch(function () {}); state = { items: {} }; save(); bar();
    });
    root.querySelector(".xrr-word").addEventListener("click", function () {
      said = "Making the file..."; bar();
      report().then(function (blob) { download(blob, "xr-explorer-review-" + stamp() + ".docx"); said = "Exported. Attach it in Discord"; bar(); }, function () { said = "Could not make the file"; bar(); })
        .then(function () { setTimeout(function () { said = ""; bar(); }, 6000); });
    });
  }
  root.addEventListener("click", function (e) { e.stopPropagation(); });
  card.addEventListener("click", function (e) { e.stopPropagation(); }); // taps inside the card never close it
  function openCard(n) { if (!X.hold) X.open(n); }
  // the table opens the same card
  data.forEach(function (d) {
    var tr = X.row(d.n);
    if (tr) tr.addEventListener("click", function (e) { if (e.target.closest("a")) return; e.stopPropagation(); openCard(d.n); });
  });

  // ------------------------------------------------------------ the card: an edit button, and the edits already saved
  X.onCard = function (d) {
    var it = state.items[d.n], hl = card.querySelector(".xrv-card__hl");
    var h = "";
    if (it) h += "<div class='xrr-mine'><b>Your edits</b>" + changes(d.n).map(function (c) { return "<p>" + esc(c.name) + ": " + esc(c.to || "emptied") + "</p>"; }).join("") +
      (it.photos.length ? "<p>" + it.photos.length + (it.photos.length === 1 ? " photo" : " photos") + "</p>" : "") + "</div>";
    h += "<button type='button' class='xrr-edit'>" + (it ? "Change your edits" : "Edit or add details") + "</button>";
    hl.insertAdjacentHTML("beforebegin", h);
    card.querySelector(".xrr-edit").addEventListener("click", function () { form(d); });
    card.querySelectorAll(".xrv-card__stats > div").forEach(function (b, i) { b.addEventListener("click", function () { if (card.classList.contains("is-pinned")) form(d, ["y", "p", "w", "x"][i]); }); });
    var acc = card.querySelector(".xrv-card__acc");
    if (acc) acc.addEventListener("click", function (e) { if (!e.target.closest("a") && card.classList.contains("is-pinned")) form(d, "acc"); });
  };

  function form(d, at) {
    var it = state.items[d.n] || { vals: {}, photos: [] }, pics = it.photos.slice(), added = [], gone = [];
    X.hold = true; card.classList.add("xrr-on");
    function val(f) { return f.k in it.vals ? it.vals[f.k] : f.now(d); }
    card.innerHTML = "<form class='xrr-f' autocomplete='off'><h4>" + esc(d.n) + "</h4>" + FIELDS.filter(function (f) { return !f.only || f.only === d.g; }).map(function (f) {
      var ev = openEv(d, f), id = "xrr-" + f.k, flag = f.gap && f.gap(d) ? " <em>missing</em>" : ev.length ? " <em>to check</em>" : "";
      var help = ev.length ? "<small>" + esc(ev[0].t + (ev[0].n ? ". " + ev[0].n : "")) + "</small>" : "";
      if (f.tags) return "<div class='xrr-w'><span class='xrr-l'>" + f.name + flag + "</span><div class='xrr-tags' role='group' aria-label='" + f.name + "'>" + ACC.map(function (a) {
        return "<button type='button' data-acc='" + a[0] + "' aria-pressed='" + (val(f).split(", ").indexOf(a[1]) >= 0) + "'>" + a[1] + "</button>"; }).join("") + "</div></div>";
      return "<div" + (f.wide ? " class='xrr-w'" : "") + "><label for='" + id + "'>" + f.name + flag + "</label>" +
        (f.rows ? "<textarea id='" + id + "' rows='" + f.rows + "' placeholder='" + esc(f.like).replace(/'/g, "&#39;") + "'>" + esc(val(f)) + "</textarea>"
          : "<input type='text' id='" + id + "' placeholder='" + esc(f.like).replace(/'/g, "&#39;") + "'>") + help + "</div>";
    }).join("") + "<div class='xrr-photos'></div><div class='xrr-row'><label>Add a photo or screenshot<input type='file' accept='image/*' multiple></label></div>" +
      "<div class='xrr-row xrr-end'><button type='submit' class='xrr-main'>Save</button><button type='button' class='xrr-cancel'>Cancel</button>" +
      (state.items[d.n] ? "<button type='button' class='xrr-undo'>Undo my edits</button>" : "") + "</div></form>";
    FIELDS.forEach(function (f) { var i = card.querySelector("#xrr-" + f.k); if (i && !f.rows) i.value = val(f); });
    function now(f) {
      if (f.tags) return Array.prototype.filter.call(card.querySelectorAll("[data-acc]"), function (b) { return b.getAttribute("aria-pressed") === "true"; }).map(function (b) { return BUYER[b.getAttribute("data-acc")]; }).join(", ");
      return card.querySelector("#xrr-" + f.k).value.trim();
    }
    function tint() { FIELDS.forEach(function (f) { var i = card.querySelector("#xrr-" + f.k); if (i) i.classList.toggle("is-new", now(f) !== f.now(d)); }); }
    card.querySelectorAll("[data-acc]").forEach(function (b) { b.addEventListener("click", function () { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); }); });
    card.querySelector("form").addEventListener("input", tint); tint();
    function thumbs() {
      var box = card.querySelector(".xrr-photos"); if (!box) return;
      box.innerHTML = pics.map(function (p, i) { return "<div><img alt='Photo " + (i + 1) + "' data-id='" + esc(p.id) + "'><button type='button' data-i='" + i + "' aria-label='Remove photo " + (i + 1) + "'>&times;</button></div>"; }).join("");
      box.querySelectorAll("img").forEach(function (img) { getFile(img.getAttribute("data-id")).then(function (f) { if (f) img.src = URL.createObjectURL(new Blob([f.data], { type: f.type })); }, function () {}); });
      box.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { gone.push(pics.splice(+b.getAttribute("data-i"), 1)[0].id); thumbs(); }); });
    }
    thumbs();
    card.querySelector("input[type=file]").addEventListener("change", function (e) {
      var files = Array.prototype.slice.call(e.target.files || []); e.target.value = "";
      Promise.all(files.map(function (file) { return shrink(file).then(function (v) { var id = uid(); return putFile(id, v).then(function () { added.push(id); pics.push({ id: id }); }); }); }))
        .then(thumbs, function () { thumbs(); alert("That photo could not be added."); });
    });
    function done() { X.hold = false; card.classList.remove("xrr-on"); bar(); X.open(d.n); }
    card.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var vals = {}; FIELDS.forEach(function (f) { if (f.only && f.only !== d.g) return; var v = now(f); if (v !== f.now(d)) vals[f.k] = v; });
      var before = state.items[d.n];
      if (Object.keys(vals).length || pics.length) state.items[d.n] = { vals: vals, photos: pics, updated: new Date().toISOString() }; else delete state.items[d.n];
      if (!save()) { if (before) state.items[d.n] = before; else delete state.items[d.n]; alert("This browser could not save the edit."); return; }
      delFiles(gone).catch(function () {}); done();
    });
    card.querySelector(".xrr-cancel").addEventListener("click", function () { delFiles(added).catch(function () {}); done(); });
    var undo = card.querySelector(".xrr-undo");
    if (undo) undo.addEventListener("click", function () {
      if (!confirm("Remove your edits for this device?")) return;
      delFiles(added.concat(it.photos.map(function (p) { return p.id; }))).catch(function () {});
      delete state.items[d.n]; save(); done();
    });
    X.place(); card.scrollTop = 0;
    var go = at && (card.querySelector("#xrr-" + at) || card.querySelector("[data-acc]"));
    if (go) { go.focus({ preventScroll: true }); card.scrollTop = Math.max(0, go.getBoundingClientRect().top - card.getBoundingClientRect().top - 60); }
  }

  // ------------------------------------------------------------ export
  function changes(n) {
    var d = byName[n], it = state.items[n]; if (!d || !it) return [];
    return FIELDS.filter(function (f) { return f.k in it.vals; }).map(function (f) { return { field: f.k, name: f.name, from: f.now(d), to: it.vals[f.k] }; });
  }
  function exportRows() {
    return names().map(function (n) { return { device: n, changes: changes(n).map(function (c) { return { field: c.field, from: c.from, to: c.to }; }), photos: state.items[n].photos.length, updated: state.items[n].updated }; });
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
  // Word file (.docx, built here with no library): one part per device with its changes and photos,
  // then one JSON line per device for the site bot to read back in.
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
    var who = names(), ids = [];
    who.forEach(function (n) { ids = ids.concat(state.items[n].photos.map(function (p) { return p.id; })); });
    return Promise.all(ids.map(function (id) { return getFile(id).catch(function () { return null; }); })).then(function (got) {
      var files = {}, media = [], rels = [], body = [], pic = 0;
      ids.forEach(function (id, i) { files[id] = got[i]; });
      var when = new Date().toLocaleString("en-IE", { dateStyle: "long", timeStyle: "short" });
      body.push(para("XR Device Explorer Gen 2: data review", { bold: true, size: 40 }));
      body.push(para(who.length + (who.length === 1 ? " device" : " devices") + " edited, " + when + ". Page: " + location.href.split("#")[0], { grey: true }));
      who.forEach(function (n, i) {
        body.push(para((i + 1) + ". " + n, { bold: true, size: 28, space: 360 }));
        changes(n).forEach(function (c) {
          body.push(para(c.name, { bold: true, space: 120 }));
          if (c.field !== "note") body.push(para("On the site: " + (c.from.replace(/\n/g, ", ") || "nothing"), { grey: true, size: 18 }));
          (c.to || "Remove what is there").split("\n").forEach(function (t) { if (t.trim()) body.push(para(t.trim())); });
        });
        state.items[n].photos.forEach(function (p, k) {
          var f = files[p.id]; if (!f || !f.data) return;
          pic++; var rid = "rId" + (pic + 10);
          media.push({ name: "word/media/image" + pic + ".jpeg", data: f.data });
          rels.push("<Relationship Id='" + rid + "' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/image' Target='media/image" + pic + ".jpeg'/>");
          body.push(para("Photo " + (k + 1) + ":", { grey: true, space: 120 }));
          body.push(picture(rid, pic, f));
        });
      });
      body.push(para("For the site bot: one line per device", { bold: true, size: 28, space: 480 }));
      body.push(para("XRV-REVIEW v2", { mono: true, size: 16 }));
      exportRows().forEach(function (r) { body.push(para(JSON.stringify(r), { mono: true, size: 16 })); });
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

  window.__xrr = { rows: exportRows, report: report };
  bar();
})();
