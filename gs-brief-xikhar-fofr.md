# Brief: gs-xikhar-fofr — Game-Making Setup & Workflows (Oct–Dec 2026)

## Context
We are building a game-dev setup in `C:/Users/tukum/Downloads/game-slop`. Three parallel lanes are researching the game-making setups and workflows (within the past 1–2 months: **Oct 12, 2026 – Dec 12, 2026**) of creators from our bookmarks and GitHub stars:
- **This lane (`gs-xikhar-fofr`)**: `xikhar` (`@xikhar`, `github.com/xikhar`), `fofr` (`@fofrAI`, `github.com/fofr`), and `Donchitos` (`github.com/Donchitos`).
- Other lanes (DO NOT cover): `kevin_t_ngo`, `dabit3`, `photonstorm`/Phaser, `chongdashu`.

## Tasks
For each of the 3 creators (`xikhar`, `fofr` / `@fofrAI`, `Donchitos`), search their **GitHub**, **X (Twitter)**, and **YouTube** (if they have a channel or talks/demos) for game-making setups, tools, repos, skills, prompts, and workflows from **Oct–Dec 2026**:
1. **xikhar**: `papercraft`, `pixelcore`, Paper Odyssey (`Opus 5.5 + three.js + papercraft + fal`), any other game repos, X posts, or YouTube demos.
2. **fofr (`@fofrAI`)**: Nano Banana 3 (`gemini-nano-banana-3`) RGBA sprite workflows, Sprite Hop AI Studio applet, Replicate/fal/AI Studio game asset workflows, GitHub repos, YouTube videos.
3. **Donchitos**: `Claude-Code-Game-Studios` setup, recommended engine/workflow patterns, recent updates/releases (Oct–Dec 2026), X/YouTube walkthroughs if any.

## Evidence Rules
- Label every claim: `VERIFIED` (primary source URL + date), `CLAIMED` (creator's own post/README), `PARTIAL`, `NOT FOUND`, or `UNVERIFIED`.
- `NOT FOUND` is acceptable and preferred over guessing. Do not invent URLs, repos, or dates.
- Use `gh` CLI for GitHub (`gh api`, `gh repo list`) and web search/fetch for X/YouTube.

## Output Spec
Write `C:/Users/tukum/Downloads/game-slop/gs-xikhar-fofr.md` with:
- A summary table (Creator | Channels Found | Key Game Tools/Repos | Core Workflow | Date Range)
- One section per creator with:
  - Setup & Tools (models, engines, CLIs, skills, MCPs)
  - Step-by-Step Workflow (from idea to playable build / assets)
  - Actionable Takeaways for `game-slop`
  - Sources (with URLs, dates, and evidence labels)

## Done When
- `gs-xikhar-fofr.md` exists, covers all 3 creators, has concrete URLs/dates for every `VERIFIED`/`CLAIMED` item, and marks missing channels as `NOT FOUND`.

## Mandatory Last Action
Run:
```bash
hc send t1q4 "gs-xikhar-fofr finished: 3 creators, file gs-xikhar-fofr.md"
```
