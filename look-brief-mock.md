# Lane look-mock: seven mid-play mock-ups

Goal: one 1080x1920 picture of each level mid-play, plus the moment New York tears open, ready for the owner's phone review.
Why: the owner approves the look from these before any game code is written. All era art is approved.
Another lane, look-viet, is remaking Vietnam's sprites and editing `design/game-brief.md`. Do not touch that file, `_era/` or `_look/art/`.

## Read first
- `look-rules.md`: exact sizes, brightness order, what changes per era. Follow it. Its colour notes for drops are superseded by the sheets.
- `_look/scenes.json`: 7 scenes (ny, niagara, denmark, europe, vietnam, asia, tear) with positions on a 1080x1920 board.
- `_look/review_pages.py`: import `BG` and `sprites(era)` from it. It maps sheet cells to names. interconnector = pylon, negative prices = coin, polarity = magnet, brownout = bulb, curtailment = valve, breaker = switch, gas price = flame.
- `_look/review/*.png`: the approved look.

## Build `_look/mockups.py` (Python with Pillow, under 400 lines), writing `_look/mock/1-newyork.png` to `6-asia.png` and `7-tear.png`
1. Background, then bricks, enemies, drops, ball with trail, bat, and score, lives and clean share. No generated images: compose from the sheets and draw the rest.
2. Bricks match the era: 1-bit dither, 8-bit tiles, 16-bit bevel, 90s cel with thick ink, anime cel with gloss, ink brush. Oil, gas and coal must differ by shape or pattern, not only colour.
3. Fix A, approved: coal, train, smog, slick and any other dark sprite gets a thin light outline made from its alpha, only as wide as needed. In pixel eras use hard square pixels.
4. Fix B, approved: darken and soften Niagara's background a little behind the play area so the bricks, ball and drops stand out. Do not redraw it.
5. Vietnam: use `_look/art/vietnam-<clean|fossil|trouble>-2.png` where it exists, else the old sheet. Build with the old ones first. When `_look/viet-done.txt` appears, look at the new sheets, render again and use them. Wait up to 60 minutes for it.
6. `7-tear.png`: 1-bit New York rips open mid-rally along a jagged diagonal into full-colour 8-bit Niagara. Ball and bat stay whole and in place across the rip.
7. Show each scene's twist (sine path, gust lines, portals, light beams, dragon boss) so it is readable but dimmer than the ball.

## Avoid
Goofy faces, the same dark neon look in every level, translucent rounded cards, one accent colour everywhere, menus, game code. Keep text to the score, lives and clean share.

## Check, by looking at the pictures yourself
- Open every mock-up at full size. Fix overlaps, cut-off sprites, stretched art and unreadable text.
- Shrink each to 120 px wide, view it enlarged 4x with nearest neighbour, and find the ball, the bat and every drop. If one is lost, fix it and repeat, at most 3 rounds.
- Save one sheet, `_look/mock/0-all-seven.png`, with all seven side by side and the true 120 px versions below.
- Write `look-mock.md`: per scene, ball, bat and each drop found at 120 px (yes or no), and anything still weak. Be honest; do not claim a pass you did not see.

## Upload, once, after the checks and after the Vietnam step
`python -X utf8 C:/Users/tukum/.claude/skills/banana/scripts/banana.py review _look/mock/0-all-seven.png _look/mock/1-newyork.png _look/mock/2-niagara.png _look/mock/3-denmark.png _look/mock/4-europe.png _look/mock/5-vietnam.png _look/mock/6-asia.png _look/mock/7-tear.png --album "game-slop era review"`
It is the owner's private album. Upload only these 8 files. Never share the album. Give the command 20 minutes. If it stops with exit 2, report it and do not retry.

## Hard rules
No paid tools. Never kill banana.py or other processes. Do not commit, push, delete or edit files you did not create.

## Last action
`hc send t1rj "look-mock finished: <n> mock-ups, album numbers <a-b>, lost at 120 px: <none or list>"`
