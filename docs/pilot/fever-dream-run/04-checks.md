# Acceptance checks
Base 6595a43c9ea85d7bc64935600e6df11eaac557ca. Written from the brief and plan before any code.
A1 python -X utf8 games/energy-pilot/build.py -> exit 0, 9 MB or less; every src file <= 1000 lines.
A2 python -X utf8 games/energy-pilot/test_game.py -> ALL PASS; diff shows no test weakened without a listed reason.
A3 Driver's own Playwright script on phone and desktop: start, then per era jumpEra + startBoss + startChallenge; zero console/page errors; boss ids are 6 different, challenge ids are 6 different.
A4 fireWeapon for rockets, solar, wind, hydro, nuclear, geo, link: each lowers bricksRemaining by itself with the ball parked or absent; rockets seen leaving the bat in a frame burst.
A5 Original problem gone: stills of every era at wall, weapon barrage and boss next to the old shots; backdrops, bosses and fireworks clearly present, ball still findable.
A6 fps from requestAnimationFrame during a barrage: desktop >= 50, 4x throttle >= 30.
A7 A bot that only moves the bat under the lowest ball gets from start to a boss with no test calls; killing all six bosses reaches the win screen.
A8 Calm mode: no shake, fewer particles. Mute silences music and effects.
A9 Live URL serves the same bytes as games/energy-pilot/index.html, loads on an emulated phone with no errors; workflow page live and updated.
