# Brief gbup-tests: Playwright E2E regression tests for all 10 Gridbreaker upgrades

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/3/game-slop` (branch `necro/gbup-tests`, cut from `necro/gbup`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gbup-tests.md`.
Today is 2026-12-17 (Asia/Bangkok).

Context: Gridbreaker (`games/energy-pilot/`) is adding all 10 research-backed upgrades from `research/2026-12-16_modern-brick-breakers.md` + 23 `/banana` art assets (`fam-*`, `icon-*`, `postcard-*`). Two other lanes run in parallel: `gbup-ui` (`overlays.js`, `render.js`, `audio.js`) and `gbup-core` (`entities.js`, `game.js`). Stay strictly on `games/energy-pilot/test_game.py`.

Allowed files to edit (ONLY this):
- `games/energy-pilot/test_game.py`

Out of scope: Do NOT edit any `src/*.js` file, `build.py`, `index.html`, `docs/`, or any other file. Do NOT run `build.py`.

## Contract implemented by `gbup-ui` and `gbup-core`
- `window.GB.ART` now contains 32 keys: 9 look2 + 3 `fam-{clean,trouble,gamble}` + 14 `icon-<id>` + 6 `postcard-<era>`.
- `window.GB.CONFIG.shakeMs === 0` and `shakeIntensity === 0` (zero screen shake).
- `window.__GB_TEST__.getState()` returns existing fields PLUS:
  - `surge` (int 0..3), `reserveId` (string or null), `highContrast` (bool), `trailsOff` (bool), `blackoutMode` (bool), `blackoutUnlocked` (bool), `clearedEras` (list of era ids), `lastToast` (string or null), `guideOpen` (bool), `postcardEra` (string or null).
- `window.__GB_TEST__` adds:
  - `openGuide()` / `closeGuide()`
  - `triggerSurge()` (returns bool)
  - `stashDrop(dropId)` / `releaseReserve()`
  - `setHighContrast(flag)` / `setTrailsOff(flag)`
  - `unlockBlackout()` / `startBlackout()`
  - `dismissPostcard()`

## Task
Read `games/energy-pilot/test_game.py` first and preserve ALL existing 83 checks untouched.
Add a clean new check function `run_upgrade_checks(page, ok)` (called once on the desktop context after the existing `gbfix` checks) that verifies all 10 upgrades with zero console errors:
1. **Asset pack loaded (`GB.ART`)**: confirm all 32 keys exist in `window.GB.ART` (`fam-clean`, `fam-trouble`, `fam-gamble`, all 14 `icon-*`, all 6 `postcard-*`).
2. **#1 Catch toast**: call `__GB_TEST__.spawnDrop('nuclear', true)`, wait 150ms, verify `getState().lastToast` contains `'NUCLEAR'`.
3. **#2 Power-up Field Guide**: call `__GB_TEST__.openGuide()`, wait 150ms, verify `getState().guideOpen === True`; call `__GB_TEST__.closeGuide()`, wait 150ms, verify `getState().guideOpen === False`.
4. **#3 & #8 Accessibility toggles & zero shake**: verify `GB.CONFIG.shakeMs === 0`; call `__GB_TEST__.setHighContrast(true)` and `__GB_TEST__.setTrailsOff(true)`, verify `getState().highContrast === True` and `getState().trailsOff === True`; reset both to `false`.
5. **#4 Era postcard**: call `__GB_TEST__.jumpEra('niagara')`, verify `GB.ERAS.niagara.ruleCue === 'SINE WAVE'`, call `__GB_TEST__.dismissPostcard()`, verify `getState().postcardEra` is `None`.
6. **#5 3-pip Surge**: call `spawnDrop('solar', true)`, `spawnDrop('wind', true)`, `spawnDrop('hydro', true)` so `getState().surge >= 3`; spawn a `smog` enemy (`spawnEnemy('smog')`), call `__GB_TEST__.triggerSurge()`, wait 150ms, verify it returned `True`, `getState().surge === 0`, and `'smog' not in getState().enemyIds`.
7. **#6 One-slot Drop Reserve**: call `__GB_TEST__.stashDrop('link')`, verify `getState().reserveId == 'link'`; call `__GB_TEST__.releaseReserve()`, verify `getState().reserveId is None`.
8. **#7 Aim preview config**: verify `GB.CONFIG.aimPreview === True` and `GB.CONFIG.stuckPulseSec >= 8`.
9. **#9 Era-clear cosmetic badges**: after `winBoss()` (or `jumpEra` + `winBoss`), verify `len(getState().clearedEras) >= 1` and `'asia' in getState().clearedEras`.
10. **#10 Post-win Blackout run**: call `__GB_TEST__.unlockBlackout()`, verify `getState().blackoutUnlocked === True`; call `__GB_TEST__.startBlackout()`, wait 250ms, verify `getState().blackoutMode === True`, `getState().unlimitedLives === False`, and `getState().lives == 3`.

Also save one screenshot of the open Power-up Field Guide (`shots/desktop-guide.png`) if a shots directory is active. Keep `test_game.py` under 450 lines.

## Hard rules
1. Commit on branch `necro/gbup-tests` only, staging by name (`git add games/energy-pilot/test_game.py`). Never `git add -A`. Never push, merge, rebase, or switch branches.
2. Validate syntax with `python -X utf8 -m py_compile games/energy-pilot/test_game.py`.
3. Leave `git status --porcelain` empty when done.

## Done when
- `python -X utf8 -m py_compile games/energy-pilot/test_game.py` passes
- `games/energy-pilot/test_game.py` is committed on `necro/gbup-tests` and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gbup-tests.md` records changes, commit hash, line count, and check output.

## Last action (mandatory)
When finished, run:
hc send t1vt "gbup-tests finished: N commits on necro/gbup-tests, checks PASS, notes gbup-tests.md"
