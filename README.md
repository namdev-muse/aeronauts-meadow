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
- **B — Ballast** (from Meadow V): drop a sandbag, rise one layer
  with no gas. Bags are few — and the wax counts what you keep.
- **R** fly it again (free) · **P** pause · **M** mute.

The brass layer gauge, the pennants on the wind mast, and the cloud
streaks all tell the truth about every layer's wind. Where you will
finish is your own reckoning — the chart never draws it for you.
Land inside the flagged meadow; spires, treetops, wet fields and
the far hills all end the flight, by name. Ranks **S / A / B** are
sealed in wax by the gas and turns you have to spare.

## The meadows (v0.5.0)

Twelve meadows across three valleys, relit as the day turns:
**The Morning Valley** (I–IV), **The Midday Downs** (V–VIII) and
**The Dusk Hollow** (IX–XII, low gold light, lit windows, lanterns
on the meadow flags). From Meadow V the chart's three depth systems
bind — taught one at a time, then combined:

- **Ballast bags** — drop one to climb gas-free; a finite economy
  against the bottle.
- **The shifting front** — on its named turn the wind layers
  change; the brass gauge shows the incoming air before it lands,
  and the pennants and clouds shift with it.
- **Cargo weight** — a heavy basket burns for two gas but vents
  two layers at a breath, clean over foul low air.

1. **First Light Meadow** — the high air runs fast. Burn up, ride
   it, vent down onto the grass.
2. **The Spire Crossing** — the low air blows backward. Climb over
   the church spire and let the back-wind set you down.
3. **The Headwind Sandwich** — only one layer runs fair, and your
   gas is counted.
4. **The Two Flags** — a wide two-flag meadow, with the spire in
   the fair road and treetops on the descent.
5. **The Counted Bottle** — ballast: two burns and one sandbag
   against a fair layer three up.
6. **The Shifting Front** — the front lands on turn 6: layer four
   turns foul, layer two turns fair. Be descending into the new
   air.
7. **The Heavy Basket** — cargo: burn for two, vent two layers,
   skip the foul low air entirely.
8. **The Resting Field** — one bag, one burn, a kind front, wide
   grass. Rest here; the dusk is not so gentle.
9. **The Lantern Meadow** — heavy basket and a front that kills
   the fair layer and wakes the low air.
10. **The Twin Spires** — heavy cargo, two bags, one burn. Keep a
    bag if you can; the wax counts it.
11. **The Quiet Hollow** — one bag for the fair air; the front
    stills every low layer for a soft descent.
12. **The Last Light** — everything binds: heavy basket, two bags,
    a front on turn 7, and a spire only layer five clears.

The valley is finished to the chart's standard (v0.5.0): the sun
sinks across the three valleys and the dusk wakes its stars,
furrowed patchwork runs to a wooded ridge, the church tower keeps
a clock, the envelope carries the aeronaut's gold mark, and the
marked meadow glows under a soft column of light. The burner
throws real light, dropped sandbags fall to the fields, and
touchdown rolls a dust ring out from the basket.

Every bound system is *required*: the test solver proves no
winning line exists with ballast removed, the front removed, or
the cargo lightened, on every meadow that binds it.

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
