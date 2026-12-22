// Night: a dark sky with stars, and the windows lit. Day is the map as it is. Which it is
// follows the sun at the campus, with dusk and dawn in between, unless set by hand.
// From Manav Shah's HackAthlone night (src/hackathlone/night.js), without the
// event's lights, banners and drone show.

import * as THREE from 'three';
import { litArt } from './shapes.js';
import { windowGlass } from './inside.js';

const TURN = 1.6; // seconds from day to night
const colour = (hex) => new THREE.Color(hex);

export function createNight({ scene, sun, shells }) {
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  const uNight = { value: 0 }, uTime = { value: 0 };
  const day = { sky: ['#a9cdea', '#e4eef6', '#e4eef6'].map(colour), fog: scene.fog.color.clone(), hemi: hemi.color.clone(), low: hemi.groundColor.clone(), hemiI: hemi.intensity, sun: sun.color.clone(), sunI: sun.intensity };
  // under cloud (src/life/weather.js): a grey sky and haze, a weaker sun
  const grey = { sky: ['#8f99a3', '#b9c0c6', '#c4c9cd'].map(colour), fog: colour('#bec4c9') };
  let gloom = 0, flash = 0;
  const dark = { sky: ['#040817', '#0d1a40', '#22386f'].map(colour), fog: colour('#16244d'), hemi: colour('#8ea9f5'), low: colour('#39477e'), hemiI: 0.68, sun: colour('#a9bdff'), sunI: 0.38 };

  // ------------------------------------------------------------------ the sky
  const skyCanvas = scene.background.image, pen = skyCanvas.getContext('2d');
  const mix = new THREE.Color(), white = colour('#eef2ff');
  function paintSky(k) {
    const g = pen.createLinearGradient(0, 0, 0, 256);
    [0, 0.55, 1].forEach((at, i) => g.addColorStop(at, `#${mix.copy(day.sky[i]).lerp(grey.sky[i], gloom).lerp(dark.sky[i], k).lerp(white, flash * 0.5).getHexString()}`));
    pen.fillStyle = g;
    pen.fillRect(0, 0, 4, 256);
    scene.background.needsUpdate = true;
  }
  const stars = (() => {
    const pos = [];
    let seed = 5;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 700; i++) { const a = r() * 6.283, y = 0.06 + r() * 0.9, l = Math.sqrt(1 - y * y); pos.push(Math.sin(a) * l * 3000, y * 3000, Math.cos(a) * l * 3000); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe8ff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  })();
  stars.name = 'stars';

  // ------------------------------------------------------------------ windows: the glass painted on the walls glows
  function glowing(m) {
    if (!m?.isMeshLambertMaterial || m.userData.glowing) return;
    m.userData.glowing = true;
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      before?.call(m, sh, r);
      sh.uniforms.uNight = uNight;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uNight;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
vec3 pane = diffuseColor.rgb;
float isGlass = step(pane.g * 1.28, pane.b) * step(pane.r * 1.85, pane.b) * smoothstep(0.022, 0.05, pane.g);
vec3 cell = floor(vec3(vAt.x / 2.9, vAt.y / 3.6, vAt.z / 2.9));
float lit = step(0.34, fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))) * 43758.5453));
totalEmissiveRadiance += uNight * isGlass * (0.12 + lit * 0.88) * vec3(1.0, 0.74, 0.4) * (0.42 + pane.g);`);
    };
    m.needsUpdate = true;
  }
  let ready = false;
  const prepare = () => {
    if (ready) return;
    ready = true;
    for (const { group } of shells.values()) group.traverse((o) => { for (const m of [].concat(o.material || [])) glowing(m); });
  };

  scene.add(stars);

  const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

  // ------------------------------------------------------------------ the change itself
  // to: how dark it is heading for, 0 day to 1 night; in between at dusk and dawn.
  // By default it follows the sun at the campus (src/life/sun.js, through follow()); the
  // switch sets day or night by hand until the sun next rises or sets.
  let to = 0, night = 0, manual = false, side = null;
  const listeners = [];
  function aim(k, now) {
    const was = to > 0.5;
    to = k;
    document.body.classList.toggle('is-night', to > 0.5);
    if (to > 0) prepare();
    if (now) { night = to; apply(ease(night)); }
    if (was !== to > 0.5 || now) listeners.forEach((f) => f());
  }
  function apply(k) {
    uNight.value = k;
    paintSky(k);
    scene.fog.color.copy(day.fog).lerp(grey.fog, gloom).lerp(dark.fog, k);
    hemi.color.copy(day.hemi).lerp(dark.hemi, k);
    hemi.groundColor.copy(day.low).lerp(dark.low, k);
    const hemiDay = day.hemiI * (1 - 0.12 * gloom), sunDay = day.sunI * (1 - 0.65 * gloom);
    hemi.intensity = hemiDay + (dark.hemiI - hemiDay) * k + flash * 1.6;
    sun.color.copy(day.sun).lerp(dark.sun, k);
    sun.intensity = sunDay + (dark.sunI - sunDay) * k;
    stars.material.opacity = k * 0.9 * (1 - gloom);
    stars.visible = k > 0.01 && gloom < 0.95;
    for (const m of litArt) m.emissiveIntensity = 0.62 * k;
    windowGlass.color.setRGB(1 - 0.86 * k, 1 - 0.83 * k, 1 - 0.7 * k);
  }
  return {
    get on() { return to > 0.5; },
    /** Whether day or night was set by hand rather than by the sun. */
    get manual() { return manual; },
    /** Day or night by hand. */
    set(on, now = false) { manual = true; aim(on ? 1 : 0, now); listeners.forEach((f) => f()); },
    /** How dark the sun says it is (0 to 1). A choice made by hand stands until the sun rises or sets. */
    follow(k, now = false) {
      const dark = k > 0.5;
      if (manual && side !== null && dark !== side) manual = false;
      side = dark;
      if (!manual) aim(k, now);
    },
    /** Back to following the sun. */
    unpin() { manual = false; side = null; listeners.forEach((f) => f()); },
    /** Call f whenever it turns day or night, or the choice is made by hand. */
    listen(f) { listeners.push(f); },
    refresh: () => apply(ease(night)),
    /** How grey the weather makes the day (0 to 1), and a lightning flash (0 to 1). */
    weather(g, f) { gloom = g; flash = f; apply(ease(night)); },
    update(dt) {
      uTime.value += dt;
      if (night !== to) { night = to > night ? Math.min(to, night + dt / TURN) : Math.max(to, night - dt / TURN); apply(ease(night)); }
    },
  };
}
