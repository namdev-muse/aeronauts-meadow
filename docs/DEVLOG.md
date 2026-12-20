# Devlog — The Aeronaut's Meadow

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
