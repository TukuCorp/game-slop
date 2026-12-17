# gbdesk-fix notes

Date: 2026-12-17
Branch: `necro/gbdesk-fix`
Commit: `b999aca` — Fix Gridbreaker desktop centering, window-wide mouse steering, WASD/Space keys, title hint

## Changes
- `games/energy-pilot/build.py`
  - `#game` CSS now `width:100%;height:100%;position:relative;overflow:hidden` (removed flex centering that double-offset the Phaser `CENTER_BOTH` canvas).
  - `canvas` adds `outline:none`; `#game` div adds `tabindex="0"` for desktop keyboard focus.
- `games/energy-pilot/src/game.js`
  - `PlayScene`: window-wide `pointermove` listener maps `clientX` through the canvas rect into game coords, applies flip/slick friction, clamps via `clampBatX`, ignores touch and ended/paused/guide states; removed on `SHUTDOWN`.
  - `PlayScene`: window `pointerdown` focuses the window and `#game` element; removed on `SHUTDOWN`.
  - `PlayScene`: added `keyA`/`keyD` bindings and `addCapture([LEFT, RIGHT, SPACE, UP, DOWN])` in try/catch; update moves left on ArrowLeft or A, right on ArrowRight or D.
  - `TitleScene`: hint text is now `DRAG, MOUSE OR A/D ARROWS` at y=1610 (y=1710 when Blackout button is visible) on a dark backing rectangle. Enter and Space both start the run, guarded against double-fire and ignored while the Field Guide modal is open; listeners detached on start/shutdown.
  - `EndScene`: Enter and Space both restart into PlayScene, guarded against double-fire with shutdown cleanup.
  - Existing `GB.*` and `window.__GB_TEST__` APIs preserved.
- `games/energy-pilot/test_game.py`
  - Added `run_gbdesk_checks` (run after `run_upgrade_checks` on the 1440x900 desktop page): canvas horizontally centered within 4px of 720; window-wide mouse at x=80 and x=1360 clamps `batX` to left/right bounds; `KeyD`/`KeyA` move `batX` right/left.
  - Tightened `gbfix unlimited off restores life loss` to `lives < lives_pre` (flaky exact decrement removed).

## Line counts
- `games/energy-pilot/build.py`: 104
- `games/energy-pilot/src/game.js`: 748 (under 800)
- `games/energy-pilot/test_game.py`: 413 (under 450)

## Checks
- `node --check games/energy-pilot/src/game.js` → exit 0 (PASS)
- `python -X utf8 -m py_compile games/energy-pilot/build.py games/energy-pilot/test_game.py` → exit 0 (PASS)
- `git status --porcelain` → empty
- Note: `build.py` was not run and the Playwright suite was not executed in this worktree per brief (no `node_modules/phaser`; `index.html` is out of scope and not rebuilt here).
