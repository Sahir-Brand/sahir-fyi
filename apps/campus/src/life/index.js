// The campus in use: people about the place, more rooms open and furnished, the
// theatre and the lecture halls with a slide up, night, live weather, the places and a tour,
// and the rooms coloured by use on the floor plans. src/main.js makes it once
// and calls it in a few places. Adapted from Manav Shah's HackAthlone set-up
// (src/hackathlone on the HackAthlone branch), with the event taken out; the hooks
// in main.js, ui.js, inside.js and inside-fit.js are his.

import { loadArt } from './art.js';
import { insideOf } from './inside.js';
import { createNight } from './night.js';
import { createOutside } from './outside.js';
import { createWeather } from './weather.js';
import { darkness, sunHeight } from './sun.js';
import { createPanel, paintPlan, roomName } from './panel.js';
import { setTime } from './people.js';
import { PLACES, TOUR } from './places.js';

export async function createLife(ctx) {
  await loadArt();
  const { api } = ctx;
  const params = new URLSearchParams(location.search);

  const outside = createOutside(ctx);
  const night = createNight(ctx);
  // day and night follow the sun at the campus; ?night=1 or ?night=0 sets one by hand
  if (params.get('night') === '1' || params.get('night') === '0') night.set(params.get('night') === '1', true);
  else night.follow(darkness(sunHeight()), true);
  let sunCheck = 0;
  const weather = createWeather(ctx, night);
  let clock = 0, panel = null;

  return {
    /** What to add inside a building. */
    inside: (building) => insideOf(building.id),
    /** A floor plan has been made: colour the rooms by use. */
    plan: paintPlan,
    /** What the panel adds above the buildings. */
    panel: () => panel?.nodes() || null,
    roomName,
    roomButton: (...args) => panel?.roomButton(...args) || null,
    pins: () => panel?.pins() || [],
    /** Once the interface is up. `app`: what src/main.js can do (see panel.js). */
    start(app) {
      panel = createPanel(ctx, night, app);
      weather.start(app.uiRoot);
      api.life = { go: panel.go, tour: panel.tour, night: panel.setNight, outside: outside.group, weather };
    },
    /** What the address of the page has to say: night stays night when the link is shared. */
    link: (query) => { if (night.manual) query.set('night', night.on ? '1' : '0'); if (weather.state.hand) query.set('weather', weather.state.hand); },
    /** A link straight to a place (?place=theatre) or to a stop of the tour (?tour=3). */
    open() {
      if (params.has('place') && params.get('place') in PLACES) panel.go(params.get('place'), { now: true });
      else if (params.has('tour')) panel.tour(Math.max(0, Math.min(TOUR.length - 1, Number(params.get('tour')) - 1 || 0)), true);
    },
    update(dt) {
      clock += dt;
      setTime(clock);
      if (!api.inside?.active) outside.stroll(dt);
      if ((sunCheck -= dt) < 0) { sunCheck = 20; night.follow(darkness(sunHeight())); }
      night.update(dt);
      weather.update(dt);
      panel?.update();
    },
  };
}
