# Gridbreaker — One-Page Game Brief (Fever Dream Edition)

Status: the working base. Fever Dream build of 18 Dec 2026, set as the base by the owner on 19 Dec 2026. The earlier brief is in `docs/archive/2026-12-13-to-17/`.

**Pitch.** One bat, one self-contained HTML file (Phaser 4.3, <= 9 MB), two layouts: portrait for phones and a full-window landscape field for desktop browsers. Clean power drops turn the bat into a firework-launching weapon platform; the brick wall is the fossil fleet in [merit order](https://www.cleanenergywire.org/factsheets/setting-power-price-merit-order-effect) (oil, gas, coal, furnace eyes). Every brick break is a firework burst; every era escalates through **wall -> mid-stage challenge -> animated boss** until you shatter the two-phase Asia Coal Dragon at 100% clean share.

**Opening & Escalation.** The first 15 seconds of New York, 1882 play as a plain 1976 Breakout on black. Then the screen **rips open** into a backdrop in that place and time's own art, chunky material bricks, music, and firework rockets — and the colour never goes back. Total run: 10 to 12 minutes across 6 eras.

**Controls & Fairness.** **One control all run**: move the bat (thumb drag on phone; arrows, A-D or mouse on desktop, whichever moved last). Shift slows the bat. **Flicking the bat as the ball lands** makes a power shot that ploughs through four bricks at MULT x5; nothing else about the control changes. Space fires Surge or Reserve, R releases the reserve, P or Esc opens the pause menu, G guide, M sound, F full screen. Every menu works with arrows and Enter; cards are taken with 1, 2, 3, arrows and Enter, or a tap. **3 lives** (plus Unlimited Lives & post-win Blackout Run options). No untelegraphed ways to lose a life.

## Scoring and cards (owner's go-ahead 2026-12-22)

**A volley pays like a hand of cards.** From bat to bat, bricks, cracks and boss hits add **MW**, bricks the ball breaks add **MULT**, and the bat banks **MW x MULT** with a count-up. Only a ball that has scored since it last left the bat banks the volley; one that hit nothing leaves it on the table. Letting the last ball fall loses the volley. The last bricks of a wall (a fifth on desktop, a ninth on phones) pay triple against an 8-second countdown; clearing them all adds 10 MULT.

**Demand.** Each era asks for a total (`GB.DEMAND` in `config.js`), shown at the top all the time. Phones ask 1.4 times as much, because the ball comes back sooner. Meeting it gives a life back, up to 3. **Beating the boss short of it costs a life.** Grades come from supply against demand (S 3x, A 1.7x, B 1x), one step lower if a life was lost.

**Cards.** After each wall and each boss, pick 1 of 3 (11 picks a run, play is paused). Five slots, 21 cards, three levels by picking the same card again; a sixth card means a swap. Cards act from left to right, so order matters. They change what pays (coal, side walls, bat edge, dodged drops), never the controls.

**Tuning.** `.verify/checks/gridbreaker_sim.py` plays full runs in seconds with a late, slightly inaccurate bat. Aim: median run 10 to 12 minutes, median supply about twice the demand, a missed demand now and then.

## The ball matters (owner's go-ahead 2026-12-23)

- **Chain reactions**, lit only by the ball: gas burns along its row, oil burns downward, a furnace blows up its neighbours. Each link adds MULT and a higher note; seven links throw in a new ball. Walls are laid out so there is a best brick to aim at.
- **Weapons support, the ball decides.** About half as many drops, each one bigger. Weapons add MW, never MULT.
- **Bosses come apart.** Each painting is cut into moving parts. Three ball hits tear a part off: weapon drop, wider core, and a new ball when fewer than three are in play. Red shots shrink the bat if they land, or fly back at the boss when flicked.
- **The city lights up.** Each backdrop starts dark and drained; lamps, colour and water return as supply nears demand (`city.js`).
- **Check:** `.verify/checks/check_ball_matters.py` measures all of this with full bot runs.

## Six eras: wall -> challenge -> boss

| Era | History | Wall Motion & Twist | Mid-Stage Challenge | Animated Boss |
|---|---|---|---|---|
| 1. New York, 1882 | Pearl Street opens [4 Sep 1882](https://ethw.org/Milestones:Pearl_Street_Station,_1882) | 15s 1976 classic -> neon pulse | Light the Windows | Dynamo Baron (DC dynamo golem) |
| 2. Niagara, 1896 | AC reaches Buffalo [16 Nov 1896](https://www.pbs.org/tesla/ll/ll_niagara.html) | Marching rows + sine-wave ball | Ride the Wave | Boiler Sturgeon (iron-plated lake sturgeon; dried sturgeon once fired Great Lakes steamboats) |
| 3. Denmark, 1991 | First offshore wind farm ([Vindeby](https://orsted.com/en/media/news/2017/03/the-worlds-first-offshore-wind-farm-is-retiring)) | Orbiting wind ring + gusts & blades | Thread the Rings | Oil Kraken (offshore rig horror) |
| 4. Europe, Open Grid | EU wind + solar beat fossil in 2025 ([30% vs 29%](https://ember-energy.org/latest-insights/european-electricity-review-2026/)) | Breathing supergrid + ring portals | Hit the Storm Cells | Gas Hydra (3-headed pipeline serpent) |
| 5. Vietnam, 2020 | Solar boom [86 MW -> 16,500 MW](https://www.iseas.edu.sg/articles-commentaries/iseas-perspective/2021-28-vietnams-solar-power-boom-policy-implications-for-other-asean-member-states-by-thang-nam-do-and-paul-j-burke/) | Wave + rebuilding coal barges + solar split | Defuse the Chain | Smog Junk (haunted coal ship) |
| 6. Asia, Coal Belt | Asia made [82% of world coal power in 2025](https://ember-energy.org/latest-insights/global-electricity-review-2026/) | Fortress phalanx + furnace eyes | Race the Coal Train | Coal Dragon (2-phase molten finale) |

**Challenges & Frenzy.** Each era's mid-stage challenge lasts 12–15 s with a clear progress bar and three balls, zero punishment for failing, and awards **FRENZY** (all weapons firing together) on completion.

**Bosses.** Large generated sprites animated in code (breathing, patrol sway, recoil, progressive damage states), a glowing weak spot, full health bar, no cap on damage (a strong hand of cards may melt one), two telegraphed attacks each, and a slow-motion firework show on death with stage grades.

## Fireworks & 11 Drops, two kinds

**Green and round: catch it. Red and spiked: dodge it.** Same shape and colour in every era, in the guide and in the toast, and they read in greyscale. There is no third kind.

**Fireworks Engine.** Every brick break launches a pooled additive firework shell (peony, willow, ring, crackle, comet, strobe-free glitter, palm, finale) with gravity, secondary bursts, shockwave rings, and colored light thrown onto the painted backdrop. Combo rank (`SPARK -> BLAZE -> INFERNO -> SUPERNOVA -> FEVER DREAM`) scales burst size, color count, and synth pitch. Pool degrades particle count automatically before frame rate (50+ fps desktop, 30+ fps under 4x CPU throttle).

- **Clean Power Weapons (8 — catch):**
  - **Firework Rockets** (signature drop, guaranteed within first 20 s): bat launches homing firework rockets that explode on impact and scatter brick-breaking sparks.
  - **Solar**: twin laser lances from bat wings.
  - **Wind**: swirling cyclone tornado tears bricks loose and clears smog.
  - **Hydro**: luminous tidal wave climbs the field, washes oil slicks, saves balls.
  - **Nuclear**: giant blazing plasma sun + expanding radial shockwaves; smashes coal trains.
  - **Geothermal**: volcanic magma geysers erupt from the floor + arms safety vent.
  - **Interconnector**: chain lightning arcs across bricks, splits balls x3, breaks locked chains.
  - **Battery**: overcharges the next weapon into a bigger supercharged version.
- **Named Weapon Fusions:** Two active weapons fuse into a super (`THUNDER BARRAGE`, `SOLAR SALVO`, `VOLCANO SKY`, `PRISM STORM`, `TYPHOON DELUGE`, `SUPERNOVA FINALE`, or `OVERDRIVE FUSION`).
- **Grid Trouble (3 — dodge):** Brownout, Curtailment, Breaker Trip.

## Visual & Accessibility Rules

- **The look steps through game history, one step per era.** Bricks, ball, bat, drops, sparks, score bar and lettering are drawn per era in `eralook.js`: 1976 blocks (New York), 8-bit (Niagara), 16-bit (Denmark), early 3D (Europe), HD glow (Vietnam), real-time light (Asia, where the ball and blasts light the bricks). Early eras have faint scan lines. Backdrops and bosses keep their painted art.
- **Art & Readability:** One style per era, shared by its backdrop and boss (`docs/pilot/art/local/`, each backdrop in portrait and wide): New York newspaper wood engraving; Niagara Art Nouveau; Denmark Skagen sea painting; Europe modernist travel poster; Vietnam Dong Ho woodblock and lacquer; Asia Chinese ink landscape. The title is ink wash: a black coal dragon against wind, sun, water and lightning, the only colour. The weapon atlas and music stay in `docs/pilot/art/fever/`. Backdrops have parallax, subtle contrast veil, and hit-reaction glow.
- **Ball Always Easy to See:** Drawn at top gameplay depth with a crisp pure-white core and dark outer halo over every backdrop, firework, and transition.
- **Transitions:** Blocks of the new era wall up and drop away in 0.72 s (0.32 s in calm mode); the bat and the live ball stay on top.
- **Comfort & Caps:** Max 30 balls, 12 drops, and 3 full-screen flashes/s. **Calm mode** disables screen shake, slow motion, hit-stop, and flashes, and halves particles. **Mute** silences both music and synth effects.
- **Keep:** One-control bat; plain 1976 start that rips open; 6 energy-history eras; custom bitmap fonts; free local generation only; Phaser 4.3 single-file HTML <= 9 MB; every JS source <= 1000 lines.
- **Out of scope:** Accounts, leaderboards, multiplayer, shop, level editor, paid assets or APIs, renaming the game.

## Next round: tuning

- Listen to the three music tracks; the checks measured loudness only.
- Play on a real phone; the checks used emulated ones.
