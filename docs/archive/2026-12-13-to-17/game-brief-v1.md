> Superseded on 2026-12-18 by [design/game-brief.md](../../../design/game-brief.md). Kept as it stood at commit 6595a43.

# Gridbreaker — One-Page Game Brief

Status: look approved 15 Dec 2026.

**Pitch.** One bat, one HTML file (Phaser 4.3, phone and desktop). Clean power drops are your weapons; the brick wall is the fossil fleet in [merit order](https://www.cleanenergywire.org/factsheets/setting-power-price-merit-order-effect) (displacement order: highest marginal cost sits lowest and goes first — oil, then gas, coal on top). Nuclear is clean power, not renewable. Every brick broken raises clean share from 0% to 100%.

**Core truth.** *Near impossible to beat fossil fuel legacy and status quo, even now.* Cheap, fast clean power does not empty the wall on its own: fossil rows refill, lock shut under contracts, cloud the field, and fight back. The final 10% in Asia takes longer (~48 s) than the first 20% in New York (~42 s) — only chaining clean drops cracks 100%.

**Run and controls.** ~4 minutes across all 6 eras. **One control all run**: move the bat (thumb drag above the finger on phone; mouse or arrow keys on desktop). **3 lives**: lose one when the last ball drops or on Breaker trip; 0 lives is Blackout. **Win**: retire the last coal plant under the Asia dragon to hit 100% clean share. **Screen tear**: hitting an era's clean-share milestone (or the 45 s cap in New York) rips the screen open mid-rally while the ball is in flight — no menu, no pause.

## Six eras, six art histories

| Era | Art era | Share & time | Energy history | Twist in play |
|---|---|---|---|---|
| 1. New York, 1882 | 1976 Breakout | 0→20% (~42 s, cap 45 s) | Pearl Street opens [4 Sep 1882](https://ethw.org/Milestones:Pearl_Street_Station,_1882) | Plain classic, one ball, straight rules, then the tear |
| 2. Niagara, 1896 | 1986 Arkanoid / NES | 20→38% (~36 s) | AC reaches Buffalo [16 Nov 1896](https://www.pbs.org/tesla/ll/ll_niagara.html) | Ball swings along a sine wave drawn 1 s ahead |
| 3. Denmark, 1991 | early-1990s 16-bit | 38→56% (~38 s) | First offshore wind farm, [11 turbines at Vindeby](https://orsted.com/en/media/news/2017/03/the-worlds-first-offshore-wind-farm-is-retiring) | Gusts bend the ball (shown 1 s ahead); blades deflect |
| 4. Europe, open grid | 1996 PC (DX-Ball) | 56→74% (~38 s) | EU wind + solar beat fossil in 2025: [30% vs 29%](https://ember-energy.org/latest-insights/european-electricity-review-2026/) | Ring portals teleport balls between linked countries |
| 5. Vietnam, 2020 | about 2007-2011 | 74→90% (~38 s) | Solar jumped 86 MW (2018) to [~16,500 MW (2020)](https://www.iseas.edu.sg/articles-commentaries/iseas-perspective/2021-28-vietnams-solar-power-boom-policy-implications-for-other-asean-member-states-by-thang-nam-do-and-paul-j-burke/) | Solar panels split balls into brick-melting beams |
| 6. Asia, coal belt | today (2018-2025) | 90→100% (~48 s) | Asia made [82% of world coal power in 2025](https://ember-energy.org/latest-insights/global-electricity-review-2026/) | Live brick-built coal dragon boss; retire the last coal plant |

**Asia boss (coal dragon wall).** The wall itself is the dragon, built from bricks across 3 top coal segments with furnace-eye bricks lit. Exhales a refill row every 6 s and telegraphs one attack every 9 s (1.2 s cue: smog breath, locked-contract chain, coal train, or corner slicks). Retiring a segment halts refills for 8 s. Cracked with one control only: break the final coal plant to shatter the dragon at 100%.

**Merit-order wall.** Oil (bottom, 1 hit, drops bat-sliding slick) · Gas (middle, 1 hit, blasts neighbours) · Coal (top, 3 hits, leaks smog).

| Enemy | Status-quo pushback | Hard counter (first spawn guaranteed) | Soft counter (never a dead end) |
|---|---|---|---|
| Smog | Puffs over the bricks hide the ball | Wind clears it | Thins after 6 s |
| Coal train | Wagons on a rail under the top wall refill a cleared row (-1 to -2% share) | Nuclear smashes it | Curtailment freezes refills |
| Oil slick | Flat film on the bat line slides the bat (0.65× friction) | Hydro washes it away | Clears after 5 bat touches |
| Locked contract | Chain and padlock lock a brick row shut ([coal PPAs](https://www.wri.org/insights/foreign-investment-could-stall-early-coal-retirement)) | Interconnector breaks the chain | Era tear releases banked row |

## The 14 drops (differ by shape and colour; fall slowly)

- **Clean power (7 — catch):** Solar (bat fires beam) · Wind (gust clears smog, lifts balls) · Hydro (wave saves lost balls, washes slicks) · Nuclear (one huge piercing ball smashes coal trains) · Geothermal (vent saves next lost ball) · Battery (doubles next catch) · Interconnector (splits balls ×3, breaks contracts).
- **Grid trouble (3 — dodge):** Brownout (small bat, dim lights, 2× clean-share tick) · Curtailment (ball breaks nothing for 5 s, freezes refills) · Breaker trip (lose a life; fast red-outlined hazard).
- **Market gambles (4 — your call):** Fusion (3-row blast or blank + faster ball) · Gas price shock (5× score + 2× share window, wall drops) · Negative prices (1-hit bricks, clean share drips down) · Polarity flip (up is down 8 s, coal takes 1 hit).

## Rulebook: fixed vs era-shift

**Never changes:** 14 columns of 72x36 px cells, drawn frame (36 px side walls, top wall, open floor), bat 232x36 at y 1576 (sole control; phone thumb, desktop mouse/keys), ball 28 px pure white drawn on top, drops 104x52 with 3 outlines (pill catch, notched plate dodge, octagon gamble) and one flat 9x9 symbol each, score top left, 20-lamp clean-share meter top centre (0-100%), lives as small bats top right, scenery strip under the bat from y 1648. Custom bitmap digits and `%`, no system fonts.

**Fair chaos limits, every era:** at most 30 balls, 12 drops and 3 flashes a second, plus Calm mode.

**Changes per era:**

|Era|Art era|Sprite style|Palette|Brick shape|Sound|
|---|---|---|---|---|---|
|1 New York 1882|1976 Breakout|270x480 grid (4x4 px), 1-bit under 4 wall gel strips + bat gel, 3x5 digits|#000000 #FFFFFF #E0442E #E08A2E #3FA34D #E6D23C #3F8FE0|flat bar, 8 plain rows, 1-unit side and 2-unit row seam|square-wave blips, relay clicks|
|2 Niagara 1896|1986 Arkanoid / NES|270x480 grid (4x4 px), 25-colour cap, repeating water tile, hard shadow|#0B2838 #BCBCBC #8B5CF6 #F87858 #FFD23F|1px bevelled block, coal rivets, boiler-house wall|chiptune arpeggio, zap crackle|
|3 Denmark 1991|early-1990s 16-bit|270x480 grid (4x4 px), 128-colour cap, colour ramps, embossed steel tile|#1B3B6C #8C93A8 #2F8FE0 #F97316 #FFE27A|shaded block, inset slot, zero seam, twin-stack station|synth pads, chime pings|
|4 Europe open grid|1996 PC (DX-Ball)|540x960 grid (2x2 px), 256-colour look, black field, chrome walls|#000000 #C0C8D0 #7A2BE0 #10A8E8 #F89010|mitred bevel, zero seam, colour-banded gas flame|metallic clinks, spring twangs|
|5 Vietnam 2020|about 2007-2011|1080x1920 HD, lit solar-panel grid field, soft glow, gold-trimmed frame|#0A0D1C #24346A #4A4E66 #127C86 #C4261E #D9A441|rounded lacquer tile, hairline seam, coal-ship wall|pizzicato plucks, bell tones|
|6 Asia coal belt|today (2018-2025)|1080x1920 HD, dark lit coal-slab floor, points shown under a hit|#15171C #777C90 #3E8C98 #D8481E #FFB020 #0E9F6E|3D block with front face, brick-built dragon wall|drum thuds, furnace rumbles|

Brick hit box is one 72x36 cell; only drawn material and wall picture change.

**Brightness order:** ball pure white on top; bat, drops, and bricks next; field quiet (black, flat, or one small repeating tile); scenery only in the dock strip from y 1648.

**Rim rule.** Every drop capsule carries a crisp rim (white in 1976, era ink or gold rim in later eras) around a solid family fill (green catch, red dodge, amber gamble); ball stays pure white in every era.

**Keep.** Unchanged bat controls; unannounced mid-rally first tear; brick-breaker genre history paired with energy history; locked 14-column grid, frame, and 3-family capsule grammar; free Nano Banana 3 for scenery strips and surface textures only; fair chaos caps.

**Avoid.** A painted poster behind the bricks; generated sprite sheets; mixed pixel sizes in one frame; system fonts; clipart mascots or faces; >3 flashes/s; uniform dark neon across levels; copying names, art, sound, or layouts from Arkanoid, DX-Ball, Racket, or Tennis; paid assets or engines other than Phaser 4.3.

**Out of scope.** Code (until approved), accounts, online leaderboards, multiplayer, level editor, shop, paid assets.

**Play first (3 grey-box sketches).** (1) *Bat feel*: phone + mouse catch rate ≥60%, 20% NY within 45 s. (2) *30-ball storm*: ≤33 ms frames with 30 balls + 12 drops. (3) *Mid-rally tear*: fires in flight with zero unfair ball/life loss.

**References.** [DX-Ball 2](https://en.wikipedia.org/wiki/DX-Ball_2) for drops; [Racket](https://racket.sixfingerpunch.com/) and [Tennis](https://tennis.sixfingerpunch.com/) for a plain start that breaks open.
