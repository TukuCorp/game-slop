# Era art: six-game-art-history backgrounds for the six energy levels

Level backgrounds for *clean power vs fossil wall*. One rule holds the set together: the
controls never change, but the picture on screen grows up with the industry it pictures.
Level 1 draws the first coal-fired block like a machine that only knows black and white.
Level 6 is a boss fight. Read in order, the six backgrounds are a short history of how games
learned to draw, and of how power learned to stop burning things.

Each background is a tall 9:16 full-bleed image from Nano Banana 3 (free). Game pieces are
never in the picture: the ball, bat, bricks and drops are drawn live on top and must stay the
brightest things on screen. So every prompt keeps the middle band simple and darker than the
edges, and every era gets one high-value accent colour for lit windows, lamps and beams.

## Progression table

| # | Level (energy) | Game-art era | Palette | Middle playband |
|---|---|---|---|---|
| 1 | New York, 1882: Pearl Street opens | 1-bit monochrome pixel art, early CRT arcade | pure black `#050505`, phosphor white `#F4F7F3` | dithered night sky and shadowed brick; the whole frame is already near-black, so a white ball reads instantly |
| 2 | Niagara, 1896: AC reaches Buffalo | 8-bit NES / Famicom pixel art | deep teal `#0B2838`, electric violet `#8B5CF6`, bright gold `#FFD23F`, cream foam `#F8F4E3` | darker water sheet below the falls; lightning stays in the top third |
| 3 | Denmark, 1991: Vindeby's 11 turbines | 16-bit SNES / Amiga pixel art, layered parallax | cobalt sea `#154380`, warm orange sun `#F97316`, crisp white `#FFFFFF`, seafoam `#7DD3FC` | open cobalt sea between far wave planes and near crests; gusts are thin streaks, not blocks |
| 4 | Europe, open grid: clean beats fossil | 1990s bold cel-shaded cartoon / arcade graphic | cyan `#06B6D4`, magenta `#EC4899`, acid yellow `#FACC15`, deep indigo `#1E1B4B` | dark indigo map centre with faint grid; borders and portals pushed to the rim |
| 5 | Vietnam, 2020: the solar boom | modern stylized anime / bold cel-art, Vietnamese lacquer gold and crimson | deep lacquer red `#7F1D1D`, burnished gold `#F59E0B`, dark ink `#111827`, jade `#10B981` | dark water and valley shadow; sun and beams live above it |
| 6 | Asia, coal belt: retire the last plant | dark ink-wash / neo-arcade boss battle | obsidian `#090B0E`, furnace vermilion `#DC2626`, molten amber `#F59E0B`, clean jade `#10B981` | smoke-veiled dark band under the dragon; clean city stays a small bright strip at the floor |

## Why this order

- **The art era carries the story.** 1882 is one lamp in a black city, so the picture is one
  bit: light exists or it doesn't. 1896 is brute force arriving, so chunky 8-bit blocks and
  lightning made of pixels fit. 1991 is the first offshore wind farm and the first machine
  that could hold a dozen scrolling layers, so 16-bit parallax. 1994-6 is a connected
  continent so a cel-shaded arcade map, seen from above. 2020 is a country that built a
  solar industry in two years, so sharp anime cel-art with lacquer gold. 2026 is the last
  coal wall, so a boss backdrop with a dragon.
- **The wall goes from abstract to personal.** A monochrome rooftop, then a temple-sized
  dynamo, then giants, then a map, then a landscape, then a creature that owns the frame.
  The player's enemy is a brick wall in every level; the picture climbs from a diagram to a
  face.
- **Nothing is reused.** No two levels share a medium, a palette family or a camera. The
  brief forbids the same dark neon look in every level; here no two are even the same art
  history.
- **The level change is the reward.** Level 1 to 2 is the screen tearing open mid-rally:
  black and white snapping into full 8-bit colour is the loudest possible version of that.

## Palette and contrast notes

- Each background keeps a single bright accent family in the top and bottom thirds and
  leaves the middle third low-saturation and low-value. That leaves a clean dark lane for the
  ball (white core, warm trail), the bat (white or cream) and the drops (their own bright
  colours, differentiated by shape as well as hue: sun, turbine, wave, atom, geyser, battery,
  pylon, ring).
- Levels 1 and 6 are already dark; there the contrast comes from the accent, not from a dark
  band, so the middle stays *empty* rather than merely dark. Level 1 has almost no mid-grey:
  black and white only, so any third colour added later is instantly legible as a game piece.
- Levels 3 and 4 are the two brightest scenes. Their playbands are open water and open map,
  both flat, so bricks at the top and drops falling through stay readable.
- Colour is deliberately warm-shifting across the run: phosphor white, gold, orange, acid
  yellow, burnished gold, ember. The ending is the only scene where the warm glow is the
  villain's.

## Generating

Each level is one prompt file, run free, one image per level:

```
python banana.py image --prompt @_era/prompts/ny.txt --size 1080x1920
python banana.py image --prompt @_era/prompts/niagara.txt --size 1080x1920
python banana.py image --prompt @_era/prompts/denmark.txt --size 1080x1920
python banana.py image --prompt @_era/prompts/europe.txt --size 1080x1920
python banana.py image --prompt @_era/prompts/vietnam.txt --size 1080x1920
python banana.py image --prompt @_era/prompts/asia.txt --size 1080x1920
```

Sprite sheets for bricks, drops and enemies are a separate brief (`era-sprites`); these six
files describe backgrounds only. No prompt here mentions a bat, a ball, bricks or a score.
