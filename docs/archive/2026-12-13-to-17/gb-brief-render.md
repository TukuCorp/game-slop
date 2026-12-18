# Brief gb-render: Gridbreaker Phaser 4.3 procedural renderer and Web Audio synth

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/1/game-slop` (branch `necro/gb-render`, cut from `necro/gridbreaker`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gb-render.md`.
Today is 2026-12-16 (Asia/Bangkok).

Context: We are building **Gridbreaker**, a single-HTML Phaser 4.3 brick breaker where clean power fights the fossil wall across 6 historical eras (`ny`, `niagara`, `denmark`, `europe`, `vietnam`, `asia`). Read `design/game-brief.md`, `games/energy-pilot/src/config.js`, and `docs/pilot/art/tools/look2/eras.py` + `core.py` first. Another lane (`gb-gameplay`) is writing `src/entities.js` and `src/game.js`; another lane (`gb-tests`) is writing `test_game.py`. Stay strictly on your two files.

Out of scope: Do not touch `src/config.js`, `src/entities.js`, `src/game.js`, `build.py`, `test_game.py`, `docs/`, or `activeContext.md`.

Decided (do not re-open):
- Phaser 4.3.0 (`Phaser.AUTO`). Use `scene.textures.createCanvas(...)` (CanvasTexture) so every texture works identically in BOTH WebGL and Canvas renderers. Never use removed Phaser 3 APIs (`preFX`, `postFX`, `setPipeline`, `setTintFill`, `BitmapMask`, `Geom.Point`, `Math.PI2`).
- Exact 1080x1920 logical coordinate space (`GB.GEO`).
- Custom bitmap digits/letters only — ZERO system fonts (`fontFamily`, `ctx.fillText`, or `scene.add.text` with system fonts are forbidden in gameplay/HUD).
- Fair chaos & brightness order: pure white ball (`#FFFFFF`) on top; crisp rim on every drop capsule (pill catch, notched plate dodge, octagon gamble); quiet field; scenery only in dock strip from `y=1648`.

## Task
1. Create `games/energy-pilot/src/audio.js` (< 250 lines) attaching `GB.Audio`:
   - `GB.Audio.unlock()` — lazily creates/resumes `AudioContext` on first user gesture; safe no-op if unavailable.
   - `GB.Audio.setMuted(bool)` and `GB.Audio.isMuted()`.
   - `GB.Audio.play(event, eraId)` — pure Web Audio synth for events `'hit'`, `'brick'`, `'dropCatch'`, `'dropDodge'`, `'dropGamble'`, `'tear'`, `'lifeLost'`, `'bossAttack'`, `'win'`, `'gameover'`, `'start'`.
   - Era-distinct timbres matching `design/game-brief.md`: `ny` (1976 square-wave blips/clicks), `niagara` (1986 chiptune arpeggio/zap), `denmark` (1991 synth pads/chimes), `europe` (1996 metallic clinks/spring twangs), `vietnam` (2010 pizzicato plucks/bells), `asia` (today drum thuds/furnace rumbles).
2. Create `games/energy-pilot/src/render.js` (< 650 lines) attaching `GB.Render`:
   - `GB.Render.initTextures(scene)` — generates all textures once (skipping any key already in `scene.textures.exists(key)`):
     - `'ball'` (28x28 pure `#FFFFFF` circle/disc).
     - For each era `e` in `GB.ERA_ORDER`:
       - `'brick_' + e + '_' + k` for `k` in `['C','c','G','g','O','o','*']` (72x36 px) faithfully adapting the 6 generations in `docs/pilot/art/tools/look2/eras.py` (NY flat bar + colour gel bands, Niagara 1px bevel + rivets, Denmark shaded block + inset slot, Europe mitred bevel, Vietnam rounded lacquer tile, Asia 3D block with front face + lit furnace eyes for `*`).
       - `'bat_' + e` (232x36 px, era-styled bat).
       - For each drop `d` in `GB.DROP_IDS`: `'drop_' + e + '_' + d` (104x52 px) with the 3 locked outlines (pill for `catch`, notched plate for `dodge`, octagon for `gamble`), solid family fill (green catch, red dodge, amber gamble), crisp rim, and centered 9x9 glyph from `GB.DROPS[d].glyph`.
       - `'field_' + e` (1008x1456 px quiet era field matching `eras.py`: black for NY/Europe, subtle repeating water/steel/solar/coal tile for Niagara/Denmark/Vietnam/Asia).
       - `'frame_' + e` (1080x1920 px with 36px side walls, top wall at `y=192`, open floor, transparent interior).
       - `'dock_' + e` (1080x272 px scenery strip under `y=1648`: loads `GB.ART['dock-' + e]` via `Image` if present and draws it into the canvas texture when ready, with an immediate era-colored placeholder so rendering never blocks).
     - Enemy textures: `'enemy_smog'` (224x96 soft smog cloud), `'enemy_train'` (144x120 coal wagon with glowing firebox), `'enemy_slick'` (224x36 iridescent dark oil film with bright rim), `'enemy_chain'` (1008x36 padlock & steel chain bar).
   - `GB.Render.drawBitmapText(ctx, text, x, y, color, fontKey, scale, shadowColor)` — draws `GB.DIGITS.D35` / `GB.DIGITS.D57` plus a built-in 5x7 uppercase A-Z / space / `-` / `:` / `!` / `/` glyph map so title/HUD/end screens need zero system fonts.
   - `GB.Render.makeTextTexture(scene, key, text, color, scale, fontKey)` — creates/updates a Phaser `CanvasTexture` with bitmap text and returns `key`.
   - `GB.Render.createHUD(scene)` — creates a `1080x192` HUD `CanvasTexture` + `scene.add.image(0, 0, 'gb_hud').setOrigin(0, 0).setDepth(50)` and returns `{ update(state), destroy() }` where `state` is `{ score, share, lives, eraId, calm, muted }`. Draws score top-left, 20-lamp clean-share meter + `%` top-center, lives as mini bats top-right.
   - `GB.Render.playTearEffect(scene, fromEraId, toEraId, calmMode, onDone)` — mid-rally screen-tear effect (jagged central rip parting outward over ~420ms; if `calmMode` is true, uses a smooth 250ms fade with zero flash). Calls `onDone()` when complete.

## Hard rules
1. Keep every file under 1000 lines (`audio.js` < 250, `render.js` < 650).
2. Commit on branch `necro/gb-render` only, staging files by name (`git add games/energy-pilot/src/audio.js games/energy-pilot/src/render.js`). Never `git add -A`. Never push, merge, rebase, or switch branches.
3. Verify syntax with `node --check games/energy-pilot/src/audio.js` and `node --check games/energy-pilot/src/render.js` in your worktree.
4. Leave `git status --porcelain` empty when done.

## Done when
- Both `games/energy-pilot/src/audio.js` and `games/energy-pilot/src/render.js` exist, pass `node --check`, stay well under 1000 lines, use zero Phaser v3 APIs and zero system fonts, and implement every method in the interface contract above.
- Changes are committed on `necro/gb-render` and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gb-render.md` lists files changed, commit hash, `node --check` output, and any notes for `gb-gameplay`.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1ty "gb-render finished: N commits on necro/gb-render, checks PASS, notes gb-render.md"
(replace N with the real commit count).
