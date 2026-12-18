# sketch-tear — build & self-check notes

File: `games/energy-pilot/sketches/screen-tear.html` — **449 lines**, 15.3 KB, one self-contained HTML file.
Zero external links, images, audio, libraries or `alert()`. Valid HTML; script passes `new Function(...)` parse check.

## What it is

Plain `<canvas>` brick breaker on a fixed **400 × 710** portrait board, scaled to fit any viewport
(393 × 852 phone → 393 × 697 board; 1440 × 900 desktop → 507 × 900 board, zero overflow on both).
Bat sits at y = 600–610, so it is drawn **above the 95 px thumb zone** (615–710).
Controls: 1:1 relative pointer drag (touch + mouse, `touch-action: none`) and Left/Right (A/D) arrows.
HUD shows score and bricks only — no timer, nothing that spoils the surprise.

**Phase 1** — `#0a0a0a` field, all-white/grey brick wall (5 × 8), white ball, straight physics.
**Phase 2** — deep teal `#0b2838` gradient field with animated violet `#8b5cf6` / gold `#ffd23f`
sine-wave grid lines scrolling behind play, coloured wall, violet-glowed ball that curves along a
subtle sine path with gold dots previewed ~0.7 s ahead.

## How the tear keeps controls and the ball safe

The tear is **render-only**. Physics keeps ticking on its own clock through the whole 0.6 s peel:
the update loop never pauses, never resets the ball, never moves the bat.

1. **Trigger gate.** Automatic tear (`45 s` or `20 %` of the wall cleared, whichever first) only fires
   when `ball.y < BAT_Y − 240 && ball.y > 90` and the ball is live — i.e. the ball is at least ~0.55 s
   of flight above the bat, never in the last stretch where the player is about to save it. Measured:
   automatic tears fired with `ballY` 224 and 173 (bat line 600).
2. **Peel, not freeze.** During the tear the phase-2 world is drawn live underneath and the phase-1
   world is re-rendered live offscreen every frame, then clipped to a jagged seam and slid out
   (±300 px, ±24 px, ease-out cubic). Both layers read the same live ball/bat state, so nothing is a
   still frame; the ball is never teleported and no life is lost. Measured ball travel during the
   peel: 20–90 px per 100 ms at a constant 430 px/s.
3. **Input never pauses.** Pointer drag and arrows are handled outside the render path. Measured mid-tear:
   mouse drag moved the bat +23.7 px for a +30 px drag (1:1 through the scale), touch drag +61.1 for +60.
4. **Phase-2 curve is fair.** At the switch the ball's speed is renormalised every substep, so the sine
   nudge bends the heading without changing momentum magnitude or direction at the instant of the tear;
   the curve is previewed ahead so it is readable.
5. **Motion safety.** No strobe or flash at all (≤ 3 flashes/s cap trivially met): one seam line that
   fades once. `prefers-reduced-motion: reduce` replaces the peel with a clean 0.6 s cross-dissolve of
   the phase-1 frame over phase 2, with no displacement.
6. **Review shortcuts.** `Test tear` button (44 × 44, top-right) and `?tear=2` bypass the gate on purpose
   so reviewers and tests can jump straight to the surprise; the automatic path is the gated one.

Exposed for Playwright: `window.__SKETCH = { triggerTear, getState: () => ({ phase, elapsed, torn,
ballY, batX, bricksLeft }) }`.

## Verification (Playwright/Chromium, real device viewports)

`35 checks, 0 failed`, zero console/page errors — desktop 1440 × 900, phone 393 × 852 @ DPR 3 (touch),
reduced-motion context, plus a 47 s unattended run.

- Layout: no overflow (scrollW = vw, scrollH = vh on both), board inside viewport, 9:16 kept, button ≥ 44 px.
- Phase 1 monochrome: 0.0000 coloured-pixel share. Phase 2: 0.993 (teal field, coloured wall).
- `?tear=2` tore at elapsed 2.02 s; `Test tear` at 1.30 s.
- 20 %-cleared path: fired at 20.5–24.0 s (bricks 40 → 31), ball mid-field.
- 45 s cap path (isolated copy with the 20 % rule disabled): fired at 45.04 s, `ballY` 173.
- Ball never froze or jumped at the tear; bat stayed responsive to drag and arrows in the same frames.
- Screenshots: `…/Temp/opencode/tear-shots/` (phone-phase1, phone-tear-45pct, desktop-phase2,
  reduce-tear-45pct, timeout-45s).

## Notes / tweaks for the real build

- 20 % of the wall is reached in ~20–24 s with a static bat, so the 45 s cap rarely fires first in play —
  the tear's timing then depends on clear speed, which is the intended design.
- The board is deliberately sparse below the wall (sketch only): no drops, lives, sound or menus.
- The DOM `Test tear` button sits over the frame's top-right corner; during the peel the torn HUD can
  briefly slide under it. Remove or hide the button for the final game.
