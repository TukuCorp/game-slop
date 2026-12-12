# Brief: gs-kevin-dabit — Game-Making Setup & Workflows (Oct–Dec 2026)

## Context
We are building a game-dev setup in `C:/Users/tukum/Downloads/game-slop`. Three parallel lanes are researching the game-making setups and workflows (within the past 1–2 months: **Oct 12, 2026 – Dec 12, 2026**) of creators from our bookmarks and GitHub stars:
- **This lane (`gs-kevin-dabit`)**: **Kevin Ngo** (`@kevin_t_ngo`) and **Nader Dabit** (`@dabit3`).
- Other lanes (DO NOT cover): `xikhar`, `fofr`, `Donchitos`, `photonstorm`/Phaser, `chongdashu`.

## Tasks
For each of the 2 creators (**Kevin Ngo** `@kevin_t_ngo`, **Nader Dabit** `@dabit3`), search their **X (Twitter)**, **GitHub**, and **YouTube** for game-making setups, technical breakdowns, repos, tools, models, and workflows from **Oct–Dec 2026**:
1. **Kevin Ngo (`@kevin_t_ngo`)**:
   - Single-image → 3D playable scene with Nano Banana 3 on `fal` (Monkey King cloud/crystals breakdown).
   - Pixel-art battle arena game with Nano Banana 3 on `fal` (map, characters, spells, and image-to-SFX trick).
   - Any GitHub repos, blog posts, or YouTube videos explaining his exact pipeline and tools.
2. **Nader Dabit (`@dabit3`)**:
   - His AI gaming stack (GPT-6.3 Astra, `fal` Nano Banana 3, Hunyuan3D, Trellis, Devin GPUs for Unity/Unreal/Godot, ElevenLabs, mobile/iMessage workflow).
   - Any GitHub repos, YouTube tutorials, or X threads from Oct–Dec 2026 detailing how he wires these tools together.

## Evidence Rules
- Label every claim: `VERIFIED` (primary source URL + date), `CLAIMED` (creator's own post/README), `PARTIAL`, `NOT FOUND`, or `UNVERIFIED`.
- `NOT FOUND` is acceptable and preferred over guessing. Do not invent URLs, repos, or dates.
- Use `gh` CLI for GitHub and web search/fetch for X/YouTube.

## Output Spec
Write `C:/Users/tukum/Downloads/game-slop/gs-kevin-dabit.md` with:
- A summary table (Creator | Channels Found | Key Game Tools/Repos | Core Workflow | Date Range)
- One section per creator with:
  - Setup & Tools (models, engines, APIs, CLIs, MCPs)
  - Step-by-Step Workflow (exact pipeline steps from their breakdowns)
  - Actionable Takeaways for `game-slop`
  - Sources (with URLs, dates, and evidence labels)

## Done When
- `gs-kevin-dabit.md` exists, covers both creators, has concrete URLs/dates for every `VERIFIED`/`CLAIMED` item, and marks missing channels as `NOT FOUND`.

## Mandatory Last Action
Run:
```bash
hc send t1q4 "gs-kevin-dabit finished: 2 creators, file gs-kevin-dabit.md"
```
