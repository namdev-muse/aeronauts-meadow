# Devlog — The Aeronaut's Meadow

## v1.0.0 — The chart is sealed (M6 release)

The release gate: twelve meadows across three valleys, exactly as
playtested at v0.5.0 — this version changes no winds, no meadows
and no controls. It seals the chart.

- One verb, choose your air: burn, vent, drift and ballast as
  discrete taps; altitude first, then that layer's wind carries
  you. The gauge, pennants and cloud streaks tell the truth about
  every layer; nothing draws where you will finish.
- Depth that binds: ballast bags against the bottle, a shifting
  front that punishes committing early, and a heavy basket that
  burns for two and vents two layers — taught alone, combined
  through the dusk, all three together at The Last Light. The
  solver proves each bound system is required.
- PEAK presentation: sinking sun and dusk stars, furrowed
  patchwork to a wooded ridge, stone clock tower, gold-marked
  envelope, a meadow that glows under a column of light, burner
  light, falling sandbags and a touchdown dust ring.
- Evidence: solver certifies all twelve meadows; no-input,
  always-burn, always-vent and always-drift bots fail every one;
  seeded random wins at most 0.07% on any meadow. Visual scorecard
  2.7 average, no category below 2.

## v0.5.0 — The valley, finished (M5)

The PEAK presentation pass: same twelve meadows, same winds, a
valley that finally looks the way the chart describes it.

- The sun is in the sky now — a soft disc that sinks as the day
  turns, morning gold to dusk ember, and the Dusk Hollow wakes a
  twinkling star field over the hills.
- Clouds drift behind the flight line instead of across it, so
  the balloon is never hidden by its own weather; a nearer wooded
  ridge layers in front of the blue hills, and the valley floor
  runs to the horizon — no void at the frame's edge.
- Materials earn their keep: plough furrows and crop speckle in
  every patchwork field, coursed stone on the church tower with
  buttresses, an arched window and a clock face at first light,
  apples in the orchard tree, doors and steps on the village
  houses, second crowns on every tree, and the aeronaut's gold
  sun-and-meadow mark painted on the envelope.
- The marked meadow reads from across the valley: mown wedges,
  a crimson ring, a pulsing brass circle and a soft column of
  light over the grass. It marks the meadow, never the flight.
- Signature motion: the burner flame has a bright core and
  throws real flickering light on the basket; a dropped sandbag
  falls to the fields and puffs where it lands; touchdown sends
  a dust ring rolling out from the basket; the front arrives as
  a visible gust.
- Chart fixes from live play: the gauge's "you" marker no longer
  crowds the front preview, the Bags reading stays inside the
  plaque, menu cards wear their valley's colour, and the chart
  itself is grained parchment under a brass-and-crimson ornament.

## v0.4.0 — The depth systems bind (M4)

Ballast, the shifting front and cargo weight unseal and bind into
meadows V–XII — each taught alone in the Midday Downs, then
combined through the dusk, all three together at The Last Light.

- **Ballast (V The Counted Bottle)** — drop a sandbag (B) to rise
  gas-free. Finite against the bottle, and the rank wax now counts
  bags kept, so spending one is a real decision (X can keep one).
- **The front (VI The Shifting Front)** — on its named turn the
  layers shift. The brass gauge previews the incoming air per
  layer, a chart chip counts down, pennants/clouds flip with it,
  and a toast + gust mark its arrival. Committing early to one
  layer is punished; planning the descent into the new air is the
  skill.
- **Cargo (VII The Heavy Basket)** — heavy basket: burn costs two
  gas, vent drops two layers, skipping foul air a light basket
  must sink through. Crates ride visibly on the basket; sandbags
  vanish as they are dropped.
- Combinations: VIII ballast+front (rest), IX front+heavy,
  X ballast+heavy, XI ballast+front (quiet), XII all three with a
  height-4 spire only layer five clears — save a bag for it.
- Proof, not promises: the BFS solver certifies all twelve, and
  ablation tests prove removing any bound system (no ballast / no
  front / standard cargo) makes its meadow unwinnable. One-strategy
  bots (now including always-ballast) fail all twelve; seeded
  random including ballast wins under 8% everywhere.

## v0.3.0 — Twelve meadows, three valleys (M3)

The chart now holds twelve meadows across three valleys, relit in
the world as the day turns: The Morning Valley (I–IV, gold dawn),
The Midday Downs (V–VIII, brighter sun, longer flights) and The
Dusk Hollow (IX–XII, low gold light, lit windows, lanterns hung
on the meadow flags). Sawtooth pacing: a peak, a rest field, then
the dusk climbs to The Last Light.

- **The Long Downs** — the longest flight yet; layer four is the
  fast road, the air above it slackens, and the low layers drag
  you backward on the descent.
- **The Resting Field** — a wide two-flag meadow and a kind wind,
  a breath before the dusk.
- **The Lantern Meadow** — dusk opens: one strong fair layer,
  still air above it, lanterns on the flags.
- **The Twin Spires** — two church spires in the flight line;
  only the high air clears both, and the descent must be counted.
- **The Quiet Hollow** — wide grass, a still layer to sink
  through. The rest before the climax.
- **The Last Light** — overshoot high past the spire, then let
  the foul low air walk you backward onto the lanterns.
- Solver certifies all twelve meadows; one-strategy bots fail all
  twelve; seeded random wins at most 0.42% on any meadow. Rank
  thresholds set from the measured score distribution of every
  winning line.
- Menu chart grows to twelve cards (4×3) over the live valley.

## v0.2.0 — Six meadows in the morning valley (M2)

Three more Morning Valley meadows combine the taught ideas in new
compositions, and the chart now holds six cards.

- **The Two Flags** — the first wide (two-cell) meadow, but the
  church spire stands in the fair road and treetops guard the
  descent.
- **The Counted Bottle** — one fair layer again, with a still
  layer beneath it: sinking through still air means the back-wind
  below steals less of your landing.
- **The Backward Landing** — the meadow is not the aim point.
  Overshoot it high, vent into the back-wind, and let the low air
  carry you home backward onto the grass.
- Solver certifies all six meadows; one-strategy bots fail all
  six; seeded random wins under 0.25% on every meadow. Rank
  thresholds are set from the measured score distribution of every
  winning line, so S means the counted line, not a lucky one.
- Menu/result-card polish: kicker on one line, no stray scrollbar
  on the wax-seal cards, six cards fit the chart.

## v0.1.0 — First chart of the morning valley (M1)

The fifty-seventh game in the rolling sprint, and the third 3D game
of its loop. One readable verb — choose your air. Burn, vent and
drift are discrete taps; altitude changes first, then that layer's
wind carries the balloon. The brass gauge, wind-mast pennants and
cloud streaks show every layer's wind truthfully; nothing draws
where you will finish.

- Three meadows, each teaching one thing: ride the high wind
  (First Light Meadow), climb over the spire while the low air
  blows backward (The Spire Crossing), and pick the one fair layer
  with counted gas (The Headwind Sandwich).
- Deterministic sim in `physics.js`; BFS solver certifies every
  meadow, no-input / always-burn / always-vent / always-drift bots
  fail every meadow, seeded random wins at most 0.20%.
- Depth systems defined and unit-tested in the sim, sealed as "?"
  chips in the UI until they bind in M4: ballast bags, the shifting
  front, cargo weight.
- Morning valley: cream/crimson striped envelope, wicker basket,
  patchwork fields, hedgerows, slate-roofed village, church spire,
  river ribbon, blue hills, per-layer clouds and streaks, birds,
  gold morning light, ACES + soft shadows.
- Parchment chart menu over the live valley, brass layer gauge,
  rope-and-toggle controls, wax-seal rank stamps, WebAudio synth
  (burner whoosh, vent hiss, landing thump, chime), settings for
  shake / flashing / sound / volume.
