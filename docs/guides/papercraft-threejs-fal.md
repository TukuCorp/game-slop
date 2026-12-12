# Papercraft + Three.js + fal Game Workflow

Distilled from Shikhar (`@xikhar`) "Paper Odyssey" post (Dec 2026).
Source: https://x.com/xikhar/status/2129317488941048166

## Stack
- **Coding Agent**: Opus 5.5 (or Claude / Gemini coding agent)
- **3D Engine**: `three.js`
- **Style & Scene Skill**: `papercraft` (already installed in `.claude/skills/papercraft`, `.opencode/skills/papercraft`, and `.agents/skills/papercraft`)
- **Asset Generation**: `fal` (for textures/sprites/illustrations when needed; `papercraft` also works procedurally with no image generation)

## Quick Start
- Load the `papercraft` skill before building any pop-up diorama, storybook world, or cut-out paper game.
- For lit, layered 2D pixel-art games with a zero-dependency WebGL2 engine, use the installed `pixelcore` skill instead.
