# gbup-core notes (2026-12-17)

## Files changed (only allowed files)
- `games/energy-pilot/src/entities.js`
- `games/energy-pilot/src/game.js`

An earlier run had uncommitted partial edits in both files; this run reviewed them against the brief, finished the remaining items, and committed everything together.

## Commit
- Branch: `necro/gbup-core`
- Commit: `6c6c168` Finish Gridbreaker core upgrades: surge, reserve, stuck pulse, postcards, badges, blackout (1 commit on top of `a24b39a`)
- Staged by name only: `git add games/energy-pilot/src/entities.js games/energy-pilot/src/game.js`
- `git status --porcelain` empty after commit.

## Line counts
- `games/energy-pilot/src/entities.js`: 638 lines (was 633; under 850/1000)
- `games/energy-pilot/src/game.js`: 664 lines (was 645; under 850/1000)

## Check output
- `node --check games/energy-pilot/src/entities.js` -> exit 0 (PASS)
- `node --check games/energy-pilot/src/game.js` -> exit 0 (PASS)
- Node smoke test of entities.js (temp scratch script, not committed; stubs scene/window) -> `ALL PASS` (23 checks): catch toast, surge increment, auto-stash vs `forceImmediate`, stash/release validations, surge clear/unlock/6-brick damage/toast/audio, stuck-pulse nudge without brick clear, brick-hit reset, catch-only trail + trails-off, battery arm/consume preserved.
- Full Playwright E2E not run on this branch: `index.html` is the pre-built bundle (out of scope to rebuild here) and `overlays.js`/`render.js`/`audio.js` are still the stubs on this branch; merge lanes then run `python -X utf8 games/energy-pilot/test_game.py`.

## What is implemented
### entities.js
- #1 `applyDrop` fires `hooks.onDropToast(dropId, dropDef.toast, dropDef.family)` (via a guarded `toast` helper used by all toasts).
- #3 emerald upward trail in `updateTwist` for falling `catch`-family drops only; skipped when `GB._trailsOff` or `hooks.isCalm()`.
- #5 `W.surge` (0..3) in `createWorld` + `W.resetRunState()`; increments on applied catch drops (not when stashed; battery still arms). `W.triggerSurge()` resets surge, clears smog + chain, force-unlocks all locked bricks, damages up to 6 lowest (bottom-most) alive bricks by 1 HP (era-change guarded), plays `'surge'`, toasts `SURGE - GRID CLEARED` with family `catch`, returns bool.
- #6 `W.reserveId` persists across walls, reset in `resetRunState()`; `stashDrop` (catch/gamble only, one slot, `'reserve'` audio, `STASHED <NAME>` toast); auto-stash on natural catch while `effects.solar` / `effects.nuclear` / `effects.battery` is active and slot empty, bypassed by `{ forceImmediate: true }`; `releaseReserve()` returns id (or false), plays `'reserve'`, applies with `forceImmediate`.
  - Note: auto-stash checks `effects.solar/nuclear/battery` (not `armed.battery`), so an armed Battery still consumes on the next natural catch as before.
- #7 `W.sinceBrickHit` increments in `update`, resets on any brick damage or `buildWall`; at `CFG.stuckPulseSec` (12s) with live non-beam balls + alive bricks it resets, pushes near-horizontal balls to |vy| >= 180, jitters angle ~0.07 rad preserving speed, never damages/clears a brick.

### game.js
- Persistence (try/catch localStorage): `clearedErasGet/Add` (`gb_cleared_eras`), `blackoutUnlockedGet/Unlock` (`gb_won` = `'1'`). Eras recorded on `triggerTear` leaving an era, `winGame` (asia + unlock), and `doEnd(win)` (era + unlock).
- TitleScene: compact buttons START, UNLIMITED LIVES, CALM MODE, SOUND, FIELD GUIDE (overlays.openGuide), HIGH CONTRAST OFF/ON, TRAILS ON/OFF, conditional BLACKOUT RUN (3 LIVES); badges at (540, 710); hint moved to y 1780; `shakeIntensity` stays 0 in config.
- PlayScene: `onDropToast` hook sets `lastToast` + overlays.showToast; P key and top-right GUIDE button pause physics (`paused`/`guideOpen`) via `openGuide`/`closeGuide`; era postcards shown on era start (initial `ny` in create and every `switchEra` tear/jump) unless `skipPostcard`, non-blocking, `postcardEra` cleared on overlay done or `dismissPostcard()`; Space / SURGE button triggers surge when ready else releases reserve, R releases reserve; aim preview on `aimGfx` (depth 18) for 2.0s after serve (initial ball and `spawnServeBall`), gated by `CFG.aimPreview && !trailsOff`, cleared on timer or brick collision; blackout mode forces `unlimitedLives = false` and `lives = 3`.
- EndScene: badges at (540, 740); PLAY AGAIN, conditional BLACKOUT RUN (win or unlocked), TITLE buttons.
- `getState()`/`buildState()` now expose all 10 new fields (surge, reserveId, highContrast, trailsOff, blackoutMode, blackoutUnlocked, clearedEras, lastToast, guideOpen, postcardEra) in PlayScene as well as Title/End default/last state; `patchLastState` keeps Title/End snapshots in sync after toggles/unlock.
- `window.__GB_TEST__` adds openGuide, closeGuide, triggerSurge, stashDrop, releaseReserve, setHighContrast, setTrailsOff, unlockBlackout, startBlackout, dismissPostcard; existing APIs unchanged. `testSpawnDrop(dropId, true)` now calls `applyDrop(dropId, { forceImmediate: true })` so existing E2E catch checks apply immediately even while a clean buff is active.

## Notes for integration
- `GB.Overlays.*`, `GB.Render.drawAimPreview` and `GB.Render.setHighContrast` are all guarded (`if (GB.Overlays && ...)` / try-catch), so the current stub files run without throwing; after merging `gbup-ui`, real overlays/render take effect automatically.
- Playfield top buttons: GUIDE at (965, 228, 180x64), SURGE at (150, 228, 200x64) — placed in the 192..288 gap below the HUD strip so they don't collide with HUD bitmap text; overlays' toast (depth 82, y~248) draws above them for ~1.1s if a long toast appears. Adjust positions in `PlayScene.create` if UI lane wants them elsewhere.
- Initial PlayScene now shows the `ny` postcard (`postcardEra = 'ny'`) via `showEraPostcard('ny')`; `skipPostcard: true` in scene data suppresses it. Space is ignored for surge/reserve while a postcard is up and for 250ms after an overlay `onDone`, so "Space to skip" doesn't also fire surge.
- Existing test 6/7 semantics preserved: `spawnDrop(id, true)` bypasses auto-stash; `spawnDrop(id, false)` still spawns a falling drop; battery double-next-catch behavior unchanged.
