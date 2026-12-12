# Brief: gs-phaser-ue — Game-Making Setup & Workflows (Oct–Dec 2026)

## Context
We are building a game-dev setup in `C:/Users/tukum/Downloads/game-slop`. Three parallel lanes are researching the game-making setups and workflows (within the past 1–2 months: **Oct 12, 2026 – Dec 12, 2026**) of creators from our bookmarks and GitHub stars:
- **This lane (`gs-phaser-ue`)**: **Richard Davey / Phaser** (`@photonstorm`, `github.com/phaserjs`) and **chongdashu** (`github.com/chongdashu`, Unreal 5.9 MCP skill).
- Other lanes (DO NOT cover): `xikhar`, `fofr`, `Donchitos`, `kevin_t_ngo`, `dabit3`.

## Tasks
For each of the 2 creators (**Richard Davey / Phaser**, **chongdashu**), search their **GitHub**, **X (Twitter)**, and **YouTube** for game-making setups, AI agent workflows, MCP servers, skills, and tutorials from **Oct–Dec 2026**:
1. **Richard Davey / Phaser (`@photonstorm`, `phaserjs`)**:
   - Phaser 4.3 "Arrakis" release: World3D, Full SDF Graphics/Shapes, performance updates.
   - How to connect the official **Phaser 4 Docs MCP server** and install the **33 official Phaser 4 agent skills** (exact URLs, repos, install commands).
   - Recent Phaser YouTube videos or tutorials (Oct–Dec 2026).
2. **chongdashu (`chongdashu/unreal-5.9-skill`)**:
   - Unreal Engine 5.9 Preview + built-in Unreal MCP server workflow, setup, packaging, and agent playtesting patterns.
   - Any other recent GitHub repos, X posts, or YouTube demos from Oct–Dec 2026.

## Evidence Rules
- Label every claim: `VERIFIED` (primary source URL + date), `CLAIMED` (creator's own post/README), `PARTIAL`, `NOT FOUND`, or `UNVERIFIED`.
- `NOT FOUND` is acceptable and preferred over guessing. Do not invent URLs, repos, or dates.
- Use `gh` CLI for GitHub and web search/fetch for X/YouTube.

## Output Spec
Write `C:/Users/tukum/Downloads/game-slop/gs-phaser-ue.md` with:
- A summary table (Creator | Channels Found | Key Game Tools/Repos | Core Workflow | Date Range)
- One section per creator with:
  - Setup & Tools (exact MCP URLs, skill install commands, engine setup)
  - Step-by-Step Workflow
  - Actionable Takeaways for `game-slop`
  - Sources (with URLs, dates, and evidence labels)

## Done When
- `gs-phaser-ue.md` exists, covers both creators, has concrete URLs/dates for every `VERIFIED`/`CLAIMED` item, and marks missing channels as `NOT FOUND`.

## Mandatory Last Action
Run:
```bash
hc send t1q4 "gs-phaser-ue finished: 2 creators, file gs-phaser-ue.md"
```
