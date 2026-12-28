// The weather at the campus, live: what it is like outside right now, from Open-Meteo
// (open-meteo.com, data CC BY 4.0, free for non-commercial use), checked again every 15 minutes.
// Outside, clouds grey the sky and dim the sun, rain, drizzle and snow fall at the rate the
// forecast gives, the wind slants them, fog closes in and a thunderstorm flashes now and then.
// A badge on screen says what it is, the same in every view. If the weather cannot be
// fetched, the map stays as it was and the badge says so. ?weather=rain (clear, cloudy,
// drizzle, rain, snow, fog, thunder) shows a weather by hand, as do the buttons in the badge.

import * as THREE from 'three';
import { CAMPUS, darkness, sunHeight, sunTimes } from './sun.js';

const AT = CAMPUS;
const EVERY = 15 * 60 * 1000;
const SOURCE = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
  latitude: AT.lat, longitude: AT.lon, timezone: 'Europe/Dublin', forecast_hours: 7,
  current: 'is_day,temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility',
  hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
});

// ------------------------------------------------------------------ what the codes mean
// WMO weather codes, as Open-Meteo gives them: [words, kind, how heavy from 0 to 1]
const CODES = {
  0: ['Clear', 'clear', 0], 1: ['Mainly clear', 'clear', 0], 2: ['Partly cloudy', 'partly', 0], 3: ['Overcast', 'cloudy', 0],
  45: ['Fog', 'fog', 0], 48: ['Freezing fog', 'fog', 0],
  51: ['Light drizzle', 'drizzle', 0.3], 53: ['Drizzle', 'drizzle', 0.5], 55: ['Heavy drizzle', 'drizzle', 0.7], 56: ['Freezing drizzle', 'drizzle', 0.4], 57: ['Freezing drizzle', 'drizzle', 0.7],
  61: ['Light rain', 'rain', 0.4], 63: ['Rain', 'rain', 0.7], 65: ['Heavy rain', 'rain', 1], 66: ['Freezing rain', 'rain', 0.5], 67: ['Freezing rain', 'rain', 0.9],
  71: ['Light snow', 'snow', 0.4], 73: ['Snow', 'snow', 0.7], 75: ['Heavy snow', 'snow', 1], 77: ['Snow grains', 'snow', 0.3],
  80: ['Light showers', 'rain', 0.45], 81: ['Showers', 'rain', 0.75], 82: ['Heavy showers', 'rain', 1], 85: ['Snow showers', 'snow', 0.6], 86: ['Heavy snow showers', 'snow', 1],
  95: ['Thunderstorm', 'thunder', 0.9], 96: ['Thunderstorm with hail', 'thunder', 1], 99: ['Thunderstorm with hail', 'thunder', 1],
};
const describe = (code) => CODES[code] || ['Unknown', 'cloudy', 0];

/** Weather to show by hand: the codes and readings it stands for. */
const TRY = {
  clear: { weather_code: 0, cloud_cover: 5, wind_speed_10m: 8, wind_direction_10m: 240, visibility: 40000 },
  cloudy: { weather_code: 3, cloud_cover: 100, wind_speed_10m: 14, wind_direction_10m: 240, visibility: 25000 },
  drizzle: { weather_code: 53, cloud_cover: 100, wind_speed_10m: 16, wind_direction_10m: 250, visibility: 9000 },
  rain: { weather_code: 63, cloud_cover: 100, wind_speed_10m: 24, wind_direction_10m: 250, visibility: 6000 },
  snow: { weather_code: 73, cloud_cover: 100, wind_speed_10m: 10, wind_direction_10m: 20, visibility: 2500 },
  fog: { weather_code: 45, cloud_cover: 100, wind_speed_10m: 4, wind_direction_10m: 200, visibility: 350 },
  thunder: { weather_code: 95, cloud_cover: 100, wind_speed_10m: 35, wind_direction_10m: 230, visibility: 5000 },
};

const ICONS = {
  clear: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  partly: '<path d="M8.5 3.5v1.6M3.6 8.4h1.6M5 5l1.1 1.1M13 5.9l1-1M6 12.3a3.6 3.6 0 1 1 6.3-3.5"/><path d="M8 19.5h9.5a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.4 1.3A2.9 2.9 0 0 0 8 19.5z"/>',
  cloudy: '<path d="M7 18.5h10.5a4 4 0 0 0 0-8 5.6 5.6 0 0 0-10.7 1.6A3.2 3.2 0 0 0 7 18.5z"/>',
  fog: '<path d="M7 12.5h10.5a3.6 3.6 0 0 0 0-7.2 5 5 0 0 0-9.6 1.4A2.9 2.9 0 0 0 7 12.5zM4 16h16M6 19.5h12"/>',
  drizzle: '<path d="M7 14.5h10.5a3.8 3.8 0 0 0 0-7.6 5.3 5.3 0 0 0-10.2 1.5A3 3 0 0 0 7 14.5zM9 17.5v1M12.5 17.5v1M16 17.5v1"/>',
  rain: '<path d="M7 13.5h10.5a3.8 3.8 0 0 0 0-7.6 5.3 5.3 0 0 0-10.2 1.5A3 3 0 0 0 7 13.5zM8.5 16.5l-1 3M12.5 16.5l-1 3M16.5 16.5l-1 3"/>',
  snow: '<path d="M7 13.5h10.5a3.8 3.8 0 0 0 0-7.6 5.3 5.3 0 0 0-10.2 1.5A3 3 0 0 0 7 13.5z"/><circle cx="8.5" cy="17.5" r=".6"/><circle cx="12" cy="19.5" r=".6"/><circle cx="15.5" cy="17.5" r=".6"/>',
  thunder: '<path d="M7 13.5h10.5a3.8 3.8 0 0 0 0-7.6 5.3 5.3 0 0 0-10.2 1.5A3 3 0 0 0 7 13.5zM12.5 14.5l-2 3.5h3l-2 3.5"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/>',
  none: '<path d="M7 17.5h10.5a4 4 0 0 0 0-8 5.6 5.6 0 0 0-10.7 1.6A3.2 3.2 0 0 0 7 17.5z"/><path d="M4 4l16 16"/>',
};
/** The icon for a kind of weather: a clear night shows the moon. */
const iconAt = (kind, day) => icon(day === 0 && (kind === 'clear' || kind === 'partly') ? 'moon' : kind);
const icon = (kind) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[kind] || ICONS.cloudy}</svg>`;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const compass = (deg) => COMPASS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
const clock = (iso) => iso.slice(11, 16);

// ------------------------------------------------------------------ what falls
const FALL_VERT = `
#include <common>
#include <logdepthbuf_pars_vertex>
uniform vec3 uCenter; uniform float uSize, uTime, uSpeed, uLen, uSway, uPx; uniform vec2 uWind; uniform vec4 uHole;
attribute vec3 seed; attribute float tip;
varying float vSkip;
void main() {
  vec3 way = normalize(vec3(uWind.x, -1.0, uWind.y));
  vec3 low = uCenter - vec3(uSize * 0.5);
  vec3 q = seed * uSize + way * uSpeed * uTime;
  q.x += sin(uTime * 1.3 + seed.z * 40.0) * uSway;
  q.z += cos(uTime * 1.1 + seed.x * 40.0) * uSway;
  vec3 p = mod(q - low, uSize) + low - way * uLen * tip;
  vSkip = (p.x > uHole.x && p.x < uHole.z && p.z > uHole.y && p.z < uHole.w) ? 1.0 : 0.0;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPx * uSize * 0.5 / -mv.z, 1.5, uPx);
  #include <logdepthbuf_vertex>
}`;
const FALL_FRAG = `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uColour; uniform float uAlpha, uRound;
varying float vSkip;
void main() {
  if (vSkip > 0.5) discard;
  float a = uAlpha;
  if (uRound > 0.5) { vec2 c = gl_PointCoord - 0.5; float r = dot(c, c); if (r > 0.25) discard; a *= 1.0 - r * 2.5; }
  gl_FragColor = vec4(uColour, a);
  #include <logdepthbuf_fragment>
}`;

/** A cloud of streaks (rain) or dots (snow) that keeps falling round a point. */
function fall({ n, snow }) {
  const seeds = new Float32Array(n * (snow ? 3 : 6)), tips = new Float32Array(n * (snow ? 1 : 2));
  let s = snow ? 91 : 17;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const a = [r(), r(), r()];
    if (snow) seeds.set(a, i * 3);
    else { seeds.set(a, i * 6); seeds.set(a, i * 6 + 3); tips[i * 2 + 1] = 1; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seeds.length), 3)); // not read: the shader places them
  g.setAttribute('seed', new THREE.BufferAttribute(seeds, 3));
  g.setAttribute('tip', new THREE.BufferAttribute(tips, 1));
  const u = {
    uCenter: { value: new THREE.Vector3() }, uSize: { value: 60 }, uTime: { value: 0 }, uSpeed: { value: snow ? 1.2 : 9 }, uLen: { value: 0.9 },
    uSway: { value: snow ? 0.5 : 0 }, uPx: { value: 4 }, uWind: { value: new THREE.Vector2() }, uHole: { value: new THREE.Vector4(1, 1, -1, -1) },
    uColour: { value: new THREE.Color(snow ? '#ffffff' : '#c9d3df') }, uAlpha: { value: snow ? 0.9 : 0.5 }, uRound: { value: snow ? 1 : 0 },
  };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, fog: false });
  const mesh = snow ? new THREE.Points(g, m) : new THREE.LineSegments(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.raycast = () => {};
  mesh.name = snow ? 'weather-snow' : 'weather-rain';
  return { mesh, u, per: snow ? 1 : 2, n };
}

// ------------------------------------------------------------------ the weather itself
export function createWeather({ scene, camera, controls, campus, api }, night) {
  const params = new URLSearchParams(location.search);
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const rain = fall({ n: 9000 }), snow = fall({ n: 5000, snow: true });
  const group = new THREE.Group();
  group.name = 'weather';
  group.add(rain.mesh, snow.mesh);
  scene.add(group);

  const CLEAR_FOG = [scene.fog.near, scene.fog.far];
  let live = null, data = null, shown = null, failed = false, hand = TRY[params.get('weather')] ? params.get('weather') : null;
  // where things are heading, and where they are: eased so a change of weather takes a few seconds
  const want = { gloom: 0, rain: 0, snow: 0, near: CLEAR_FOG[0], far: CLEAR_FOG[1], wind: new THREE.Vector2(), storm: false };
  const now = { gloom: 0, rain: 0, snow: 0, near: CLEAR_FOG[0], far: CLEAR_FOG[1], wind: new THREE.Vector2() };
  let flash = 0, nextFlash = 4, time = 0;

  /** Readings to what the scene should look like. */
  function aim(cur) {
    const [, kind, heavy] = describe(cur.weather_code);
    const wet = kind === 'drizzle' || kind === 'rain' || kind === 'thunder';
    want.gloom = Math.min(1, (cur.cloud_cover ?? 50) / 100 * 0.55 + (wet || kind === 'snow' ? 0.25 : 0) + (kind === 'thunder' ? 0.2 : 0) + (kind === 'fog' ? 0.2 : 0));
    want.rain = wet ? (kind === 'drizzle' ? 0.35 : 0.5) + heavy * 0.5 : 0;
    want.snow = kind === 'snow' ? 0.4 + heavy * 0.6 : 0;
    want.storm = kind === 'thunder';
    const seen = Math.max(200, cur.visibility ?? 30000); // how far one can see, in metres
    want.far = Math.min(CLEAR_FOG[1], Math.max(420, seen * 1.1));
    want.near = Math.min(CLEAR_FOG[0], want.far * 0.12);
    // the wind blows from its direction: the way things drift is the opposite, in map x (east) and z (south)
    const a = THREE.MathUtils.degToRad(cur.wind_direction_10m ?? 0), k = Math.min(0.9, (cur.wind_speed_10m ?? 0) / 45);
    want.wind.set(-Math.sin(a) * k, Math.cos(a) * k);
    shown = { kind: wet && kind !== 'thunder' && kind !== 'drizzle' ? 'rain' : kind, cur };
    paint();
  }

  async function fetchLive() {
    try {
      const res = await fetch(SOURCE, { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
      live = data.current;
      failed = false;
    } catch {
      failed = !live;
    }
    if (!hand) live ? aim(live) : paint();
  }

  // ------------------------------------------------------------------ the badge
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.className = 'weather';
  const card = document.createElement('section');
  card.className = 'weather-card';
  card.setAttribute('aria-label', 'Weather at the campus');
  badge.addEventListener('click', () => { card.classList.toggle('is-on'); badge.setAttribute('aria-expanded', card.classList.contains('is-on')); });
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-try]');
    if (b) show(b.dataset.try === 'live' ? null : b.dataset.try);
    if (e.target.closest('[data-follow]')) { night.unpin(); night.follow(darkness(sunHeight())); }
    if (e.target.closest('.weather-close')) { card.classList.remove('is-on'); badge.setAttribute('aria-expanded', 'false'); }
  });
  function show(kind) {
    hand = kind;
    if (hand) aim(TRY[hand]); else if (live) aim(live); else { Object.assign(want, { gloom: 0, rain: 0, snow: 0, storm: false, near: CLEAR_FOG[0], far: CLEAR_FOG[1] }); want.wind.set(0, 0); shown = null; paint(); }
  }

  function paint() {
    const cur = shown?.cur;
    if (!cur) {
      badge.innerHTML = `${icon('none')}<span class="weather-text"><span class="weather-words">${failed ? 'Weather unavailable' : 'Weather'}</span></span>`;
      badge.title = failed ? 'The live weather could not be fetched' : 'Fetching the weather';
    } else {
      const [words] = describe(cur.weather_code), temp = cur.temperature_2m;
      badge.innerHTML = `${iconAt(shown.kind, cur.is_day)}<span class="weather-text">${temp == null ? '' : `<b>${Math.round(temp)}°C</b> `}<span class="weather-words">${words}</span></span>`;
      badge.title = hand ? `${words}, shown by hand` : `${words} at the campus now`;
    }
    badge.setAttribute('aria-label', `${badge.textContent}. Weather details`);
    const rows = [];
    if (hand) rows.push(`<p class="weather-note">Showing ${describe(TRY[hand].weather_code)[0].toLowerCase()} by hand. Pick Live for the real weather.</p>`);
    else if (live) {
      rows.push(`<dl class="weather-now">
        <div><dt>Feels like</dt><dd>${Math.round(live.apparent_temperature)}°C</dd></div>
        <div><dt>Humidity</dt><dd>${live.relative_humidity_2m}%</dd></div>
        <div><dt>Wind</dt><dd>${Math.round(live.wind_speed_10m)} km/h ${compass(live.wind_direction_10m)}</dd></div>
        <div><dt>Gusts</dt><dd>${Math.round(live.wind_gusts_10m)} km/h</dd></div>
        <div><dt>Cloud</dt><dd>${live.cloud_cover}%</dd></div>
        <div><dt>Visibility</dt><dd>${live.visibility >= 10000 ? 'over 10 km' : `${(live.visibility / 1000).toFixed(1)} km`}</dd></div>
      </dl>`);
      const next = (data.hourly?.time || []).map((t, i) => ({ t, temp: data.hourly.temperature_2m[i], code: data.hourly.weather_code[i], wet: data.hourly.precipitation_probability[i], day: data.hourly.is_day?.[i] })).filter((h) => h.t > live.time).slice(0, 4);
      if (next.length) rows.push(`<ol class="weather-next">${next.map((h) => `<li><span>${clock(h.t)}</span>${iconAt(describe(h.code)[1], h.day)}<b>${Math.round(h.temp)}°</b><span class="weather-wet" title="Chance of rain">${h.wet ?? 0}%</span></li>`).join('')}</ol>`);
      rows.push(`<p class="weather-note">Updated ${clock(live.time)} Irish time.</p>`);
    } else rows.push(`<p class="weather-note">${failed ? 'The live weather could not be fetched. The map shows a clear day.' : 'Fetching the weather.'}</p>`);
    card.innerHTML = `<header><h2>Weather at TUS Athlone</h2><button type="button" class="weather-close" aria-label="Close">&times;</button></header>
      ${rows.join('')}
      ${sunLine()}
      <div class="weather-try" role="group" aria-label="Show a weather">${['live', ...Object.keys(TRY)].map((k) => `<button type="button" data-try="${k}" class="${(k === 'live' && !hand) || k === hand ? 'is-on' : ''}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div>
      <p class="weather-credit"><a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com</a>, CC BY 4.0</p>`;
  }

  function sunLine() {
    const { rise, set } = sunTimes();
    if (night.manual) return `<p class="weather-note">${night.on ? 'Night' : 'Day'} is set by hand until ${sunHeight() < -0.833 ? `sunrise (${rise})` : `sunset (${set})`}. <button type="button" class="weather-follow" data-follow>Follow the sun</button></p>`;
    return `<p class="weather-note">Day and night follow the sun at the campus: sunrise ${rise}, sunset ${set}.</p>`;
  }
  night.listen(() => paint());

  // ------------------------------------------------------------------ every frame
  const dir = new THREE.Vector3(), hole = new THREE.Vector4();
  function holeOf() {
    // inside a building, nothing falls within its outline (its box, near enough)
    const id = api.inside?.active ? api.inside.id : null;
    const b = id && campus.buildings.find((q) => q.id === id);
    if (!b) return hole.set(1, 1, -1, -1);
    const [x0, z0, x1, z1] = b.bounds;
    return hole.set(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5);
  }
  function place(f, amount) {
    f.mesh.visible = amount > 0.01 && !still;
    if (!f.mesh.visible) return;
    f.mesh.geometry.setDrawRange(0, Math.round(f.n * Math.min(1, amount)) * f.per);
    const onFoot = api.inside?.active || document.body.classList.contains('is-walking');
    const d = onFoot ? 20 : camera.position.distanceTo(controls.target);
    const size = THREE.MathUtils.clamp(d * 0.9, 36, 700);
    camera.getWorldDirection(dir);
    f.u.uCenter.value.copy(camera.position).addScaledVector(dir, size * 0.42);
    f.u.uSize.value = size;
    f.u.uTime.value = time;
    f.u.uWind.value.copy(now.wind);
    f.u.uHole.value.copy(holeOf());
    const k = size / 36; // the further away, the bigger and faster, or it cannot be seen
    if (f === rain) { f.u.uSpeed.value = 9 * Math.sqrt(k) * (1 + now.wind.length()); f.u.uLen.value = 0.7 * k; f.u.uAlpha.value = 0.28 + 0.3 * Math.min(1, amount); }
    else { f.u.uSpeed.value = 1.1 * Math.sqrt(k); f.u.uSway.value = 0.45 * k; f.u.uPx.value = 6; }
  }

  const ease = (a, b, t) => a + (b - a) * t;
  return {
    start(uiRoot) {
      uiRoot.append(badge, card);
      if (hand) aim(TRY[hand]); else paint();
      fetchLive();
      setInterval(() => { if (!hand || !live) fetchLive(); }, EVERY);
    },
    show,
    get state() { return { live, hand, kind: shown?.kind || null, failed }; },
    update(dt) {
      time += dt;
      const t = 1 - Math.exp(-dt * 0.8);
      let changed = false;
      for (const key of ['gloom', 'rain', 'snow', 'near', 'far']) {
        const v = ease(now[key], want[key], t);
        if (Math.abs(v - now[key]) > 1e-4) { now[key] = v; changed = true; } else now[key] = want[key];
      }
      now.wind.lerp(want.wind, t);
      // fog as thick as the visibility says, but from above the map, never so thick that the place looked at is lost
      const onFoot = api.inside?.active || document.body.classList.contains('is-walking');
      const keep = onFoot ? 0 : camera.position.distanceTo(controls.target) * 1.4 + 120;
      scene.fog.far = Math.max(now.far, keep); scene.fog.near = Math.max(now.near, Math.min(CLEAR_FOG[0], keep * 0.35));
      // thunder: a flash every so often, which fades in a quarter of a second
      if (want.storm && !still) { nextFlash -= dt; if (nextFlash < 0) { flash = 1; nextFlash = 5 + Math.random() * 12; } }
      if (flash > 0) { flash = Math.max(0, flash - dt * 4); changed = true; }
      if (changed) night.weather(now.gloom, flash);
      place(rain, now.rain);
      place(snow, now.snow);
    },
  };
}
