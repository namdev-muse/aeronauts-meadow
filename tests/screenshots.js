// The Aeronaut's Meadow v0.4.0 — README screenshot capture.
import path from 'node:path';
import { launchGame, GAME_DIR } from './browser-harness.js';

const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');
const { page, goto, shot, close } = await launchGame({ width: 1280, height: 720 });
try {
  await goto();
  await page.waitForTimeout(1400);
  await shot(path.join(SHOTS, 'menu-1280x720.png'));
  await goto('?level=2&unlock=1');
  await page.evaluate(() => window.__aeronaut.act('burn'));
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.__aeronaut.act('burn'));
  await page.waitForTimeout(1100);
  await shot(path.join(SHOTS, 'gameplay-1280x720.png'));
  console.log('screenshots captured to docs/screenshots');
} finally {
  await close();
}
