# game-slop

Small games, playable prototypes, and game-dev agent workflows, split out from `motion-bits`.

## What's here

| Path | Contents |
|---|---|
| `studio/` | [Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) v1.3.0 template (49 agents, 75 skills, engine/genre references, hooks, and workflow docs). Open Claude Code in `studio/` to use its own `CLAUDE.md` and `.claude/` config. |
| `.claude/skills/`, `.opencode/skills/`, `.agents/skills/` | **43 game skills** synced across all 3 harnesses: 33 official Phaser 4.3 skills (`phaser4-core`, `world3d`, `graphics-and-shapes`, …), `papercraft`, `pixelcore`, `unreal-5-9`, `native-platform-porting`, and 6 `Game-Decompilation-Skill-For-Claude` skills. |
| `.mcp.json` | Project MCP config wired to `phaser-docs` (`https://phaser.io/oss/docs/mcp`). |
| `docs/guides/` | Extracted guides: [Creator workflows (Oct–Dec 2026)](docs/guides/creator-workflows-oct-dec-2026.md), [Nano Banana 3 game stack](docs/guides/nano-banana-3-game-stack.md), [Phaser 4.3 "Arrakis"](docs/guides/phaser-4-3-arrakis.md), [Papercraft + Three.js + fal](docs/guides/papercraft-threejs-fal.md), [HetcoGames — The AI Smell of Good UI](docs/guides/hetco-ai-smell-good-ui.md). |
| `docs/pilot/first-game-workflow.html` | How Gridbreaker, the energy brick breaker in `games/energy-pilot/`, was made, with its art, stages and weapons ([play it](https://tukucorp.github.io/game-slop/gridbreaker/)); brief in `design/game-brief.md` ([private artifact](https://claude.ai/artifact/Synw28bqoCsHDVdL5o98QL)). |
| `docs/pilot/fever-dream-run/` | Brief, plan, checks and fix rounds behind the current Gridbreaker build. |
| `docs/archive/` | Superseded Gridbreaker plans, briefs and lane notes (13 to 17 December 2026). |
| `docs/game-skills-and-tools.md` | Full catalog of game-related GitHub stars and X bookmarks. |
| `AGENTS.md` / `CLAUDE.md` | Shared entry point so Claude Code, OpenCode, and Antigravity (`agy`) all discover every skill, MCP, guide, and tool. |
| `package.json` | Local `phaser` `4.3.0` installation for HTML5 game prototypes. |
