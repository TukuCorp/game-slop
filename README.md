<div align="center">

# Gridbreaker

**A brick breaker about the history of electricity. It starts as plain 1976 Breakout, then the screen rips open.**

[![Play in your browser](https://img.shields.io/badge/▶_Play_in_your_browser-b3261e?style=for-the-badge)](https://tukucorp.github.io/grid-breaker/gridbreaker/)

[![Phaser 4.3](https://img.shields.io/badge/Phaser-4.3-8b5cf6)](https://phaser.io)
![Single HTML file](https://img.shields.io/badge/build-one_HTML_file-2563eb)
![Desktop and phone](https://img.shields.io/badge/plays_on-desktop_%2B_phone-16a34a)

<a href="https://tukucorp.github.io/grid-breaker/gridbreaker/"><img src="docs/media/eras.gif" width="800" alt="Gameplay from all six eras, starting as plain Breakout and ending in the Asian coal belt"></a>

<img src="docs/media/title.jpg" width="800" alt="Title screen: an ink-wash coal dragon facing wind, sun, water and lightning">

</div>

Knock out oil, gas and coal with one bat. Catch clean power to fire rockets, cyclones and tidal waves. Light up six places from New York in 1882 to today's coal belt, and beat the fossil boss waiting in each. A full run takes about 10 minutes. No install, no account.

## Six eras

The bricks, ball, bat and lettering move through game history, one step per era.

| | | |
|:---:|:---:|:---:|
| <img src="docs/media/ny-wall.jpg" alt="New York era"><br>**New York, 1882**<br>1976 blocks | <img src="docs/media/niagara-wall.jpg" alt="Niagara era"><br>**Niagara, 1896**<br>8-bit | <img src="docs/media/denmark-wall.jpg" alt="Denmark era"><br>**Denmark, 1991**<br>16-bit |
| <img src="docs/media/europe-wall.jpg" alt="Europe era"><br>**Europe, open grid**<br>Early 3D | <img src="docs/media/vietnam-wall.jpg" alt="Vietnam era"><br>**Vietnam, 2020**<br>HD glow | <img src="docs/media/asia-wall.jpg" alt="Asia era"><br>**Asia, coal belt**<br>Real-time light |

## Bosses that come apart

Three ball hits tear a part off. Flick the bat to knock red shots back.

<div align="center">
<img src="docs/media/boss.gif" width="640" alt="The Oil Kraken losing a tentacle">
</div>

| | |
|:---:|:---:|
| <img src="docs/media/niagara-boss.jpg" alt="Boiler Sturgeon boss"><br>**Boiler Sturgeon**, Niagara | <img src="docs/media/asia-boss.jpg" alt="Coal Dragon boss"><br>**Coal Dragon**, the finale |

## How it plays

- **Score like a hand of cards.** From bat to bat, hits add **MW** and bricks the ball breaks add **MULT**. The bat banks MW × MULT.
- **Meet demand.** Each era asks for a total. Reach it to win back a life. Beat the boss short of it and you lose one.
- **Build a hand.** Pick 1 of 3 cards after each wall and boss. There are 21 cards and five slots, and they act left to right.
- **Start chain reactions.** Gas burns along its row, oil burns downward, and a furnace blows up its neighbours.
- **Flick for a power shot.** Move the bat fast as the ball lands and it ploughs through four bricks.
- **Green and round: catch it. Red and spiked: dodge it.**

## Controls

| Action | Desktop | Phone |
|---|---|---|
| Move the bat | Mouse, ← → or A D | Drag |
| Move slowly | Shift | |
| Surge or reserve | Space | Tap SURGE |
| Release the reserve | R | |
| Pick a card | 1 2 3, or arrows and Enter | Tap |
| Pause | P or Esc | |
| Guide, sound, full screen | G, M, F | Tap GUIDE or AUDIO |

The title screen also has a calm mode (no shake, flashes or slow motion), high contrast and unlimited lives.

## Run it locally

The built game is one file. Clone the repo and open `games/energy-pilot/index.html`.

To change it, edit `games/energy-pilot/src/` and rebuild. You need Node.js, Python and [ffmpeg](https://ffmpeg.org).

```bash
git clone https://github.com/TukuCorp/grid-breaker.git
cd grid-breaker
npm install
pip install pillow playwright
playwright install chromium
python games/energy-pilot/build.py       # writes games/energy-pilot/index.html
python games/energy-pilot/test_game.py   # plays it in a real browser
```

## What's in the repo

| Path | Contents |
|---|---|
| [`games/energy-pilot/`](games/energy-pilot) | Game source, build script and tests |
| [`design/game-brief.md`](design/game-brief.md) | One-page design: rules, eras, bosses, scoring |
| [`docs/gridbreaker/`](docs/gridbreaker) | The live build |
| [`docs/pilot/`](docs/pilot) | Art, and [the story of how it was made](https://tukucorp.github.io/grid-breaker/pilot/first-game-workflow.html) |
| [`docs/media/`](docs/media) | Pictures on this page, and the scripts that record them |
| [`docs/guides/`](docs/guides), [`docs/game-skills-and-tools.md`](docs/game-skills-and-tools.md) | Notes on making games with AI agents |
| `.claude/`, `.agents/`, `.opencode/` | 43 game-making skills for coding agents, listed in [`AGENTS.md`](AGENTS.md) |
| [`studio/`](studio) | A copy of [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios), with its own licence |

## Contributing

Found a bug or have an idea? [Open an issue](https://github.com/TukuCorp/grid-breaker/issues) and say which browser or phone you used.

## Credits

Built with [Phaser](https://phaser.io). The code was written with AI coding agents, and the art and music were made with AI generators.
