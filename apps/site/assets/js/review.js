/* Review mode for the test site. main.js loads this file on every host except sahir.fyi,
   so visitors to the live site never see it.
   Tap Review, then tap any text to change it. Changes are kept on this device only and can be
   sent to the site bot in one message with Send to bot. Nothing here writes to the site itself. */
(function () {
  "use strict";
  var KEY = "ss-review-v1";
  var EDITABLE = "h1,h2,h3,h4,h5,h6,p,li,figcaption,blockquote,td,th,dt,dd,summary,.tag,.btn,.eyebrow,.row__v,.row__k,.news-item__title";
  var page = location.pathname.replace(/^\//, "") || "index.html";
  var on = false;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { edits: [], note: "" }; }
    catch (e) { return { edits: [], note: "" }; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var state = load();

  function clean(t) { return String(t || "").replace(/\s+/g, " ").trim(); }

  // A path such as main>section:nth-of-type(2)>div>p:nth-of-type(3), used to find the element again.
  function pathOf(el) {
    var parts = [];
    while (el && el.nodeType === 1 && el !== document.body) {
      if (el.id) { parts.unshift("#" + el.id); break; }
      var i = 1, sib = el;
      while ((sib = sib.previousElementSibling)) if (sib.tagName === el.tagName) i++;
      parts.unshift(el.tagName.toLowerCase() + ":nth-of-type(" + i + ")");
      el = el.parentElement;
    }
    return parts.join(">");
  }
  function find(path) { try { return document.querySelector(path); } catch (e) { return null; } }

  function record(el) {
    var after = clean(el.innerText);
    var path = el.getAttribute("data-review-path");
    var before = el.getAttribute("data-review-before");
    var list = state.edits, idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].page === page && list[i].path === path) idx = i;
    if (after === before) {
      if (idx > -1) list.splice(idx, 1);
      el.classList.remove("rv-changed");
    } else {
      var item = { page: page, path: path, before: before, after: after, html: el.innerHTML };
      if (idx > -1) list[idx] = item; else list.push(item);
      el.classList.add("rv-changed");
    }
    save(state);
    render();
  }

  function startEdit(el) {
    if (!el.hasAttribute("data-review-path")) {
      el.setAttribute("data-review-path", pathOf(el));
      el.setAttribute("data-review-before", clean(el.innerText));
    }
    el.setAttribute("contenteditable", "true");
    el.focus();
    el.addEventListener("keydown", function (k) {
      if (k.key === "Enter" && !k.shiftKey) { k.preventDefault(); el.blur(); }
      if (k.key === "Escape") { el.innerText = el.getAttribute("data-review-before"); el.blur(); }
    });
    el.addEventListener("blur", function handler() {
      el.removeEventListener("blur", handler);
      el.removeAttribute("contenteditable");
      record(el);
    });
  }

  // Put earlier edits back on this page, so the changes are visible after a reload.
  function reapply() {
    state.edits.forEach(function (e) {
      if (e.page !== page) return;
      var el = find(e.path);
      if (!el) return;
      el.setAttribute("data-review-path", e.path);
      el.setAttribute("data-review-before", e.before);
      el.innerHTML = e.html;
      el.classList.add("rv-changed");
    });
  }

  function message() {
    var lines = ["Site review: " + state.edits.length + " change" + (state.edits.length === 1 ? "" : "s"), ""];
    state.edits.forEach(function (e, i) {
      lines.push((i + 1) + ") " + e.page);
      lines.push("Before: " + e.before);
      lines.push("After: " + e.after);
      lines.push("Where: " + e.path);
      lines.push("");
    });
    if (clean(state.note)) { lines.push("Notes: " + clean(state.note)); }
    return lines.join("\n");
  }

  function copy(text, done) {
    var finished = false;
    function once() { if (!finished) { finished = true; done(); } }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(once, function () { fallback(text, once); });
      setTimeout(function () { if (!finished) fallback(text, once); }, 1500);
    } else fallback(text, once);
  }
  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta); done();
  }

  // A text file of every change, for when the list is too long for one Discord message.
  function download(text, name) {
    var url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url; a.download = name; a.style.display = "none";
    bar.appendChild(a); a.click(); bar.removeChild(a); // inside the bar, so review mode does not cancel the click
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function stamp() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  }

  // ---------- UI ----------
  var css = document.createElement("style");
  css.textContent =
    ".rv-bar{position:fixed;right:14px;bottom:14px;z-index:9999;font:600 14px/1.2 system-ui,sans-serif;display:flex;flex-direction:column;align-items:flex-end;gap:8px}" +
    ".rv-btn{border:0;border-radius:999px;padding:11px 16px;background:#0D1526;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;font:inherit}" +
    ".rv-btn--on{background:#F2C14E;color:#0D1526}" +
    ".rv-panel{width:min(340px,calc(100vw - 28px));max-height:42vh;overflow:auto;background:#fff;color:#0D1526;border-radius:14px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-weight:400}" +
    ".rv-panel h4{margin:0 0 6px;font-size:15px}.rv-panel p{margin:0 0 10px;font-size:13px;color:#5B6578}" +
    ".rv-panel ol{margin:0 0 10px;padding-left:18px;font-size:13px}.rv-panel li{margin-bottom:6px}" +
    ".rv-panel textarea{width:100%;min-height:60px;box-sizing:border-box;border:1px solid #D9DFEA;border-radius:8px;padding:8px;font:13px system-ui,sans-serif;margin-bottom:10px}" +
    ".rv-row{display:flex;gap:8px;flex-wrap:wrap}.rv-row button{flex:1;border:0;border-radius:8px;padding:10px;font:600 13px system-ui,sans-serif;cursor:pointer;background:#E8EEF8;color:#0D1526}" +
    ".rv-row .rv-send{background:#1F4FD8;color:#fff}.rv-out{margin:10px 0 0;min-height:90px}" +
    "body.rv-on " + EDITABLE.split(",").join(":hover,body.rv-on ") + ":hover{outline:2px dashed #7AA2FF;outline-offset:2px;cursor:text}" +
    ".rv-changed{outline:2px solid #F2C14E !important;outline-offset:2px;background:rgba(242,193,78,.12)}" +
    "[contenteditable=true]{outline:2px solid #1F4FD8 !important;outline-offset:2px}";
  document.head.appendChild(css);

  var bar = document.createElement("div"); bar.className = "rv-bar";
  var panel = document.createElement("div"); panel.className = "rv-panel"; panel.hidden = true;
  var toggle = document.createElement("button"); toggle.className = "rv-btn"; toggle.type = "button";
  bar.appendChild(panel); bar.appendChild(toggle);
  document.body.appendChild(bar);

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function short(s) { s = String(s); return s.length > 70 ? s.slice(0, 67) + "..." : s; }

  function render() {
    var n = state.edits.length;
    toggle.textContent = on ? "Done (" + n + ")" : "Review" + (n ? " (" + n + ")" : "");
    toggle.classList.toggle("rv-btn--on", on);
    document.body.classList.toggle("rv-on", on);
    document.dispatchEvent(new CustomEvent("rv:mode", { detail: { on: on } })); // page tools, like the explorer's data review, can follow it
    panel.hidden = !on;
    if (!on) return;
    panel.innerHTML =
      "<h4>Review mode</h4><p>Tap any text to change it. Your changes stay on this phone until you send them.</p>" +
      (n ? "<ol>" + state.edits.map(function (e) { return "<li><b>" + esc(e.page) + "</b>: " + esc(short(e.after)) + "</li>"; }).join("") + "</ol>" : "<p>No changes yet.</p>") +
      "<textarea placeholder='Anything else for the bot? (optional)'>" + esc(state.note || "") + "</textarea>" +
      "<div class='rv-row'><button type='button' class='rv-send'>Send to bot</button><button type='button' class='rv-file'>Download .txt</button></div>" +
      "<div class='rv-row' style='margin-top:8px'><button type='button' class='rv-clear'>Clear all</button></div>";
    panel.querySelector("textarea").addEventListener("input", function (e) { state.note = e.target.value; save(state); });
    panel.querySelector(".rv-send").addEventListener("click", function (e) {
      var btn = e.target, text = message();
      if (!state.edits.length && !clean(state.note)) { btn.textContent = "Nothing to send"; return; }
      copy(text, function () {
        btn.textContent = "Copied. Paste it in Discord";
        var box = panel.querySelector(".rv-out") || document.createElement("textarea");
        box.className = "rv-out"; box.readOnly = true; box.value = text;
        panel.appendChild(box);
      });
    });
    panel.querySelector(".rv-file").addEventListener("click", function (e) {
      if (!state.edits.length && !clean(state.note)) { e.target.textContent = "Nothing to download"; return; }
      download(message(), "site-review-" + stamp() + ".txt");
      e.target.textContent = "Downloaded. Attach it in Discord";
    });
    panel.querySelector(".rv-clear").addEventListener("click", function () {
      if (!confirm("Clear all review changes on this phone? The page will reload.")) return;
      state = { edits: [], note: "" }; save(state); location.reload();
    });
  }

  toggle.addEventListener("click", function () { on = !on; render(); });

  document.addEventListener("click", function (e) {
    if (!on || bar.contains(e.target) || e.target.closest("[data-rv-skip]")) return; // page tools that handle their own taps
    var el = e.target.closest(EDITABLE);
    var link = e.target.closest("a");
    if (link) e.preventDefault(); // tapping text inside a link edits it instead of leaving the page
    if (!el || el.getAttribute("contenteditable") === "true") return;
    e.preventDefault();
    startEdit(el);
  }, true);

  reapply();
  render();
})();
