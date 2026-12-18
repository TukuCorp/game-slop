# Brief gb-gameplay: Gridbreaker Phaser 4.3 entities, twists, boss, and scenes

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/2/game-slop` (branch `necro/gb-gameplay`, cut from `necro/gridbreaker`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gb-gameplay.md`.
Today is 2026-12-16 (Asia/Bangkok).

Context: We are building **Gridbreaker**, a single-HTML Phaser 4.3 brick breaker where clean power fights the fossil wall across 6 historical eras (`ny`, `niagara`, `denmark`, `europe`, `vietnam`, `asia`). Read `design/game-brief.md` and `games/energy-pilot/src/config.js` first. You may also inspect `games/energy-pilot/sketches/` for the verified bat-feel, ball-storm, and screen-tear mechanics. Another lane (`gb-render`) is writing `src/render.js` and `src/audio.js`; another lane (`gb-tests`) is writing `test_game.py`. Stay strictly on your two files.

Out of scope: Do not touch `src/config.js`, `src/render.js`, `src/audio.js`, `build.py`, `test_game.py`, `docs/`, or `activeContext.md`.

Decided (do not re-open):
- Phaser 4.3.0 (`Phaser.AUTO`, `1080x1920`, `Phaser.Scale.FIT`, `Phaser.Scale.CENTER_BOTH`). Never use removed Phaser 3 APIs (`preFX`, `postFX`, `setPipeline`, `setTintFill`, `BitmapMask`, `Geom.Point`, `Math.PI2`). Use `Phaser.Input.Events.*`, `Phaser.Scenes.Events.SHUTDOWN` to clean up any persistent listeners.
- Exact 1080x1920 logical coordinate space (`GB.GEO`). One control all run: move the bat (phone thumb drag anywhere with bat drawn above thumb; desktop mouse move or Left/Right arrow keys).
- Fair chaos caps: `balls <= 30`, `drops <= 12`, `flashes <= 3/sec`, plus Calm mode (auto-enabled on `prefers-reduced-motion: reduce`).
- Sandboxed Claude artifact rules: wrap `localStorage` in `try/catch`, zero `alert()`, zero external requests.
- Use `GB.Render` and `GB.Audio` per the contract below (guard with `if (GB.Audio) ...` so syntax/boot stays resilient):
  - `GB.Audio.unlock()`, `GB.Audio.setMuted(bool)`, `GB.Audio.isMuted()`, `GB.Audio.play(event, eraId)`
  - `GB.Render.initTextures(scene)` -> textures `'ball'`, `'brick_<era>_<C|c|G|g|O|o|*>'`, `'bat_<era>'`, `'drop_<era>_<id>'`, `'field_<era>'`, `'frame_<era>'`, `'dock_<era>'`, `'enemy_smog'`, `'enemy_train'`, `'enemy_slick'`, `'enemy_chain'`
  - `GB.Render.createHUD(scene)` -> `{ update({ score, share, lives, eraId, calm, muted }), destroy() }`
  - `GB.Render.makeTextTexture(scene, key, text, color, scale, fontKey)` -> returns `key`
  - `GB.Render.playTearEffect(scene, fromEraId, toEraId, calmMode, onDone)`

## Task
1. Create `games/energy-pilot/src/entities.js` (< 550 lines) attaching `GB.Entities`:
   - Data-driven wall builder from `GB.ERAS[eraId].layout` (exact 14-column grid at `x = FX0 + col*BW + BW/2`, `y = WALL_Y + row*BH + BH/2`):
     - `O`/`o` Oil: 1 hit, chance to spawn `slick` enemy on bat line.
     - `G`/`g` Gas: 1 hit, blasts 8 surrounding bricks.
     - `C`/`c` Coal: 3 hits, leaks `smog` enemy on hit/break.
     - `*` Furnace light: 3 hits (dragon eyes / plant cores), counts toward boss segments in Asia.
   - All 14 drops (`GB.DROP_IDS`), falling at `GB.CONFIG.dropSpeed`, capped at `GB.CONFIG.maxDrops`:
     - Catch (7): `solar` (bat fires upward laser beam for 6s), `wind` (gust clears smog + lifts balls upward), `hydro` (wave saves lost balls + washes oil slicks), `nuclear` (one huge piercing ball smashes bricks & coal trains), `geo` (geothermal vent saves next lost ball), `battery` (doubles next caught drop effect), `link` (splits active balls x3 up to `maxBalls=30`, breaks `chain` contracts).
     - Dodge (3): `brownout` (small bat, dim overlay, 2x clean-share tick), `curtail` (ball bounces without breaking bricks for 5s, freezes coal train refills), `trip` (lose 1 life).
     - Gamble (4): `fusion` (50/50 3-row blast or blank + faster ball), `gas` (5x score + 2x share window, wall drops 1 row), `negative` (1-hit bricks, clean share ticks down slowly), `flip` (controls inverted 8s, coal takes 1 hit).
   - All 4 enemies (`smog`, `train`, `slick`, `chain`) with guaranteed first hard-counter drop spawn (`wind`, `nuclear`, `hydro`, `link`) plus soft counters (smog thins 6s, curtail freezes train, 5 bat touches clear slick, era tear releases chain).
   - All 6 era twists:
     1. `ny`: plain classic, 45s cap or 20% clean share triggers mid-rally screen tear.
     2. `niagara`: sine wave curve on ball flight with 1s telegraph preview line.
     3. `denmark`: periodic wind gust shown 1s ahead + spinning turbine blades that deflect balls.
     4. `europe`: pair of ring portals teleporting balls at same speed.
     5. `vietnam`: solar panel reflectors splitting passing balls into brick-melting beams.
     6. `asia`: live brick-built coal dragon boss (3 top coal segments, refills row every 6s, telegraphs 1 attack every 9s with 1.2s cue, retiring a segment pauses refills 8s; breaking final coal brick hits 100% clean share win).
2. Create `games/energy-pilot/src/game.js` (< 550 lines) bootstrapping `new Phaser.Game(...)`:
   - `BootScene`: calls `GB.Render.initTextures(this)`, starts `TitleScene`.
   - `TitleScene`: renders Gridbreaker title using `GB.Render.makeTextTexture` (zero system fonts), `START` button (unlocks `GB.Audio`, starts `PlayScene`), Calm mode toggle (defaults to `matchMedia('(prefers-reduced-motion: reduce)').matches`), Mute toggle, best score from `try/catch localStorage`.
   - `PlayScene`:
     - Manual fixed-substep ball/bat/brick collision (substeps <= 8px per step so fast balls never tunnel through 72x36 bricks — reliable and 60 FPS even with 30 balls!).
     - Bat control: pointer drag anywhere (1:1 delta + bat stays at `BAT_Y` above thumb), desktop mouse tracking, Left/Right arrows. Clean up listeners on `Phaser.Scenes.Events.SHUTDOWN`.
     - Mid-rally screen tear (`GB.Render.playTearEffect`) fires with ball in flight, zero unfair ball/life loss, controls unchanged.
     - Clean share progresses 0 -> 100% across eras (`shareStart` to `shareEnd`); 0 lives -> `EndScene` (Blackout); 100% in Asia -> `EndScene` (100% Clean Grid Win).
     - Exposes `window.__GB_TEST__` (unless `?prod=1` is in `location.search`):
       - `getState()` -> `{ scene, era, share, lives, score, balls, drops, enemies, calmMode, muted, bricksRemaining, fps, activeEffects }`
       - `startGame()`, `jumpEra(eraId)`, `spawnDrop(dropId, catchNow)`, `spawnEnemy(enemyId)`, `triggerTear(nextEraId)`, `damageWall(count)`, `loseLife()`, `winBoss()`, `setBatX(x)`
   - `EndScene`: shows Win or Blackout, final score, clean share %, best score, and `PLAY AGAIN` button.

## Hard rules
1. Keep every file under 1000 lines (`entities.js` < 550, `game.js` < 550).
2. Commit on branch `necro/gb-gameplay` only, staging files by name (`git add games/energy-pilot/src/entities.js games/energy-pilot/src/game.js`). Never `git add -A`. Never push, merge, rebase, or switch branches.
3. Verify syntax with `node --check games/energy-pilot/src/entities.js` and `node --check games/energy-pilot/src/game.js` in your worktree.
4. Leave `git status --porcelain` empty when done.

## Done when
- Both `games/energy-pilot/src/entities.js` and `games/energy-pilot/src/game.js` exist, pass `node --check`, stay under 1000 lines, use zero Phaser v3 APIs and zero system fonts, and implement all 6 eras, 14 drops, 4 enemies, Asia dragon boss, and `window.__GB_TEST__`.
- Changes are committed on `necro/gb-gameplay` and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gb-gameplay.md` lists files changed, commit hash, `node --check` output, and any notes.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1ty "gb-gameplay finished: N commits on necro/gb-gameplay, checks PASS, notes gb-gameplay.md"
(replace N with the real commit count).
