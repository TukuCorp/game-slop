# gbfix-tests notes (2026-12-16)

Added `run_gbfix_regressions(browser, url)` to `games/energy-pilot/test_game.py` (runs once in
`main()` before the per-viewport loops; existing 70 checks untouched — insertions only, file now
282 lines). New checks (13):

1. `gbfix reduced-motion calmMode off on load` — fresh context `reduced_motion='reduce'`,
   `getState().calmMode is False` on TitleScene load.
2. `gbfix unlimitedLives defaults False on TitleScene` — same load state.
3. `gbfix reduced-motion calmMode off in PlayScene` — after `startGame()` in that context.
4. `gbfix CONFIG.ballSpeed >= 840` — `window.GB.CONFIG.ballSpeed`.
5. `gbfix CONFIG.dropChance >= 0.45` — `window.GB.CONFIG.dropChance`.
6. `gbfix damageWall(3) on fresh ny spawns a drop` — `jumpEra('ny')` -> `damageWall(3)` ->
   `drops >= 1`.
7. `gbfix loseLife lives 3->2 keeps a ball` — fresh `startGame` (lives 3), `loseLife()` ->
   lives 2, scene PlayScene, `balls >= 1`.
8. `gbfix Denmark clear at share 54 advances to europe` — `jumpEra('denmark')` ->
   `setShare(54)` -> `damageWall(500)` -> era europe, PlayScene, `bricksRemaining > 0`,
   `balls >= 1`.
9. `gbfix setUnlimitedLives(True) sets flag` — `getState().unlimitedLives is True`.
10. `gbfix unlimited lives survives 5x loseLife` — still PlayScene, flag True, `balls >= 1`.
11. `gbfix setUnlimitedLives(False) clears flag`.
12. `gbfix unlimited off restores life loss` — next `loseLife()` decrements (or ends at 1 life).
13. `gbfix no page errors` — no pageerror events on the regression page.

Commit: `30a233e` "Add gbfix regression E2E checks for 5 playtest fixes" on `necro/gbfix-tests`
(1 commit; staged by name only; `git status --porcelain` empty).

Verification:
- `python -X utf8 -m py_compile games/energy-pilot/test_game.py` -> no output, exit 0.
- Playwright `new_context(reduced_motion='reduce')` sanity-checked against installed
  Playwright/Chromium: context creates fine and
  `matchMedia('(prefers-reduced-motion: reduce)').matches == True`, so check 1 bites pre-fix.
- Not run against the game: this worktree's `index.html` is the old pre-fix build, per brief.
  New checks fail gracefully (not crash) on the old build via existing `call`/`ev` helpers:
  missing `setShare`/`setUnlimitedLives`/`unlimitedLives` simply record FAILs. Run the full
  suite after merging `gbfix-core` and rebuilding `index.html`.
