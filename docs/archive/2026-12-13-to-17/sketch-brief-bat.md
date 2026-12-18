# Brief sketch-bat: Grey-box sketch 1 — Bat feel

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output files:
- `games/energy-pilot/sketches/bat-feel.html` (single self-contained HTML file, <= 400 lines)
- `sketch-bat.md` (short build & self-check notes)

Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: Step 2 (Sketch) of **Gridbreaker** (`design/game-brief.md`). Other agents build `ball-storm.html` (`sketch-storm`) and `screen-tear.html` (`sketch-tear`). Stay strictly on `bat-feel.html`.
Out of scope: Menus, levels, art, sound, external libraries, shared code, editing any other file.

## Task
1. Read `design/game-brief.md` first (especially bat feel & grey-box checks).
2. Build `games/energy-pilot/sketches/bat-feel.html` as ONE self-contained HTML file using plain HTML5 `<canvas>` and grey/white/black shapes only (no art, no sound, no external scripts):
   - **Core question**: *Does the bat alone feel good?*
   - **Playfield**: 9:16 portrait logical board (e.g. `400x710`) scaled crisply to fit any viewport (`393x852` phone portrait and `1440x900` desktop) with zero page scroll/overflow (`touch-action: none` on canvas).
   - **Bat & thumb zone**: Draw the bat clearly **above** an open ~95 px thumb zone at the bottom so a finger never covers the bat.
   - **Controls (1:1 relative drag + mouse + keyboard)**:
     - Pointer events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel` with `setPointerCapture`) so touch and mouse both work identically.
     - Dragging anywhere on the canvas moves the bat horizontally by the **exact same logical distance** as the pointer moved (`dx` scaled by canvas CSS-to-logical ratio) — no snapping/jumping under the thumb.
     - Left/Right arrow keys (and A/D) also move the bat smoothly.
   - **Physics & angle control**:
     - Where the ball hits the bat sets its return angle smoothly up to ±60° from vertical (`-1..+1` hit offset), with constant crisp speed, sub-stepped movement so the ball never tunnels through bricks or bat, and zero "sticky bat" trapping.
     - Plain grey brick grid (4 rows × 8 cols, 1-hit bricks); clearing all bricks respawns the wall so you can keep testing feel.
     - Minimal HUD at top: hits, bounces, catch %, and a tiny Restart button (`>=44px` tap target).
     - Expose `window.__SKETCH = { getState: () => ({ balls, bricksLeft, batX, bounces, misses }) }` for automated Playwright testing.
3. Write `sketch-bat.md` noting file line count and how controls/physics work.

## Hard rules
1. UTF-8, single self-contained HTML file, <= 400 lines, zero console errors.
2. No external CDN links, no images, no audio, no `alert()`.
3. Create `games/energy-pilot/sketches/` if it does not exist.

## Done when
- `games/energy-pilot/sketches/bat-feel.html` exists, <= 400 lines, valid HTML/JS.
- `sketch-bat.md` exists.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1rj "sketch-bat finished: games/energy-pilot/sketches/bat-feel.html"
