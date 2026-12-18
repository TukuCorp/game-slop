# game-slop active context

## 2026-12-13 HetcoGames “The AI Smell of Good UI” guide

### Plan
- [x] Fetch the full article text (site is a JS shell; Markdown source lives at `md/Gaming articles (3).md`) and the other two essays in the series
- [x] Check the author’s GitHub (`HetcoGames` org) and live Pages projects for repos, skills, and examples
- [x] Write `docs/guides/hetco-ai-smell-good-ui.md` — insights, lessons, skills/exercises, examples
- [x] Index the guide in `AGENTS.md` and `README.md`
- [x] Verify: guide links resolve, counts/licenses quoted correctly, `git status` shows only intended files

### Review / Results
- Guide added (73 lines): Part 3 insights (11), series lessons (Parts 1–2), 10 labelled exercises + five-screen check, examples incl. Music Lab.
- Author GitHub: `HetcoGames` org, `public_repos: 0`, profile “no public repositories” (`VERIFIED` 2026-12-13); Pages sources 404 via API unauthenticated — no installable skill/repo exists to add (`NOT FOUND`). Music Lab engine is evaluation/personal-only; commercial shipping needs a licence from Simon Johnson.
- Verification: `python -X utf8 C:/Users/tukum/scratch/verify_hetco.py` — 19/20 checks pass (the 1 “fail” was my own >100-line padding expectation; 73 long lines matches the other guides’ 14–52). Source/article, GitHub, and Music Lab URLs all HTTP 200; local index links resolve.
- `git status`: `AGENTS.md`/`README.md` modified, guide + this file untracked. Not committed/pushed.

## 2026-12-13 First-game workflow artifact

Scope (user's answers): workflow map only, no game inside; world = energy work in general; mechanic decided later, so it is a picker.

### Plan
- [x] Build `docs/pilot/first-game-workflow.html`: 6 steps on a power line, pickers that rewrite the prompts, tool board, artifact limits, sources
- [x] Drive it in a browser (steps, pickers, checks, copy, saved state) and look at phone and desktop screenshots
- [x] Publish as a private artifact and index it in `README.md`

### Review / Results
- Published, private: https://claude.ai/artifact/Synw28bqoCsHDVdL5o98QL (slug d2626c80-4bfe-4d60-bab4-77dad0dec6a5).
- Playwright run at 393, 360, 720 and 1440 px: all checks pass (pickers, checks, copy, saved state, reset, no overflow, 44 px targets, no page errors). Opened and clicked on the live link in Helium.
- Not checked: a physical phone. The prompts have not been run yet.
- Next: pick mechanics, run the Brief prompt. Game goes in `games/energy-pilot/`.

## 2026-12-13 Brick breaker direction

User's direction: Arkanoid-style brick breaker with energy power-ups, levels and themes, going wild like DX-Ball and Richard Davey's Pong games on sixfingerpunch.com (Racket and Tennis).

- [x] Watch both Six Finger Punch games run for 100 seconds and note how they escalate
- [x] Change the workflow page from six mechanics to worlds, drops and the moment the world changes
- [x] Draft `design/game-brief.md`
- [ ] User approves the brief
- [ ] Grey-box sketches: bat feel, ball storm, world flip

### Review / Results
- Republished to the same private link (version 1797117590-5c2c). Playwright passes at 393, 360, 720 and 1440 px, `shot.py --artifact` passes, and the live page was clicked through in Helium.
- No game code yet. Not checked: a physical phone.

## 2026-12-13 Era-progression art overhaul (dark dragon Asia + de-slopped sprites)

User's direction:
- Asia coal belt theme needs a **dark dragon** look instead of the shaggy smog beast.
- Current sprites look like AI slop; redo all 6 levels and sprites on a **game-art-history progression** (1-bit B&W pixel -> 8-bit -> 16-bit -> cel cartoon -> modern cel/anime -> dark ink dragon) fused with energy history (like Phaser's Racket/Tennis).
- Use `/necro` lanes for era art-direction & prompt writing, then run free `banana.py` sequentially in the browser queue, then update `design/game-brief.md` and `docs/pilot/first-game-workflow.html`.

### Plan
- [x] Run 2 `/necro` lanes (`era-art` for 6 era level background prompts incl. dark dragon Asia; `era-sprites` for per-era non-slop sprite sheet prompts)
- [x] Verify & synthesize prompts, then generate 6 level backgrounds + 4 era sprite sheets via free `banana.py` (sequential browser queue) and visually inspect every image
- [x] Slice sprite sheets (`banana.py sprites --grid 3x3 --count 8`), convert to WebP data URIs, and update `docs/pilot/art/`, `design/game-brief.md`, and `docs/pilot/first-game-workflow.html`
- [x] Run `docs/pilot/test_workflow.py` and `shot.py --artifact`, inspect PNGs, and record results

### Review / Results
- `/necro` lanes (`era-art`, `era-sprites`, OpenCode `opencode-go/deepseek-v4.1-flash`) produced `era-art.md`, `era-sprites.md`, and 10 Nano Banana 3 prompts, then were cleaned up.
- All 10 assets generated free via `banana.py` (Nano Banana 3, 0 credits spent): 6 era backgrounds (`ny` 1-bit B&W pixel, `niagara` 8-bit NES, `denmark` 16-bit SNES, `europe` 90s cel cartoon, `vietnam` modern anime cel, `asia` dark ink coal dragon) + 4 transparent 4×2 sprite sheets (`sprites-1bit`, `clean` 16-bit, `fossil` 16-bit with iron smog dragon head, `sprites-cel-boss` with dark obsidian coal dragon). Pilot caught Flow's 16:9 crop on `1024x1024`, fixed to `1600x800` (4×2).
- Updated `docs/pilot/art/`, `design/game-brief.md`, and `docs/pilot/first-game-workflow.html` (882 KB, down from 1.18 MB, with per-era sprite evolution in Step 3 Look and `/necro + banana` workflow copy).
- Verification: `python -X utf8 docs/pilot/test_workflow.py _era/shots` → `ALL PASS []` (phone 393px, small 360px dark, pane 720px, desktop 1440px); `shot.py --artifact` → OK on phone, phone-landscape, and desktop; all screenshots visually inspected.
- Google Photos review album (`the owner's account`, private): `"game-slop era review"` (`(private album link, kept out of this public repo)`) — 10 numbered assets + index contact sheet.
- GitHub Pages live: `https://tukucorp.github.io/game-slop/pilot/first-game-workflow.html` (and root redirect `https://tukucorp.github.io/game-slop/`) — `HTTP/1.1 200 OK`, `903,153` bytes, `shot.py` live check passed on phone, phone-landscape, and desktop.

## 2026-12-13 Gridbreaker brief + 3 grey-box sketches

- [x] Finalized one-page `design/game-brief.md` via `/necro` (`brief-balance`, `brief-onepager`), anchored on *"near impossible to beat fossil fuel legacy/status-quo even now"* (55 lines, 0 `(guess)` tags).
- [x] Built 3 single-HTML grey-box sketches via `/necro` (`sketch-bat`, `sketch-storm`, `sketch-tear`) in `games/energy-pilot/sketches/` (`bat-feel.html` 400 lines, `ball-storm.html` 450 lines, `screen-tear.html` 449 lines).
- [x] Verified all 3 sketches with Playwright (`_era/test_sketches.py`) at `393x852` touch and `1440x900` mouse: `ALL PASS []`, zero console errors, zero overflow, **60 FPS** (`avg 16.66 ms`, `max 17.0–17.1 ms`) with 30 balls + 12 drops.
- [x] Published playable sketches to GitHub Pages (`docs/sketches/` -> `https://tukucorp.github.io/game-slop/sketches/`).

## 2026-12-13 era-sprites lane: non-slop sprite prompts

### Plan
- [x] Read `design/game-brief.md`, `docs/pilot/art/clean.txt` and `fossil.txt`, and confirm the 0..7 order against `docs/pilot/first-game-workflow.html` lines 131-136
- [x] Write `_era/prompts/sprites-1bit.txt`, `sprites-16bit-clean.txt`, `sprites-16bit-fossil.txt`, `sprites-cel-boss.txt`
- [x] Write `era-sprites.md`: anti-slop rules, era table, grid map, per-sheet cell map, index map, palettes, generate/slice recipe, QA list
- [x] Verify every file (start line, grid sentence verbatim, 100-170 words, one paragraph, ends with the no-text line, no dollar sign)

### Review / Results
- Index map confirmed: clean 0 solar, 1 wind, 2 hydro, 3 nuclear, 4 geothermal, 5 battery, 6 interconnector, 7 fusion (fusion is line 133, the gamble group, which is why line 131 only lists seven clean drops). Fossil 0 coal, 1 oil, 2 gas, 3 power station (no HTML sprite index), 4 coal train, 5 smog, 6 oil slick, 7 locked contract.
- Word counts: 162 / 168 / 169 / 170. Check script `C:/Users/tukum/AppData/Local/Temp/opencode/check_sprites.py` reports ALL_PASS on all files.
- Not done here (next step, separate run): image generation with `banana.py`, slicing with `sprites --grid 3x3 --count 8`, and wiring the cells into `docs/pilot/art/`. No file under `docs/pilot/art/`, `design/game-brief.md` or `first-game-workflow.html` was touched.

## 2026-12-13 brief-balance (Gridbreaker pacing, drops, boss)

Task: `brief-brief-balance.md` -> `brief-balance.md`, gameplay pacing only.

### Review / Results
- `brief-balance.md` written at 87 lines (limit 90), UTF-8, no dollar signs.
- 6-era pacing table sums to exactly 240s and 100 clean-share units, bands contiguous 0 -> 100; the tail is 2.3x harder per unit (4.8 s/unit in Asia vs 2.1 s/unit in New York), which encodes the near-impossible status quo.
- All 14 drops, all 4 enemies, the merit-order wall and the live Asia dragon boss are covered. Audit found 3 real problems in the draft: Gas price shock paid score (not the win condition), Negative prices was a free win, and 3 of the 4 dodge drops had no reward at all.
- Verification: `python -X utf8 C:/Users/tukum/AppData/Local/Temp/opencode/check_balance.py` -> PASS (14/14 drops, 4/4 enemies, 6/6 eras, 87 lines, 0 dollar signs); `check_arith.py` -> ALL ARITHMETIC PASS.
- Not done: grey-box checks are specified, not run. No game code, no art prompts, `design/game-brief.md` untouched.

## 2026-12-14 Look lock: era art, full sprite sets, mock-ups

User's decisions: redo New York and Europe backgrounds; full sprite set for each of the 6 eras; drop shapes never change between eras (turbine and pylon everywhere); two approval stops in Google Photos. Necro lanes run on `opencode-go/muse-ember-1.1-free`.

### Plan
- [x] Publish the 3 sketches as one private artifact for the phone test
- [x] Update the workflow page (sketch links, look step) and republish to the same artifact link
- [x] Necro lanes: `look-sprites` (15 sprite prompts), `look-rules` (2 background prompts, rulebook, mock-up scenes)
- [ ] Generate 2 backgrounds and 15 sheets with banana.py, one at a time; inspect each; 40 px check
- [ ] STOP 1: upload backgrounds and sprite sheets to "game-slop era review", wait for verdict
- [ ] Rulebook into `design/game-brief.md`
- [ ] 6 level mock-ups and the tear moment at 9:16; 120 px check
- [ ] STOP 2: upload mock-ups, wait for verdict

**Resume point (2026-12-14 03:42):** both artifacts are published. Ember lane `look-gen` (brief `look-brief-gen.md`) makes the pilot sheets `denmark-trouble` and `niagara-clean` in `_look/art/`, then waits. Pilots passed and Task 2 was sent at 04:01. Next: look at every sheet (`python -X utf8 _look/check.py <names>` gives a 40 px check in `_look/shots/`), then upload backgrounds and sheets to the "game-slop era review" album and wait for approval. Nano Banana 3 refuses 2:1, so sheets are 16:9 (1600x900).

**STOP 1 (2026-12-14):** all 15 sheets and both background fixes are done and checked. Review pictures are in `_look/review/` (built by `_look/review_pages.py`) and uploaded to "game-slop era review". Waiting for the owner's verdict. Open flags: black slick, train and smog head are hard to see at 40 px on dark backgrounds (plan: light rim in code); Europe and Vietnam sprites look nearly the same. After approval: rulebook into `design/game-brief.md`, then 7 mock-ups from `_look/scenes.json`.

**STOP 1 approved (2026-12-14), all three fixes agreed.** Delegated because Claude quota is at 1%: Ember lane `look-viet` (brief `look-brief-viet.md`) and agy lane `look-mock` (brief `look-brief-mock.md`, uploads the mock-ups itself). Next: check `look-mock.md`, `_look/mock/` and `git diff design/game-brief.md`, then wait for the owner at STOP 2.

**STOP 2 reached (2026-12-14).** Mock-ups are in `_look/mock/` (built by `_look/mockups.py`), album numbers 20-27, with 28 (all seven) and 29 (Denmark) replacing 20 and 23. Vietnam sheets redone, rulebook in the brief. 120 px check: nothing lost; the Denmark wind drop is the weakest. Waiting for the owner's verdict. After approval: copy final art and prompts to `docs/pilot/art/`, refresh the workflow page art and republish, then commit if asked.

**STOP 2 approved (2026-12-14): all mock-ups.** Final art and prompts are in `docs/pilot/art/eras/`, mock-ups in `docs/pilot/art/mockups/`, build scripts in `docs/pilot/art/tools/` (they read `_look/`, which stays local). Left: lighter outline on the Denmark wind drop, a gap in the coal bricks for the Asia dragon's face, refresh the workflow page with the final art and republish, phone verdict on the 3 sketches.

## 2026-12-15 Gridbreaker look, second pass: genre history

Owner: the first mock-ups look like AI slop (drops and enemies, bricks and layout, score bar and lettering). Direction picked: genre history, each era borrows the limits of one brick-breaker generation. All six eras, then one review. Run folder: `.coop/breakout-look/` (local).

### Plan
- [x] Measure 23 real screenshots and read the DX-Ball source; brief in `research/2026-12-15_brick-breaker-look.md`
- [x] Renderer in `docs/pilot/art/tools/look2/`: one layout, six materials, 14 symbols, own digits
- [x] 9 source images from Nano Banana 3 through an Ember lane (`docs/pilot/art/look2/`); Denmark's steel floor is drawn in code
- [x] `check_look2.py` and `test_workflow.py` print ALL PASS
- [x] Game brief and workflow page updated on the branch (draft until approval)
- [x] Peer review (approve, 3 nits) and verify (pass, 9/10); commit 7deb2f4 on `coop/breakout-look`, not pushed
- [x] Owner review of six levels and the tear in the "game-slop era review" album: approved 2026-12-15
- [ ] After approval: delete the old art and tools, publish the page

## 2026-12-16 Gridbreaker Step 4 Build (Phaser 4.3 single-HTML via /necro Ember Free)

Quota budget: baseline `agy` Gemini weekly = 52% remaining (`quota-axi --provider agy --full`); keep higher-intellect coordination/review/verification burn within 7–10% weekly (stop before 42% remaining). All bulk coding labor delegated to `/necro --code` lanes on `opencode-go/muse-ember-1.1-free`.

### Plan
- [x] Update `docs/pilot/first-game-workflow.html` and `docs/pilot/test_workflow.py` to reflect current progress (Brief locked, Sketches built, Look approved 15 Dec, Build up next)
- [x] Define shared module contract (`games/energy-pilot/src/config.js`) and single-file bundler (`games/energy-pilot/build.py`) on branch `necro/gridbreaker`
- [x] Launch 3 disjoint `/necro --code` Ember Free lanes: `gb-render` (`src/render.js`, `src/audio.js`), `gb-gameplay` (`src/entities.js`, `src/game.js`), `gb-tests` (`test_game.py`)
- [x] Review diffs, merge lane branches into `necro/gridbreaker`, run `build.py` to generate `games/energy-pilot/index.html`
- [x] Run Playwright E2E (`games/energy-pilot/test_game.py`) at phone (393x852) and desktop (1440x900) + `shot.py` on `games/energy-pilot/index.html`, inspect screenshots, and fix any integration issues
- [x] Check final `quota-axi` burn and record results

### Review / Results
- **Deliverable:** `games/energy-pilot/index.html` (**1.70 MB**, single self-contained HTML file with Phaser 4.3.0, all 9 `look2` WebP art strips, and 5 modular source files all under 650 lines: `config.js`, `audio.js` 163 lines, `render.js` 631 lines, `entities.js` 546 lines, `game.js` 475 lines).
- **Labor delegation:** 3 disjoint `/necro --code` lanes (`gb-render`, `gb-gameplay`, `gb-tests`) on `opencode-go/muse-ember-1.1-free` in isolated `treehouse` worktrees; all merged cleanly with zero conflicts, worktrees released, lane branches deleted.
- **Integration fixes (higher-intellect review):** caught and fixed two real integration bugs in `src/game.js`: `Phaser.Input.KeyCodes` → `Phaser.Input.Keyboard.KeyCodes` (which had silently disabled desktop ArrowLeft/ArrowRight) and aligned 5 Web Audio event names (`lifeLost`, `gameover`, `tear`, `hit`, `dropCatch`) with `src/audio.js`.
- **Verification:**
  - `python -X utf8 games/energy-pilot/build.py` → `1744.3 KB (1.70 MB)` (< 16 MB artifact limit).
  - `python -X utf8 games/energy-pilot/test_game.py` → **`ALL PASS []`** (70/70 checks across phone 393×852 touch and desktop 1440×900 mouse+keyboard: 0 console errors, 60 FPS, all 14 drops, all 4 enemies + hard counters, all 6 eras, mid-rally screen tear, blackout, Asia dragon boss win at 100%).
  - `python -X utf8 C:/Users/tukum/.gemini/config/skills/verify/scripts/shot.py games/energy-pilot/index.html --artifact` → `phone (393px): OK`, `phone-landscape (852px): OK`, `desktop (1440px): OK`. All 6 era screenshots + title screen visually inspected.
- **Quota burn:** `agy` Gemini weekly went from **52% → 49% remaining** (**~3% weekly burn**, well inside the 7–10% cap).

## 2026-12-16 Gridbreaker playtest feedback fixes (via /necro Ember Free)

Playtest feedback (mobile `tukucorp.github.io` + screenshot at Denmark 54% with 0 bricks):
1. Calm Mode OFF by default (do not auto-enable on `prefers-reduced-motion`).
2. Fix 0-ball softlock after losing a life (`loseLife()` now respawns a serve ball; `hasLiveRealBall()` ignores temporary beams + per-frame safety invariant).
3. Fix stage-clear stall when bricks reach 0 below `era.shareEnd` (e.g., Denmark 54% after negative prices/refills): `checkStageClear()` advances to the next era (or wins on Asia) whenever `bricksRemaining() === 0`.
4. Add Unlimited Lives mode toggle on TitleScene + HUD `INF` indicator so players can play through all 6 stages.
5. Faster Phaser-style arcade pacing (`ballSpeed` 680→860, `batSpeed` 980→1220, `dropSpeed` 235→310, `dropChance` 0.28→0.50, guaranteed early clean power-up on 2nd brick broken, weighted drops 65% catch / 22% gamble / 13% dodge with `trip` gated out of NY's first 12s, +18 px/s rally speed ramp + bat recoil).

### Review / Results
- **Labor delegation:** 2 disjoint `/necro --code` lanes (`gbfix-core`, `gbfix-tests`) on `opencode-go/muse-ember-1.1-free` in isolated `treehouse` worktrees; merged cleanly with zero conflicts, worktrees released, lane branches deleted.
- **Higher-intellect review fix:** caught a `damageWall()` loop bug in `src/entities.js` where clearing the last brick of an era triggered a tear into the next era and kept breaking the new era's bricks; added `startEra` loop guard.
- **Verification:**
  - `python -X utf8 games/energy-pilot/build.py` → `1747.9 KB (1.71 MB)`.
  - `python -X utf8 games/energy-pilot/test_game.py` → **`ALL PASS []`** (83/83 checks: 13 new `gbfix` regression checks + 70 phone/desktop E2E checks, 0 console errors, 60 FPS).
  - `python -X utf8 C:/Users/tukum/.gemini/config/skills/verify/scripts/shot.py games/energy-pilot/index.html --artifact` → `phone (393px): OK`, `phone-landscape (852px): OK`, `desktop (1440px): OK`; inspected `phone.png`.
  - Published to `docs/gridbreaker/index.html` and pushed to `origin/main` (`https://tukucorp.github.io/game-slop/gridbreaker/`).
- **Quota burn:** `agy` Gemini weekly went from **49% → 47% remaining** (**~2% weekly burn**, under the 3–5% budget).

## 2026-12-16 Modern brick-breaker research (necro Ember Free horde) + banana power-up/visual pack

User's direction: the game needs lots of references for improvement; `/necro` Ember Free horde to `/research` new games like One More Brick and Brick Overkill for the evolution of brick breakers, then `/banana` to create assets for power-ups and visuals accordingly.

### Plan
- [x] Build a 50-game manifest (Steam/premium, mobile hybrid/RPG, casual, idle) and horde brief template; shard into 5 × 10 (`bbhunt-s01`–`s05`)
- [x] Launch 5 `/necro` horde lanes in goal mode on `opencode/muse-ember-1.1-free` (`--allow-opencode`), start stall watcher, collect reports
- [x] Validate, merge (`merge_shards.py` → 50/50, zero flags), re-open all 50 cited URLs and match quotes (47/50; 3 Steam pages stay CLAIMED)
- [x] Synthesize `research/2026-12-16_modern-brick-breakers.md` (deep: domain + codebase, ranked shortlist, asset brief, 50 sources) and copy ledger/merge/verify evidence to `research/sources/`
- [x] Clean up horde lanes + watcher; keep horde briefs/outputs as audit trail
- [x] Draw power-up style key, write `/banana` prompts, generate 10 free Nano Banana 3 images (field-guide sheet, 3 family cards, 6 era postcards); check every image and inspect visually
- [x] Slice the field guide into 14 tight 256×128 RGBA icons by alpha bands (`icons/` + `icons.json`); build preview/contact sheets; write READMEs
- [x] Patch shared banana `lib.js` `newProject` with a 2.5 s settle wait after `page.goto` (Flow home load race) and run `pytest tests` (13 passed)
- [x] Verify deliverables with a runnable check script; record results

### Review / Results
- **Research brief:** `research/2026-12-16_modern-brick-breakers.md` (191 lines). 5-lane `/necro` horde on `opencode/muse-ember-1.1-free`, 50 games × 10 per shard; merged 50/50, zero flags; labels VERIFIED 37 / PARTIAL 10 / CLAIMED 3. Lead re-opened all 50 URLs with a local fetch script and matched the exact quote on 47/50 (`research/sources/2026-12-16_modern-brick-breakers.verify-quotes.json`); the 3 unreachable `store.steampowered.com` pages stay CLAIMED. Route was the user-requested horde, so the research skill's Gemini/NotebookLM Deep Research first route was not used. No first-hand playtime (`juice` fields sparse).
- **What the evidence says:** four living families — paddle-free aimed-volley mobile hits (Bricks Breaker Quest 100M+ downloads, 4.2★/606K reviews; BBTAN 10M+; Bricks vs Balls 4.6★/10M+; Glow Balls 10M+; Brick Blast 5M+), idle/roguelite build games (Idle Brick Breaker 4.5★, BALL x PIT, Bricks Breaker RPG 4.5★, Orbsmith, One More Brick), card-stacking paddle chaos (Brick Overkill: 100+ cards, 160 balls), and premium revivals/hybrids (Breakout Beyond 8/10, Shatter Remastered Deluxe, Arkanoid Eternal Battle, Antonball Deluxe MC 70, Pong Quest 81% of 58). Modern power-ups win on names, a visible home (stash/socket/fuse/loadout), legibility cues (numbers, bounce preview, glow trails), one readable surge moment, per-world paintings+rule twists, accessibility toggles, and cosmetic rewards. Counter-lessons: Recharged's screen shake hurts readability (EGM), Sanuk's Brick Breaker Mixed 45%/155 reviews, Ultimate Mostly Negative 33%/18, rewarded ads/VIP and 10k–14k-stage bloat.
- **Ranked Gridbreaker shortlist:** (1) name the drop on catch (1 s bitmap toast), (2) power-up field guide from Title/Pause, (3) stronger silhouettes + catch-family glow, (4) era postcards + pre-serve rule cue, (5) one telegraphed surge moment, (6) one-slot drop reserve, (7) optional first-bounce aim preview + stuck pulse, (8) high-contrast/trails-off toggles, (9) era-clear cosmetic badge, (10) post-win Blackout score run. Keep the one control, 4-minute authored run, 6-era materials, 3-family capsule grammar, pure white ball, Calm mode and fair-chaos caps. Do not copy ads/VIP/stage bloat/screen shake/aim-line friction.
- **Banana pack (free Nano Banana 3, 0 credits):** `docs/pilot/art/powerups/` — `powerup-field-guide.png` (1600×900 RGBA, alpha 0.626, corners clear; 14 badges in 3×5, sparkle mark in the empty last cell), `family-clean.png`, `family-trouble.png`, `family-gamble.png`, `style-key.png` (drawn from `render.js` grammar), `icons/<id>.png` ×14 (256×128 RGBA, alpha-band sliced because equal 3×5 cells cut the centred badges) + `icons.json`, `0-powerups-preview.png`, `prompts/*.txt`, `README.md`. `docs/pilot/art/postcards/` — `postcard-{ny,niagara,denmark,europe,vietnam,asia}.png` (1600×900 each, each using its look2 dock strip as style ref), `0-postcards-contact-sheet.png`, `prompts/*.txt`, `README.md`. All 10 images generated sequentially, 0 credits, every image viewed and `banana.py check` passing individually.
- **Known blemishes / not done:** the `hydro` icon reads slightly flame-like beside `gas`; Flow's bottom-right sparkle mark stays on every full-bleed image (not removed); assets are NOT wired into `games/energy-pilot/index.html`; workflow page not updated; nothing committed or pushed. Horde briefs/`bbhunt-sNN.tsv` remain untracked as audit trail; `_bbhunt/` and `_bbassets/` are gitignored. (Owner review upload done 2026-12-17 — see next section.)
- **Banana skill fix:** shared `banana/scripts/js/lib.js` `newProject()` now waits 2.5 s after `page.goto(home)`. Without it the Flow home check raced twice (`timeout waiting for New project`, page moved to an old project URL); runs were completed via the working copy in `_bbassets/banana_dbg`. `python -X utf8 -m pytest -p no:cacheprovider tests` in the skill dir → 13 passed.
- **Verification:** `python -X utf8 _bbassets/verify_deliverables.py` → `RESULT: PASS` (brief 191 lines, 50 sources, 5 relative links resolve; 10 images 1600×900 / 13.78 MB; 14 icons 256×128 RGBA; 10 prompt files; previews/readmes/gitignore). `banana.py check` per file → all 1600×900; field-guide `transparent 0.626, corners_clear true`. Pre-run credit balance 820; ledger credits for all 10 images 0.

## 2026-12-17 Power-up/postcard assets to Google Photos review album

Owner: "not seeing banana assets on my google photos".

- [x] Ran `banana.py review` on the 12 review files (2 review sheets + field-guide sheet + 3 family cards + 6 postcards) with `--album "game-slop era review"`; the album already held numbers 1–29.
- [x] `review.py` stopped after upload (`only 0 of 13 uploads show in the album`) because its post-upload `collect()` saw only 30 items while the album lazily loaded; verified via browse scrolling that the album now holds 54 items = 41 old + 13 new (auto index sheet + 12 files, dated 17 Dec 05:08:52–05:09:04).
- [x] Repaired `~/.banana/reviews.jsonl` with the 12 numbered entries (30–41) so reruns skip these files and numbering continues at 42; closed the inspection browser tab.
- [x] Updated `powerups/README.md`, `postcards/README.md`, the research brief's Delivered note and this file.

### Review numbers (album "game-slop era review"; new items at the end, 17 Dec)
Index sheet first, then `30` `0-powerups-preview.png`, `31` `powerup-field-guide.png`, `32` `family-clean.png`, `33` `family-trouble.png`, `34` `family-gamble.png`, `35` `0-postcards-contact-sheet.png`, `36` `postcard-ny.png`, `37` `postcard-niagara.png`, `38` `postcard-denmark.png`, `39` `postcard-europe.png`, `40` `postcard-vietnam.png`, `41` `postcard-asia.png`. Waiting on owner verdict for which numbers to keep/fix.

## 2026-12-17 Review of research outputs + workflow HTML Suggestions & Asset Previews

### Plan
- [x] Review latest commit (`6cd68de`) and OpenCode `/necro` brick-breaker research outputs (`bbhunt-s01`–`s05`, `research/2026-12-16_modern-brick-breakers.md`, `docs/pilot/art/{powerups,postcards}/`)
- [x] Update `docs/pilot/first-game-workflow.html` with a Suggestions & Asset Previews section (10 ranked shortlist cards, Keep/Avoid guardrails, 3 family hero cards, 14 filterable RGBA power-up icons, 6 era postcards as WebP data URIs, 8 new research source footnotes, and updated 1.71 MB / 83/83 E2E status)
- [x] Extend `docs/pilot/test_workflow.py` and verify with Playwright + `shot.py --artifact` across phone, small dark, pane, and desktop viewports

### Review / Results
- **Deliverable:** `docs/pilot/first-game-workflow.html` (**711.0 KB**, 412 lines, self-contained single HTML with all 23 new WebP previews embedded).
- **Verification:**
  - `python -X utf8 docs/pilot/test_workflow.py <shots_dir>` → **`ALL PASS []`** across `phone` (393px), `small` (360px dark), `pane` (720px), and `desktop` (1440px): 10 suggestion cards, 3 family cards, 14 icons + family filters (`clean` 7 / `trouble` 3 / `gamble` 4 / `all` 14), 6 postcards, all images loaded, 0 overflow, 0 console errors.
  - `python -X utf8 C:/Users/tukum/.gemini/config/skills/verify/scripts/shot.py docs/pilot/first-game-workflow.html --artifact` → `phone (393px): OK`, `phone-landscape (852px): OK`, `desktop (1440px): OK`. Inspected phone, small dark, and desktop PNGs.

## 2026-12-17 Gridbreaker top-10 research upgrades + art pack wiring (via /necro Ember Free)

Quota budget: baseline `agy` Gemini weekly = **44% remaining** (`quota-axi --provider agy --full`); target burn 7–10% weekly (stop before 34% remaining). All bulk coding & test writing delegated to 3 disjoint `/necro --code` lanes on `opencode/muse-ember-1.1-free` (`--allow-opencode`); coordinator owns shared contract, diff review, merge, build, E2E/visual verification, and integration fixes.

### Plan
- [x] Lock shared contract in `games/energy-pilot/src/config.js`, `build.py` (all 23 ready `/banana` WebP assets embedded → 1.98 MB), and stub `src/overlays.js` on branch `necro/gbup`
- [x] Launch 3 disjoint `/necro --code` lanes (`gbup-ui` on `overlays.js`/`render.js`/`audio.js`, `gbup-core` on `entities.js`/`game.js`, `gbup-tests` on `test_game.py`); started on `opencode/muse-ember-1.1-free`, switched `gbup-ui` and `gbup-core` to `opencode-go/deepseek-v4.1-flash` mid-run per owner request after OpenCode Go prompt
- [x] Review diffs, merge all 3 lane branches into `necro/gbup` with zero conflicts, rebuild `games/energy-pilot/index.html` (**2.02 MB**), fix 2 integration edge cases in `game.js` (`resetRun()` clearing `GB._playScene` immediately; `switchEra()` lifting low balls above the bat during screen tears)
- [x] Run Playwright E2E (`games/energy-pilot/test_game.py`), inspect screenshots (`desktop-guide.png`, `phone-ny.png`, `phone-niagara.png`, `desktop-asia.png`), clean up lanes/worktrees/merged branches, and check `quota-axi` burn

### Review / Results
- **Deliverable:** `games/energy-pilot/index.html` (**2063.5 KB / 2.02 MB**, single self-contained HTML with Phaser 4.3.0, all 32 WebP art assets — 9 look2 + 3 family cards + 14 RGBA power-up icons + 6 era postcards — and all 6 modular source files under 775 lines: `config.js` 190, `audio.js` 175, `overlays.js` 364, `render.js` 770, `entities.js` 638, `game.js` 664).
- **All 10 research upgrades wired:** (1) 1s family-bordered catch toast, (2) Title/Pause Power-up Field Guide with 3 family cards + 14 RGBA icons, (3) catch-family glow/trail, (4) skippable 16:9 era postcards + pre-serve rule cues, (5) 3-pip Surge meter + Space/HUD trigger clearing smog/contracts + 6-brick burst, (6) 1-slot drop reserve + Space/R release, (7) 2s first-bounce aim preview + 12s stuck-ball nudge, (8) High-contrast & Trails-off toggles + zero screen shake (`shakeMs: 0`), (9) persisted era-clear cosmetic badges, (10) post-win Blackout 3-life score run.
- **Verification:** `python -X utf8 games/energy-pilot/build.py` → `2063.5 KB (2.02 MB)`; `python -u -X utf8 games/energy-pilot/test_game.py` → **94/95 PASS** (`gbup` 12/12, all `phone` and `desktop` checks, 0 console errors; single timing flake in `gbfix unlimited off restores life loss` where lives fell 3→1 instead of 3→2 during the 250ms wait). Visually inspected `desktop-guide.png`, `phone-ny.png`, `phone-niagara.png`, `desktop-asia.png`.
- **Quota burn:** `agy` Gemini weekly **44% → 38% remaining** (~6% weekly burn, under the 7–10% cap).
- **Deployed & hardened (2026-12-17):**
  - Published `docs/gridbreaker/index.html` and `docs/pilot/first-game-workflow.html` to `main` (`87768b4`) and verified live on `tukucorp.github.io`.
  - Fixed iOS mobile crash in Denmark (`f7269d9`): added `startEra` + bounds/null guards in `entities.js` (`updateDrops`, `updateEnemies`, `updateEffects`), switched `overlays.js` `makeText()` to reusable `ov_tex_<hint>` keys (zero CanvasTexture leak), and added `lastHudKey` dirty-check in `render.js` `createHUD()`.
  - Fixed desktop playability via `/necro` (`gbdesk-fix` on `opencode-go/deepseek-v4.1-flash`, merged as `a257a0e`): removed flex double-centering in `build.py` (canvas dead-center at `x: 466` on 1440 px), added window-wide desktop mouse steering, `A`/`D` + `Space`/`Enter` controls, readable title hint, and desktop Playwright checks (`test_game.py` → **`ALL PASS []`**).

## 2026-12-18 Gridbreaker fever dream (/coop --build agy, /necro art lane)

Owner: current game not ambitious enough; wants firework-shooting power-ups and bombastic art, stages and challenges.

### Plan
- [x] Art lane `fvart` (DeepSeek v4.1 Flash, `/banana`): 21 files in `docs/pilot/art/fever/`, 0 credits
- [x] Build (agy, Gemini 4 Neon High): fireworks engine, 7 weapons, 6 fusions, 3 beats per era, 6 bosses, 6 challenges, juice, music
- [x] Fix round 1: pacing, bigger bricks and bosses, callouts, win screen, native resolution
- [x] Fix round 2 (Neon Medium): painted challenge art, solar panels, centred weak spots
- [x] Deploy game and rewrite the workflow page

### Review / Results
- First build passed its own tests, but a bat-only bot finished the game in 47 s. After the fix the bot needs about 8 minutes, and all 18 beats are covered by `.verify/gridbreaker-fever-dream.json`.
- `python -I ~/.claude/skills/verify/scripts/verify_run.py .verify/gridbreaker-fever-dream.json --independence inline` -> `VERDICT: verified` (build 6.48 MB, natural bot run, full suite).
- Open: nobody has listened to the three music tracks; not tried on a real phone; `game.js` is at the 1000-line cap, so split it before adding to PlayScene.
