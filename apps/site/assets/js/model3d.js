/* Turntable for small 3D models in News posts (no build step).

   <figure class="fig model3d">
     <div class="model3d__stage"><img poster><button class="btn model3d__go">…</button></div>
     <div class="model3d__bar"><button data-model="assets/models/x.json" data-name="Camel" data-turn="degrees">…</button>
       <button data-faces aria-pressed="false">…</button></div>
     <p class="model3d__info" aria-live="polite"></p>
   </figure>

   Each model is { v: [x,y,z, …], f: [[corner, …], …] }, standing on y = 0 with its longest side 1.
   three.js loads only when someone starts the viewer. Drag or use the arrow keys to turn. */
(function () {
  "use strict";
  document.querySelectorAll(".model3d").forEach(function (fig) {
    var stage = fig.querySelector(".model3d__stage"), go = fig.querySelector(".model3d__go");
    var bar = fig.querySelector(".model3d__bar"), info = fig.querySelector(".model3d__info");
    var picks = Array.prototype.slice.call(bar.querySelectorAll("[data-model]")), facesBtn = bar.querySelector("[data-faces]");
    var ready = null, api = null, wanted = null;
    bar.hidden = false; go.hidden = false;

    function say(t) { info.textContent = t; }
    function start() {
      if (!ready) ready = import("three").then(function (T) { api = viewer(T, stage); go.remove(); return api; });
      return ready;
    }
    function pick(b) {
      wanted = b;
      say("Loading the model");
      start().then(function () {
        return fetch(b.dataset.model).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      }).then(function (m) {
        if (wanted !== b) return;
        picks.forEach(function (p) { p.setAttribute("aria-pressed", String(p === b)); });
        api.show(m, Number(b.dataset.turn || 0), b.dataset.name);
        say(b.dataset.name + ": " + m.f.length + " faces. Drag to turn it.");
      }).catch(function () {
        ready = api ? ready : null;
        say("The 3D view could not start on this device. The models are on Thingiverse.");
      });
    }
    picks.forEach(function (b) { b.addEventListener("click", function () { pick(b); }); });
    go.addEventListener("click", function () { pick(picks[0]); });
    facesBtn.addEventListener("click", function () {
      var on = facesBtn.getAttribute("aria-pressed") !== "true";
      facesBtn.setAttribute("aria-pressed", String(on));
      if (api) api.faces(on); else pick(wanted || picks[0]);
    });

    function viewer(T, el) {
      var gl = new T.WebGLRenderer({ antialias: true, alpha: true });
      var cv = gl.domElement, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1.6, 0.1, 20), hold = new T.Group();
      var yaw = 0, pitch = 0.22, spin = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      var lines = null, box = { h: 1, r: 0.5 }, seen = true, queued = false, last = 0;
      cv.className = "model3d__canvas"; cv.tabIndex = 0; cv.setAttribute("role", "img");
      el.appendChild(cv);
      var poster = el.querySelector("img"); if (poster) poster.hidden = true;
      gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      scene.add(hold, new T.HemisphereLight(0xffffff, 0x8592a2, 1.6));
      var key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(2, 3, 3); scene.add(key);

      function size() {
        var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
        gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw();
      }
      function draw() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
      function frame(t) {
        queued = false;
        if (spin && last) yaw += Math.min(t - last, 60) * 0.0004;
        last = spin ? t : 0;
        var half = Math.tan(cam.fov * Math.PI / 360);
        var d = Math.max(box.h / 2 / half, box.r / (half * cam.aspect)) * 1.12 + box.r;
        cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, box.h / 2 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
        cam.lookAt(0, box.h / 2, 0);
        key.position.set(Math.sin(yaw + 0.7) * 4, 4, Math.cos(yaw + 0.7) * 4);
        gl.render(scene, cam);
        if (spin && seen) draw(); else last = 0;
      }
      new ResizeObserver(size).observe(el);
      new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) draw(); }).observe(el);

      var from = null;
      cv.addEventListener("pointerdown", function (e) { from = [e.clientX, e.clientY]; spin = false; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", function (e) {
        if (!from) return;
        yaw -= (e.clientX - from[0]) * 0.01;
        pitch = Math.max(-0.5, Math.min(1.3, pitch + (e.clientY - from[1]) * 0.008));
        from = [e.clientX, e.clientY]; draw();
      });
      ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { from = null; }); });
      cv.addEventListener("keydown", function (e) {
        var k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
        if (!k) return;
        e.preventDefault(); spin = false;
        yaw += k[0]; pitch = Math.max(-0.5, Math.min(1.3, pitch + k[1])); draw();
      });

      return {
        faces: function (on) { if (lines) { lines.visible = on; draw(); } },
        show: function (m, turn, name) {
          hold.children.slice().forEach(function (c) { hold.remove(c); c.geometry.dispose(); c.material.dispose(); });
          var pos = [], edge = [], done = {}, P = function (i) { return [m.v[i * 3], m.v[i * 3 + 1], m.v[i * 3 + 2]]; };
          m.f.forEach(function (f) {
            for (var i = 1; i < f.length - 1; i++) pos.push.apply(pos, P(f[0]).concat(P(f[i]), P(f[i + 1])));
            f.forEach(function (a, i) {
              var b = f[(i + 1) % f.length], k = Math.min(a, b) + "_" + Math.max(a, b);
              if (!done[k]) { done[k] = 1; edge.push.apply(edge, P(a).concat(P(b))); }
            });
          });
          var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
          hold.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x2f62ea, roughness: 0.75, flatShading: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
          var e = new T.BufferGeometry(); e.setAttribute("position", new T.Float32BufferAttribute(edge, 3));
          lines = new T.LineSegments(e, new T.LineBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.75 }));
          lines.visible = facesBtn.getAttribute("aria-pressed") === "true"; hold.add(lines);
          box = { h: 0, r: 0 };
          for (var i = 0; i < m.v.length; i += 3) { box.h = Math.max(box.h, m.v[i + 1]); box.r = Math.max(box.r, Math.hypot(m.v[i], m.v[i + 2])); }
          yaw = turn * Math.PI / 180; pitch = 0.22;
          cv.setAttribute("aria-label", "3D model: " + name + ". Use the arrow keys to turn it.");
          size(); draw();
        }
      };
    }
  });
})();
