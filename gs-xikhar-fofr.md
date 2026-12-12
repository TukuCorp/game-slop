# Game-Making Setup & Workflows — xikhar, fofr, Donchitos (Oct–Dec 2026)

Lane: `gs-xikhar-fofr` · Window searched: **2026-10-12 to 2026-12-12** · Output: this file
Other lanes (`kevin_t_ngo`, `dabit3`, `photonstorm`/Phaser, `chongdashu`) are covered elsewhere and excluded here.

## Method & evidence labels

- GitHub evidence was fetched live with `gh api` / `gh repo list` (repos, READMEs, commits in-window, releases) on 2026-12-12.
- X evidence was fetched via web search/fetch of the status URLs (x.com pages are login-walled to scrapers, so several thread bodies were read through search-result extracts and mirrors that reproduce the same posts).
- YouTube evidence was fetched with `yt-dlp` metadata (title/channel/upload date) plus search-result transcripts.
- `VERIFIED` — primary source fetched (repo/API/README/release/post) with a concrete date.
- `CLAIMED` — the creator's own assertion (post, README, release notes), reported as their claim, not independently timed/tested.
- `PARTIAL` — primary source exists but only part was readable (login wall, missing README, snippet only).
- `NOT FOUND` — searched and no creator-owned channel/post was found in-window. Preferred over guessing.
- Star counts are as fetched 2026-12-12 and will drift.

## Summary

| Creator | Channels Found | Key Game Tools / Repos | Core Workflow | Date Range (in-window evidence) |
|---|---|---|---|---|
| **xikhar** (Shikhar, `@xikhar`, github.com/xikhar) | GitHub: yes · X: yes · YouTube (own): **NOT FOUND** | Agent Skills `papercraft`, `pixelcore`; games/demos `papertrails`, `emberwick-demo` (Emberwick), `blight`, `terrabanana`, `playbanana3`, `alder-reach`, `cybercity`, `splat-shader-demo`; three.js / Vite / WebGL2; fal models incl. Nano Banana 3, Tripo H3.5 | Reference-first agent builds: measure a locked reference → fan out builder subagents per component/file → blind critics A/B against the reference → render/compare/fix loops → ship a browser build, then distil the method into a reusable skill (`VERIFIED`) | 2026-10-13 – 2026-12-11 |
| **fofr** (`@fofrAI`, github.com/fofr) | GitHub: yes (no new game repo in-window) · X: yes · Blog (fofr.ai): yes · YouTube (own): **NOT FOUND** | Google AI Studio / Gemini 4 Neon + Carbon (coding agents), Nano Banana 2.1 / Nano Banana 3 (`gemini-nano-banana-3`) image models, Sprite Hop AI Studio applet, Python voxel synthesis, headless Blender, Zig→WebAssembly, Three.js, Playwright | Prompt an agent to build the app/tool first, generate references with an image model, then verify with deterministic gates (contact sheets, clipping/bbox checks, headless browser key-presses); sprites via native RGBA transparency + JSON atlas export (`VERIFIED`) | 2026-11-16 – 2026-12-09 |
| **Donchitos** (github.com/Donchitos) | GitHub: yes (sole repo) · X (own): **NOT FOUND** · YouTube (own): **NOT FOUND** | `Claude-Code-Game-Studios` template v1.2.0/v1.3.0 — Claude Code (49 agents, 75 workflow skills, hooks/rules/scripts), engines: Web (three.js/Phaser/PixiJS), Godot 4.7, Unity 6.3 LTS, Unreal Engine 5.8 | v1.3 "make me a game": ≤~8 genre questions → one-page `design/game-brief.md` → playable browser build → headless check vs brief → change-by-asking (one commit each) → grow to Vite+TS, one feature a sitting; full 49-agent "studio mode" kept for larger work (`VERIFIED`) | 2026-10-19 – 2026-11-13 |

---

## 1. xikhar — Shikhar (`@xikhar`)

GitHub profile (`VERIFIED`, `gh api users/xikhar`): login `xikhar`, name Shikhar, bio "I make stuff @fal-ai", `twitter_username: xikhar`, 30 public repos. X bio: "creative engineer @fal" (`VERIFIED` via X profile extract).

### Setup & Tools

- **Agent Skills (the reusable product of the demos)**
  - `papercraft` — created 2026-11-21, pushed 2026-11-28, 4 in-window commits (0.5.0→0.7.0 within a week), MIT (`VERIFIED`, repo API + commit list). README: pop-up papercraft style in three.js/Canvas — cardstock pieces on hinges, matte prints, world-tinted soft shadows, tilt-shift macro lens; image generation "only when you ask it to", everything else in code; `capture.py` renders stills/MP4 at 16:9, 9:16, square, 4K etc. Install: `npx skills add xikhar/papercraft`; works with any Agent-Skills reader (Claude Code, Codex, Cursor, Gemini CLI, OpenCode) (`VERIFIED`, README).
  - `pixelcore` — created 2026-12-04, release **v0.2.0 on 2026-12-05**, MIT (`VERIFIED`, release API). README: lit, layered pixel art from *primitives* (depth planes, `paintSurface(shape, form, material)`, light/motion operators) on a bundled **zero-dependency WebGL2 engine** (146 ES modules); explicitly "Nothing is drawn from sprite sheets." Release note (`CLAIMED`): 0.1.0 was "used cold for a still, a loop, a small game and a character sheet"; 0.2.0 adds `--kind` scaffolds, `ref.mjs --route`, and a handover gate that refuses while a round says NOT DONE.
- **Engines/runtimes actually used:** three.js + Vite for the 3D games (`papertrails`, `blight`, `alder-reach` — `VERIFIED` READMEs), hand-rolled WebGL2 for Emberwick/pixelcore (`VERIFIED` X post + gist), three.js WebGPU/TSL for `cybercity` (repo description only — `PARTIAL`, no README), WebGL2 Gaussian-splat NPR shaders + spatial Web Audio for `splat-shader-demo` (`VERIFIED` README, peripheral to game workflow).
- **Asset/model services (fal, his employer):** fal MCP server for image/video generation inside agent builds (`VERIFIED`, Emberwick gist + X Nov 30); `google/nano-banana-3` + `google/nano-banana-3/dense-perception` + `google/nano-banana-3/layer-decomposition` on fal for image→3D maps (`VERIFIED`, playbanana3/terrabanana READMEs); Tripo H3.5 + other fal models for the AAA-style demo assets (`VERIFIED` X Dec 8, `CLAIMED` quality outcome). Blitz caveat from the same thread (`CLAIMED`, X Dec 11 replies): video-to-animation works well with Fable, but a normal single fused 3D mesh treats clothes as body — "you need to generate in parts before rigging."
- **Coding agents/models named:** Claude Fable 5.2 + Claude Opus 5.5 (`VERIFIED` X Papertrails post Nov 17; Paper Odyssey post Dec 5 credits "Opus 5.5 + three.js + papercraft + fal").

### Step-by-Step Workflow

There are two canonical builds; both distil into the skills above. The pattern is identical: **locked reference first, criteria second, code third, blind critic last.**

**A. Papertrails (Nov 17) → `papercraft` skill.** X launch post 2026-11-17 13:27 UTC: "an endless papercraft world that pops up around you. Built with Fable 5.2 and Opus 5.5, runs in the browser with three.js. Full prompt and workflow steps below." (`VERIFIED`). Repo created 2026-11-17, pushed 2026-11-18 (`VERIFIED`). The seven-post thread's steps (`CLAIMED` — creator's thread, transcribed by AIGamer/BrowserGaming from the thread images):

1. One long prompt ("Pop-up Atlas") split into Reference / Details / Tools / How to work / Deliver: hinged paper tiles spring up ahead of a traveller and fold flat behind; wave-function-collapse tile picking; matte cardstock, tilt-shift camera, procedural paper "flap" sounds. Tools named in the prompt: Blender (tile models with hinge pivots → glTF), Codex CLI imagegen (GPT Image concept frames, textures), Web Audio.
2. Agent generates concept frames + collects photos of real pop-up books, then **measures** palette/edge/lighting values from the references — the target becomes numbers.
3. One subagent per component, each owning its files; a separate **blind critic** A/Bs each build against the reference in random order and lists fixes; loop until critics "can't reliably pick the original". Judged too: fold/spring feel, walking feel, sound, steady 60 fps on a mid-range laptop. Append-only log; anything that makes it worse is reverted; user's explicit instructions override critics.
4. All printed art generated as **one sprite atlas**, cut onto hinged cards in-engine.
5. 15 biome/weather style guides explored (19 generated, 4 thrown out per thread image notes) → 5 shipped biomes, day and night.
6. One human-picked "gold" style image; agent derives a gold target per biome from game screenshots; animals designed the same way.
7. Render → compare → critique → fix loop, tracked on one fixed camera shot per pass, with measured deltas (camera pitch/distance, saturation, blur radius, animal density).

**B. Emberwick pixel metroidvania (Nov 30–Dec 1) → `pixelcore` skill.** X Nov 30: "I made a pixel metroidvania using Fable 5.2 and fal MCP in a day. No game engine. No libraries. No sprites… rendered natively as pixels in real time using WebGL2." (`VERIFIED` post; "in a day" is `CLAIMED`.) Repo `emberwick-demo` is a single Nov 30 commit (`VERIFIED`). The full prompt is published as a gist created 2026-12-01 (`VERIFIED`, gist content): (1) research the genre/WebGL; (2) reference & design — `PIXELGAME.jpg` is the source of truth, fal MCP generates more reference images **and videos of each move, whose frames are then coded procedurally** into the engine's animation; lock references and derive further ones from locked ones; (3) build a naive extendable WebGL engine (lighting/shadow, physics, animation) instead of using sprite sheets; (4) fan out builder subagents + specialist critic agents checking style/motion/performance against references; multiple build→review rounds, revert regressions, keep a global status markdown so context survives compaction; return to research if references are lacking. "How It's Made" X post Dec 1 22:04 UTC says the breakdown video itself was made using AI (`VERIFIED`).

**C. Image→playable-3D spinoffs (Dec 8–10).**
- `playbanana3` (created 2026-12-08, pushed 2026-12-09): picture + Nano Banana 3 depth/normal/segment/layer maps → orbitable/relightable three.js scene in-browser with **no server and no model call at view time**; depth decoded from an RGB colour-path encoding, offset corrected against normal-map slopes, screened-Poisson refinement, mesh cut at depth jumps; GLB export (`VERIFIED` README).
- `terrabanana` (created/pushed 2026-12-10): paint a flat-colour layout → fal edit to a shadow-free satellite image → dense-perception depth/normals/water mask → worker-side fusion + droplet/thermal erosion → six tileable PBR materials placed by slope/altitude/maps → export 16-bit height, normals, masks, GLB (`VERIFIED` README). Runs on the user's own fal key; terrains in IndexedDB.
- AAA-style demo (`blight` repo created 2026-12-07, pushed 2026-12-08; X demo post 2026-12-08 02:33 UTC): "Assets made using Tripo H3.5 and other models on fal. Characters rigged and animated by Fable 5.2 in Blender. It runs in the browser using Three.js" (`VERIFIED` post). Dec 11 breakdown thread: "You need image, video and 3D models working together for references and assets" + play link `xikhar.github.io/blight` (`VERIFIED`); his reply the same day: "This wasn't single prompt, more like a back and forth with fable." (`VERIFIED` reply extract) — an explicit anti-hype caveat worth copying.

### Actionable Takeaways for `game-slop`

1. **Distil every one-off build into a skill.** Papertrails → `papercraft`, Emberwick → `pixelcore`. Both are already installed in `.claude/skills`, `.opencode/skills`, `.agents/skills`. When a game-slop prototype finds a repeatable loop, ship it as a skill, not a paste of the prompt.
2. **Reference-as-numbers + blind critic is the quality mechanism**, not the model. Reuse the Papertrails contract verbatim-ish: locked reference → measurable targets (palette, camera, density) → one agent per component owning files → blind A/B critic in random order → revert regressions → append-only log.
3. **fal MCP inside the build** (images + *motion-reference videos whose frames become code*) is the Emberwick trick; the gist prompt is published and reusable: https://gist.github.com/xikhar/4ebdb9a8e5d01f2ada942dedaefcf525
4. **Nano Banana 3 dense-perception maps → geometry** (`playbanana3`/`terrabanana` pipelines) is a concrete image-first route to orbitable 3D; note the documented failure mode (wide landscapes tear when orbited; camera-facing interiors work best).
5. **Generate characters in separate parts before rigging** (clothes/armour ≠ body) — from his Dec 11 reply.

### Sources — xikhar

| Item | URL | Date | Label |
|---|---|---|---|
| GitHub profile | https://github.com/xikhar | fetched 2026-12-12 | VERIFIED |
| papercraft repo + README | https://github.com/xikhar/papercraft | created 2026-11-21, pushed 2026-11-28 | VERIFIED |
| Papertrails launch X thread | https://x.com/xikhar/status/2122682962647122403 | 2026-11-17 | VERIFIED (post) / CLAIMED (thread steps via AIGamer transcription https://www.aigamer.gg/games/papertrails) |
| Papertrails thread step 2 (prompt) | https://x.com/xikhar/status/2122682965247639606 | 2026-11-17 | PARTIAL (image post) |
| Paper Odyssey X post | https://x.com/xikhar/status/2129317488941048166 | 2026-12-05 | VERIFIED |
| Papercraft launch X post | https://x.com/xikhar/status/2123942862668923383 | 2026-11-21 | VERIFIED |
| pixelcore repo + v0.2.0 release | https://github.com/xikhar/pixelcore · https://github.com/xikhar/pixelcore/releases/tag/v0.2.0 | created 2026-12-04, released 2026-12-05 | VERIFIED |
| pixelcore X posts | https://x.com/xikhar/status/2128659953166725330 · https://x.com/xikhar/status/2129451259317080254 | 2026-12-04 · 2026-12-06 | VERIFIED |
| Emberwick X post | https://x.com/xikhar/status/2127443467651747840 | 2026-11-30 | VERIFIED (post) / CLAIMED ("in a day") |
| Emberwick full prompt gist | https://gist.github.com/xikhar/4ebdb9a8e5d01f2ada942dedaefcf525 | 2026-12-01 | VERIFIED |
| How It's Made: Pixel Metroidvania | https://x.com/xikhar/status/2127886539103609325 | 2026-12-01 | VERIFIED |
| AAA demo X post (Tripo/Blender) | https://x.com/xikhar/status/2130128573747036616 | 2026-12-08 | VERIFIED |
| Good-looking-games breakdown thread | https://x.com/xikhar/status/2131250562805137677 | 2026-12-11 | VERIFIED |
| "wasn't single prompt" reply | https://x.com/xikhar/status/2131411673361899609 | 2026-12-11 | VERIFIED |
| blight repo | https://github.com/xikhar/blight | created 2026-12-07, pushed 2026-12-08 | VERIFIED |
| playbanana3 repo + README | https://github.com/xikhar/playbanana3 | created 2026-12-08, pushed 2026-12-09 | VERIFIED |
| terrabanana repo + README | https://github.com/xikhar/terrabanana | 2026-12-10 | VERIFIED |
| terrabanana X post | https://x.com/xikhar/status/2130848669570355354 | 2026-12-10 | VERIFIED |
| papertrails repo · emberwick-demo · alder-reach · cybercity · splat-shader-demo | https://github.com/xikhar/papertrails · https://github.com/xikhar/emberwick-demo · https://github.com/xikhar/alder-reach · https://github.com/xikhar/cybercity · https://github.com/xikhar/splat-shader-demo | 2026-11-17 · 2026-11-30 · 2026-11-18 · 2026-10-13 · 2026-11-24 | VERIFIED (metadata/READMEs; cybercity PARTIAL — no README) |
| Own YouTube channel | — | — | **NOT FOUND** — his Dec 11 reply https://x.com/xikhar/status/2131258087063634341 says "I don't know if I can make longer videos for YouTube" |
| Third-party YouTube: papercraft Explained (AI Repos Explained) | https://www.youtube.com/watch?v=WK3Iu20ZLOE | 2026-12-05 | VERIFIED (third-party) |
| Third-party YouTube: Papercraft build walkthrough (KTG Analysis, AI-narrated disclaimer) | https://www.youtube.com/watch?v=zKbgn2oIqII | 2026-11-23 | VERIFIED (third-party) |
| Third-party YouTube: Claude Fable 5.2 games roundup incl. Emberwick (Ethan Cole) | https://www.youtube.com/watch?v=tfTyHQyrXn8 | 2026-12-04 | VERIFIED (third-party) |
| fal-channel YouTube: Tripo H3.5 game-ready character (employer channel, presenter not verified as Shikhar) | https://www.youtube.com/watch?v=Zmf1mzGo-TA | 2026-12-07 | PARTIAL |

---

## 2. fofr (`@fofrAI`)

GitHub profile (`VERIFIED`): login `fofr`, bio "Playing with models at Google DeepMind", `twitter_username: fofrAI`, 163 public repos. X bio: "Whispering to models at Google DeepMind".

### Setup & Tools

- **GitHub in-window: no new game repo.** Repo list sorted by push shows the only Oct–Dec 2026 push is `prompter.fofr.ai` (pushed_at 2026-12-07), and its in-window commits by author date (2026-10-12 → 2026-11-30) are all dependabot bumps (`VERIFIED`, `gh api` commits since/until). His Nano Banana app repos pre-date the window (`nano-banana-pro-app` 2025-12-19, `nano-banana-pro-json-studio` 2026-01-06 — context only, `VERIFIED`). Consequence: his Oct–Dec game work lives on **X, fofr.ai, and AI Studio**, not GitHub.
- **Coding agents:** Gemini 4 **Neon** and **Carbon** do the building/coding in his posts (Neon builds the sprite app and the voxel/Blender pipeline; Carbon is pointed at concepts with NB 2.1 supplying references — `VERIFIED` X posts Nov 16 / Dec 8). One fofr.ai article is explicitly agent-authored: meta author "fofr's agent (Gemini 4 Neon)", "reviewed and published by fofr" (`VERIFIED`, article bundle/RSS).
- **Image models:** Nano Banana 2.1 (`gemini-nano-banana-2.1`) for reference/turnaround sheets in November; **Nano Banana 3 (`gemini-nano-banana-3`)** from Dec 8 for native 4-channel RGBA sprites (`VERIFIED` posts). API contract in his own prompt post: `response_format.background: 'transparent'`, `mime_type: 'image/png'` (`VERIFIED`).
- **Runtime/verification stack (monstera pipeline):** Python 3 (`numpy`/`scipy`/`Pillow`), headless Blender CLI, Zig→WebAssembly (SIMD128, freestanding), Three.js/WebGL2, Playwright + headless Chromium, FFmpeg for MP4 (`VERIFIED`, article's reusable skill blocks).

### Step-by-Step Workflow

**A. Sprite Hop — photo → transparent game sprite sheet (Dec 8–9).**
Post 2026-12-08 19:41 UTC (`VERIFIED`): "You can use Neon plus Nano Banana 3 to make sprites for games from a reference image. Here's a prompt to make an app that does that:" followed by a builder prompt asking Neon for a fast web app that (1) uploads any photo as the sprite basis, (2) hides non-cliché examples in an Examples drawer, (3) lets you pick view (platformer / isometric / top-down) and action ("jump"), (4) generates a crisp transparent multi-frame sheet in parallel, (5) previews it on a clean interactive canvas with no scenery, (6) exports PNG sheet + JSON atlas. Follow-up post 2026-12-09 (`VERIFIED`): live AI Studio applet at `https://aistudio.google.com/apps/bundled/sprite_hop?fullscreenApplet=minimal` — "Feel free to make sprites and remix it." His Dec 8 reply (`CLAIMED`): the same approach "worked great with NB2.1 and it works even better with NB3" (sprite stacking context). This is the exact prompt already distilled in `docs/guides/nano-banana-3-game-stack.md`.

**B. Sprite-stacking → 360° pixel character → playable 3D room (Nov 16–19).**
1. Nov 16 (`PARTIAL`, post extract): point **Carbon** at Kimo's sprite-stacking concept, have **NB 2.1** provide reference images — works.
2. Nov 19 (`VERIFIED`, fofr.ai article "Building a 360 pixel art monstera character and taking it into 3D", RSS pubDate 2026-11-19): test the renderer first on a rally car — direct image-model slice grids *fail* (layers drift out of alignment, 1px outlines fuse into a black wall when stacked), so generate a side profile, then a 2.5k×1.5k four-view turnaround sheet instead.
3. For hollow forms (the pot), abandon carving: Neon writes palette-index voxels directly in Python (wall-thickness rule so a flared pot has no pinholes; 26-connected-component prune; leaves omit white specular dots that would read as holes). Render mixel-free: inverse-map every pixel at native 1× (256×144) instead of rotating upscaled layers; outline only after 2D depth compositing.
4. Character-ise by prompt ("give it a face… walking on its leaves, jumping, waving"): 16-frame seamless loops (idle/walk/jump/wave), expressions mapped cylindrically onto the curved pot wall.
5. To 3D: write a short character brief locking proportions/materials → NB 2.1 makes a 2K hero + four-angle turnaround → **gate: regenerate any view that drifts from the pixel sprite before opening Blender** → headless Blender builds the metric rig (named pivots, Principled BSDF, AgX), renders a motion-preview clip to measure limb-to-body clearance, checks glTF axis parity (+Y up, determinant +1), exports GLB < 2 MB → Zig-compiled Wasm physics (fixed 60 Hz, zero-allocation, SIMD128) with live IK → Three.js room with a follow camera that yields to orbit input.
6. Verify headlessly at desktop 1440×900 and mobile 390×844 (Playwright WASD/Space/F + orbit drags, zero console errors) — the article ships both reusable blocks ("360-degree pixel-art voxel character pipeline" and "Pixel-art character to playable 3D WebGL pipeline") as copy-paste agent skills (`VERIFIED`).

**C. Adjacent code-art workflow (Nov 20, `PARTIAL` relevance):** "Painting 1990s anime scenes in Python" — no image model, no textures: panels painted in code, a 3D camera warps them into depth. Useful as the inverse lesson to B (when *not* to involve an image model), listed in sources.

### Actionable Takeaways for `game-slop`

1. **Prompt-for-the-app pattern:** instead of scripting one sprite, have the coding agent build a small reusable tool (upload → view/action pickers → parallel generate → clean-canvas test → PNG+JSON export). Sprite Hop is the template; our distilled builder prompt is in `docs/guides/nano-banana-3-game-stack.md` §2.
2. **Native RGBA is the API-level win:** `gemini-nano-banana-3` + `transparent` background + PNG mime removes the chroma-key/cleanup step entirely. Verify alpha on a checkerboard preview before exporting (his app's Studio/Checker/Dark toggle).
3. **Image models are bad at slice grids, good at turnaround sheets.** Generate outside views, carve/derive geometry in code; never ask for stacked cross-sections directly.
4. **Verification gates travel across projects:** bbox/clip check (no pixel touches the canvas border), palette/alpha purity, clearance checks on motion previews, and Playwright key-press tests at desktop + phone sizes — same shape as Donchitos' handover card and xikhar's critics.
5. **His GitHub being empty in-window is itself a finding:** for fofr, the durable artefacts are X posts + fofr.ai articles (RSS), not repos. Watch `https://fofr.ai/rss.xml`, not `gh repo list fofr`, for new workflows.

### Sources — fofr

| Item | URL | Date | Label |
|---|---|---|---|
| GitHub profile / repo list | https://github.com/fofr | fetched 2026-12-12 | VERIFIED |
| prompter in-window commits (deps only) | https://github.com/fofr/prompter.fofr.ai | 2026-10-12 – 2026-11-30 | VERIFIED |
| Nano Banana sprite prompt post | https://x.com/fofrAI/status/2130387363301879969 | 2026-12-08 | VERIFIED |
| Sprite Hop AI Studio post | https://x.com/fofrAI/status/2130759957435863046 | 2026-12-09 | VERIFIED |
| NB3 prompt-guide pointer post | https://x.com/fofrAI/status/2130358628163174476 | 2026-12-08 | VERIFIED |
| Sprite-stacking/Carbon post | https://x.com/fofrAI/status/2122352675283210734 | 2026-11-16 | PARTIAL (extract) |
| Monstera pixel-to-3D article | https://fofr.ai/monstera-pixel-to-3d (RSS: https://fofr.ai/rss.xml) | 2026-11-19 | VERIFIED |
| Painting anime scenes in Python | https://fofr.ai/painting-1990s-anime-in-python | 2026-11-20 | VERIFIED |
| Own YouTube channel | — | — | **NOT FOUND** (searches returned third-party coverage only) |
| Third-party YouTube: Nano Banana 3 builds incl. fofr RGBA sprites (Shipbench) | https://www.youtube.com/watch?v=EHSJup9AGeE | 2026-12-10 | VERIFIED (third-party) |
| Third-party YouTube: Nano Banana 3 roundup incl. fofr sprite segment (AI with Amit) | https://www.youtube.com/watch?v=LJDDgGuWs8w | 2026-12-10 | VERIFIED (third-party) |

---

## 3. Donchitos (`github.com/Donchitos`)

GitHub profile (`VERIFIED`): login `Donchitos`, no bio/name, `twitter_username: null`, **exactly 1 public repo**. The repo (MIT) is the entire public footprint found in-window; a location ("Melbourne, Australia") appears in profile-page extracts (`PARTIAL`).

### Setup & Tools

- **Claude-Code-Game-Studios** — a Claude Code template: 49 agents (directors → leads → specialists, incl. engine specialists), 75 workflow skills (slash commands), hooks, path-scoped rules, `project.yaml` config (`VERIFIED`, README + local `studio/` tree: 49 agent files counted locally). Engines: **Web** (added in v1.3 as a first-class engine with three.js/Phaser/PixiJS starters; all engine folders/commands from one `.claude/engines/engines.tsv` table), **Godot 4.7**, **Unity 6.3 LTS**, **Unreal Engine 5.8** (v1.2 engine references) (`VERIFIED`, release notes). Local copy in `game-slop/studio/` is already at **v1.3.0 (2026-11-09)** (`VERIFIED`, local `studio/CHANGELOG.md`).
- **In-window releases** (`VERIFIED`, release API): **v1.2.0 — 2026-10-19** and **v1.3.0 — 2026-11-09**. (v1.1.3 was 2026-10-08 — just *before* the Oct 12 window start, excluded from in-window counts.)

### Step-by-Step Workflow

**v1.2.0 (Oct 19) — "the main path, rebuilt and tested"** (`VERIFIED`, release notes):
1. `/start`, `/create-stories`, `/story-readiness`, `/create-epics`, `/dev-story`, `/story-done` rebuilt per Anthropic skill-authoring guidance: shorter skills, rare branches in `references/`, fixed steps handed to helper scripts so the same question gets the same answer.
2. Stories carry a `## Files` section; `/dev-story` stamps screenshots with the files they prove and `/story-done` flags any that changed since.
3. Read guard refuses whole-file reads of design docs >40 KB (returns headings instead); session start checks ≤1×/day (background, opt-out) whether a newer release exists.
4. Security tightening: 34 skills previously pre-approved *any* shell command (`Bash`) — now each names only its own scripts; push checks warn on `git tag|merge`, `gh release`, `butler push`, `steamcmd`; agents never file upstream issues/PRs (drafts only).

**v1.3.0 (Nov 9) — "make me a game" becomes the main road** (`VERIFIED`, release notes + README):
1. `/prototype`: one round of ≤~8 genre questions (usual answer shown, so "you pick" works; vague idea → 2–3 one-line pitches first) → one-page `design/game-brief.md` keeping the user's words verbatim + Keep / Avoid / Out-of-scope lines. User approves ("Build it") before anything is written.
2. Build: browser game in `prototypes/<name>/`, opens with a double-click; no emoji art, no copying another game, not trivially easy.
3. Check before handover: headless browser presses a few keys, screenshot compared with the brief, every brief line marked built/missing/broken/not-assessed; handover card ends "Not yet played by a person" and lists what was guessed.
4. Change by asking: each change is checked against the brief's Keep/Avoid lines, lightly re-checked, and landed as one revertible commit. Tuning adds a slider panel over `config.js` (`?tune`).
5. Grow: on PROCEED the one-shot becomes a Vite + TypeScript project (data files, tests, seeded run) and takes **one feature a sitting**, re-playing the same seed after each. Stories/epics/gates only on request ("studio mode" = the 49-agent + `team-*` pipelines + document ladder, renamed as such in 1.3).
6. New `/cut` skill (cuts + polish list to finish); `one-shot-share.sh` for a clean shareable copy; `/prototype --from <path>` imports an existing browser game.
   - `CLAIMED`/author-reported limits, stated in the release itself: blind comparison picked the questionnaire brief over a hand-written brief for all 3 ideas tried; growing was shown on one game (six stories); the engine route and deepening one design system are *built but not yet shown in a test like these*.

**Post-1.3 direction (GitHub Discussion #182, 2026-11-13)** (`VERIFIED`, discussion body): Donchitos reports his own small tests — a good short brief mattered most; heavy agent chains/document ladders cost 2–4× more and did not improve small games; a short rule set matched the full studio for less — with the explicit caveat "my own small tests, with me as the judge… a direction and not as proof", citing Anthropic's multi-agent guidance. Next major: structure follows game size (small = short rules only; medium adds milestones/locked look/decision log/bug list; large adds cross-system contracts), more engines, and multi-agent-tool support (Claude Code + Codex mainly tested; OpenCode/Cursor/Antigravity lighter checks), with the full studio retained and every default-path part required to earn its place against plain AI. 1.3 remains supported meanwhile.

**End-to-end engine path (studio mode, pre-1.3 docs):** `/setup-engine` → `/brainstorm` → concept/systems/GDDs/ADRs under rigor tiers (`minimal` default since 1.1; `standard`/`full` add `/gate-check` per phase) → `/create-epics` → `/create-stories` → `/dev-story` → `/story-done`, with `team-*` pipelines for combat/UI/polish etc. (`VERIFIED`, `docs/WORKFLOW-GUIDE.md` in repo).

### Actionable Takeaways for `game-slop`

1. **Adopt the v1.3 default path verbatim for prototypes:** questions → one-page brief with Keep/Avoid/Out-of-scope → double-click build → scripted check vs brief → "Not yet played by a person" handover. `studio/` here is already v1.3.0 — no upgrade needed; note the v1.2→v1.3 `settings.json` hook-form changes in `studio/UPGRADING.md` if local settings were edited.
2. **Weight process by size (his Nov 13 lesson, now the roadmap):** brief + short rules for small games; reserve the 49-agent studio mode for work that proves it beats plain AI on a seeded comparison. This directly matches game-slop's "small games, playable prototypes" scope — default to `minimal` rigor.
3. **Evidence discipline to steal:** story `## Files` + screenshot stamps that go stale when code changes; read guard for >40 KB docs; skills pre-approving only the commands they run.
4. **Web is now an engine in the template** (three.js/Phaser/PixiJS starters, single `engines.tsv`) — fits the Phaser install in this repo's `package.json`; engine projects (Godot/Unity/Unreal) drop to the same brief→build→check loop.
5. **Watch the next major's cross-agent support** (Codex/OpenCode/Cursor) before extending the template further — it is announced direction (`CLAIMED`, discussion), not shipped.

### Sources — Donchitos

| Item | URL | Date | Label |
|---|---|---|---|
| GitHub profile (1 repo, no Twitter handle) | https://github.com/Donchitos | fetched 2026-12-12 | VERIFIED |
| Repo + README (v1.3 state) | https://github.com/Donchitos/Claude-Code-Game-Studios | created 2026-02-12, pushed 2026-11-09 | VERIFIED |
| v1.2.0 release | https://github.com/Donchitos/Claude-Code-Game-Studios/releases/tag/v1.2.0 | 2026-10-19 | VERIFIED |
| v1.3.0 release | https://github.com/Donchitos/Claude-Code-Game-Studios/releases/tag/v1.3.0 | 2026-11-09 | VERIFIED |
| Workflow guide (`/start` paths, rigor tiers) | https://github.com/Donchitos/Claude-Code-Game-Studios/blob/main/docs/WORKFLOW-GUIDE.md | main branch, fetched 2026-12-12 | VERIFIED |
| "Where Claude Code Game Studios is heading" discussion | https://github.com/Donchitos/Claude-Code-Game-Studios/discussions/182 | 2026-11-13 | VERIFIED |
| Local installed copy version | `studio/CHANGELOG.md` ([1.3.0] — 2026-11-09) in this repo | 2026-11-09 | VERIFIED |
| Own X account/posts | — | — | **NOT FOUND** (GitHub lists no handle; search surfaced only third-party posts, e.g. https://x.com/Cipher_twt/status/2117961811588689933 on 2026-11-04) |
| Own YouTube channel | — | — | **NOT FOUND** |
| Third-party YouTube: 49-agent studio measured (AI Repos Explained) | https://www.youtube.com/watch?v=9j1ktahJHF4 | 2026-11-02 | VERIFIED (third-party) |
| Third-party YouTube: studio walkthrough, 1-page vs 30-docs (AI & Tech Today) | https://www.youtube.com/watch?v=NhIijMo01Gw | 2026-10-30 | VERIFIED (third-party) |
| Third-party YouTube: zero-asset one-line game demo (claudical) | https://www.youtube.com/watch?v=wUwruXgFquc | 2026-10-27 | VERIFIED (third-party) |
| Third-party YouTube: solo Godot build in VS Code (Deep Vector) | https://www.youtube.com/watch?v=cDQ9yQk23qw | 2026-11-02 | VERIFIED (third-party; video notes it is dramatized) |
| Third-party YouTube: one-prompt vs studio segment (Jack Roberts) | https://www.youtube.com/watch?v=UE9r6S8Je0 | 2026-11-20 | VERIFIED (third-party) |

---

## Cross-creator synthesis (for game-slop)

- **Same loop, three altitudes.** xikhar: reference→measure→blind-critic loops inside one build, then packaged as a *style skill*. fofr: agent builds the *tool*, image model fills it, code gates verify it. Donchitos: adds the *process shell* (brief, gates, one-commit changes, seeded replays) and is now publicly trimming it back toward brief+rules. The shared, proven core is: **locked reference/brief → build → independent check against that reference → fix loop → human plays last.**
- **Models specialize; don't homogenize.** Fable/Opus (code+critique), Neon/Carbon (tool-building), Nano Banana 3 (transparent sprites + dense-perception maps), Tripo (3D parts), fal MCP (media inside the agent loop). game-slop already has the fal/Nano Banana 3 route documented (`docs/guides/nano-banana-3-game-stack.md`) and the two xikhar skills installed; the missing piece worth adding is Donchitos' v1.3 handover/check step around xikhar/fofr-style builds.
- **Everybody's "one prompt" demo is actually a loop.** xikhar's own Dec 11 correction ("back and forth with fable"), fofr's gate-and-regenerate steps, and Donchitos' blind-test caveats all say the same thing: budget for iteration rounds, keep an append-only log/status file, and revert regressions.
