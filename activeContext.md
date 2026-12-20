# game-slop active context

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
