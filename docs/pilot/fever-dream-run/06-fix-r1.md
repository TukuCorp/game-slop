# Fix r1

Status: **PASS** — All findings **V1–V9** fixed and verified across **3 consecutive natural bot runs** (54/54 beats in band, 3/3 wins, 0 errors), full desktop weapon/challenge/boss inspection, and the complete `test_game.py` suite (`ALL PASS []`, including the new V1 natural-run pacing test as a 4th consecutive passing run).

---

## Per-Finding Changes (V1–V9)

### V1 [blocker] — Natural-run pacing (5–8 min total, per-beat bands, mixed grades, pacing test)
- **What changed**:
  - `games/energy-pilot/src/config.js:26-35` — Tuned `dropChance: 0.17`, `normalBallCap: 6`, `maxActiveWeapons: 2`, `frenzySec: 4.5`, `nyClassicSec: 13.5`, `rocketGuaranteeSec: 15.0`.
  - `games/energy-pilot/src/config.js:76-183` — Multi-wave walls (`waves: 2` on NY/Niagara/Denmark/Europe/Asia, `waves: 3` on Vietnam), balanced 10-col layouts.
  - `games/energy-pilot/src/config.js:216-232` — Boss HP & smooth per-second DPS caps (`baron: 69/2.85`, `leviathan: 70/2.9`, `kraken: 71/2.95`, `hydra: 73/3.0`, `junk: 75/3.05`, `dragon: 156/3.15`) and challenge durations (`12s` eras 1–5, `13s` Asia).
  - `games/energy-pilot/src/weapons.js:74-100,166-390,448-660` — Enforced `maxActiveWeapons` (2), trimmed weapon durations (`4.0–4.8s`), capped per-hit splash/beam/tornado/wave/plasma damage (`1–2 HP`, `hitSet` deduplication), kept full fireworks spectacle, trimmed `FRENZY` to 2 weapons (`rockets` + `solar`).
  - `games/energy-pilot/src/entities.js:15-19,150-169,286-296,492-512` — Capped brick HP (`coal: 3`, `furnace: 4`, `gas: 2` on eras 2–6 / `1` on NY, `oil: 1`), added `spawnNextWave(extraBonus)` for Wave 2/3 & `<21.5s` Surge Waves, added `clearDropsOnly()`, dampened Denmark wind gust & turbine deflection during boss beat, weighted `trip` lower and disabled it on last life.
  - `games/energy-pilot/src/challenges.js:62-88,103,165` — Added multi-hit/cooldown pacing on targets + `active.time >= 9.5` early-clear minimum so no challenge finishes under 6s.
  - `games/energy-pilot/src/bosses.js:164-207,297,351,405-413` — Smooth per-second `dpsBudget` token bucket (bypassable via `opts.bypassDpsCap` for `testDamageBoss`), periodic boss-fight weapon drops every `5.2s` to keep fights explosive and on-pace, `3.2` ball damage (`5.0` huge).
  - `games/energy-pilot/src/game.js:191-196,466-573` — Added `pruneBallsTo(1)` + `weapons.resetAll()` + `clearDropsOnly()` on beat transitions (zero snowball carry-over), removed re-entrant `checkStageClear()` from `entities.js:hitBrick`, added steady idle-wall weapon pacing (`8.5s`) + `32s` Grid Overdrive salvo + `37s` final breach, tightened `gradeForEra()` (tracks `eraLivesLost` + `eraHazardsHit` + `eraChallengeWon` so grades are mixed and never all S), boss-clear 1-UP when injured, and fixed `ensurePlay`/`startBlackout` (`game.js:37,74`) to stop `TitleScene`/`EndScene` before starting `PlayScene`.
  - `games/energy-pilot/test_game.py:440-503` — Replaced old 45s A7 check with a full V1 natural-run pacing test that runs the bat-tracking bot end-to-end, prints seconds per beat, and asserts all V1 bands + mixed grades + 0 errors.

### V2 [should] — First 12–15 s plain 1976 Breakout, then rip open into color while wall keeps going
- **What changed**:
  - `games/energy-pilot/src/config.js:34-35` — Set `nyClassicSec: 13.5`, `rocketGuaranteeSec: 15.0`.
  - `games/energy-pilot/src/game.js:857` — Removed early brick-count rip-open trigger; NY stays classic 1976 until `eraTimer >= 13.5s`.
  - `games/energy-pilot/src/entities.js:216-231,447` — Blocked enemies (`smog`/`slick`) and all drops during NY classic (`isClassic() && W.eraId === 'ny'`).
- **Check**: Rip-open measured at **13.46s, 13.49s, 13.44s** (3 runs) and **13.44s** (`test_game.py`), with 59–74 bricks remaining and NY wall continuing to 21.5–32.8s in full color (`n-ny-classic-6s.png`, `n-ny-ripped.png`).

### V3 [should] — Bigger, brighter, high-contrast bricks (10 columns)
- **What changed**:
  - `games/energy-pilot/src/config.js:5-11,77-182` — Switched grid to 10 columns (`BW: 96, BH: 48, WALL_X0: 60`) and rebuilt all 6 era layouts for 10 columns.
  - `games/energy-pilot/src/render.js:432-470` — Added runtime `bricks_lit` atlas from `bricks` with brightness lift (`1.15–1.48x`), dark backing plate, and vivid 5px color-coded rims per brick type.
  - `games/energy-pilot/src/entities.js:29-42,94` — Preferred `bricks_lit` atlas at `(BW-2) x (BH-2)`.
- **Check**: Inspected `n-ny-ripped.png`, `w-rockets.png`, `w-solar.png`, `w-hydro.png`, `w-geo.png`; every brick type (coal, furnace, gas, oil, gold) reads immediately on every backdrop.

### V4 [should] — Colossal full-brightness bosses (75–90% width, Dragon overflowing) + visible threatening attacks
- **What changed**:
  - `games/energy-pilot/src/config.js:216-222` — Scaled boss widths to `770–840px` (75–84% of field) and Coal Dragon to `940x610px` (94% of field, claws/horns overflowing edges).
  - `games/energy-pilot/src/bosses.js:118-137,262-270,411-434,458-495` — Full-brightness sprites with additive `auraSp` backlight, compact sway inside frame, wide crimson-telegraphed attack lanes targeting bat (`r=28` blazing hazards), shocking/shrinking bat (`batShockTimer = 3.2s`) and dropping combo/grade on hit.
- **Check**: Inspected `b-ny.png`, `b-niagara.png`, `b-denmark.png`, `b-vietnam.png`, `b-asia.png`, `n-17-asia-boss.png`.

### V5 [should] — Single non-stacking callout lane, boss intro cleared before play, in-place CRIT! pop
- **What changed**:
  - `games/energy-pilot/src/render.js:504-586` — Rewrote `createCallouts` to a single non-stacking banner at `y = 1356` (strictly below bricks/boss/challenges) plus 3 pooled floating pops (`showPop`) for `CRIT!` at the hit point.
  - `games/energy-pilot/src/bosses.js:138-152,172,218,354-359` — Big boss intro banner shown at `y = 920` for `0.82s` before boss combat then destroyed; slim top-wall name tag (`y = 210`) & HP bar (`y = 230`) strictly above boss art; weak-spot crits fire `hooks.pop('CRIT!', hx, hy)`.
  - `games/energy-pilot/src/challenges.js:36-42,277-287` — Slim challenge header at `y = 212`, progress/timer bar at `y = 234`.
  - `games/energy-pilot/src/overlays.js:130-156` — Drop toast anchored in bottom dock band (`y = 1718`).
- **Check**: Inspected `n-17-asia-boss.png` (in-place `CRIT!` pop on Dragon chest, slim top bar, zero overlap), `b-*.png`, `c-ny.png`, `n-13-vietnam-challenge.png`.

### V6 [should] — Celebratory win screen
- **What changed**:
  - `games/energy-pilot/src/scenes.js:228-271,310-325` — Bright `0.18` win scrim (vs `0.56` blackout), continuous full-screen multi-type fireworks every `0.22s`, scale-6 `100% CLEAN GRID!` title banner, and 6 large `148x144` color-coded stage grade cards (`NY`, `NI`, `DK`, `EU`, `VN`, `AS` with scale-5 grade letters).
- **Check**: Inspected `n-end-celebrate.png`, `phone-win.png`, `desktop-win.png`.

### V7 [should] — Native 1080×1920 rendering with measured-FPS fallback to 540×960
- **What changed**:
  - `games/energy-pilot/build.py:92-121` — Upgraded embedded WebP asset resolutions (`title`/`bg-*` to `900x1600`, `boss-*` to `840x840`, `weapons` to `1024`, `bricks` to `768`) while staying at `6.47 MB` (`<= 9 MB`).
  - `games/energy-pilot/src/scenes.js:46-75` — Added `GB._resScale = 1.0`, `setupCamera`, `getCameraBaseScroll`, and `checkResolutionFallback(scene, wallMs)` (falls back to `540x960` / `zoom = 0.5` only after 10 consecutive slow frames `> 23.5ms`).
  - `games/energy-pilot/src/game.js:815,980` — Configured `Phaser.Game` at native `GEO.W x GEO.H` (`1080x1920`) and wired wall-clock fallback check.
- **Check**: `test_game.py` confirmed `[1080, 1920]` on both phone and desktop, `60 FPS` on 1× desktop barrage (`174` particles), and `52 FPS` under 4× CPU throttle (`>= 30 FPS`).

### V8 [should] — Delete sparkle-mark pixel wipe in `build.py`
- **What changed**:
  - `games/energy-pilot/build.py:42-60` — Deleted the bottom-right sparkle pixel wipe in `clean_boss_rgba`; now only crops empty transparent margins around visible pixels (`im.getbbox()`).
- **Check**: Verified in `build.py` and visible in `b-vietnam.png`, `b-denmark.png`, `n-17-asia-boss.png`.

### V9 [nit] — Use embedded painted `lance`, `wave`, `bolt`, and `shell-*` sprites
- **What changed**:
  - `games/energy-pilot/src/weapons.js:18,174-179,264-273,365-372,571-573,742-751,868-885` — Wired `lance` onto Solar bat emitters, 3 `wave` sprites onto Hydro tidal surges, `bolt` flash on Link chain lightning, and rising `shell-peony`/`shell-ring`/`shell-crackle`/`shell-willow` mortar orbs on Rocket salvos.
- **Check**: Verified visually in `w-solar.png`, `w-hydro.png`, `w-rockets.png`.

---

## Natural Bot Runs (3 Consecutive Runs, 600s Limit, Local HTTP Server)

Bot matches `.coop/fever-dream/scratch/verify.py` (phone `393x852` DPR 2, bat tracking lowest falling ball + `±70px` jitter, 600s timeout, zero test calls during run).

### Summary
| Run | Total (300–480s) | NY Rip (12–15s) | Outcome | Lives | Score | Grades | Console/Page Errors | Beats In Band |
|---:|---:|---:|---|---:|---:|---|---:|---:|
| 1 | **453.3s** | **13.46s** | Win (100%) | 3 | 307,888 | `ny:A, ni:B, dk:B, eu:A, vn:B, as:B` | 0 | **18 / 18 PASS** |
| 2 | **466.0s** | **13.49s** | Win (100%) | 3 | 309,548 | `ny:C, ni:B, dk:A, eu:A, vn:A, as:B` | 0 | **18 / 18 PASS** |
| 3 | **431.1s** | **13.44s** | Win (100%) | 3 | 391,067 | `ny:A, ni:A, dk:A, eu:A, vn:A, as:B` | 0 | **18 / 18 PASS** |
| `test_game.py` | **469.9s** | **13.44s** | Win (100%) | 3 | 343,533+ | `ny:A, ni:A, dk:B, eu:A, vn:A, as:B` | 0 | **18 / 18 PASS** |

### Seconds Per Beat (3 Natural Bot Runs)
| Era | Beat | Target Band | Run 1 | Run 2 | Run 3 |
|---|---|---|---:|---:|---:|
| ny | wall | 20–45 s | 29.0 s | 32.8 s | 21.5 s |
| ny | challenge | 10–20 s (≥6s early) | 12.2 s | 12.0 s | 11.9 s |
| ny | boss | 25–50 s | 35.1 s | 32.9 s | 36.2 s |
| niagara | wall | 20–45 s | 27.5 s | 34.4 s | 21.8 s |
| niagara | challenge | 10–20 s (≥6s early) | 12.2 s | 11.9 s | 11.9 s |
| niagara | boss | 25–50 s | 31.6 s | 33.2 s | 32.7 s |
| denmark | wall | 20–45 s | 35.8 s | 34.4 s | 23.0 s |
| denmark | challenge | 10–20 s (≥6s early) | 12.3 s | 11.9 s | 12.0 s |
| denmark | boss | 25–50 s | 35.3 s | 33.2 s | 32.9 s |
| europe | wall | 20–45 s | 22.0 s | 22.4 s | 23.3 s |
| europe | challenge | 10–20 s (≥6s early) | 9.6 s (early win) | 9.5 s (early win) | 9.5 s (early win) |
| europe | boss | 25–50 s | 28.5 s | 34.6 s | 31.5 s |
| vietnam | wall | 20–45 s | 25.7 s | 22.0 s | 27.3 s |
| vietnam | challenge | 10–20 s (≥6s early) | 12.1 s | 12.0 s | 12.0 s |
| vietnam | boss | 25–50 s | 30.4 s | 32.9 s | 26.5 s |
| asia | wall | 20–45 s | 22.0 s | 21.5 s | 24.2 s |
| asia | challenge | 10–20 s (≥6s early) | 13.3 s | 13.0 s | 12.9 s |
| asia | boss (Dragon) | 45–75 s | 55.4 s | 61.4 s | 60.0 s |
| **TOTAL** | **Full Run** | **300–480 s** | **453.3 s** | **466.0 s** | **431.1 s** |

---

## Check Commands & Output

### 1. Build (`python -X utf8 games/energy-pilot/build.py`)
```
  src/config.js: 278 lines
  src/audio.js: 213 lines
  src/music.js: 166 lines
  src/fireworks.js: 519 lines
  src/weapons.js: 960 lines
  src/stages.js: 235 lines
  src/bosses.js: 550 lines
  src/challenges.js: 324 lines
  src/render.js: 752 lines
  src/overlays.js: 248 lines
  src/entities.js: 647 lines
  src/scenes.js: 329 lines
  src/game.js: 1000 lines
Built C:\Users\tukum\Downloads\game-slop\games\energy-pilot\index.html: 6620.8 KB (6.47 MB) | 50 art/music keys
```
- All 13 `src/*.js` files `<= 1000` lines; bundle `6.47 MB <= 9 MB`; 50 real Fever Dream art/music keys, zero stand-ins.

### 2. Standalone Desktop Verification (`verify_desk.py`, matching `verify.py` desktop section)
- All 7 weapons break bricks alone with ball parked: `rockets: 61->50`, `solar: 80->62`, `wind: 58->38`, `hydro: 61->44`, `nuclear: 65->58`, `geo: 60->29`, `link: 80->58`.
- All 6 bosses verified live (`baron`, `leviathan`, `kraken`, `hydra`, `junk`, `dragon`), `errs: []`.

### 3. Full Test Suite (`python -u -X utf8 games/energy-pilot/test_game.py <out_dir>`)
```
PASS S7 all required Fever Dream art & music keys present {'missing': [], 'has_music': True, 'total': 50}
PASS S2/A4 weapon rockets..link breaks bricks with ball parked (7/7 PASS)
PASS S2 fusion rockets+link -> THUNDER BARRAGE
PASS S2 all 15 drops & 4 enemy counters
PASS S3 Denmark wall clear advances to challenge beat
PASS S4 Denmark boss defeat advances to europe
PASS S4/S8 damageBoss lowers hp + setCombo sets rank (156, 137, 'SUPERNOVA', 33, 85, 'SUPERNOVA')
PASS S1/A6 desktop barrage FPS >= 50 & particles active {'fps': 60, 'particles': 174}
PASS S1/A6 4x CPU throttle barrage FPS >= 30 {'fps_4x': 52}
PASS S6/A8 juice enabled, Calm disables shake, Mute silences music
PASS A7 killing all 6 bosses reaches win EndScene at 100%
PASS V1/A7 natural-run pacing within all bands (0 errors) {'issues': [], 'err': [], 'total': 469.9, 'rip': 13.44, 'grades': {'ny': 'A', 'niagara': 'A', 'denmark': 'B', 'europe': 'A', 'vietnam': 'A', 'asia': 'B'}}
PASS phone 393x852 (native [1080, 1920], touch drag, 6 bosses, 6 challenges, win, 0 errors)
PASS desktop 1440x900 (native [1080, 1920], arrow keys, 6 bosses, 6 challenges, win, 0 errors)
ALL PASS []
```

## Inspected Screenshots
- Natural phone run (`C:/Users/tukum/.gemini/antigravity-cli/brain/a149c990-b303-44cf-a3ef-9945c2e053ec/scratch/verify_pass/`): `n-ny-classic-6s.png`, `n-ny-ripped.png`, `n-17-asia-boss.png`, `n-end-celebrate.png`.
- Desktop weapons & bosses (`C:/Users/tukum/.gemini/antigravity-cli/brain/a149c990-b303-44cf-a3ef-9945c2e053ec/scratch/verify_pass_desk/`): `w-rockets.png`, `w-hydro.png`, `b-niagara.png`, `b-vietnam.png`, `b-asia.png`.
- Test suite win screens (`C:/Users/tukum/.gemini/antigravity-cli/brain/a149c990-b303-44cf-a3ef-9945c2e053ec/scratch/test_shots_final/`): `phone-win.png`, `desktop-win.png`.
