// Jumping while walking: tap Space for one hop, hold it for a second hop at the top (a double jump).
// update(dt) returns how far above the ground the walker is now, in metres. Upstream candidate.

const GRAVITY = 24; // metres a second, per second
const HOP = 7; // take-off speed: the camera eases after the walker, so one hop shows as about 0.6 m and two as about 1.3 m

export function createJump({ cap = Infinity } = {}) {
  let h = 0, vy = 0, air = false, doubled = false, down = false;
  return {
    /** Space went down: take off, if on the ground. */
    press() {
      if (air) return;
      vy = HOP; air = true; doubled = false;
    },
    /** Whether Space is held now. Held through the top of the first hop gives the second. */
    set held(v) { down = v; },
    update(dt) {
      if (!air) return 0;
      if (down && !doubled && vy <= 0) { vy = HOP; doubled = true; }
      vy -= GRAVITY * dt;
      h += vy * dt;
      if (h > cap) { h = cap; if (vy > 0) vy = 0; } // a ceiling overhead
      if (h <= 0) { h = 0; vy = 0; air = false; }
      return h;
    },
    reset() { h = 0; vy = 0; air = false; doubled = false; },
  };
}
