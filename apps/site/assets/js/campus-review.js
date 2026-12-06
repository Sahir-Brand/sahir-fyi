/* Map review for the campus page on the test site. site-build.mjs loads this file on every host
   except sahir.fyi, so visitors to the live site never see it.
   Tap Review map, tap a spot on the map, then write what is wrong there. Each note keeps where it
   was made (building, floor, inside or outside, the exact point and the view). Notes stay on this
   device until Send to bot copies them all, ready to paste in Discord. */
(function () {
  "use strict";
  var KEY = "ss-campus-review-v1";
  var TYPES = ["Wall should be open", "Should be glass", "Missing", "Wrong shape or place", "Door or way in", "Other"];
  var build = (document.querySelector('script[src*="/campus/assets/"]') || {}).src || "";
  build = (build.match(/index-([\w-]+)\.js/) || [])[1] || "unknown";

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { notes: [] }; } catch (e) { return { notes: [] }; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  var placing = false, open = false, draft = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function api() { return window.__campus && window.__campus.ready && window.__campus.review; }

  var css = document.createElement("style");
  css.textContent =
    ".cr-bar{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:60;display:flex;gap:8px;font:600 14px/1.2 system-ui,sans-serif}" +
    ".cr-btn{border:0;border-radius:999px;padding:10px 16px;background:#0D1526;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;font:inherit}" +
    ".cr-btn--on{background:#F2C14E;color:#0D1526}.cr-btn--ghost{background:#fff;color:#0D1526}" +
    ".cr-catch{position:fixed;inset:0;z-index:55;cursor:crosshair;background:rgba(242,193,78,.06)}" +
    ".cr-hint{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:60;background:#0D1526;color:#fff;border-radius:10px;padding:8px 12px;font:500 13px system-ui,sans-serif;pointer-events:none}" +
    ".cr-pin{position:fixed;z-index:50;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#F2C14E;color:#0D1526;border:2px solid #0D1526;font:700 12px/20px system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.3)}" +
    ".cr-pin--draft{background:#1F4FD8;color:#fff}" +
    ".cr-card{position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:61;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 80px);overflow:auto;background:#fff;color:#0D1526;border-radius:14px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font:400 13px/1.4 system-ui,sans-serif}" +
    ".cr-card h4{margin:0 0 4px;font-size:15px}.cr-card p{margin:0 0 8px;color:#5B6578}" +
    ".cr-types{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.cr-types button{border:1px solid #D9DFEA;background:#F4F6FA;border-radius:999px;padding:6px 10px;font:600 12px system-ui,sans-serif;cursor:pointer;color:#0D1526}" +
    ".cr-types button[aria-pressed=true]{background:#0D1526;color:#fff;border-color:#0D1526}" +
    ".cr-card textarea{width:100%;min-height:70px;box-sizing:border-box;border:1px solid #D9DFEA;border-radius:8px;padding:8px;font:13px system-ui,sans-serif;margin:0 0 8px}" +
    ".cr-row{display:flex;gap:8px;flex-wrap:wrap}.cr-row button{flex:1;border:0;border-radius:8px;padding:10px;font:600 13px system-ui,sans-serif;cursor:pointer;background:#E8EEF8;color:#0D1526}" +
    ".cr-row .cr-main{background:#1F4FD8;color:#fff}" +
    ".cr-list{margin:0 0 10px;padding-left:20px}.cr-list li{margin-bottom:8px}.cr-list small{color:#5B6578;display:block}" +
    ".cr-list button{border:0;background:none;color:#B3261E;font:600 12px system-ui,sans-serif;cursor:pointer;padding:0;margin-left:6px}" +
    ".cr-out{width:100%;min-height:100px;margin-top:8px}";
  document.head.appendChild(css);

  var bar = document.createElement("div"); bar.className = "cr-bar";
  var mark = document.createElement("button"); mark.type = "button"; mark.className = "cr-btn";
  var list = document.createElement("button"); list.type = "button"; list.className = "cr-btn cr-btn--ghost";
  bar.appendChild(mark); bar.appendChild(list);
  var catcher = document.createElement("div"); catcher.className = "cr-catch"; catcher.hidden = true;
  var hint = document.createElement("div"); hint.className = "cr-hint"; hint.hidden = true;
  hint.textContent = "Tap the spot you want to note. Tap Review map again to cancel.";
  var card = document.createElement("div"); card.className = "cr-card"; card.hidden = true;
  var pins = document.createElement("div");
  document.body.appendChild(pins); document.body.appendChild(catcher); document.body.appendChild(hint); document.body.appendChild(card); document.body.appendChild(bar);

  function renderBar() {
    mark.textContent = placing ? "Cancel" : "Review map";
    mark.classList.toggle("cr-btn--on", placing);
    list.textContent = "Notes (" + state.notes.length + ")";
    catcher.hidden = !placing; hint.hidden = !placing;
  }

  function whereText(n) {
    var w = n.where || {}, bits = [];
    if (n.point && n.point.building) bits.push(n.point.building);
    else if (w.building) bits.push(w.building);
    if (w.floor) bits.push(w.floor);
    bits.push(w.mode === "inside" ? "inside" + (w.place ? ", " + w.place : "") : w.mode === "map" ? "map view" : "outside, on the walk" + (w.place ? " (" + w.place + ")" : ""));
    return bits.join(", ");
  }

  function message() {
    var lines = ["Campus map review: " + state.notes.length + " note" + (state.notes.length === 1 ? "" : "s") + " (build " + build + ")", ""];
    state.notes.forEach(function (n, i) {
      var p = n.point || {}, c = (n.where || {}).camera || {};
      lines.push((i + 1) + ") [" + n.type + "] " + n.text);
      lines.push("Where: " + whereText(n));
      lines.push("Point: x " + p.x + ", y " + p.y + ", z " + p.z + (p.part ? " (" + p.part + ")" : ""));
      lines.push("Seen from: x " + c.x + ", y " + c.y + ", z " + c.z + ", facing " + c.yaw + " degrees, pitch " + c.pitch);
      lines.push("");
    });
    return lines.join("\n");
  }

  function copy(text, done) {
    var finished = false;
    function once() { if (!finished) { finished = true; done(); } }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); once();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(once, fallback);
      setTimeout(function () { if (!finished) fallback(); }, 1500);
    } else fallback();
  }

  // A text file of every note, for when the list is too long for one Discord message.
  function download(text, name) {
    var url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function stamp() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }

  function showDraft() {
    open = true;
    card.hidden = false;
    card.innerHTML =
      "<h4>New note</h4><p>" + esc(whereText(draft)) + "</p>" +
      "<div class='cr-types'>" + TYPES.map(function (t) { return "<button type='button' aria-pressed='" + (draft.type === t) + "'>" + esc(t) + "</button>"; }).join("") + "</div>" +
      "<textarea placeholder='What is wrong here, and what should it be?'></textarea>" +
      "<div class='cr-row'><button type='button' class='cr-main'>Save note</button><button type='button' class='cr-cancel'>Cancel</button></div>";
    var ta = card.querySelector("textarea");
    Array.prototype.forEach.call(card.querySelectorAll(".cr-types button"), function (b) {
      b.addEventListener("click", function () {
        draft.type = b.textContent;
        Array.prototype.forEach.call(card.querySelectorAll(".cr-types button"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    card.querySelector(".cr-main").addEventListener("click", function () {
      draft.text = ta.value.trim();
      if (!draft.text && draft.type === "Other") { ta.focus(); return; }
      state.notes.push(draft); save(); draft = null; closeCard(); renderBar();
    });
    card.querySelector(".cr-cancel").addEventListener("click", function () { draft = null; closeCard(); });
    setTimeout(function () { ta.focus(); }, 50);
  }

  function showList() {
    open = true;
    card.hidden = false;
    var n = state.notes.length;
    card.innerHTML =
      "<h4>Map notes</h4><p>These stay on this device until you send them.</p>" +
      (n ? "<ol class='cr-list'>" + state.notes.map(function (x, i) {
        return "<li><b>" + esc(x.type) + "</b>: " + esc(x.text || "(no text)") + "<button type='button' data-i='" + i + "' aria-label='Delete note " + (i + 1) + "'>Delete</button><small>" + esc(whereText(x)) + "</small></li>";
      }).join("") + "</ol>" : "<p>No notes yet. Tap Review map, then a spot on the map.</p>") +
      "<div class='cr-row'><button type='button' class='cr-main'>Send to bot</button><button type='button' class='cr-file'>Download .txt</button></div>" +
      "<div class='cr-row' style='margin-top:8px'><button type='button' class='cr-clear'>Clear all</button><button type='button' class='cr-cancel'>Close</button></div>";
    Array.prototype.forEach.call(card.querySelectorAll(".cr-list button"), function (b) {
      b.addEventListener("click", function () { state.notes.splice(+b.getAttribute("data-i"), 1); save(); renderBar(); showList(); });
    });
    card.querySelector(".cr-main").addEventListener("click", function (e) {
      if (!state.notes.length) { e.target.textContent = "Nothing to send"; return; }
      var text = message();
      copy(text, function () {
        e.target.textContent = "Copied. Paste it in Discord";
        var box = card.querySelector(".cr-out") || document.createElement("textarea");
        box.className = "cr-out"; box.readOnly = true; box.value = text;
        card.appendChild(box);
      });
    });
    card.querySelector(".cr-file").addEventListener("click", function (e) {
      if (!state.notes.length) { e.target.textContent = "Nothing to download"; return; }
      download(message(), "campus-review-" + stamp() + ".txt");
      e.target.textContent = "Downloaded. Attach it in Discord";
    });
    card.querySelector(".cr-clear").addEventListener("click", function () {
      if (!confirm("Clear all map notes on this device?")) return;
      state.notes = []; save(); renderBar(); showList();
    });
    card.querySelector(".cr-cancel").addEventListener("click", closeCard);
  }

  function closeCard() { open = false; card.hidden = true; card.innerHTML = ""; }

  mark.addEventListener("click", function () {
    if (!api()) { mark.textContent = "Map still loading"; setTimeout(renderBar, 1200); return; }
    closeCard(); placing = !placing; renderBar();
  });
  list.addEventListener("click", function () { placing = false; renderBar(); if (open) closeCard(); else showList(); });

  catcher.addEventListener("click", function (e) {
    var a = api(); if (!a) return;
    var hit = a.probe(e.clientX, e.clientY);
    placing = false; renderBar();
    if (!hit) { hint.hidden = false; hint.textContent = "Nothing there to note. Try again on a building or the ground."; setTimeout(function () { hint.hidden = true; }, 2200); return; }
    draft = { type: "Other", text: "", point: hit, where: a.where(), at: new Date().toISOString() };
    showDraft();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && (placing || open)) { placing = false; draft = null; closeCard(); renderBar(); }
  });

  // numbered pins that stay on their spots as the view moves
  function drawPins() {
    var a = api(), all = state.notes.concat(draft ? [draft] : []);
    while (pins.children.length < all.length) { var d = document.createElement("div"); d.className = "cr-pin"; pins.appendChild(d); }
    while (pins.children.length > all.length) pins.removeChild(pins.lastChild);
    all.forEach(function (n, i) {
      var el = pins.children[i], s = a && n.point ? a.project(n.point.x, n.point.y, n.point.z) : null;
      el.hidden = !s || !s.front;
      el.classList.toggle("cr-pin--draft", n === draft);
      if (s) { el.style.left = s.x + "px"; el.style.top = s.y + "px"; }
      el.textContent = n === draft ? "+" : String(i + 1);
    });
    requestAnimationFrame(drawPins);
  }
  renderBar();
  requestAnimationFrame(drawPins);
})();
