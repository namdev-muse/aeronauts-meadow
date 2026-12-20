// The Aeronaut's Meadow v0.5.0 — sim smoke tests: core verb, named
// free denials, landing/crash/overshoot, ranks, and the three depth
// systems defined + binding in physics.js (sealed in the UI at M1).
import { VERSION, LEVELS, MAX_ALT, initialState, applyAction, effectiveWinds, solve } from '../physics.js';

let passed = 0, failed = 0;
const check = (name, cond, extra) => {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
};
const run = (level, actions) => {
  let s = initialState(level); let last = null;
  for (const a of actions) { last = applyAction(level, s, a); if (!last.denial) s = last.state; }
  return { s, last };
};

check('version 0.5.0', VERSION === '0.5.0');
check('twelve meadows at M3', LEVELS.length === 12);
check('three valleys of four (morning/midday/dusk)',
  LEVELS.slice(0, 4).every((l) => l.valley === 'The Morning Valley')
  && LEVELS.slice(4, 8).every((l) => l.valley === 'The Midday Downs')
  && LEVELS.slice(8).every((l) => l.valley === 'The Dusk Hollow'));
check('ground wind is still everywhere', LEVELS.every((l) => l.winds[0] === 0));
check('meadows are narrow (1-2 cells)', LEVELS.every((l) => l.meadow[1] - l.meadow[0] <= 1));

// Core verb: altitude first, then that layer's wind.
{
  const lv = LEVELS[0]; const s0 = initialState(lv);
  const r = applyAction(lv, s0, 'burn');
  check('burn rises one layer, costs gas, rides new layer wind',
    r.state.alt === 3 && r.state.gas === lv.gas - 1 && r.state.x === lv.winds[3], JSON.stringify(r.state));
  check('sim is pure (input state untouched)', s0.alt === 2 && s0.x === 0 && s0.gas === lv.gas);
  const d = applyAction(lv, s0, 'drift');
  check('drift holds layer and rides its wind', d.state.alt === 2 && d.state.x === lv.winds[2]);
  const v = applyAction(lv, s0, 'vent');
  check('vent sinks then rides lower wind', v.state.alt === 1 && v.state.x === lv.winds[1]);
}

// Named free denials.
{
  const lv = { ...LEVELS[0], gas: 0 };
  const s = initialState(lv); const r = applyAction(lv, s, 'burn');
  check('burn with no gas denied by name, free', !!r.denial && /gas bottle is empty/.test(r.denial)
    && r.state === s && r.state.turnsUsed === 0);
  const top = { ...initialState(LEVELS[0]), alt: MAX_ALT };
  const r2 = applyAction(LEVELS[0], top, 'burn');
  check('burn at ceiling denied by name, free', !!r2.denial && /ceiling/.test(r2.denial) && r2.state === top);
  const done = run(LEVELS[0], ['vent', 'vent']).s;
  const r3 = applyAction(LEVELS[0], done, 'drift');
  check('acting after the flight ends denied, free', !!r3.denial && /already over/.test(r3.denial));
  const r4 = applyAction(LEVELS[0], initialState(LEVELS[0]), 'ballast');
  check('ballast with no bags denied by name', !!r4.denial && /ballast/.test(r4.denial));
  const r5 = applyAction(LEVELS[0], initialState(LEVELS[0]), 'teleport');
  check('unknown order denied by name', !!r5.denial);
}

// Landing, outside, crash, overshoot, blown back, out of turns.
{
  const intended = ['burn', 'burn', 'drift', 'drift', 'drift', 'vent', 'vent', 'vent', 'vent'];
  const { s } = run(LEVELS[0], intended);
  check('Meadow I intended line lands, rank S', s.outcome === 'landed' && s.rank === 'S' && s.x === 18,
    JSON.stringify(s));
  const out = run(LEVELS[0], ['vent', 'vent']).s;
  check('landing outside meadow named', out.outcome === 'outside' && out.phase === 'done');
  // Meadow II: drift low into the spire column at alt 3.
  const crash = run(LEVELS[1], ['burn', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift']).s;
  check('spire crash named', crash.outcome === 'crashed' && crash.x === 10, JSON.stringify(crash));
  const over = run(LEVELS[0], ['burn', 'burn', 'burn', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift']).s;
  check('overshoot named', over.outcome === 'overshoot', JSON.stringify(over));
  const back = run(LEVELS[2], ['drift', 'drift', 'drift', 'drift']).s;
  check('blown back named', back.outcome === 'blown-back', JSON.stringify(back));
  const turns = run(LEVELS[0], Array(13).fill('drift')).s;
  check('out of turns named', turns.outcome === 'out-of-turns', JSON.stringify(turns));
  const tree = run(LEVELS[0], ['vent', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift', 'drift']).s;
  check('treetop crash named', tree.outcome === 'crashed' && tree.x === 9, JSON.stringify(tree));
}

// Rank ladder is reachable and ordered.
{
  const sLine = run(LEVELS[0], ['burn', 'burn', 'drift', 'drift', 'drift', 'vent', 'vent', 'vent', 'vent']).s;
  const aLine = run(LEVELS[0], solve(LEVELS[0])).s;
  check('rank S line beats solver-shortest line', sLine.rank === 'S' && aLine.rank === 'A',
    `${sLine.rank}/${aLine.rank}`);
}

// Depth systems bound at M4: I-IV plain, V ballast, VI front,
// VII heavy taught alone, VIII-XII combinations, XII all three.
check('M4 binding map (teach alone, then combine)',
  LEVELS.slice(0, 4).every((l) => !l.ballast && !l.front && l.cargo === 'standard')
  && LEVELS[4].ballast > 0 && !LEVELS[4].front && LEVELS[4].cargo === 'standard'
  && !LEVELS[5].ballast && LEVELS[5].front && LEVELS[5].cargo === 'standard'
  && !LEVELS[6].ballast && !LEVELS[6].front && LEVELS[6].cargo === 'heavy'
  && LEVELS[11].ballast > 0 && LEVELS[11].front && LEVELS[11].cargo === 'heavy');
check('every bound system is required (ablation has no win)',
  LEVELS.every((l) => (!l.ballast || solve(l, { allowBallast: false }) === null)
    && (!l.front || solve({ ...l, front: null }) === null)
    && (l.cargo !== 'heavy' || solve({ ...l, cargo: 'standard' }) === null)));
{
  // (a) ballast: rises without gas, spends a bag, changes outcome.
  const lv = { ...LEVELS[2], ballast: 1, gas: 0 };
  const r = applyAction(lv, initialState(lv), 'ballast');
  check('ballast rises without gas and spends the bag',
    r.state.alt === 2 && r.state.gas === 0 && r.state.ballast === 0);
  const stuck = { ...LEVELS[2], gas: 0 };
  check('without ballast or gas the fair layer is unreachable (binding)',
    solve(stuck) === null && solve({ ...stuck, ballast: 2 }) !== null);
  // (b) shifting front: winds rotate at the named turn.
  const front = { ...LEVELS[0], front: { turn: 3, winds: [0, -1, -1, -2, -3, -3, -2] } };
  check('front keeps old winds before its turn', effectiveWinds(front, 2)[4] === 3);
  check('front replaces winds from its turn', effectiveWinds(front, 3)[4] === -3);
  const before = run(LEVELS[0], ['burn', 'burn', 'drift']).s;
  const after = run(front, ['burn', 'burn', 'drift']).s;
  check('front changes the flight outcome (binding)', before.x !== after.x, `${before.x} vs ${after.x}`);
  // (c) cargo weight: heavy burns for 2, vents two layers.
  const heavy = { ...LEVELS[0], cargo: 'heavy', gas: 4 };
  const hb = applyAction(heavy, initialState(heavy), 'burn');
  check('heavy cargo burn costs 2 gas', hb.state.gas === 2 && hb.state.alt === 3);
  const hv = applyAction(heavy, { ...initialState(heavy), alt: 4 }, 'vent');
  check('heavy cargo vent drops two layers', hv.state.alt === 2);
  check('heavy cargo changes reachable lines (binding)',
    solve({ ...LEVELS[2], cargo: 'heavy' }) === null);
}

// M2-M4 meadows IV-XII: intended (counted) lines land at rank S.
{
  const lines = [
    [3, ['drift','burn','drift','burn','drift','vent','drift','vent','vent','vent'], null],
    [4, ['burn','burn','ballast','drift','drift','vent','vent','vent','vent'], 8],
    [5, ['burn','burn','drift','drift','drift','vent','vent','vent','vent'], 10],
    [6, ['burn','burn','drift','drift','drift','drift','vent','vent'], 14],
    [7, ['burn','ballast','drift','drift','drift','vent','vent','vent','vent'], 13],
    [8, ['burn','burn','drift','drift','vent','vent'], 11],
    [9, ['burn','ballast','drift','drift','drift','drift','vent','vent'], 15],
    [10, ['burn','ballast','drift','drift','drift','vent','vent','vent','vent'], 11],
    [11, ['burn','ballast','drift','drift','drift','ballast','vent','vent','vent'], 15],
  ];
  for (const [i, line, x] of lines) {
    const { s } = run(LEVELS[i], line);
    check(`Meadow ${i + 1} (${LEVELS[i].name}) intended line lands rank S`,
      s.outcome === 'landed' && s.rank === 'S' && (x === null || s.x === x), JSON.stringify(s));
  }
  check('wide meadows are IV, VIII, XI (rest fields)', LEVELS.every((l, i) =>
    (l.meadow[1] - l.meadow[0] === 1) === [3, 7, 10].includes(i)));
  // XII spends both bags and the front turn is the descent turn.
  let s = initialState(LEVELS[11]);
  for (const a of lines[8][1]) s = applyAction(LEVELS[11], s, a).state;
  check('Meadow XII spends both bags, lands after the front',
    s.ballast === 0 && s.turnsUsed > LEVELS[11].front.turn && s.x === 15, JSON.stringify(s));
  // X keeps a bag: the wax counts it (rank score includes ballast).
  const x = run(LEVELS[9], lines[7][1]).s;
  check('Meadow X intended line keeps one bag', x.ballast === 1, JSON.stringify(x));
}

console.log(`smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
