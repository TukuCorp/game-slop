# Brief look-rules: 2 background prompts, rulebook draft, mock-up scenes

Folder: this folder. Throwaway files go in `_look/`. Today is 2026-12-14 (Asia/Saigon).
Context: Gridbreaker is a brick breaker where clean power breaks a fossil wall across 6 levels. Each level is drawn in a later era of game art. The art is generated with Nano Banana 3 from prompt files. Another agent (`look-sprites`) covers the other half; stay on your files.
Read first: design/game-brief.md, era-art.md, era-sprites.md, and docs/pilot/art/*.txt (the prompts that worked).
Out of scope: generating images, running banana.py or any browser, editing design/game-brief.md, docs/, era-*.md, activeContext.md, git commands, web research.
Decided (do not re-open): every drop keeps the SAME silhouette in all 6 eras and only the drawing style changes. Wind is always a three-blade turbine on a mast. Interconnector is always a lattice pylon with two arcs. Solar is always a rayed sun. No faces on objects; the only creature is the coal/smog dragon. No neon glow look except where an era table says so.

Era styles:
| key | era style | palette rule |
|---|---|---|
| ny | 1-bit, pure black and pure white only, Bayer dither, hard pixels | no grey, no colour |
| niagara | 8-bit NES: chunky visible pixels, 3 colours plus black outline per object, no gradients | teal, violet, gold, cream |
| denmark | 16-bit SNES: one-pixel outline, banded shading | cobalt, orange, white, seafoam |
| europe | 1990s TV cel cartoon: flat DAYLIGHT colours, thick even black ink line, one hard shadow tone, no glow | sky blue, grass green, warm yellow, brick red, cream |
| vietnam | modern anime cel: thin tapered ink, two shadow tones, crisp highlight, lacquer red and gold | crimson, gold, jade, ink |
| asia | dark ink-wash: rough brush contours, splatter, charcoal body with ONE hot or jade accent per object | charcoal, vermilion, amber, jade |

## Task
1. Write `_era/prompts/v2/ny.txt` and `_era/prompts/v2/europe.txt`. One paragraph each, 110 to 170 words, starting exactly "Generate ONE image with Nano Banana 3 (free)." and ending exactly "No text, no letters, no numbers, no logos, no user interface." Tall 9:16 full-bleed background, 1080x1920, no ball, bat, bricks or score in the picture.
   - ny: the draft had a detailed brick building across the middle and grey shades. New one: pure black and pure white pixels only, sparse. Lower Manhattan 1882: low rooftops, one power station chimney and a few lit windows in the bottom fifth; street wires along the top edge; the middle 60 percent is empty black night sky with a few single-pixel stars.
   - europe: the draft was a glowing cyan and magenta map on indigo, which looks like every neon game. New one: a 1990s Saturday-morning cel cartoon landscape in daylight, flat colours, thick black ink lines. Rolling countryside seen from above the hills, pylons marching across borders, wind turbines, rooftops with panels, one small old cooling tower. Upper and lower fifth hold the detail; the middle 60 percent is a plain, medium-deep blue sky and flat far hills, dark enough for a white ball. No glow, no neon, no map.
2. Write `look-rules.md`, at most 90 lines:
   - "What never changes": bat, ball, the 14 drop shapes (one short phrase each), score position, clean-share meter, thumb zone. State exact values where the brief has them.
   - "What changes": table with one row per level and columns art era, sprite style, palette (4 hex), brick shape (one different, buildable shape per era, each still a rectangle hit box), sound (one Web Audio idea, 12 words at most).
   - "Order of brightness": what must be brightest, with a rule for putting a dark or light rim on ball, bat and drops over each background.
3. Write `_look/scenes.json`: an array of 7 scenes (6 levels plus "tear"). Fields: key, caption (12 words at most), cleanShare (inside that level's range in the brief), score, lives, ball {x,y,trail:[[x,y],...]}, extraBalls [[x,y]], bat {x}, rows [{type: coal|gas|oil, y, missing:[column numbers 0-7]}], drops [{id,x,y}] (2 to 4 per scene, at least one clean and one to dodge or gamble on), enemies [{id,x,y,w}], twist (the one play twist shown in this level). Coordinates are on a 1080x1920 board; bricks between y 260 and 820, bat at y 1590, nothing under y 1680, objects never overlap each other or the ball. Coal rows on top, then gas, then oil. Ids: solar wind hydro nuclear geothermal battery interconnector fusion brownout curtailment breaker gasprice negative polarity smog train slick contract. Use every one of the 14 drops at least once across the scenes. ny has one ball and no enemies. asia has the dragon in the background, so no smog head there.

## Done when
A script of yours checks the word counts, exact starts and ends, that scenes.json parses with 7 scenes, that all 14 drop ids appear, that no two objects overlap (drops 110 px, ball 40 px, bat 230x36, bricks 115x56), and that look-rules.md has at most 90 lines.

## Hard rules
1. UTF-8 files, written with your write tool or a Python script. No dollar signs in any file.
2. Do not print whole files into the terminal.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1rj "look-rules finished: N files"
(replace N with the real count). If you could not finish, send it with the true state. If you get a fix request later, send it again when done.
