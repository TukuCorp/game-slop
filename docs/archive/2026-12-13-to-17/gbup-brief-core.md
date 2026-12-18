# Brief gbup-core: Gridbreaker gameplay & scene upgrades (all 10 research items)

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/2/game-slop` (branch `necro/gbup-core`, cut from `necro/gbup`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gbup-core.md`.
Today is 2026-12-17 (Asia/Bangkok).

Context: Gridbreaker (`games/energy-pilot/`) is adding the top 10 research-backed upgrades from `research/2026-12-16_modern-brick-breakers.md`. Two other lanes run in parallel: `gbup-ui` (`src/overlays.js`, `src/render.js`, `src/audio.js`) and `gbup-tests` (`test_game.py`). Stay strictly on your 2 files.

Allowed files to edit (ONLY these):
- `games/energy-pilot/src/entities.js`
- `games/energy-pilot/src/game.js`

Out of scope: Do NOT edit `config.js`, `overlays.js`, `render.js`, `audio.js`, `test_game.py`, `build.py`, `index.html`, `docs/`, or any other file. Do NOT run `build.py` (needs `node_modules` in the main checkout).

## Shared Contract (already in `config.js` / `overlays.js` / `render.js`)
- `GB.DROPS[id]` now has `.toast` (e.g. `'NUCLEAR - PIERCE THE TRAIN'`) and `.effect`.
- `GB.ERAS[eraId]` now has `.ruleCue` (e.g. `'CLASSIC 45S'`, `'SINE WAVE'`, `'WIND GUST'`, `'PORTALS'`, `'SOLAR SPLIT'`, `'COAL DRAGON'`).
- `GB.CONFIG` now has: `shakeMs: 0`, `shakeIntensity: 0`, `highContrast: false`, `trailsOff: false`, `aimPreview: true`, `surgeNeed: 3`, `stuckPulseSec: 12`, `toastMs: 1100`, `postcardMs: 2200`.
- `GB.Overlays` provides:
  - `openGuide(scene, onClose)` / `closeGuide()`
  - `showPostcard(scene, eraId, onDone)` / `dismissPostcard()`
  - `showToast(scene, text, family)`
  - `drawBadges(scene, clearedEras, x, y)`
- `GB.Render` provides:
  - `drawAimPreview(gfx, x, y, vx, vy, highContrast)`
  - `setHighContrast(flag)`
  - `hud.update(state)` accepts `surge`, `surgeMax`, `reserveId`, `blackoutMode`, `highContrast`.
- `GB.Audio.play` accepts `'surge'` and `'reserve'`.
- Always guard calls to `GB.Overlays.*` and `GB.Render.drawAimPreview` / `setHighContrast` with `if (GB.Overlays && ...)` so nothing throws if a helper is absent.

## Task

Keep every file under 850 lines (well below the 1000-line cap) and preserve ALL existing `GB.*` and `window.__GB_TEST__` APIs and all 83 existing E2E behaviors!

### 1. `games/energy-pilot/src/entities.js`
1. **#1 Catch Toast hook**:
   - In `applyDrop(dropId)` (when a drop is caught), call `if (W.hooks.onDropToast) W.hooks.onDropToast(dropId, dropDef.toast, dropDef.family)`.
2. **#3 Catch-only drop trail**:
   - In `update(dt)` / `drawTwist`, when `!GB._trailsOff && !(W.hooks.isCalm && W.hooks.isCalm())`, draw a subtle upward emerald trail behind falling `catch`-family drops on `W.twistGfx` (never on dodge drops).
3. **#5 Telegraphed 3-pip Surge**:
   - Add `W.surge = 0` (reset on `buildWall`? Keep across eras in a run, reset only on new run or when spent! Initialize `W.surge = 0` in `createWorld`, add `W.resetRunState()`).
   - Whenever a `catch`-family drop is caught (and not stashed), increment `W.surge = Math.min(CFG.surgeNeed || 3, W.surge + 1)`.
   - Add `W.triggerSurge()`:
     - If `W.surge < (CFG.surgeNeed || 3)` return `false`.
     - Reset `W.surge = 0`.
     - Clear all active `smog` and `chain` enemies (unlock all locked bricks!), damage up to 6 lowest alive bricks by 1 HP each, play `'surge'` audio, and fire `W.hooks.onDropToast('surge', 'SURGE - GRID CLEARED', 'catch')`. Return `true`.
4. **#6 One-slot Drop Reserve**:
   - Add `W.reserveId = null` (persists across eras, reset on new run).
   - Add `W.stashDrop(dropId)`: if `!W.reserveId` and drop is `catch` or `gamble`, sets `W.reserveId = dropId`, plays `'reserve'`, shows toast `'STASHED ' + drop.name.toUpperCase()`, returns `true`.
   - Auto-stash rule (zero extra mobile controls): when catching a `catch` drop while `W.reserveId` is empty AND `W.effects.solar || W.effects.nuclear || W.effects.battery` is already active (i.e. player already has an active clean buff), stash it into `W.reserveId` instead of overwriting/wasting it — UNLESS called from `applyDrop(dropId, { forceImmediate: true })` (so existing tests calling `spawnDrop(id, true)` still apply immediately unless `reserve` is explicitly tested!).
   - Add `W.releaseReserve()`: if `!W.reserveId` return `false`; pop `id = W.reserveId; W.reserveId = null;`, play `'reserve'`, call `W.applyDrop(id, { forceImmediate: true })`, return `id`.
5. **#7 Stuck-ball pulse**:
   - Track `W.sinceBrickHit = 0` (reset to 0 whenever any brick takes damage).
   - If `W.sinceBrickHit >= (CFG.stuckPulseSec || 12)` and there are live non-beam balls and alive bricks: reset `W.sinceBrickHit = 0`, gently nudge each live ball's `vy` away from near-horizontal (`Math.abs(b.vy) < 180` -> push downward/upward by 180) and slightly jitter angle, never auto-clearing a brick.

### 2. `games/energy-pilot/src/game.js`
1. **Persistence helpers (`try/catch` around `localStorage`)**:
   - `clearedErasGet()` / `clearedErasAdd(eraId)` via `localStorage` key `'gb_cleared_eras'` (JSON array of era ids).
   - `blackoutUnlockedGet()` / `blackoutUnlock()` via `localStorage` key `'gb_won'` (`'1'`).
   - Record an era as cleared whenever `advanceEra` / `triggerTear` leaves an era or when `winBoss` finishes `asia` (which also calls `blackoutUnlock()`).
2. **TitleScene upgrades**:
   - Keep existing `START`, `UNLIMITED LIVES`, `CALM MODE`, `SOUND` buttons working cleanly (compact vertical spacing so everything fits comfortably inside `1080x1920` with zero overlap!).
   - Add **#2 `FIELD GUIDE`** button -> opens `GB.Overlays.openGuide(this, ...)`.
   - Add **#8 Accessibility toggles**: `HIGH CONTRAST OFF/ON` (`GB._highContrast`, calls `GB.Render.setHighContrast`) and `TRAILS ON/OFF` (`GB._trailsOff`). Keep `shakeIntensity = 0` (zero screen shake!).
   - Add **#9 Era-clear cosmetic badges**: call `GB.Overlays.drawBadges(this, clearedErasGet(), 540, 710)`.
   - Add **#10 Blackout Score Run button** (shown/enabled when `blackoutUnlockedGet()` is true): `BLACKOUT RUN (3 LIVES)` -> starts `PlayScene` with `{ blackoutMode: true, unlimitedLives: false, ... }`.
3. **PlayScene upgrades**:
   - **#1 Catch Toast**: pass `onDropToast: function (id, text, fam) { self.lastToast = text; if (GB.Overlays && GB.Overlays.showToast) GB.Overlays.showToast(self, text, fam); }` in `hooks`.
   - **#2 Pause + Field Guide**: pressing `P` or tapping a small `GUIDE` button in the top-right HUD pauses physics (`this.paused = true`) and opens `GB.Overlays.openGuide(this, function () { self.paused = false; self.guideOpen = false; })`.
   - **#4 Era Postcard**: on era start/tear (when not suppressed by `skipPostcard`), show `GB.Overlays.showPostcard(this, eraId, ...)` as a non-blocking skippable overlay (`this.postcardEra = eraId`, cleared on dismiss). IMPORTANT: do NOT freeze `window.__GB_TEST__` calls or break existing E2E tests — gameplay/serve continues cleanly and `dismissPostcard()` clears it immediately!
   - **#5 Surge & #6 Reserve triggers**:
     - Pressing `Space` (or tapping the HUD surge/reserve area): if `world.surge >= (CFG.surgeNeed || 3)`, triggers `world.triggerSurge()`; else if `world.reserveId`, triggers `world.releaseReserve()`.
     - Pressing `R` releases reserve directly (`world.releaseReserve()`).
   - **#7 Aim preview on serve**: for the first `2.0` seconds after `spawnServeBall()` (when `CFG.aimPreview && !this.trailsOff`), draw `GB.Render.drawAimPreview(this.aimGfx, b.x, b.y, b.vx, b.vy, this.highContrast)` on a dedicated graphics layer (`depth 18`), clearing it once the timer expires or ball hits a brick.
   - **#10 Blackout Mode**: when `this.blackoutMode` is true, force `this.unlimitedLives = false` and `this.lives = 3` (fixed 3 lives, score-only run across the 6 eras).
4. **EndScene upgrades**:
   - Render cosmetic era badges via `GB.Overlays.drawBadges(this, clearedErasGet(), 540, 740)`.
   - If `win` or `blackoutUnlockedGet()`, show a `BLACKOUT RUN` button alongside `PLAY AGAIN` and `TITLE`.
5. **Test Hook (`window.__GB_TEST__`) & `getState()`**:
   - Add to `getState()`: `surge`, `reserveId`, `highContrast`, `trailsOff`, `blackoutMode`, `blackoutUnlocked`, `clearedEras`, `lastToast`, `guideOpen`, `postcardEra`.
   - Add to `window.__GB_TEST__`:
     - `openGuide()` / `closeGuide()`
     - `triggerSurge()` (returns boolean)
     - `stashDrop(dropId)` / `releaseReserve()`
     - `setHighContrast(flag)` / `setTrailsOff(flag)`
     - `unlockBlackout()` / `startBlackout()`
     - `dismissPostcard()`

## Hard rules
1. Commit on branch `necro/gbup-core` only, staging files by name (`git add games/energy-pilot/src/entities.js games/energy-pilot/src/game.js`). Never `git add -A`. Never push, merge, rebase, or switch branches.
2. Validate syntax with `node --check games/energy-pilot/src/entities.js` and `node --check games/energy-pilot/src/game.js`.
3. Keep each file strictly under 1000 lines (aim < 850).
4. Leave `git status --porcelain` empty when done.

## Done when
- `node --check games/energy-pilot/src/entities.js` passes
- `node --check games/energy-pilot/src/game.js` passes
- Both files are committed on `necro/gbup-core` and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gbup-core.md` records files changed, commit hashes, line counts, check output, and any notes for integration.

## Last action (mandatory)
When finished, run:
hc send t1vt "gbup-core finished: N commits on necro/gbup-core, checks PASS, notes gbup-core.md"
