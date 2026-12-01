/* Walkable 3D rooms for news posts (no build step, ES module).

   Markup:
   <figure class="walk3d" data-model="assets/models/x.glb" data-start="x,y,z" data-look="yaw">
     <div class="walk3d__stage"><img …poster…><button class="btn walk3d__go">Walk through in 3D</button></div>
     <div class="walk3d__lights" hidden>…sliders with data-ctl="intensity|hue|r|g|b" …</div>
     <figcaption>…</figcaption>
   </figure>

   Optional on the figure:
     data-avatar="assets/models/a.glb" data-avatar-at="x,z,yawDegrees"   an animated figure on the floor
     data-screens='[{"img":"…","r":2.77,"y":1.02,"h":0.58,"a":0.29,"at":180}]'   images on curved screens
     data-cams='[[x,y,z, lookX,lookY,lookZ, fov]]'   small live "virtual camera" monitors

   Nothing heavy loads until the button is pressed. Laptop: click the view, then
   WASD or arrow keys to walk, mouse to look, Esc to let go. Phone: joystick at
   the bottom left to walk, drag anywhere else to look. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const EYE = 1.6, SPEED = 2.2, RUN = 2;

function num(list, d) {
  return (list || "").split(",").map((v, i) => (v.trim() === "" ? d[i] : Number(v)));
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

// The director's desk: one intensity, a hue slider and R, G, B sliders for all four lights.
function wireDesk(panel, rig) {
  if (!panel) return;
  panel.hidden = false;
  const ctl = (k) => panel.querySelector('[data-ctl="' + k + '"]');
  const rgb = () => ["r", "g", "b"].map((k) => Number(ctl(k).value));
  const setRGB = (v) => ["r", "g", "b"].forEach((k, i) => { ctl(k).value = v[i].toFixed(2); });
  const syncHue = () => { const [h, s] = toHSV(...rgb()); if (s > 0.01) ctl("hue").value = h.toFixed(3); };
  const apply = () => {
    const [r, g, b] = rgb();
    rig.lights.forEach((l) => {
      l.intensity = Number(ctl("intensity").value);
      l.color.setRGB(r, g, b, THREE.SRGBColorSpace);
    });
    panel.querySelectorAll("input[type=range]").forEach((el) => {
      const o = el.parentElement.querySelector("output");
      if (o) o.textContent = Number(el.value).toFixed(2);
    });
    const sw = panel.querySelector(".walk3d__swatch");
    if (sw) sw.style.background = "rgb(" + [r, g, b].map((v) => Math.round(v * 255)).join(",") + ")";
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

function addScreens(scene, list) {
  const tl = new THREE.TextureLoader();
  list.forEach((sc) => {
    const at = THREE.MathUtils.degToRad(sc.at || 0);
    const geo = new THREE.CylinderGeometry(sc.r, sc.r, sc.h, 32, 1, true, at - sc.a, sc.a * 2);
    const tex = tl.load(sc.img);
    tex.colorSpace = THREE.SRGBColorSpace;
    // Seen from inside the ring, so flip it to read the right way round.
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, toneMapped: false }));
    mesh.position.y = sc.y;
    scene.add(mesh);
  });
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
  const cam = new THREE.PerspectiveCamera(70, 16 / 10, 0.05, 500);
  cam.rotation.order = "YXZ";
  const json = (k) => { try { return JSON.parse(fig.getAttribute(k) || "[]"); } catch (_) { return []; } };

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(fig.getAttribute("data-model"), (gltf) => {
    const room = gltf.scene;
    // Walls modelled as single faces still show from inside the room.
    room.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { m.side = THREE.DoubleSide; }); });
    scene.add(room);
    const box = new THREE.Box3().setFromObject(room);
    const rig = buildLights(scene, box);
    wireDesk(fig.querySelector(".walk3d__lights"), rig);
    addScreens(scene, json("data-screens"));
    const c = box.getCenter(new THREE.Vector3());

    // An animated figure standing on the floor.
    let mixer = null;
    const av = fig.getAttribute("data-avatar");
    if (av) loader.load(av, (g) => {
      const [ax, az, ay] = num(fig.getAttribute("data-avatar-at"), [c.x, c.z, 0]);
      const down = new THREE.Raycaster(new THREE.Vector3(ax, box.min.y + 1.2, az), new THREE.Vector3(0, -1, 0));
      const floor = down.intersectObject(room, true)[0];
      g.scene.position.set(ax, floor ? floor.point.y : box.min.y, az);
      g.scene.rotation.y = THREE.MathUtils.degToRad(ay);
      g.scene.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
      scene.add(g.scene);
      if (g.animations.length) { mixer = new THREE.AnimationMixer(g.scene); mixer.clipAction(g.animations[0]).play(); }
      fig.dispatchEvent(new CustomEvent("walk3d:avatar"));
    });

    // Virtual cameras, shown as small live monitors.
    const cams = json("data-cams").map((v) => {
      const k = new THREE.PerspectiveCamera(v[6] || 50, 16 / 9, 0.05, 200);
      k.position.set(v[0], v[1], v[2]);
      k.lookAt(v[3], v[4], v[5]);
      return k;
    });

    const [sx, sy, sz] = num(fig.getAttribute("data-start"), [c.x, box.min.y + EYE, c.z]);
    cam.position.set(sx, sy, sz);
    cam.rotation.y = Number(fig.getAttribute("data-look") || 0);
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
    const monitors = cams.map((_, i) => {
      const m = document.createElement("div");
      m.className = "walk3d__mon";
      m.setAttribute("aria-hidden", "true");
      m.innerHTML = "<span>CAM " + (i + 1) + "</span>";
      stage.appendChild(m);
      return m;
    });
    const pip = [];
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

    let W = 1, H = 1;
    const size = () => {
      W = stage.clientWidth; H = stage.clientHeight;
      renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
      // Camera monitors down the right edge, under the full screen button.
      const mw = Math.round(Math.max(104, Math.min(220, W * 0.22))), mh = Math.round(mw * 9 / 16);
      pip.length = 0;
      monitors.forEach((m, i) => {
        const top = 58 + i * (mh + 10), left = W - mw - 10;
        Object.assign(m.style, { width: mw + "px", height: mh + "px", top: top + "px", left: left + "px" });
        pip.push([left, H - top - mh, mw, mh]);
      });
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
      if (mixer) mixer.update(dt);
      let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.y;
      let s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + stick.x;
      if (keys.arrowleft) cam.rotation.y += 1.8 * dt;
      if (keys.arrowright) cam.rotation.y -= 1.8 * dt;
      if (f || s) {
        const v = SPEED * (keys.shift ? RUN : 1) * dt;
        cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        side.crossVectors(fwd, cam.up).normalize();
        cam.position.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
        cam.position.x = Math.max(lim.x0, Math.min(lim.x1, cam.position.x));
        cam.position.z = Math.max(lim.z0, Math.min(lim.z1, cam.position.z));
      }
      renderer.setViewport(0, 0, W, H);
      renderer.render(scene, cam);
      if (pip.length) {
        renderer.setScissorTest(true);
        cams.forEach((k, i) => {
          const [x, y, pw, ph] = pip[i];
          renderer.setViewport(x, y, pw, ph);
          renderer.setScissor(x, y, pw, ph);
          renderer.render(scene, k);
        });
        renderer.setScissorTest(false);
      }
    });
    fig.walk3d = { cam, scene, renderer, cams };
    fig.dispatchEvent(new CustomEvent("walk3d:ready"));
  }, undefined, () => {
    go.disabled = false;
    go.textContent = "Could not load the room, tap to retry";
  });
}

document.querySelectorAll(".walk3d").forEach((fig) => {
  const go = fig.querySelector(".walk3d__go");
  if (go) go.addEventListener("click", () => start(fig), { once: true });
});
