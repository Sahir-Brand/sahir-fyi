/* Walkable 3D rooms for news posts (no build step, ES module).

   Markup:
   <figure class="walk3d" data-model="assets/models/x.glb" data-start="x,y,z" data-look="yaw,pitch">
     <div class="walk3d__stage"><img …poster…><button class="btn walk3d__go">Walk through in 3D</button></div>
     <div class="walk3d__lights" hidden>…sliders with data-ctl="intensity|hue|r|g|b" …</div>
     <figcaption>…</figcaption>
   </figure>

   Optional on the figure:
     data-avatar="a.glb" data-avatar-at="x,z,yawDegrees" data-avatar-scale="0.42"   an animated figure on the floor
     data-screens='[{"img":"…","r":2.77,"y":1.02,"h":0.58,"a":0.29,"at":180}]'     images on curved screens
     data-cams="[[x,y,z, lookX,lookY,lookZ, fov]]"                                 virtual cameras in this room
     data-desk-lit            this room's lights follow the lighting desk
     data-feed="#figureId" data-monitor="x,y,z,radius,halfAngle,height,yawDeg"
                              show that room's virtual cameras live on a curved monitor in this room

   The lighting desk can sit under any figure; it drives every room marked data-desk-lit,
   both in its own view and in any monitor feed, the way the director's desk did in Unity.

   Nothing heavy loads until the button is pressed. Laptop: click the view, then
   WASD or arrow keys to walk, mouse to look, Esc to let go. Phone: joystick at
   the bottom left to walk, drag anywhere else to look. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const EYE = 1.6, SPEED = 2.2, RUN = 2;

function num(list, d) {
  return (list || "").split(",").map((v, i) => (v.trim() === "" || v === undefined ? d[i] : Number(v)));
}
function json(el, k) {
  try { return JSON.parse(el.getAttribute(k) || "[]"); } catch (_) { return []; }
}

/* The lighting desk state, shared by every lit room on the page. */
const desk = { i: 1, rgb: [1, 1, 1], subs: new Set() };
function setDesk(i, rgb) {
  desk.i = i; desk.rgb = rgb;
  desk.subs.forEach((f) => f());
}

function buildLights(scene, box) {
  const c = box.getCenter(new THREE.Vector3());
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2f3a, 0.6));
  // Four directional lights, the same rig the Unity LightManager drove.
  const lights = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => {
    const l = new THREE.DirectionalLight(0xffffff, 1);
    l.position.set(c.x + x * 4, box.max.y + 3, c.z + z * 4);
    l.target.position.copy(c);
    scene.add(l, l.target);
    return l;
  });
  return { lights };
}
function followDesk(rig) {
  const apply = () => rig.lights.forEach((l) => {
    l.intensity = desk.i;
    l.color.setRGB(desk.rgb[0], desk.rgb[1], desk.rgb[2], THREE.SRGBColorSpace);
  });
  desk.subs.add(apply);
  apply();
}

// Unity's Color.RGBToHSV and Color.HSVToRGB, on 0..1 values.
function toHSV(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, mx ? d / mx : 0, mx];
}
function toRGB(h, s, v) {
  const f = (n) => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)];
}

// The director's desk: one intensity, a hue slider and R, G, B sliders for all four studio lights.
function wireDesk(panel) {
  if (!panel || panel.dataset.wired) return;
  panel.dataset.wired = "1";
  panel.hidden = false;
  const ctl = (k) => panel.querySelector('[data-ctl="' + k + '"]');
  const rgb = () => ["r", "g", "b"].map((k) => Number(ctl(k).value));
  const setRGB = (v) => ["r", "g", "b"].forEach((k, i) => { ctl(k).value = v[i].toFixed(2); });
  const syncHue = () => { const [h, s] = toHSV(...rgb()); if (s > 0.01) ctl("hue").value = h.toFixed(3); };
  const apply = () => {
    const c = rgb();
    setDesk(Number(ctl("intensity").value), c);
    panel.querySelectorAll("input[type=range]").forEach((el) => {
      const o = el.parentElement.querySelector("output");
      if (o) o.textContent = Number(el.value).toFixed(2);
    });
    const sw = panel.querySelector(".walk3d__swatch");
    if (sw) sw.style.background = "rgb(" + c.map((v) => Math.round(v * 255)).join(",") + ")";
  };
  panel.addEventListener("input", (e) => {
    const k = e.target.getAttribute("data-ctl");
    if (k === "hue") {
      // SetLightHue: keep saturation and value, change only the hue.
      let [, s, v] = toHSV(...rgb());
      if (s < 0.05) s = 0.6; // pure white has no hue to turn, so give it some colour
      setRGB(toRGB(Number(e.target.value), s, v || 1));
    } else if (k === "r" || k === "g" || k === "b") {
      syncHue();
    }
    apply();
  });
  panel.querySelectorAll("[data-preset]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const p = JSON.parse(btn.getAttribute("data-preset"));
      ctl("intensity").value = p.i;
      setRGB(p.rgb);
      syncHue();
      apply();
    })
  );
  apply();
}

function curvedScreen(r, a, h, at, map) {
  const geo = new THREE.CylinderGeometry(r, r, h, 32, 1, true, THREE.MathUtils.degToRad(at || 0) - a, a * 2);
  // Seen from inside the curve, so flip the picture to read the right way round.
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = -1;
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, toneMapped: false }));
}

/* Load a room with its lights, screens and avatar into a scene. */
function loadRoom(loader, src, scene, done, fail) {
  loader.load(src.getAttribute("data-model"), (gltf) => {
    const room = gltf.scene;
    // Walls modelled as single faces still show from inside the room.
    room.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { m.side = THREE.DoubleSide; }); });
    scene.add(room);
    const box = new THREE.Box3().setFromObject(room);
    const c = box.getCenter(new THREE.Vector3());
    const rig = buildLights(scene, box);
    if (src.hasAttribute("data-desk-lit")) followDesk(rig);

    const tl = new THREE.TextureLoader();
    json(src, "data-screens").forEach((sc) => {
      const tex = tl.load(sc.img);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = curvedScreen(sc.r, sc.a, sc.h, sc.at, tex);
      m.position.y = sc.y;
      scene.add(m);
    });

    const out = { room, box, c, mixer: null };
    const av = src.getAttribute("data-avatar");
    if (av) loader.load(av, (g) => {
      const [ax, az, ay] = num(src.getAttribute("data-avatar-at"), [c.x, c.z, 0]);
      const k = Number(src.getAttribute("data-avatar-scale") || 1);
      const down = new THREE.Raycaster(new THREE.Vector3(ax, box.min.y + 1.2, az), new THREE.Vector3(0, -1, 0));
      const floor = down.intersectObject(room, true)[0];
      g.scene.scale.setScalar(k);
      g.scene.position.set(ax, floor ? floor.point.y : box.min.y, az);
      g.scene.rotation.y = THREE.MathUtils.degToRad(ay);
      g.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
      scene.add(g.scene);
      if (g.animations.length) { out.mixer = new THREE.AnimationMixer(g.scene); out.mixer.clipAction(g.animations[0]).play(); }
      src.dispatchEvent(new CustomEvent("walk3d:avatar"));
    });
    done(out);
  }, undefined, fail);
}

function makeCams(src, aspect) {
  return json(src, "data-cams").map((v) => {
    const k = new THREE.PerspectiveCamera(v[6] || 50, aspect, 0.02, 200);
    k.position.set(v[0], v[1], v[2]);
    k.lookAt(v[3], v[4], v[5]);
    return k;
  });
}

/* A live feed of another room's virtual cameras, shown on a curved monitor in this room. */
function addFeed(fig, loader, scene) {
  const sel = fig.getAttribute("data-feed");
  const src = sel && document.querySelector(sel);
  if (!src) return null;
  const [mx, my, mz, r, a, h, yaw] = num(fig.getAttribute("data-monitor"), [0, 1, 0, 1, 0.5, 0.3, 180]);
  const W = 1024, H = Math.round(W * h / (2 * a * r) / 2) * 2 || 256;
  const rt = new THREE.WebGLRenderTarget(W, H);
  const screen = curvedScreen(r, a, h, yaw, rt.texture);
  // The curve's centre sits on the viewer's side of the monitor.
  const yr = THREE.MathUtils.degToRad(yaw);
  screen.position.set(mx - Math.sin(yr) * r, my, mz - Math.cos(yr) * r);
  scene.add(screen);
  const feed = { scene: new THREE.Scene(), rt, W, H, cams: [], room: null };
  feed.scene.background = new THREE.Color(0x0b1020);
  feed.cams = makeCams(src, W / Math.max(1, json(src, "data-cams").length) / H);
  loadRoom(loader, src, feed.scene, (room) => { feed.room = room; });
  return feed;
}

function start(fig) {
  const stage = fig.querySelector(".walk3d__stage");
  const go = fig.querySelector(".walk3d__go");
  go.disabled = true;
  go.textContent = "Loading the room…";

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: fig.hasAttribute("data-capture") });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.className = "walk3d__canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", fig.getAttribute("data-alt") || "Walkable 3D room");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1020);
  const cam = new THREE.PerspectiveCamera(70, 16 / 10, 0.02, 500);
  cam.rotation.order = "YXZ";

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loadRoom(loader, fig, scene, (main) => {
    const { box, c } = main;
    wireDesk(fig.querySelector(".walk3d__lights"));
    const feed = addFeed(fig, loader, scene);

    const [sx, sy, sz] = num(fig.getAttribute("data-start"), [c.x, box.min.y + EYE, c.z]);
    const [yaw, pitch] = num(fig.getAttribute("data-look"), [0, 0]);
    cam.position.set(sx, sy, sz);
    cam.rotation.set(pitch, yaw, 0);
    // Walk at a pace that suits the room's scale.
    const speed = SPEED * Math.max(0.35, Math.min(1, (sy - box.min.y) / EYE));
    const pad = 0.3;
    const lim = { x0: box.min.x + pad, x1: box.max.x - pad, z0: box.min.z + pad, z1: box.max.z - pad };

    stage.querySelectorAll("img").forEach((i) => i.remove());
    stage.prepend(canvas);
    go.remove();
    stage.insertAdjacentHTML("beforeend",
      '<p class="walk3d__hint">Click, then WASD to walk and the mouse to look. Esc to stop.</p>' +
      '<div class="walk3d__stick" aria-hidden="true"><span></span></div>' +
      '<button class="walk3d__full" type="button" aria-label="Full screen">' +
      '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg></button>');
    fig.classList.add("is-live");
    const hint = stage.querySelector(".walk3d__hint");
    const hideHint = () => hint && hint.classList.add("is-gone");
    setTimeout(hideHint, 7000);
    canvas.addEventListener("pointerdown", hideHint, { once: true });

    const keys = {};
    const stick = { x: 0, y: 0 };
    const onKey = (e, v) => {
      if (document.pointerLockElement !== canvas && document.activeElement !== canvas) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
        keys[k] = v;
        if (k.startsWith("arrow")) e.preventDefault();
      }
    };
    window.addEventListener("keydown", (e) => onKey(e, true));
    window.addEventListener("keyup", (e) => onKey(e, false));
    canvas.addEventListener("click", () => {
      canvas.focus();
      if (matchMedia("(pointer: fine)").matches && canvas.requestPointerLock) canvas.requestPointerLock();
    });
    const look = (dx, dy, k) => {
      cam.rotation.y -= dx * k;
      cam.rotation.x = Math.max(-1.3, Math.min(1.3, cam.rotation.x - dy * k));
    };
    document.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement === canvas) look(e.movementX, e.movementY, 0.0022);
    });

    // Touch: joystick on the left, drag to look elsewhere.
    const stickEl = stage.querySelector(".walk3d__stick"), knob = stickEl.firstElementChild;
    let stickId = null, lookId = null, lx = 0, ly = 0, ox = 0, oy = 0;
    stickEl.addEventListener("pointerdown", (e) => {
      stickId = e.pointerId;
      const r = stickEl.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2;
      try { stickEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    stickEl.addEventListener("pointermove", (e) => {
      if (e.pointerId !== stickId) return;
      const dx = e.clientX - ox, dy = e.clientY - oy, m = Math.min(1, Math.hypot(dx, dy) / 40) || 0;
      const a = Math.atan2(dy, dx);
      stick.x = Math.cos(a) * m; stick.y = Math.sin(a) * m;
      knob.style.transform = "translate(" + stick.x * 28 + "px," + stick.y * 28 + "px)";
    });
    const endStick = (e) => { if (e.pointerId === stickId) { stickId = null; stick.x = stick.y = 0; knob.style.transform = ""; } };
    stickEl.addEventListener("pointerup", endStick);
    stickEl.addEventListener("pointercancel", endStick);
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerId !== lookId) return;
      look(e.clientX - lx, e.clientY - ly, 0.005); lx = e.clientX; ly = e.clientY;
    });
    canvas.addEventListener("pointerup", (e) => { if (e.pointerId === lookId) lookId = null; });

    stage.querySelector(".walk3d__full").addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen();
    });

    const size = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    };
    new ResizeObserver(size).observe(stage);
    size();

    let visible = true;
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(stage);
    const clock = new THREE.Clock();
    const fwd = new THREE.Vector3(), side = new THREE.Vector3();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!visible) return;
      if (main.mixer) main.mixer.update(dt);
      let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.y;
      let s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + stick.x;
      if (keys.arrowleft) cam.rotation.y += 1.8 * dt;
      if (keys.arrowright) cam.rotation.y -= 1.8 * dt;
      if (f || s) {
        const v = speed * (keys.shift ? RUN : 1) * dt;
        cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        side.crossVectors(fwd, cam.up).normalize();
        cam.position.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
        cam.position.x = Math.max(lim.x0, Math.min(lim.x1, cam.position.x));
        cam.position.z = Math.max(lim.z0, Math.min(lim.z1, cam.position.z));
      }
      // The monitor feed: each virtual camera takes its share of the screen.
      if (feed && feed.room) {
        if (feed.room.mixer) feed.room.mixer.update(dt);
        const n = feed.cams.length || 1, pw = feed.W / n;
        feed.rt.scissorTest = true;
        feed.cams.forEach((k, i) => {
          feed.rt.viewport.set(i * pw, 0, pw, feed.H);
          feed.rt.scissor.set(i * pw, 0, pw, feed.H);
          renderer.setRenderTarget(feed.rt);
          renderer.render(feed.scene, k);
        });
        renderer.setRenderTarget(null);
      }
      renderer.render(scene, cam);
    });
    fig.walk3d = { cam, scene, renderer, feed };
    fig.dispatchEvent(new CustomEvent("walk3d:ready"));
  }, () => {
    go.disabled = false;
    go.textContent = "Could not load the room, tap to retry";
  });
}

document.querySelectorAll(".walk3d").forEach((fig) => {
  const go = fig.querySelector(".walk3d__go");
  if (go) go.addEventListener("click", () => start(fig), { once: true });
});
