RESULT: ISSUES · SCORE: 6/10
CONCERNS: looks and engine are a big step up; pacing is broken, so nobody gets to see it.
Pass: build 4.79 MB; 7 weapons each break bricks alone (python -X utf8 .coop/fever-dream/scratch/verify.py <out> <url>); 0 errors; ids distinct.

V1 [blocker] A whole run takes 47 seconds. scratch/verify.py bot (moves the bat under the lowest ball, natural run, no test calls): ny wall 9 s, ny challenge 2 s, baron 3 s, denmark wall 1 s, europe wall 1 s, vietnam wall 1 s, dragon 2 s; win at 47 s, 3 lives left, every grade S, combo 512. The plan says 6 to 9 minutes. The old A7 test only checked that a boss is reached, so it hid this.
 Needed: for that same bot, full run 5 to 8 min; each wall 20 to 45 s; each challenge 10 to 20 s unless won early and never under 6 s; each boss 25 to 50 s, dragon 45 to 75 s; not all grades S. Keep the spectacle and cut the killing power: weapon durations and cooldowns, damage per hit on bosses (cap damage per second), drop rate and drop quality, stacked weapons, ball count, brick hit points by era, FRENZY strength, carry-over between stages. Walls can refill or come in waves. A weak weapon with a big firework beats a strong one that ends the stage.
 Put this in test_game.py as a natural-run pacing test that prints seconds per beat.
V2 [should] First 15 s must be plain Breakout: the bot left New York's wall at 9 s. Rip open at about 12 to 15 s, then the wall keeps going in colour.
V3 [should] Bricks are small and get lost: near-black coal on dark backdrops (w-*, desktop-asia-weapons.png). Make them clearly bigger (for example 10 columns instead of 14), with a bright rim or lighter tint so each type reads at a glance on every backdrop.
V4 [should] Bosses are about 45% of the field wide and look dimmed. Make them 75 to 90% wide at full brightness; the dragon should feel too big for the screen. Attacks must be visible threats.
V5 [should] The boss name box sits on the boss it announces (all phone-*-boss.png), and callouts stack (challenge title plus toast plus banner in n-01). One callout at a time, in a lane that never covers the boss, the bricks or the challenge target; show the boss name big before the boss is in play, then clear it. CRIT goes at the hit point as a small pop.
V6 [should] The win screen is a dim list. It is the payoff: bright backdrop, non-stop fireworks across the screen, huge title, large readable grades (the grade row is unreadable on a phone now).
V7 [should] The picture is rendered at 540x960 and looks soft on phones and desktop. Render at 1080x1920 where the device keeps 50 fps, and fall back only when measured fps is low.
V8 [should] build.py clean_boss_rgba wipes the generator's sparkle mark from the boss art. Our asset rules say not to remove it. Delete the wipe; leave source pixels as they are (cropping empty margin around all visible pixels is fine).
V9 [nit, do if cheap] Use the painted lance, wave, bolt and shell sprites that are already embedded.
