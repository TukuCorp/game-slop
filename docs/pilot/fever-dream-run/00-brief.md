# Coop: fever-dream

Driver: claude (terminal t1xr) · Peer: coop-agy · Started: 2026-12-18
Root: C:/Users/tukum/Downloads/game-slop · Start: main @ 6595a43c9ea85d7bc64935600e6df11eaac557ca · Run branch: same · Task type: code
Mode: verify · Build: agy · Labor: necro (one art lane, opencode-go/deepseek-v4.1-flash)

## Goal
Turn Gridbreaker (games/energy-pilot) into a bombastic fever dream: power-ups that make the bat shoot fireworks into the wall, spectacular generated art, and stages, bosses and challenges that keep escalating. Ship it at the same GitHub Pages URL and update the workflow page.

## Why
The owner finds the current game not ambitious enough in visuals or fun. Current state: flat black fields, thin bricks, small static drops, a grey crack for a transition, no screen energy. See games/energy-pilot/shots/.

## User's words
"current game not ambitous enough in term of visual, fun; i want power ups with brickbreaker shooting fireworks, assets, stages and challenges to be bombastic just like ping pong phaser; generate the sickest assets with /banana then create this fever dream; deploy github io and update workflow after"
"Ping pong phaser" = Richard Davey's https://tennis.sixfingerpunch.com/ and https://racket.sixfingerpunch.com/ : a plain start that breaks open and never stops escalating, while the control stays the same. Look at them for energy and pacing; copy no names, art, sound or layouts.

## Constraints
- Phaser 4.3, one self-contained HTML built by games/energy-pilot/build.py, phone (393x852) and desktop. No new dependencies. Code files at 1000 lines or fewer.
- One control: move the bat. Space/tap extras that exist today may stay.
- Clean power = weapons and help; fossil = bricks, enemies, bosses. Six eras stay in order with their history.
- Today's request overrides these older rules in design/game-brief.md: no painted backdrops, no generated sprites, zero screen shake, quiet fields. It does not override: ball always easy to see, at most 3 full-screen flashes a second, Calm mode.
- Free generation only. No paid credits, no video clips.

## Out of scope
Accounts, leaderboards, multiplayer, shop, level editor, other games, renaming the game.

## Check
.coop/fever-dream/04-checks.md passes on the built file, the driver has looked at screenshots and motion frames of every stage, and the live URL serves the same build.

## Peer rules
- You are the coop peer and the builder. You are the only writer outside C:/Users/tukum/Downloads/game-slop/.coop/fever-dream, and only the files 02-plan.md assigns to you. Never commit, stage, or format other files. Ask for changes to shared files in your report instead.
- A necro lane (fvart) writes docs/pilot/art/fever/ at the same time. Read that folder, never write in it.
- Read the files each prompt names. Write the file it asks for, starting with the header line it gives.
- No commits, pushes, installs or PR comments. Do not start subagents.
- Make the result correct, not agreeable. Back claims with file:line, command output or a screenshot. Say what you did not check.
- Last action of every turn, even on failure: run the report-back command the prompt gives, without --wait. It landed only if the output shows "started":true. On "started":false or an error, wait 60 seconds and send the same line again, up to 3 times, never with --force. If it still fails, say so in your last line.
