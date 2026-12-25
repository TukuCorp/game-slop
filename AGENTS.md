# grid-breaker

Small games, playable prototypes, and game-dev agent workflows, split out from `motion-bits`.

## Installed Skills (43 synced across `.claude/skills`, `.opencode/skills`, `.agents/skills`)
- **Phaser 4.3 Official Skills (33):** `phaser4-core` (start here), `v3-to-v4-migration`, `v4-new-features`, `world3d`, `graphics-and-shapes`, `physics-arcade`, `physics-matter`, `sprites-and-images`, `animations`, `tweens`, `tilemaps`, `audio-and-sound`, `lighting`, `filters-and-postfx`, `cameras`, `scenes`, `input-keyboard-mouse-touch`, and 16 more (synced from `node_modules/phaser/skills/`).
- **2D / 3D Visual Game Skills (2):**
  - `papercraft` — handcrafted pop-up book / three.js diorama games and interactive scenes.
  - `pixelcore` — lit, layered pixel-art games and animations on a bundled zero-dependency WebGL2 engine.
- **Engine & Porting Skills (2):**
  - `unreal-5-9` — building and shipping games in Unreal Engine 5.9 Preview via the built-in Unreal MCP server (`http://127.0.0.1:8000/mcp`).
  - `native-platform-porting` — native source-level porting of console/legacy games without emulation.
- **Matching Decompilation Skills (6)** (`Game-Decompilation-Skill-For-Claude`):
  - `matcher`, `wall-identifier`, `helper-recovery`, `permute`, `decomp-code-rules`, `orchestrator`.

## MCP Servers (`.mcp.json`)
- **`phaser-docs`**: `https://phaser.io/oss/docs/mcp` (HTTP JSON-RPC; official Phaser 4.3 documentation search).

## Full Game Studio Template
- `studio/` — **Claude-Code-Game-Studios** v1.3.0 (49 agents, 75 workflow skills, engine/genre references, hooks, and studio tests).
- Open Claude Code directly in `studio/` when running a full studio workflow (`/prototype` or `/start`); its own `CLAUDE.md` and `.claude/` config apply there.

## Installed Frameworks & Guides
- **Phaser**: `4.3.0` installed via npm (`package.json`).
- **Guides (`docs/guides/`)**:
  - `docs/guides/creator-workflows-oct-dec-2026.md` — synthesized GitHub/X/YouTube game-making workflows (Oct–Dec 2026) for xikhar, fofr, Donchitos, Kevin Ngo, Nader Dabit, Phaser 4.3, and chongdashu.
  - `docs/guides/photonstorm-dimillian-reference.md` — `photonstorm` (`scanline`, `grip`, X insights) and Thomas Ricouard / `Dimillian` (`Skills`, `Evergrow`, `PokeSwift`, `verdite1`, X insights).
  - `docs/guides/nano-banana-3-game-stack.md` — AI game stack, Nano Banana 3 transparent RGBA sprite sheets (`gemini-nano-banana-3`), and image-first 3D/arena workflows.
  - `docs/guides/phaser-4-3-arrakis.md` — Phaser 4.3 World3D, SDF shapes, docs MCP, and 33 official skills.
  - `docs/guides/papercraft-threejs-fal.md` — Paper Odyssey (`three.js` + `papercraft` + `fal`) workflow.
  - `docs/guides/hetco-ai-smell-good-ui.md` — HetcoGames (Simon Johnson) essay series on the AI monoculture in game UI: logo test, one-page rulebook, identity-vs-utility, and 10 exercises; author GitHub has no public repos/skills, Music Lab engine is evaluation-only (commercial licence required to ship).
- **Catalog**: `docs/game-skills-and-tools.md` — full inventory from GitHub `tukumalu` star lists and X `@tukumalu91` bookmarks.

## Current game
- **Gridbreaker** (`games/energy-pilot/`): the fever-dream build of 2026-12-18 is the base for all further work. Brief: `design/game-brief.md`. Desktop windows open in landscape, phones in portrait; `?layout=portrait|landscape` forces one, and horizontal positions come from `GB.GEO` (CX, fx, ox), never fixed numbers. Since 2026-12-22 the look steps through game history per era (`eralook.js`), and volleys score MW x MULT with cards (`scoring.js`, `cards.js`); tune pacing with `.verify/checks/gridbreaker_sim.py`. `build.py` writes both `games/energy-pilot/index.html` (one file, opens without a server, tested by checks) and `docs/gridbreaker/` (the live page in pieces — `index.html`, `phaser.js`, `game.js`, `art/` — which loads the title first and the rest behind it and needs a web server; never edit either by hand); measure with `.verify/checks/bench_gridbreaker.py` and compare two builds with `.verify/checks/check_same_look.py`. How it was made: `docs/pilot/first-game-workflow.html`, with the run records in `docs/pilot/fever-dream-run/`.
- `docs/archive/` holds superseded plans and briefs. Do not build from them.

## Default Prototype Workflow
1. Write a 1-page `design/game-brief.md` with Keep / Avoid / Out-of-scope lines (Donchitos v1.3 pattern).
2. Lock a visual style-key or reference image before generating assets (xikhar / Kevin Ngo pattern). Generate sprites, atlases, backgrounds and music with the global `/banana` skill.
3. Build a playable browser prototype (Phaser 4.3, `papercraft`, or `pixelcore`). Give one strong builder every source file, and write in the plan that the list is the floor.
4. Have a different agent check it: a bot that plays the whole game with no test calls (`.verify/checks/gridbreaker_run.py` is the pattern), then screenshots of every stage. Passing tests alone missed a game that ended in 47 seconds.

## Rules
- Free/local first; ask before any paid API or account spend.
- Keep code files at 1000 lines or fewer.
- Verify playable builds with a runnable check or screenshot (`shot.py` for browser games) before calling done.
