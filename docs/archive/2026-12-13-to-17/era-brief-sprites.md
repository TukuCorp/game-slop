# Brief era-sprites: Per-era stylized non-slop sprite sheet prompts

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output files:
- `era-sprites.md` (sprite style guide + anti-slop rules + grid maps)
- `_era/prompts/sprites-1bit.txt`
- `_era/prompts/sprites-16bit-clean.txt`
- `_era/prompts/sprites-16bit-fossil.txt`
- `_era/prompts/sprites-cel-boss.txt`

Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: We are replacing the current AI-slop cartoon sprites (`docs/pilot/art/clean.png`, `docs/pilot/art/fossil.png`) for our energy brick breaker (`design/game-brief.md`, `docs/pilot/first-game-workflow.html`). The current sprites have generic smooth-outlined clipart faces and look like AI slop. Another agent (`era-art`) covers the 6 level backgrounds; stay strictly on the sprite sheets.
Out of scope: Do not run `banana.py`, do not edit `docs/pilot/first-game-workflow.html`, `design/game-brief.md`, or anything in `docs/pilot/art/`. Do not write background prompts.
Decided (do not re-open):
- **ZERO AI slop**: NO generic glossy cartoon mascots, NO goofy smiling/scowling clipart eyes slapped onto batteries/barrels/scrolls, NO smooth airbrushed gradients.
- Instead, design **iconic, ultra-readable arcade game sprites** that evolve across game-art history (just like Phaser's Racket/Tennis) fused with the energy theme:
  1. `sprites-1bit.txt` — **Era 1 (New York 1882): 1-bit Monochrome Pixel Art** (pure crisp black `#050505` and white `#FFFFFF` pixel art with 1-bit dithering, chunky retro arcade clarity). 8 objects in a 3x3 grid (cell 9 bottom-right EMPTY for Flow's sparkle mark): 1 solar sun burst emblem, 2 wind turbine silhouette, 3 hydro wave crest, 4 nuclear atom symbol, 5 jagged coal chunk brick, 6 oil barrel hazard, 7 pressurized gas sphere, 8 glowing iron steam locomotive.
  2. `sprites-16bit-clean.txt` — **Era 2–3 (Niagara/Denmark): 16-bit SNES/Arcade Colored Pixel Art — Clean Power (8 drops)**. Iconic, jewel-like 16-bit arcade power-up emblems/objects with crisp dark pixel outlines, limited vibrant palette, high readability at 40px, NO goofy faces:
     1 Solar (blazing golden-orange sun emblem with sharp geometric rays `#FFD23F` `#F97316`),
     2 Wind (sleek white 3-blade offshore wind turbine rotor with cyan motion arcs `#FFFFFF` `#38BDF8`),
     3 Hydro (cresting cobalt-and-white stylized arcade tidal wave `#2563EB` `#E0F2FE`),
     4 Nuclear (glowing emerald-green atomic core with crisp intersecting orbital rings `#10B981` `#A7F3D0`),
     5 Geothermal (cracked dark basalt rock erupting a bright orange-gold steam plume `#EA580C` `#FDE047`),
     6 Battery (compact industrial yellow-and-slate power cell with a bold lightning bolt emblem `#FACC15` `#1E293B`),
     7 Interconnector (magenta-and-cyan high-voltage transmission pylon crackling with twin arcs `#EC4899` `#22D3EE`),
     8 Fusion (radiant violet-white magnetic plasma star suspended inside a golden tokamak ring `#A855F7` `#FBBF24`).
  3. `sprites-16bit-fossil.txt` — **Era 2–3: 16-bit SNES/Arcade Colored Pixel Art — Fossil Wall & Enemies (8 objects)**. Menacing, industrial 16-bit pixel art bricks and hazards, crisp pixel outlines, NO goofy clipart faces:
     1 Coal brick (jagged black anthracite block glowing with internal vermilion ember cracks `#111827` `#DC2626`),
     2 Oil drum (battered crimson-and-black steel oil barrel leaking dark viscous oil `#B91C1C` `#0F172A`),
     3 Gas tank (riveted steel-blue pressurized sphere with a red pressure gauge `#64748B` `#EF4444`),
     4 Coal power station (industrial brick plant with twin red-and-white striped smokestacks `#991B1B` `#CBD5E1`),
     5 Coal train (heavy black armored steam locomotive piled with glowing coal `#18181B` `#F97316`),
     6 Smog dragon head (dark obsidian smoke-dragon head with glowing red furnace-grate eyes and horn-like twin smokestacks — matching the Asia dark dragon theme, NOT a shaggy beast `#1F2937` `#DC2626`),
     7 Oil slick (iridescent dark black-and-violet toxic oil puddle `#09090B` `#7C3AED`),
     8 Locked contract (aged parchment scroll bound tightly in heavy dark iron chains and a glowing red padlock `#D6C7A9` `#334155` `#DC2626`).
  4. `sprites-cel-boss.txt` — **Era 4–6 (Europe/Vietnam/Asia): Bold Cel-Cartoon & Dark-Ink Arcade Evolution (8 showcase sprites)**. Shows how the same clean/fossil icons transform in the later eras into razor-sharp hand-inked cel-cartoon & dark-ink boss art (thick dynamic black ink, bold flat cel shading, dramatic rim light, NO generic clipart faces):
     1 Cel-shaded golden Solar beam core,
     2 Cel-shaded cyan Wind vortex blade,
     3 Cel-shaded emerald Nuclear plasma orb,
     4 Cel-shaded magenta Interconnector portal ring,
     5 Dark-ink vermilion Coal fortress brick,
     6 Dark-ink armored Coal train engine,
     7 Dark-ink **obsidian Coal Dragon head** with glowing furnace eyes and sweeping horns,
     8 Dark-ink chained Contract scroll with glowing crimson seal.

## Task
1. Read `design/game-brief.md` and `docs/pilot/art/clean.txt` & `fossil.txt` to confirm exact item order (indices 0..7 in `clean` and `fossil` MUST match `first-game-workflow.html` lines 131-136!).
2. Verify the exact index mapping in `era-sprites.md`:
   - `clean`: 0=Solar, 1=Wind, 2=Hydro, 3=Nuclear, 4=Geothermal, 5=Battery, 6=Interconnector, 7=Fusion
   - `fossil`: 0=Coal, 1=Oil, 2=Gas, 3=Power station, 4=Coal train, 5=Smog (dark dragon smog), 6=Oil slick, 7=Locked contract
3. Write all 4 prompt files in `_era/prompts/`:
   - Every prompt MUST start with: `Generate ONE image with Nano Banana 3 (free).`
   - Every prompt MUST specify a strict **3x3 grid**: `Strict 3x3 grid of equal square cells, objects 1 to 8 placed left to right then top to bottom, cell 9 (bottom right) completely empty. Wide empty transparent margins around every object, nothing touching cell edges. Transparent background (PNG with a real alpha channel), no checkerboard, no grid lines, no cast shadows on background.`
   - Keep each prompt clear, vivid, and 100-170 words (single paragraph, no markdown headers inside `.txt`).
   - End with: `No text, no letters, no numbers.`

## Hard rules
1. UTF-8 for all files. Avoid the dollar sign in shell text.
2. Create `_era/prompts/` if it does not exist.
3. Verify the 0..7 index order matches `docs/pilot/first-game-workflow.html` lines 131-136 (`clean` and `fossil`).

## Done when
- `era-sprites.md` exists with the anti-slop art rules, index map, and era progression table.
- All 4 `.txt` files exist in `_era/prompts/` (`sprites-1bit.txt`, `sprites-16bit-clean.txt`, `sprites-16bit-fossil.txt`, `sprites-cel-boss.txt`), each using a strict 3x3 grid with cell 9 empty and transparent PNG alpha background.
- Re-read every file to verify before sending the last action.

## Last action (mandatory)
When all files are finished, as your very last action run:
hc send t1rj "era-sprites finished: 4 sprite prompts + era-sprites.md"
