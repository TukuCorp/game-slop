# gb-tests notes (2026-12-16)

## Files changed
- `games/energy-pilot/test_game.py` (new, 205 lines) — Playwright E2E suite against the `window.__GB_TEST__` contract: local `ThreadingHTTPServer` on port 0 serving `games/energy-pilot/`, phone (393x852, touch/mobile) + desktop (1440x900) viewports, checks 1-10 from the brief (errors, overflow/canvas, Title->Play start, touch-drag/arrow input, `damageWall(10)`, all 14 drops with caps + trip reset, all 4 enemies with hard counters, all 6 eras with `{vp}-{era}.png` screenshots + screen tear, blackout, Asia boss win at 100%), `PASS`/`FAIL` per check ending `ALL PASS []` (exit 0) or `FAILED [...]` (exit 1). Bat position is read from `getState()` (`batX`/`paddleX`/`bat.x`) or `getBatX()` if exposed; balls/drops accept counts or collections.

## Commit
- Branch `necro/gb-tests`, 1 commit: `3d58f4efbcfad195a28bb06ed16962c9a48511db` ("Add Gridbreaker Playwright E2E test suite"), staged by name only. `git status --porcelain` empty after commit.

## Verification
- `python -X utf8 -m py_compile games/energy-pilot/test_game.py` -> no output, exit 0.
- Real run in this worktree: `FAILED [...]` (exit 1) as expected — `games/energy-pilot/index.html` does not exist yet on this branch (404; `src/*.js`/`build.py` are other lanes), so every game-dependent check fails while both viewports still run all sections to completion.
- Stub run (same test copied to Temp with a minimal contract-stub `index.html`, since deleted): `ALL PASS []`, exit 0 — all checks green at both viewports including touch drag (220 -> 742.5), ArrowRight/Left, drop/enemy loops, era screenshots, tear, blackout, and boss win.
