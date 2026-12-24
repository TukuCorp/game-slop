# Photonstorm & Thomas Ricouard (Dimillian) — Insights, Skills & Sample Game Projects

Extracted from GitHub (`photonstorm`, `Dimillian`) and X (`@photonstorm`, `@Dimillian`) on 2026-12-13.

## 1. Richard Davey (`@photonstorm` / `github.com/photonstorm`)

### Key Tools & Skills
- **`photonstorm/scanline`** (`2026-11-19`) — https://github.com/photonstorm/scanline
  - AI-driven browser for debugging WebGL and WebGPU rendering, shared with a human.
  - Injects a probe before page script in Chromium; lets an agent pause at a frame boundary, step frame-by-frame, send input, and read back exactly what the GPU drew.
  - Exposes both CLI and MCP server front ends, plus `.claude-plugin` and `skills/`. Builds and passes tests on Windows 11 (x64) and macOS.
- **`photonstorm/grip`** (`2026-11-25`) — https://github.com/photonstorm/grip
  - Zero-dependency (~10 KB gzipped) 2D/3D game camera director (`Director`, `follow`, shot blending/sequencing, teleport detection). Renderer-agnostic: outputs `view.position`, `view.rotation`, `view.fov`, `view.size`, `view.shift`.
- **Phaser 4.3 "Arrakis" + 33 Official Skills + Docs MCP** (already installed in `grid-breaker`).

### X Insights (Nov–Dec 2026)
- **Model handoff** (`2026-11-26`, [post](https://x.com/photonstorm/status/2125914526705160670)): Started a game in Gemini 4 Neon (strong workhorse, needs handholding), then moved to Opus 5.5 for the final 20% visual refinement and gameplay changes.
- **GPT-6.3 Astra one-shot tests** (`2026-12-12`, [post](https://x.com/photonstorm/status/2131754666216055165)): Tested `racket.sixfingerpunch.com` — single prompt starting from Pong with no steering; Astra built an unhinged, full-featured game.

### Sample Projects
- `photonstorm/web-game-samples` — https://github.com/photonstorm/web-game-samples
- `photonstorm/devvit-template-phaser` — https://github.com/photonstorm/devvit-template-phaser
- `photonstorm/pachinko1` — https://github.com/photonstorm/pachinko1

---

## 2. Thomas Ricouard (`@Dimillian` / `github.com/Dimillian`, OpenAI Codex team)

### Key Skills (`Dimillian/Skills`, 4,056★)
Repo: https://github.com/Dimillian/Skills
- **General / Agentic Dev Skills** (useful across any game repo):
  - `bug-hunt-swarm`, `review-swarm`, `orchestrate-batch-refactor`, `project-skill-audit`, `review-and-simplify-changes`, `react-component-performance`
- **Apple / Swift Skills**:
  - `swift-concurrency-expert`, `swiftui-performance-audit`, `swiftui-ui-patterns`, `swiftui-view-refactor`, `swiftui-liquid-glass`, `ios-debugger-agent`, `macos-spm-app-packaging`

### Sample Game Projects for Reference
| Repo | Stack | Why It's Worth Referencing |
|---|---|---|
| [`Dimillian/Evergrow`](https://github.com/Dimillian/Evergrow) (143★) | Browser (TypeScript/Web) + Game Boy Color (`chromatic/`) + Android (`docs/android-thor.md`) | Gothic top-down 2D ARPG (Diablo/PoE inspired) with classless skill tree, procedural wilderness, keyboard/gamepad/touch controls, and multi-target ports from one codebase. |
| [`Dimillian/PokeSwift`](https://github.com/Dimillian/PokeSwift) (362★) | Swift / SwiftUI (macOS) + `pret/pokered` disassembly | Deterministic content-extraction pipeline (`./scripts/extract_red.sh`) + runtime telemetry traces for automated agent debugging & validation. |
| [`Dimillian/verdite1`](https://github.com/Dimillian/verdite1) | Native C/C++ (Windows/Linux/Android) | AI-driven native PC port of King's Field (JP) from decompilation (`sushi-shi/kings-field-decomp`) with widescreen, AO, Z-buffer, and translation support. |
| [`Dimillian/ASCIIBlo`](https://github.com/Dimillian/ASCIIBlo) (8★) | Rust | ASCII Diablo roguelike — compact reference for terminal/ASCII RPG loops. |
| [`Dimillian/SwiftyDungeon`](https://github.com/Dimillian/SwiftyDungeon) (42★) & [`SwiftyRoguelike`](https://github.com/Dimillian/SwiftyRoguelike) (11★) | Swift | Small dungeon/roguelike prototypes. |

### X Insights (Dec 2026)
- **Persistent-mode agent workflows with GPT-6.3 Astra** (`2026-12-12`):
  - Building **Afterlight** (photorealistic backroom pool simulator) and **Dark Veil** (`playdarkveil.com`).
  - Asking 6.3 in persistent mode to record new trailers and checking the storyboard while it continues working ([post](https://x.com/Dimillian/status/2131789391739904391)).
  - Rapid 360°/environment prototyping ("pulled that 360 in 2 hours"), noting local MacBook Air GPU limits for heavy real-time shaders ([post](https://x.com/Dimillian/status/2131786325330448414)).
