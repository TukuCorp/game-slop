# Brief brief-onepager: Gridbreaker one-page brief & era rulebook draft

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output file: `brief-onepager.md`. Throwaway files go in `_brief/`. Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: We are finishing the one-page game brief (`design/game-brief.md`) for **Gridbreaker**, a first-game brick breaker in one HTML file (Phaser 4.3, phone + desktop). Another agent (`brief-balance`) works on exact 4-minute pacing math and boss balance; your job is to draft the crisp, unslopped **one-page brief** and **invariants-vs-era rulebook** so the final `design/game-brief.md` fits cleanly on ONE page with zero `(guess)` tags left.
Out of scope: Do not edit `design/game-brief.md` directly (write `brief-onepager.md` for synthesis), do not write game code, do not invent unverified energy statistics (keep only the verified citations already in `design/game-brief.md`).
Decided (do not re-open):
- **Title**: `Gridbreaker`
- **Core true detail**: *"Near impossible to beat fossil fuel legacy/status-quo even now."* The game makes that felt in play: even with cheap, fast clean power, the fossil wall refills, chains shut, clouds the field and fights back — only chaining clean drops cracks 100% clean share.
- **Scope**: All 6 eras in one ~4-minute run (~40s each): 1. New York 1882 (1-bit B&W pixel) -> 2. Niagara 1896 (8-bit NES) -> 3. Denmark 1991 (16-bit SNES) -> 4. Europe open grid (90s cel cartoon) -> 5. Vietnam 2020 (modern anime cel) -> 6. Asia coal belt (dark ink dragon boss).
- **Screen tear**: Clean-share milestone (or 45s cap in NY) tears the screen open mid-rally with no menu and no pause.
- **Asia Level 6 boss**: Live dark coal-and-smog dragon coiled at the top of the wall; breathes smog & drops locked-contract chains; shatter the last coal plants to defeat it.
- **Lives**: 3 lives (lose 1 when last ball drops or on Breaker Trip; 0 lives = Blackout).
- **Controls**: One control only — move the bat (thumb drag above finger on phone, mouse or arrow keys on desktop). Never changes between levels.
- **Visuals & sprites**: Per-era game-art progression (1-bit B&W pixel -> 8-bit -> 16-bit -> 90s cel cartoon -> modern anime cel -> dark ink coal dragon), sprites transform with the era, ZERO AI-slop cartoon clipart faces.

## Task
1. Read `design/game-brief.md`, `era-art.md`, and `era-sprites.md`.
2. Draft `brief-onepager.md` as a **complete, publication-ready one-page game brief** (target 50-65 lines total, zero `(guess)` markers, zero AI-slop filler, preserving all verified energy-history links from `design/game-brief.md`).
3. Include a compact **Rulebook (Fixed vs Era-Shift)** table: what NEVER changes across all 6 levels (one bat control, brightest ball/bat/drops on top, drop silhouettes, clean-share bar, 3 lives, fair chaos caps) vs what transforms per era (art era, sprite sheet, palette, brick/hazard twist, Web Audio synth timbre).
4. Include concise **Keep**, **Avoid**, **Out of scope**, and **Play first (3 grey-box sketches)** sections.

## Hard rules
1. UTF-8 for all files. Avoid the dollar sign in shell text.
2. Must genuinely fit on **one page** (<= 65 lines, compact tables, crisp sentences).
3. Keep all verified source links from `design/game-brief.md` intact; do not invent new URLs or numbers.

## Done when
- `brief-onepager.md` exists, <= 65 lines, zero `(guess)` tags, includes all 6 eras, all 14 drops, merit-order wall, 4 enemies, live Asia dark coal dragon boss, core "fossil status quo" truth, and Fixed-vs-Era rulebook.
- Re-read `brief-onepager.md` before the last action.

## Last action (mandatory)
When the file is finished, as your very last action run:
hc send t1rj "brief-onepager finished: file brief-onepager.md"
