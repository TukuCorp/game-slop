# gb-render notes

Date: 2026-12-16
Branch: `necro/gb-render`
Commit: `56defe13eee4ff8cadd47eedcbbe29410366b211`
Commit subject: `Add Gridbreaker Phaser renderer and Web Audio synth`
Commit count on branch from lane base: 1

## Files changed

- `games/energy-pilot/src/audio.js` (new, 163 lines) — `GB.Audio` with `unlock()`, `setMuted(bool)`, `isMuted()`, `play(event, eraId)` for `hit`, `brick`, `dropCatch`, `dropDodge`, `dropGamble`, `tear`, `lifeLost`, `bossAttack`, `win`, `gameover`, `start`. Era timbres: ny square blips/relay clicks, niagara square arpeggio + noise zap, denmark sine chimes, europe metallic partials + spring twang, vietnam triangle pizzicato + bell partial, asia sine drum thuds pitch-dropping to low rumble/noise.
- `games/energy-pilot/src/render.js` (new, 631 lines) — `GB.Render` with `initTextures(scene)`, `drawBitmapText(ctx, text, x, y, color, fontKey, scale, shadowColor)`, `makeTextTexture(scene, key, text, color, scale, fontKey)`, `createHUD(scene)`, `playTearEffect(scene, fromEraId, toEraId, calmMode, onDone)`. All textures via `scene.textures.createCanvas` (CanvasTexture, WebGL+Canvas safe), skipping keys already present: `ball` 28x28 pure `#FFFFFF`; per era `brick_<era>_<C|c|G|g|O|o|*>` 72x36 (NY flat gel bar, Niagara bevel+rivets, Denmark shaded+inset slot, Europe mitred bevel, Vietnam rounded lacquer+gold inset, Asia 3D block with front face and lit furnace-eye `*`), `bat_<era>` 232x36 era-styled, `drop_<era>_<id>` 104x52 for all 14 drops (pill catch / notched-plate dodge / octagon gamble, solid family fill, crisp rim — white in 1976, gold/cream in Vietnam/Asia — centered 9x9 glyph), `field_<era>` 1008x1456 (black NY/Europe; subtle water tile Niagara, steel tile Denmark, solar grid Vietnam, dark slab tile Asia), `frame_<era>` 1080x1920 (36px side walls from y=192 to y=1648, top wall at y=192, transparent interior), `dock_<era>` 1080x272 (immediate era placeholder, then `GB.ART['dock-<era>']` drawn cover-fit via `Image` on load); `enemy_smog` 224x96, `enemy_train` 144x120 (glowing firebox), `enemy_slick` 224x36 (bright iridescent rim), `enemy_chain` 1008x36 (padlock + chain).
- No other files touched. Zero Phaser v3 APIs (`preFX`, `postFX`, `setPipeline`, `setTintFill`, `BitmapMask`, `Geom.Point`, `Math.PI2`) and zero system fonts (`fillText`, `fontFamily`, `scene.add.text` with system fonts) in either file — verified by grep, no matches.

## Verification

```
$ node --check games/energy-pilot/src/audio.js
audio_check_exit=0
$ node --check games/energy-pilot/src/render.js
render_check_exit=0
```

(Both `node --check` runs print nothing on success; exit codes shown.)

Line counts: `audio.js` 163 lines (< 250), `render.js` 631 lines (< 650). `git status --porcelain` empty after commit (2 files staged by name only, never `git add -A`; no push/merge/rebase/branch switch).

Extra functional harness (scratch, not committed): fake Phaser scene + fake 2D canvas ctx loading `config.js` + `audio.js` + `render.js` in a VM — ALL PASS (20 checks):
- All `GB.Audio` / `GB.Render` methods present; all 11 events × 6 eras play without throwing; mute toggles.
- All 155 expected texture keys created with exact sizes; re-running `initTextures` skips existing keys.
- `drawBitmapText` with `D57` and `D35` (letters, digits, `%`, `-`, `:`, `/`, `!`) draws pixels.
- `makeTextTexture` creates and updates (resizes) an existing texture, returns the key.
- `createHUD` creates `gb_hud` 1080x192 image at origin (0,0) depth 50; `update({score, share, lives, eraId, calm, muted})` redraws and refreshes; `destroy()` removes image + texture.
- `playTearEffect`: normal path 420ms jagged rip, calm path 250ms smooth fade (no flash strokes), `onDone()` called exactly once via both `scene.tweens` and `scene.time.delayedCall` fallback paths.

## Notes for gb-gameplay

- Texture keys/sizes are exactly as contracted; gameplay should add images with `setOrigin(0.5)` (or 0,0 for field/frame/dock/HUD) as it prefers — painters draw in the full canvas box with no internal padding except: ball disc fills the full 28x28, NY bricks leave a 4px right/top gap (1976 bar), Vietnam bricks inset 1px, Asia bricks use the full box with a 10px front face at the bottom. Field texture is 1008x1456 and should be placed at (36, 192); frame at (0,0); dock at (0, 1648); bat texture 232x36 centered on bat position at y=1576; drop textures 104x52 centered on drop position.
- `createHUD(scene)` returns `{ update(state), destroy() }`; call `update` with `{ score, share, lives, eraId, calm, muted }` whenever HUD state changes (it redraws + refreshes the CanvasTexture each call — cheap enough at change-rate, avoid per-frame calls if score changes every frame; it is fine at event rate). HUD occupies the full 1080x192 band, opaque era-bg fill with a 5px frame-color bottom rule. Score is drawn unpadded; the meter shows 20 lamps lit proportionally to `share` plus a centred `%` readout; lives are drawn as mini-bats exactly equal to `state.lives` (clamped 0–8); `MUTED` appears bottom-left in red when muted, `CALM` bottom-right in catch-green when calm.
- `playTearEffect(scene, fromEraId, toEraId, calmMode, onDone)`: prefers `scene.tweens.add` on a proxy object, falls back to `scene.time.delayedCall` stepping — safe under mocks. Normal: 420ms jagged central rip, half-gap peaks at 230px, drawn on a Graphics object at depth 1000, cleared+destroyed on completion. Calm: 250ms smooth sin-fade rectangle in the destination era bg colour, zero white flash. `onDone` fires exactly once. Call it at the milestone moment; it does not pause gameplay.
- `drawBitmapText(ctx, text, x, y, color, fontKey, scale, shadowColor)` returns drawn width. `scale` is pixels per bitmap pixel (default 4); unset fontKey defaults to `D57`. Letters/punctuation always use the built-in 5x7 set even under `D35` (digits/`%` follow the selected font, so mixed rows can have different row heights — position accordingly). Text is upper-cased; unknown characters are skipped but still advance.
- `makeTextTexture(scene, key, text, color, scale, fontKey)` creates or resizes an existing CanvasTexture (via canvas backing size + `setSize`/`resize` if present) and returns the key — safe to call repeatedly with the same key as a value label.
- Audio: call `GB.Audio.unlock()` on the first pointer/key gesture (it lazily creates/resumes the `AudioContext`; safe no-op when unavailable). `play()` also attempts resume if suspended. Unknown era ids fall back to the NY timbre. All 11 contracted events are implemented; unknown events are silent no-ops.
- Dock scenery: `initTextures` draws an era-coloured placeholder immediately, then loads `GB.ART['dock-<era>']` (data URI from build.py) via `Image` and cover-draws it into the same texture + refresh on load — no render blocking, no error if `GB.ART` is absent.
