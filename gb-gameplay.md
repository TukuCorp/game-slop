# gb-gameplay notes — 2026-12-16

## Files changed (only these two, per brief)
- `games/energy-pilot/src/entities.js` (546 lines) — new. `GB.Entities.createWorld(scene, hooks)`:
  data-driven wall builder from `GB.ERAS[eraId].layout` on the exact 14-col grid
  (`x = FX0 + col*BW + BW/2`, `y = WALL_Y + row*BH + BH/2`); oil 1-hit (slick chance),
  gas 1-hit (blasts 8 neighbours), coal 3-hit (leaks smog), furnace `*` 3-hit (boss segments);
  all 14 drops with the brief's effects (solar beam, wind, hydro, nuclear piercing ball,
  geo save, battery double-next, link split x3 + chain break; brownout/curtail/trip;
  fusion/gas/negative/flip gambles); all 4 enemies (smog/train/slick/chain) with guaranteed
  first hard-counter drop (wind/nuclear/hydro/link) and soft counters (smog thins/expires 6s,
  curtail freezes train, 5 bat touches clear slick, tear/link release chain);
  all 6 era twists (ny classic + 45s cap, niagara sine + 1s-ahead preview line,
  denmark gust telegraph + spinning deflecting turbines, europe ring portals,
  vietnam solar-split beams, asia brick dragon boss: 3 segments, refill row/6s,
  telegraphed attack/9s with 1.2s cue, segment retire pauses refills 8s,
  final coal brick = win hook). Caps enforced: balls ≤30, drops ≤12.
- `games/energy-pilot/src/game.js` (475 lines) — new. `new Phaser.Game` (AUTO, 1080x1920,
  FIT + CENTER_BOTH, parent `#game`); BootScene (Render.initTextures → Title),
  TitleScene (makeTextTexture title/buttons, START unlocks audio, Calm toggle defaulting to
  `prefers-reduced-motion`, Mute toggle, best score via try/catch localStorage),
  PlayScene (manual substep collision ≤8px/step over the exact grid, one-control bat:
  touch 1:1 drag on BAT_Y / mouse move / Left+Right arrows, SHUTDOWN listener cleanup,
  mid-rally tear via Render.playTearEffect with balls/controls preserved, share 0→100 across
  eras, Blackout at 0 lives, 100%-win in Asia), EndScene (win/blackout, score, share %, best,
  PLAY AGAIN). `window.__GB_TEST__` unless `?prod=1`: getState (scene, era, share, lives,
  score, balls, drops + dropIds, enemies + enemyIds, calmMode, muted, bricksRemaining, fps,
  activeEffects, batX, boss), startGame, jumpEra, spawnDrop(id, catchNow),
  spawnEnemy, triggerTear, damageWall, loseLife, winBoss, setBatX.
  All Render/Audio calls guarded (`if (GB.Audio)` / try-catch), fallback shapes when
  textures are absent, zero system fonts (text only via makeTextTexture).

## Commit
- Branch `necro/gb-gameplay`, 1 lane commit: `6aff24b69681f0a81a6085f6008b511b1af289a4`
  ("Add Gridbreaker entities, twists, boss and Phaser scenes (gb-gameplay)"),
  staged by name only. `git status --porcelain` empty after commit. No push/merge/rebase.

## Verification (checks PASS)
```
$ node --check games/energy-pilot/src/entities.js ; echo entities exit:$LASTEXITCODE
entities exit:0
$ node --check games/energy-pilot/src/game.js ; echo game exit:$LASTEXITCODE
game exit:0
entities.js: 546 lines   game.js: 475 lines   (both < 550)
```
- Grep for removed Phaser 3 APIs (preFX/postFX/setPipeline/setTintFill/BitmapMask/
  Geom.Point/Math.PI2), `fontFamily`, `alert(`: no matches. `localStorage` only inside
  try/catch. Only "font" occurrences are the contracted `fontKey` parameter.
- Headless Node logic test (stubbed scene): ALL PASS — wall counts/positions, gas blast,
  coal 3-hit, damageWall, all 14 drops, battery double, geo save, trip life loss,
  enemy counters (wind/nuclear/hydro/link), all 6 era builds + 30-frame updates,
  boss 3 segments + final-coal hook, portal teleport, solar-split beam, caps.
- Real-browser Playwright harness (Phaser 4.3.0 from main repo node_modules, no
  Render/Audio lanes present): ALL PASS, zero console errors — title→play state,
  every drop spawn/catch, every enemy + guaranteed counter drop, damageWall
  score/share, jumpEra to all 6 eras (balls/bricks/boss), mid-rally tear preserving
  balls, blackout at 0 lives, restart, winBoss → EndScene at 100%. Screenshots verified.
- Bug found+fixed during verification: game config lacked `parent: 'game'`, so Phaser
  appended the canvas after the full-height `#game` div (below the fold, black screen).
  Fixed and re-verified visually.

## Notes / integration points for the coordinator
- `game.js` switches era synchronously inside `triggerTear`, then calls
  `GB.Render.playTearEffect(scene, from, next, calm, noop)` as a cosmetic overlay —
  this keeps ball-in-flight fairness and makes era state immediately consistent for tests.
  If the render lane expects `onDone` to perform the switch, swap the two steps.
- `getState().balls/drops/enemies` are counts; `dropIds`/`enemyIds` arrays are included
  for counter-drop/boss assertions.
- Fallback rectangle/circle sprites are used whenever a contracted texture is missing,
  so boot stays resilient before/without the render lane; with render textures present
  the same code paths use them (`brick_<era>_<ch>`, `bat_<era>`, `drop_<era>_<id>`,
  `enemy_<type>`, `ball`, `field/frame/dock_<era>`).
