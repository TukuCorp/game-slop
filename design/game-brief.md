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

**Never changes:** bat (230x36@y1590, sole control; phone thumb, desktop mouse/keys), ball (40px, pure-white core, drawn on top), drop shapes (110px, same silhouette all eras, no faces; style/colours change), score (top-left x32/y64), clean-share meter (top-centre x290-790/y36-60, 0-100%).

**Fair chaos limits, every era:** at most 30 balls, 12 drops and 3 flashes a second, plus Calm mode.

**Changes per era:**

|Era|Art era|Sprite style|Palette|Brick shape|Sound|
|---|---|---|---|---|---|
|1 New York 1882|1-bit black-and-white pixel|1-bit silhouettes, Bayer dither, no outline|#050505, #F4F7F3|plain slab, stepped corners|square-wave blips, relay clicks|
|2 Niagara 1896|8-bit NES pixel|chunky pixels, black outline, no gradients|#0B2838 #8B5CF6 #FFD23F #F8F4E3|chunky block, pixel corners|chiptune arpeggio, zap crackle|
|3 Denmark 1991|16-bit SNES pixel|16-bit pixels, 1px outline, banded shading|#154380 #F97316 #FFFFFF #7DD3FC|block, chamfered top corners|synth pads, chime pings|
|4 Europe open grid|1990s cel cartoon|cel cartoon, thick ink, hard shadow, no glow|#2E6CB5 #3FA34D #FFC93C #C44133|rounded-end bar, thick outline|cartoon boings, spring twangs|
|5 Vietnam 2020|modern anime cel|anime cel, thin tapered ink, two-tone|#7F1D1D #F59E0B #111827 #10B981|tapered lacquer tile, pointed ends|pizzicato plucks, bell tones|
|6 Asia coal belt|dark ink-wash dragon boss|ink-wash contours, splatter, hot accent|#090B0E #DC2626 #E8A020 #10B981|torn-edge slab, brush corners|drum thuds, brush swishes|

Brick hit box stays 115x56; only drawn decoration changes.

**Brightness order:** ball, bat/drops, enemies/bricks, background last; ball pure white, never tinted; background simplest/darkest middle, detail top/bottom fifths.

**Rim rule.** Dark sprites get a thin light outline on dark backgrounds. Ball/bat/drops get a light rim on dark, dark rim on light (bat/drops ~6px, ball ~4px), never matching the background; ball stays pure white.

**Keep.** Unchanged bat controls; unannounced mid-rally first tear; game-art-history progression fused with energy history (free Nano Banana 3 via `banana` skill, `/necro` for prompts); iconic non-slop silhouettes; fair chaos caps.

**Avoid.** AI-slop clipart mascots/faces; >3 flashes/s; uniform dark neon across levels; copying names, art, sound or layouts from Arkanoid, DX-Ball, Racket or Tennis; paid assets or engines other than Phaser 4.3.

**Out of scope.** Code (until approved), accounts, online leaderboards, multiplayer, level editor, shop, paid assets.

**Play first (3 grey-box sketches).** (1) *Bat feel*: phone + mouse catch rate ≥60%, 20% NY within 45 s. (2) *30-ball storm*: ≤33 ms frames with 30 balls + 12 drops. (3) *Mid-rally tear*: fires in flight with zero unfair ball/life loss.

**References.** [DX-Ball 2](https://en.wikipedia.org/wiki/DX-Ball_2) for drops; [Racket](https://racket.sixfingerpunch.com/) and [Tennis](https://tennis.sixfingerpunch.com/) for a plain start that breaks open.
