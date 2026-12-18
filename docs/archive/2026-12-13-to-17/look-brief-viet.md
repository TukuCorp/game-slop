# Lane look-viet: Vietnam sprite redo, then the rulebook

Goal: make Vietnam's sprites look clearly different from Europe's, and finish the one-page rulebook.
Why: the owner approved all era art except that Vietnam and Europe sprites look nearly the same.
Another lane, look-mock, builds the mock-ups from your sheets. Do not touch its files (`_look/mockups.py`, `_look/mock/`).

## Task 1: three images, one at a time, from the project root (20 minute shell limit each)
- `python -X utf8 _look/gen.py vietnam-clean-2:1600x900:docs/pilot/art/clean.png`
- `python -X utf8 _look/gen.py vietnam-fossil-2:1600x900:docs/pilot/art/fossil.png`
- `python -X utf8 _look/gen.py vietnam-trouble-2:1600x900:_look/art/denmark-trouble.png`
Check each: 1600x900, RGBA, corner alpha under 5, then `python -X utf8 _look/check.py <name>`. If you can view images, open `_look/shots/chk-<name>.png`: 8 objects (7 for trouble), same shapes as the reference, no faces on objects except the dragon.
Then create `_look/viet-done.txt` listing the sheets that passed. Create it even if some failed, and say which.

## Task 2: rulebook
In `design/game-brief.md`, replace only the section "## Rulebook: fixed vs era-shift" with a tighter one drawn from `look-rules.md`:
- What never changes: bat, ball, drop shapes, score, clean share.
- What changes per era: art era, sprite style, palette, brick shape, sound (one table row per era).
- The order of brightness, and the rule that dark sprites get a thin light outline.
At most 300 words, plain English, no new facts. Leave every other section byte for byte the same; confirm with `git diff design/game-brief.md`.

## Hard rules
- Free images only. Never approve a price. No video, music, upload or sharing.
- A sign-in, captcha, quota or price message: stop and report. Any other failure: retry once, then carry on.
- Never kill a running banana.py: it leaves a lock that blocks everyone.
- Do not commit or push.

## Last action
`hc send t1rj "look-viet finished: <n> of 3 sheets, rulebook <done|not done>, problems: <none or list>"`
