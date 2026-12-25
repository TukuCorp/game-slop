# grid-breaker active context

Earlier plans and results (2026-12-13 to 2026-12-17) are in `docs/archive/2026-12-13-to-17/activity-log.md`.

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

## 2026-12-19 Fever dream becomes the base: workflow page and archive (/coop)

Owner: this build is the base to work from; show the latest process and what was done differently; archive what came before.

### Plan
- [x] Move 51 lane files, the old brief, the old page and the old log sections to `docs/archive/2026-12-13-to-17/`
- [x] Commit the fever-dream run records to `docs/pilot/fever-dream-run/`
- [x] Mark `design/game-brief.md` as the base, with the tuning list
- [x] Rewrite `docs/pilot/first-game-workflow.html` and its test
- [x] Peer review and verify, then publish the private artifact

### Review / Results
- Page: before and after pairs for six eras, seven process differences, seven steps, a brief to copy, the tuning list, and a closed archive. 2.03 MB.
- `python -X utf8 docs/pilot/test_workflow.py <out_dir>`: `ALL PASS []` at 393, 360, 720 and 1440 px. The same test fails on the old page.
- Second agent: review APPROVE 9/10, verify PASS 9/10.
- Not checked: links to new GitHub paths, which open only after a push; a physical phone.

## 2026-12-19 Local period art, two drop kinds, full-screen desktop (/coop --build agy, /necro art lane)

Owner: ink-wash title of renewables against a black coal dragon; drops hard to tell apart; era backdrops and bosses generic, redo in each place and time's own art; true full-screen desktop version with keys. Run length stays 6-8 minutes.

### Plan
- [x] Art lane `gbart`: 20 images in `docs/pilot/art/local/` (2 titles, 12 backdrops, 6 bosses), 0 credits
- [x] S1 Split game.js; green round power-ups, red spiked penalties, gambles removed
- [x] S2 Landscape layout, 12-column wall, art edge to edge
- [x] S3 Keyboard play, pause menu and menu focus
- [x] S4 New art in the build, title screens (20 of 20 local pictures, 8.21 MB)
- [x] S5 Tests and brief updated
- [x] Verify with all 20 pictures (2026-12-20)
- [x] Commit, push, deploy to `docs/gridbreaker/` (41ebec7, live page identical to the tested build). Keyboard bot won 4 of 5 runs on this build; the loss was at the Denmark boss
- [x] Second-agent review (Gemini Helium, 2 rounds): seven menu and resize bugs fixed, each with a failing test first in `.verify/checks/check_menus.py`; phone title lettering moved off the dragon. Coal Dragon health 156 to 142 (owner asked for a trim, 2026-12-20; 133 left its fight at 44.8 s, under the 45 s floor) so runs stay under 8 minutes. Left as is: the drop catch area is smaller than the drawn capsule (balance choice)
- [x] Only one dragon (owner, 2026-12-20: "bosses should be native to the backdrop culture, history, myth"). Niagara's boiler serpent became the Boiler Sturgeon, a lake fish that was once dried and burned in Great Lakes steamboats. The Vietnam coal junk lost its gold dragon sails for Dong Son drum suns and Lac birds. Both 0 credits

## 2026-12-22 Ball fixes, graphics that evolve, a scoring engine worth replaying

Owner: check edge cases like the ball hitting the side near perpendicular and breaking the game; graphics are impressive but do not reflect the visual evolution of games (backdrops can stay); gameplay lacks the satisfying pull of newer titles like Balatro. Then deploy.

### Found before planning (built game, 1440x900)
- A flat ball never comes back: with vy = 0 it stayed level for the full 8 s probe in all six eras. Side walls only flip vx (`balls.js`), wind and sine twists add sideways speed, and the 12 s rescue in `entities.js` is reset by any weapon hit.
- All six eras share one painted brick set, one ball, one HUD and one set of effects. Only backdrop, bat colours and frame colour change.
- Skill hardly matters: bosses cap damage per second (`bosses.js`), and walls end at about 37 s however you play (`game.js` checkStageClear).

### Plan (owner's go-ahead 2026-12-22: "1 yes 2 yes 3 10-12 is fine")
Answers: visual evolution means the history of game graphics, one step per era; full scoring and card system, a missed demand costs a life; runs of 10 to 12 minutes.
- [x] S1 Ball: failing test first in `.verify/checks/check_ball_edges.py`. Minimum climb angle after every bounce and twist, plus a rescue that watches the ball itself. Cases: flat, near-flat, along the ceiling, straight up and down, portal loop, turbine loop, wedged between a moving brick and the wall, inside a boss, bat edge, 30 balls, slow frames
- [x] S2 Look: bricks, ball, bat, drops, effects, HUD, lettering and sounds step through game history, one step per era; backdrops and bosses stay
- [x] S3 Scoring: each volley (bat to bat) builds MW x MULT and banks with a count-up when the ball returns; each era has a demand target on screen
- [x] S4 Cards: pick 1 of 3 rule-changing grid cards between beats, 5 slots, built to combine; boss damage cap and hidden wall timer removed, then retuned
- [x] S5 Bots updated for card picks; full runs on phone and desktop; screenshots of every era; a different agent plays and reviews it
- [x] S6 Commit, push, deploy to `docs/gridbreaker/`, check the live page

Limits kept: one-control bat, 9 MB single file, 1000 lines per source file, free tools only, calm mode, green round = catch and red spiked = dodge.

### Results
- **Ball:** every bounce and twist now keeps a minimum climb angle, and a rescue watches the ball itself. `check_ball_edges.py` plays 23 cases per layout.
- **Look:** `eralook.js` draws bricks, ball, bat, drops, score bar and lettering per era; Asia uses real-time lights. The light shader compiles in the background and the bricks stay unlit until it is ready.
- **Scoring and cards:** `scoring.js`, `cards.js`, `hud.js`. `check_scoring.py` covers the rules in both layouts.
- **Run length:** with a human-like bat (`gridbreaker_sim.py`, 8 runs per layout) the median is 11.9 min on desktop and 10.5 min on phone. Bots that hardly miss finish in 8 to 9.5 min.
- **Code review** found 7 bugs, all fixed with tests that failed first (a won beat spent a save, DIGITAL TWIN counted twice or grew without limit with two cards, 50 HERTZ skipped weapon breaks, phone swap cards overlapped, lit windows stayed dark).
- **Play review** found 10 points. Fixed: the swap screen shows the new card and every rule, a missed demand is spelled out on the card screen, boss and challenge names are twice as large on phones, "Keep 8 Balls Alive" is now "Hit the Storm Cells" (what it always asked for), split balls no longer fly as one, the bar holds the last payout, a lost run ends on its own era's backdrop, Asia is brighter.
- **Sparkle mark:** the image generator's small sparkle is painted out of both titles and all 12 backdrops (owner's call, 2026-12-22; check: `.verify/checks/check_marks_gone.py`).
- **Left alone:** drops can bunch up on phones. Sound and feel need a human ear and hand; a real phone has not been tried.

## 2026-12-23 The ball matters, the city lights up

Owner: "make the visual and gameplay significantly better".

### Found before planning (built game, bot runs: 4 per layout and bat style, plus live desktop frames)
| | Desktop | Phone | Target |
|---|---|---|---|
| Bricks broken by weapons, not the ball | 70% | 77% | 40% or less |
| Ball returns that scored nothing | 59% | 44% | 25% or less |
| Supply / demand, careless bat | 2.58 | 3.61 | |
| Supply / demand, bat that aims | 2.62 | 3.71 | at least 1.6x the careless bat |
| Run time in gaps over 1 s where nothing breaks or pays | 62% | 53% | 35% or less |
- Only the ball builds MULT, but weapons do most of the breaking, cracking a tough brick scores nothing, and any ball that lands cashes in the hand of all the others.
- `fireworks.js` cuts itself to 62% when a frame takes over 16.5 ms. A steady 60 fps is 16.7 ms, so fireworks have never run at full strength on a 60 Hz screen. The pool is 160 sprites.
- Backdrops are still pictures, dimmed by about a third. Frame, buttons, callout boxes, empty card slots, turbines and portals are flat shapes on top of painted art. Bosses are one swaying picture with a crosshair.

### Plan (go-ahead given 2026-12-23 ("Go with all"))
The list is the floor. The bat stays the only control.
- [x] S0 Turn the bot probe into `.verify/checks/check_ball_matters.py` with the targets above; confirm it fails today
- [x] S1 Ball: flick the bat as the ball lands for a power shot that ploughs through bricks; faster, bigger ball; cracks score; a ball only cashes in what it hit
- [x] S2 Chain reactions: gas runs along its row, oil burns downward, furnaces blow up their neighbours; each link adds MULT with a rising note. Walls laid out so there is a best brick to aim at
- [x] S3 Weapons: about half as many drops, each one bigger, so a catch is an event
- [x] S4 Bosses: art cut into moving parts, armour to break off, attacks the bat can knock back for damage
- [x] S5 The city lights up: each backdrop starts dark and drained, and regains light and colour as supply nears demand; lamps, smoke, water, turbines and trains move
- [x] S6 Effects: full-strength fireworks, bigger pool, brick debris, impact frames; glow and bloom only from the HD era on, stepped down on slow phones
- [x] S7 Frame, score bar, buttons, callouts and era change redrawn per era; painted turbines and portals; key list only while paused
- [x] S8 Retune to 10 to 12 minutes, full bot runs in both layouts, screenshots of every stage, fresh-context review, old checks still pass

Limits kept: era-by-era look, painted backdrops and bosses, green round = catch and red spiked = dodge, calm mode, 9 MB single file (8.2 MB now), 1000 lines per source file, free tools only.
Out of scope: new eras, new cards, new music, deploy (asked separately).

### Results (2026-12-23, deployed to `docs/gridbreaker/`; checks in `.verify/ball-first.json`)
Medians of 6 seeds per bat (`check_ball_matters.py 6`). "Before" is the build at eb1245c, 2 bats, same definitions.

| | Desktop before | Desktop now | Phone before | Phone now | Target |
|---|---|---|---|---|---|
| Bricks broken by weapons | 71% | 22% | 74% | 31% | 40% or less |
| Returns that scored nothing | 53% | 25% (just over) | 32% | 21% | 25% or less |
| Aiming bat against careless bat | 0.97x | 1.55x | 1.00x | 1.53x | 1.6x |
| Quiet time | 64% | 43% | 56% | 41% | 35% or less |
| Challenges won by the aiming bat | not measured | 67% | not measured | 75% | 40% or more |
| Run length, careless / aiming, min | | 11.6 / 8.7 | | 10.5 / 9.1 | 10 to 12 |

- **Missed:** quiet time in both layouts; aiming and desktop empty returns by a hair. An equally exact bat that does not aim gets most of the way: aiming alone is worth 1.3x.
- **Found on the way:** challenges were won 2 times in 144 (Niagara asked for more orbs than could land), so FRENZY almost never fired. Bigger targets, lower goals. Early in the day's tuning the desktop ball outran the keys; key speed went up 20% and the ball came back to 3% over the phone's.
- **Fresh-context review:** 4 findings, all fixed. Backdrop off-centre after a resize, ball glow missing from the second run on, shrunken bat carried into a new run (cases in `check_menus.py`, seen failing first), and the aim target mixed up exactness with aiming (a third, steady bat now separates them).
- **Speed:** the lamp map was sent to the graphics card every frame; now 10 times a second. Fireworks cut back sooner on slow devices. 4x CPU throttle: 37, 41, 35, 20, 33, 35, 33, 36 fps in eight runs against a floor of 30, so slow phones can still dip in the heaviest barrage; the old build ran 27 to 52 in the same scene. Desktop 61.
- **Differs from the plan:** halo sprites instead of full-screen bloom (it cost 7 to 12 ms a frame); water, mist and lamps move, trains and smoke do not; any scoring ball banks the whole shared volley. Quiet time counts a payout as an event, for both builds.
- **Added rules:** new ball at a 7-link chain and at a torn-off boss part; 3 balls in challenges; power-shot bricks at MULT x5; higher demands, 1.4x more on phones; the triple-pay countdown starts with 20% (desktop) or 11% (phone) of the wall left.
- **Full real-time runs:** keyboard win in 675 s, 18 beats, on the build before the last edit; phone: `OK win in 429s, 18 beats` on the final build. A challenge now lasts at least 7 s (was 9.5 s; 5 s flew by).
- The balance numbers were taken just before the last two speed fixes, which change drawing only, and before the 7 s challenge minimum.

## 2026-12-25 Repo renamed to grid-breaker, new README

- [x] README rewritten for players: play link, clips, screenshots, rules, controls, build steps
- [x] Media recorded from the live build with `docs/media/capture.py`, cut with `docs/media/cut.sh`
- [x] GitHub repo renamed from `game-slop`; Pages moved to `https://tukucorp.github.io/grid-breaker/` (Pages does not redirect the old address)
- [x] Old name replaced in live pages, guides and package files; `docs/archive/` and run records left as history
- [ ] Licence: not chosen yet

## 2026-12-25 Win hunt: load and run faster, look the same (/coop --full)

Owner: a friend claims a 10x performance win hides in the live game. Test it, ship what measures. Run files in `.coop/win-hunt/`.

### Plan
- [x] S0 `bench_gridbreaker.py` (load, frames, live, memory) and `check_same_look.py` (old against new, pixel by pixel)
- [x] S1 Drop pictures the game never draws; Phaser without Matter physics
- [x] S2 Bake each era when it is needed, not all six before the title
- [x] S3 Split web page in `docs/gridbreaker/`: title first, the rest behind it; the single file stays for the checks
- [x] S4 Free label, card and past-era textures
- [x] S5 Frame time: only what a profile shows
- [x] S6 Bad line and hidden tab (`check_bad_line.py`)
- [x] Review (2 rounds), verify, merge, push; the live page is measured after the push, see the report

### Results
Same script before and after, phone = slow 4G and a 4x slower processor.

| | Old | New |
|---|---|---|
| Phone: title up | 44-49 s | 11.0-11.2 s |
| Phone: playing | 45-52 s | 12.5-12.8 s |
| Phone: downloaded before play | 5,422 KB | 705 KB |
| Desktop: title up | 2.4-4.6 s | 0.8-1.1 s |
| Texture memory after 3 runs | 92 MB | 40 MB |
| Frame time, old and new in turns | 1 | 5-9 % shorter |

- The 10x is not there: 4x on load time, 7.7x on the first download. What is left is Phaser itself (378 KB, about 2.7 s of phone processor time); a smaller bundle needs a build tool, so that is parked.
- Look: 48 pictures (six eras, both layouts) without a differing pixel; a changed HUD colour makes the check fail.
- `python -I -X utf8 ~/.claude/skills/verify/scripts/verify_run.py .verify/win-hunt.json --independence inline` -> `VERDICT: verified` (6 of 6). A second agent ran all checks, a touch bot and a keyboard bot won the game.
- Failing before and after: `check_breakout_look.py` (looks for a sentence the brief no longer has), `check_ball_matters.py` (pacing limits), `test_game.py` S1/A6 (30 fps at 4x slower).
- Open: not tried on a real phone.

## 2026-12-25: slop audit of the game code

Owner: less code with the same behaviour in `games/` and its build and check scripts; ship the low-risk findings, fix real bugs met on the way. Run files in `.coop/slop-audit/`.

### Plan
- [x] Read every source and check file, list findings, have a second agent try to refute each one
- [x] G1 dead code, G2 guards for cases that cannot happen, G3 doubles (`games/energy-pilot/src/`)
- [x] G4 checks and build script: tests that cannot fail, dead parameters
- [x] G5 bugs, each with a check that fails on the old build
- [x] Review, verify (`.verify/slop-audit.json`), merge, push, look at the live page

### Results
- Game sources 7,745 to 7,208 lines. Commits c07d388 (cuts), 823c4ba (checks and build script), 51405a8 (bugs).
- Cuts only: 48 of 48 pictures identical to 46d248f. With the bug fixes, the four end screens differ in the grade tiles, as meant.
- Fixed: a frenzy draws all three lances; the end screen no longer grades eras this run did not reach; a finger moves the bat after the arrow keys; ring and storm-cell cooldowns count down once, play unchanged; the keyboard bot reports the real load error.
- `check_ball_matters.py`, 18 full games per build: all finished, 16 lives lost on each. Quiet time misses its target on both (0.42 and 0.41 now, 0.45 and 0.42 before).
- `test_game.py` "surge clears smog" can fail by chance on both builds: a coal brick broken by the surge may leak new smog. S1/A6 depends on how busy the laptop is.
- Parked for Tung: thumb drag on phones, the reserve slot nothing fills, old `sketches/` copies and the 14 December art check, code only used without the real pictures, the turbine cooldown that runs three times too fast.
