# Gridbreaker — One-Page Game Brief

Status: ready for approval.

**Pitch.** One bat, one HTML file (Phaser 4.3, phone and desktop). Clean power drops are your weapons; the brick wall is the fossil fleet in [merit order](https://www.cleanenergywire.org/factsheets/setting-power-price-merit-order-effect) (displacement order: highest marginal cost sits lowest and goes first — oil, then gas, coal on top). Nuclear is clean power, not renewable. Every brick broken raises clean share from 0% to 100%.

**Core truth.** *Near impossible to beat fossil fuel legacy and status quo, even now.* Cheap, fast clean power does not empty the wall on its own: fossil rows refill, lock shut under contracts, cloud the field, and fight back. The final 10% in Asia takes longer (~48 s) than the first 20% in New York (~42 s) — only chaining clean drops cracks 100%.

**Run and controls.** ~4 minutes across all 6 eras. **One control all run**: move the bat (thumb drag above the finger on phone; mouse or arrow keys on desktop). **3 lives**: lose one when the last ball drops or on Breaker trip; 0 lives is Blackout. **Win**: retire the last coal plant under the Asia dragon to hit 100% clean share. **Screen tear**: hitting an era's clean-share milestone (or the 45 s cap in New York) rips the screen open mid-rally while the ball is in flight — no menu, no pause.

## Six eras, six art histories

| Era | Art era | Share & time | Energy history | Twist in play |
|---|---|---|---|---|
| 1. New York, 1882 | 1-bit B&W pixel | 0→20% (~42 s, cap 45 s) | Pearl Street opens [4 Sep 1882](https://ethw.org/Milestones:Pearl_Street_Station,_1882) | Plain classic, one ball, straight rules, then the tear |
| 2. Niagara, 1896 | 8-bit NES pixel | 20→38% (~36 s) | AC reaches Buffalo [16 Nov 1896](https://www.pbs.org/tesla/ll/ll_niagara.html) | Ball swings along a sine wave drawn 1 s ahead |
| 3. Denmark, 1991 | 16-bit SNES pixel | 38→56% (~38 s) | First offshore wind farm, [11 turbines at Vindeby](https://orsted.com/en/media/news/2017/03/the-worlds-first-offshore-wind-farm-is-retiring) | Gusts bend the ball (shown 1 s ahead); blades deflect |
| 4. Europe, open grid | 90s cel cartoon | 56→74% (~38 s) | EU wind + solar beat fossil in 2025: [30% vs 29%](https://ember-energy.org/latest-insights/european-electricity-review-2026/) | Ring portals teleport balls between linked countries |
| 5. Vietnam, 2020 | Modern anime cel | 74→90% (~38 s) | Solar jumped 86 MW (2018) to [~16,500 MW (2020)](https://www.iseas.edu.sg/articles-commentaries/iseas-perspective/2021-28-vietnams-solar-power-boom-policy-implications-for-other-asean-member-states-by-thang-nam-do-and-paul-j-burke/) | Solar panels split balls into brick-melting beams |
| 6. Asia, coal belt | Dark ink dragon boss | 90→100% (~48 s) | Asia made [82% of world coal power in 2025](https://ember-energy.org/latest-insights/global-electricity-review-2026/) | Live dark coal dragon boss; retire the last coal plant |

**Asia boss (dark coal dragon).** Coiled across 3 top coal segments, furnace-grate eyes lit. Exhales a refill row every 6 s and telegraphs one attack every 9 s (1.2 s cue: smog breath, locked-contract chain, coal train, or corner slicks). Retiring a segment halts refills for 8 s. Cracked with one control only — break the final coal plant to shatter the dragon at 100%.

**Merit-order wall.** Oil (bottom, 1 hit, drops bat-sliding slick) · Gas (middle, 1 hit, blasts neighbours) · Coal (top, 3 hits, leaks smog).

| Enemy | Status-quo pushback | Hard counter (first spawn guaranteed) | Soft counter (never a dead end) |
|---|---|---|---|
| Smog | Dark dragon smog head hides the ball | Wind clears it | Thins after 6 s |
| Coal train | Refills a cleared row (-1 to -2% share) | Nuclear smashes it | Curtailment freezes refills |
| Oil slick | Slides the bat (0.65× friction) | Hydro washes it away | Clears after 5 bat touches |
| Locked contract | Chains a row shut ([coal PPAs](https://www.wri.org/insights/foreign-investment-could-stall-early-coal-retirement)) | Interconnector breaks the chain | Era tear releases banked row |

## The 14 drops (differ by shape and colour; fall slowly)

- **Clean power (7 — catch):** Solar (bat fires beam) · Wind (gust clears smog, lifts balls) · Hydro (wave saves lost balls, washes slicks) · Nuclear (one huge piercing ball smashes coal trains) · Geothermal (vent saves next lost ball) · Battery (doubles next catch) · Interconnector (splits balls ×3, breaks contracts).
- **Grid trouble (3 — dodge):** Brownout (small bat, dim lights, 2× clean-share tick) · Curtailment (ball breaks nothing for 5 s, freezes refills) · Breaker trip (lose a life; fast red-outlined hazard).
- **Market gambles (4 — your call):** Fusion (3-row blast or blank + faster ball) · Gas price shock (5× score + 2× share window, wall drops) · Negative prices (1-hit bricks, clean share drips down) · Polarity flip (up is down 8 s, coal takes 1 hit).

## Rulebook: fixed vs era-shift

| Never changes (all 6 eras) | Transforms each era |
|---|---|
| One bat control; ball, bat and drops brightest on top | Visual era (1-bit → 8-bit → 16-bit → 90s cel → anime cel → ink dragon) |
| Drop silhouettes, merit-order wall, 0–100% clean share, 3 lives | Sprite sheet (zero AI-slop faces, readable at 40 px) and palette |
| Fair chaos caps: ≤30 balls, ≤12 drops, ≤3 flashes/s, Calm mode | Era mechanic (wave, gusts, portals, beams, dragon boss) and Web Audio synth |

**Keep.** Unchanged bat controls; unannounced mid-rally first tear; game-art-history progression fused with energy history (free Nano Banana 3 via `banana` skill, `/necro` for prompts); iconic non-slop silhouettes; fair chaos caps.

**Avoid.** AI-slop clipart mascots/faces; >3 flashes/s; uniform dark neon across levels; copying names, art, sound or layouts from Arkanoid, DX-Ball, Racket or Tennis; paid assets or engines other than Phaser 4.3.

**Out of scope.** Code (until approved), accounts, online leaderboards, multiplayer, level editor, shop, paid assets.

**Play first (3 grey-box sketches).** (1) *Bat feel*: phone + mouse catch rate ≥60%, 20% NY within 45 s. (2) *30-ball storm*: ≤33 ms frames with 30 balls + 12 drops. (3) *Mid-rally tear*: fires in flight with zero unfair ball/life loss.

**References.** [DX-Ball 2](https://en.wikipedia.org/wiki/DX-Ball_2) for drops; [Racket](https://racket.sixfingerpunch.com/) and [Tennis](https://tennis.sixfingerpunch.com/) for a plain start that breaks open.
