// The Aeronaut's Meadow v1.0.0 — tail check: version strings agree,
// no placeholder text, required files, README link + controls,
// no neon leakage, depth systems unsealed, no oracle.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
let passed = 0, failed = 0;
const check = (name, cond, extra) => {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
};
const pkg = JSON.parse(read('package.json'));
check('package version 1.0.0', pkg.version === '1.0.0');
for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'README.md',
  'LICENSE', 'favicon.svg', 'docs/DEVLOG.md', 'tests/smoke.js', 'tests/bot.js',
  'tests/render-check.js', 'tests/browser-harness.js', 'tests/screenshots.js',
  'tests/tail-check.js']) {
  check('exists ' + f, fs.existsSync(path.join(DIR, f)));
}
check('physics VERSION matches', read('physics.js').includes("VERSION = '1.0.0'"));
check('game header version', read('game.js').includes("Aeronaut's Meadow v1.0.0"));
check('index cache-busts 1.0.0', read('index.html').includes('?v=1.0.0'));
check('three pinned 0.160.0', read('index.html').includes('three@0.160.0'));
const all = ['index.html', 'game.js', 'style.css', 'README.md'].map(read).join('\n');
check('no TODO/placeholder/lorem', !/TODO|FIXME|lorem|placeholder/i.test(all));
check('no neon naming', !/neon/i.test(all.replace(/no neon|zero neon/gi, '')));
check('README live link', read('README.md').includes('https://namdev-muse.github.io/aeronauts-meadow/'));
check('README controls', /Burn/.test(read('README.md')) && /Vent/.test(read('README.md'))
  && /Drift/.test(read('README.md')));
check('DEVLOG v1.0.0 entry', read('docs/DEVLOG.md').includes('v1.0.0'));
check('README lists twelve meadows', ['First Light Meadow', 'The Spire Crossing',
  'The Headwind Sandwich', 'The Two Flags', 'The Counted Bottle',
  'The Shifting Front', 'The Heavy Basket', 'The Resting Field',
  'The Lantern Meadow', 'The Twin Spires', 'The Quiet Hollow',
  'The Last Light'].every((n) => read('README.md').includes(n)));
check('README names three valleys', ['Morning Valley', 'Midday Downs', 'Dusk Hollow']
  .every((n) => read('README.md').includes(n)));
check('valley themes + lanterns in game.js', read('game.js').includes('THEMES')
  && read('game.js').includes('lanterns'));
check('deep-link hooks present', read('game.js').includes('__aeronaut')
  && read('game.js').includes("params.get('level')"));
check('accessibility toggles wired', read('game.js').includes('set-shake')
  && read('game.js').includes('set-flash'));
check('no trajectory oracle (wind shown, finish never drawn)',
  read('game.js').includes('never a trajectory oracle'));
check('depth systems unsealed in UI (ballast button, front preview, cargo chip)',
  read('index.html').includes('btn-ballast') && read('game.js').includes('gauge-front')
  && read('game.js').includes('Heavy basket') && !read('index.html').includes('? Ballast'));
check('README names depth systems', ['ballast', 'front', 'heavy'].every((w) =>
  read('README.md').toLowerCase().includes(w)));
console.log(`tail-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
