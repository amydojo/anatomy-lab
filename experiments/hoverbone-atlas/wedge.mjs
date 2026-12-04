// ATLAS · WEDGE WATCH — read-only.
//
// RIDER 002 refuses any move that drives a body point into bone. In a concave crease (first
// seen on the cranium's occipital, TECHNICAL 2.5×, iPhone ride 2026-12-03) the nose-deck tip
// can rest against a steep wall so that every re-lay of the board swings it into the wall: every
// step is pinned, the decks still swing, the board never moves. The carve is not changed here.
// WEDGE WATCH only notices that state from the rider's own counters and tells the rider, so
// RESPAWN is one tap away. It never moves, frees or steers anything.

export const WEDGE = Object.freeze({
  after: 2.0,     // s of trying (a thumb down) while the gimbal stays put and steps are refused
  still: 0.002,   // au — the gimbal counts as unmoved inside this radius
  refused: 0.8,   // share of steps pinned or held over that time (a stray free step goes nowhere)
});

export function createWedgeWatch(opt = {}) {
  const W = { ...WEDGE, ...opt };
  let anchor = null, since = 0, steps = 0, blocked = 0, wedged = false, last = null;
  const restart = (p) => { anchor = p.slice(); since = 0; steps = 0; blocked = 0; };
  return {
    get wedged() { return wedged; },
    get blockedFor() { return since; },
    reset() { anchor = null; since = 0; steps = 0; blocked = 0; wedged = false; last = null; },
    // stats: rider.stats (read only) · p: gimbal point · engaged: a thumb is down · dt: real seconds
    update(stats, p, engaged, dt) {
      const now = { steps: stats.steps, blocked: stats.pinned + stats.held };
      const prev = last; last = now;
      if (!prev || !anchor) { restart(p); return null; }
      const ds = now.steps - prev.steps;
      if (ds <= 0) return null;                                       // paused: nothing to judge
      if (Math.hypot(p[0] - anchor[0], p[1] - anchor[1], p[2] - anchor[2]) > W.still) {
        const was = wedged; wedged = false; restart(p);
        return was ? { cleared: true } : null;
      }
      // Only time spent trying (a thumb down) counts: a pinned board left alone is not a wedge yet.
      if (!engaged) return null;
      since += dt; steps += ds; blocked += now.blocked - prev.blocked;
      if (!wedged && since >= W.after && blocked >= W.refused * steps) { wedged = true; return { wedged: true, after: since }; }
      return null;
    },
  };
}
