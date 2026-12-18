# Brief sketch-tear: Grey-box sketch 3 — Mid-rally screen tear

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output files:
- `games/energy-pilot/sketches/screen-tear.html` (single self-contained HTML file, <= 450 lines)
- `sketch-tear.md` (short build & self-check notes)

Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: Step 2 (Sketch) of **Gridbreaker** (`design/game-brief.md`). Other agents build `bat-feel.html` (`sketch-bat`) and `ball-storm.html` (`sketch-storm`). Stay strictly on `screen-tear.html`.
Out of scope: Menus, levels, art, sound, external libraries, shared code, editing any other file.

## Task
1. Read `design/game-brief.md` first (especially the mid-rally screen tear & Niagara wave twist).
2. Build `games/energy-pilot/sketches/screen-tear.html` as ONE self-contained HTML file using plain HTML5 `<canvas>` (no art, no sound, no external scripts):
   - **Core question**: *Does the surprise land?*
   - **Playfield & Controls**: Crisp 9:16 portrait logical board (`400x710`) fitting `393x852` phone and `1440x900` desktop with zero overflow, `touch-action: none`, bat drawn above a ~95 px thumb zone, 1:1 relative pointer-drag (touch + mouse) + Left/Right arrow keys.
   - **Phase 1 (Plain B&W classic — 45 seconds or 20% bricks cleared)**:
     - Pure black background (`#0a0a0a`), crisp white/grey plain bricks (5 rows × 8 cols), one white ball, straight physics, classic feel. No timer countdown spoiling the surprise on screen (keep only score / bricks).
   - **The Mid-Rally Screen Tear (zero menu, zero pause, ball stays in flight)**:
     - Fires automatically at **45 seconds** (or when 20% of bricks are cleared, while the ball is in flight and not near the bottom edge so no unfair life loss occurs!).
     - Also include a subtle top-right `Test tear` button (`>=44px`) and `?tear=2` (triggers tear after 2s) so reviewers and automated tests can jump straight to the surprise.
     - Visually rips the monochrome frame apart down a jagged diagonal/vertical seam (2 halves sliding/peeling away over ~0.6 s, zero strobe / <= 3 flashes/s, honours `prefers-reduced-motion` with a clean cross-dissolve) revealing **Phase 2**: a moving, coloured geometric field (deep teal `#0b2838` with animated violet `#8b5cf6` & gold `#ffd23f` sine-wave grid lines scrolling behind the playfield, coloured bricks, and the ball smoothly curving along a subtle sine wave previewed ahead) while the **bat controls, bat position, and ball momentum never pause or change**!
   - Expose `window.__SKETCH = { triggerTear, getState: () => ({ phase, elapsed, torn, ballY, batX, bricksLeft }) }` for Playwright verification.
3. Write `sketch-tear.md` noting file line count and how the mid-rally tear keeps controls/ball safe.

## Hard rules
1. UTF-8, single self-contained HTML file, <= 450 lines, zero console errors.
2. No external CDN links, no images, no audio, no `alert()`.
3. Create `games/energy-pilot/sketches/` if it does not exist.

## Done when
- `games/energy-pilot/sketches/screen-tear.html` exists, <= 450 lines, valid HTML/JS.
- `sketch-tear.md` exists.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1rj "sketch-tear finished: games/energy-pilot/sketches/screen-tear.html"
