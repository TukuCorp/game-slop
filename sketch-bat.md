# sketch-bat — build & self-check notes

File: `games/energy-pilot/sketches/bat-feel.html` — **400 lines** (limit 400), one self-contained
HTML file: inline CSS + inline JS, plain `<canvas>` 2D, no images/audio/CDN/`alert()`.

Purpose: grey-box answer to the brief's first question, *does the bat alone feel good?*
(`design/game-brief.md` → "Play first": phone + mouse catch rate ≥60%).

## Board & layout

- Logical playfield **400 × 710** (≈9:16 portrait), drawn in logical units; the canvas backing
  store is `cssSize × devicePixelRatio` (capped at 3) and the context is scaled once per resize,
  so it stays crisp at 393×852 phone and 1440×900 desktop. `fit()` uses
  `scale = min(vw/400, vh/710)`, `overflow: hidden` + `touch-action: none` → zero page scroll.
- Bat: white 84 × 12 bar at logical **y = 588**. Open thumb zone: bottom **95 px** (y 615–710),
  dashed line + caption. The bat is 27 px above that zone, so a thumb dragging at the bottom
  never covers it.
- Bricks: 4 rows × 8 cols, 1-hit, plain greys (rows get darker top→bottom to read order without
  colour). Clearing all 32 respawns the wall with a "WALL RESPAWNED" flash.
- HUD is HTML (not canvas) but lives in the same logical 400 × 710 box and is scaled with the
  canvas (`transform: scale(cssW/400)`), so chips never wrap or overlap bricks at any aspect
  ratio. Restart is ≥48 logical px → **47.2 css px** on a 393 px phone (≥44 px target).

## Controls

- **Pointer = 1:1 relative drag.** `pointerdown` stores `clientX` and calls
  `setPointerCapture`; `pointermove` adds `dx × (400 / canvasCssWidth)` to the bat — the bat moves
  exactly the logical distance the finger/mouse moved, with no snap-to-pointer and no jump under
  the thumb. Drag can start anywhere on the canvas (including the thumb zone, i.e. behind the
  finger). `pointerup` / `pointercancel` release capture and end the drag.
- **Keyboard**: ←/→ and A/D, 700 logical px/s, applied per frame with `dt`, so it is smooth and
  frame-rate independent. `preventDefault()` stops page scroll; keys release on window blur.

## Physics

- Constant speed **420 logical px/s**; velocity is re-normalised on every bounce so speed never
  drifts. dt is clamped to 33 ms.
- Motion is sub-stepped at **≤2.5 px per step** (`while` loop over `speed × dt`), so the ball
  cannot tunnel through a 12 px ball / 18 px brick / 12 px bat band even at low frame rates.
- **Angle from hit point**: at bat contact `off = clamp((ball.x − batX) / (BAT_W/2), −1, 1)` and
  the return angle is `off × 60°` from vertical, so centre = straight up, edges = ±60°. Bat hits
  only register while the ball moves downward (`vy > 0`).
- **No sticky bat**: on contact the ball is immediately repositioned to
  `BAT_Y − BAT_H/2 − BALL_R − 1` (above the bat) with `vy < 0`, plus a 60 ms hit cooldown. A ball
  travelling upward passes through the bat instead of being trapped.
- Bricks resolve on the shallower penetration axis (left/right vs top/bottom), then the brick is
  removed and the ball reflected. Ball lost when it falls past the bottom edge; respawns after
  0.6 s above the bat with a ±20° serve.
- Catch % = hits / (hits + misses), shown in the HUD.

## Test hook

`window.__SKETCH.getState() → { balls, bricksLeft, batX, bounces, misses }`
(`balls` = live balls, 0 during the 0.6 s respawn gap; `bounces` = brick hits; `misses` = balls
lost; `batX` = bat centre in logical px).

## Self-checks run

1. **Playwright (Chromium 1228, 393×852 mobile + 1440×900 desktop), all PASS:**
   - zero console / page errors on both viewports; `__SKETCH` has exactly the five keys;
   - `scrollWidth/Height` equal the viewport (no scroll) and the canvas is fully inside it;
   - canvas aspect 0.5634 = 400/710; restart button 85.8 × 47.2 css px;
   - **drag 1:1**: 60 css px drag moved the bat 61.07 logical px (expected 61.07), 120 css px
     moved 122.14 (expected 122.14) — exact, no snap;
   - ArrowLeft and D move the bat; bricks fall (32 → 29); ball draws, misses, and comes back;
   - Restart resets bounces/misses to 0, rebuilds 32 bricks, re-centres the bat at 200.
2. **Autopilot soak** (keyboard tracking the ball for 20 s): 10/10 catches, 10 brick hits,
   0 misses, 0 errors — the bat/ball loop never traps or tunnels.
3. **Screenshots** via `skills/verify/scripts/shot.py` (`phone`, `phone-landscape`, `desktop`):
   no overflow flags; bat clearly above the thumb zone; HUD readable at every size.

That 100% is a scripted tracker, not a human: it proves the control and collision loop are
precise, not that the bat feels good. The real ≥60% catch-rate number still needs hands on a
phone (`bat-feel.html` opened directly in a mobile browser) and mouse play on desktop.

## Notes / limits (deliberately out of scope)

- No drops, lives, share %, tear, art, sound, menus, or scoring — bat-only sketch.
- One ball; the wall respawn keeps the feel test running indefinitely.
- Keyboard is a desktop convenience; it is not a game rule.
