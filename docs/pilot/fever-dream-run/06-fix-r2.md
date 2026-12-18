# Fix r2

Status: **PASS** — Replaced plain circles and boxes across all 6 mid-stage challenges with embedded painted art, upgraded Vietnam solar platforms to glossy photovoltaic panels, and locked the boss weak-spot reticle dead-center on each boss's painted weak spot while swaying. Zero gameplay/hitbox/timing changes, all source files `<= 1000` lines, rebuilt `games/energy-pilot/index.html` (`6.48 MB`), and visually verified all 6 challenges + Vietnam panels + boss sway (`ERRORS: []`).

## Changes (`file:line`)

- `games/energy-pilot/src/challenges.js:8-54` — Added embedded texture/frame helpers (`makeImg`, `destroyItemSprites`, `brickAtlas`) and full sprite cleanup in `clearVisuals()` and on item splice/destruction.
- `games/energy-pilot/src/challenges.js:85-145,213-395` — Replaced plain challenge shapes with embedded painted art (same hit areas, cooldowns, durations, and goals):
  - **New York (`ny_windows`)**: Framed brownstone windows (`bricks_lit`/`bricks` `coal` tinted cool night blue unlit -> `gold` lit) with muntin crossbars, sills, and additive `fw_atlas` `fw_light` warm golden glow.
  - **Niagara (`niagara_wave`)**: Falling orbs rendered as rotating `weapons` `plasma` sprites with additive cyan `fw_light` halos over animated sine-wave ribbons.
  - **Denmark (`denmark_rings`)**: Moving rings rendered as counter-rotating additive `fw_atlas` `fw_ring` pairs (`0x52ffb8` outer / `0xffe77a` inner) with `fw_light` glow and orbiting firework sparks.
  - **Europe (`europe_storm`)**: 5 targets rendered as painted `weapons` shell sprites (`shell-peony`, `shell-ring`, `shell-crackle`, `shell-willow`, `shell-comet`) with violet/cyan `fw_light` halos and hit flashes.
  - **Vietnam (`vietnam_chain`)**: 7 nodes rendered as painted `weapons` shell sprites strung on a braided dark+gold fuse with animated burning sparks travelling along armed segments (turning emerald when defused).
  - **Asia (`asia_train`)**: Locomotive (`bricks_lit` `furnace` with boiler glow) pulling 5 `coal` -> `coal-cracked` -> `coal-broken` brick cars on a wooden-sleeper twin steel rail with bogie wheels, couplers, and rising coal smoke puffs.
- `games/energy-pilot/src/entities.js:542-578` — Replaced flat yellow Vietnam `solarSplit` bars with glossy photovoltaic solar panels (dark aluminum bezel, deep blue glass fill, upper reflection sheen, animated diagonal specular glint, 6x2 cell grid, gold/cyan charge rim). Collision and cooldown logic unchanged.
- `games/energy-pilot/src/bosses.js:154-179,353-363,386-391` — Removed the sinusoidal X/Y drift on `active.weakX` / `active.weakY` and applied `weakOffY` consistently during `startBoss`, `introTimer`, and active sway so the reticle stays dead-center on each boss's painted weak spot.

## Build & Verification

1. **Build (`python -X utf8 games/energy-pilot/build.py`)**:
   - `src/bosses.js: 554 lines`, `src/challenges.js: 510 lines`, `src/entities.js: 671 lines` (all 13 `src/*.js` files `<= 1000` lines).
   - `Built C:\Users\tukum\Downloads\game-slop\games\energy-pilot\index.html: 6631.8 KB (6.48 MB) | 50 art/music keys`.
2. **Screenshots captured & visually inspected (`ERRORS: []`, 393x852 touch viewport)**:
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/c-ny.png` (NY lit & unlit windows with warm glow)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/c-niagara.png` (Niagara rotating plasma orbs on sine waves)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/c-denmark.png` (Denmark glowing firework rings)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/c-europe.png` (Europe painted shell targets)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/c-vietnam.png` (Vietnam painted shells on burning fuse + glossy solar panels below)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/c-asia.png` (Asia furnace + coal brick train on sleepers/rail with smoke)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/w-vietnam-panels.png` (Vietnam glossy solar panels during wall play)
   - `C:/Users/tukum/.gemini/antigravity-cli/brain/9a2f8140-2fde-4d16-b95a-7a1ac53dfb66/scratch/r2_shots/b-asia-sway.png` (Coal Dragon mid-sway with weak-spot reticle locked on furnace heart)

## Not Checked

- Did not run the long natural-run pacing test (per prompt instructions) and did not commit.
