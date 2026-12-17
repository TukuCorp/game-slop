# Gridbreaker era postcards (2026-12-16)

Six 1600×900 "world paintings", one per era, generated free with Nano Banana 3
after the modern brick-breaker research (`research/2026-12-16_modern-brick-breakers.md`,
pattern: per-era world art and rule identity, e.g. VuneBricks, Orbsmith, BALL x PIT).
Each prompt used the era's approved dock strip in `docs/pilot/art/look2/dock-<era>.png`
as its only style reference.

| Era | Postcard | Style reference | Scene |
|---|---|---|---|
| 1 New York, 1882 | `postcard-ny.png` | `dock-ny.png` | Pure black/white linocut: Pearl Street Station with four smokestacks, ships' masts, rooftops, water tower, telegraph wires |
| 2 Niagara, 1896 | `postcard-niagara.png` | `dock-niagara.png` | Flat NES-era blocks: waterfall, penstock pipes, powerhouse, dynamo coils throwing jagged lightning arcs |
| 3 Denmark, 1991 | `postcard-denmark.png` | `dock-denmark.png` | Stepped 16-bit colour bands: eleven offshore turbines, banded sea, low coast, dusk sky |
| 4 Europe, open grid | `postcard-europe.png` | `dock-europe.png` | Late-1990s pre-rendered 3D: pylons, cables, solar rows, turbines, glowing portal ring on a green plain under black sky |
| 5 Vietnam, 2020 | `postcard-vietnam.png` | `dock-vietnam.png` | Modern dusk HD painting: concrete tube houses with rooftop solar panels, water tanks, cables, warm windows, distant solar field |
| 6 Asia, coal belt | `postcard-asia.png` | `dock-asia.png` | Dark hand-painted night scene: coal-brick eastern dragon over a coal yard, cooling towers, conveyor, ember eyes, green-lit solar field far left |

- `0-postcards-contact-sheet.png` — review sheet: six cards with captions plus a 250 px-wide readability strip.
- Uploaded 2026-12-17 to the private Google Photos album `game-slop era review`: contact sheet `35`; postcards `36` NY, `37` Niagara, `38` Denmark, `39` Europe, `40` Vietnam, `41` Asia (logged in `~/.banana/reviews.jsonl`).
- `prompts/postcard-<era>.txt` — exact prompts for reruns.
- Each full-bleed postcard carries Flow's small sparkle mark near the bottom right (about 91% across, 84% down); it was not removed. Runtimes that overlay captions should keep that corner clear.
- Not wired into `games/energy-pilot/index.html` yet. Planned use: era intro/milestone card (tap-through, skippable), Title/End gallery, or workflow/reference page art.

## Regenerate

```
python -X utf8 C:/Users/tukum/.config/opencode/skills/banana/scripts/banana.py image --prompt @docs/pilot/art/postcards/prompts/postcard-ny.txt --ref docs/pilot/art/look2/dock-ny.png --out docs/pilot/art/postcards/postcard-ny.png --size 1600x900
```

Same pattern for the other five eras, with each era's own `dock-<era>.png`.
