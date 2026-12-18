# Brief gbdesk-fix: Fix Gridbreaker desktop playability (centering, mouse tracking, keyboard controls, title layout)

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/1/game-slop` (branch `necro/gbdesk-fix`, cut from `necro/gbdesk`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gbdesk-fix.md`.
Today is 2026-12-17 (Asia/Bangkok).

Context: Gridbreaker (`games/energy-pilot/`) works on mobile but has real desktop playability bugs diagnosed via Playwright at 1440x900:
1. **Canvas shifted 233px off-center to the right (`x: 699.9` instead of `466.9` on 1440px):** `build.py` sets `#game { display:flex; align-items:center; justify-content:center }` while `game.js` ALSO sets Phaser `scale.autoCenter = Phaser.Scale.CENTER_BOTH` (which adds `margin-left` to `<canvas>`), double-offsetting the canvas off-center!
2. **Mouse tracking dies the instant the cursor leaves the narrow 506px canvas into the black sidebars:** Phaser's `this.input.on(POINTER_MOVE)` only fires inside the canvas bounds, so sweeping the mouse left/right on a desktop monitor freezes the bat.
3. **Desktop keyboard gaps:** `A` / `D` keys do not move the bat (only ArrowLeft/ArrowRight); `Space` does not start the game on TitleScene or restart on EndScene (only Enter does); browser arrow/space keys should not scroll the page; clicking the canvas or window should ensure keyboard focus.
4. **Title hint unreadable on desktop:** `DRAG OR MOVE TO PLAY` at `y = 1780` sits directly on top of the white Pearl Street Station linocut dock artwork.

Allowed files to edit (ONLY these):
- `games/energy-pilot/build.py`
- `games/energy-pilot/src/game.js`
- `games/energy-pilot/test_game.py`

Out of scope: Do NOT edit `config.js`, `render.js`, `overlays.js`, `entities.js`, `audio.js`, `index.html`, `docs/`, or any other file. Do NOT run `build.py` (needs `node_modules/phaser` in the main checkout).

## Task

### 1. Fix desktop double-centering (`games/energy-pilot/build.py`)
- In the HTML template CSS in `build.py`:
  - Remove `display:flex;align-items:center;justify-content:center` from `#game` so Phaser's `autoCenter: Phaser.Scale.CENTER_BOTH` centers `<canvas>` cleanly once: `#game{width:100%;height:100%;position:relative;overflow:hidden}` (and `canvas{display:block;touch-action:none;outline:none}`).
  - Add `tabindex="0"` on `<div id="game" tabindex="0">` so desktop keyboard events work immediately.

### 2. Fix desktop mouse tracking, WASD/Arrow/Space controls & Title hint (`games/energy-pilot/src/game.js`)
1. **Window-wide desktop mouse steering in `PlayScene`**:
   - Keep existing Phaser `POINTER_DOWN` / `POINTER_MOVE` / `POINTER_UP` for touch drag.
   - Add a `window.addEventListener('pointermove', self._onWinPointerMove)` in `PlayScene.create` (and ALWAYS remove it in `SHUTDOWN`!):
     - Ignore touch (`if (e.pointerType === 'touch') return;`) and ignore when `self.ended || self.paused || self.guideOpen`.
     - Map `e.clientX` relative to `canvas.getBoundingClientRect()` into game coordinates `gx = ((e.clientX - rect.left) / rect.width) * GEO.W`.
     - Apply `flip` (`if (flip) gx = GEO.W - gx;`) and `slick` friction (`gx = 540 + (gx - 540) * factor;`), then `self.batX = self.clampBatX(gx); if (self.bat) self.bat.x = self.batX;`.
     - This makes desktop mouse movement silky-smooth across the ENTIRE browser window, even when the cursor sweeps into the left/right sidebars!
2. **Desktop keyboard controls (`A`/`D` + `ArrowLeft`/`ArrowRight` + `Space`/`Enter`)**:
   - In `PlayScene.create`: also bind `this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A)` and `this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D)`, and call `kb.addCapture([LEFT, RIGHT, SPACE, UP, DOWN])` safely in try/catch so arrow/space keys never scroll the page.
   - In `PlayScene.update`: move left if `keyLeft.isDown || keyA.isDown`, move right if `keyRight.isDown || keyD.isDown`.
   - In `TitleScene.create` and `EndScene.create`: allow BOTH `keydown-ENTER` AND `keydown-SPACE` to start / restart the run (remember to clean up keyboard listeners on scene shutdown / `once` so they never double-fire; on `TitleScene`, ignore `Space`/`Enter` if the Field Guide modal is open!).
   - In `PlayScene.create`: add a `window` `keydown` fallback or ensure `window.focus()` on canvas pointerdown so keyboard works reliably on desktop browsers even inside iframes/GitHub Pages.
3. **TitleScene hint readability**:
   - Place the TitleScene hint (`DRAG, MOUSE OR A/D ARROWS`) in a clean dark pill or at `y = 1610` (or `y = 1710` if Blackout button is visible, with a dark backing rectangle behind it) so it is 100% readable above/over the dock art without overlapping any button.
4. Keep `game.js` strictly under 800 lines (well below the 1000-line cap) and preserve ALL existing `GB.*` and `window.__GB_TEST__` APIs.

### 3. Add desktop playability regression checks (`games/energy-pilot/test_game.py`)
- Inside `run_upgrade_checks` (or right after it on the 1440x900 desktop context), add checks verifying:
  1. Canvas is horizontally centered on 1440px (`abs((box['x'] + box['width'] / 2) - 720) <= 4`).
  2. Window-wide mouse move into the left sidebar (`x = 80`) and right sidebar (`x = 1360`) moves `batX` cleanly to left/right bounds.
  3. `KeyA` and `KeyD` move `batX` left and right in `PlayScene`.
- Also tighten the flaky `gbfix unlimited off restores life loss` assertion from `st.get('lives') == before_u.get('lives') - 1` to `st.get('lives') < before_u.get('lives')` (since a live ball can also fall during the 250ms wait, dropping 3->1 instead of 3->2).
- Keep `test_game.py` under 450 lines.

## Hard rules
1. Commit on branch `necro/gbdesk-fix` only, staging files by name (`git add games/energy-pilot/build.py games/energy-pilot/src/game.js games/energy-pilot/test_game.py`). Never `git add -A`. Never push, merge, rebase, or switch branches.
2. Validate syntax with `node --check games/energy-pilot/src/game.js` and `python -X utf8 -m py_compile games/energy-pilot/build.py games/energy-pilot/test_game.py`.
3. Leave `git status --porcelain` empty when done.

## Done when
- `node --check games/energy-pilot/src/game.js` passes
- `python -X utf8 -m py_compile games/energy-pilot/build.py games/energy-pilot/test_game.py` passes
- All 3 files are committed on `necro/gbdesk-fix` and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gbdesk-fix.md` records changes, commit hash, line counts, and check outputs.

## Last action (mandatory)
When finished, run:
hc send t1vt "gbdesk-fix finished: N commits on necro/gbdesk-fix, checks PASS, notes gbdesk-fix.md"
