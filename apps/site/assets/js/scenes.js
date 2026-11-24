/* ==========================================================================
   WebGL scenes - three.js r159, vendored locally in assets/vendor/.

   Two scenes, both deliberately cheap:

     data-scene="equipment"  A procedural industrial equipment assembly with a
                             scan plane sweeping through it. Below the plane the
                             geometry renders as a shaded mesh; above it, as CAD
                             wireframe. It is a literal picture of the research:
                             CAD geometry translated into something you can walk
                             around. ~18 meshes, no textures, no post-processing.

     data-scene="lattice"    One CAD source resolving into the four delivered XR
                             capabilities plus one exploratory node, with real
                             HTML labels projected onto the 3D node positions so
                             the type stays crisp.

   Rendering budget rules applied throughout:
     · three.js is fetched only when a scene is about to enter the viewport
     · the render loop stops when the canvas leaves the viewport or the tab hides
     · device pixel ratio is capped (1.5 on small screens, 2 elsewhere)
     · antialiasing is off below 768px
     · prefers-reduced-motion renders a single static frame and stops
     · no WebGL, or a context loss, leaves the CSS fallback in place
   ========================================================================== */
(function () {
  "use strict";

  var THREE_URL = document.currentScript
    ? document.currentScript.getAttribute("data-three") || "assets/vendor/three.min.js"
    : "assets/vendor/three.min.js";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var threePromise = null;

  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threePromise) return threePromise;
    threePromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = THREE_URL;
      s.async = true;
      s.onload = function () { window.THREE ? resolve(window.THREE) : reject(new Error("three absent")); };
      s.onerror = function () { reject(new Error("three failed to load")); };
      document.head.appendChild(s);
    });
    return threePromise;
  }

  function hasWebGL() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }

  function palette(el) {
    var cs = getComputedStyle(el);
    var read = function (name, fallback) {
      var v = cs.getPropertyValue(name).trim();
      return v || fallback;
    };
    return {
      solid: read("--viz-solid", "#3A4451"),
      wire:  read("--viz-wire",  "#58C8E8"),
      scan:  read("--viz-scan",  "#FF7A45"),
      grid:  read("--viz-grid",  "#222A35"),
      node:  read("--viz-node",  "#58C8E8")
    };
  }

  /* ======================================================================
     Scene 1 - equipment assembly with a CAD-to-XR scan sweep
     ====================================================================== */
  function buildEquipment(THREE, group, colors) {
    var solidMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colors.solid),
      roughness: 0.62, metalness: 0.22, flatShading: false
    });
    var wireMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(colors.wire), transparent: true, opacity: 0.62
    });

    // Parts of a generic process machine: frame, enclosure, drum, gantry,
    // conveyor and control column. Nothing here is a partner design - it is a
    // composite silhouette assembled from primitives.
    var parts = [
      // [geometry, x, y, z, rx, ry, rz]
      [new THREE.BoxGeometry(4.2, 0.28, 2.6),        0,     0.14, 0],
      [new THREE.BoxGeometry(2.5, 1.9, 2.1),        -0.62,  1.25, 0],
      [new THREE.BoxGeometry(2.62, 0.16, 2.22),     -0.62,  2.28, 0],
      [new THREE.CylinderGeometry(0.72, 0.72, 1.5, 22), -0.62, 2.9, 0, 0, 0, Math.PI / 2],
      [new THREE.CylinderGeometry(0.2, 0.2, 0.42, 14), -0.62, 2.9, 0.98, 0, 0, Math.PI / 2],
      [new THREE.BoxGeometry(0.34, 2.4, 0.34),       1.42,  1.4,  -0.78],
      [new THREE.BoxGeometry(0.34, 2.4, 0.34),       1.42,  1.4,   0.78],
      [new THREE.BoxGeometry(0.4, 0.36, 2.1),        1.42,  2.72,  0],
      [new THREE.BoxGeometry(0.26, 0.9, 0.26),       1.42,  2.1,   0.1],
      [new THREE.BoxGeometry(0.6, 0.3, 0.6),         1.42,  1.6,   0.1],
      [new THREE.BoxGeometry(2.0, 0.14, 1.0),        1.05,  0.95,  0],
      [new THREE.CylinderGeometry(0.1, 0.1, 1.04, 12), 0.25, 0.95, 0, 0, 0, Math.PI / 2],
      [new THREE.CylinderGeometry(0.1, 0.1, 1.04, 12), 1.85, 0.95, 0, 0, 0, Math.PI / 2],
      [new THREE.BoxGeometry(0.5, 1.5, 0.5),        -2.0,   1.05, -0.85],
      [new THREE.BoxGeometry(0.62, 0.42, 0.1),      -2.0,   1.62, -0.56],
      [new THREE.BoxGeometry(0.9, 0.5, 1.2),        -1.72,  0.5,   0.8],
      [new THREE.CylinderGeometry(0.34, 0.34, 0.9, 16), 1.1, 0.6,  -0.9],
      [new THREE.BoxGeometry(0.22, 0.9, 0.22),      -0.62,  3.6,   0]
    ];

    var solids = [];
    var wires = [];
    parts.forEach(function (p) {
      var geo = p[0];
      var mesh = new THREE.Mesh(geo, solidMat);
      mesh.position.set(p[1], p[2], p[3]);
      if (p[4] || p[5] || p[6]) mesh.rotation.set(p[4] || 0, p[5] || 0, p[6] || 0);
      group.add(mesh);
      solids.push(mesh);

      var edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 18), wireMat);
      edges.position.copy(mesh.position);
      edges.rotation.copy(mesh.rotation);
      group.add(edges);
      wires.push(edges);
    });

    // Ground grid, faint.
    var grid = new THREE.GridHelper(11, 22, new THREE.Color(colors.grid), new THREE.Color(colors.grid));
    grid.material.transparent = true;
    grid.material.opacity = 0.5;
    grid.position.y = 0.001;
    group.add(grid);

    // The sweeping scan line itself.
    var scanMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colors.scan), transparent: true, opacity: 0.11,
      side: THREE.DoubleSide, depthWrite: false
    });
    var scan = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.5), scanMat);
    scan.rotation.x = -Math.PI / 2;
    group.add(scan);

    var scanEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(5.4, 3.5)),
      new THREE.LineBasicMaterial({ color: new THREE.Color(colors.scan), transparent: true, opacity: 0.85 })
    );
    scanEdge.rotation.x = -Math.PI / 2;
    group.add(scanEdge);

    return { solids: solids, wires: wires, solidMat: solidMat, wireMat: wireMat,
             grid: grid, scan: scan, scanEdge: scanEdge, scanMat: scanMat };
  }

  function mountEquipment(THREE, ctx) {
    var el = ctx.el, colors = ctx.colors;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(7.2, 3.6, 8.3);
    camera.lookAt(0, 0.38, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x202833, 1.15));
    var key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(5, 9, 6);
    scene.add(key);
    var rim = new THREE.DirectionalLight(new THREE.Color(colors.wire), 0.55);
    rim.position.set(-6, 3, -5);
    scene.add(rim);

    var group = new THREE.Group();
    group.position.y = -1.9;
    scene.add(group);
    var kit = buildEquipment(THREE, group, colors);

    // Clipping: shaded below the plane, wireframe above it.
    var below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    var above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    kit.solidMat.clippingPlanes = [below];
    kit.solidMat.clipShadows = false;
    kit.wireMat.clippingPlanes = [above];

    var readout = el.querySelector("[data-readout]");

    var t = 0;
    var target = { x: 0, y: 0 };
    var pointer = { x: 0, y: 0 };

    function onPointer(e) {
      var r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    el.addEventListener("pointermove", onPointer);
    el.addEventListener("pointerleave", function () { target.x = 0; target.y = 0; });

    function update(dt) {
      t += dt;
      // Scan sweep: 0 -> 1 over ~5.2s, then hold briefly at the top.
      var cycle = 7.0;
      var phase = (t % cycle) / cycle;
      var s = phase < 0.74 ? phase / 0.74 : 1;
      var y = -0.05 + s * 4.3;

      below.constant = y + group.position.y;
      above.constant = -(y + group.position.y);
      kit.scan.position.y = y;
      kit.scanEdge.position.y = y;
      var fade = phase < 0.74 ? 1 : Math.max(0, 1 - (phase - 0.74) / 0.26);
      kit.scanMat.opacity = 0.11 * fade;
      kit.scanEdge.material.opacity = 0.85 * fade;

      pointer.x += (target.x - pointer.x) * Math.min(1, dt * 3.2);
      pointer.y += (target.y - pointer.y) * Math.min(1, dt * 3.2);
      group.rotation.y = t * 0.16 + pointer.x * 0.32;
      group.rotation.x = pointer.y * 0.07;

      if (readout) readout.textContent = Math.round(s * 100) + "%";
    }

    function dispose() {
      el.removeEventListener("pointermove", onPointer);
      kit.solids.forEach(function (m) { m.geometry.dispose(); });
      kit.wires.forEach(function (m) { m.geometry.dispose(); });
      kit.solidMat.dispose(); kit.wireMat.dispose(); kit.scanMat.dispose();
    }

    function recolor(next) {
      kit.solidMat.color.set(next.solid);
      kit.wireMat.color.set(next.wire);
      kit.scanMat.color.set(next.scan);
      kit.scanEdge.material.color.set(next.scan);
      kit.grid.material.color.set(next.grid);
      rim.color.set(next.wire);
    }

    return { scene: scene, camera: camera, update: update, dispose: dispose,
             recolor: recolor, clipping: true, staticFrameAt: 3.6 };
  }

  /* ======================================================================
     Scene 2 - capability lattice
     ====================================================================== */
  /* Four capabilities were delivered to the partner. Multi-user mixed reality
     was explored but never packaged, so it renders as an exploratory node. */
  var LATTICE_NODES = [
    { id: "suvr",   label: "SU \u00b7 VR",      x: -2.15, y:  1.30, z:  0.10 },
    { id: "sumr",   label: "SU \u00b7 MR",      x:  2.15, y:  1.30, z:  0.10 },
    { id: "stylus", label: "Stylus XR",          x: -2.55, y: -0.15, z: -0.50 },
    { id: "muvr",   label: "MU \u00b7 VR",      x:  2.55, y: -0.15, z: -0.50 },
    { id: "mumr",   label: "MU \u00b7 MR (explored)", x: 0, y: -2.10, z: -0.30, faint: true }
  ];

  function mountLattice(THREE, ctx) {
    var el = ctx.el, colors = ctx.colors;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    camera.position.set(0, 0.2, 7.4);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2029, 1.1));
    var key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(3, 5, 6);
    scene.add(key);

    var group = new THREE.Group();
    scene.add(group);

    // Source node: the CAD assembly everything is authored from.
    var srcMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colors.scan), roughness: 0.45, metalness: 0,
      emissive: new THREE.Color(colors.scan), emissiveIntensity: 0.35
    });
    var source = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), srcMat);
    source.position.set(0, 0, 2.3);
    group.add(source);
    var srcWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.86, 0.86, 0.86)),
      new THREE.LineBasicMaterial({ color: new THREE.Color(colors.scan), transparent: true, opacity: 0.55 })
    );
    srcWire.position.copy(source.position);
    group.add(srcWire);

    // Capability nodes.
    var nodeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colors.node), roughness: 0.4, metalness: 0.15
    });
    var shellMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(colors.node), transparent: true, opacity: 0.42
    });
    var nodes = LATTICE_NODES.map(function (n, i) {
      var core = new THREE.Mesh(new THREE.IcosahedronGeometry(n.faint ? 0.15 : 0.2, 0), nodeMat.clone());
      if (n.faint) { core.material.transparent = true; core.material.opacity = 0.4; }
      core.position.set(n.x, n.y, n.z);
      group.add(core);
      var shell = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(n.faint ? 0.38 : 0.5, 0)), shellMat.clone()
      );
      if (n.faint) shell.material.opacity = 0.18;
      shell.position.copy(core.position);
      group.add(shell);
      return { def: n, core: core, shell: shell, phase: i * 0.9, base: core.position.clone() };
    });

    // Edges from source to each capability.
    var linkMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(colors.grid), transparent: true, opacity: 0.85
    });
    var pts = [];
    nodes.forEach(function (n) {
      pts.push(source.position.x, source.position.y, source.position.z);
      pts.push(n.base.x, n.base.y, n.base.z);
    });
    var linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    var links = new THREE.LineSegments(linkGeo, linkMat);
    group.add(links);

    // HTML labels projected onto the node positions.
    var layer = document.createElement("div");
    layer.className = "lattice-labels";
    layer.setAttribute("aria-hidden", "true");
    el.appendChild(layer);
    var labels = nodes.map(function (n) {
      var d = document.createElement("span");
      d.className = n.def.faint ? "lattice-label lattice-label--faint" : "lattice-label";
      d.textContent = n.def.label;
      layer.appendChild(d);
      return d;
    });
    var srcLabel = document.createElement("span");
    srcLabel.className = "lattice-label lattice-label--source";
    srcLabel.textContent = "CAD assembly";
    layer.appendChild(srcLabel);

    var t = 0;
    var target = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
    function onPointer(e) {
      var r = el.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    el.addEventListener("pointermove", onPointer);
    el.addEventListener("pointerleave", function () { target.x = 0; target.y = 0; });

    var v = new THREE.Vector3();
    function project(obj, node) {
      v.copy(obj.position);
      group.localToWorld(v);
      v.project(camera);
      return {
        x: (v.x * 0.5 + 0.5) * el.clientWidth,
        y: (-v.y * 0.5 + 0.5) * el.clientHeight,
        z: v.z
      };
    }

    function update(dt) {
      t += dt;
      pointer.x += (target.x - pointer.x) * Math.min(1, dt * 3);
      pointer.y += (target.y - pointer.y) * Math.min(1, dt * 3);
      group.rotation.y = Math.sin(t * 0.22) * 0.36 + pointer.x * 0.3;
      group.rotation.x = Math.sin(t * 0.17) * 0.1 - pointer.y * 0.16;

      source.rotation.y = t * 0.5;
      source.rotation.x = t * 0.32;
      srcWire.rotation.y = -t * 0.28;

      nodes.forEach(function (n, i) {
        var bob = Math.sin(t * 0.9 + n.phase) * 0.075;
        n.core.position.y = n.base.y + bob;
        n.shell.position.y = n.base.y + bob;
        n.shell.rotation.y = t * 0.35 + n.phase;
        n.shell.rotation.x = t * 0.2;
        var p = project(n.core);
        var lab = labels[i];
        lab.style.transform = "translate(-50%,-50%) translate(" + p.x.toFixed(1) + "px," + (p.y + 44).toFixed(1) + "px)";
        lab.style.opacity = p.z < 1 ? "1" : "0";
      });
      var sp = project(source);
      srcLabel.style.transform = "translate(-50%,-50%) translate(" + sp.x.toFixed(1) + "px," + (sp.y + 88).toFixed(1) + "px)";
    }

    function dispose() {
      el.removeEventListener("pointermove", onPointer);
      if (layer.parentNode) layer.parentNode.removeChild(layer);
      nodes.forEach(function (n) {
        n.core.geometry.dispose(); n.core.material.dispose();
        n.shell.geometry.dispose(); n.shell.material.dispose();
      });
      linkGeo.dispose(); linkMat.dispose(); srcMat.dispose();
    }

    function recolor(next) {
      srcMat.color.set(next.scan); srcMat.emissive.set(next.scan);
      srcWire.material.color.set(next.scan);
      linkMat.color.set(next.grid);
      nodes.forEach(function (n) {
        n.core.material.color.set(next.node);
        n.shell.material.color.set(next.node);
      });
    }

    return { scene: scene, camera: camera, update: update, dispose: dispose,
             recolor: recolor, clipping: false, staticFrameAt: 2.2 };
  }

  /* ======================================================================
     Mounting, lifecycle and the render loop
     ====================================================================== */
  var BUILDERS = { equipment: mountEquipment, lattice: mountLattice };

  function mount(el) {
    var kind = el.getAttribute("data-scene");
    var builder = BUILDERS[kind];
    if (!builder) return;

    loadThree().then(function (THREE) {
      var small = window.innerWidth < 768;
      var renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !small, alpha: true, powerPreference: "high-performance"
        });
      } catch (e) { return; }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      el.insertBefore(renderer.domElement, el.firstChild);

      var colors = palette(el);
      var ctx = builder(THREE, { el: el, colors: colors });
      if (ctx.clipping) renderer.localClippingEnabled = true;

      var fallback = el.querySelector(".viz__fallback");
      if (fallback) fallback.hidden = true;

      function resize() {
        var w = el.clientWidth || 1, h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        ctx.camera.aspect = w / h;
        ctx.camera.updateProjectionMatrix();
      }
      resize();

      var ro = ("ResizeObserver" in window) ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(el); else window.addEventListener("resize", resize);

      document.addEventListener("themechange", function () {
        ctx.recolor(palette(el));
      });

      renderer.domElement.addEventListener("webglcontextlost", function (e) {
        e.preventDefault();
        stop();
        if (fallback) fallback.hidden = false;
      });

      // Reduced motion: draw one representative frame and stop there.
      if (reduceMotion) {
        ctx.update(ctx.staticFrameAt);
        renderer.render(ctx.scene, ctx.camera);
        return;
      }

      var raf = 0, last = 0, running = false;
      function frame(now) {
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        ctx.update(dt);
        renderer.render(ctx.scene, ctx.camera);
      }
      function start() {
        if (running) return;
        running = true; last = 0;
        raf = requestAnimationFrame(frame);
      }
      function stop() {
        if (!running) return;
        running = false;
        cancelAnimationFrame(raf);
      }

      // Only animate while visible and while the tab is in front.
      var vis = new IntersectionObserver(function (entries) {
        entries[0].isIntersecting && !document.hidden ? start() : stop();
      }, { threshold: 0.01 });
      vis.observe(el);
      document.addEventListener("visibilitychange", function () {
        document.hidden ? stop() : (el.getBoundingClientRect().top < window.innerHeight && start());
      });
    }).catch(function () {
      // three.js unavailable - the CSS fallback panel stays on screen.
    });
  }

  function init() {
    var scenes = document.querySelectorAll(".viz[data-scene]");
    if (!scenes.length) return;
    if (!hasWebGL()) return;

    if (!("IntersectionObserver" in window)) {
      scenes.forEach(mount);
      return;
    }
    // Load and build only when a scene is close to being needed.
    var near = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        obs.unobserve(entry.target);
        mount(entry.target);
      });
    }, { rootMargin: "500px 0px" });
    scenes.forEach(function (s) { near.observe(s); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
