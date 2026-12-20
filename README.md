# The Aeronaut's Meadow

A 3D balloon wind-layer puzzle over three valleys — morning,
midday and dusk — built with Three.js. Every layer of air runs its own way — burn to climb, vent
to sink, drift to hold — and set her down on the marked meadow.

**Play:** https://namdev-muse.github.io/aeronauts-meadow/

![Menu over the valley](docs/screenshots/menu-1280x720.png)
![Riding the high air over the village](docs/screenshots/gameplay-1280x720.png)

## How to fly

One verb: **choose your air.** Each tap is one turn. Your altitude
changes first, then the wind in that layer carries you.

- **↑ / W — Burn:** rise one layer. Costs one gas.
- **↓ / S — Vent:** sink one layer. Vent to the ground to land.
- **→ / Space — Drift:** hold your layer and ride its wind.
- **R** fly it again (free) · **P** pause · **M** mute.

The brass layer gauge, the pennants on the wind mast, and the cloud
streaks all tell the truth about every layer's wind. Where you will
finish is your own reckoning — the chart never draws it for you.
Land inside the flagged meadow; spires, treetops, wet fields and
the far hills all end the flight, by name. Ranks **S / A / B** are
sealed in wax by the gas and turns you have to spare.

## The meadows (v0.3.0)

Twelve meadows across three valleys, relit as the day turns:
**The Morning Valley** (I–IV), **The Midday Downs** (V–VIII,
brighter sun, longer flights) and **The Dusk Hollow** (IX–XII,
low gold light, lit windows, lanterns on the meadow flags).

1. **First Light Meadow** — the high air runs fast. Burn up, ride
   it, vent down onto the grass.
2. **The Spire Crossing** — the low air blows backward. Climb over
   the church spire and let the back-wind set you down.
3. **The Headwind Sandwich** — only one layer runs fair, and your
   gas is counted.
4. **The Two Flags** — a wide two-flag meadow, with the spire in
   the fair road and treetops on the descent.
5. **The Counted Bottle** — one fair layer again, still air
   beneath it; sink through the stillness.
6. **The Backward Landing** — overshoot high, then vent into the
   back-wind and let it carry you home backward.
7. **The Long Downs** — a long midday flight; the fastest air is
   layer four, and the low air drags you back on the way down.
8. **The Resting Field** — a wide field and a kind wind. Rest
   here; the dusk is not so gentle.
9. **The Lantern Meadow** — lanterns mark the grass. One layer
   runs strong and fair, with still air above it.
10. **The Twin Spires** — two spires guard the hollow; only the
    high air clears both.
11. **The Quiet Hollow** — wide grass and a still layer to sink
    through, before the last light.
12. **The Last Light** — overshoot past the spire, then let the
    foul low air walk you backward onto the lanterns.

Sealed in the chart for later valleys: ballast bags, the shifting
front, and cargo weight — three systems that will bind together
before the last meadow.

## Tech

- Three.js 0.160.0 via pinned CDN import map, no build step,
  static files on GitHub Pages.
- Deterministic pure simulation in `physics.js` (no DOM, no
  randomness in the sim); a BFS solver in the tests certifies every
  meadow reachable, and one-strategy bots fail every meadow.
- ACES tone mapping, soft shadows, authored striped envelope,
  patchwork fields, hedgerows, village and spire, river, hills,
  per-layer clouds, three valley lightings (morning / midday /
  dusk with lanterns), WebAudio burner/vent/landing synth.
- Desktop-first; portrait stays playable without clipping.

## Tests

```sh
npm test            # smoke + bot + tail-check
npm run render-check  # headless browser: menu, flight, landing,
                      # fail, deep links, settings, size sweep
```

## License

MIT — see [LICENSE](LICENSE).
