/* About page: each skill row becomes a slowly moving strip. Hover, touch or keyboard focus pauses
   it, and it can be swiped or scrolled by hand. Skipped for people who ask for reduced motion. */
(function () {
  "use strict";
  var tracks = document.querySelectorAll(".skills__track");
  if (!tracks.length) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var SPEED = 28; // pixels per second

  Array.prototype.forEach.call(tracks, function (track) {
    var list = track.querySelector(".skills__list");
    if (!list) return;
    // A second copy makes the loop seamless. It is hidden from screen readers.
    var copy = list.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.classList.add("skills__list--copy");
    var row = document.createElement("div");
    row.style.display = "flex";
    row.style.gap = "10px";
    row.style.width = "max-content";
    list.parentNode.insertBefore(row, list);
    row.appendChild(list);
    row.appendChild(copy);
    track.classList.add("is-moving");
    track.setAttribute("tabindex", "0");
    track.setAttribute("aria-label", (track.parentNode.querySelector(".skills__label") || {}).textContent + " skills, scrollable");

    var dir = track.hasAttribute("data-reverse") ? -1 : 1;
    var pos = 0, last = 0, held = false, visible = true, resumeAt = 0, setByUs = -1;
    function loop() { return copy.offsetLeft - list.offsetLeft; }
    if (dir < 0) { pos = loop(); track.scrollLeft = pos; }

    function pause(ms) { resumeAt = performance.now() + (ms || 0); }
    track.addEventListener("mouseenter", function () { held = true; });
    track.addEventListener("mouseleave", function () { held = false; });
    track.addEventListener("focusin", function () { held = true; });
    track.addEventListener("focusout", function () { held = false; });
    track.addEventListener("touchstart", function () { held = true; }, { passive: true });
    track.addEventListener("touchend", function () { held = false; pause(2500); }, { passive: true });
    track.addEventListener("scroll", function () {
      // A scroll we did not cause is the reader swiping: follow it and wait before moving again.
      if (Math.abs(track.scrollLeft - setByUs) > 2) { pos = track.scrollLeft; pause(2500); }
    }, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(track);
    }

    function tick(t) {
      var dt = last ? Math.min(t - last, 64) / 1000 : 0;
      last = t;
      if (visible && !held && t >= resumeAt) {
        var w = loop();
        pos += dir * SPEED * dt;
        if (pos >= w) pos -= w;
        if (pos < 0) pos += w;
        track.scrollLeft = pos;
        setByUs = track.scrollLeft;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
})();
