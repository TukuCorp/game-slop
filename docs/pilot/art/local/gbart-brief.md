# Brief gbart: local period art for Gridbreaker (title, 6 backdrops, 6 bosses)

Folder: C:/Users/tukum/Downloads/game-slop. Assets go in docs/pilot/art/local/ (prompts in docs/pilot/art/local/prompts/). Report file: docs/pilot/art/local/gbart.md. Throwaway files go in _bbassets/local/. Today is 2026-12-19.
Context: Gridbreaker is a Phaser brick breaker in which clean power fights fossil fuel across six eras. The owner called the current backdrops "quite generic and slop" and wants "local art, style, visual reflective of that time and location", and the same for bosses. Look at docs/pilot/art/fever/bg-*.png and boss-*.png once to see what to get away from: one shared glossy fantasy-poster look with fireworks on everything. Another agent edits the game code at the same time.
Out of scope: every file outside the folders above. No game code, no git, no video, no music, no credits, no Google Photos upload.
Decided (do not re-open): the six styles below, the subjects, the file names and sizes.

## Tool
Read C:/Users/tukum/.claude/skills/banana/SKILL.md and references/images.md, then run python -X utf8 C:/Users/tukum/.claude/skills/banana/scripts/banana.py. One browser run at a time, 1 to 5 minutes each; give each call a 20 minute limit. If a result says stopped, or asks for a sign-in, captcha or payment, do not work around it: report it.

## What makes it good
The medium must be visible: engraved lines, flat print inks, oil brushwork, woodblock outlines, brush and ink. A viewer should name the place and period from the picture alone. Use the named local details. Do not copy a specific existing artwork, and draw no real person. No fireworks, no neon, no glossy digital fantasy rendering, no lens glow, no text or letters.

| Era id | Style | Backdrop subject and local detail | Boss |
|---|---|---|---|
| ny | 1880s American newspaper wood engraving: black line hatching on warm newsprint, one or two spot inks (gaslight amber, brick red) | Lower Manhattan at night, 1882: Pearl Street brick fronts, gas lamps, horse cars, ship masts at the East River, the new Brooklyn Bridge towers, a few first electric windows | boss-baron: a robber baron in the manner of an 1880s political cartoon, top hat as a smokestack, huge belly that is a belt-driven dynamo; glowing armature in the belly is the weak spot. Invented face |
| niagara | 1890s Art Nouveau lithograph poster: whiplash contour lines, flat muted inks, ornamental border | Horseshoe Falls, 1896: stone powerhouse arches, the river gorge, mist as flowing hair-like curves, iris and fern ornament at the edges, first transmission line to Buffalo | boss-leviathan: a riveted steam-boiler sea serpent drawn in whiplash curves, steam as ornamental scrolls; firebox door at the centre is the weak spot |
| denmark | Late 19th century Skagen-style oil painting: visible brushwork, pale blue-hour light, wide low horizon | North Sea off Lolland, 1991: eleven small slim white three-blade turbines in a row in shallow water, beach grass, wooden fishing boats, a whitewashed church and half-timbered farm on the far shore | boss-kraken: a tar-black oil kraken in the same oil paint, wearing a drilling platform like a crown, oil sheen on blue water light; burning flare at the forehead is the weak spot |
| europe | 1930s modernist travel poster: bold flat geometry, airbrushed gradients, strong diagonals, few colours | One sweep of Europe: Alpine dam, Spanish solar field, North Sea turbines and a night train, joined by pylons in strict perspective | boss-hydra: a three-headed hydra built from gas pipeline sections and valve wheels, pure poster geometry; round pressure gauge in the chest is the weak spot |
| vietnam | Dong Ho woodblock on do paper (bold black outline, flat mineral red, ochre, indigo, green, shell-white shimmer) over a dark son mai lacquer ground with gold leaf and eggshell inlay | Ninh Thuan, 2020: solar rows beside salt fields, red brick Cham towers on a hill, dragon-fruit rows, farmers in conical hats, round basket boats on the coast | boss-junk: a Quang Ninh coal barge with ribbed batwing sails and the painted prow eyes of Vietnamese boats, coal heaped high, smoke in Dong Ho cloud curls; furnace door in the prow is the weak spot |
| asia | Chinese ink landscape, shan shui: layered mist, dry brush, splashed ink, small touches of mineral blue-green and cinnabar seal red (no writing in the seal) | Shanxi coal country: loess cliffs and terraces, pines, cooling towers and headframes rising out of the mist where temple peaks would be, coal trains as one long brush stroke | boss-dragon: a colossal coal dragon in splashed black ink and dry brush, body of broken coal and smoke, whiskers as single strokes; ember heart in the chest is the weak spot |

## Backdrop rules
- Each backdrop comes in two compositions: bg-<era>.png portrait 1080x1920 and bg-<era>-wide.png landscape 1920x1080. Make the portrait first and pass it as --ref for the wide one: same style and place, composed anew for the wide frame, not a crop.
- Bricks and a white ball are drawn on top. The middle 60 percent must be calm and mid-dark (night, dusk, storm or lacquer ground, never bright white paper); put detail and contrast at the edges, top and bottom.

## Boss rules
- Transparent PNG with a real alpha channel, about 1400x1000, one subject, front view, close to symmetrical, whole silhouette inside the central 80 percent, strong dark outline that reads over its own backdrop, no ground and no loose smoke cloud. Pass the era's backdrop as --ref for style only. Weak spot obvious, warm, near the centre line.

## Title
title.png (portrait 1080x1920) and title-wide.png (landscape 1920x1080). Chinese ink wash with the energy of a manhua cover: an enormous black coal dragon in splashed ink and coal smoke on warm rice paper, coiling down from one side, mouth open with one ember in it. Against it, renewable energy is the only colour in the picture and carries real force: wind turbines whose blades cut the smoke in teal strokes, a vermilion-gold sun over solar panels throwing light like spears, a blue hydro wave rearing up, a bolt of lightning through a power line. A direct clash at the centre, big diagonal movement, brush speed visible. Renewables fill at least half the picture. Portrait: keep the top 22 percent and a band from 60 to 85 percent down simple enough for lettering and buttons. Landscape: keep the left 38 percent simple paper and mist for lettering and buttons, with the clash on the right.

## Order
1. Pilot: title.png, bg-ny.png, boss-baron.png. Then run: hc send t1yw "gbart pilot ready: docs/pilot/art/local/" and stop. Wait for a reply before making more.
2. After the go: title-wide.png, the other ten backdrops and ny wide, the other five bosses.

## For every asset
Save the prompt as prompts/<name>.txt. Open the image and look at it. Redo it, up to 3 tries, if the medium is not visible, the place is not recognisable, it has letters, or a cutout has a halo or clipped edge. Run banana.py check on cutouts. Keep the Flow sparkle mark clear of subjects; do not remove it. Add each final file to docs/pilot/art/local/manifest.json: {"files":[{"name","w","h","alpha","note"}]}; for bosses also "weak":[x,y], the weak-spot centre as fractions of the visible (cropped) sprite.

## Output
gbart.md: a table of every file (name, size, tries, one honest line on quality), what is weak, anything skipped and why, and the banana.py ledger line showing 0 credits.

## Done when
All 20 images exist under the exact names with the right sizes and are in manifest.json, the six bosses pass the alpha check, and you have opened every file. Check names and sizes with a script. If something could not be made, say so; never put a placeholder under a required name.

## Last action (mandatory)
hc send t1yw "gbart finished: N files, file docs/pilot/art/local/gbart.md"
If you could not finish: hc send t1yw "gbart finished: partial, file docs/pilot/art/local/gbart.md"
