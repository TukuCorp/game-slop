# gbup-tests notes (2026-12-17)

## Changes
- Edited only `games/energy-pilot/test_game.py` (101 insertions, 0 deletions; all existing checks untouched).
- Added `run_upgrade_checks(page, ok)`, called once on a fresh desktop (1440x900) context in `main()` after `run_gbfix_regressions(browser, url)`, with console/page-error capture ending in a `gbup no console/page errors` check.
- Covers all 10 upgrades per brief:
  1. Asset pack: all 32 `GB.ART` keys (9 look2: dock-* x6, mat-vietnam, mat-asia, tile-asia; `fam-clean/trouble/gamble`; 14 `icon-*` from DROPS; 6 `postcard-*` from ERAS).
  2. #1 Catch toast: `spawnDrop('nuclear', true)`, `lastToast` contains `NUCLEAR`.
  3. #2 Field Guide: `openGuide()`/`closeGuide()` toggling `guideOpen`; screenshots open guide to `shots/desktop-guide.png` (ROOT/shots).
  4. #3/#8: `shakeMs === 0` and `shakeIntensity === 0`; `setHighContrast(true)`/`setTrailsOff(true)` verified, then reset to `false`.
  5. #4 Postcard: `jumpEra('niagara')`, `ruleCue === 'SINE WAVE'`, `dismissPostcard()` -> `postcardEra is None`.
  6. #5 Surge: solar+wind+hydro caught (surge >= 3 precondition), smog spawned, `triggerSurge()` returns True, surge back to 0, smog gone from `enemyIds`.
  7. #6 Reserve: `stashDrop('link')` -> `reserveId == 'link'`; `releaseReserve()` -> None.
  8. #7 Aim: `aimPreview === True`, `stuckPulseSec >= 8`.
  9. #9 Badges: `ensure_play(page, 'asia')` + `winBoss()` -> `'asia' in clearedEras`.
  10. #10 Blackout: `unlockBlackout()` -> `blackoutUnlocked`; `startBlackout()` -> `blackoutMode`, `unlimitedLives is False`, `lives == 3`.

## Commit
- Branch: `necro/gbup-tests`
- Commit: `3e628ed` Add Playwright E2E checks for all 10 Gridbreaker upgrades (1 commit on top of `e23f27f`)
- Staged by name only: `git add games/energy-pilot/test_game.py`
- `git status --porcelain` empty after commit.

## Line count
- `games/energy-pilot/test_game.py`: 383 lines (under the 450 limit; was 282).

## Check output
- `python -X utf8 -m py_compile games/energy-pilot/test_game.py` -> exit 0 (PASS, no output).
- Full Playwright E2E not run on this branch: the gbup-ui/gbup-core hooks (`triggerSurge`, `stashDrop`, `lastToast`, `blackoutMode`, etc.) are not yet present in `src/`/`index.html` on `necro/gbup-tests` (verified by grep; parallel lanes not merged yet). Run `python -X utf8 games/energy-pilot/test_game.py` after merging those lanes; it will also produce `shots/desktop-guide.png`.
