// The Aeronaut's Meadow v0.5.0 — deterministic pure simulation.
// No DOM, no Math.random in the sim. One readable verb: choose your
// air. Each tap (burn / vent / drift) changes altitude first, then
// that layer's wind carries the balloon. Land by venting to the
// ground inside the marked meadow. The wind in every layer is shown
// to the player (flags, cloud streaks, brass gauge) — where you will
// finish is never shown: no landing oracle.
export const VERSION = '0.5.0';
export const MAX_ALT = 6;
export const ACTIONS = ['burn', 'vent', 'drift', 'ballast'];

// winds[alt] = horizontal cells the wind carries you per turn at that
// altitude. winds[0] is always 0 (the ground is still).
// obstacles: {x, height, kind} — flying at alt <= height through
// column x crashes. meadow: [x0, x1] inclusive landing cells.
// Depth systems (M4: bound into meadows V-XII, each taught alone
// then combined; solver ablation proves each is required):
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
    hint: 'New in the chart: ballast. The bottle holds two burns and the fair air is three layers up — drop the sandbag (B) to climb the last layer gas-free.',
    start: { x: 0, alt: 1 }, gas: 2, turns: 12,
    winds: [0, -1, 0, 0, 3, -1, -2],
    meadow: [8, 8], minX: -6, maxX: 24,
    obstacles: [{ x: 6, height: 3, kind: 'spire' }, { x: 11, height: 1, kind: 'tree' }],
    ballast: 1, front: null, cargo: 'standard',
    rankS: 3, rankA: 2,
  },
  {
    name: 'The Shifting Front', valley: 'The Midday Downs',
    hint: 'A front arrives on turn 6: layer four turns foul, layer two turns fair. Ride the high air before it, then come down into the new fair layer.',
    start: { x: 0, alt: 2 }, gas: 2, turns: 11,
    winds: [0, -2, -2, -1, 3, -3, -3],
    meadow: [10, 10], minX: -6, maxX: 28,
    obstacles: [{ x: 7, height: 3, kind: 'spire' }, { x: 13, height: 1, kind: 'tree' }],
    ballast: 0, front: { turn: 6, winds: [0, -2, 2, -1, -3, 0, 0] }, cargo: 'standard',
    rankS: 2, rankA: 1,
  },
  {
    name: 'The Heavy Basket', valley: 'The Midday Downs',
    hint: 'Cargo weight: a heavy basket burns for two gas — but vents two layers at a breath, clean over the foul low air.',
    start: { x: 0, alt: 2 }, gas: 4, turns: 10,
    winds: [0, -2, -1, 0, 3, 1, -2],
    meadow: [14, 14], minX: -6, maxX: 32,
    obstacles: [{ x: 8, height: 3, kind: 'spire' }, { x: 17, height: 1, kind: 'tree' }],
    ballast: 0, front: null, cargo: 'heavy',
    rankS: 2, rankA: 1,
  },
  {
    name: 'The Resting Field', valley: 'The Midday Downs',
    hint: 'Rest here: one bag, one burn, and a front on turn 6 that turns the low air kind for the descent. Wide grass, no hurry.',
    start: { x: 0, alt: 2 }, gas: 1, turns: 12,
    winds: [0, -2, -2, -1, 3, 0, -2],
    meadow: [13, 14], minX: -6, maxX: 32,
    obstacles: [{ x: 9, height: 2, kind: 'spire' }, { x: 17, height: 1, kind: 'tree' }],
    ballast: 1, front: { turn: 6, winds: [0, 1, 0, 1, -2, 0, 0] }, cargo: 'standard',
    rankS: 3, rankA: 2,
  },
  {
    name: 'The Lantern Meadow', valley: 'The Dusk Hollow',
    hint: 'Lanterns, a heavy basket, and a front on turn 5 that kills the fair layer and wakes the low air. Be descending when it lands.',
    start: { x: 0, alt: 1 }, gas: 4, turns: 8,
    winds: [0, -2, 0, 3, -1, -2, -3],
    meadow: [11, 11], minX: -6, maxX: 28,
    obstacles: [{ x: 7, height: 2, kind: 'spire' }, { x: 14, height: 1, kind: 'tree' }],
    ballast: 0, front: { turn: 5, winds: [0, 2, -1, -3, 0, 0, 0] }, cargo: 'heavy',
    rankS: 2, rankA: 1,
  },
  {
    name: 'The Twin Spires', valley: 'The Dusk Hollow',
    hint: 'Heavy cargo and two sandbags, one burn in the bottle. A bag buys the fair air — keep the second if you can; the wax counts it.',
    start: { x: 0, alt: 2 }, gas: 2, turns: 10,
    winds: [0, -2, -1, 1, 3, 3, -1],
    meadow: [15, 15], minX: -6, maxX: 32,
    obstacles: [{ x: 8, height: 3, kind: 'spire' }, { x: 14, height: 3, kind: 'spire' }],
    ballast: 2, front: null, cargo: 'heavy',
    rankS: 2, rankA: 1,
  },
  {
    name: 'The Quiet Hollow', valley: 'The Dusk Hollow',
    hint: 'A quiet field before the last light. One bag for the fair air; the front on turn 6 stills every low layer for a soft descent.',
    start: { x: 0, alt: 2 }, gas: 1, turns: 11,
    winds: [0, -1, -2, -1, 3, 1, -1],
    meadow: [11, 12], minX: -6, maxX: 30,
    obstacles: [{ x: 8, height: 2, kind: 'spire' }],
    ballast: 1, front: { turn: 6, winds: [0, 0, 0, 0, -2, 0, 0] }, cargo: 'standard',
    rankS: 2, rankA: 1,
  },
  {
    name: 'The Last Light', valley: 'The Dusk Hollow',
    hint: 'Everything binds: heavy basket, two bags, a front on turn 7. Save a bag for the tall spire — only layer five clears it — then vent through the new air.',
    start: { x: 0, alt: 2 }, gas: 2, turns: 11,
    winds: [0, -2, -3, -1, 3, 3, -3],
    meadow: [15, 15], minX: -6, maxX: 32,
    obstacles: [{ x: 12, height: 4, kind: 'spire' }, { x: 18, height: 1, kind: 'tree' }],
    ballast: 2, front: { turn: 7, winds: [0, -2, -3, 3, -3, -3, 0] }, cargo: 'heavy',
    rankS: 2, rankA: 1,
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
  const score = state.gas * 2 + state.ballast + (level.turns - state.turnsUsed);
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
