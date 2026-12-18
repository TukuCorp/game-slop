# Brief gb-tests: Playwright E2E browser test suite for Gridbreaker

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/3/game-slop` (branch `necro/gb-tests`, cut from `necro/gridbreaker`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gb-tests.md`.
Today is 2026-12-16 (Asia/Bangkok).

Context: We are building **Gridbreaker**, a single-HTML Phaser 4.3 brick breaker (`games/energy-pilot/index.html`). Read `design/game-brief.md`, `games/energy-pilot/src/config.js`, and `docs/pilot/test_workflow.py` (for local Playwright conventions). Other lanes (`gb-render`, `gb-gameplay`) are writing `src/*.js`. Your job is to write the comprehensive E2E Playwright test `games/energy-pilot/test_game.py` against the `window.__GB_TEST__` contract below.

Out of scope: Do not touch `src/*.js`, `build.py`, `docs/`, or `activeContext.md`.

Contract (`window.__GB_TEST__` exposed by `games/energy-pilot/index.html`):
- `getState()` -> `{ scene, era, share, lives, score, balls, drops, enemies, calmMode, muted, bricksRemaining, fps, activeEffects }`
- `startGame()` -> starts PlayScene from TitleScene
- `jumpEra(eraId)` -> jumps to era (`'ny'`, `'niagara'`, `'denmark'`, `'europe'`, `'vietnam'`, `'asia'`)
- `spawnDrop(dropId, catchNow)` -> spawns drop (`solar`, `wind`, `hydro`, `nuclear`, `geo`, `battery`, `link`, `brownout`, `curtail`, `trip`, `fusion`, `gas`, `negative`, `flip`); if `catchNow=true`, applies it immediately
- `spawnEnemy(enemyId)` -> spawns enemy (`smog`, `train`, `slick`, `chain`)
- `triggerTear(nextEraId)` -> triggers mid-rally screen tear into `nextEraId`
- `damageWall(count)` -> breaks `count` bricks (`'all'` breaks whole wall)
- `loseLife()` -> drops ball / loses 1 life
- `winBoss()` -> retires final coal brick in Asia to hit 100% clean share and enter EndScene (win)
- `setBatX(x)` -> moves bat to logical x

## Task
1. Create `games/energy-pilot/test_game.py` (< 250 lines):
   - Starts a local `http.server.ThreadingHTTPServer` serving `games/energy-pilot/` on port 0, opens `index.html`.
   - Takes optional CLI arg `out_dir` for screenshots (defaults to `games/energy-pilot/shots`). Creates `out_dir` if missing.
   - Runs at BOTH viewports:
     - `phone`: `(393, 852)`, `has_touch=True`, `is_mobile=True`
     - `desktop`: `(1440, 900)`, `has_touch=False`, `is_mobile=False`
   - Asserts on each viewport:
     1. Zero `pageerror` and zero `console` errors (ignore `favicon.ico` 404).
     2. Zero horizontal overflow (`document.documentElement.scrollWidth <= vp_width`) and canvas rendered (`canvas.width > 0 && canvas.height > 0`).
     3. `window.__GB_TEST__` exists; starts on `TitleScene`; calling `startGame()` enters `PlayScene` in era `'ny'` with `lives === 3` and `balls >= 1`.
     4. Input check: on phone, touch drag across canvas moves bat; on desktop, ArrowRight/ArrowLeft keys move bat.
     5. Wall damage & clean share: `damageWall(10)` lowers `bricksRemaining` and raises `share` and `score`.
     6. All 14 drops: loops over all 14 drop IDs, calls `spawnDrop(id, true)` (resetting lives/era if `trip` drops lives), verifies no errors and fair-chaos caps (`balls <= 30`, `drops <= 12`).
     7. All 4 enemies: spawns `smog`, `train`, `slick`, `chain` and applies their hard counter (`wind`, `nuclear`, `hydro`, `link`), verifying no errors.
     8. All 6 eras + screen tear: jumps through `ny`, `niagara`, `denmark`, `europe`, `vietnam`, `asia`, triggers mid-rally screen tear (`triggerTear('niagara')`) verifying `lives` does not drop and `balls >= 1`, and saves a screenshot `{out_dir}/{vp}-{era}.png` for each era!
     9. Lose life & Blackout: calls `loseLife()` until `lives === 0` and verifies `EndScene` is reached.
     10. Restart & Asia dragon boss win: restarts into `PlayScene`, jumps to `'asia'`, calls `winBoss()`, verifies `share === 100` and `EndScene` (win) is reached.
   - Prints `PASS` / `FAIL` per check and ends with `ALL PASS []` (exit 0) or `FAILED [...]` (exit 1).

## Hard rules
1. Keep `test_game.py` under 250 lines, UTF-8, Windows-safe paths.
2. Commit on branch `necro/gb-tests` only, staging by name (`git add games/energy-pilot/test_game.py`). Never `git add -A`. Never push, merge, rebase, or switch branches.
3. Verify syntax with `python -X utf8 -m py_compile games/energy-pilot/test_game.py` in your worktree.
4. Leave `git status --porcelain` empty when done.

## Done when
- `games/energy-pilot/test_game.py` exists, passes `python -X utf8 -m py_compile`, covers every check above, is committed on `necro/gb-tests`, and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gb-tests.md` lists files changed, commit hash, and `py_compile` output.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1ty "gb-tests finished: N commits on necro/gb-tests, checks PASS, notes gb-tests.md"
(replace N with the real commit count).
