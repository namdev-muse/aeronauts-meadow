// The Aeronaut's Meadow v0.3.0 — deterministic pure simulation.
// No DOM, no Math.random in the sim. One readable verb: choose your
// air. Each tap (burn / vent / drift) changes altitude first, then
// that layer's wind carries the balloon. Land by venting to the
// ground inside the marked meadow. The wind in every layer is shown
// to the player (flags, cloud streaks, brass gauge) — where you will
// finish is never shown: no landing oracle.
export const VERSION = '0.3.0';
export const MAX_ALT = 6;
export const ACTIONS = ['burn', 'vent', 'drift', 'ballast'];

// winds[alt] = horizontal cells the wind carries you per turn at that
// altitude. winds[0] is always 0 (the ground is still).
// obstacles: {x, height, kind} — flying at alt <= height through
// column x crashes. meadow: [x0, x1] inclusive landing cells.
// Depth systems are defined here at M1 and sealed in the UI; M4
// binds them into late meadows:
//   ballast — drop a bag to rise one layer without burning gas.
//   front   — {turn, winds} a shifting front replaces the wind
//             layers from that turn on (announced in the chart).
//   cargo   — 'heavy' basket: a burn costs 2 gas, a vent drops
//             two layers. Standard cargo burns for 1, vents 1.
export const LEVELS = [
  {
    name: 'First Light Meadow', valley: 'The Morning Valley',
    hint: 'The high air runs fast toward the meadow. Burn up, ride it, then vent down onto the grass.',
    start: { x: 0, alt: 2 }, gas: 3, turns: 13,
    winds: [0, 1, 1, 2, 3, 3, 2],
    meadow: [18, 18], minX: -6, maxX: 26,
    obstacles: [{ x: 9, height: 1, kind: 'tree' }, { x: 14, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 6, rankA: 4,
  },
  {
    name: 'The Spire Crossing', valley: 'The Morning Valley',
    hint: 'The low air blows backward. Climb over the church spire, ride past it, and let the back-wind set you down.',
    start: { x: 0, alt: 2 }, gas: 4, turns: 15,
    winds: [0, -2, -1, 1, 2, 3, 3],
    meadow: [17, 17], minX: -6, maxX: 27,
    obstacles: [{ x: 10, height: 3, kind: 'spire' }, { x: 15, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 5, rankA: 3,
  },
  {
    name: 'The Headwind Sandwich', valley: 'The Morning Valley',
    hint: 'Only one layer runs fair, and your gas is counted. Burn twice to reach it — then do not waste a breath.',
    start: { x: 0, alt: 1 }, gas: 2, turns: 15,
    winds: [0, -2, -1, 2, -1, -2, -3],
    meadow: [12, 12], minX: -6, maxX: 22,
    obstacles: [{ x: 8, height: 2, kind: 'spire' }, { x: 16, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 3, rankA: 2,
  },
  {
    name: 'The Two Flags', valley: 'The Morning Valley',
    hint: 'Two flags, one wide meadow — but the spire stands in the fair road. The middle air runs fastest here; climb in steps, not all at once.',
    start: { x: 0, alt: 2 }, gas: 3, turns: 13,
    winds: [0, -2, 1, 3, 2, 3, -1],
    meadow: [16, 17], minX: -6, maxX: 26,
    obstacles: [{ x: 9, height: 3, kind: 'spire' }, { x: 13, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 5, rankA: 3,
  },
  {
    name: 'The Counted Bottle', valley: 'The Midday Downs',
    hint: 'One fair layer again, with still air beneath it. Sink through the still layer and the back-wind below will not steal so much.',
    start: { x: 0, alt: 1 }, gas: 4, turns: 16,
    winds: [0, -2, -1, 0, 2, -1, -3],
    meadow: [10, 10], minX: -6, maxX: 24,
    obstacles: [{ x: 7, height: 2, kind: 'spire' }, { x: 16, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 5, rankA: 3,
  },
  {
    name: 'The Backward Landing', valley: 'The Midday Downs',
    hint: 'Do not aim at the meadow — overshoot it high, then vent into the back-wind and let it carry you home backward.',
    start: { x: 0, alt: 2 }, gas: 3, turns: 15,
    winds: [0, -2, -2, 1, 3, 3, 2],
    meadow: [14, 14], minX: -6, maxX: 28,
    obstacles: [{ x: 10, height: 3, kind: 'spire' }, { x: 16, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 6, rankA: 4,
  },
  {
    name: 'The Long Downs', valley: 'The Midday Downs',
    hint: 'A long flight over the downs. The fastest air is layer four — climb past it and the wind slackens; the low air will drag you back on the way down.',
    start: { x: 0, alt: 2 }, gas: 4, turns: 18,
    winds: [0, -2, -1, 2, 3, 1, -2],
    meadow: [20, 20], minX: -6, maxX: 32,
    obstacles: [{ x: 9, height: 3, kind: 'spire' }, { x: 16, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 8, rankA: 5,
  },
  {
    name: 'The Resting Field', valley: 'The Midday Downs',
    hint: 'A wide field and a kind wind — rest your reckoning here. The dusk valleys ahead are not so gentle.',
    start: { x: 0, alt: 2 }, gas: 4, turns: 16,
    winds: [0, -1, 1, 2, 3, 2, 1],
    meadow: [18, 19], minX: -6, maxX: 32,
    obstacles: [{ x: 10, height: 2, kind: 'spire' }, { x: 15, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 8, rankA: 5,
  },
  {
    name: 'The Lantern Meadow', valley: 'The Dusk Hollow',
    hint: 'Lanterns mark the meadow now. One layer runs strong and fair — find it, and mind the still air above it.',
    start: { x: 0, alt: 1 }, gas: 3, turns: 16,
    winds: [0, -1, 1, 3, 2, 0, -2],
    meadow: [15, 15], minX: -6, maxX: 28,
    obstacles: [{ x: 8, height: 2, kind: 'spire' }, { x: 13, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 6, rankA: 3,
  },
  {
    name: 'The Twin Spires', valley: 'The Dusk Hollow',
    hint: 'Two spires guard the hollow, and only the high air clears both. Spend your gas getting up there — then count the descent.',
    start: { x: 0, alt: 2 }, gas: 4, turns: 17,
    winds: [0, -2, -1, 1, 3, 3, -1],
    meadow: [19, 19], minX: -6, maxX: 32,
    obstacles: [{ x: 8, height: 3, kind: 'spire' }, { x: 15, height: 3, kind: 'spire' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 6, rankA: 3,
  },
  {
    name: 'The Quiet Hollow', valley: 'The Dusk Hollow',
    hint: 'A quiet field before the last light. Wide grass, a still layer to sink through — breathe, aeronaut.',
    start: { x: 0, alt: 2 }, gas: 3, turns: 16,
    winds: [0, -1, 0, 2, 3, 1, -1],
    meadow: [16, 17], minX: -6, maxX: 30,
    obstacles: [{ x: 11, height: 2, kind: 'spire' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 6, rankA: 3,
  },
  {
    name: 'The Last Light', valley: 'The Dusk Hollow',
    hint: 'The last light of the chart. Overshoot high past the spire, then let the foul low air walk you backward onto the lanterns.',
    start: { x: 0, alt: 2 }, gas: 3, turns: 17,
    winds: [0, -2, -2, 1, 3, 1, -3],
    meadow: [16, 16], minX: -6, maxX: 32,
    obstacles: [{ x: 10, height: 3, kind: 'spire' }, { x: 19, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'standard',
    rankS: 6, rankA: 4,
  },
];

export function effectiveWinds(level, turn) {
  if (level.front && turn >= level.front.turn) return level.front.winds;
  return level.winds;
}

export function initialState(level) {
  return {
    x: level.start.x, alt: level.start.alt,
    gas: level.gas, ballast: level.ballast || 0,
    turnsUsed: 0, phase: 'flying', outcome: null, rank: null,
  };
}

export function burnCost(level) { return level.cargo === 'heavy' ? 2 : 1; }
export function ventDrop(level) { return level.cargo === 'heavy' ? 2 : 1; }

export function rankFor(level, state) {
  const score = state.gas * 2 + (level.turns - state.turnsUsed);
  if (score >= level.rankS) return 'S';
  if (score >= level.rankA) return 'A';
  return 'B';
}

// Pure step. Returns {state, event} on a legal tap, or
// {state: unchanged, denial: 'named reason'} — denials are free:
// no turn, no gas, no movement.
export function applyAction(level, state, action) {
  const deny = (denial) => ({ state, denial, event: null });
  if (state.phase !== 'flying') return deny('The flight is already over — press R to fly it again.');
  if (!ACTIONS.includes(action)) return deny('The aeronaut does not know that order.');
  let { x, alt, gas, ballast } = state;
  if (action === 'burn') {
    if (alt >= MAX_ALT) return deny('You are at the ceiling of the chart — the air up here will not lift you farther.');
    if (gas < burnCost(level)) return deny('The gas bottle is empty — no burn left in her.');
    alt += 1; gas -= burnCost(level);
  } else if (action === 'ballast') {
    if (alt >= MAX_ALT) return deny('You are at the ceiling of the chart — ballast will not lift you farther.');
    if (ballast <= 0) return deny('No ballast bags left to drop.');
    alt += 1; ballast -= 1;
  } else if (action === 'vent') {
    alt = Math.max(0, alt - ventDrop(level));
  }
  const turnsUsed = state.turnsUsed + 1;
  const wind = effectiveWinds(level, turnsUsed)[alt];
  const fromX = x;
  x += wind;
  const next = { x, alt, gas, ballast, turnsUsed, phase: 'flying', outcome: null, rank: null };
  const finish = (outcome, event) => {
    next.phase = 'done'; next.outcome = outcome;
    if (outcome === 'landed') next.rank = rankFor(level, next);
    return { state: next, event, wind, fromX };
  };
  // Obstacles: every column crossed at this altitude counts.
  const lo = Math.min(fromX, x), hi = Math.max(fromX, x);
  for (const o of level.obstacles) {
    if (alt > 0 && alt <= o.height && o.x >= lo && o.x <= hi && o.x !== fromX) {
      next.x = o.x;
      return finish('crashed', o.kind === 'spire'
        ? 'You struck the church spire — canvas and pride both torn.'
        : 'You tore through the treetops and came down in the branches.');
    }
  }
  if (alt === 0) {
    const onObstacle = level.obstacles.some((o) => o.x === x);
    if (onObstacle) return finish('crashed', 'You came down on a rooftop — that is not a meadow.');
    if (x >= level.meadow[0] && x <= level.meadow[1]) {
      return finish('landed', 'Down soft on the meadow grass. The village applauds.');
    }
    return finish('outside', x < level.meadow[0]
      ? 'You set down short of the meadow, in the wet fields.'
      : 'You set down past the meadow, among the hedgerows.');
  }
  if (x > level.maxX) return finish('overshoot', 'The wind carried you clean past the valley — no meadow out there.');
  if (x < level.minX) return finish('blown-back', 'The back-wind took you over the hills and away.');
  if (turnsUsed >= level.turns) {
    return finish('out-of-turns', 'Dusk is coming and the chart is spent — you drift out of the story.');
  }
  const event = action === 'burn' ? 'burn' : action === 'vent' ? 'vent'
    : action === 'ballast' ? 'ballast' : 'drift';
  return { state: next, event, wind, fromX };
}

// BFS solver (tests / certification only — never shown to the
// player). Returns a shortest winning action list, or null.
export function solve(level, { allowBallast = true } = {}) {
  const start = initialState(level);
  const key = (s) => [s.x, s.alt, s.gas, s.ballast, s.turnsUsed].join(',');
  const seen = new Set([key(start)]);
  const queue = [{ state: start, path: [] }];
  while (queue.length) {
    const { state, path } = queue.shift();
    for (const action of ACTIONS) {
      if (action === 'ballast' && !allowBallast) continue;
      const r = applyAction(level, state, action);
      if (r.denial) continue;
      const p = [...path, action];
      if (r.state.outcome === 'landed') return p;
      if (r.state.phase !== 'flying') continue;
      const k = key(r.state);
      if (!seen.has(k)) { seen.add(k); queue.push({ state: r.state, path: p }); }
    }
  }
  return null;
}
