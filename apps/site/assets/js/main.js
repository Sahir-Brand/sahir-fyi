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
})();
