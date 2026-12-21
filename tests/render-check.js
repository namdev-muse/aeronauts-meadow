// The Aeronaut's Meadow v1.0.0 — headless render check: menu over
// the live valley, real keys fly Meadow I to a landing, named fail,
// deep links, pause/settings accessibility, draw-call budget, and
// the size sweep (1280x720 / 2560x1080 / 1080x2340).
import path from 'node:path';
import { launchGame, makeChecker, GAME_DIR } from './browser-harness.js';

const { check, summary } = makeChecker('render-check');
const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');

async function actAndWait(page, action) {
  await page.evaluate((a) => window.__aeronaut.act(a), action);
  await page.waitForFunction(
    () => window.__aeronaut.state().phase !== 'animating', null, { timeout: 15000 });
}

const { page, errors, goto, shot, close } = await launchGame({ width: 1280, height: 720 });
try {
  await goto();
  check('hook version 1.0.0', await page.evaluate(() => window.__aeronaut.version) === '1.0.0');
  check('menu over live scene', await page.evaluate(() =>
    window.__aeronaut.state().screen === 'menu'
    && !document.getElementById('menu').classList.contains('hidden')));
  check('twelve meadow cards, later meadows locked', await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.meadow-card')];
    return cards.length === 12 && !cards[0].disabled && cards.slice(1).every((c) => c.disabled);
  }));
  check('menu cards fit the panel without scrolling at 720p', await page.evaluate(() => {
    const panel = document.getElementById('menu-panel');
    return panel.scrollHeight <= panel.clientHeight + 2;
  }));
  check('continue action names Meadow I', await page.evaluate(() =>
    document.getElementById('btn-continue').textContent.includes('Meadow I')));
  await page.waitForTimeout(900);
  await shot(path.join(SHOTS, 'menu-1280x720.png'));

  // Start Meadow I with a real click; fly the intended line with
  // real keys: burn burn drift drift drift vent vent vent vent.
  await page.click('.meadow-card');
  await page.waitForTimeout(600);
  check('meadow I started', await page.evaluate(() =>
    window.__aeronaut.state().screen === 'playing'
    && window.__aeronaut.state().phase === 'flying'));
  check('brass gauge shows six layers, current marked', await page.evaluate(() =>
    document.querySelectorAll('.gauge-row').length === 6
    && !!document.querySelector('.gauge-row.current')));
  check('no system chips or ballast button in Meadow I (plain air)', await page.evaluate(() =>
    document.getElementById('systems').textContent === ''
    && document.getElementById('btn-ballast').classList.contains('hidden')));
  check('SVG icons render (no blank glyph buttons)', await page.evaluate(() =>
    ['btn-burn', 'btn-vent', 'btn-drift', 'btn-restart', 'btn-pause']
      .every((id) => document.getElementById(id).querySelector('svg'))));
  await shot(path.join(SHOTS, 'gameplay-1280x720.png'));
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(300);
  check('burner flame lit mid-burn', await page.evaluate(() =>
    window.__aeronaut.state().flameLit === true));
  await shot(path.join(SHOTS, 'motion-1-burn.png'));
  await page.waitForFunction(
    () => window.__aeronaut.state().phase !== 'animating', null, { timeout: 15000 });
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction(
    () => window.__aeronaut.state().phase !== 'animating', null, { timeout: 15000 });
  const afterBurns = await page.evaluate(() => window.__aeronaut.state());
  check('two burns: layer 4, x=5, gas 1', afterBurns.alt === 4 && afterBurns.x === 5 && afterBurns.gas === 1,
    JSON.stringify(afterBurns));
  for (const a of ['drift', 'drift', 'drift', 'vent', 'vent', 'vent']) await actAndWait(page, a);
  await shot(path.join(SHOTS, 'motion-2-descent.png'));
  await actAndWait(page, 'vent');
  const landed = await page.evaluate(() => window.__aeronaut.state());
  check('landed on the meadow, rank S', landed.outcome === 'landed' && landed.rank === 'S' && landed.x === 18,
    JSON.stringify(landed));
  check('meadow II unlocked', landed.unlocked >= 2);
  await page.waitForFunction(
    () => window.__aeronaut.state().screen === 'complete', null, { timeout: 10000 });
  await page.waitForTimeout(1800);
  await shot(path.join(SHOTS, 'complete-1280x720.png'));
  check('wax stamp shows S clear of text', await page.evaluate(() => {
    const stamp = document.getElementById('complete-stamp').getBoundingClientRect();
    const text = document.getElementById('complete-text').getBoundingClientRect();
    const overlap = !(stamp.right < text.left || stamp.left > text.right
      || stamp.bottom < text.top || stamp.top > text.bottom);
    return document.getElementById('complete-stamp').textContent === 'S' && !overlap;
  }));

  // Named fail: vent straight down short of the meadow.
  await goto('?level=1&unlock=1');
  await actAndWait(page, 'vent');
  await actAndWait(page, 'vent');
  const failed = await page.evaluate(() => window.__aeronaut.state());
  check('outside landing named as fail', failed.outcome === 'outside', JSON.stringify(failed));
  await page.waitForFunction(
    () => window.__aeronaut.state().screen === 'fail', null, { timeout: 10000 });
  await page.waitForTimeout(700);
  check('fail card names the meadow mark', await page.evaluate(() =>
    document.getElementById('fail-text').textContent.includes('chart mark 18')));
  await shot(path.join(SHOTS, 'fail-1280x720.png'));
  // Denial is free and named: burn the bottle dry, burn again.
  await goto('?level=3&unlock=1');
  check('deep link ?level=3 (Headwind Sandwich)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 2
    && document.getElementById('plaque-title').textContent.includes('Headwind')));
  await actAndWait(page, 'burn');
  await actAndWait(page, 'burn');
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(300);
  const denied = await page.evaluate(() => window.__aeronaut.state());
  const toastText = await page.evaluate(() =>
    document.getElementById('toast').classList.contains('hidden')
      ? '' : document.getElementById('toast').textContent);
  check('empty-gas burn denied by name, free', denied.gas === 0 && denied.turnsUsed === 2
    && toastText.includes('gas bottle is empty'),
    JSON.stringify(denied) + ' toast=' + toastText);
  await shot(path.join(SHOTS, 'meadow3-1280x720.png'));
  const drawCalls = await page.evaluate(() => window.__aeronaut.state().drawCalls);
  check('draw calls within budget (<400)', drawCalls > 0 && drawCalls < 400, drawCalls);

  // Deep link Meadow II + pause/settings accessibility toggles.
  await goto('?level=2&unlock=1');
  check('deep link ?level=2 (Spire Crossing)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 1
    && document.getElementById('plaque-title').textContent.includes('Spire')));
  await page.keyboard.press('p');
  check('pause overlay', await page.evaluate(() =>
    window.__aeronaut.state().overlay === 'pause' && window.__aeronaut.state().paused));
  await page.keyboard.press('p');
  await page.evaluate(() => window.__aeronaut.showOverlay('settings'));
  await page.evaluate(() => {
    const flash = document.getElementById('set-flash');
    flash.checked = true; flash.dispatchEvent(new Event('change'));
    const shake = document.getElementById('set-shake');
    shake.value = 0; shake.dispatchEvent(new Event('input'));
  });
  check('accessibility toggles apply (flash on, shake 0)', await page.evaluate(() => {
    const s = window.__aeronaut.state().settings;
    return s.flash === true && s.shake === 0;
  }));
  await page.evaluate(() => window.__aeronaut.showOverlay(null));
  await page.waitForTimeout(700);
  await shot(path.join(SHOTS, 'meadow2-1280x720.png'));
  // Meadow V: ballast taught — button + chip + bags reading, B key drops.
  await goto('?level=5&unlock=1');
  check('deep link ?level=5 (Counted Bottle, ballast bound)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 4 && window.__aeronaut.state().ballast === 1
    && !document.getElementById('btn-ballast').classList.contains('hidden')
    && document.getElementById('systems').textContent.includes('Ballast')));
  await page.waitForTimeout(700);
  await shot(path.join(SHOTS, 'meadow5-ballast-1280x720.png'));
  for (const a of ['burn', 'burn']) await actAndWait(page, a);
  await page.keyboard.press('b');
  await page.waitForTimeout(350);
  check('dropped sandbag falls in the world', await page.evaluate(() =>
    window.__aeronaut.state().bagFalling === true));
  await shot(path.join(SHOTS, 'motion-3-ballast.png'));
  await page.waitForFunction(
    () => window.__aeronaut.state().phase !== 'animating', null, { timeout: 15000 });
  const afterBag = await page.evaluate(() => window.__aeronaut.state());
  check('B drops ballast: layer 4, bag spent, gas untouched by the drop',
    afterBag.alt === 4 && afterBag.ballast === 0 && afterBag.gas === 0, JSON.stringify(afterBag));
  for (const a of ['drift', 'drift', 'vent', 'vent', 'vent']) await actAndWait(page, a);
  await actAndWait(page, 'vent');
  const v = await page.evaluate(() => window.__aeronaut.state());
  check('Meadow V ballast line lands rank S', v.outcome === 'landed' && v.rank === 'S' && v.x === 8,
    JSON.stringify(v));
  // Meadow VI: the front — countdown chip + gauge preview, then arrival.
  await goto('?level=6&unlock=1');
  check('deep link ?level=6 (Shifting Front, countdown + preview)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 5 && window.__aeronaut.state().frontTurn === 6
    && document.getElementById('systems').textContent.includes('Front on turn 6')
    && document.querySelector('.gauge-front') !== null
    && document.getElementById('plaque-title').textContent.includes('Shifting Front')));
  await page.waitForTimeout(700);
  await shot(path.join(SHOTS, 'meadow6-front-1280x720.png'));
  for (const a of ['burn', 'burn', 'drift', 'drift', 'drift', 'vent', 'vent', 'vent']) await actAndWait(page, a);
  await shot(path.join(SHOTS, 'meadow6-descent.png'));
  await actAndWait(page, 'vent');
  const vi = await page.evaluate(() => window.__aeronaut.state());
  check('Meadow VI front line lands rank S', vi.outcome === 'landed' && vi.rank === 'S' && vi.x === 10,
    JSON.stringify(vi));
  // Meadow VII: heavy cargo chip + two-layer vent.
  await goto('?level=7&unlock=1');
  check('deep link ?level=7 (Heavy Basket, cargo chip)', await page.evaluate(() =>
    window.__aeronaut.state().cargo === 'heavy'
    && document.getElementById('systems').textContent.includes('Heavy basket')));
  await page.waitForTimeout(700);
  await shot(path.join(SHOTS, 'meadow7-heavy-1280x720.png'));
  // Midday + dusk valleys relit: VIII (midday) and IX (dusk lanterns).
  await goto('?level=8&unlock=1');
  check('deep link ?level=8 (Resting Field, Midday Downs)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 7
    && document.getElementById('plaque-sub').textContent.includes('Midday Downs')));
  await page.waitForTimeout(800);
  await shot(path.join(SHOTS, 'meadow8-midday-1280x720.png'));
  await goto('?level=9&unlock=1');
  check('deep link ?level=9 (Lantern Meadow, Dusk Hollow)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 8
    && document.getElementById('plaque-sub').textContent.includes('Dusk Hollow')));
  await page.waitForTimeout(800);
  await shot(path.join(SHOTS, 'meadow9-dusk-1280x720.png'));
  // Meadow XII end to end: all three systems bind.
  await goto('?level=12&unlock=1');
  check('deep link ?level=12 (The Last Light)', await page.evaluate(() =>
    window.__aeronaut.state().levelIndex === 11
    && document.getElementById('plaque-title').textContent.includes('Last Light')));
  await page.waitForTimeout(700);
  await shot(path.join(SHOTS, 'meadow12-dusk-1280x720.png'));
  check('plaque readings + gauge marker stay inside the plaque (XII)', await page.evaluate(() => {
    const plaque = document.getElementById('plaque').getBoundingClientRect();
    const readings = [...document.querySelectorAll('#plaque-readings .reading:not(.hidden)')];
    const you = document.querySelector('.gauge-you');
    return readings.length === 3
      && readings.every((r) => { const b = r.getBoundingClientRect();
        return b.left >= plaque.left - 1 && b.right <= plaque.right + 1; })
      && !!you && you.getBoundingClientRect().right <= plaque.right + 1;
  }));
  check('Meadow XII binds all three systems in the chart', await page.evaluate(() => {
    const t = document.getElementById('systems').textContent;
    return t.includes('Ballast') && t.includes('Front on turn 7') && t.includes('Heavy basket');
  }));
  for (const a of ['burn', 'ballast', 'drift', 'drift', 'drift', 'ballast',
    'vent', 'vent']) await actAndWait(page, a);
  await shot(path.join(SHOTS, 'meadow12-descent.png'));
  await page.evaluate(() => window.__aeronaut.act('vent'));
  await page.waitForFunction(
    () => window.__aeronaut.state().phase !== 'animating', null, { timeout: 15000 });
  await page.waitForTimeout(160);
  await shot(path.join(SHOTS, 'motion-4-landing.png'));
  const xii = await page.evaluate(() => window.__aeronaut.state());
  check('Meadow XII last light lands rank S', xii.outcome === 'landed' && xii.rank === 'S' && xii.x === 15,
    JSON.stringify(xii));
  await goto('?level=4&unlock=1');
  await page.waitForTimeout(700);
  await shot(path.join(SHOTS, 'meadow4-1280x720.png'));
  check('no console errors (1280x720)', errors.length === 0, errors.join(' | '));
} finally {
  await close();
}

// Size sweep: controls + plaque must not clip at ultrawide/portrait.
for (const [w, h] of [[2560, 1080], [1080, 2340]]) {
  const s = await launchGame({ width: w, height: h });
  try {
    await s.goto('?level=2&unlock=1');
    await s.page.waitForTimeout(800);
    const ok = await s.page.evaluate(() => {
      const c = document.getElementById('controls').getBoundingClientRect();
      const plaque = document.getElementById('plaque').getBoundingClientRect();
      return c.left >= -2 && c.right <= innerWidth + 2 && c.bottom <= innerHeight + 2
        && plaque.left >= 0 && plaque.top >= 0 && plaque.right <= innerWidth + 2;
    });
    check(`controls + plaque inside ${w}x${h}`, ok);
    await s.shot(path.join(SHOTS, `gameplay-${w}x${h}.png`));
    check(`no console errors (${w}x${h})`, s.errors.length === 0, s.errors.join(' | '));
  } finally {
    await s.close();
  }
}

process.exit(summary() ? 1 : 0);
