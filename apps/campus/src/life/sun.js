// Where the sun is over the campus, worked out in the browser (no data needed): its height
// above the horizon in degrees, and today's sunrise and sunset in Irish time. Good to a
// minute or so, from the standard low-precision formulae for the sun's position.

export const CAMPUS = { lat: 53.4185, lon: -7.905 }; // the middle of the campus, as in public/data/campus.json
const RAD = Math.PI / 180;

/** The sun's height above the horizon at the campus, in degrees, at a moment. */
export function sunHeight(date = new Date(), { lat, lon } = CAMPUS) {
  const d = date.getTime() / 86400000 - 10957.5; // days since noon, 1 January 2000 (UTC)
  const g = (357.529 + 0.98560028 * d) * RAD;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = 18.697374558 + 24.06570982441908 * d; // hours
  const hour = (gmst * 15 + lon) * RAD - ra;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(hour)) / RAD;
}

const irish = new Intl.DateTimeFormat('en-IE', { timeZone: 'Europe/Dublin', hour: '2-digit', minute: '2-digit', hour12: false });
/** Today's sunrise and sunset at the campus, as "08:39" in Irish time (null if none). */
export function sunTimes(date = new Date()) {
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  let rise = null, set = null, was = sunHeight(new Date(day));
  for (let m = 1; m <= 1440; m++) {
    const at = new Date(day + m * 60000), h = sunHeight(at);
    if (was < -0.833 && h >= -0.833 && !rise) rise = at;
    if (was >= -0.833 && h < -0.833 && !set) set = at;
    was = h;
  }
  return { rise: rise && irish.format(rise), set: set && irish.format(set) };
}

/** How far into the night it is, from 0 (the sun up) to 1 (dark, past the end of civil dusk). */
export const darkness = (h) => Math.min(1, Math.max(0, (0.5 - h) / 6.5));
