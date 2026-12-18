# Era sprites: per-era stylized sprite sheets

Sprite half of the era-progression art overhaul for the clean-power brick breaker. The six level backgrounds belong to `era-art.md` (`_era/prompts/ny.txt` … `asia.txt`); this file and `_era/prompts/sprites-*.txt` cover the sprite sheets only.

Status: prompt set drafted 2026-12-13. Not generated yet. Nothing in `docs/pilot/art/` has been touched.

## Why the current sheets fail

`docs/pilot/art/clean.txt` and `fossil.txt` ask for "a fierce grin", "a brave face", "a sly grin" and "cheeks puffed". Nano Banana answers with smooth-outlined clipart mascots: glossy airbrushed shading, big generic eyes, soft rounded contours, and eight characters that all read the same shape at 40 px. That is the AI slop look.

A brick breaker does not need characters. It needs eight objects a player can name in one glance while the ball is moving.

## Anti-slop rules (hard)

1. **No faces.** No eyes, mouths, grins, scowls, sneers, puffed cheeks, or mascot bodies on batteries, barrels, scrolls or atoms. Faces die first when scaled to 40 px and they are the loudest AI tell.
2. **No smooth airbrushed gradients.** Shading is banded: hard cel bands in 16-bit, Bayer dither in 1-bit, two-tone ink work in cel. Every edge is a deliberate step, never a blur.
3. **Outline discipline per era.** 1-bit: no outline, silhouette from fill. 16-bit: one-pixel dark outline, unbroken. Cel: thick dynamic ink, weight varying with light.
4. **Silhouette first.** Each object must be identifiable as a filled black shape alone. If two objects share a silhouette, redraw one.
5. **One idea per cell.** No prop clutter, no glow halos spilling into the margin, no drop shadow on the background.
6. **Palette budgets.** 2 colours for the 1-bit sheet; six to eight per object for 16-bit; ink plus two to three flats for cel.
7. **No brand marks, no real logos, no photoreal steel.** Stylised industrial hardware only.
8. **Readable at 40 px on a phone.** Check by shrinking to 40 px and squinting: if the object turns into a blob, it fails.

## Era progression

| Sheet | Era in history | Visual era | Looks like | Used by |
|---|---|---|---|---|
| `sprites-1bit.txt` | New York, 1882 | 1-bit monochrome pixel art | Pure black and white, 1-bit dither, chunky arcade clarity | Level 1 drop and brick icons, plus the pre-tear plain field |
| `sprites-16bit-clean.txt` | Niagara 1896 → Denmark 1991 | 16-bit SNES arcade | Jewel-bright pixels, one-pixel dark outline, limited palette | Levels 2 and 3 drops |
| `sprites-16bit-fossil.txt` | Niagara 1896 → Denmark 1991 | 16-bit SNES arcade | Cold industrial pixels, furnace glow, hard cel bands | Levels 2 and 3 bricks, hazards and enemies |
| `sprites-cel-boss.txt` | Europe → Vietnam → Asia | Bold cel cartoon → dark-ink boss | Thick ink, flat cel shading, dramatic rim light | Levels 4 to 6 drops, fossil bosses and the Asia boss set |

The art era moves forward with the level, the way Phaser's Racket and Tennis restyle themselves without changing the controls. Rules, ball and bat feel stay put; only the drawing changes.

## Grid map (all four sheets)

Every sheet is a strict 3x3 grid, cells numbered 1 to 9, filled left to right then top to bottom:

```
+---------+---------+---------+
|    1    |    2    |    3    |
| solar   | wind    | hydro   |
+---------+---------+---------+
|    4    |    5    |    6    |
| nuclear | #5      | #6      |
+---------+---------+---------+
|    7    |    8    |    9    |
| #7      | #8      |  EMPTY  |
+---------+---------+---------+
```

Cell 9 (bottom right) stays empty: it is reserved for Flow's sparkle mark at slice time. Wide transparent margins inside every cell, nothing touching a cell edge, real PNG alpha, no checkerboard, no grid lines, no background shadows.

What sits in each cell, per sheet:

| Cell | 1-bit | 16-bit clean | 16-bit fossil | cel-boss |
|---|---|---|---|---|
| 1 | solar sun-burst | solar sun | coal brick | cel solar beam core |
| 2 | wind turbine | wind rotor | oil drum | cel wind vortex |
| 3 | hydro wave | hydro wave | gas sphere | cel nuclear orb |
| 4 | nuclear atom | nuclear atom | coal power station | cel interconnector ring |
| 5 | coal brick | geothermal vent | coal train | dark-ink coal fortress |
| 6 | oil barrel | battery cell | smog dragon head | dark-ink coal train |
| 7 | gas sphere | interconnector pylon | oil slick | dark-ink coal dragon |
| 8 | steam locomotive | fusion tokamak | locked contract | dark-ink contract |
| 9 | empty | empty | empty | empty |

The 1-bit sheet mixes both sides because level 1 already shows the player drops and bricks in the same monochrome. The later sheets split clean from fossil so each can carry its own palette.

## Index map

The engine reads the sheets in fixed order. Verified 2026-12-13 against `docs/pilot/first-game-workflow.html` lines 131-136.

**Clean power (drops), indices 0 to 7** — cell number = index + 1:

| Index | Cell | Item | Source of truth |
|---|---|---|---|
| 0 | 1 | Solar | line 131 `['solar','Solar',…,0]` |
| 1 | 2 | Wind | line 131 index 1 |
| 2 | 3 | Hydro | line 131 index 2 |
| 3 | 4 | Nuclear | line 131 index 3 |
| 4 | 5 | Geothermal | line 131 index 4 |
| 5 | 6 | Battery | line 131 index 5 |
| 6 | 7 | Interconnector | line 131 index 6 |
| 7 | 8 | Fusion | line 133 index 7 (gamble group, `['fusion','Fusion',…,7]`) |

Battery and Fusion are labelled `bank` and `fusion` in the HTML but hold indices 5 and 7, so the sheet order above holds. Line 131 carries only seven clean drops; Fusion lives with the market bets on line 133, which is why the clean sheet still runs to eight cells.

**Fossil wall and enemies, indices 0 to 7**:

| Index | Cell | Item | Source of truth |
|---|---|---|---|
| 0 | 1 | Coal brick | line 135 `[0,'Coal','3 hits. Leaks smog.']` |
| 1 | 2 | Oil brick | line 135 `[1,'Oil',…]` |
| 2 | 3 | Gas brick | line 135 `[2,'Gas',…]` |
| 3 | 4 | Coal power station | no sprite index in the HTML; kept from `fossil.txt` position 4 for art continuity |
| 4 | 5 | Coal train | line 136 `[4,'Coal train',…]` |
| 5 | 6 | Smog | line 136 `[5,'Smog',…]` |
| 6 | 7 | Oil slick | line 136 `[6,'Oil slick',…]` |
| 7 | 8 | Locked contract | line 136 `[7,'Locked contract',…]` |

Merit order on line 135 is `Coal 0, Gas 2, Oil 1`: coal sits on top rows, gas in the middle, oil at the bottom with the slick. The sheet is ordered by index, not by row, so the slicer stays a straight 0 to 7 walk.

## Palettes

| Sheet | Colours |
|---|---|
| 1-bit | `#050505` black, `#FFFFFF` white, dither between them only |
| 16-bit clean | solar `#FFD23F` `#F97316`, wind `#FFFFFF` `#38BDF8`, hydro `#2563EB` `#E0F2FE`, nuclear `#10B981` `#A7F3D0`, geothermal `#EA580C` `#FDE047`, battery `#FACC15` `#1E293B`, interconnector `#EC4899` `#22D3EE`, fusion `#A855F7` `#FBBF24` |
| 16-bit fossil | coal `#111827` `#DC2626`, oil `#B91C1C` `#0F172A`, gas `#64748B` `#EF4444`, plant `#991B1B` `#CBD5E1`, train `#18181B` `#F97316`, smog dragon `#1F2937` `#DC2626`, slick `#09090B` `#7C3AED`, contract `#D6C7A9` `#334155` (padlock `#DC2626`) |
| cel-boss | solar `#FBBF24`, wind `#22D3EE`, nuclear `#10B981`, interconnector `#EC4899`, coal fortress `#DC2626`, train `#F97316`, dragon `#0B0F14` with furnace `#DC2626`, contract `#D6C7A9` with crimson seal |

Contrast rule: the ball, bat and drops stay the brightest things on screen, so no sprite may use a near-white fill larger than an emblem core, and no 16-bit sheet ships two objects in the same hue family.

## How to generate

Never run these from a background lane; the browser queue is sequential.

```
python banana.py image --prompt @_era/prompts/sprites-1bit.txt --size 1024x1024
python banana.py image --prompt @_era/prompts/sprites-16bit-clean.txt --size 1024x1024
python banana.py image --prompt @_era/prompts/sprites-16bit-fossil.txt --size 1024x1024
python banana.py image --prompt @_era/prompts/sprites-cel-boss.txt --size 1024x1024
python banana.py sprites --grid 3x3 --count 8
```

Slice to eight cells, drop cell 9, then inspect each cell at 40 px and at 120 px before shipping.

## QA before art goes in the game

- [ ] All four images are square, 3x3, cell 9 empty, transparent PNG with a real alpha channel.
- [ ] No object touches a cell edge; no grid lines or checkerboard baked into the alpha.
- [ ] Sit each sprite on its era background (1-bit icons on `ny.png`, 16-bit on `niagara.png` and `denmark.png`, cel on `europe.png`, `vietnam.png`, `asia.png`) and confirm it still pops.
- [ ] Shrink to 40 px: every object is still nameable in under a second.
- [ ] Zero faces anywhere in the four sheets.
- [ ] No text, letters or numbers baked into any cell.
