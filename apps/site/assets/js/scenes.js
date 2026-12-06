/* ==========================================================================
   WebGL scenes - three.js r159, vendored locally in assets/vendor/.

   Two scenes, both deliberately cheap:

     data-scene="equipment"  A procedural industrial equipment assembly with a
                             scan plane sweeping through it. Below the plane the
                             geometry renders as a shaded mesh; above it, as CAD
                             wireframe. It is a literal picture of the research:
                             CAD geometry translated into something you can walk
                             around. ~18 meshes, no textures, no post-processing.

     data-scene="lattice"    One generic CAD assembly line resolving into the four
                             delivered XR templates plus one node marked next, with
                             real HTML labels projected onto the 3D node positions.
                             Each template label opens a small card with its
                             capabilities, use cases and a link to its own page.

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
     is the next to investigate, so it renders as a faint node. */
  var LATTICE_NODES = [
    { id: "suvr",   label: "SU \u00b7 VR",      x: -2.15, y:  1.30, z:  0.10,
      name: "SUVR", kind: "Single user VR", href: "template-suvr.html", tested: "Tested in Experiment One",
      can: "Full scale CAD in VR. Walk through it with hands or controllers, with the view shared to a big screen.",
      use: "Peer reviews of new equipment concepts, and in house designs against vendor CAD." },
    { id: "sumr",   label: "SU \u00b7 MR",      x:  2.15, y:  1.30, z:  0.10,
      name: "SUMR", kind: "Single user MR", href: "template-sumr.html", tested: "Tested in Experiments Two and Three",
      can: "CAD anchored in the real room. Grab, rotate with two hands, and move parts along set axes.",
      use: "Line layout reviews, part upgrades in context, and footprint checks in an empty space." },
    { id: "stylus", label: "Stylus XR",          x: -2.55, y: -0.15, z: -0.50,
      name: "Stylus XR", kind: "VR and MR with a stylus", tag: "Experimental", href: "template-stylus-xr.html",
      can: "Switch between VR and MR, draw on the CAD in 3D in five colours, then save and reload the drawings.",
      use: "Marking up a design where the problem is, and finding new kinds of review." },
    { id: "muvr",   label: "MU \u00b7 VR",      x:  2.55, y: -0.15, z: -0.50,
      name: "MUVR", kind: "Multi user VR", tag: "Prototype", href: "template-muvr.html",
      can: "Two or more headsets on a local network, each with its own view of the same CAD model.",
      use: "Group reviews, including with senior management. Next: reviews across sites far apart." },
    { id: "mumr",   label: "MU \u00b7 MR (next)", x: 0, y: -2.10, z: -0.30, faint: true,
      name: "MUMR", kind: "Multi user MR", tag: "Next to investigate", href: "template-mumr.html",
      can: "Several people in headsets sharing one CAD model in the real room, each with their own view.",
      why: "It is the next capability to investigate: how a prototype would work in the same kinds of review, and what new authoring challenges it brings.",
      collab: "Open to new collaborations on this capability.", cta: ["contact.html", "Get in touch"] }
  ];

  /* A generic assembly line, the CAD every template starts from: a conveyor
     with parts riding along it, a press, a robot arm, an inspection gate and
     a control cabinet. Primitives only, nothing from a real plant. */
  function buildLine(THREE, colors) {
    var line = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colors.solid), roughness: 0.6, metalness: 0.2 });
    var edgeMat = new THREE.LineBasicMaterial({ color: new THREE.Color(colors.scan), transparent: true, opacity: 0.75 });
    var partMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colors.scan), roughness: 0.45, metalness: 0,
      emissive: new THREE.Color(colors.scan), emissiveIntensity: 0.35
    });
    var geos = [];
    function box(w, h, d, x, y, z, parent) {
      var g = new THREE.BoxGeometry(w, h, d); geos.push(g);
      var m = new THREE.Mesh(g, bodyMat); m.position.set(x, y, z);
      var eg = new THREE.EdgesGeometry(g); geos.push(eg);
      m.add(new THREE.LineSegments(eg, edgeMat));
      (parent || line).add(m);
      return m;
    }
    // Conveyor: a long bed on four legs.
    box(2.1, 0.06, 0.34, 0, 0, 0);
    [-0.95, 0.95].forEach(function (x) { [-0.13, 0.13].forEach(function (z) { box(0.05, 0.3, 0.05, x, -0.18, z); }); });
    // Press: two posts, a crown, and a ram that strokes up and down.
    box(0.06, 0.62, 0.06, -0.72, 0.31, -0.2); box(0.06, 0.62, 0.06, -0.72, 0.31, 0.2);
    box(0.12, 0.1, 0.5, -0.72, 0.64, 0);
    var ram = box(0.16, 0.12, 0.26, -0.72, 0.44, 0);
    // Robot arm: base, shoulder and forearm.
    box(0.2, 0.08, 0.2, -0.12, 0.07, -0.36);
    var shoulder = new THREE.Group(); shoulder.position.set(-0.12, 0.11, -0.36); line.add(shoulder);
    box(0.07, 0.42, 0.07, 0, 0.21, 0, shoulder);
    var elbow = new THREE.Group(); elbow.position.set(0, 0.42, 0); shoulder.add(elbow);
    box(0.36, 0.06, 0.06, 0.18, 0, 0, elbow);
    // Inspection gate: an arch over the belt.
    box(0.05, 0.42, 0.05, 0.42, 0.21, -0.2); box(0.05, 0.42, 0.05, 0.42, 0.21, 0.2);
    box(0.08, 0.06, 0.46, 0.42, 0.44, 0);
    // Control cabinet at the end of the line.
    box(0.26, 0.56, 0.22, 0.88, 0.28, -0.36);
    // Parts riding the belt.
    var pg = new THREE.BoxGeometry(0.12, 0.08, 0.12); geos.push(pg);
    var parts = [0, 1, 2, 3].map(function () { var m = new THREE.Mesh(pg, partMat); m.position.y = 0.07; line.add(m); return m; });
    function animate(t) {
      parts.forEach(function (m, i) { var u = ((t * 0.18 + i / 4) % 1); m.position.x = -1.0 + u * 2.0; });
      ram.position.y = 0.44 - Math.max(0, Math.sin(t * 2.2)) * 0.22;
      shoulder.rotation.y = Math.sin(t * 0.8) * 0.9;
      elbow.rotation.z = -0.35 + Math.sin(t * 1.3) * 0.25;
    }
    function recolor(next) {
      bodyMat.color.set(next.solid); edgeMat.color.set(next.scan);
      partMat.color.set(next.scan); partMat.emissive.set(next.scan);
    }
    function dispose() { geos.forEach(function (g) { g.dispose(); }); bodyMat.dispose(); edgeMat.dispose(); partMat.dispose(); }
    return { group: line, animate: animate, recolor: recolor, dispose: dispose };
  }

  /* Card illustrations: a light line drawing of the same assembly line, showing
     what each template does with it. Colours come from the theme, so they follow
     light and dark mode. */
  function artLine(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' +
      '<path class="a-fill" d="M0 46h150l10-6H10z"/><path class="a-w" d="M0 46h150l10-6H10zM0 46v4h150v-4M160 40v4l-10 6"/>' +
      '<path class="a-w" d="M8 50v10M142 50v10M20 46V12M32 46V12M69 36V16l21 6M90 22l3 5M90 22l5-2M104 46V18M116 46V18"/>' +
      '<rect class="a-w a-fill" x="16" y="8" width="20" height="5"/><rect class="a-w a-fill" x="21" y="24" width="10" height="6"/>' +
      '<rect class="a-w a-fill" x="62" y="36" width="14" height="4"/><rect class="a-w a-fill" x="101" y="15" width="18" height="4"/>' +
      '<rect class="a-w a-fill" x="134" y="10" width="18" height="30"/><path class="a-w" d="M138 16h10M138 21h10"/>' +
      '<rect class="a-p" x="44" y="38" width="8" height="6"/><rect class="a-p" x="84" y="38" width="8" height="6"/><rect class="a-p" x="124" y="38" width="8" height="6"/>' +
      "</g>";
  }
  function artPerson(x, y, flip, dashed) {
    var f = flip ? -1 : 1;
    return '<g class="' + (dashed ? "a-dash" : "") + '" transform="translate(' + x + " " + y + ") scale(" + f + ' 1)">' +
      '<circle class="a-m" cx="0" cy="0" r="6"/><rect class="a-h" x="-1" y="-4" width="9" height="6" rx="2"/>' +
      '<path class="a-m" d="M0 6v22M0 12l9 9M0 12l-8 8M0 28l-6 14M0 28l6 14"/></g>';
  }
  function artRoom(dashed) {
    return '<g class="a-room' + (dashed ? " a-dash" : "") + '"><path d="M52 10h164v66H52zM52 76L14 116M216 76l38 40M52 10L28 0M216 10l24-10"/>' +
      '<rect x="176" y="20" width="26" height="20"/><path d="M189 20v20M176 30h26"/></g>';
  }
  var ART = {
    suvr: '<rect class="a-vr" x="0" y="0" width="268" height="118"/>' +
      '<path class="a-grid" d="M0 104h268M0 112h268M40 96l-30 22M100 96l-14 22M168 96l14 22M228 96l30 22M0 96h268"/>' +
      artLine(70, 34, 1) + artPerson(42, 58) +
      '<rect class="a-w a-scr" x="214" y="8" width="44" height="28" rx="2"/>' + artLine(219, 15, 0.21) +
      '<path class="a-cast" d="M54 56C110 20 170 16 210 22"/><text class="a-t" x="214" y="46">cast</text>',
    sumr: artRoom() + artLine(56, 42, 1) + '<ellipse class="a-anchor" cx="136" cy="100" rx="58" ry="6"/>' +
      '<path class="a-pin" d="M136 100v-8"/><circle class="a-pinhead" cx="136" cy="90" r="3"/><text class="a-t" x="150" y="112">anchor</text>' + artPerson(238, 64, true),
    stylus: '<rect class="a-vr a-half" x="0" y="0" width="134" height="118"/>' + artLine(40, 30, 1.05) +
      '<path class="a-ink1" d="M14 30c10-20 40-26 52-4"/><path class="a-ink2" d="M146 26c14-8 22 4 12 14s-22 2-12-8"/>' +
      '<path class="a-ink3" d="M92 92h40l-6-5m6 5l-6 5"/><text class="a-t a-tg" x="138" y="96">check clearance</text>' +
      '<path class="a-pen" d="M258 110l-20-24"/><path class="a-w" d="M238 86l-3-4"/>' +
      '<circle class="a-c1" cx="16" cy="108" r="3"/><circle class="a-c2" cx="26" cy="108" r="3"/><circle class="a-c3" cx="36" cy="108" r="3"/><circle class="a-c4" cx="46" cy="108" r="3"/><circle class="a-c5" cx="56" cy="108" r="3"/>' +
      '<text class="a-t" x="12" y="12">VR</text><text class="a-t" x="242" y="12">MR</text>',
    muvr: '<rect class="a-vr" x="0" y="0" width="268" height="118"/>' +
      '<path class="a-grid" d="M0 104h268M0 112h268M40 96l-30 22M100 96l-14 22M168 96l14 22M228 96l30 22M0 96h268"/>' +
      '<path class="a-cone" d="M48 58L104 34L112 74z"/><path class="a-cone" d="M220 58L170 30L160 70z"/>' +
      artLine(62, 30, 1) + artPerson(40, 58) + artPerson(228, 58, true) +
      '<path class="a-w" d="M124 10a14 14 0 0 1 20 0M128 14a8 8 0 0 1 12 0"/><circle class="a-pinhead" cx="134" cy="18" r="1.6"/><text class="a-t" x="150" y="16">local network</text>',
    mumr: artRoom(true) + '<g class="a-ghost">' + artLine(58, 42, 1) + "</g>" + artPerson(30, 64, false, true) + artPerson(238, 64, true, true) +
      '<circle class="a-q" cx="134" cy="22" r="10"/><text class="a-qt" x="134" y="26">?</text>'
  };
  function artSvg(id) {
    return ART[id] ? '<svg class="tpl-art" viewBox="0 0 268 118" aria-hidden="true" focusable="false">' + ART[id] + "</svg>" : "";
  }

  /* The card that opens from a template label. One per page, placed by the label. */
  var card = null, cardFor = null, cardHide = null;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function showCard(def, anchor) {
    if (!card) {
      card = document.createElement("div"); card.className = "tpl-card"; card.setAttribute("role", "dialog"); card.hidden = true;
      card.addEventListener("pointerenter", function () { clearTimeout(cardHide); });
      card.addEventListener("pointerleave", function () { hideCardSoon(); });
      document.body.appendChild(card);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") hideCard(); });
      document.addEventListener("pointerdown", function (e) { if (card && !card.hidden && !card.contains(e.target) && !e.target.closest(".lattice-label")) hideCard(); });
      window.addEventListener("scroll", function () { hideCard(); }, { passive: true });
    }
    clearTimeout(cardHide);
    cardFor = def.id;
    card.setAttribute("aria-label", def.name + " template");
    card.innerHTML =
      '<p class="tpl-card__kicker">' + esc(def.kind) + (def.tag ? ' <span class="tpl-card__tag">' + esc(def.tag) + "</span>" : "") + "</p>" +
      '<p class="tpl-card__name">' + esc(def.name) + "</p>" +
      (def.tested ? '<p class="tpl-card__tested"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="7.5"/><path d="M4.6 8.3l2.2 2.2 4.6-4.8"/></svg>' + esc(def.tested) + "</p>" : "") + artSvg(def.id) +
      '<p class="tpl-card__row"><b>In the CAD</b>' + esc(def.can) + "</p>" +
      (def.use ? '<p class="tpl-card__row"><b>Use it for</b>' + esc(def.use) + "</p>" : "") +
      (def.why ? '<p class="tpl-card__row"><b>Why next</b>' + esc(def.why) + "</p>" : "") +
      (def.collab ? '<p class="tpl-card__row tpl-card__collab">' + esc(def.collab) + "</p>" : "") +
      (def.cta ? '<a class="tpl-card__link" href="' + def.cta[0] + '">' + esc(def.cta[1]) + "</a>" : "") +
      (def.href ? '<a class="tpl-card__link" href="' + def.href + '">Open the ' + esc(def.name) + " page</a>" : "");
    card.hidden = false;
    var r = anchor.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - cw / 2), innerWidth - cw - 8);
    var y = r.bottom + 10; if (y + ch > innerHeight - 8) y = Math.max(8, r.top - ch - 10);
    card.style.left = x + "px"; card.style.top = y + "px";
  }
  function hideCard() { clearTimeout(cardHide); if (card) card.hidden = true; cardFor = null; }
  function hideCardSoon() { clearTimeout(cardHide); cardHide = setTimeout(hideCard, 220); }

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

    // Source: a generic CAD assembly line that every template starts from.
    var line = buildLine(THREE, colors);
    var source = line.group;
    source.position.set(0, -0.15, 1.6);
    source.rotation.x = 0.42;
    source.scale.setScalar(0.9);
    group.add(source);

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
    el.appendChild(layer);
    var lastPointer = "mouse", downAt = 0;
    var labels = nodes.map(function (n) {
      var d = document.createElement(n.def.href ? "a" : "button");
      d.className = (n.def.faint ? "lattice-label lattice-label--faint" : "lattice-label") + " lattice-label--live";
      d.textContent = n.def.label;
      if (n.def.href) d.href = n.def.href; else d.type = "button";
      d.setAttribute("aria-label", n.def.name + ", " + n.def.kind + (n.def.href ? ". Opens its page." : ""));
      d.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; downAt = Date.now(); });
      d.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") showCard(n.def, d); });
      d.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hideCardSoon(); });
      d.addEventListener("focus", function () { if (Date.now() - downAt > 600) showCard(n.def, d); });
      d.addEventListener("blur", function () { hideCardSoon(); });
      /* Touch: the first tap opens the card, the link inside it goes to the page. */
      d.addEventListener("click", function (e) {
        if (lastPointer !== "mouse" && cardFor !== n.def.id) { e.preventDefault(); showCard(n.def, d); }
        else if (!n.def.href) { e.preventDefault(); cardFor === n.def.id ? hideCard() : showCard(n.def, d); }
      });
      layer.appendChild(d);
      return d;
    });
    var srcLabel = document.createElement("span");
    srcLabel.className = "lattice-label lattice-label--source";
    srcLabel.setAttribute("aria-hidden", "true");
    srcLabel.textContent = "CAD assembly line";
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
      /* Hold still while a template card is open, so the label stays under the pointer. */
      if (cardFor) return;
      t += dt;
      pointer.x += (target.x - pointer.x) * Math.min(1, dt * 3);
      pointer.y += (target.y - pointer.y) * Math.min(1, dt * 3);
      /* Narrow frames: step the camera back so the outer templates stay in view. */
      camera.position.z = 7.4 * Math.max(1, 1.5 / (camera.aspect || 1.5));
      group.rotation.y = Math.sin(t * 0.22) * 0.36 + pointer.x * 0.3;
      group.rotation.x = Math.sin(t * 0.17) * 0.1 - pointer.y * 0.16;

      line.animate(t);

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
      srcLabel.style.transform = "translate(-50%,-50%) translate(" + sp.x.toFixed(1) + "px," + (sp.y + 74).toFixed(1) + "px)";
    }

    function dispose() {
      el.removeEventListener("pointermove", onPointer);
      if (layer.parentNode) layer.parentNode.removeChild(layer);
      nodes.forEach(function (n) {
        n.core.geometry.dispose(); n.core.material.dispose();
        n.shell.geometry.dispose(); n.shell.material.dispose();
      });
      linkGeo.dispose(); linkMat.dispose(); line.dispose(); hideCard();
    }

    function recolor(next) {
      line.recolor(next);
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
     Scene 3 - three XR use cases in turn, each with a person in a headset
       A  VR design review of a CAD machine (virtual world, scan sweep)
       B  MR layout planning of an assembly line on a real factory floor
       C  XR maintenance training inside tight automated equipment
     Every slot lasts exactly SLOT seconds of visible time, round robin.
     All geometry is generic and built from primitives.
     ====================================================================== */
  var TRIO = [
    { title: "VR design review of CAD",
      legend: [["--viz-wire", "CAD source"], ["--viz-solid", "XR mesh"], ["--viz-scan", "Part under review"]] },
    { title: "MR layout planning on the real floor",
      legend: [["--viz-solid", "Real floor"], ["--viz-wire", "Virtual line CAD"], ["--viz-scan", "New footprint"]] },
    { title: "XR maintenance training in tight spaces",
      legend: [["--viz-solid", "Automated equipment"], ["--viz-scan", "Training cue"], ["--viz-wire", "Safe reach zone"]] }
  ];

  function makePerson(THREE, mats, pose) {
    // A simple figure: legs, torso, head, headset, two arms with controllers.
    var root = new THREE.Group();
    var box = function (w, h, d, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); (parent || root).add(m); return m;
    };
    box(0.17, 0.86, 0.19, mats.body, -0.11, 0.43, 0);
    box(0.17, 0.86, 0.19, mats.body, 0.11, 0.43, 0);
    var upper = new THREE.Group();
    upper.position.y = 0.86; root.add(upper);
    box(0.46, 0.6, 0.25, mats.body, 0, 0.3, 0, upper);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), mats.body);
    head.position.set(0, 0.76, 0); upper.add(head);
    box(0.29, 0.13, 0.17, mats.hmd, 0, 0.77, 0.09, upper);
    box(0.25, 0.05, 0.02, mats.visor, 0, 0.775, 0.18, upper);
    box(0.3, 0.035, 0.28, mats.hmd, 0, 0.83, -0.01, upper);
    var arms = [];
    [-1, 1].forEach(function (side) {
      var shoulder = new THREE.Group();
      shoulder.position.set(side * 0.29, 0.55, 0); upper.add(shoulder);
      box(0.1, 0.62, 0.1, mats.body, 0, -0.31, 0, shoulder);
      box(0.07, 0.16, 0.1, mats.hmd, 0, -0.66, 0.03, shoulder);
      arms.push(shoulder);
    });
    upper.rotation.x = pose.lean || 0;
    arms[0].rotation.set(pose.left[0], 0, pose.left[1]);
    arms[1].rotation.set(pose.right[0], 0, pose.right[1]);
    return { root: root, upper: upper, arms: arms };
  }

  function mountTrio(THREE, ctx) {
    var el = ctx.el, colors = ctx.colors;
    var SLOT = 9, FADE = 0.55;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x202833, 1.1));
    var key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(5, 9, 6); scene.add(key);
    var rim = new THREE.DirectionalLight(new THREE.Color(colors.wire), 0.5);
    rim.position.set(-6, 3, -5); scene.add(rim);

    var C = function (c) { return new THREE.Color(c); };
    var mats = {
      body:  new THREE.MeshStandardMaterial({ color: C(colors.solid), roughness: 0.7, metalness: 0.05 }),
      hmd:   new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.4, metalness: 0.3 }),
      visor: new THREE.MeshBasicMaterial({ color: C(colors.scan) }),
      solid: new THREE.MeshStandardMaterial({ color: C(colors.solid), roughness: 0.62, metalness: 0.22 }),
      edge:  new THREE.LineBasicMaterial({ color: C(colors.wire), transparent: true, opacity: 0.7 }),
      ghost: new THREE.MeshStandardMaterial({ color: C(colors.wire), transparent: true, opacity: 0.22,
               roughness: 0.4, depthWrite: false }),
      cue:   new THREE.MeshBasicMaterial({ color: C(colors.scan), transparent: true, opacity: 0.9 }),
      cueSoft: new THREE.MeshBasicMaterial({ color: C(colors.scan), transparent: true, opacity: 0.16,
               side: THREE.DoubleSide, depthWrite: false }),
      ray:   new THREE.LineBasicMaterial({ color: C(colors.scan), transparent: true, opacity: 0.9 }),
      // "Real world" surfaces in the mixed reality scene: neutral, not themed.
      floor: new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.95 }),
      wall:  new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.9 }),
      tape:  new THREE.MeshBasicMaterial({ color: 0xe0b331 }),
      crate: new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.85 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9fc3e0, roughness: 0.2, metalness: 0.1 })
    };
    var geos = [];
    var add = function (parent, geo, mat, x, y, z, edges) {
      geos.push(geo);
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); parent.add(m);
      if (edges) {
        var e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), mats.edge);
        geos.push(e.geometry); m.add(e);
      }
      return m;
    };
    var rayLine = function (parent) {
      var g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]);
      geos.push(g);
      var l = new THREE.Line(g, mats.ray); parent.add(l); return l;
    };
    var aimRay = function (line, from, to) {
      var p = line.geometry.attributes.position;
      p.setXYZ(0, from.x, from.y, from.z); p.setXYZ(1, to.x, to.y, to.z); p.needsUpdate = true;
    };
    var handOf = function (person, side) {
      var v = new THREE.Vector3(0, -0.7, 0.05);
      person.arms[side].localToWorld(v); return v;
    };
    var panel = function (parent, x, y, z, ry) {
      // A floating instruction card: a tinted plane with a few text bars.
      var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; parent.add(g);
      add(g, new THREE.PlaneGeometry(0.9, 0.56), mats.ghost, 0, 0, 0, true);
      [0.15, 0.04, -0.07, -0.18].forEach(function (yy, i) {
        add(g, new THREE.PlaneGeometry(i ? 0.66 - i * 0.08 : 0.5, 0.035), i ? mats.edge.clone() : mats.cue, -0.06, yy, 0.005);
      });
      return g;
    };

    /* ---- A: VR design review ------------------------------------------- */
    var A = new THREE.Group(); scene.add(A);
    var gridA = new THREE.GridHelper(12, 24, C(colors.grid), C(colors.grid));
    gridA.material.transparent = true; gridA.material.opacity = 0.55; A.add(gridA);
    var machine = new THREE.Group(); machine.position.set(0.9, 0, 0); machine.scale.setScalar(0.62); A.add(machine);
    var eq = buildEquipment(THREE, machine, colors);
    eq.grid.visible = false;
    var below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    var above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    eq.solidMat.clippingPlanes = [below]; eq.wireMat.clippingPlanes = [above];
    var focus = eq.solids[3]; // the drum
    var focusMat = mats.cue.clone(); focusMat.transparent = true;
    var focusShell = new THREE.Mesh(focus.geometry, focusMat);
    focusShell.scale.setScalar(1.06); focus.add(focusShell);
    var pA = makePerson(THREE, mats, { lean: 0.04, left: [-0.15, -0.08], right: [-1.25, 0.2] });
    pA.root.position.set(-1.75, 0, 1.2); pA.root.rotation.y = 2.0; A.add(pA.root);
    var rayA = rayLine(A);
    panel(A, -1.55, 1.95, -0.3, 0.75);

    /* ---- B: MR layout planning on a real floor -------------------------- */
    var B = new THREE.Group(); scene.add(B);
    add(B, new THREE.BoxGeometry(9, 0.04, 6.4), mats.floor, 0, -0.02, 0);
    add(B, new THREE.BoxGeometry(9, 3.2, 0.12), mats.wall, 0, 1.6, -3.2);
    add(B, new THREE.BoxGeometry(0.12, 3.2, 6.4), mats.wall, -4.5, 1.6, 0);
    for (var w = 0; w < 4; w++) add(B, new THREE.BoxGeometry(1.2, 0.8, 0.02), mats.glass, -3 + w * 2, 2.2, -3.13);
    add(B, new THREE.BoxGeometry(0.35, 3.2, 0.35), mats.wall, 2.6, 1.6, -1.2);
    // Yellow floor tape marks the walkway, as on a real shop floor.
    add(B, new THREE.BoxGeometry(8.6, 0.006, 0.07), mats.tape, 0, 0.004, 1.55);
    add(B, new THREE.BoxGeometry(8.6, 0.006, 0.07), mats.tape, 0, 0.004, 2.45);
    add(B, new THREE.BoxGeometry(0.9, 0.55, 0.8), mats.crate, -3.6, 0.28, 2.6);
    add(B, new THREE.BoxGeometry(0.7, 0.45, 0.7), mats.crate, -3.55, 0.78, 2.6);
    // Virtual assembly line: translucent CAD over the real floor.
    add(B, new THREE.BoxGeometry(6.2, 0.12, 0.6), mats.ghost, 0.2, 0.75, -1.6, true);
    var stations = [];
    [-2.4, -0.9, 0.6].forEach(function (x, i) {
      stations.push(add(B, new THREE.BoxGeometry(1.0, 1.3 - i * 0.15, 1.0), mats.ghost, x, 0.65 - i * 0.075, -1.6, true));
    });
    var moving = add(B, new THREE.BoxGeometry(1.0, 1.15, 1.0), mats.ghost, 2.1, 0.58, -0.2, true);
    var footprint = add(B, new THREE.PlaneGeometry(1.3, 1.3), mats.cueSoft, 2.1, 0.012, -1.6);
    footprint.rotation.x = -Math.PI / 2;
    var fpEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.3, 1.3)), mats.ray);
    geos.push(fpEdge.geometry); footprint.add(fpEdge);
    var pB = makePerson(THREE, mats, { lean: 0.05, left: [-0.1, -0.1], right: [-1.0, 0.15] });
    pB.root.position.set(0.6, 0, 1.9); pB.root.rotation.y = 2.6; B.add(pB.root);
    var rayB = rayLine(B);

    /* ---- C: maintenance training in tight equipment --------------------- */
    var Cg = new THREE.Group(); scene.add(Cg);
    var gridC = new THREE.GridHelper(12, 24, C(colors.grid), C(colors.grid));
    gridC.material.transparent = true; gridC.material.opacity = 0.45; Cg.add(gridC);
    var cell = new THREE.Group(); cell.position.set(0.5, 0, -0.4); Cg.add(cell);
    [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]].forEach(function (p) {
      add(cell, new THREE.BoxGeometry(0.12, 2.5, 0.12), mats.solid, p[0], 1.25, p[1], true);
    });
    add(cell, new THREE.BoxGeometry(3.12, 0.12, 2.12), mats.solid, 0, 2.5, 0, true);
    add(cell, new THREE.BoxGeometry(3.0, 2.3, 0.05), mats.solid, 0, 1.2, -1.0);
    add(cell, new THREE.BoxGeometry(0.05, 2.3, 2.0), mats.solid, 1.5, 1.2, 0);
    add(cell, new THREE.BoxGeometry(3.0, 0.5, 2.0), mats.solid, 0, 0.25, 0, true);
    add(cell, new THREE.BoxGeometry(2.6, 0.08, 0.5), mats.solid, 0.1, 0.9, -0.45, true);
    // A small robot arm inside the cell.
    add(cell, new THREE.CylinderGeometry(0.22, 0.26, 0.3, 18), mats.solid, 0.7, 0.65, 0.25, true);
    var arm1 = add(cell, new THREE.BoxGeometry(0.14, 0.8, 0.14), mats.solid, 0.7, 1.15, 0.25, true);
    arm1.rotation.z = 0.35;
    var arm2 = add(cell, new THREE.BoxGeometry(0.6, 0.12, 0.12), mats.solid, 0.35, 1.55, 0.25, true);
    arm2.rotation.z = -0.25;
    // The part to service, a cue arrow above it, and the safe reach zone.
    var target = add(cell, new THREE.BoxGeometry(0.34, 0.24, 0.3), mats.cue, -0.55, 0.66, 0.1);
    var arrow = add(cell, new THREE.ConeGeometry(0.1, 0.24, 14), mats.cue, -0.55, 1.15, 0.1);
    arrow.rotation.x = Math.PI;
    var zone = add(cell, new THREE.BoxGeometry(1.1, 0.9, 1.3), mats.ghost, -0.55, 0.95, 0.35, true);
    var pC = makePerson(THREE, mats, { lean: 0.62, left: [-1.0, -0.12], right: [-1.35, 0.05] });
    pC.root.position.set(0.05, 0, 1.15); pC.root.rotation.y = Math.PI - 0.25; // faces into the cell
    Cg.add(pC.root);
    panel(Cg, -2.2, 1.7, 0.9, 0.6);

    // Keep the action left of centre: the portrait covers the lower right.
    A.position.x = -0.5; B.position.x = -1.0; Cg.position.x = -0.6;
    var groups = [A, B, Cg];
    var views = [
      { pos: [5.6, 3.3, 7.4], look: [0, 0.9, 0] },
      { pos: [5.0, 4.6, 9.4], look: [-0.6, 0.5, -0.8] },
      { pos: [-5.2, 3.4, 6.8], look: [0, 1.0, 0] }
    ];

    var titleEl = el.querySelector("[data-scene-title]");
    var stepEl = el.querySelector("[data-scene-step]");
    var legendEl = el.querySelector("[data-scene-legend]");
    var dots = el.querySelectorAll(".viz__steps i");
    var wipe = el.querySelector(".viz__wipe");
    var shown = -1;
    function label(i) {
      if (titleEl) titleEl.textContent = TRIO[i].title;
      if (stepEl) stepEl.textContent = (i + 1) + " of 3";
      if (legendEl) legendEl.innerHTML = TRIO[i].legend.map(function (l) {
        return '<span><i style="background:var(' + l[0] + ')"></i>' + l[1] + "</span>";
      }).join("");
      for (var d = 0; d < dots.length; d++) dots[d].classList.toggle("is-on", d === i);
    }

    var t = 0, target2 = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
    function onPointer(e) {
      var r = el.getBoundingClientRect();
      target2.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target2.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }
    el.addEventListener("pointermove", onPointer);
    el.addEventListener("pointerleave", function () { target2.x = 0; target2.y = 0; });

    var tmp = new THREE.Vector3();
    function update(dt) {
      t += dt;
      var i = Math.floor(t / SLOT) % 3, local = t % SLOT, s = local / SLOT;
      if (i !== shown) {
        shown = i; label(i);
        groups.forEach(function (g, k) { g.visible = k === i; });
      }
      if (wipe) wipe.style.opacity = String(Math.max(0, 1 - local / FADE, 1 - (SLOT - local) / FADE));

      pointer.x += (target2.x - pointer.x) * Math.min(1, dt * 3.2);
      pointer.y += (target2.y - pointer.y) * Math.min(1, dt * 3.2);
      var v = views[i], orbit = (s - 0.5) * 0.35 + pointer.x * 0.25;
      var cx = v.pos[0] * Math.cos(orbit) - v.pos[2] * Math.sin(orbit);
      var cz = v.pos[0] * Math.sin(orbit) + v.pos[2] * Math.cos(orbit);
      camera.position.set(cx, v.pos[1] + pointer.y * 0.4, cz);
      camera.lookAt(v.look[0], v.look[1], v.look[2]);
      var pulse = 0.55 + 0.45 * Math.sin(t * 4);

      if (i === 0) {
        // CAD to XR scan sweep through the machine, then point at the drum.
        var sweep = Math.min(1, s / 0.6), y = -0.05 + sweep * 4.3;
        var worldY = y * machine.scale.y + machine.position.y;
        below.constant = worldY; above.constant = -worldY;
        eq.scan.position.y = y; eq.scanEdge.position.y = y;
        eq.scanMat.opacity = sweep < 1 ? 0.11 : 0; eq.scanEdge.material.opacity = sweep < 1 ? 0.85 : 0;
        focusMat.opacity = s > 0.55 ? 0.35 * pulse : 0;
        rayA.visible = s > 0.5;
        focus.getWorldPosition(tmp); A.worldToLocal(tmp);
        A.updateMatrixWorld(true);
        aimRay(rayA, A.worldToLocal(handOf(pA, 1)), tmp);
      } else if (i === 1) {
        // Drag a virtual station onto its new footprint on the real floor.
        var k = Math.min(1, Math.max(0, (s - 0.15) / 0.55)), e = k * k * (3 - 2 * k);
        moving.position.set(2.1, 0.58 + Math.sin(e * Math.PI) * 0.25, -0.2 - e * 1.4);
        mats.cueSoft.opacity = 0.1 + 0.14 * pulse;
        B.updateMatrixWorld(true);
        aimRay(rayB, B.worldToLocal(handOf(pB, 1)), moving.position.clone().add(tmp.set(0, 0.2, 0.3)));
      } else {
        // Guide the trainee's reach to the part inside the cell.
        arrow.position.y = 1.15 + Math.sin(t * 3) * 0.08;
        target.material.opacity = 0.5 + 0.5 * pulse;
        zone.material.opacity = 0.22;
        pC.upper.rotation.x = 0.55 + Math.sin(s * Math.PI) * 0.12;
      }
    }

    function dispose() {
      el.removeEventListener("pointermove", onPointer);
      geos.forEach(function (g) { g.dispose(); });
      Object.keys(mats).forEach(function (k) { mats[k].dispose(); });
    }
    function recolor(next) {
      mats.body.color.set(next.solid); mats.solid.color.set(next.solid);
      mats.edge.color.set(next.wire); mats.ghost.color.set(next.wire);
      mats.visor.color.set(next.scan); mats.cue.color.set(next.scan);
      mats.cueSoft.color.set(next.scan); mats.ray.color.set(next.scan); focusMat.color.set(next.scan);
      eq.solidMat.color.set(next.solid); eq.wireMat.color.set(next.wire);
      eq.scanMat.color.set(next.scan); eq.scanEdge.material.color.set(next.scan);
      gridA.material.color.set(next.grid); gridC.material.color.set(next.grid);
      rim.color.set(next.wire);
    }
    return { scene: scene, camera: camera, update: update, dispose: dispose,
             recolor: recolor, clipping: true, staticFrameAt: 6.5 };
  }

  /* ======================================================================
     Mounting, lifecycle and the render loop
     ====================================================================== */
  var BUILDERS = { equipment: mountEquipment, lattice: mountLattice, trio: mountTrio };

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
