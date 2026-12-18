# sketch-storm — build & self-check notes

File: `games/energy-pilot/sketches/ball-storm.html` — **450 lines**, 15,293 bytes, one self-contained
file (inline CSS + JS, no CDN, no images, no audio, no `alert()`).

Core question: *are 30 balls fun or noise?* Board is the 400×710 logical 9:16 portrait, scaled by CSS to
fit the window; `touch-action: none` everywhere; bat at logical y=600 above a 95 px thumb zone (y≥615).

## How the 30-ball cap works

- One ball starts. `splitBalls()` keeps every active ball and pushes **two** more at ±0.26 rad off its
  current heading, with the same speed — so 1 → 3 → 9 → 27.
- Every push is gated on `balls.length >= MAX_BALLS (30)`, then `while (balls.length > 30) balls.shift()`
  removes the oldest, so the cap is hard even if several drops are caught in one frame.
- Ball–bat rebound sets the angle from the hit offset (±57° from vertical) and keeps the speed ≥ 250 px/s,
  so no ball can settle into a horizontal loop.
- Drops: every 3rd brick break has a slot; the **first 3 drops are guaranteed** (`dropsSpawned < 3`),
  after that a 16 % chance, hard-capped at 12 falling capsules at once (`MAX_DROPS`). Falling 54–66 px/s,
  so they are readable while the storm moves.

## Exploding bricks & chain

- Wall: 10 cols × 6 rows = 60 bricks; each brick rolls `Math.random() < 0.3` for `exp`, and a top-up loop
  forces at least 8 exploders so a wall is never chain-dead. Exploders are drawn with a bright 1 px double
  border plus an X.
- On a hit, `destroy(brick, depth)` marks it dead, spawns a drop if the roll passes, and if `exp` recurses
  into every live brick with `|Δrow| ≤ 1 && |Δcol| ≤ 1` (3×3), at depth+1. Each brick is removed exactly
  once (the `alive` guard), so chains terminate; depth is capped at 40.
- Flash budget: `canRing()` keeps a 1 s stamp window and allows at most **3 expanding grey rings per
  second**; extra detonations in the window still remove bricks but draw no ring. Rings are local, 190 px/s,
  0.28 s life — no full-screen flash.
- When `bricksAlive` hits 0 the wall respawns 0.55 s later, so the storm never ends.

## Controls

- Pointer drag is 1:1 *relative*: `bat.x += (clientX - lastX) * 400 / canvasCssWidth`. Verified in headless
  Chrome: dragging 30 % of the canvas width moved the bat 120.2 logical px (expected 120.0).
- Left/Right arrows (and A/D) move the bat at 470 px/s, clamped inside the board.
- `Spawn 30 balls` button: 180×44 px. `?burst=1` calls `force30()` on boot. Both also top the drop field up
  to 12 so the benchmark is exactly the brief's worst case (30 balls + 12 drops) instead of waiting for
  drops to accumulate. `window.__SKETCH = { force30, getStats }` returns `balls, drops, bricksLeft, fps,
  avgFrameMs, maxFrameMs` (averages over the last 60 frames).

## Self-check (headless Chrome via Playwright, `channel="chrome"`)

- Layout, iPhone 393×852 @3x and desktop 1440×900: canvas 381×676 / 469×832, scroll box equals the
  viewport in both (no overflow). Earlier draft overflowed by exactly 12 px — body padding without
  `box-sizing: border-box`; fixed and re-measured.
- Console: zero errors and zero warnings on load, pointer drag, key input, button click, `?burst=1`.
- Caps during a 16 s run: max balls 30, max drops 12; the wall cleared and respawned repeatedly
  (a single 100 ms sample showed −23 bricks, i.e. chained detonations rather than one brick per hit).
- Benchmark, 30 balls + 12 drops, 240 frames after warm-up: phone avg 16.62 ms, p95 17.0 ms, p99 17.0 ms,
  0 frames over 33 ms. Desktop avg 16.63 ms, p95 17.0 ms, max 17.1 ms. So the 30-ball storm holds 60 fps
  with room to spare on both.
- Screenshots reviewed: 30 white balls stay readable over the dark grey wall, the X bricks and the ×3
  capsules; the bat is the only wide white bar and sits clear of the thumb-zone rule.

## What this sketch suggests for Gridbreaker

30 balls read as texture, not noise, and cost nothing — the chaos problem is drop clutter (12 capsules at
once is the visually busy part), not ball count. Worth keeping the 30-ball cap and dropping fewer
Interconnectors per screen in the real game.
