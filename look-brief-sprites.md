# Brief look-sprites: 15 sprite-sheet prompts

Folder: this folder. Throwaway files go in `_look/`. Today is 2026-12-14 (Asia/Saigon).
Context: Gridbreaker is a brick breaker where clean power breaks a fossil wall across 6 levels. Each level is drawn in a later era of game art. The art is generated with Nano Banana 3 from prompt files. Another agent (`look-rules`) covers the other half; stay on your files.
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
Write 15 prompt files to `_era/prompts/v2/<name>.txt`. Each makes one 1600x800 sheet, a strict 4 columns by 2 rows grid of 8 square cells.

Sheet contents, in cell order:
- A clean: 1 rayed sun; 2 three-blade turbine on mast; 3 cresting wave; 4 atom with orbital rings; 5 cracked rock venting steam; 6 upright tilted battery cell with a bolt mark; 7 lattice pylon with two arcs; 8 plasma star inside a tokamak ring.
- B trouble: 1 light bulb, half dark, filament dying (brownout); 2 closed valve hand-wheel crossed by a bar (curtailment); 3 open knife switch with a spark, thick red outline except in ny (breaker trip); 4 tall gas flame above a burner ring (gas price shock); 5 thick coin with a bold down arrow cut into it (negative prices); 6 horseshoe magnet, poles up, two small field arcs (polarity flip); 7 brick shattering into chunks; 8 EMPTY cell.
- C fossil: 1 coal brick; 2 oil drum leaking; 3 riveted gas sphere on legs; 4 coal power plant with two smokestacks; 5 steam locomotive with coal, side view facing left; 6 smoke-dragon head with furnace-grate eyes; 7 oil slick puddle; 8 rolled contract scroll in chains with a padlock.
- ny-mix: 1 cracked rock venting steam; 2 battery; 3 lattice pylon with two arcs; 4 plasma star in ring; 5 coal power plant; 6 smoke-dragon head; 7 oil slick; 8 chained scroll with padlock.

Files: ny-mix, ny-trouble, niagara-clean, niagara-trouble, niagara-fossil, denmark-trouble, europe-clean, europe-trouble, europe-fossil, vietnam-clean, vietnam-trouble, vietnam-fossil, asia-clean, asia-trouble, asia-fossil.

Every prompt:
- is ONE paragraph of 130 to 210 words, starts exactly "Generate ONE image with Nano Banana 3 (free)."
- contains this sentence exactly: "Strict 4 columns by 2 rows grid of 8 equal square cells (2:1 landscape), objects 1 to 8 placed left to right then top to bottom."
- for *-clean and *-fossil files, contains exactly: "The attached sheet fixes the objects: keep the same eight objects, the same silhouettes and the same cell order, and redraw them in the style below."
- asks for wide empty margins, nothing touching cell edges, transparent background (PNG with a real alpha channel), no checkerboard, no grid lines, no shadows on the background
- says: each object reads at 40 pixels, filling about 75 percent of its cell, with a light outer rim on dark objects so they show on a dark picture (ny: white rim)
- gives each object its own colours by hex, so that no two drops (sheets A and B) in one era share both shape family and main hue
- asks for no faces, and ends exactly "No text, no letters, no numbers."

## Done when
A script of yours checks all 15 files for: exact start and end, exact sentences above, 130 to 210 words, one paragraph, no dollar sign; and it passes. Also write `look-sprites.md`: a table of era x object with main hex, at most 60 lines.

## Hard rules
1. UTF-8 files, written with your write tool or a Python script. No dollar signs in any file.
2. Do not print whole files into the terminal.

## Last action (mandatory)
When finished, as your very last action run:
hc send t1rj "look-sprites finished: N files"
(replace N with the real count). If you could not finish, send it with the true state. If you get a fix request later, send it again when done.
