// The Aeronaut's Meadow v0.4.0 — bot evidence: BFS solver certifies
// every meadow; no-input / always-burn / always-vent / always-drift
// bots fail every meadow; seeded random wins < 8%.
import { LEVELS, initialState, applyAction, solve } from '../physics.js';

let passed = 0, failed = 0;
const check = (name, cond, extra) => {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
};
function runPolicy(level, policy) {
  let s = initialState(level);
  for (let i = 0; i < 80 && s.phase === 'flying'; i++) {
    const r = applyAction(level, s, policy());
    if (r.denial) return { win: false, outcome: 'denied-loop', turns: s.turnsUsed };
    s = r.state;
  }
  return { win: s.outcome === 'landed', outcome: s.outcome, turns: s.turnsUsed, gas: s.gas, rank: s.rank };
}
let seed = 987654321;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

LEVELS.forEach((lv, i) => {
  const sol = solve(lv);
  check(`Meadow ${i + 1} (${lv.name}) solver-certified`, !!sol, 'no winning line');
  if (sol) {
    let s = initialState(lv);
    for (const a of sol) s = applyAction(lv, s, a).state;
    console.log(`    solver: ${sol.join(' ')} -> landed x=${s.x} rank ${s.rank} gas ${s.gas} turns ${s.turnsUsed}/${lv.turns}`);
    check(`Meadow ${i + 1} solver line lands in the meadow`,
      s.outcome === 'landed' && s.x >= lv.meadow[0] && s.x <= lv.meadow[1]);
  }
  for (const [name, action] of [['no-input', 'drift'], ['always-burn', 'burn'],
    ['always-vent', 'vent'], ['always-drift', 'drift'], ['always-ballast', 'ballast']]) {
    const r = runPolicy(lv, () => action);
    console.log(`    ${name}: ${r.outcome} after ${r.turns} turns`);
    check(`Meadow ${i + 1} ${name} bot fails`, !r.win);
  }
  const N = 4000; let wins = 0;
  for (let k = 0; k < N; k++)
    if (runPolicy(lv, () => ['burn', 'vent', 'drift', 'ballast'][Math.floor(rng() * 4)]).win) wins++;
  console.log(`    random: ${wins}/${N} wins (${(100 * wins / N).toFixed(2)}%)`);
  check(`Meadow ${i + 1} seeded random < 8%`, wins / N < 0.08, `${wins}/${N}`);
});

// Ablation: removing any bound depth system makes its meadow unwinnable.
LEVELS.forEach((lv, i) => {
  if (lv.ballast) check(`Meadow ${i + 1} requires ballast (no win without)`,
    solve(lv, { allowBallast: false }) === null);
  if (lv.front) check(`Meadow ${i + 1} requires the front (no win without)`,
    solve({ ...lv, front: null }) === null);
  if (lv.cargo === 'heavy') check(`Meadow ${i + 1} requires heavy cargo (standard cannot win)`,
    solve({ ...lv, cargo: 'standard' }) === null);
});
console.log(`bot: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
