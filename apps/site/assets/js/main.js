/* ==========================================================================
   Site behaviour: theme, navigation, scroll reveal, contact form.
   No dependencies. Runs from the filesystem or any static host.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Theme ------------------------------------------------------------ */
  // The initial theme is applied by a tiny inline script in <head> so the page
  // never flashes the wrong palette. This only wires up the toggle.
  function currentTheme() {
    var set = root.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function setTheme(next) {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("ss-theme", next); } catch (e) { /* private mode */ }
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: next } }));
  }
  var themeBtn = document.querySelector("[data-theme-toggle]");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(currentTheme() === "dark" ? "light" : "dark");
    });
  }
  // Follow the OS while the visitor has not chosen explicitly.
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  var onScheme = function () {
    var stored = null;
    try { stored = localStorage.getItem("ss-theme"); } catch (e) {}
    if (!stored) document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: currentTheme() } }));
  };
  if (mq.addEventListener) mq.addEventListener("change", onScheme);
  else if (mq.addListener) mq.addListener(onScheme);

  /* ---- Mobile navigation ------------------------------------------------ */
  var nav = document.querySelector(".nav");
  var navToggle = document.querySelector("[data-nav-toggle]");
  if (nav && navToggle) {
    var closeNav = function () {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    };
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest(".nav__links a")) closeNav();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 820) closeNav();
    });
  }

  /* ---- Phone header: a contact button, with the theme switch in the menu ---- */
  // On small screens the header spot next to the menu holds the most useful action
  // (email, or the CV download on the CV page). The theme switch moves into the menu.
  var navEnd = document.querySelector(".nav__end");
  var navLinks = document.querySelector(".nav__links");
  if (navEnd && navLinks && themeBtn) {
    var cvPdf = document.querySelector('a[href$="Sahir-Sharma-CV.pdf"]');
    var onCv = /(^|\/)cv(\.html)?$/.test(location.pathname) && cvPdf;
    var cta = document.createElement("a");
    cta.className = "nav__cta";
    if (onCv) {
      cta.href = cvPdf.getAttribute("href");
      cta.setAttribute("download", "");
      cta.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span class="nav__cta-label">CV</span>';
      cta.setAttribute("aria-label", "Download CV as PDF");
    } else {
      cta.href = "mailto:sharma.sahir@gmail.com";
      cta.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg><span class="nav__cta-label">Contact</span>';
      cta.setAttribute("aria-label", "Email Sahir");
    }
    navEnd.insertBefore(cta, navEnd.firstChild);

    var themeItem = document.createElement("li");
    themeItem.className = "nav__theme";
    var themeRow = document.createElement("button");
    themeRow.type = "button";
    themeItem.appendChild(themeRow);
    navLinks.appendChild(themeItem);
    var labelTheme = function () {
      themeRow.textContent = currentTheme() === "dark" ? "Switch to light mode" : "Switch to dark mode";
    };
    labelTheme();
    themeRow.addEventListener("click", function () {
      setTheme(currentTheme() === "dark" ? "light" : "dark");
    });
    document.addEventListener("themechange", labelTheme);
  }

  /* ---- Reveal on scroll -------------------------------------------------- */
  var revealables = document.querySelectorAll(".reveal");
  if (revealables.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealables.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
      revealables.forEach(function (el, i) {
        el.style.transitionDelay = Math.min(i % 6, 5) * 60 + "ms";
        io.observe(el);
      });
    }
  }

  /* ---- Current year ------------------------------------------------------ */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---- Contact form ------------------------------------------------------
     Ships in "mailto" mode so it works the moment the site is online, with no
     backend and no third-party script. To switch to a hosted form handler,
     set data-endpoint on the <form> to your Formspree / Netlify / Basin URL -
     nothing else needs to change. See README.md.
  ------------------------------------------------------------------------- */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector("[data-form-status]");
    var say = function (msg, tone) {
      if (!status) return;
      status.textContent = msg;
      status.style.color = tone === "bad" ? "var(--accent)" : "var(--muted)";
    };

    form.addEventListener("submit", function (e) {
      var endpoint = form.getAttribute("data-endpoint");
      var data = new FormData(form);

      if (!endpoint) {
        // Mailto mode: hand the message to the visitor's mail client.
        e.preventDefault();
        var to = form.getAttribute("data-mailto") || "";
        var subject = "[" + (data.get("reason") || "Enquiry") + "] " + (data.get("name") || "");
        var body =
          "Name: " + (data.get("name") || "") + "\n" +
          "Organisation: " + (data.get("organisation") || "") + "\n" +
          "Email: " + (data.get("email") || "") + "\n" +
          "Reason: " + (data.get("reason") || "") + "\n\n" +
          (data.get("message") || "");
        window.location.href =
          "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
        say("Opening your email app with the message ready to send.");
        return;
      }

      // Hosted-endpoint mode.
      e.preventDefault();
      var btn = form.querySelector("[type=submit]");
      if (btn) btn.disabled = true;
      say("Sending…");
      fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          form.reset();
          say("Thank you - the message is on its way. I usually reply within a few days.");
        })
        .catch(function () {
          say("That did not send. Please email me directly at " + (form.getAttribute("data-mailto") || ""), "bad");
        })
        .finally(function () { if (btn) btn.disabled = false; });
    });
  }
  /* ---- Lazy video playback ----------------------------------------------
     Videos marked data-play-in-view keep preload="none" and only load and
     play while they are actually on screen, so a page with several clips
     costs nothing until the reader reaches them.
  ------------------------------------------------------------------------- */
  var clips = document.querySelectorAll("video[data-play-in-view]");
  if (clips.length && "IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting && !reduceMotion) {
          var p = v.play();
          if (p && p.catch) p.catch(function () { /* autoplay blocked, poster stays */ });
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.2 });
    clips.forEach(function (v) { vio.observe(v); });
  }

  /* ---- Latest news on the home page ----------------------------------------
     The list in index.html is a fallback. When the page loads, the newest
     posts are read from news.html, so a new post only needs adding there.
  ------------------------------------------------------------------------- */
  var latest = document.querySelector("[data-latest-news]");
  if (latest && window.fetch && window.DOMParser) {
    fetch("news.html", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var items = doc.querySelectorAll(".news-list .news-item");
        var n = parseInt(latest.getAttribute("data-latest-news"), 10) || 3;
        var skip = latest.getAttribute("data-skip-cat");
        var picked = Array.prototype.filter.call(items, function (it) {
          var cat = it.querySelector(".news-item__cat");
          return !skip || !cat || cat.textContent.trim() !== skip;
        }).slice(0, n);
        if (!picked.length) return;
        latest.innerHTML = "";
        picked.forEach(function (it) { latest.appendChild(document.importNode(it, true)); });
      })
      .catch(function () { /* keep the fallback list */ });
  }

  /* ---- Case cards and overlay (portfolio) ---------------------------------
     Each case shows as a card. Opening one moves its body into an overlay with
     previous, next and close; closing moves it back. Arrow keys and a sideways
     swipe also move between cases, and #case-NN in the address opens that case.
  ------------------------------------------------------------------------- */
  var caseGrid = document.querySelector(".case-grid");
  var caseEls = caseGrid ? Array.prototype.slice.call(caseGrid.querySelectorAll("details.case")) : [];
  if (caseEls.length && typeof HTMLDialogElement === "function") {
    caseGrid.classList.add("is-cards");
    var icon = function (d) {
      return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' + d + '"/></svg>';
    };
    var modal = document.createElement("dialog");
    modal.className = "case-modal";
    modal.setAttribute("aria-label", "Case study");
    modal.innerHTML =
      '<div class="case-modal__bar"><span class="case-modal__count" aria-live="polite"></span>' +
      '<div class="case-modal__nav">' +
      '<button class="case-modal__btn" type="button" data-case-prev aria-label="Previous case">' + icon("M10 3L5 8l5 5") + "</button>" +
      '<button class="case-modal__btn" type="button" data-case-next aria-label="Next case">' + icon("M6 3l5 5-5 5") + "</button>" +
      '<button class="case-modal__btn" type="button" data-case-close aria-label="Close and go back to the cards">' + icon("M4 4l8 8M12 4l-8 8") + "</button>" +
      '</div></div><div class="case-modal__scroll"></div>';
    document.body.appendChild(modal);
    var scroller = modal.querySelector(".case-modal__scroll");
    var count = modal.querySelector(".case-modal__count");
    var current = -1;

    var putBack = function () {
      if (current < 0) return;
      var body = scroller.querySelector(".case__body");
      if (body) caseEls[current].appendChild(body);
      scroller.innerHTML = "";
    };
    var show = function (i) {
      putBack();
      current = (i + caseEls.length) % caseEls.length;
      var el = caseEls[current];
      var head = document.createElement("div");
      head.className = "case-modal__head";
      Array.prototype.forEach.call(el.querySelector("summary").children, function (child) {
        if (!child.classList.contains("case__chev")) head.appendChild(child.cloneNode(true));
      });
      scroller.appendChild(head);
      var body = el.querySelector(".case__body");
      if (body) scroller.appendChild(body);
      scroller.scrollTop = 0;
      count.textContent = "Case " + (current + 1) + " of " + caseEls.length;
      if (history.replaceState) history.replaceState(null, "", "#" + el.id);
      if (!modal.open) {
        modal.showModal();
        root.style.overflow = "hidden";
      }
    };
    var hide = function () { if (modal.open) modal.close(); };

    modal.addEventListener("close", function () {
      var last = caseEls[current];
      putBack();
      current = -1;
      root.style.overflow = "";
      if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      if (last) last.querySelector("summary").focus();
    });
    caseEls.forEach(function (el, i) {
      el.removeAttribute("open");
      el.querySelector("summary").addEventListener("click", function (e) {
        if (e.target.closest(".pop")) return; // let the award explainer work
        e.preventDefault();
        show(i);
      });
    });
    modal.querySelector("[data-case-prev]").addEventListener("click", function () { show(current - 1); });
    modal.querySelector("[data-case-next]").addEventListener("click", function () { show(current + 1); });
    modal.querySelector("[data-case-close]").addEventListener("click", hide);
    modal.addEventListener("click", function (e) { if (e.target === modal) hide(); });
    modal.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
    });
    var touchX = 0, touchY = 0;
    modal.addEventListener("touchstart", function (e) {
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
    }, { passive: true });
    modal.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    var fromHash = function () {
      var id = location.hash.slice(1);
      for (var k = 0; k < caseEls.length; k++) if (caseEls[k].id === id) { show(k); return; }
    };
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }
})();

/* ---- Review mode (test site only) ------------------------------------------
   On test.sahir.fyi, Vercel previews and a local server, load the review tool so
   Sahir can mark text changes on his phone. The live site never loads it. */
(function () {
  if (!/^test\.sahir\.fyi$|\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) return;
  var s = document.createElement("script");
  s.src = "/assets/js/review.js";
  s.defer = true;
  document.head.appendChild(s);
})();
