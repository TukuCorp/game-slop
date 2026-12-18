# Brief fvart: generated art and music for the Gridbreaker fever dream

Folder: this folder. Output file: `fv-art.md`. Assets go in `docs/pilot/art/fever/` (prompts in `docs/pilot/art/fever/prompts/`). Throwaway files go in `_bbassets/fever/`. Today is 2026-12-18.
Context: Gridbreaker is a Phaser brick breaker where clean power fights fossil fuel across six eras. The owner says it is not ambitious enough and wants the sickest, most bombastic fever-dream assets. Another agent (`coop-agy`) builds the game code at the same time and loads your files by exact name.
Out of scope: any file outside the three folders above and `fv-art.md`. No game code, no git commands, no video clips, nothing that costs credits, no Google Photos upload.

## Tool
Read `C:/Users/tukum/.claude/skills/banana/SKILL.md` and its `references/images.md` and `references/music.md`, then run `python -X utf8 C:/Users/tukum/.claude/skills/banana/scripts/banana.py`. Earlier prompts that worked are in `docs/pilot/art/powerups/prompts/` and `docs/pilot/art/postcards/prompts/`. One browser run at a time; 1 to 5 minutes each; give each call 20 minutes. If a result says stopped, or asks for a sign-in, captcha or payment, do not work around it: report it.

## Look
Maximalist poster art: a fireworks festival colliding with a power station. Hand-painted, thick shapes, hard rim light, saturated pigment, huge scale, strange dream logic (turbines as flowers, rivers of light, cities hanging upside down). Each era has its own palette and art history, so no two look alike. Avoid: generic dark neon cyberpunk, purple-blue gradients everywhere, stock mascots with smiling faces, text or letters in images, logos, real people, anything copied from a known game.

## Task, in this order
1. `style-key.png`: one image that sets brushwork and lighting. Pass it as --ref for everything after.
2. Pilot: `bg-ny.png` and `boss-baron.png`. Then run: hc send t1xr "fvart pilot ready: docs/pilot/art/fever/" and continue without waiting.
3. Backdrops, portrait 1080x1920. The middle 70% of the height sits behind bricks and balls, so keep it lower in contrast and mid-dark; put the spectacle at the edges, top and bottom.
   - `bg-ny.png` New York 1882: gaslight and copper, streets wired with exploding filament bulbs, ink-engraving texture.
   - `bg-niagara.png` Niagara 1896: a waterfall of liquid electricity, brass turbines as cathedrals.
   - `bg-denmark.png` Denmark 1991: North Sea storm, giant turbines rising like flowers from the waves, cold dawn.
   - `bg-europe.png` Europe open grid: a continent-sized carnival of pylons and cables, gold and crimson.
   - `bg-vietnam.png` Vietnam 2020: rooftops of solar panels like dragon scales, lanterns, monsoon sunset.
   - `bg-asia.png` Asia coal belt: a volcanic coal city under a sky full of fireworks, jade against ember.
4. Bosses, transparent PNG with a real alpha channel, single subject, front view, filling the frame, about 1400x1000, symmetrical enough to animate by scaling and tilting, with an obvious glowing weak spot: `boss-baron.png` (golem made of a DC dynamo and copper coils), `boss-leviathan.png` (riveted steam boiler sea beast), `boss-kraken.png` (oil-dripping kraken holding a rig), `boss-hydra.png` (three-headed gas-pipe hydra breathing blue flame), `boss-junk.png` (haunted coal ship wrapped in smog), `boss-dragon.png` (colossal dragon of coal slabs with a furnace in its chest; the best image of the set).
5. `weapons.png` + `weapons.json`: transparent sprite sheet, cut with `banana.py sprites`. Frames named: rocket, rocket-big, lance, tornado, wave, plasma, vent, bolt, battery, cannon-left, cannon-right, shell-peony, shell-willow, shell-ring, shell-crackle, shell-comet.
6. `bricks.png` + `bricks.json`: transparent sheet, 2:1 bricks, frames: coal, coal-cracked, coal-broken, gas, oil, furnace, locked, gold. Chunky, lit, readable at 72x36 px.
7. `title.png`, portrait 1080x1920: a paddle firing a wall of fireworks up into the coal dragon. Calm space in the upper third for a title and in the lower middle for buttons.
8. Music, free only: `music-drive` (driving brass and taiko with electronic drums, about 60 s loop), `music-boss` (heavier and faster, about 60 s loop), `music-finale` (triumphant, about 45 s).

## For every asset
- Save the prompt in `prompts/<name>.txt`. Open the image and look at it. Redo it (up to 3 tries) if it is bland, muddy, off-style, has text, or a cutout has a halo, a background or clipped edges. Check alpha with `banana.py check`. Keep the Flow sparkle mark clear of sprites; do not remove it from images.
- As soon as a file is final, add it to `docs/pilot/art/fever/manifest.json`: {"files":[{"name","w","h","alpha","note"}]}. For sprites, note the pivot and the weak-spot position as fractions.

## Output
`fv-art.md`: table of every file (name, size, tries, one honest line on quality), what is weak, anything skipped and why, credits spent (must be 0; show the ledger line).

## Done when
Every name above exists and is in manifest.json, every cutout passes the alpha check, every json atlas lists all its frames, and you have opened every file. Check names with a script before the last action. If something could not be made, say so plainly; never put a placeholder under a required name.

## Last action (mandatory)
hc send t1xr "fvart finished: N files, file fv-art.md"
If you could not finish: hc send t1xr "fvart finished: partial, file fv-art.md"
