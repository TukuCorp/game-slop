# Brief era-art: 6-era game-art-history background prompts (fused with energy history)

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output files:
- `era-art.md` (art-direction table + rationale)
- `_era/prompts/ny.txt`
- `_era/prompts/niagara.txt`
- `_era/prompts/denmark.txt`
- `_era/prompts/europe.txt`
- `_era/prompts/vietnam.txt`
- `_era/prompts/asia.txt`

Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: We are overhauling the visual art for an Arkanoid-style brick breaker ("clean power vs fossil wall") documented in `design/game-brief.md` and `docs/pilot/first-game-workflow.html`. Another agent (`era-sprites`) covers the per-era sprite sheets; stay strictly on the 6 level backgrounds.
Out of scope: Do not run `banana.py`, do not edit `docs/pilot/first-game-workflow.html`, `design/game-brief.md`, or anything in `docs/pilot/art/`. Do not write sprite prompts.
Decided (do not re-open):
- All 6 levels must follow a **game-art-history visual progression** (inspired by Richard Davey's Phaser 4.3 Racket/Tennis, where the visual style evolves across eras while controls stay the same), fused with energy history.
- Level 6 (`asia`) MUST feature a **colossal dark dragon** (obsidian/soot/iron-smokestack eastern-inspired coal-and-smog dragon with glowing furnace-grate ember eyes and coils wrapping the coal fortress) — explicitly NOT a shaggy beast or gorilla/yeti.
- Every prompt is for **Nano Banana 3 (free)** via `banana.py image --prompt @file.txt --size 1080x1920` (tall 9:16 vertical game background).

## Task
1. Read `design/game-brief.md` and the existing `docs/pilot/art/*.txt` files to understand the 6 levels' energy-history facts and play mechanics.
2. Design the 6-era visual progression table in `era-art.md` mapping each energy level to a distinct game/visual art era:
   - **1. New York, 1882 (`ny.txt`)** — **1-bit Monochrome Pixel Art / Early CRT Arcade** (strictly pure black `#050505` and crisp phosphor white `#F4F7F3` with classic Bayer/stipple dithering; Pearl Street brick coal powerhouse, tangled telegraph poles, rooftops, coal smoke across top, a handful of pure white lit electric windows; clean dark middle playband).
   - **2. Niagara, 1896 (`niagara.txt`)** — **8-bit NES / Famicom Pixel Art** (crisp chunky pixel blocks, restricted retro 8-bit palette: deep teal `#0B2838`, electric violet `#8B5CF6`, bright gold `#FFD23F`, cream foam `#F8F4E3`; towering Niagara waterfall pouring into a copper AC dynamo temple throwing jagged 8-bit sine-wave lightning ribbons; calmer darker middle water band for ball readability).
   - **3. Denmark, 1991 (`denmark.txt`)** — **16-bit SNES / Amiga Pixel Art** (rich layered 16-bit parallax pixel art with hand-pixeled dithering, vibrant cobalt sea `#154380`, warm orange sun `#F97316`, crisp white `#FFFFFF` and seafoam `#7DD3FC`; 11 gigantic white offshore wind turbines striding across rolling pixel waves, tiny fishing boats below, sweeping wind-gust pixel streaks; open calmer sea band in the middle).
   - **4. Europe, open grid (`europe.txt`)** — **1990s Bold Cel-Shaded Cartoon / Arcade Graphic** (thick crisp black ink outlines, flat punchy cel shading, vibrant cyan `#06B6D4`, magenta `#EC4899`, acid yellow `#FACC15`, deep indigo `#1E1B4B`; stylized top-down arcade pinball-map of Europe's interconnected grid, glowing concentric portal rings linking countries, looping high-voltage power cables, North Sea turbines & southern solar arrays; darker clean center zone).
   - **5. Vietnam, 2020 (`vietnam.txt`)** — **Modern Stylized Anime / Bold Cel-Art** (razor-sharp cel-shaded architectural anime illustration fused with Vietnamese lacquer gold & crimson: deep lacquer red `#7F1D1D`, burnished gold `#F59E0B`, dark ink `#111827`, jade `#10B981`; blazing golden sun over Ha Long limestone karsts, terraced hills and tiled roofs covered in gleaming solar panels bouncing sharp golden light beams; simpler dark water/valley middle band).
   - **6. Asia, coal belt (`asia.txt`)** — **Dark Ink-Wash / Neo-Arcade Boss Battle — Dark Dragon** (dramatic dark ink & ember-lit boss backdrop: obsidian black `#090B0E`, furnace vermilion `#DC2626`, molten amber `#F59E0B`, clean jade `#10B981`; upper half dominated by a colossal **dark coal-and-smog dragon** coiled around a fortress of cooling towers and striped chimneys — sleek horned serpentine dragon sculpted from dark iron plates, billowing black smoke and glowing furnace-grate ember eyes, menacing and majestic; bottom edge shows small bright solar-covered rice terraces, wind turbines and a jade-green clean city firing upward beams of light; simpler dark smoke-veiled middle band for gameplay readability).
3. Write each of the 6 prompt files in `_era/prompts/<key>.txt`. Follow these Nano Banana 3 prompt rules strictly:
   - Start with: `Generate ONE image with Nano Banana 3 (free).`
   - Order: framing/camera -> light source & direction -> background, middle playband, foreground -> exact art style & hex colours.
   - Explicitly specify a **simpler, darker middle band** so bright game pieces (ball, bat, bricks) pop on top.
   - Specify **tall vertical 9:16 full-bleed edge-to-edge composition**.
   - Say what SHOULD be there (avoid long lists of "no X"). End concisely with: `No text, no letters, no logos, no borders.`
   - Avoid generic AI-slop buzzwords ("trending on artstation", "8k hyperdetailed", "photorealistic", "epic cinematic Unreal Engine").

## Hard rules
1. UTF-8 for all files. Avoid the dollar sign in shell text.
2. Create `_era/prompts/` if it does not exist.
3. Keep each prompt file crisp, visual, and 70-130 words (one single paragraph, no markdown headers inside `.txt` files).

## Done when
- `era-art.md` exists with the 6-era progression table and palette/contrast notes.
- All 6 `.txt` files exist in `_era/prompts/` (`ny.txt`, `niagara.txt`, `denmark.txt`, `europe.txt`, `vietnam.txt`, `asia.txt`), each starting with `Generate ONE image with Nano Banana 3 (free).` and ending with `No text, no letters, no logos, no borders.`, and `asia.txt` clearly describes a **dark dragon** (not a beast).
- Re-read every file to verify before sending the last action.

## Last action (mandatory)
When all files are finished, as your very last action run:
hc send t1rj "era-art finished: 6 prompts + era-art.md"
