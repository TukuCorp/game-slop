# Brief brief-balance: Gridbreaker 4-minute pacing, status-quo tension & drop/boss balance

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`).
Output file: `brief-balance.md`. Throwaway files go in `_brief/`. Today is 2026-12-13 (Asia/Ho_Chi_Minh).
Context: We are finishing the one-page game brief (`design/game-brief.md`) for **Gridbreaker**, a first-game Arkanoid-style brick breaker in one HTML file (Phaser 4.3, phone + desktop). Another agent (`brief-onepager`) drafts the one-page layout and era rulebook; stay strictly on gameplay pacing, merit-order math, drop/enemy counterplay, and boss tuning.
Out of scope: Do not edit `design/game-brief.md`, do not write game code, do not write art prompts.
Decided (do not re-open):
- **Title**: `Gridbreaker`
- **Core true detail**: *"Near impossible to beat fossil fuel legacy/status-quo even now."* Even when clean power is cheaper and faster, incumbent fossil fleets, take-or-pay contracts, coal trains refilling rows, oil slicks, gas shocks and curtailment relentlessly push back. Winning at 100% clean share must feel earned — near-impossible with one plain ball, only cracked by chaining clean power drops.
- **Scope**: All 6 eras in one ~4-minute run (~40s each): 1. New York 1882 (1-bit B&W pixel) -> 2. Niagara 1896 (8-bit NES) -> 3. Denmark 1991 (16-bit SNES) -> 4. Europe open grid (90s cel cartoon) -> 5. Vietnam 2020 (modern anime cel) -> 6. Asia coal belt (dark ink dragon boss).
- **Screen tear trigger**: Clean-share milestone (or 45s cap in New York) rips the screen open mid-rally into the next era with no menu and no pause. Controls never change (one control: move the bat).
- **Asia Level 6 boss**: Live dark coal-and-smog dragon coiled at the top of the wall; breathes smog and drops locked-contract chains; shatter the last coal plants to defeat it and hit 100% clean share.
- **Defeat**: 3 lives (lose 1 when the last ball drops or on Breaker Trip; 0 lives = Blackout).
- **All 14 drops** (7 Clean: Solar, Wind, Hydro, Nuclear, Geothermal, Battery, Interconnector; 3 Grid trouble: Brownout, Curtailment, Breaker trip; 4 Market gambles: Fusion, Gas price shock, Negative prices, Polarity flip) and **4 enemies** (Smog, Coal train, Oil slick, Locked contract).
- **Fair chaos caps**: <= 30 balls, <= 12 falling drops, <= 3 flashes/sec, Calm mode (honours `prefers-reduced-motion`).

## Task
1. Read `design/game-brief.md` to see the current draft and citations.
2. Design a tight **4-minute (240s) clean-share & era pacing table** across all 6 levels (clean-share % range, target duration, brick count/mix, how the fossil status quo escalates, and exact screen-tear trigger).
3. Audit all **14 drops + 4 enemies + merit-order wall (Oil bottom -> Gas mid -> Coal top)** for counterplay clarity and status-quo tension: verify every enemy has a clear counter, every gamble has real risk/reward, and no single drop breaks the 4-minute arc or violates the <=30 balls / <=12 drops caps.
4. Spec the **Asia Level 6 live dark coal dragon boss** in 5 concise bullet points (telegraphed attacks, how status-quo refills work, how players crack it without adding a second control).
5. List 3 concrete **grey-box sketch pass/fail checks** (bat feel, 30-ball storm, mid-rally screen tear).

## Hard rules
1. UTF-8 for all files. Avoid the dollar sign in shell text.
2. Keep `brief-balance.md` tight (<= 90 lines) so it feeds directly into a one-page brief.
3. Original names and mechanics only — copy nothing from Arkanoid, DX-Ball, Racket or Tennis.

## Done when
- `brief-balance.md` exists, <= 90 lines, covers all 6 eras, all 14 drops, all 4 enemies, the live Asia dark dragon boss, and the "fossil status quo fights back" core tension.
- Re-read `brief-balance.md` before the last action.

## Last action (mandatory)
When the file is finished, as your very last action run:
hc send t1rj "brief-balance finished: file brief-balance.md"
