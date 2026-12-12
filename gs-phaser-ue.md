# gs-phaser-ue — Game-Making Setup & Workflows (Oct–Dec 2026)

- **Lane:** `gs-phaser-ue` — Richard Davey / Phaser (`@photonstorm`, `phaserjs`) and chongdashu (Unreal 5.9 MCP skill)
- **Window searched:** 12 Oct 2026 – 12 Dec 2026
- **Evidence labels:** `VERIFIED` = primary source fetched directly (URL + date given) · `CLAIMED` = creator's own post/README/news claim, not independently re-tested here · `PARTIAL` = primary source exists but counts/dates/details conflict or drift · `NOT FOUND` = searched, no in-window primary source found · `UNVERIFIED` = secondary mention only
- **Methods:** `gh` CLI / GitHub API, `phaser.io` news + download pages, X status pages, YouTube metadata (`yt-dlp` / oEmbed), live probe of the Docs MCP endpoint. No paid APIs used.

## Summary

| Creator | Channels Found | Key Game Tools / Repos | Core Workflow | Date Range (in-window evidence) |
|---|---|---|---|---|
| **Richard Davey / Phaser** (`@photonstorm`, `github.com/phaserjs`, `github.com/photonstorm`) | GitHub — `VERIFIED`; X `@photonstorm` — `VERIFIED`; YouTube org channel `@PhaserYouTube` ("Phaser \| Game Creation for Everyone") — `VERIFIED`; personal Davey YouTube tutorials in window — `NOT FOUND` | `phaserjs/phaser` v4.3.0 "Arrakis"; `phaserjs/skills` (33 skills); Docs MCP `https://phaser.io/oss/docs/mcp`; Phaser Game Agent MCP `https://mcp.phaser.io/agent/mcp` (separate, see below); Phaser Editor MCP (pre-window) | Install Phaser 4.3 from npm/CDN → install 33 skills (`npx skills add phaser.io`) → connect Docs MCP → agent writes idiomatic v4 code using World3D / SDF shapes → verify against 2,760+ live examples | GitHub/X/news: 2026-12-07 → 2026-12-12; YouTube org: 2026-10-16 → 2026-12-10 |
| **chongdashu / Chong-U** (`github.com/chongdashu`, X `@chongdashu`, YouTube `@AIOriented`) | GitHub — `VERIFIED`; X `@chongdashu` — `VERIFIED`; YouTube `@AIOriented` ("Chong-U — AI Oriented Dev") — `VERIFIED` | `chongdashu/unreal-5.9-skill` v3.4.0 (UE 5.9 Preview built-in `ModelContextProtocol` plugin); earlier `chongdashu/unreal-mcp` (2025, pre-window); devlog/landing repos for the four games built with the skill | UE 5.9 Preview + built-in Unreal MCP (`http://127.0.0.1:8000/mcp`) → agent drives editor via meta-tools + `execute_python` → game made drivable (cvar twins, simulated keys/pads/touch, probes, soaks) → packaged + screenshot/log-verified on Mac/Windows/iPhone/web | 2026-10-13 → 2026-12-11 (skill commits 2026-11-12 → 2026-12-10) |

---

## 1. Richard Davey / Phaser

### Setup & Tools

#### Phaser 4.3.0 "Arrakis" — `VERIFIED` (existence/release date), `CLAIMED` (measured perf numbers)

- Release: **Phaser v4.3.0, 10 December 2026**, tag `v4.3.0` — https://github.com/phaserjs/phaser/releases/tag/v4.3.0 (`published_at` 2026-12-10T16:03:13Z via GitHub API).
- Announcement post: https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released dated **December 10, 2026**.
- X announcement: https://x.com/photonstorm/status/2131093444994998551, **6:27 PM · Dec 10, 2026** (fetched page shows the timestamp; snowflake decodes to 2026-12-10T18:27Z).
- Counts (release post + X, consistent): **32 new features, 34 changes, 175 bug fixes**; "every open GitHub issue closed" at release.

Install (VERIFIED, https://phaser.io/download fetched 2026-12-12):

```bash
npm install phaser          # ^4.3.0 is already in game-slop/package.json
```

```html
<script src="https://cdn.jsdelivr.net/npm/phaser@4/dist/phaser.min.js"></script>
```

Headline features (all `CLAIMED` by the release post/changelog unless noted):

- **World3D** — a Game Object drawing a small 3D world (32-bit console / 90s FPS style) to its own depth-buffered texture, then composited into the Scene like an Image. Boxes/spheres/cylinders/cones/planes, `Mesh3D` parenting, directional + point/spot lights (default 8 nearest; `setTiledLights` up to 255, `- CLAIMED`: 100 lights at 1600×1200 = 3.0 ms vs 7.3 ms untiled), fog/sky/shadows/glow/decals, `addTerrain` heightmaps, `createLathe`, `createExtrude`, billboards, GPU particles, raycast picking, orbit/fly/follow cameras, `addTilemapLayer` (Tiled layer → boxes/planes). Limits: WebGL-only, no built-in physics (mesh `body` + `setTransform` for external libs; 26/60 examples use Crashcat), no model loader (OBJ shown in examples), **+~98 KB minified / 29 KB gzipped** — use the `src/phaser-no-3d.js` entry point to exclude it. 60 examples + 36 World3D tutorials in the release post (X post says 37 — `PARTIAL`, see Sources note).
- **Full SDF Graphics & Shapes** — under WebGL, circles/ellipses/arcs/slices/rounded rects/stroked rects/single lines render as **one quad (2 triangles)** with shader-side inside/outside tests, instead of ~398 triangles for a radius-32 stroked circle. `CLAIMED` perf: 1,000 `strokeCircle` = 9.22 ms/25 draw calls → **0.08 ms/1 draw call** (398,000 → 2,000 triangles); whole frame on Apple M6 Chromium 11.7 ms → 1.4 ms. Stroked paths get proper miter/bevel/round joins (`lineJoin`, miter limit default 10), linear/radial gradient fill+stroke (`fillLinearGradient`, `fillRadialGradient`, `lineLinearGradient`, `lineRadialGradient` + Shape equivalents), `setCleanAlpha()` and `hardEdges`. Opt out globally with `render: { sdfShapes: false }` or per-object with `setRenderNodeRole('Submitter', 'BatchHandlerTriFlat')`. Needs high-precision floats; falls back to triangles without them. Canvas renderer unchanged.
- **Sky Game Object** — 16-bit banded backdrops (`this.add.sky([0x1e6fd9, 0xd8f1ff])`, presets `day/dawn/sunset/dusk/night/rainbow`, `addStars()` vertex-shader starfields). WebGL-only.
- **Performance** (`CLAIMED`, measured with the new in-repo harness `scripts/perf`, 26 stress scenarios): Arcade Physics self-colliding Group of 2,000 bodies 29.85 ms → **0.92 ms** (dynamic tree when `useTree` on); 4,000 lit Images / 12 Lights 38.08 ms → **0.69 ms** JS-side (34.3 ms → 8.6 ms whole-frame with GPU on M6); 20,000-particle emitter update 1.42 ms → 0.70 ms; Graphics garbage 24.5 MB → 0.2 MB/frame.
- Breaking changes to respect on upgrade (VERIFIED in changelog https://github.com/phaserjs/phaser/blob/master/changelog/v4/4.3/CHANGELOG-v4.3.0.md): Matter resting thresholds now match Matter (2 / √6; restitution-0.9 ball bounces 13× not 3×), framerate-independent camera follow lerp, Timeline waits for its Tweens, `TweenChain.remove` → `removeTween`, SDF look/joins change. Full changelog (638 lines) is the primary spec.

Minimal World3D snippet from the release post (VERIFIED text, https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released):

```js
const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);
world.setBackgroundColor(0x1d2b53);
world.setDirectionalLight(-0.5, -1, -0.3, 0xffffff, 0.9);
world.addBox(-3, 0.5, 0, 1, 1, 1, 'crate');
world.camera.setPosition(0, 2.5, 6);
world.createOrbitControl({ target: { x: 0, y: 0.5, z: 0 }, minPitch: 0.05, maxDistance: 14, lerp: 0.15 });
```

#### The 33 official Phaser 4 agent skills — `VERIFIED`

- Repo: https://github.com/phaserjs/skills — created 2026-12-07T14:14:19Z, first skills commit 2026-12-07T14:18:43Z, 4.3.0-final copy 2026-12-10T16:41:29Z (commit `85bc9b8`). `VERIFIED` via GitHub API (`repos/phaserjs/skills/contents/skills` returns **exactly 33 directories**; the in-engine `phaserjs/phaser/skills/` folder = same 33 + a `README.md` = 34 entries).
- The 33 (VERIFIED list): `phaser4-core`, `v3-to-v4-migration`, `v4-new-features`, `game-setup-and-config`, `scale-and-responsive`, `scenes`, `loading-assets`, `sprites-and-images`, `text-and-bitmaptext`, `graphics-and-shapes`, `game-object-components`, `groups-and-containers`, `render-textures`, `particles`, `animations`, `tweens`, `time-and-timers`, `curves-and-paths`, `cameras`, `input-keyboard-mouse-touch`, `physics-arcade`, `physics-matter`, `tilemaps`, `audio-and-sound`, `filters-and-postfx`, `masks-and-stencils`, `lighting`, `custom-rendering`, `world3d`, `actions-and-utilities`, `geometry-and-math`, `data-manager`, `events-system`.
- Purpose, per repo README (CLAIMED): agents default to Phaser 3 APIs (`sprite.preFX.addGlow()` does not exist in v4); each `SKILL.md` (Agent Skills format, frontmatter `metadata.phaser-version` = 4.3.0) gives exact v4 names + v3 traps, loaded on demand. Start with `phaser4-core`, which routes to the right skill per task. Source of truth is `phaserjs/phaser/skills/` next to the engine (API names checked against source); `phaserjs/skills` is a per-release copy made by `scripts/sync.mjs` — file issues/PRs against `phaserjs/phaser`, not the copy.

Install commands (VERIFIED, repo README + release post + https://phaser.io/download):

```bash
# 1) skills CLI (Claude Code, Cursor, Codex, most agents) — asks which skills/agents
npx skills add phaser.io
npx skills add phaser.io --list                 # preview first
npx skills add phaser.io --skill tweens         # single skill
npx skills add https://phaser.io/skills/v4.3.0  # pin to this release

# 2) Claude Code plugin (marketplace name "phaserjs", plugin "phaser")
claude plugin marketplace add phaserjs/skills
claude plugin install phaser@phaserjs
# inside Claude Code: /plugin marketplace add phaserjs/skills  → skills appear as phaser:tweens, phaser:scenes, ...

# 3) Antigravity plugin (whole lot at once; the + button only takes one folder at a time)
agy plugin install https://github.com/phaserjs/skills

# 4) From npm — already on disk after `npm install phaser`
#    copy node_modules/phaser/skills/<skill>/ into your project's .claude/skills/
#    (VERIFIED locally in game-slop: node_modules/phaser/skills exists with the same 33 dirs + README.md)
```

Note: the phaser.io-served copy (option 1) replaced `phaserjs/skills` as the CLI address on 2026-12-09 (commit `d912703`) so installs are counted by phaser.io. Older secondary listings showing `npx skills add phaserjs/skills` / `npx skills add phaserjs/phaser` are superseded — `UNVERIFIED` as current instructions.

#### Docs MCP server — `VERIFIED` (exact URL + command + live probe)

The **Phaser 4 Docs MCP server** shipped with the 4.3 site rebuild. Server endpoint (VERIFIED in release post, and probed live 2026-12-12: `GET https://phaser.io/oss/docs/mcp` → `405 Method Not Allowed`, body "The Phaser docs MCP server takes JSON-RPC over POST", `allow: POST`):

```
https://phaser.io/oss/docs/mcp
```

Connect to Claude Code (exact command from the 2026-12-10 release post):

```bash
claude mcp add --transport http phaser-docs https://phaser.io/oss/docs/mcp
```

For any other MCP client: register an HTTP/streamable MCP server named e.g. `phaser-docs` at that URL (POST JSON-RPC). Docs pages themselves moved to `https://phaser.io/oss/docs` (old `docs.phaser.io` paths redirect, bookmarks preserved). The guide is updated for 4.3 with a new World3D page.

#### Do not confuse the three Phaser MCPs — `VERIFIED` distinctions

| MCP | URL / package | What it does | Auth | New in window? |
|---|---|---|---|---|
| **Docs MCP** | `https://phaser.io/oss/docs/mcp` | Agent searches/reads Phaser docs while coding | None shown in post | **Yes — 2026-12-10** |
| **Phaser Game Agent MCP** | `https://mcp.phaser.io/agent/mcp` (`PHASER_AGENT_MCP_URL`) via `npx @phaserjs/game-agent` | Builds/previews games in a private Phaser cloud workspace; tools like `phaser_game_agent_hello`, `phaser_game_agent_guide`, `pga_*` | Phaser account sign-in (browser or `--token`), credits | No — repo created 2026-06-30, pushed 2026-07-01 (`VERIFIED` GitHub API); announced July 2026. In-window YouTube only (below) |
| **Phaser Editor MCP** | `npx @phaserjs/editor-mcp-server` (stdio, `mcpServers.phaser-editor`) | Drives a running Phaser Editor v5 desktop app (scenes/assets/tilemaps); not for editing code directly | Local app | No — last pushed **2025-09-19** (`VERIFIED`); an Oct–Dec 2026 refresh is `NOT FOUND` |

Game Agent wiring (CLAIMED, https://github.com/phaserjs/phaser-game-agent README): `npx @phaserjs/game-agent` detects installed CLIs (Claude Code/VS Code native HTTP; Codex/Cursor/Antigravity/Gemini CLI/Qoder/Windsurf via bundled stdio `bridge.mjs`), signs you in, writes each MCP config; `login|setup|manual|status|logout` subcommands; verify with *"Check my Phaser Game Agent account"* then *"use the Phaser Game Agent — open a project and build me a Breakout clone, then preview it"* (agent should call `phaser_game_agent_guide` first). Docs MCP needs none of this — it is read-only documentation search.

#### Other in-window Phaser channels

- **YouTube (org, `@PhaserYouTube`)** — `VERIFIED` via `yt-dlp` metadata:
  - 2026-12-10 — "Phaser v4.3.0 Released!" (2:56) — https://www.youtube.com/watch?v=IwwxAWDEYuE
  - 2026-10-26 — "🤖 Phaser AE v3: The AI Game Studio That Builds, Playtests and Fixes Your Game" (1:16) — https://www.youtube.com/watch?v=sTGQjrvg9o0
  - 2026-10-16 — "👀 Phaser Game Agent V3 Sneak Peek: More Control & Customization for AI Game Dev! 🎮" (0:48) — https://www.youtube.com/watch?v=ZQlknZFKiAQ
  - Next older upload is 2026-09-25 (September showcase), i.e. **pre-window**. The older "Phaser Game Agent 3D Renderer Update" (`reQINbpwsZU`, 2026-07-07) is also pre-window.
- **Personal Davey YouTube tutorials, Oct–Dec 2026** — `NOT FOUND`. No `@photonstorm` personal-channel tutorial uploads were found in-window; in-window video from Davey is the X-attached 4.3 showcase (coded in Phaser 4, source on site — CLAIMED in X post) plus the org-channel release video above.
- **X @photonstorm, other in-window items** — `VERIFIED` posts fetched:
  - 2026-12-08 — Nano Banana 3 game-art testing thread (transparent PNGs, layer/SVG splits, masks, UV-wrap texture edits, sprite sheets/tilesets; 475 tests page) — https://x.com/photonstorm/status/2130348942789390559. Relevant to `game-slop` art pipelines; not an engine workflow claim.
  - 2026-11-26 — game moved from Gemini 4 Neon to Opus 5.5 for "visual refinement and implementing all my gameplay changes"; Neon's final-20% needs handholding (CLAIMED workflow opinion) — https://x.com/photonstorm/status/2125914526705160670.
- **Personal GitHub (`photonstorm`)** — `grip` (created 2026-11-25) and `scanline` (created 2026-11-10, pushed 2026-11-19) exist (`VERIFIED` via API) but have **empty descriptions**; purpose as game-making tooling is `NOT FOUND` — do not build on them without reading the repos first.
- **Learning content shipped with 4.3** — `PARTIAL` counts: release post says **2,760 examples** (689 new since 4.1), **317 tutorials** (269 Game Mechanics + 36 World3D + 12 Guides incl. rewritten 2015 Coding Tips), *Interphase* book rewritten for 4.3 and free at https://phaser.io/tutorials/interphase/1. The X post says 335 tutorials (270 + 37 World3D + Coding Tips) and the live download page (fetched 2026-12-12) says 2,762 examples / 317 tutorials — treat exact counts as drifting; links above are stable.

### Step-by-Step Workflow (Phaser lane, as documented Dec 2026)

1. **Install engine + skills.** `npm install phaser` (or CDN `phaser@4`), then `npx skills add phaser.io` (pick agents/skills) — or copy from `node_modules/phaser/skills/`. Load `phaser4-core` first; if porting, also `v3-to-v4-migration`.
2. **Connect Docs MCP.** `claude mcp add --transport http phaser-docs https://phaser.io/oss/docs/mcp` (or equivalent HTTP MCP registration in your client). The agent can now search/read official docs/examples mid-task instead of relying on memorized Phaser 3 knowledge.
3. **Build idiomatically for v4.** Use v4 names only (e.g. filters, not `preFX`); load the one skill matching the job (tweens, physics-arcade, tilemaps, world3d…) rather than the whole manual.
4. **Pick the 4.3 rendering path.** WebGL SDF shapes by default (crisp UI/vector look, gradients, clean alpha where worth the cost); `render: { sdfShapes: false }` to reproduce triangle look exactly. For 3D-in-2D, add a `world3D` Game Object (budget the +29 KB gzipped, or import the no-3D build when unused); external physics via mesh `body`/`setTransform`.
5. **Verify against live examples.** 2,760+ runnable examples with source beside them at https://phaser.io/oss/examples (e.g. World3D castle/temple/shadows, SDF ten-thousand-circles, gradient UI kit) — copy the pattern, then run locally. First packaged/look check matters because SDF changes shape appearance vs pre-4.3.
6. **(Optional, separate) Game Agent cloud builds.** `npx @phaserjs/game-agent` → sign in → agent calls `phaser_game_agent_guide`, builds + previews in Phaser's workspace with your credits. This is a hosted build service, **not** the docs server — don't wire both under one name.

### Actionable Takeaways for `game-slop`

- `game-slop` already pins `phaser ^4.3.0` and `node_modules/phaser/skills/` is on disk (`VERIFIED` locally) — cheapest win is wiring them into `.claude/skills/` (or pointing the agent at that folder) plus the Docs MCP URL above; no downloads needed to start.
- Prefer `npx skills add phaser.io` (pinned: `https://phaser.io/skills/v4.3.0`) over GitHub-repo installs — it's the currently documented address and keeps skills version-locked to the engine release.
- Name the MCPs distinctly in project config (`phaser-docs` ≠ `phaser-game-agent` ≠ `phaser-editor`) to avoid auth/transport mix-ups.
- For juicy 2D/UI prototypes, SDF Graphics + gradients is now the cheap path (single-quad shapes, no texture assets needed); keep `sdfShapes:false` in mind as the escape hatch for pixel-perfect legacy looks and mask/sharp-edge cases via `hardEdges`.
- World3D is a legitimate "90s FPS inside Phaser" prototype lane (Tiled→walkable dungeon example exists), but budget size/perf and remember: WebGL-only, no physics/collider or model loader included.

### Sources — Phaser

| # | Claim | Label | Source (URL · date) |
|---|---|---|---|
| P1 | v4.3.0 "Arrakis" released; 32 features / 34 changes / 175 fixes | VERIFIED | https://github.com/phaserjs/phaser/releases/tag/v4.3.0 · 2026-12-10 |
| P2 | World3D design, limits, +98 KB/29 KB gz, Crashcat, examples | CLAIMED (creator post) | https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released · 2026-12-10 |
| P3 | SDF shapes: 9.22 ms→0.08 ms, joins, gradients, clean alpha, opt-outs | CLAIMED (creator post/changelog) | Same news post + https://github.com/phaserjs/phaser/blob/master/changelog/v4/4.3/CHANGELOG-v4.3.0.md · 2026-12-10 |
| P4 | Perf table (Arcade 29.85→0.92 ms; lit images 38.08→0.69 ms; `scripts/perf`) | CLAIMED | Same news post · 2026-12-10 |
| P5 | X announcement incl. 38 ms→0.69 ms line, site rebuild, Interphase | VERIFIED (post exists/text) | https://x.com/photonstorm/status/2131093444994998551 · 2026-12-10 18:27Z |
| P6 | Docs MCP endpoint + Claude Code add command | VERIFIED (+ live probe 405/POST-only) | News post (P2) + `curl -i https://phaser.io/oss/docs/mcp` · probed 2026-12-12 |
| P7 | 33 skills: repo, dates, exact dir list, install commands (CLI/plugin/Antigravity/npm, pin URL) | VERIFIED | https://github.com/phaserjs/skills (README + `contents/skills` API + commits `f45cca2` 2026-12-07, `85bc9b8` 2026-12-10) · https://phaser.io/download · fetched 2026-12-12 |
| P8 | Game Agent MCP endpoint, `npx @phaserjs/game-agent` flow, transports | CLAIMED (README); repo dates VERIFIED | https://github.com/phaserjs/phaser-game-agent · created 2026-06-30, pushed 2026-07-01 (GitHub API) |
| P9 | Editor MCP exists (`@phaserjs/editor-mcp-server`), pre-window | VERIFIED | https://github.com/phaserjs/editor-mcp-server · last pushed 2025-09-19 |
| P10 | YouTube: v4.3.0 video; AE v3; Game Agent V3 sneak peek | VERIFIED (yt-dlp metadata) | IwwxAWDEYuE 2026-12-10 · sTGQjrvg9o0 2026-10-26 · ZQlknZFKiAQ 2026-10-16 (youtube.com/@PhaserYouTube) |
| P11 | Personal Davey YouTube tutorials in window | NOT FOUND | Searched YouTube/`@PhaserYouTube` uploads + X/video refs, Oct–Dec 2026 |
| P12 | Nano Banana 3 art thread; Gemini→Opus game post | VERIFIED (posts) / CLAIMED (opinions) | https://x.com/photonstorm/status/2130348942789390559 · 2026-12-08; https://x.com/photonstorm/status/2125914526705160670 · 2026-11-26 |
| P13 | Tutorial/example counts (317 vs 335; 2,760 vs 2,762) | PARTIAL | News post vs X post vs https://phaser.io/download (fetched 2026-12-12) |
| P14 | `photonstorm/grip`, `photonstorm/scanline` purpose | NOT FOUND (empty GitHub descriptions) | GitHub API `repos/photonstorm/grip|scanline` · created 2026-11-25 / 2026-11-10 |

---

## 2. chongdashu (Chong-U)

### Setup & Tools

#### `chongdashu/unreal-5.9-skill` — `VERIFIED` (repo, versions, dates)

- Repo: https://github.com/chongdashu/unreal-5.9-skill — created **2026-11-12T12:45:36Z**, last pushed **2026-12-10T14:43:12Z**, 27 stars at fetch (VERIFIED via `gh repo view`). Description: "Agent Skill for Unreal Engine 5.9 Preview: field lessons for building and shipping a game with a coding agent (Claude Code, Codex and others) over the built-in Unreal MCP server."
- Current skill version **3.4.0** (commit `749bee2`, 2026-12-10). Version history in `SKILL.md` frontmatter (CLAIMED): 3.1.x first game tested 2026-11-11, published snapshot 2026-11-12; 3.2.0 second game built 2026-11-12→17; 3.3.0 third game 2026-11-25→12-02; 3.4.0 extends third game to 2026-12-03 (WebGPU Shipping builds etc.). The skill was previously named `unreal-mcp` (≤3.0.0); 5.8 lessons live in a separate `unreal-5-8` skill — **do not use this skill on 5.8** (Python tool/capture/helpers differ).
- Layout (VERIFIED via git tree API): identical copies under `.claude/skills/unreal-5-9/` and `.agents/skills/unreal-5-9/` — `SKILL.md` (33,775 B) + 14 `references/*.md` (setup-and-lifecycle, editor-python, drivable-game, import-and-materials, animation, hud-and-input, sound, capture-and-recording, sharing-an-editor, packaging, ios, web, from-5.8, ue59-notes) + 6 `scripts/` (`uemcp.py`, `ue_wait.sh`, `ue_relaunch.sh`, `capture_notice.sh`, `crop169.py`, `ue_script_template.py`).

Install (VERIFIED, README "Install it"):

```sh
git clone https://github.com/chongdashu/unreal-5.9-skill.git
# Claude Code, one project:
mkdir -p /path/to/your-project/.claude/skills
cp -R unreal-5.9-skill/.claude/skills/unreal-5-9 /path/to/your-project/.claude/skills/
# Claude Code, every project:
mkdir -p ~/.claude/skills
cp -R unreal-5.9-skill/.claude/skills/unreal-5-9 ~/.claude/skills/
# Codex / .agents readers:
mkdir -p /path/to/your-project/.agents/skills
cp -R unreal-5.9-skill/.agents/skills/unreal-5-9 /path/to/your-project/.agents/skills/
```

Invoke by name: `/unreal-5-9` in Claude Code, `$unreal-5-9` in Codex. **Local note:** `game-slop/.opencode/skills/unreal-5-9/` already contains this skill tree (VERIFIED locally: SKILL.md + all 14 references + 6 scripts present) — Windows users still need the setup below; the `.sh` helpers are macOS-only (README CLAIMED: tested macOS 26.6 Apple Silicon; Windows PC only for the Win64 package; "Nothing here was run on Linux" — Linux playbook = `NOT FOUND`).

#### Engine + built-in Unreal MCP setup — `VERIFIED` (skill references, measured on 5.9.0)

Requirements (README + `references/setup-and-lifecycle.md`, tested on UE **5.9.0 changelist 60351404**, launcher install; web build from source tag `5.9.0-preview-1`):

- Unreal Engine **5.9 Preview** (Epic announced it as "the first Unreal Engine release built primarily with agentic workflows" — https://x.com/UnrealEngine/status/2119806791567773829, 2026-11-09 UTC snowflake-decoded; expanded Unreal MCP toolsets, in-editor AI coding agents, browser run).
- `.uproject` plugins enabled: `ModelContextProtocol` (on by default; shown in-editor as "Unreal MCP"), **`AllToolsets`** and **`PythonScriptPlugin`** (both off by default — without `AllToolsets` the agent gets no actor/level/Blueprint tools; ~40 toolset plugins, ~106 toolsets discoverable):

```json
"Plugins": [
  { "Name": "ModelContextProtocol", "Enabled": true },
  { "Name": "AllToolsets", "Enabled": true },
  { "Name": "PythonScriptPlugin", "Enabled": true }
]
```

- Server auto-starts in-process on **`http://127.0.0.1:8000/mcp`** (`bAutoStartServer=True` from engine defaults; settings class `UModelContextProtocolSettings`). Claude Code client config `<project>/.mcp.json` (generate via console command `ModelContextProtocol.GenerateClientConfig ClaudeCode`, or write by hand):

```json
{ "mcpServers": { "unreal-mcp": { "type": "http", "url": "http://127.0.0.1:8000/mcp" } } }
```

- Wire protocol: `initialize` with `protocolVersion "2025-06-18"`, `Accept: application/json, text/event-stream`, loopback `Origin`; keep the `Mcp-Session-Id` reply header; `tools/list` exposes only **4 meta-tools** — `list_toolsets`, `describe_toolsets`, `describe_tools`, `call_tool` (takes `toolset_name`, `tool_name`, `arguments` separately). Results are `{"returnValue": ...}` JSON; images return as base64 PNG content blocks.
- Keep agent plugins out of shipped games: `"TargetAllowList": ["Editor"]` on the three plugins (web cook needs them off entirely in a copy).

#### The two agent surfaces (in order of reach)

1. **Shipped toolsets** (discover first): e.g. `...python_scripting.PythonScriptingTools.execute_python`, `EditorAppToolset.StartPIE/StopPIE`, `SceneCaptureToolset.CaptureGameViewport` (pass **both** `{"world": null, "maxResolution": 1600}`), `ConsoleToolset.SetCVarValue/GetCVarValue/RunConsoleCommand`, `LogsToolset.GetLogEntries`, `SkeletalMesh/StaticMesh/SoundWaveToolset.ImportFile` (`.glb/.fbx/.flac/.wav`). Don't print `list_toolsets` into context (~35 KB) — save to file and grep.
2. **`execute_python`** (most real work): full editor Python, `unreal` pre-imported, fresh namespace per call, **last expression is the receipt**, top-level `await` works and the editor ticks during waits (so one script can press-drive-wait-read). Rejected: sub-top-level imports, star imports, `time.sleep`, `subprocess.run`, direct `urllib/requests`. Custom C++ toolsets (`UToolsetDefinition` + `UToolsetRegistry::RegisterToolsetClass`) only when neither surface reaches — the 5.9 games needed none.

Helper client (CLAIMED, ships in skill): `python3 scripts/uemcp.py info|tools|toolsets|describe|call|py|raw` (stdlib-only MCP client; `info` proves which editor/project answered), `ue_wait.sh` (wait for a *ready* editor + expected level, not just an open port), `ue_relaunch.sh` (quit→build→relaunch; refuses during play unless `--force`; waits for a successful port **bind**, since 127.0.0.1:8000 stayed unbindable 23 s after quit), `crop169.py` (Pillow; crop only cameras truly constrained 16:9).

#### Agent playtesting pattern — "make the game drivable" (the core method)

- **Console-variable twin for every input** (`game.Auto.MoveX`, `game.Swing`… set → acted on → reset from C++ with `ECVF_SetByConsole`); **simulated keys through the real input stack** (`game.Test.Key "W 1"` → `InputKey(IE_Pressed, CreateSimulated(...))`), same pattern for gamepad axes (`IE_Axis`) and touch (`InputTouch`); staging hooks (`game.Test.Place/Launch`) so rule cases are deterministic (12/12 staged cases in <1 min, CLAIMED); receipt cvar (`game.DumpPath`), fixed seed (`game.Seed`), `VisibleAnywhere` debug properties read back via `get_editor_property`; canvas HUD that logs every sprite/string to a probe-readable property; **soaks** (seeded, fixed-step, picture-less hundreds of auto-played runs asserting rally lengths/wins/fps).
- Verification ladder: ready (process+log+`info` names project/level) → build (`Result: Succeeded`, then relaunch; macOS has no Live Coding) → level receipt (`saved: true`) → input speeds/directions → staged rule verdicts → soaks → real 16:9 frame capture (look + measure) → frame-exact motion (`t.OverrideFPS 30`, logged frame counter) → **packaged build screenshot + log** → device → page.
- Sharing an editor with a human/other agents (CLAIMED lessons): announce PIE/level loads/relaunches; never stop play you didn't start; agent runs off-screen (`-RenderOffScreen`/`-nullrhi` **plus** game-side input/mouse-capture guard — off-screen alone still grabbed the mouse in testing) with own process name/port; probes restore every cvar in `finally`; make no calls at all while someone records.

#### Packaging (CLAIMED, measured per platform)

- `RunUAT.sh BuildCookRun` (compiles the editor module too — close the editor on that checkout or use a worktree). Run a first package as soon as imported meshes exist: packaged Mac/iPhone/web each drew a different picture from the editor (grey Nanite materials, dark phone image, flat web sky) until fixed.
- **Mac**: standalone app; mind `-package` flag (omitting it leaves `.pak` outside `.app` with a Zen-streaming badge) and don't pass `-SkipCookingEditorContent` (breaks `Landmass` cook).
- **Windows**: needs a Windows PC + VS2022 C++ tools (a Mac cannot package Win64); expect MSVC-only rejects (e.g. C4458 shadowing) Clang accepted.
- **iPhone**: launcher install builds Metal SM5 (no Lumen/Nanite/VSM/RT); `xcrun devicectl` install/launch/readback; Shipping archive + `asc` → TestFlight/App Store; mind safe-area HUD shrink (`references/ios.md`).
- **Web**: Wasm/WebGPU from an **engine source checkout + Emscripten 6.0.10** (launcher install refuses the platform); mobile renderer ⇒ sky dome, Nanite off in packaged copy, sky-light lower-half fill; one directional light per lighting channel; some HLSL nodes cook to magenta stubs — judge by frames, not logs.

#### Other chongdashu repos / posts in-window — `VERIFIED` (GitHub API dates; descriptions CLAIMED by repo)

| Repo | Created → last pushed | What (per repo description) |
|---|---|---|
| `chongdashu/unreal-5.9-skill` | 2026-11-12 → 2026-12-10 | The UE 5.9 skill above (v1→v3.4.0 commits 2026-11-12, 11-20, 12-10) |
| `chongdashu/one-more-take-devlog` | 2026-11-15 | Devlog: Epic AI MegaJam entry "One More Take" (UE 5.9, 5-day jam runner) |
| `chongdashu/scrappy-yard` | 2026-11-06 | "Scrappy Yard — raccoon vs junk-mech scrapyard runner" |
| `chongdashu/retro-del-sol-resources` | 2026-10-21 | Prompts + Retro Diffusion 3D models + lessons for "Retro del Sol" |
| `chongdashu/bramblekeep` | 2026-10-30 | Persistent multiplayer castle-assault browser game, "written from short prompts by GPT 6.1 Terra" |
| `chongdashu/spriterrific-skills` | created 2026-07-16, pushed **2026-10-20** | Agent skills for Spriterrific hosted sprite generation (in-window push only) |
| `chongdashu/sweeper-keeper-devlog` + `chongdashu/sweeper-keeper` | 2026-12-03 | Devlog + landing page: gardening game in UE 5.9 "by prompting AI agents" (Gemini 4 Neon/Antigravity, per skill v3.3/3.4) |

Pre-window context (do not cite as Oct–Dec work): `chongdashu/unreal-mcp` (created 2025-03-28, last pushed 2025-04-22, 2,157 stars) — the earlier community MCP that this Epic built-in-plugin skill supersedes for 5.9.

- **X @chongdashu** (`VERIFIED` posts fetched):
  - 2026-11-10/11 — pickleball game (later **Rooftop Rally**): Fable 5.2 + UE 5.9 Preview; process = Claude Code CLI → UE 5.9 → GPT Images 2.5 mockups → Tripo characters → Blender env/props → GPT Images 2.6 UI → ElevenLabs SFX/BGM; iPhone/iPad build by 2026-11-11 — https://x.com/chongdashu/status/2120310120509014219 and https://x.com/chongdashu/status/2120392175448121811.
  - 2026-12-11 — **Six-Shot Sheriff** (UE 5.9 via MCP + Gemini 4 Neon via Antigravity + Meshy 7.5 + Blender + ElevenLabs; OpenGame jam, $100k prizes) with "I recorded the whole process … also shared the Unreal 5.9 skill" — https://x.com/chongdashu/status/2131228091817341325 (2026-12-11T03:22Z snowflake-decoded).
- **YouTube @AIOriented** (`VERIFIED` via `yt-dlp` metadata) — UE 5.9 arc in-window:
  - 2026-11-12 — "Making Games With Claude Fable 5.2 & Unreal Engine 5.9 Is... UNREAL (Steal My Skill!)" (21:51) — https://www.youtube.com/watch?v=0G8air5h3_s (also linked from the skill README as "Watch the video")
  - 2026-11-19 — "How I Built & FINISHED My Epic AI MegaJam Game With Fable 5.2 and Unreal Engine 5.9 (Full Workflow)" — https://www.youtube.com/watch?v=aENJ6WqyfXg
  - 2026-12-03 — "Making Games With Gemini 4 Neon, Unreal Engine 5.9 & Antigravity (Steal My Skill!)" — https://www.youtube.com/watch?v=QgOX-7XbINQ
  - 2026-12-10 — "I Built & Shipped (ANOTHER) Unreal Game Using Gemini 4 Neon in 3 Days..." — https://www.youtube.com/watch?v=3K_fHL6gmEU
  - Also in-window (non-Unreal, context): multiplayer builds 2026-10-15/10-30, Retro Diffusion 3D 2026-10-21 — channel listing is newest-first at https://www.youtube.com/@AIOriented/videos.
- **Epic's own UE 5.8 MCP video** (https://www.youtube.com/watch?v=FON_noub0C0, Unreal Engine channel, 2026-10-08) is **pre-window by 4 days and about 5.8** — `NOT FOUND` as an in-window 5.9 tutorial from chongdashu; chongdashu's own videos above are the 5.9 primary sources.

### Step-by-Step Workflow (Unreal lane, as documented in SKILL.md v3.4.0)

1. **Verify version, install skill.** UE 5.9 only (5.8 → `unreal-5-8` skill). Copy `.claude/skills/unreal-5-9` (or `.agents/...`) into the project; read `SKILL.md` + the one `references/` file for the job. Trust live `describe_tools` over any doc (including this skill) on names/args.
2. **Enable the channel.** `.uproject`: `ModelContextProtocol` + `AllToolsets` + `PythonScriptPlugin`. Launch foreground (`open -a`, `-n` if another editor may run), **wait properly** (`ue_wait.sh`: process alive, no `Fatal error`/`unable to bind`, expected level open — first-ever launch ~9 min silent on Mac, later launches 15–25 s; port may stay unbindable ~23 s after quit, so test with a real bind before relaunching).
3. **Prove it answers.** `python3 scripts/uemcp.py info` names the project you think it does; generate/verify `.mcp.json` (`http://127.0.0.1:8000/mcp`); check PIE state (`get_game_world()`) before level edits.
4. **Greybox with test hooks first.** Engine shapes + code-built input; cvar twin per input, simulated-key hook, staging hooks, seed, receipt dump, debug properties. Gate: simulated keys move the pawn at expected speed/direction, staged rule cases pass, computer-vs-computer plays.
5. **Assets through a test level.** Import `.glb` (characters/clips/envs) with shipped import tools at the **origin** (positions are baked in — placing at export coords doubles offsets), orbit-viewer level, measured scale/facing, sockets added in the importing script (re-imports wipe them), project materials over glTF emission defaults.
6. **Real level + animation from C++.** Small `UAnimInstance` + proxy, one clip at a time, short cross-fades chosen from game state; `CurrentClip` debug string polled (30 s auto-play) to prove clips actually play; hit timing measured from logged distances before/after.
7. **Sound, HUD, feel.** Import waves, verify by recording game output (`AudioMixerLibrary`) and counting cues; canvas menu/HUD with every draw logged to probe-readable props; input on the player controller so simulated keys drive menus; per-device prompts (keyboard/pad kinds/touch), stock touch joysticks off, safe-area checked on device.
8. **Dress, crowd, multi-session.** Label prefixes + folders per session, announce every PIE/level-load/relaunch in chat, off-screen/input-guarded agent runs, cvar restore in `finally`, capture notice without focus theft.
9. **Capture/measure, don't eyeball.** Real 16:9 frame (floating 1920×1080 window or off-screen run; crop only truly-constrained cameras), exposure/fps numbers from captures/logs (CLAIMED example: 600 lux manual exposure bias −2 = black luma 0.03 vs +3.5 = 0.41), frame-exact footage via `t.OverrideFPS`.
10. **Package early, package per platform.** First `BuildCookRun` as soon as imported meshes exist (editor look ≠ packaged look); Mac app → Windows (Windows PC + VS2022) → iOS/TestFlight → web (source engine + Emscripten, mobile renderer fixes). Gate each: staged build runs, log read, **in-game screenshot taken** (packaged screenshot cvar via `-ExecCmds` where no editor exists), then device, then page.

Every editor script ends with its receipt (last expression = JSON string of what happened, errors included); every create is exists-guarded and re-runnable by label prefix. "Read the result back" is the house rule — return values in this stack repeatedly reported success for work that did not happen.

### Actionable Takeaways for `game-slop`

- The skill is already vendored at `game-slop/.opencode/skills/unreal-5-9/` (`VERIFIED` locally) — treat its `SKILL.md` verification ladder + drivable-game pattern as the template for any future Unreal lane: cvar twins + simulated input + probes/soaks before visual polish, packaged-build screenshot before sign-off.
- Windows reality check: the workflow was proven on macOS (helpers are `.sh`); on this Windows machine the portable core is `uemcp.py` (stdlib Python) + `.mcp.json` + editor Python, with `ue_wait/ue_relaunch` needing PowerShell equivalents (process/log/bind checks) and Win64 packaging needing VS2022 C++ tools. No Linux playbook exists in-window (`NOT FOUND`).
- UE 5.9 is still **Preview** — pin changelist/tag (launcher 60351404 vs source `5.9.0-preview-1` for web), keep MCP plugins `Editor`-only in shipped builds, and expect toolset drift: call `describe_tools` live rather than trusting cached schemas.
- Asset pipeline worth copying: GPT-image mockups/UI → Tripo/Meshy characters → Blender env/props (metres, Z-up, facing +X, real scale) → `.glb` import at origin → test level before gameplay levels (Rooftop Rally chain, VERIFIED X post 2026-11-11).
- Four shipped games prove four targets (Mac/Windows/iPhone/web) from one project — but web is a separate engine-source + Emscripten job, not a launcher toggle; decide targets before look-dev (Lumen/Nanite assumptions break on phone/web renderers).

### Sources — chongdashu / Unreal

| # | Claim | Label | Source (URL · date) |
|---|---|---|---|
| U1 | Repo exists; created/pushed dates; description; 27★ at fetch | VERIFIED | https://github.com/chongdashu/unreal-5.9-skill · created 2026-11-12, pushed 2026-12-10 (GitHub API) |
| U2 | v3.4.0 + version/game history; test matrix (5.9.0 CL 60351404, macOS 26.6 M4 Max, etc.) | CLAIMED (skill frontmatter) | https://github.com/chongdashu/unreal-5.9-skill/blob/main/.claude/skills/unreal-5-9/SKILL.md · 2026-12-10 commit `749bee2` |
| U3 | Install copy commands; requirements (plugins, Python3, macOS helpers, Win PC, source+Emscripten for web) | VERIFIED (README text) / CLAIMED (tested-ness) | https://github.com/chongdashu/unreal-5.9-skill#install-it · fetched 2026-12-12 |
| U4 | `.uproject` plugins, `127.0.0.1:8000/mcp`, `.mcp.json`, 4 meta-tools, launch/bind timings | VERIFIED (reference text, measured claims inside = CLAIMED) | `.claude/skills/unreal-5-9/references/setup-and-lifecycle.md` · verified-on 2026-11-10/11 per file |
| U5 | Two surfaces, `execute_python` receipt rules, tool table + gotchas | CLAIMED (field lessons) | `SKILL.md` "The surfaces" · v3.4.0 |
| U6 | Drivable-game pattern (cvar twins, simulated keys/pads/touch, staging, soaks) + 11-stage order + verification ladder | CLAIMED | `SKILL.md` + `references/drivable-game.md` · v3.4.0 |
| U7 | Packaging: BuildCookRun, Mac `-package`, Win64-needs-PC, iOS Metal SM5/TestFlight, web Wasm/WebGPU renderer fixes | CLAIMED | `SKILL.md` "Shipping it" + `references/packaging.md`, `ios.md`, `web.md` |
| U8 | Epic 5.9 Preview = first agentic-workflow release, expanded Unreal MCP | VERIFIED (post exists) | https://x.com/UnrealEngine/status/2119806791567773829 · 2026-11-09 UTC |
| U9 | Rooftop Rally process chain (Claude Code→UE5.9→GPT Images→Tripo→Blender→ElevenLabs); iPhone/iPad build | VERIFIED (posts) | https://x.com/chongdashu/status/2120310120509014219 · 2026-11-11; https://x.com/chongdashu/status/2120392175448121811 · 2026-11-11 |
| U10 | Six-Shot Sheriff tools (UE5.9 MCP, Gemini 4 Neon/Antigravity, Meshy 7.5, Blender, ElevenLabs) | VERIFIED (post) / CLAIMED (tool efficacy) | https://x.com/chongdashu/status/2131228091817341325 · 2026-12-11 |
| U11 | YouTube UE5.9 arc dates/titles/durations | VERIFIED (yt-dlp metadata) | 0G8air5h3_s 2026-11-12 · aENJ6WqyfXg 2026-11-19 · QgOX-7XbINQ 2026-12-03 · 3K_fHL6gmEU 2026-12-10 (youtube.com/@AIOriented) |
| U12 | Other in-window repos (devlogs, Bramblekeep, Retro del Sol, Scrappy Yard, Spriterrific push) | VERIFIED dates / CLAIMED descriptions | GitHub API `users/chongdashu/repos?sort=updated` + `repo view` · 2026-10-20 → 2026-12-10 |
| U13 | `unreal-mcp` (2025) as predecessor; 5.8 skill split | VERIFIED | https://github.com/chongdashu/unreal-mcp · created 2025-03-28 (pre-window) |
| U14 | In-window chongdashu UE 5.9 *tutorial* other than @AIOriented videos above; any Linux run | NOT FOUND | Searched YouTube/X/GitHub Oct–Dec 2026; README states nothing run on Linux |
| U15 | Epic "First Look at Unreal MCP in 5.8" video currency | NOT FOUND in-window (2026-10-08, 5.8) | https://www.youtube.com/watch?v=FON_noub0C0 · 2026-10-08 |

---

## Cross-lane synthesis for `game-slop`

- **Same bet, opposite ends:** Phaser 4.3 bets on teaching the agent the *library* (33 version-checked skills + docs MCP search) for instant, portable web games; chongdashu's 5.9 skill bets on teaching the agent the *editor* (MCP meta-tools + `execute_python`) plus making the *game itself* assertable. Both converged on identical hygiene: version-lock your agent context, discover tools live, end actions with machine-readable receipts, and verify in the shipped artifact (live example / packaged build), not the editor/preview.
- **Immediate, zero-cost adoption (local, VERIFIED present):** `phaser@4.3.0` + vendored Phaser skills in `node_modules`, `unreal-5-9` skill in `.opencode/skills/` — wiring Docs MCP (`https://phaser.io/oss/docs/mcp`) and copying Phaser skills into the project skill folders is the next step; Unreal work additionally needs a local UE 5.9 Preview install (not invoked by this research).
- **Watch-outs:** three easily-confused Phaser MCPs (docs vs Game Agent cloud vs Editor v5); tutorial/example headline counts drift between posts (P13); UE 5.9 Preview + macOS-proven helpers on a Windows machine; SDF/World3D are WebGL paths with explicit opt-outs and size costs.
