# Brief gbfix-tests: Add regression E2E tests for Gridbreaker feedback fixes

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/2/game-slop` (branch `necro/gbfix-tests`, cut from `necro/gbfix`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gbfix-tests.md`.
Today is 2026-12-16 (Asia/Bangkok).

Context: Another agent (`gbfix-core`) is fixing 5 playtest issues in `games/energy-pilot/src/*.js`. Your job is to add focused Playwright E2E regression tests to `games/energy-pilot/test_game.py` so that after merging both branches and rebuilding `games/energy-pilot/index.html`, every single fix is automatically verified.

Allowed files to edit (ONLY this file):
- `games/energy-pilot/test_game.py`

Out of scope: Do NOT edit anything under `games/energy-pilot/src/`, `build.py`, `index.html`, or `docs/`. Note that in your isolated worktree, `games/energy-pilot/index.html` still has the OLD pre-fix build, so do NOT expect the new assertions to pass against the old HTML — just verify Python syntax (`python -X utf8 -m py_compile games/energy-pilot/test_game.py`) and inspect the test logic carefully.

## Contract implemented by `gbfix-core`
1. **Calm mode OFF by default**: `calmDefault()` always returns `false`, even when the browser has `reduced_motion='reduce'` (`prefers-reduced-motion: reduce`). `getState().calmMode` starts `False`.
2. **No 0-ball softlock after losing a life**:
   - Calling `window.__GB_TEST__.loseLife()` when `lives > 1` decrements `lives` AND keeps at least 1 live ball (`getState().balls >= 1`).
   - Also if all balls are lost while `lives > 1`, a replacement ball is automatically spawned so `balls >= 1`.
3. **Stage clear advances even when `share < era.shareEnd`**:
   - `window.__GB_TEST__.setShare(val)` sets `PlayScene.share` directly (without tearing).
   - Jump to `'denmark'` (`shareStart: 38`, `shareEnd: 56`), call `setShare(54)` (simulating the playtest screenshot!), then call `damageWall(500)` to clear all remaining bricks.
   - Expected: `bricksRemaining` becomes `0` on Denmark and the game immediately advances to `'europe'` (`getState().era == 'europe'`, `getState().bricksRemaining > 0`, `getState().balls >= 1`).
4. **Unlimited Lives mode**:
   - `window.__GB_TEST__.setUnlimitedLives(True)` sets `getState().unlimitedLives == True`.
   - Calling `window.__GB_TEST__.loseLife()` 5 times in a row keeps `getState().scene == 'PlayScene'` (never goes to `EndScene` blackout) and `getState().balls >= 1`.
   - Turning it back off (`setUnlimitedLives(False)`) restores normal life loss / blackout behavior.
   - TitleScene also has the `UNLIMITED LIVES OFF` toggle button (check in title state that `unlimitedLives` defaults to `False`).
5. **Faster arcade pacing & higher power-up frequency**:
   - `window.GB.CONFIG.ballSpeed >= 840`
   - `window.GB.CONFIG.dropChance >= 0.45`
   - Breaking 3 bricks at the start of a fresh era (`jumpEra('ny')`, `damageWall(3)`) guarantees at least 1 power-up drop spawned (`getState().drops >= 1`).

## Task
1. Read `games/energy-pilot/test_game.py` completely to understand its structure, helpers, and conventions.
2. Add a clean set of regression checks covering all 5 contract items above:
   - Include a quick check with `reduced_motion='reduce'` on a fresh browser context confirming `getState().calmMode is False` on load.
   - Check `GB.CONFIG.ballSpeed >= 840`, `GB.CONFIG.dropChance >= 0.45`, and guaranteed early drop on `damageWall(3)` after `jumpEra('ny')`.
   - Check `loseLife()` with `lives == 3` leaves `lives == 2` and `balls >= 1`.
   - Check Denmark stage-clear bug fix: `jumpEra('denmark')` -> `setShare(54)` -> `damageWall(500)` -> advances to `era == 'europe'` with `balls >= 1`.
   - Check Unlimited Lives mode: `setUnlimitedLives(True)` -> `loseLife()` 5 times -> still in `'PlayScene'` with `balls >= 1` and `unlimitedLives is True` -> `setUnlimitedLives(False)`.
3. Keep all existing 70 checks intact and keep `test_game.py` clean, concise, and under 500 lines.
4. Run `python -X utf8 -m py_compile games/energy-pilot/test_game.py` to verify zero syntax errors.

## Hard rules
- Commit on `necro/gbfix-tests` only, staging by name (`git add games/energy-pilot/test_game.py`). Never `git add -A`. Never push, merge, rebase or switch branches.
- Leave `git status --porcelain` empty in the worktree.
- Write concise notes to `C:/Users/tukum/Downloads/game-slop/gbfix-tests.md` listing the new test checks added, commit hash, and `py_compile` output.

## Done when
- All 5 regression checks are cleanly integrated into `games/energy-pilot/test_game.py`.
- `python -X utf8 -m py_compile games/energy-pilot/test_game.py` exits 0.
- Committed on `necro/gbfix-tests` and `git status --porcelain` is empty.
- Notes written to `C:/Users/tukum/Downloads/game-slop/gbfix-tests.md`.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1ty "gbfix-tests finished: N commits on necro/gbfix-tests, checks PASS, notes gbfix-tests.md"
(replace N with the actual commit count).
