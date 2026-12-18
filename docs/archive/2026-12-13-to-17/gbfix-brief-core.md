# Brief gbfix-core: Gridbreaker bug fixes, pacing & unlimited lives

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/1/game-slop` (branch `necro/gbfix-core`, cut from `necro/gbfix`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gbfix-core.md`.
Today is 2026-12-16 (Asia/Bangkok).

Context: Playtesting on mobile (`tukucorp.github.io`) surfaced 5 concrete issues in Gridbreaker (`games/energy-pilot/`). Another agent (`gbfix-tests`) is updating `games/energy-pilot/test_game.py` against the exact contract below. Stay strictly on your 4 source files.

Allowed files to edit (ONLY these):
- `games/energy-pilot/src/config.js`
- `games/energy-pilot/src/entities.js`
- `games/energy-pilot/src/game.js`
- `games/energy-pilot/src/render.js`

Out of scope: Do NOT edit `games/energy-pilot/test_game.py`, `games/energy-pilot/build.py`, `games/energy-pilot/index.html`, `docs/`, or any other file. Do NOT run `build.py` (it needs `node_modules/phaser` which is in the main checkout, not the worktree).

## Task

Implement all 5 fixes cleanly, keeping every file under 700 lines (well below the 1000-line cap) and preserving all existing `GB.*` and `window.__GB_TEST__` APIs.

### 1. Calm mode OFF by default (`src/game.js`, `src/config.js`)
- Change `calmDefault()` in `src/game.js` so it ALWAYS returns `false` (do NOT auto-enable from `prefers-reduced-motion`).
- Keep the TitleScene `CALM MODE OFF` / `CALM MODE ON` toggle working and persisted in `GB._calmMode`.

### 2. Fix 0-ball softlock after losing a life (`src/game.js`)
- Root cause: `loseLife()` decremented `this.lives` without spawning a replacement ball, and `updateBalls()` checked `!this.balls.some(x => !x.dead)` which could be fooled by temporary `beam` balls.
- Add a helper `PlayScene.prototype.spawnServeBall = function ()`:
  - Spawns one ball at `(this.batX, GEO.BAT_Y - 140)` with velocity `( (Math.random() < 0.5 ? -1 : 1) * 160, -CFG.ballSpeed )` (fresh `CFG.ballSpeed`, not huge/piercing/beam).
- Add a helper `PlayScene.prototype.hasLiveRealBall = function ()`: returns `this.balls.some(function (b) { return !b.dead && !b.beam; })`.
- In `updateBalls(dt)` when a non-beam ball exits below `GEO.FY1`:
  - Remove it, then check `if (!this.hasLiveRealBall())`:
    - If `this.world.consumeLostBallSave()` returns a save (`geo` or `hydro`), spawn a serve ball and play `'dropCatch'`.
    - Otherwise call `this.loseLife('lostBall')`.
- In `loseLife(reason)`:
  - If `this.ended` return.
  - Play `'lifeLost'` audio.
  - If `this.unlimitedLives`: do NOT decrement `this.lives` to 0 and do NOT end the run. If `!this.hasLiveRealBall()`, call `this.spawnServeBall()`. Return.
  - Normal mode: `this.lives = Math.max(0, this.lives - 1)`. If `this.lives <= 0`, set `this.ended = true; this._pendingEnd = true;`. Else if `!this.hasLiveRealBall()`, call `this.spawnServeBall()`.
- Safety invariant in `PlayScene.prototype.update(time, delta)` right after `this.updateBalls(dt)`:
  - `if (!this.ended && (this.unlimitedLives || this.lives > 0) && !this.hasLiveRealBall()) this.spawnServeBall();`
  - Note: in `testLoseLife()`, keep normal behavior when `lives` hits 0 (transitions to `EndScene`), and if `lives > 0` or `unlimitedLives`, a live ball remains.

### 3. Fix stage clear doing nothing when bricks reach 0 (`src/game.js`, `src/entities.js`)
- Root cause: negative prices (`-0.25/s`) or coal train refills (`-1.5`) can reduce `this.share` so that breaking the last brick leaves `this.share < era.shareEnd` (e.g., 54% in Denmark where `shareEnd` is 56%). Nothing checked `bricksRemaining() === 0`.
- Add helper `PlayScene.prototype.checkStageClear = function ()`:
  - If `this.ended || this.tearing || !this.world` return.
  - If `this.world.bricksRemaining() === 0`:
    - If `this.eraId !== 'asia'`: bump `this.share = Math.max(this.share, ERAS[this.eraId].shareEnd)` and call `this.triggerTear(this.nextEraId())`.
    - Else (`asia`): call `this.winGame()`.
- Call `this.checkStageClear()` at the end of `onBrickBroken()` AND once per frame in `PlayScene.prototype.update()` after `world.update(dt)` and `updateBalls(dt)`.
- Also in `entities.js` `breakBrick()`: on `'asia'`, keep the existing coal-cleared win trigger AND ensure clearing all bricks also wins via `checkStageClear()`.

### 4. Add Unlimited Lives mode (`src/config.js`, `src/game.js`, `src/render.js`)
- In `src/config.js`: add `unlimitedLives: false` to `GB.CONFIG`.
- In `src/game.js`:
  - Track `GB._unlimitedLives = !!GB._unlimitedLives` (default `false`).
  - On `TitleScene`: add a toggle button `UNLIMITED LIVES OFF` / `UNLIMITED LIVES ON` alongside `START`, `CALM MODE`, and `SOUND`. Arrange buttons cleanly with zero overlap on 1080x1920:
    - `START` at `y=830`, `w=560, h=130`
    - `UNLIMITED LIVES OFF/ON` at `y=1000`, `w=660, h=105`
    - `CALM MODE OFF/ON` at `y=1135`, `w=660, h=105`
    - `SOUND ON/OFF` at `y=1270`, `w=660, h=105`
    - `DRAG OR MOVE TO PLAY` hint at `y=1420`
  - Pass `unlimitedLives` into `PlayScene`, `EndScene`, `Play Again`, `ENTER` key start, `resetRun()`, and `ensurePlay()`.
  - Include `unlimitedLives: !!this.unlimitedLives` in `defaultState()`, `PlayScene.buildState()`, and `this.hud.update({...})`.
  - Add to `window.__GB_TEST__`:
    - `setUnlimitedLives: function (flag) { GB._unlimitedLives = !!flag; var p = activePlay(); if (p) { p.unlimitedLives = !!flag; p.getState(); } }`
    - `setShare: function (val) { queueOrRun(function (p) { p.share = clamp(+val || 0, 0, 100); p.getState(); }); }`
- In `src/render.js` `createHUD`:
  - In `draw(state)`: when `state.unlimitedLives` is true, instead of drawing mini-bats under `LIVES`, draw the bitmap text `'INF'` right-aligned to `x=1044` at `y=50` in `onCol` (scale 5, font `'D57'`). Otherwise draw mini-bats as before.

### 5. Faster Phaser-style arcade pacing + higher power-up frequency from start (`src/config.js`, `src/entities.js`, `src/game.js`)
- In `src/config.js`:
  - `ballSpeed: 860` (was 680)
  - `ballSpeedMin: 620` (was 460)
  - `ballSpeedMax: 1280` (was 1020)
  - `batSpeed: 1220` (was 980)
  - `dropSpeed: 310` (was 235)
  - `dropChance: 0.50` (was 0.28)
  - `rallySpeedStep: 18`
  - `earlyDropBrick: 2`
- In `src/entities.js`:
  - Track `W.eraBricksBroken = 0` (reset to 0 in `buildWall()`).
  - In `breakBrick(brick, opts)`: increment `W.eraBricksBroken++`.
    - If `!opts.noDrop && W.eraBricksBroken === (CFG.earlyDropBrick || 2)`: force-spawn a fun clean catch power-up (`['link', 'solar', 'nuclear', 'wind', 'hydro'][Math.floor(Math.random() * 5)]`) at `(brick.x, brick.y)` with `{ guaranteed: true }`.
    - Otherwise keep the `Math.random() < (CFG.dropChance || 0.50)` roll to call `W.spawnDropAt(brick.x, brick.y)`.
  - In `W.spawnDropAt(x, y)`: use weighted selection instead of uniform:
    - 65% chance from `catch` family (`solar`, `wind`, `hydro`, `nuclear`, `geo`, `battery`, `link`)
    - 22% chance from `gamble` family (`fusion`, `gas`, `negative`, `flip`)
    - 13% chance from `dodge` family (`brownout`, `curtail`, `trip`), EXCEPT during the first 12 seconds of `'ny'` (`W.eraId === 'ny' && W.time < 12`) exclude `'trip'` so the player doesn't instant-die right at the start.
- In `src/game.js`:
  - On bat bounce in `updateBalls(dt)`: increase ball speed by `+(CFG.rallySpeedStep || 18)` clamped to `[CFG.ballSpeedMin, CFG.ballSpeedMax]`, and add a subtle bat recoil punch (`this.batPunch = 1`, decaying over ~100ms, offsetting `this.bat.y = GEO.BAT_Y + this.batPunch * 8` when `!this.calmMode`).
  - Keep `this.addBall(...)` initial serve velocity brisk (`180, -CFG.ballSpeed`).

## Hard rules
- Run `node --check games/energy-pilot/src/config.js`, `node --check games/energy-pilot/src/entities.js`, `node --check games/energy-pilot/src/game.js`, `node --check games/energy-pilot/src/render.js` to confirm zero JS syntax errors.
- Commit on `necro/gbfix-core` only, staging files by name (`git add games/energy-pilot/src/config.js games/energy-pilot/src/entities.js games/energy-pilot/src/game.js games/energy-pilot/src/render.js`). Never `git add -A`. Never push, merge, rebase or switch branches.
- Leave `git status --porcelain` empty in the worktree.
- Write concise notes to `C:/Users/tukum/Downloads/game-slop/gbfix-core.md` listing files changed, commits (`git log --oneline necro/gbfix..`), syntax check outputs, and line counts of all 4 files.

## Done when
- All 5 tasks implemented cleanly across the 4 JS files.
- `node --check` passes on all 4 files.
- Every edited file is under 700 lines.
- Committed on `necro/gbfix-core` and `git status --porcelain` is empty.
- Notes written to `C:/Users/tukum/Downloads/game-slop/gbfix-core.md`.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1ty "gbfix-core finished: N commits on necro/gbfix-core, checks PASS, notes gbfix-core.md"
(replace N with the actual commit count).
