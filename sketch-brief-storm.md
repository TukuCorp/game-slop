# Brief sketch-storm: Grey-box sketch 2 — Ball storm (30 balls)

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output files:
- `games/energy-pilot/sketches/ball-storm.html` (single self-contained HTML file, <= 450 lines)
- `sketch-storm.md` (short build & self-check notes)

Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: Step 2 (Sketch) of **Gridbreaker** (`design/game-brief.md`). Other agents build `bat-feel.html` (`sketch-bat`) and `screen-tear.html` (`sketch-tear`). Stay strictly on `ball-storm.html`.
Out of scope: Menus, levels, art, sound, external libraries, shared code, editing any other file.

## Task
1. Read `design/game-brief.md` first (especially 30-ball storm & fair chaos caps).
2. Build `games/energy-pilot/sketches/ball-storm.html` as ONE self-contained HTML file using plain HTML5 `<canvas>` and greyscale shapes only (no art, no sound, no external scripts):
   - **Core question**: *Are 30 balls fun or noise?*
   - **Playfield & Controls**: Same crisp 9:16 portrait logical board (`400x710`) fitting `393x852` phone and `1440x900` desktop with zero overflow, `touch-action: none`, bat drawn above a ~95 px thumb zone, 1:1 relative pointer-drag (touch + mouse) + Left/Right arrow keys.
   - **Three Interconnector drops in a row + exploding bricks**:
     - Breaking bricks drops slow-falling grey capsule drops (labeled `×3` or distinct diamond shape, max 12 falling drops).
     - Catching an Interconnector drop splits EVERY active ball into 3 (with slight angle spread), hard-clamped at **30 balls** (cull oldest if over 30).
     - Guarantee the first 3 drops are Interconnector drops (1 -> 3 -> 9 -> 27 -> 30 balls fast!), and include an on-screen `Spawn 30 balls` button (`>=44px` tap target) PLUS URL param `?burst=1` that immediately launches 30 balls so performance can be benchmarked cleanly.
     - Include **exploding bricks** (marked with an `X` or bright double border in greyscale — ~30% of bricks): when hit, they detonate in a 3×3 radius with a brief crisp expanding grey ring (respecting `<=3` flashes/sec, no full-screen flash) and chain-trigger neighbouring exploding bricks! Wall respawns automatically when cleared so the storm keeps going.
   - **Readability & FPS readout**:
     - Keep balls and bat the brightest white (`#ffffff`) drawn ON TOP of darker grey bricks/rings so 30 balls remain readable.
     - Live top HUD: `Balls: N/30`, `FPS: N`, `Max ms: N` (rolling 60-frame FPS & worst frame time).
     - Expose `window.__SKETCH = { force30, getStats: () => ({ balls, drops, bricksLeft, fps, avgFrameMs, maxFrameMs }) }` for automated Playwright benchmarking.
3. Write `sketch-storm.md` noting file line count and how the 30-ball cap & exploding chain work.

## Hard rules
1. UTF-8, single self-contained HTML file, <= 450 lines, zero console errors.
2. No external CDN links, no images, no audio, no `alert()`.
3. Create `games/energy-pilot/sketches/` if it does not exist.

## Done when
- `games/energy-pilot/sketches/ball-storm.html` exists, <= 450 lines, valid HTML/JS.
- `sketch-storm.md` exists.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1rj "sketch-storm finished: games/energy-pilot/sketches/ball-storm.html"
