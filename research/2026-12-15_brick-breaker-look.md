> The look in this brief was replaced on 2026-12-18 by the painted fever-dream look. See `design/game-brief.md`.

# Research Brief: what brick breakers look like, and why ours looked like AI slop

**Date:** 2026-12-15
**Modes run:** domain, codebase
**Depth:** deep
**Invocation context:** "research the history and visual progression of arkanoid/brickbreaker games versus our current assets and design/layout as its looking like ai slop to me, some reverse engineer effort of dx ball for ref"
**Route:** 23 gameplay screenshots measured by script, DX-Ball 1.07 decompiled source read by hand, two Deep Research reports (Gemini, NotebookLM) used only as leads

---

## Synthesis

The old mock-ups did not look like brick breakers. Fifteen real games from 1976 to 2022 have a median of 14 brick columns, 18% empty space between bricks, and strongly coloured bricks (183 on a 0-255 scale). Our six had 8 columns, 38% empty space, and colour between 2 and 140. The wall, which is the picture in this genre, was the weakest thing on our screen.

Busy scenery alone was not the fault. Our open-field detail (0.4 to 9.4) sits inside the range of the real games (0.1 to 45). The difference is the kind of detail: the old games repeat a small tile or use black, and they put scenery outside the frame. We put a painted poster behind the bricks.

The drops were the second fault. DX-Ball draws all 19 bonuses from one sprite set at one size and allows one on screen. Ours were up to eight separately generated stickers per screen, each with its own angle, light and outline.

So the fix is structural, not a better prompt: lock the grid, the frame and the capsule size, let each era change only its materials, and use image generation for scenery strips and surfaces.

## Domain: how the genre looked, 1976 to 2025

### Discovery
- [Breakout, 1976](https://gamesdb.launchbox-app.com/games/images/34481-breakout): black screen, eight rows, 14 columns. The monitor is black and white; the colour comes from [strips of tinted cellophane stuck on the glass](https://en.wikipedia.org/wiki/Breakout_(video_game)).
- [Arkanoid, 1986](https://en.wikipedia.org/wiki/File:Arkanoid.png): 13 columns of 15x7 px bricks with a 1 px seam, a pipe frame, a small repeating tile, and a hard shadow under the wall.
- [Arkanoid: Doh It Again, 1997](https://gamesdb.launchbox-app.com/games/images/1518-arkanoid-doh-it-again): the field keeps its tile, and the scenery moves outside the frame.
- [DX-Ball, 1996](https://en.wikipedia.org/wiki/DX-Ball), freeware by Michael P. Welch, based on the Amiga series MegaBall: 20 columns, bevelled bricks touching each other, black field, chrome side walls.
- [Arkanoid DS, 2007](https://gamesdb.launchbox-app.com/games/images/6282-arkanoid-ds) and [Shatter, 2009](https://en.wikipedia.org/wiki/Shatter_(video_game)): HD-era light and soft colour, still with a drawn frame.
- [Wizorb, 2011](https://tributegames.com/presskit/sheet.php?p=Wizorb): each wall draws a subject, and the scenery is the frame.
- [Holedown, 2018](https://holedown.com/) and [BALL x PIT, 2025](https://store.playstation.com/en-us/concept/10016190/): hit numbers on the pieces, and bricks with a visible front face.

### Verification
All 23 screenshots come from a page that names the game and version, and I looked at each one. The grid numbers come from `research/measure_look.py`, which prints the table below. Eight images are left out of the averages because they have no regular grid or use a tilted camera. Several images are single screenshots of games with many levels, so column counts are facts about that version's grid, while colour and field detail are facts about that one screen.

The two Deep Research reports were not reliable on measurements. Gemini's gives Arkanoid 11 columns; the arcade screenshot has 13. NotebookLM's gives DX-Ball 15; the source code says 20. Nothing here rests on them.

### Comparison

| | Columns | Empty space in wall | Field detail | Brick colour |
|---|---|---|---|---|
| Real games, median of 15 | 14 | 18% | 2.1 | 183 |
| Our old New York | 8 | 38% | 0.4 | 2 |
| Our old Niagara | 8 | 38% | 3.6 | 50 |
| Our old Denmark | 8 | 38% | 5.2 | 84 |
| Our old Europe | 8 | 38% | 0.7 | 140 |
| Our old Vietnam | 8 | 38% | 9.4 | 71 |
| Our old Asia | 8 | 38% | 5.8 | 48 |

### Synthesis
Five things held for 50 years and were missing from our screens:
1. A dense wall with hairline seams, where the pattern of bricks is the level's picture.
2. A drawn frame on at least the two sides.
3. A quiet field: black, flat, or one small repeated tile.
4. One small capsule shape for every drop.
5. Chunky digits in a strip outside the field.

What changed is the material: flat colour, then hard shadow, then colour ramps, then bevels, then light, then depth. That sequence gives our six eras real differences without a new art style each time.

### Confidence
High on grid, frame and field, which are measured. Medium on colour and detail, which depend on the one screen captured per game.

## Codebase: DX-Ball 1.07, read from the decompiled source

### Discovery
[N0zoM1z0/dx-ball](https://github.com/N0zoM1z0/dx-ball) at commit `d58af82`, MIT licence for the code. The original art is not included, and we copied none.

### Verification
I read the source and did not build or run it. The 1996 screenshot agrees with it: the 30x15 pitch and 20 columns measured in the image are the numbers in the code.

### Comparison

| | DX-Ball | Our old mock-ups |
|---|---|---|
| Grid | [20 x 20 cells](https://github.com/N0zoM1z0/dx-ball/blob/d58af823627219c141c60b8f328acb01960e0ad8/src/state_types.h#L14-L15) | 8 x 6 |
| Brick step | [30 x 15 px, no gap](https://github.com/N0zoM1z0/dx-ball/blob/d58af823627219c141c60b8f328acb01960e0ad8/src/boards.c#L119-L126) on a 640 x 480 screen | 129 x 80 px step for a 115 x 56 brick |
| Backdrop | [one picture loaded for the whole game](https://github.com/N0zoM1z0/dx-ball/blob/d58af823627219c141c60b8f328acb01960e0ad8/src/runtime.cpp#L162) | a new poster per level |
| Drops on screen | [a new one only when none is falling](https://github.com/N0zoM1z0/dx-ball/blob/d58af823627219c141c60b8f328acb01960e0ad8/src/bonuses.cpp#L166) | up to 8, enemies included |

### Synthesis
Take the proportions: cells touching, a 2:1 brick, one capsule size. Do not take the boards, sprites or names. Our game keeps its own limit of 12 drops in play, because splitting balls is part of its design.

### Confidence
High: read directly from source and matched against a screenshot.

## Sources
- [Breakout, Wikipedia](https://en.wikipedia.org/wiki/Breakout_(video_game)) - secondary; cellophane strips and row layout
- [DX-Ball, Wikipedia](https://en.wikipedia.org/wiki/DX-Ball) - secondary; author, year, MegaBall origin
- [N0zoM1z0/dx-ball](https://github.com/N0zoM1z0/dx-ball) - primary; decompiled source of version 1.07
- [Breakout, 1976](https://gamesdb.launchbox-app.com/games/images/34481-breakout) - gameplay screenshot
- [Super Breakout, 1978](https://gamesdb.launchbox-app.com/games/images/39240-super-breakout) - gameplay screenshot
- [Arkanoid, 1986](https://en.wikipedia.org/wiki/File:Arkanoid.png) - gameplay screenshot
- [Arkanoid (NES), 1986](https://www.vgmpf.com/Wiki/index.php/Arkanoid_(NES)) - gameplay screenshot
- [Arkanoid: Revenge of Doh, 1987](https://en.wikipedia.org/wiki/File:Arkanoid_RoD.png) - gameplay screenshot
- [Krakout, 1987](https://spectrumcomputing.co.uk/index.php?cat=96&id=2768) - gameplay screenshot
- [Batty, 1987](https://spectrumcomputing.co.uk/entry/472/ZX-Spectrum/Batty) - gameplay screenshot
- [Alleyway, 1989](https://en.wikipedia.org/wiki/File:Alleyway.png) - gameplay screenshot
- [Thunder & Lightning, 1990](https://gamesdb.launchbox-app.com/games/images/2033-thunder-lightning) - gameplay screenshot
- [Arkanoid: Doh It Again, 1997](https://gamesdb.launchbox-app.com/games/images/1518-arkanoid-doh-it-again) - gameplay screenshot
- [DX-Ball, 1996](https://www.myabandonware.com/game/dx-ball-bf0) - gameplay screenshot
- [DX-Ball 2, 1998](https://web.archive.org/web/20021207124225/http://www.longbowdigitalarts.com/dxball2.html) - gameplay screenshot
- [Jardinains!, 2002](https://archive.org/details/Jardinains1) - gameplay screenshot
- [Ricochet Xtreme, 2001](https://wiki.ricochetuniverse.com/wiki/Ricochet_Xtreme) - gameplay screenshot
- [BreakQuest, 2004](https://archive.org/details/BreakQuestDemo) - gameplay screenshot
- [Arkanoid DS, 2007](https://gamesdb.launchbox-app.com/games/images/6282-arkanoid-ds) - gameplay screenshot
- [Nervous Brickdown, 2007](https://www.thepixelempire.net/nervous-brickdown-ds-review.html) - gameplay screenshot
- [Shatter, 2009](https://en.wikipedia.org/wiki/Shatter_(video_game)) - gameplay screenshot
- [Wizorb, 2011](https://tributegames.com/presskit/sheet.php?p=Wizorb) - gameplay screenshot
- [Holedown, 2018](https://holedown.com/) - gameplay screenshot
- [Breakout: Recharged, 2022](https://store.playstation.com/en-us/concept/10004181/) - gameplay screenshot
- [Breakout Beyond, 2025](https://store.playstation.com/en-us/concept/10013739/) - gameplay screenshot
- [BALL x PIT, 2025](https://store.playstation.com/en-us/concept/10016190/) - gameplay screenshot
