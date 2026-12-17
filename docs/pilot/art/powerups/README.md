# Gridbreaker power-up art pack (2026-12-16)

Free Nano Banana 3 assets made after the modern brick-breaker research in
`research/2026-12-16_modern-brick-breakers.md`. Nothing in the game bundle uses
these yet; they are review-ready UI/teaching art.

| File | Size | What |
|---|---|---|
| `0-powerups-preview.png` | 1600×1000 | Human review sheet: family cards + all 14 sliced icons with names and effects |
| `style-key.png` | 1600×900 | Drawn from the game's own drop grammar (pill/notched plate/octagon, rim, palette, 9×9 glyphs) and passed as `--ref` to keep the generated set on-style |
| `powerup-field-guide.png` | 1600×900 RGBA | Nano Banana 3 sheet: 14 badges in 3 columns × 5 rows (last cell empty, holds Flow's sparkle mark), alpha 0.626, corners clear |
| `icons/<id>.png` | 256×128 RGBA | 14 tight icons, alpha-band sliced from the sheet (the sheet's columns are centred, so equal 3×5 slicing would cut badges) |
| `icons/icons.json` | — | id → family → file mapping, in sheet order |
| `family-clean.png` | 1600×900 | Catch family hero card: green pill, white sun, emerald rays |
| `family-trouble.png` | 1600×900 | Dodge family hero card: red notched plate, white lightning bolt, hazard chevrons |
| `family-gamble.png` | 1600×900 | Gamble family hero card: amber octagon, white spark, orbit arcs and flip arrows |
| `prompts/*.txt` | — | Exact prompts used for each generated image |

## Icon order (sheet row-major, 3 columns)

| Row | Col 1 | Col 2 | Col 3 |
|---|---|---|---|
| 1 | `solar` (pill, catch) | `wind` (pill, catch) | `hydro` (pill, catch) |
| 2 | `nuclear` (pill, catch) | `geo` (pill, catch) | `battery` (pill, catch) |
| 3 | `link` (pill, catch) | `brownout` (notched, dodge) | `curtail` (notched, dodge) |
| 4 | `trip` (notched, dodge) | `fusion` (octagon, gamble) | `gas` (octagon, gamble) |
| 5 | `negative` (octagon, gamble) | `flip` (octagon, gamble) | empty |

Palette: catch `#10B981`, dodge `#DC2626`, gamble `#F59E0B`, rim `#F2E9D8`,
field `#15171C`. Generated images are 16:9 RGB; only the field-guide sheet is
transparent.

## Review notes

- `hydro` still reads slightly flame-like next to `gas` (white drop vs amber
  flame). If that bothers you, edit only the row 1 col 3 symbol before wiring.
- The Flat capsule grammar matches the in-rally drops in `render.js`
  (`traceShape`, `drawDrop`); the rulebook's 9×9 symbols still apply in rally.
- Uploaded 2026-12-17 to the private Google Photos album `game-slop era review` as review numbers **30–41**, with the auto-generated index sheet first. The mapping is logged in `~/.banana/reviews.jsonl`, so a rerun skips these files:
  `30` `0-powerups-preview.png`, `31` `powerup-field-guide.png`, `32` `family-clean.png`, `33` `family-trouble.png`, `34` `family-gamble.png`.

## Regenerate

From the repo root, with the banana skill on this machine:

```
python -X utf8 C:/Users/tukum/.config/opencode/skills/banana/scripts/banana.py image --prompt @docs/pilot/art/powerups/prompts/field-guide.txt --ref docs/pilot/art/powerups/style-key.png --out docs/pilot/art/powerups/powerup-field-guide.png --size 1600x900
python -X utf8 C:/Users/tukum/.config/opencode/skills/banana/scripts/banana.py image --prompt @docs/pilot/art/powerups/prompts/family-clean.txt --ref docs/pilot/art/powerups/style-key.png --out docs/pilot/art/powerups/family-clean.png --size 1600x900
```

Same pattern for `family-trouble` and `family-gamble`. After regenerating the
field guide, re-slice by alpha bands into 256×128 RGBA icons (the script used
for this run is `_bbassets/slice_icons.py`, kept out of git).
