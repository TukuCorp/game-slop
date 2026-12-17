# Brief gbup-ui: Gridbreaker UI overlays, render upgrades & audio cues

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/1/game-slop` (branch `necro/gbup-ui`, cut from `necro/gbup`). Work, edit and run every command there.
Notes file: `C:/Users/tukum/Downloads/game-slop/gbup-ui.md`.
Today is 2026-12-17 (Asia/Bangkok).

Context: Gridbreaker (`games/energy-pilot/`) is adding the top 10 research-backed upgrades from `research/2026-12-16_modern-brick-breakers.md` and wiring in the 23 ready `/banana` assets already embedded in `window.GB.ART` (`fam-clean`, `fam-trouble`, `fam-gamble`, `icon-<id>` x14, `postcard-<era>` x6). Two other lanes run in parallel: `gbup-core` (`src/entities.js`, `src/game.js`) and `gbup-tests` (`test_game.py`). Stay strictly on your 3 files.

Allowed files to edit (ONLY these):
- `games/energy-pilot/src/overlays.js`
- `games/energy-pilot/src/render.js`
- `games/energy-pilot/src/audio.js`

Out of scope: Do NOT edit `config.js`, `entities.js`, `game.js`, `test_game.py`, `build.py`, `index.html`, `docs/`, or any other file. Do NOT run `build.py` (needs `node_modules` in the main checkout).

## Task

Keep every file under 850 lines (well below the 1000-line cap), Canvas + WebGL safe (no WebGL-only APIs, no system fonts — use `GB.Render.makeTextTexture` / `GB.Render.drawBitmapText` for all labels).

### 1. `games/energy-pilot/src/render.js`
1. **Load new `GB.ART` keys in `initTextures(scene)`**:
   - In addition to existing `dock-*`, `mat-*`, `tile-*`, load all keys in `GB.ART` starting with `fam-`, `icon-`, or `postcard-` as Phaser textures with the exact same key name (`fam-clean`, `fam-trouble`, `fam-gamble`, `icon-solar`..`icon-flip`, `postcard-ny`..`postcard-asia`). Use the same safe `Image` + `scene.textures.addImage(key, img)` pattern (check `!scene.textures.exists(key)` first, handle `onload` safely).
2. **#3 Catch-family glow & #8 High-contrast rim**:
   - Add `GB.Render.setHighContrast(flag)` (stores `GB._highContrast = !!flag`).
   - In `drawDrop` / drop texture generation: for `family === 'catch'`, add a crisp subtle outer emerald aura/glow ring around the pill silhouette (respecting `GB._trailsOff` if set) so catch drops pop unmistakably from dodge/gamble.
   - Add `GB.Render.drawAimPreview(gfx, x, y, vx, vy, highContrast)`: draws a clean dotted 1-bounce trajectory line from `(x, y)` inside `GEO.FX0..FX1`, `GEO.FY0..GEO.FY1` (reflecting once off side wall or `GEO.WALL_Y`), using bright white/yellow dots (thicker when `highContrast` is true).
3. **#5 Surge meter & #6 Reserve slot in HUD**:
   - Extend `createHUD(scene)`'s `update(state)` method to also accept optional fields on `state`: `surge` (0..3), `surgeMax` (default 3), `reserveId` (drop id string or null), `blackoutMode` (boolean), `highContrast` (boolean).
   - Draw a compact 3-pip Surge indicator (e.g. near top-center/right below score or in the HUD strip without overlapping `SHARE`, `SCORE`, or `LIVES`) that glows bright gold when `surge >= surgeMax`, plus a compact Reserve badge label (`RES: <ID>` or icon box) when `reserveId` is set, and `BLK` tag if `blackoutMode` is true. Keep all HUD text crisp and non-overlapping at `1080x1920`.
4. Export on `GB.Render`: `initTextures`, `drawBitmapText`, `makeTextTexture`, `createHUD`, `playTearEffect`, `drawAimPreview`, `setHighContrast`.

### 2. `games/energy-pilot/src/overlays.js` (`GB.Overlays`)
Implement all 6 exported methods cleanly, with depth >= 80 so they sit above gameplay, and safe cleanup on close/scene shutdown:
1. **`openGuide(scene, onClose)`** & **`closeGuide()`**:
   - Full-frame dark modal (`0x0b0d10`, alpha 0.94, depth 90) titled `POWER-UP FIELD GUIDE`.
   - Top row: 3 family hero cards (`fam-clean`, `fam-trouble`, `fam-gamble`, ~300x168 each) with color-coded labels (`CATCH`, `DODGE`, `GAMBLE`).
   - Below: all 14 drops from `GB.DROP_IDS` in a neat 2-column grid (7 rows) showing the `icon-<id>` texture (112x56, fallback colored rect if not loaded yet) + bitmap name + 1-line `GB.DROPS[id].effect`.
   - Interactive `CLOSE` button at bottom (tap/click) + Escape key closes it, destroys all overlay objects cleanly, and calls `onClose()`.
   - Track active guide handle so `closeGuide()` closes it idempotently from code or tests.
2. **`showPostcard(scene, eraId, onDone)`** & **`dismissPostcard()`**:
   - Compact skippable era card (depth 88) centered in the playfield: dark frame + `postcard-<eraId>` image (860x484) + era name (`GB.ERAS[eraId].name`) + bright gold rule cue pill (`GB.ERAS[eraId].ruleCue`) + `TAP OR SPACE TO SKIP`.
   - Auto-dismisses after `GB.CONFIG.postcardMs || 2200` ms via `scene.time.delayedCall`, OR immediately on pointerdown / Space / Enter / `dismissPostcard()`.
   - Calls `onDone()` at most once!
3. **`showToast(scene, text, family)`**:
   - Non-blocking 1-second bitmap-font banner (depth 82) near `y = 248` (just below HUD, never blocking bat/wall): rounded dark pill with family-colored border (`catch: 0x10b981`, `dodge: 0xdc2626`, `gamble: 0xf59e0b`, default `0xffd23f`) + bitmap text.
   - Replaces any previous active toast cleanly (no stacking clutter, no flashing). Auto-destroys after `GB.CONFIG.toastMs || 1100` ms.
4. **`drawBadges(scene, clearedEras, x, y)`**:
   - Renders up to 6 compact cosmetic era-clear badges horizontally centered at `(x, y)` (depth 52): filled gold/era-accent mini-badge for each era in `clearedEras`, dim outline for uncleared eras, with 2-letter era code (`NY`, `NI`, `DK`, `EU`, `VN`, `AS`). Returns a container/group or cleanup handle.

### 3. `games/energy-pilot/src/audio.js`
- Add `'surge'` event (bright ascending 4-note synth chord + brief filtered whoosh, respecting mute) and `'reserve'` event (short two-tone chime) inside `play(event, era)`.

## Hard rules
1. Commit on branch `necro/gbup-ui` only, staging files by name (`git add games/energy-pilot/src/overlays.js games/energy-pilot/src/render.js games/energy-pilot/src/audio.js`). Never `git add -A`. Never push, merge, rebase, or switch branches.
2. Validate syntax of all 3 edited JS files with `node --check`.
3. Keep each file strictly under 1000 lines (aim < 850).
4. Leave `git status --porcelain` empty when done.

## Done when
- `node --check games/energy-pilot/src/overlays.js` passes
- `node --check games/energy-pilot/src/render.js` passes
- `node --check games/energy-pilot/src/audio.js` passes
- All 3 files are committed on `necro/gbup-ui` and `git status --porcelain` is empty.
- Notes file `C:/Users/tukum/Downloads/game-slop/gbup-ui.md` records files changed, commit hashes, line counts, check output, and any notes for integration.

## Last action (mandatory)
When finished, run:
hc send t1vt "gbup-ui finished: N commits on necro/gbup-ui, checks PASS, notes gbup-ui.md"
