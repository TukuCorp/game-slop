# Creator Game-Making Setups & Workflows (Oct–Dec 2026)

Synthesized from 3 parallel `/necro` research lanes (`gs-xikhar-fofr.md`, `gs-kevin-dabit.md`, `gs-phaser-ue.md`) covering GitHub, X, and YouTube between **2026-10-12 and 2026-12-12**. Evidence labels (`VERIFIED`, `CLAIMED`, `PARTIAL`, `NOT FOUND`) are preserved from the lane reports.

## 1. Creator Overview

| Creator | Primary Channels (Oct–Dec 2026) | Core Stack | Signature Workflow |
|---|---|---|---|
| **xikhar** (`@xikhar`, `github.com/xikhar`) | GitHub, X (own YouTube: `NOT FOUND`) | Claude Fable 5.2 / Opus 5.5, Three.js / WebGL2, `fal` MCP, Nano Banana 3 (`dense-perception`, `layer-decomposition`), Tripo H3.5, `papercraft` & `pixelcore` skills | Locked reference → measure palette/camera targets → fan out component subagents → blind A/B critic → revert regressions → package repeatable loop as a skill (`VERIFIED`) |
| **fofr** (`@fofrAI`, `github.com/fofr`, `fofr.ai`) | X, `fofr.ai` blog/RSS (GitHub game repos & own YouTube: `NOT FOUND` in-window) | Gemini 4 Neon & Carbon, Nano Banana 2.1 / 3 (`gemini-nano-banana-3` native RGBA), Python voxel synth, headless Blender, Zig→Wasm, Three.js, Playwright | Prompt agent to build a small reusable *tool* (e.g., Sprite Hop) → turnaround sheets (not slice grids) → deterministic gates (bbox, alpha, clearance, Playwright desktop+mobile) (`VERIFIED`) |
| **Donchitos** (`github.com/Donchitos`) | GitHub (`Claude-Code-Game-Studios` v1.2/v1.3, Discussion #182; own X/YouTube: `NOT FOUND`) | Claude Code (49 agents, 75 skills), Web (Three.js/Phaser/PixiJS), Godot 4.7, Unity 6.3 LTS, Unreal 5.8 | v1.3 default: ≤8 genre questions → 1-page `design/game-brief.md` (Keep/Avoid/Out-of-scope) → double-click browser build → headless check vs brief → 1-commit changes; weight process by game size (`VERIFIED`) |
| **Kevin Ngo** (`@kevin_t_ngo`, `github.com/kevintngo`) | X (video breakdowns), GitHub (`starglade`, `last-lantern`, `game-dev-guide`, `hollowcore`, `ashgate`; own YouTube: `NOT FOUND`) | Claude Fable 5.2 / Opus 5.5, `fal` Nano Banana 3 (`/edit`, `/segment`, `/layer-decomposition`, `/dense-perception`), GPT Image 2.6, SAM 3, ElevenLabs via `fal`, TypeScript/Vite/WebGL2 | Director's-brief prompt → 1 style-key painting sent as reference on every `fal` call → flat-colour layout sketch → paint-over → SAM snap → measured pixelise/OKLab palette/atlas → spectrogram-painted SFX → headless bot matches (`VERIFIED` repos / `CLAIMED` steps) |
| **Nader Dabit** (`@dabit3`, `github.com/dabit3`) | X, GitHub gist (YouTube `@naderdabit` had no Oct–Dec uploads: `NOT FOUND`) | GPT-6.3 Astra, `fal` Nano Banana 3, Hunyuan3D + Trellis, Devin cloud GPUs (T4 / AWS `g6.2xlarge` L4), ElevenLabs, Devin Bots + iMessage | Phone/iMessage steering → producer bot (`SuperJenny`) coordinates specialist bots → separate build box vs GPU playtest box (`xdotool` + `ffmpeg`) → before/after screenshots + gameplay video back to human (`VERIFIED` gist/posts / `CLAIMED` stack) |
| **Richard Davey / Phaser** (`@photonstorm`, `github.com/phaserjs`, `@PhaserYouTube`) | GitHub, X, `phaser.io`, YouTube `@PhaserYouTube` (personal Davey tutorials: `NOT FOUND`) | Phaser `4.3.0` "Arrakis" (World3D, Full SDF Graphics/Shapes, Sky), 33 official skills (`phaserjs/skills` & `node_modules/phaser/skills/`), Docs MCP (`https://phaser.io/oss/docs/mcp`) | `npm install phaser` + `npx skills add phaser.io` + connect Docs MCP → write idiomatic v4 (no v3 `preFX`) → use SDF shapes/gradients or World3D → verify against 2,760+ live examples (`VERIFIED`) |
| **chongdashu** (`@chongdashu`, `github.com/chongdashu`, YouTube `@AIOriented`) | GitHub (`unreal-5.9-skill` v3.4.0 + devlogs), X, YouTube `@AIOriented` | Unreal Engine 5.9 Preview built-in MCP (`http://127.0.0.1:8000/mcp`), `AllToolsets` + `PythonScriptPlugin`, Claude Code / Gemini 4 Neon / Antigravity, Tripo/Meshy, Blender, ElevenLabs | Make the game drivable first (cvar twins + simulated keys/pads/touch + staging hooks + soaks) → `.glb` import at origin → C++ `UAnimInstance` → measure captures/logs → package early per target (`VERIFIED`) |

---

## 2. Shared Patterns Across All 7 Creators

1. **Reference / Brief First, Code Second**: Every workflow starts with a locked artifact before writing game code — a 1-page `game-brief.md` (Donchitos), a style-key painting carried on every API call (Kevin Ngo), a measured reference image (xikhar), or a turnaround sheet (fofr).
2. **Verification Is a Loop, Not a Prompt**: Every "one-prompt" demo is actually an automated or semi-automated loop: blind A/B critics (xikhar), Playwright key-press + bbox/clearance gates (fofr), headless bot matches (Kevin Ngo), `xdotool` + `ffmpeg` GPU playtests (Nader Dabit), or cvar-driven soaks + packaged screenshots (chongdashu).
3. **Right-Sized Process**: Donchitos's Nov 13 finding (Discussion #182) matches solo/prototype work here: a short brief + tight rules beats heavy 49-agent chains for small games; escalate to full studio mode only when scope justifies it.
4. **Image-Model Tricks That Actually Work**:
   - Use `gemini-nano-banana-3` native 4-channel RGBA (`response_format.background: 'transparent'`, `mime_type: 'image/png'`) to skip chroma-key cleanup (fofr).
   - Generate turnaround sheets or flat-colour layout sketches painted over by the model — never ask image models for stacked cross-sections directly (fofr, Kevin Ngo).
   - For diorama 3D, `/layer-decomposition` (occlusion fill) + `/dense-perception` (`metric_depth` + `surface_normals`) from Nano Banana 3 turns one painting into a relightable 3D scene (xikhar, Kevin Ngo).

---

## 3. Immediate Setup Commands for `grid-breaker`

- **Phaser 4.3 Docs MCP** (verified live POST JSON-RPC endpoint):
  ```bash
  claude mcp add --transport http phaser-docs https://phaser.io/oss/docs/mcp
  ```
- **Phaser 4.3 Official 33 Skills** (already on disk at `node_modules/phaser/skills/`, or install via CLI):
  ```bash
  npx skills add phaser.io
  # or Antigravity plugin:
  agy plugin install https://github.com/phaserjs/skills
  ```
- **Unreal 5.9 MCP** (already installed in `.claude/skills/unreal-5-9`, `.opencode/skills/unreal-5-9`, `.agents/skills/unreal-5-9`):
  - Enable `ModelContextProtocol`, `AllToolsets`, and `PythonScriptPlugin` in `.uproject` (`TargetAllowList: ["Editor"]`).
  - Point `.mcp.json` to `http://127.0.0.1:8000/mcp`.

---

## 4. Full Lane Reports (Audit Trail)
- [gs-xikhar-fofr.md](../../gs-xikhar-fofr.md) — xikhar, fofr, Donchitos
- [gs-kevin-dabit.md](../../gs-kevin-dabit.md) — Kevin Ngo, Nader Dabit
- [gs-phaser-ue.md](../../gs-phaser-ue.md) — Richard Davey / Phaser 4.3, chongdashu / Unreal 5.9
