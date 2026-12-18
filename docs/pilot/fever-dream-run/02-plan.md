# Plan: fever-dream

Execution: peer (agy owns every repo file below). Art: necro lane fvart.
Chosen: upgrade Gridbreaker in place (working engine, tests, URL). Rejected: a new game from zero (loses tested input and era logic); a thin effects layer only (does not fix stages or challenges).

Files owned by agy: games/energy-pilot/src/*.js (new files welcome, e.g. fireworks.js, weapons.js, stages.js, bosses.js, challenges.js, music.js), games/energy-pilot/build.py, games/energy-pilot/test_game.py, games/energy-pilot/index.html (built), design/game-brief.md (rewrite the outdated rules, do not append).
Not now: docs/gridbreaker/, docs/pilot/first-game-workflow.html, activeContext.md (later steps).

The list is the floor. You are the inventive half of this pair: where you see a wilder version that still plays well, build that.

## S1 Fireworks engine
Every brick break is a firework, not a pop. Distinct shells per weapon (peony, willow, ring, crackle, comet trail, strobe-free glitter), additive glow, gravity, secondary bursts, light thrown onto the backdrop. Combo raises size, colour count and pitch. Pooled; degrade particle count before frame rate.
Check: 30 balls + a full weapon barrage holds at least 50 fps desktop and 30 fps under 4x CPU throttle.

## S2 Power-ups that shoot
- ROCKETS (new, signature drop, guaranteed within the first 20 s): the bat visibly launches firework rockets that climb, home in, explode and break bricks; sparks break more.
- Solar: twin lances from the bat. Wind: tornado that tears bricks loose. Hydro: wave that climbs the field. Nuclear: giant plasma ball with shockwaves. Geothermal: eruptions from the floor. Interconnector: chain lightning between bricks. Battery: overcharges the next weapon into a bigger version.
- Two active weapons fuse into a named super (at least 4 fusions, e.g. rockets + lightning).
- The bat changes look with the active weapon. Trouble and gamble drops stay, with louder effects.
Check: each weapon alone breaks bricks and is recognisable in a still frame.

## S3 Stages
Six eras, each three beats: wall -> challenge -> boss. First 15 seconds stay a plain 1976 Breakout on black; then it rips open and the colour never goes back. Walls move: rotating rings, marching columns, breathing shapes, orbiting bricks, walls that rebuild. Bigger, chunkier bricks with real material. Full-height painted backdrop per era with parallax and reaction to hits. Keep each era's twist. A whole run lasts about 6 to 9 minutes. Replace the grey crack with a transition worth waiting for, 1 s or less, that never hides the ball while it is live.

## S4 Bosses
One per era, generated sprite, large, animated in code (breathing, recoil, damage states), health bar, at least two telegraphed attacks, a weak spot, and a death that is a full firework show.
ny Dynamo Baron (DC dynamo golem) · niagara Boiler Leviathan · denmark Oil Kraken · europe Gas Hydra · vietnam Smog Junk (haunted coal ship) · asia Coal Dragon (two phases, the finale).

## S5 Challenges
One per era, announced in a few words, 10 to 20 s, visible progress, a big reward (FRENZY: all weapons at once for a few seconds) and no punishment for failing. All six must play differently (examples: light the city windows, ride the wave, thread the ring portals, keep 8 balls alive, defuse the chain, race the coal train). Combo meter with ranks, grade per stage (S/A/B/C), end screen that replays the run as a fireworks finale with score, best combo and grades.

## S6 Juice and sound
Shake, hit-stop, short slow motion on boss kills, camera punch, big lettering callouts, bat and ball squash. Music from the art folder, layered or switched by intensity, with the synth effects on top; the mute button covers both. Calm mode turns off shake, slow motion, flashes and halves particles.

## S7 Art wiring
docs/pilot/art/fever/manifest.json lists files as they land. Required names: title.png, bg-<era>.png (6), boss-<id>.png (baron, leviathan, kraken, hydra, junk, dragon), weapons.png + weapons.json atlas, bricks.png + bricks.json atlas, music-*.wav|mp3. Code against these names now with simple stand-ins so you are not blocked; the final build must use the real art and fail if a file is missing. Built HTML 9 MB or less (WebP, compressed mono/stereo audio).
Look at every asset in place: fix scale, pivot, crop, and dim or blur a backdrop where bricks, drops or ball lose contrast.

## S8 Tests
Keep window.__GB_TEST__ working. Add to getState(): stageBeat (wall|challenge|boss), combo, boss {id,hp,maxHp}|null, challenge {id,progress,goal,timeLeft}|null, weapons [ids], fusion, particles, fps. Add calls: fireWeapon(id), startChallenge(), startBoss(), damageBoss(n), setCombo(n). Extend test_game.py with one test per slice; replace tests of rules this plan overturns and list each one you changed and why.

## Risks
Noise hides the ball (ball drawn on top with a dark halo, always); phone frame rate (budget above); long runs get unfair (no new way to lose a life that is not telegraphed); memory on iOS Safari (reuse textures, never create per hit; an earlier build crashed there).
