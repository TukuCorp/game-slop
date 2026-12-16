# Brief bbhunt-s04: brick-breaker evolution dossiers on one shard

Folder: this folder (`C:/Users/tukum/Downloads/game-slop`). Input: `_bbhunt/shard-04.tsv` (10 items, tab-separated, header row, first column `id`). Output: `bbhunt-s04.tsv`. Throwaway files go in `_bbhunt/`. Today is 2026-12-16 (Asia/Bangkok).
Context: We are improving **Gridbreaker**, a single-HTML Phaser 4.3 brick breaker where clean-energy power drops fight the fossil wall across six art-history eras (about 4 minutes, phone + desktop). It has 14 drops in 3 families (7 clean/catch, 3 grid-trouble/dodge, 4 market-gamble), 4 enemies, 6 eras with one physics twist each, a 3-lives run, and a locked capsule-with-9x9-symbol drop grammar. The owner wants lots of modern references for the **evolution of the brick-breaker genre** — how newer games (One More Brick, Brick Overkill, BALL x PIT, roguelites, idle/RPG hybrids, glow-ball mobile hits, premium arcade revivals) handle power-ups/builds, progression, pacing, readability, feedback/juice and visual identity — so the research can shape power-up and visual assets next. Other agents run the same job on the other shards; stay on your shard.
Out of scope: every other shard, every other `bbhunt-sNN.tsv`, and anything not in your input file. Do not edit any game, design, docs or art file. Do not run banana.py or browsers.

## Task
For each row of the input (use `id`, `title`, `platform`; `hint` is a lead only, verify before trusting it), find the game's official store page (Google Play, App Store, Steam, official site), press kit, or a reputable outlet/review, and fill every column below. Prefer the primary store/official page first, then reputable press/reviews, then aggregators only for reception numbers. When a title is a name collision (several games share it), pick the game matching `title` + `platform` + `hint` and say so in `evolution`; if that exact game cannot be found, label the row NOT FOUND and never substitute a different game.
- `hook`: 1-2 sentences, what the game is and its core loop (<= 220 chars).
- `evolution`: 1-2 sentences, what it changes or adds versus classic single-ball Breakout/Arkanoid (aiming, auto-fire, numbered-brick HP, roguelite picks, idle economy, RPG gear...); write "vanilla classic" if nothing (<= 220 chars).
- `powerups`: comma-separated list of NAMED power-ups / upgrades / cards / special balls and their effect (e.g. "pierce ball, laser paddle, +1 ball"), or "none listed" (<= 300 chars).
- `meta`: progression/economy (skill tree, upgrade coins, stage map, roguelite draft, hero gear, idle prestige, gacha), or "classic level list" (<= 200 chars).
- `visual`: art style, palette, camera, UI/readability traits (<= 180 chars).
- `juice`: hit feedback, fever/rage mode, trails, screen effects, on-screen numbers (<= 180 chars); "not described" is valid.
- `reception`: store rating and count, downloads, or Steam review summary WITH the source name (e.g. "4.2 stars, 1M+ reviews, Google Play"); NOT FOUND is valid (<= 160 chars).
- `borrow`: ONE concrete, implementable idea for Gridbreaker, marked as inference, e.g. "Idea (inference): ...". It must be a design principle (power-up readability, pacing, feedback, meta, visual clarity), never copying names, art, levels or layouts from the game (<= 200 chars).
- `quote`: the EXACT verbatim sentence (or contiguous clause) from `url` that backs `hook` or `powerups`, copied character-for-character; no ellipses or paraphrase. Every VERIFIED row needs a non-empty quote. If you only saw a search snippet and never fetched the page, lower the label instead.
- `url`: the main evidence page (https, no spaces). `date`: ISO date of the page's publish/update date if shown, else `2026-12-16` (access date).
- `developer`, `year`: studio and release year (write NOT FOUND if not confirmed).
- `platform`: from the page (short, e.g. "Android/iOS", "PC (Steam)").

## Output format
`bbhunt-s04.tsv` is a UTF-8 TSV: header row, then one row per item, tab-separated, no tabs or newlines inside a field. Required columns, in this exact order:
`id	title	platform	developer	year	url	date	label	hook	evolution	powerups	meta	visual	juice	reception	borrow	quote`
`label` is one of VERIFIED, PARTIAL, CLAIMED, NOT FOUND, UNVERIFIED. Every VERIFIED row has `url` and `date`. Never invent a value: NOT FOUND is a valid entry.

## Label rules
- VERIFIED: the primary page (official store listing, official site/press kit) or an independent outlet/review was fetched and the exact `quote` appears on it. A store listing verifies the game's existence, platform, date and that the listing makes the quoted claim; developer-described gameplay effects are still the developer's description, not an independent test.
- PARTIAL: page fetched but key fields (power-ups, year, reception) are sparse, or only an aggregator/secondary list page was found.
- CLAIMED: only a search-result snippet, video title/description, or social post seen; page not fetched.
- NOT FOUND: no reliable page for this exact title+developer; do not substitute.
- UNVERIFIED: identity collision unresolved.

## Evidence rules
- Allowed, by weight: official store listings (Google Play, App Store, Steam), official sites/press kits, developer devlogs/posts, reputable press (TouchArcade, Pocket Gamer, PC Gamer, Rock Paper Shotgun, Eurogamer, IGN, Kotaku, Nintendo Life, etc.), Steam/aggregator reception numbers.
- Excluded as evidence: SEO list farms that copy each other, anonymous testimonials, AI-generated summary pages, unauthorized APK mirrors (use them only to identify the package/existence, label CLAIMED).
- Behind every number and key claim, keep the exact sentence from the page in `quote` next to the row, so the caller can check it in seconds.
- Label every claim with the labels above. Never invent figures, names, dates or quotes.
- Use built-in `websearch` and `webfetch` tools (or a Python fetch of DuckDuckGo HTML/Bing/Play Store if a page blocks tools; Play Store search URLs like `https://play.google.com/store/search?q=<query>&c=apps&hl=en_US` work with webfetch). If a known URL transport-fails, use `websearch` with the exact title + developer and cite the working page you can fetch.
- For titles with little English coverage, try a second query with the developer name or Play Store package; if still nothing, write NOT FOUND and move on.

## Hard rules
1. Do not print or paste raw page dumps, raw HTML or raw JSON into the terminal or any file. Extract fields with a script and write short rows.
2. No personal contact details of private individuals.
3. Write findings in English. UTF-8 for all files; in Python pass encoding="utf-8" and reconfigure stdout. Avoid the dollar sign in shell text.
4. No dozens of browser tabs; fetch with scripts/tools and keep only the fields you need.
5. Search budget: about 4 tool calls per item (40 per lane), stall cap 60 minutes. At the budget, stop and write what you have, with missing parts labelled NOT FOUND and listed under "Where sources are thin", instead of looping.
6. Write files cleanly in UTF-8 using your native write/edit tool or a Python script (`open(path, "w", encoding="utf-8")`).

## Resume rule
Append one row per item as soon as it is done. If `bbhunt-s04.tsv` already exists, read its ids first and skip them; never rewrite or reorder finished rows. A relaunched lane picks up where the last one stopped.

## Done when
Every id in the input has exactly one row in the output, every label is valid, every VERIFIED row has a non-empty `url`, `date` and `quote`, the header matches the exact column order above, and the file has no duplicate ids. Check it with a Python script before the last action (parse the TSV, compare ids against the shard file, count labels).

## Last action (mandatory)
When the file is finished, as your very last action run:
hc send t1v7 "bbhunt-s04 finished: N rows, file bbhunt-s04.tsv"
(replace N with the real row count; if you could not finish, still send it with the true state, e.g. "bbhunt-s04 finished: partial, file bbhunt-s04.tsv". If you receive a fix request later, send it again when the fixes are done.)
