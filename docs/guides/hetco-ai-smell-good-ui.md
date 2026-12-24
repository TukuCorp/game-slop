# The AI Smell of Good UI — HetcoGames

Distilled from the 3-essay series “On AI, taste and making games” (Part 3 is the UI essay), checked 2026-12-13.
Sources: [Part 1 — AI Is a Tool, Not a Game Designer](https://hetcogames.github.io/game-design-articles/articles/ai-is-a-tool-not-a-game-designer/) · [Part 2 — The Same Invisible Collaborator](https://hetcogames.github.io/game-design-articles/articles/the-same-invisible-collaborator/) · [Part 3 — The AI Smell of Good UI](https://hetcogames.github.io/game-design-articles/articles/the-ai-smell-of-good-ui/) · [essay index](https://hetcogames.github.io/game-design-articles/articles/)

## Author & GitHub — what actually exists

- **Author**: the essays are published under the name **HetcoGames**. Part 1 says the author has made games for ~30 years and worked most of that time as a software developer in other industries (`CLAIMED`, Part 1).
- **GitHub**: [github.com/HetcoGames](https://github.com/HetcoGames) is an **organization** (created 2026-08-07 per the GitHub API). Its public profile states “This organization has no public repositories” and `public_repos: 0` (`VERIFIED`, API + profile page, 2026-12-13).
- **No installable repo or agent skill to add**: unauthenticated API calls for `HetcoGames/game-design-articles` and `HetcoGames/hetcogames.github.io` return 404, so the Pages sources are private/unlisted — do not cite them as public repos (`NOT FOUND` as public repos).
- **Live Pages projects (public, reusable as examples)**:
  - `game-design-articles/` — the essay series itself. Implementation: static JS shell (`js/site.js` + `marked@15`), Markdown bodies at `md/Gaming articles (1..3).md`, series index in `js/articles.js`, and Part 3’s screenshot montage injected after the paragraph whose text matches `figure.after`.
  - [`Music_Lab/`](https://hetcogames.github.io/Music_Lab/) — a downloadable procedural-music engine (see Examples). Header names the copyright holder: **Simon Johnson, © 2026**.
- Community discussion of Part 3: [r/aigamedev — “Please don’t let your UI look like this!”](https://www.reddit.com/r/aigamedev/comments/1yis0jr/please_dont_let_your_ui_look_like_this/).

## Core insights (Part 3)

1. **AI raised the floor and flattened the ceiling at once.** Competent indie UI is now cheap — disciplined spacing, clear hierarchy, working typography — and the same solution keeps recurring: dark background, slightly lighter translucent panels, 1px low-contrast borders, rounded corners, clean sans-serif, muted secondary text, one accent colour, sometimes blur/glow behind panels. Individually defensible; together they are a fingerprint. The article’s montage figure (9 screenshots listed in `articles.js`) is captioned **“10 games, but one UI design.”**
2. **The default looks good because it was inherited from SaaS.** Dark surfaces, modular cards and restrained type are what dashboards/analytics/dev tools use to feel polished, neutral and trustworthy. Carried into a game unchanged, the result reads expensive and commercial rather than belonging to that game.
3. **Good UI and distinctive UI solve different problems.** Product UI often should disappear behind the task; a game interface is part of the experience and can feel industrial, bureaucratic, mechanical, childish, luxurious or crude, and can borrow the world’s fictional technology. A generic glass panel organises information fine but wastes that.
4. **Transferability is the warning sign.** If an upgrade screen could move, unchanged, between a survival game, a space-strategy game and a productivity dashboard (logo/text swapped), it has not absorbed enough of its own game.
5. **Cards have become a substitute for structure.** Cards-in-cards with border + radius + padding establish hierarchy reliably, but separation can also come from typography, position, negative space, lines, texture, illustration, or elements already in the world.
6. **Cheap art removes a historically useful constraint.** Limited budgets forced choices — pixel art, silhouettes over detailed animation, limited palettes for coherence, procedural over bespoke, repetition/abstraction as style. When filling every inventory/portrait/illustration slot costs ~nothing, deciding what stays empty becomes part of the design.
7. **Identity = a few deliberate rules, repeated.** Colour with assigned meanings, recurring geometry, border treatment (structural vs decorative), spacing, icon style, typeface, and state treatments (selected/disabled/danger). No single choice needs to be dramatic; consistency creates the language.
8. **Typography and motion carry character before decoration does.** Typeface/weight/casing/tracking/number treatment can read military, archival, industrial, playful or luxurious; a distinctive display face + restrained body face is enough. Motion has a default web vocabulary (fade in, slide up, hover slightly, ease out) that makes a game feel like a product app — mechanical interfaces can snap/lock, values can roll, unstable tech can flicker/hesitate, calm games can drop motion.
9. **The strongest UI language is generated by the game itself.** Reuse its shapes, materials, behaviours and mechanics: cube-based mining → cube inventory/progress geometry; logistics → manifests, shipping labels, route diagrams; obsolete computing → period type/spacing/imperfections; stacking → stacking UI; excavation → layered reveals; networks → nodes/connections instead of tabs. Full diegesis is unnecessary — a little shared visual DNA is enough.
10. **Keep conventions where they earn it.** Standard controls, readable type, familiar settings patterns and accessibility conventions remove friction. Originality should be concentrated on the small set of repeated decisions that say “this game”; making everything strange to prove authorship is the opposite failure.
11. **Polish is becoming the non-differentiating baseline.** As execution gets cheap, what is scarce is taste: limiting the vocabulary, connecting UI to world, deciding what deserves art, and holding those decisions across every screen.

## Lessons from the wider series (Parts 1–2)

- **“AI smell” = a decision that feels statistically obvious rather than deliberately chosen** — not proof AI was used, and not necessarily a bad decision. The diagnostic question is “why is this here?”, not “did AI make this?”
- **Bring the thesis/strange bit yourself; use AI to challenge and explore, not to supply the point of view.** Generic prompt (“design an asteroid-mining incremental”) lets the model fill the space (valuable ore tiers); an opinionated one (hundreds of thousands of mineable cubes, geology-driven strategy, material-dependent explosions) gives it something distinctive to work on. Rejection is a core skill: generate ~20 options, reject ~19, combine/push the rest somewhere stranger.
- **Convergence without copying (“the same invisible collaborator”).** Independent devs consulting similar models arrive at similar prestige loops, currencies, rarity tiers and interfaces — with no shared asset or code fingerprint, so the common influence is hard to see. Decide explicitly which choices to commoditise (save/auth/architecture conventions) and which carry identity.
- **Personal inputs are the creative distance**: lived experience, obscure/half-remembered games, local culture, specialist hobbies, self-imposed constraints. The model already knows the conventions; what differs is what you bring before it fills gaps.

## Skills — reusable exercises & checks from Part 3

No agent skill package exists on the author’s GitHub (`NOT FOUND`, above); the transferable skills are the article’s own labelled exercises:

1. **Logo test** — screenshot a main screen, remove logo/title/obvious artwork; if a player familiar with the game still can’t identify it, pick 2–3 elements to carry more identity.
2. **Remove every card** — rebuild one screen’s hierarchy with typography, spacing, position, lines, illustration or world elements; re-add containers only where framing is genuinely needed.
3. **Cut the art budget by 90%** — assume only 1/10 of planned bespoke art survives; decide what dies, goes symbolic/procedural, or gets reused. Reveals which art carries identity vs. exists because generation is easy.
4. **One-page rulebook** — palette (with meanings), typography, recurring shapes, spacing, borders, icons, major states on one page. If you can only describe the system via finished screenshots, the rules are under-defined.
5. **Remove the graphics** — strip a menu to typography, spacing and separators and make it recognisably yours with those alone before adding imagery/texture/effects.
6. **Motion in three rules** — define how elements enter, respond and leave in 3 behaviours that fit the game; apply across screens and delete animations that exist only because fade/slide/ease were defaults.
7. **Find five things already in the game** — five recurring shapes/materials/behaviours/motifs from the game, one interface use each; start the design-language search inside the game, not inside another interface.
8. **Steal from three games, not one** — extract one principle each (e.g. hierarchy, typography/colour, interaction) from three admired interfaces; combine principles, copy no finished components.
9. **Mark identity vs. utility** — label a screen’s major decisions; keep utility familiar, concentrate effort on the identity set.
10. **Design the boring screen** — apply the language to settings/accessibility/save-select. If it only works on an elaborate inventory/upgrade screen, you have an illustration style, not a system.
11. **Five-screen consistency check** (closing check, unlabelled) — put five major screens side by side with titles removed; hunt for colours changing meaning, new corner treatments, unexplained fonts, differing icon styles, one-off effects. Anything the design language can’t explain gets another look.

## Examples worth reusing

- **The monoculture grammar** (what to recognise on sight): dark bg · translucent lighter panels · 1px low-contrast border · rounded corners · clean sans · muted secondary text · single accent · blur/glow. Useful as *competent baseline*, suspect as *identity*.
- **World-derived UI mappings**: mining cubes → cube slots/progress; logistics → manifests/labels/route diagrams/industrial controls; stacking → stacking elements; excavation → layered reveals; networks → node navigation.
- **“Keep the weird decisions” canon** (Part 1): *Papers, Please* (stressful paperwork), *Getting Over It* (deliberately awkward controls), *Balatro* (systematically breaking poker).
- **Reference mining**: Interface In Game (interfaceingame.com) — study several unrelated games for structure (hierarchy, framing, colour-as-meaning, repeated shapes, UI↔world relation), not for surfaces to copy.
- **Music Lab (author’s other live Pages project)** — procedural/algorithmic music, explicitly “not AI”: rules + seeds + mixer, no prompt/model. Six named “studios” on the homepage (Chipset, 80s synth, Minimal tech, Drop, Quiet pulse, Ambient); two use modes — generate-and-tweak a track, or drop the engine into a game and drive it live. Engine entry point (`music-engine.js`, ~434 KB, `VERSION '0.1.0'`):
  ```js
  import { createMusicEngine, setMovement, applyTrack } from './music-engine.js';
  // Browsers block audio until a click/tap — call start() from that gesture.
  ```
  **Licence warning**: header states evaluation/personal use allowed; **shipping it in a commercial product needs a commercial licence** from Simon Johnson. Treat as an evaluation/prototype reference here, not a bundled dependency.

## Apply in grid-breaker

Fits `AGENTS.md` step 2 (“lock a visual style-key before generating assets”) — make the lock concrete:

1. Before generating screens/art: write the **one-page rulebook** (exercise 4) inside the game brief, sourced from exercise 7 (five things already in the prototype/world).
2. Before calling a screen done: run the **logo test** (1) and **identity/utility labelling** (9) on the `shot.py` screenshot; note failures in the brief, don’t just restyle.
3. For any AI-generated UI pass: prompt with the game-specific constraint (world/material/mechanic) first, review against the monoculture grammar list, and record what was deliberately kept conventional and why.
4. Keep Music Lab **evaluation-only** unless a commercial licence is obtained.
