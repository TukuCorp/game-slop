# Gridbreaker look rules

Board 1080x1920, tall 9:16. Background art and sprite drawing change by era; play pieces, HUD positions and the single control never change.

## What never changes

- Bat: 230x36 at y 1590, the only control in every era. Phone: thumb drag above the finger. Desktop: mouse or arrow keys.
- Thumb zone: open and empty from y 1680 to 1920 (240 px). The bat sits above it, so a dragging thumb never covers the bat, ball or a falling drop.
- Ball: 40 px with a pure white core, drawn on top of everything. One ball in New York; extra balls only from era twists and drops, at most 30 balls in play.
- Score position: top-left, left edge x 32, baseline y 64, above the brick band that starts at y 260.
- Clean-share meter: top-centre bar from x 290 to 790 at y 36 to 60, filling 0 to 100 percent as bricks break; one bar for the whole run.
- Lives: 3 icons at top-right, right edge x 1048, baseline y 64. Lose one when the last ball drops or on a Breaker trip; 0 lives is Blackout.
- Wall: merit order in every era, coal on top (3 hits, leaks smog), then gas (1 hit, blasts neighbours), then oil at the bottom (1 hit, drops a slick). Bricks are 115x56 hit boxes between y 260 and 820.
- Chaos caps: at most 12 drops falling, at most 3 flashes per second, Calm mode always available. The mid-rally screen tear (era milestone, or 45 s cap in New York) never pauses play.
- Drops: 110 px, slow falling, same silhouette in all 6 eras; only drawing style and colours change. No faces on any drop.
  - solar: rayed sun
  - wind: three-blade turbine on a mast
  - hydro: cresting wave
  - nuclear: atom with orbital rings
  - geothermal: cracked rock venting steam
  - battery: upright tilted cell with a bolt mark
  - interconnector: lattice pylon with two arcs
  - fusion: plasma star inside a tokamak ring
  - brownout: half-dark dying light bulb
  - curtailment: closed valve hand-wheel crossed by a bar
  - breaker (breaker trip): open knife switch with a spark
  - gasprice (gas price shock): tall flame above a burner ring
  - negative (negative prices): thick coin with a bold down arrow
  - polarity (polarity flip): horseshoe magnet, poles up, two field arcs

## What changes

Only the rows below change: art era, sprite style, palette, drawn brick shape and Web Audio sound.

| Art era | Sprite style | Palette (4 hex) | Brick shape | Sound (Web Audio) |
|---|---|---|---|---|
| 1 New York 1882, 0 to 20 percent, 1-bit black-and-white pixel | 1-bit silhouettes, Bayer dither, no outline | #050505, #F4F7F3, #050505, #F4F7F3 (black and white dither only) | plain slab with stepped notch corners; rectangle hit box 115x56 | Square-wave blips and relay clicks only |
| 2 Niagara 1896, 20 to 38 percent, 8-bit NES pixel | 8-bit chunky pixels, black outline, no gradients | #0B2838, #8B5CF6, #FFD23F, #F8F4E3 | chunky block with pixel-stair corners; rectangle hit box 115x56 | Chiptune arpeggio with dry zap crackle |
| 3 Denmark 1991, 38 to 56 percent, 16-bit SNES pixel | 16-bit pixels, one-pixel outline, banded shading | #154380, #F97316, #FFFFFF, #7DD3FC | block with slanted chamfered top corners; rectangle hit box 115x56 | Warm synth pads with soft chime pings |
| 4 Europe open grid, 56 to 74 percent, 1990s cel cartoon | Cel cartoon, thick even ink, one hard shadow, no glow | #2E6CB5, #3FA34D, #FFC93C, #C44133 | rounded-end bar with thick ink outline; rectangle hit box 115x56 | Bright cartoon boings and spring twangs |
| 5 Vietnam 2020, 74 to 90 percent, modern anime cel | Anime cel, thin tapered ink, two shadow tones | #7F1D1D, #F59E0B, #111827, #10B981 | tapered lacquer tile with pointed ends; rectangle hit box 115x56 | Pizzicato plucks and lacquered bell tones |
| 6 Asia coal belt, 90 to 100 percent, dark ink-wash dragon boss | Ink-wash brush contours, splatter, one hot accent | #090B0E, #DC2626, #E8A020, #10B981 | rough torn-edge slab with brush corners; rectangle hit box 115x56 | Low drum thuds and breathy brush swishes |

Drawn brick decoration changes; the 115x56 rectangle hit box, merit order and hit counts never change. The only creature in any era is the coal and smog dragon; it is the Asia background boss, so Asia has no separate smog head enemy.

## Order of brightness

1. Ball brightest: its pure white core is the highest-value shape on screen in every era, trail behind it, never tinted to match the background.
2. Bat and drops next: the bat is the brightest bar shape, and falling drops are the brightest filled shapes; trouble drops stay coloured and readable but never whiter than the ball.
3. Enemies and bricks below the drops: hazards and the fossil wall read clearly but sit at a lower value than the ball, bat and drops above them.
4. Background last: the middle band behind play is the simplest and darkest area, with detail kept to the top and bottom fifths.

Rim rule for ball, bat and drops over each background:

- Over a dark background, put a light rim (white or cream) on ball, bat and drops.
- Over a light or daylight background, put a dark rim (black or ink) on ball, bat and drops.
- Rim width on the 1080-wide board: about 6 px on drops and bat, 4 px on the ball. The rim tone follows the middle play band behind the piece; never match the rim to that background.
- New York (black middle): light rim on ball, bat and drops.
- Niagara (dark teal middle): light rim on ball, bat and drops.
- Denmark (cobalt sea, white crests): dark rim on ball, bat and drops.
- Europe (medium-deep blue sky, daylight): dark rim on ball, bat and drops.
- Vietnam (dark valley-shadow middle): light rim on ball, bat and drops.
- Asia (charcoal middle): light rim on ball, bat and drops.

The ball fill stays pure white under either rim; the rim is only the outline that separates it, the bat and every drop from the picture behind them at 40 px.
