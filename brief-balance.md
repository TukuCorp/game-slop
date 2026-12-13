# Gridbreaker balance: 240s pacing, merit-order tension, drop and boss tuning

One run is 240s of play. The fleet is 100 units of clean-share, split 20 / 18 / 18 / 18 / 16 / 10 across the six eras.
The last 10 units cost more time (48s) than the first 20 (42s): that slope is the core truth — *near impossible to beat the status quo even now*.
Targets below are a typical run, not a cap. A skilled run lands ~200s; each lost life adds ~8s. The wall is never cleared except in Asia.

## Pacing table

| # | Era | Target (cap) | Clean share | Wall | Units needed | Fossil status quo pushes back | Screen-tear trigger |
|---|---|---|---|---|---|---|---|
| 1 | New York 1882 | 42s (45) | 0 → 20% | 4 rows x 8, 1-hit legacy bricks, 32 | 20 | Passive. No drops, no enemies, one ball. The wall itself is the opponent | 20% or 45s cap, ball in flight |
| 2 | Niagara 1896 | 36s (38) | 20 → 38% | 6x8: 2 oil, 2 gas, 2 coal | 18 | Smog head x2 hides the ball. First drops fall (clean counters guaranteed) | 38% or 38s |
| 3 | Denmark 1991 | 38s (40) | 38 → 56% | 7x8: 2 oil, 3 gas, 2 coal | 18 | Gusts bend the ball; first coal train refills a bottom row (-2 units) | 56% or 40s |
| 4 | Europe open grid | 38s (40) | 56 → 74% | 7x8: 2 oil, 2 gas, 3 coal | 18 | Locked contract chains one row shut, freezing 4 units. The swingiest gambles arrive | 74% or 40s |
| 5 | Vietnam 2020 | 38s (40) | 74 → 90% | 8x8: 2 oil, 3 gas, 3 coal | 16 | Two oil slicks slide the bat; two coal trains; export cap blocks drops for 5s | 90% or 40s |
| 6 | Asia coal belt | 48s (60) | 90 → 100% | 8x8 + dragon coil: 2 oil, 2 gas, 4 coal | 10, then clear the top | All four enemies at once, one refill row every 6s (-1 unit), chained seams | No tear. Win at 100% |

Era targets sum to 240s. Brick units: oil 0.5, gas 1.0, coal 2.0 (3 hits). Each era's wall carries 1.5-2x its slice, so a wall is always visibly standing when the tear fires — 100% comes only from cracking the last coal plant.
Tear rule: milestone or era timer, only while the ball is in flight and at least 0.35s after a ball loss. Regression is per-era: a refill delays the tear, it never carries a debt into the next era.
Re-tune first after grey-boxing: brick counts assume one ball at about 0.7 contacts per second on a 400x640 board.

## Merit order audit (oil bottom, gas mid, coal top)

| Layer | Running cost | Hits | Why it sits there | Real-world truth it encodes |
|---|---|---|---|---|
| Oil, bottom | highest marginal cost | 1 | cushioned off first: cheapest unit to displace | oil peakers set the price at the margin, so they retire first |
| Gas, middle | mid merit | 1, blast chains into neighbours | flexible filler, so it keeps coming back | gas fills every gap a renewable dip opens |
| Coal, top | lowest cost to run, dirtiest | 3, leaks smog | cheapest to run, so it runs longest, sits highest, leaves last | 82% of world coal power sits in Asia: the top row is the boss |

Verdict: the stack is merit order read as *displacement* order — the most expensive plants sit at the margin and run last, so they are the first pushed off.
Label it that way in-game ("cheapest runs first") and the citation stays honest. Any other label reads backwards to an energy reader.

## Drop audit (all 14)

Every drop now carries a real risk **and** a real reward, or it is deliberately the one pure hazard. Balls added are shown.

| Drop | Group | From | Risk and reward | Arc guard |
|---|---|---|---|---|
| Solar | Clean | 2 | Reward: piercing beam up one column. Risk: bat slows to 60% while the beam charges | max 6 bricks per catch, 0 balls |
| Wind | Clean | 2 | Reward: clears smog, lifts balls 8s. Risk: lifting the ball away from the coal rows you want | 0 balls, one gust per 8s |
| Hydro | Clean | 2 | Reward: saves the next lost ball and washes slicks. Risk: the wave costs 2s of era clock | 0 balls, returns the same ball |
| Nuclear | Clean | 2 | Reward: one 3x piercing ball for 5s, smashes coal trains. Risk: multiball switches off for 5s | ball count forced to 1, never adds |
| Geothermal | Clean | 3 | Reward: a vent saves the next lost ball. Risk: one save per vent, you must re-catch it | 0 balls, 1 save per era |
| Battery | Clean | 4 | Reward: doubles the next drop. Risk: fills your drop slot for 6s, blocking new drops | never doubles Battery or Breaker trip |
| Interconnector | Clean | 2 | Reward: every ball splits in 3, breaks locked chains. Risk: 8s of chaos | 3x clamped at 30, 10s re-catch lockout |
| Brownout | Grid trouble | 3 | Risk: small bat, dim screen 6s. Reward: clean share ticks at 2x while it lasts | no refund; the 2x is the whole payoff |
| Curtailment | Grid trouble | 3 | Risk: the ball breaks nothing for 5s. Reward: the wall freezes — no refill, no new enemy | the soft counter to a coal train |
| Breaker trip | Grid trouble | 3 | Risk: lose a life. Reward: none, deliberately — the one pure hazard | falls 1.6x faster with a red outline, so it is always readable |
| Fusion | Gamble | 4 | Reward: a 3-row blast. Risk: 50% blank, and the ball speeds up 20% for the rest of the era | once per era |
| Gas price shock | Gamble | 2 | Reward: score x5 and the two dropped rows pay double share for 10s. Risk: those rows land on your bat | rewrites score into a clean-share window |
| Negative prices | Gamble | 4 | Reward: bricks break in one hit. Risk: clean share drips -0.5/s (investment stops, the fleet ages back) | break faster than the drip or lose ground |
| Polarity flip | Gamble | 4 | Risk: up is down for 8s. Reward: during the flip coal takes one hit | shortest window, longest read time |

Two draft items changed shape, because in the draft they were free wins: Gas price shock paid score, which does not win, so it now pays a share window; Negative prices let you clear a wall at a touch, which is the win condition itself, so it now drips against you.
Breaker trip stays pure pain (3 lives) but is the only red-outlined, fast-falling drop. Nothing here breaks the arc: the largest single drop moves at most 6 units (Solar beam, Fusion's 3 rows) of 100 in one catch.

## Enemy audit (all 4)

| Enemy | From | Hard counter | Soft counter if that drop is absent | Status-quo role |
|---|---|---|---|---|
| Smog | 2 | Wind gust clears it | it thins on its own after 6s; keep the ball low | tempo: hides the ball, never kills |
| Coal train | 3 | Nuclear smashes it | Curtailment freezes refills; 8s travel means a fast era tears first | the only enemy that takes clean share back |
| Locked contract | 4 | Interconnector breaks the chain | the era tear releases it; the row is banked, not lost | pure stalling: freezes 4 units |
| Oil slick | 5 | Hydro washes it away | evaporates after 5 bat touches; slide is 0.65x friction, not lost control | makes your own bat unreliable |

Fair-chaos rule: each enemy has one hard counter and one soft counter, so a missing drop is never a death sentence. The first spawn of each enemy in a run guarantees its hard-counter drop, so the player learns the pairing before it can be missed; late-run spawns are random again, and that is where the tension lives.

## Caps

- Balls: hard clamp 30, cull oldest first. Only Interconnector multiplies; every other clean drop adds none.
- Drops: one every 11s, max 3 in flight, hard cap 12. Battery never doubles itself or Breaker trip.
- Flash budget: one flash per telegraph, 3 per second ceiling. Calm mode swaps every flash for a static outline.
- Lives: 3. Geothermal and Hydro can each grant at most one save per era, so the worst case is 5 lives, never infinite.

## Boss: the Asia dark coal dragon (level 6, 48s)

- **Coiled and chained.** Its 3 segments are coal rows at the top. Only segment 1 is reachable; 2 and 3 are chained shut behind it. Retiring a segment stops all refills for 8s.
- **One attack per 9s, telegraphed for 1.2s** with a unique silhouette and sound: smog breath (haze, 4s), chain spit (a locked contract on a random row), coal train call (a bottom row returns), slick vomit (two slicks in the corners). Never two at once.
- **The status quo on a clock.** Every 6s it exhales one row of 1-hit dusk coal at the bottom: -1 unit. That clock *is* the fight — you are out-breaking a refill, not out-damaging a health bar.
- **Cracked with one control.** Head hits do nothing until a seam is open. A seam opens when the head is hit while a Wind gust is up, or during a Brownout's 2x window. So: position the bat to catch the drop, then steer the ball into the head. The drop aims, the bat times. No second button.
- **Last blow.** With all 3 segments retired the coil drops and the top row is bare. Break the last coal brick for 100% clean share: one white frame, the dragon burns down to a clean ink silhouette, run ends.

## Grey-box pass/fail checks

1. **Bat feel.** 20 blind serves, 3 testers, phone and mouse. Pass: catch rate 60% or better, return angle within 60 degrees of the normal at the hit point with 2 degrees of noise at most, no sticky bat, and 2 of 3 testers reach 20% of level 1 inside 45s.
2. **30-ball storm.** Force 30 balls and 12 drops. Pass: no frame over 33ms in a 10s window on a 2020 mid-range Android, and a fresh tester still names the play from a 5-frame sample (4 of 5 correct).
3. **Mid-rally tear.** 20 scripted runs, one per tear point. Pass: every tear fires with the ball in flight, no ball or life lost in the 400ms around it, and 17 of 20 testers name the next era's art style within 3s.
