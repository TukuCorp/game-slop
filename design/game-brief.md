# Game brief: clean power vs fossil wall (working title)

Status: draft, waiting for approval. Lines marked (guess) are not decided yet.

**Pitch.** You move one bat. Clean power drops are your weapons. The brick wall is the fossil fleet, stacked in [merit order](https://www.cleanenergywire.org/factsheets/setting-power-price-merit-order-effect): the plants that cost most to run sit lowest and go first, with oil at the bottom, then gas, and coal at the top. Each brick broken raises the clean share from 0 to 100%. Nuclear is clean power, not renewable, so the good side is called clean power.

**Player and place.** One thumb on a phone, or a mouse or arrow keys on a desktop. One HTML file built with Phaser 4.3. A full run lasts about 4 minutes (guess).

**How a run ends.** You run out of lives (3, guess), or you retire the last coal plant in Asia to reach 100% clean share.

| Level (default marked *) | Visual era | History and place | What changes in play |
|---|---|---|---|
| 1. New York, 1882* | 1-bit B&W pixel | Edison's Pearl Street station opens on [4 September 1882](https://ethw.org/Milestones:Pearl_Street_Station,_1882). | Plain black and white, straight rules, about 45 seconds. Then the screen tears open mid-rally. |
| 2. Niagara, 1896* | 8-bit NES pixel | Alternating current, backed by Tesla and Westinghouse, reaches Buffalo on [16 November 1896](https://www.pbs.org/tesla/ll/ll_niagara.html). | The ball swings in a wave. |
| 3. Denmark, 1991 | 16-bit SNES pixel | First offshore wind farm, [11 turbines at Vindeby](https://orsted.com/en/media/news/2017/03/the-worlds-first-offshore-wind-farm-is-retiring). | Gusts bend the ball and turbine blades bat it back. |
| 4. Europe, open grid* | 90s cel cartoon | Wind and solar made more EU power than fossil fuels in 2025, [30% against 29%](https://ember-energy.org/latest-insights/european-electricity-review-2026/). | The ball jumps between linked countries. |
| 5. Vietnam, 2020 | Modern anime cel | Solar grew from 86 MW in 2018 to about [16,500 MW by the end of 2020](https://www.iseas.edu.sg/articles-commentaries/iseas-perspective/2021-28-vietnams-solar-power-boom-policy-implications-for-other-asean-member-states-by-thang-nam-do-and-paul-j-burke/). | Solar panels split the ball into beams. |
| 6. Asia, coal belt* | Dark ink dragon boss | Asia made [82% of the world's coal power in 2025](https://ember-energy.org/latest-insights/global-electricity-review-2026/). | Dark coal-and-smog dragon looms over coal trains and locked contracts. Retire the last coal plant to win. |

| Fossil side | Role | What it does and what beats it |
|---|---|---|
| Oil brick | Bottom row | 1 hit. Leaves a slick that makes the bat slide. Hydro washes slicks away. |
| Gas brick | Middle rows | 1 hit. Explodes into its neighbours. |
| Coal brick | Top rows | 3 hits. Leaks smog. |
| Smog | Enemy | Dark dragon smog head hides the ball. Wind clears it. |
| Coal train | Enemy | Refills a row. Nuclear smashes it. |
| Locked contract | Enemy | Chains a row shut ([long-term coal contracts](https://www.wri.org/insights/foreign-investment-could-stall-early-coal-retirement)). Interconnector breaks the chain. |

| Drops | Items (default marked *) |
|---|---|
| Catch (clean power) | Solar* (bat fires a beam), Wind* (gust clears smog and pushes balls up), Hydro* (wave carries lost balls back up and washes slicks away), Nuclear* (one huge ball smashes through everything), Geothermal (a vent saves the next lost ball), Battery (doubles the next drop you catch), Interconnector* (every ball splits in 3 and breaks locked contracts). |
| Dodge | Brownout* (small bat, dim lights), Curtailment* (ball bounces but breaks nothing), Breaker trip (lose a life). |
| Gamble | Fusion (huge blast or nothing at all), Gas price shock* (score times 5, but the wall drops), Negative prices (bricks break at a touch, but score counts down), Polarity flip* (up is down for 8 seconds). |

**Keep**
- The controls never change between levels.
- The ball, bat and drops stay the brightest things on screen, drawn on top.
- The first change of level comes mid-rally with no warning.
- Visuals evolve through game-art history (1-bit B&W pixel → 8-bit → 16-bit → 90s cel cartoon → modern anime cel → dark ink dragon) fused with energy history, and sprites transform to match each era (free Nano Banana 3 via the banana skill; `/necro` for era art direction and prompts).
- At most 30 balls and 12 falling drops. Drops differ by shape as well as colour.

**Avoid**
- Generic AI-slop cartoon clipart mascots (no goofy faces slapped onto batteries, barrels or scrolls; iconic silhouettes only).
- More than 3 flashes a second. A Calm mode turns off shake, flashing and spinning.
- The same dark neon look in every level.
- Names, art, sounds or level layouts from Arkanoid, DX-Ball, Racket or Tennis.
- Paid assets or other engines (Phaser 4.3 only).

**Out of scope.** Accounts, online scores, multiplayer, level editor, shop, paid assets.

**Play first, as grey boxes.** Does the bat alone feel good? Are 30 balls fun or noise? Does the first change of level land?

**Open.** One true detail from energy work that most players would not know. The title. Whether Denmark and Vietnam ship in the first build or stay optional (guess).

**References.** [DX-Ball 2](https://en.wikipedia.org/wiki/DX-Ball_2) for drops, [Racket](https://racket.sixfingerpunch.com/) and [Tennis](https://tennis.sixfingerpunch.com/) for a plain start that breaks open.
