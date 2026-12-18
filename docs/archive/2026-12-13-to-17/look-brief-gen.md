# Lane look-gen: generate the Gridbreaker sprite sheets

Goal: make the missing sprite sheets with the free image tool, one at a time.
Why: the owner approves the look of every era from these sheets.

## Context
- Run from the project root. `_look/gen.py` reads `_era/prompts/v2/<name>.txt`, writes `_look/art/<name>.png` and skips files that exist.
- It drives the owner's browser and takes 1 to 5 minutes per image. It queues behind other runs by itself. Two background edits may run first.
- Give each shell call a 20 minute limit, or run it in the background and wait. Never start two at once.

## Task 1: pilot
`python -X utf8 _look/gen.py denmark-trouble:1600x900 niagara-clean:1600x900:docs/pilot/art/clean.png`
Check both files exist, are RGBA with transparent corners, and are 1600x900. Send the report below with "pilot", then stop and wait for a message from t1rj.

## Task 2: only after t1rj says go
First the two background edits (each continues an existing chat):
- `python -X utf8 C:/Users/tukum/.claude/skills/banana/scripts/banana.py image --prompt @_era/prompts/v2/ny-edit.txt --out _look/art/ny-2.png --size 1080x1920 --continue https://flow.google.com/u/1/project/6ecb0e8c-9ea8-4ff5-85d6-1fe6c913ca3e`
- `python -X utf8 C:/Users/tukum/.claude/skills/banana/scripts/banana.py image --prompt @_era/prompts/v2/europe-edit.txt --out _look/art/europe-2.png --size 1080x1920 --continue https://flow.google.com/u/1/project/f983305c-ebde-4c3f-8caf-1ef25fc3572d`

Then run these in this order, one gen.py call each:
- `python -X utf8 _look/gen.py europe-clean:1600x900:docs/pilot/art/clean.png`
- `python -X utf8 _look/gen.py vietnam-clean:1600x900:docs/pilot/art/clean.png`
- `python -X utf8 _look/gen.py asia-clean:1600x900:docs/pilot/art/clean.png`
- `python -X utf8 _look/gen.py niagara-fossil:1600x900:docs/pilot/art/fossil.png`
- `python -X utf8 _look/gen.py europe-fossil:1600x900:docs/pilot/art/fossil.png`
- `python -X utf8 _look/gen.py vietnam-fossil:1600x900:docs/pilot/art/fossil.png`
- `python -X utf8 _look/gen.py asia-fossil:1600x900:docs/pilot/art/fossil.png`
- `python -X utf8 _look/gen.py ny-trouble:1600x900:_look/art/denmark-trouble.png`
- `python -X utf8 _look/gen.py niagara-trouble:1600x900:_look/art/denmark-trouble.png`
- `python -X utf8 _look/gen.py europe-trouble:1600x900:_look/art/denmark-trouble.png`
- `python -X utf8 _look/gen.py vietnam-trouble:1600x900:_look/art/denmark-trouble.png`
- `python -X utf8 _look/gen.py asia-trouble:1600x900:_look/art/denmark-trouble.png`
- `python -X utf8 _look/gen.py ny-mix:1600x900:docs/pilot/art/clean.png,docs/pilot/art/fossil.png`

## Hard rules
- Free images only. Never approve a price, never run video or music, never use `review`, never upload or share.
- Do not edit prompts, scripts or any other file. Write only `_look/art/` (through gen.py and the two commands above) and `look-gen.md`.
- Exit code 2, a sign-in, a captcha or a quota message: stop and report it. Do not retry.
- If one image takes over 12 minutes, stop and report it.
- Do not commit or push.

## Output
`look-gen.md`: one row per sheet with name, size, RGBA yes/no, corners clear yes/no, seconds, problem.

## Done when
Every sheet of the current task exists and has a row, or a stop is reported.

## Last action of each task
`hc send t1rj "look-gen <pilot|all>: <n> sheets done, problems: <none or list>"`
