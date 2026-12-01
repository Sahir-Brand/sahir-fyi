/* Walkable 3D rooms for news posts (no build step, ES module).

   Markup:
   <figure class="walk3d" data-model="assets/models/x.glb" data-start="x,y,z" data-look="yaw">
     <div class="walk3d__stage"><img …poster…><button class="btn walk3d__go">Walk through in 3D</button></div>
     <div class="walk3d__lights" hidden>…sliders with data-light="key|fill|back|cyc" …</div>
     <figcaption>…</figcaption>
   </figure>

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
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const top = box.max.y - 0.2;
  const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x2a2f3a, 0.55);
  scene.add(hemi);
  const mk = (color, x, z, intensity) => {
    const l = new THREE.SpotLight(color, intensity, 0, Math.PI / 3.2, 0.5, 1.2);
    l.position.set(x, top, z);
    l.target.position.set(c.x, box.min.y, c.z);
    scene.add(l, l.target);
    return l;
  };
  const r = Math.max(s.x, s.z) * 0.35;
  const groups = {
    key: [mk(0xfff1dc, c.x - r, c.z + r, 40)],
    fill: [mk(0xdce8ff, c.x + r, c.z + r, 18)],
    back: [mk(0xffffff, c.x, c.z - r, 24)],
    cyc: [new THREE.AmbientLight(0x6b7cff, 0.25)],
  };
  scene.add(groups.cyc[0]);
  return { hemi, groups, base: { key: 40, fill: 18, back: 24, cyc: 0.25 } };
}

function wirePanel(panel, rig) {
  if (!panel) return;
  panel.hidden = false;
  const apply = () => {
    panel.querySelectorAll("[data-light]").forEach((row) => {
      const g = row.getAttribute("data-light");
      const on = row.querySelector("input[type=checkbox]");
      const dim = row.querySelector("input[type=range]");
      const col = row.querySelector("input[type=color]");
      rig.groups[g].forEach((l) => {
        l.visible = !on || on.checked;
        if (dim) l.intensity = rig.base[g] * Number(dim.value) / 100;
        if (col) l.color.set(col.value);
      });
    });
  };
  panel.addEventListener("input", apply);
  panel.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = JSON.parse(b.getAttribute("data-preset"));
      Object.keys(p).forEach((g) => {
        const row = panel.querySelector('[data-light="' + g + '"]');
        if (!row) return;
        const [level, color] = p[g];
        const on = row.querySelector("input[type=checkbox]");
        const dim = row.querySelector("input[type=range]");
        const col = row.querySelector("input[type=color]");
        if (on) on.checked = level > 0;
        if (dim) dim.value = level;
        if (col && color) col.value = color;
      });
      apply();
    })
  );
  apply();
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

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(fig.getAttribute("data-model"), (gltf) => {
    const room = gltf.scene;
    // Walls modelled as single faces still show from inside the room.
    room.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { m.side = THREE.DoubleSide; }); });
    scene.add(room);
    const box = new THREE.Box3().setFromObject(room);
    const rig = buildLights(scene, box);
    wirePanel(fig.querySelector(".walk3d__lights"), rig);
    const c = box.getCenter(new THREE.Vector3());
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
      renderer.render(scene, cam);
    });
    fig.walk3d = { cam, scene, renderer };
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
