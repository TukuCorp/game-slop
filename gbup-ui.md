# gbup-ui notes (2026-12-17)

Worktree: `C:/Users/tukum/.treehouse/game-slop-52ea38/1/game-slop` on branch `necro/gbup-ui` (cut from `necro/gbup`).
Brief: `C:/Users/tukum/Downloads/game-slop/gbup-brief-ui.md`.

## Files changed (3, all allowed)

| File | Lines | Change |
|---|---|---|
| `games/energy-pilot/src/render.js` | 770 | Load `fam-*`/`icon-*`/`postcard-*` from `GB.ART` as Phaser textures in `initTextures`; add `setHighContrast` + catch-family emerald glow ring in `drawDrop` (skipped when `GB._trailsOff`); add `drawAimPreview` dotted one-bounce trajectory; HUD surge pips / reserve badge / `BLK` tag / high-contrast rims; export both new methods |
| `games/energy-pilot/src/overlays.js` | 364 | Full `GB.Overlays`: `openGuide`/`closeGuide` (depth 90 field guide with 3 family cards + 14 drop cells + tap/Esc CLOSE), `showPostcard`/`dismissPostcard` (depth 88, auto-dismiss + pointer/Space/Enter skip, `onDone` once), `showToast` (depth 82 at y=248, family border, replace + auto-destroy), `drawBadges` (depth 52, 6 era codes) |
| `games/energy-pilot/src/audio.js` | 175 | `play()` handles `'surge'` (ascending 4-note arpeggio + layered sine chord + bandpass whoosh) and `'reserve'` (two-tone chime), mute-gated |

No other files were edited. `build.py` was not run.

## Commit

- `0615c53` Implement Gridbreaker UI overlays, render upgrades and surge/reserve audio cues (on `necro/gbup-ui`, parent `a24b39a`)
- Staged by name only (`git add games/energy-pilot/src/overlays.js games/energy-pilot/src/render.js games/energy-pilot/src/audio.js`). No push/merge/rebase/branch switch.
- `git status --porcelain` after commit: empty.

## Checks

```
node --check games/energy-pilot/src/overlays.js   # exit 0
node --check games/energy-pilot/src/render.js     # exit 0
node --check games/energy-pilot/src/audio.js      # exit 0
```

Line counts: overlays.js 364, render.js 770, audio.js 175 (all < 850, under the 1000 cap).

Also ran a Node stub-scene harness (scratch file outside the repo) covering: all 23 art textures loading via `Image`+`textures.addImage`; idempotent `initTextures`; `setHighContrast`; `drawAimPreview` bounds, wall/side bounce, white/gold dots, thicker dots in high contrast, fillRect fallback; HUD `update` with `surge`/`surgeMax`/`reserveId`/`blackoutMode`/`highContrast` staying in-bounds at 1080x192; guide open/close/CLOSE button/Esc/reopen/shutdown cleanup; postcard timer, pointer, Space, Enter, `dismissPostcard`, idempotent `onDone`, shutdown cleanup; toast replacement and borders; badges (array/Set/object input) and cleanup; audio surge/reserve/mute. All harness checks passed.

## Fixes made on top of the partial earlier run

- Removed the `scene.add.text` fallback in overlays `makeText` so labels are always bitmap textures (no system fonts).
- Postcard: the full-frame blocker had alpha 0, and Phaser skips hit-testing objects with `alpha === 0` (`willRender` false); added a scene-level `input.on('pointerdown')` dismiss listener (removed on cleanup) so tapping anywhere skips the card.
- Postcard frame resized/repositioned (920x780 at y=935) so the 860x484 image, era name, rule cue pill and skip label all sit inside the frame.
- Removed `shutdown` event listeners in each overlay's cleanup and removed keyboard/pointer listeners on dismiss, so repeated opens within a scene do not accumulate listeners.

## Notes for integration (gbup-core / gbup-tests)

- `GB.Render` exports exactly: `initTextures`, `drawBitmapText`, `makeTextTexture`, `createHUD`, `playTearEffect`, `drawAimPreview`, `setHighContrast`.
- `createHUD(scene).update(state)` still accepts all old fields; new optional fields: `surge` (0..3), `surgeMax` (default 3), `reserveId` (string|null), `blackoutMode` (bool), `highContrast` (bool, falls back to `GB._highContrast`).
- `drawAimPreview(gfx, x, y, vx, vy, highContrast)` draws dots onto an existing Graphics object (caller clears/destroys it); expects `GB.GEO` (`FX0`, `FX1`, `FY0`, `FY1`, `WALL_Y`), defaults to the current config values if missing.
- Catch-glow ring in `drawDrop` is skipped when `GB._trailsOff` is truthy; set `GB._trailsOff` (or call `GB.Render.setHighContrast(bool)`) before `initTextures` draws drop textures.
- Overlays return handles `{ objects, close, destroy, dismiss }`; guide/postcard/toast also auto-clean on `scene.events` `shutdown`.
- Postcard uses `GB.CONFIG.postcardMs || 2200`; toast uses `GB.CONFIG.toastMs || 1100`. `drawBadges(scene, clearedEras, x, y)` accepts an array, Set, or `{ eraId: true }` map.
- `GB.Audio.play('surge', era)` and `GB.Audio.play('reserve', era)` are ready; both respect `setMuted(true)`.
- Since the postcard registers a scene-level `pointerdown` listener, game.js pointer handlers will also fire on the tap that skips a postcard; gate bat input on postcard visibility if that matters.
