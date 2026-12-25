"""Scoring and card rules, played in the real built game in both layouts.

The game loop is put to sleep and the scene is stepped by hand, so the result does not depend on frame rate.
Usage: python -X utf8 .verify/checks/check_scoring.py   -> prints SCORING_OK
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
GAME = (ROOT / "games/energy-pilot/index.html").as_uri()

HELPERS = """
window.S = () => GB._playScene;
window.step = (sec, ms) => { ms = ms || 16; for (let t = 0; t < sec * 1000; t += ms) { const p = S(); if (!p) return; p._lastWallMs = 0; p.update(0, ms); } };
window.fresh = (era) => {
  const p = S();
  p.ended = false; p.cards = []; p.cardPick = null; p.pendingPick = null; p.lives = 3; p.rippedOpen = true;
  p.weapons.activate = () => {};
  p.jumpEra(era || 'niagara');
  p.world.drops.length = 0; CFG_drop(0);
  p.resetVolley(); p.banked = 0;
  return p;
};
window.CFG_drop = v => { GB.CONFIG.dropChance = v; GB.CONFIG.earlyDropBrick = 9999; };
window.one = (p) => { p.balls.slice().forEach(b => p.removeBall(b)); const b = p.addBall(GB.GEO.CX, 1400, 0, 300, {}); b.scored = true; return b; };
window.bank = (p, off) => { const b = one(p); b.x = p.batX + (off == null ? 0.5 : off) * p.batW / 2; b.prevX = b.x; b.y = GB.GEO.BAT_Y - 40; b.vx = 0; b.vy = 600; step(0.12); return b; };
window.kill = (p, type, opts) => { const k = p.world.bricks.find(x => x.alive && x.type === type); p.world.hitBrick(k, 99, Object.assign({force: true, fromBlast: true, noDrop: true}, opts)); return k; };
"""

# Each case returns [ok, detail]
CASES = {
"a volley builds MW and MULT, and the bat banks MW x MULT": """
  const p = fresh(), b = one(p);
  kill(p, 'coal', {ball: b}); kill(p, 'coal', {ball: b}); kill(p, 'oil', {ball: b});
  const v = p.getState().volley, want = v.mw * v.mult;
  bank(p);
  const s = p.getState();
  return [v.mw > 0 && v.mult === 4 && s.banked === want && s.volley.mw === 0 && s.volley.mult === 1, JSON.stringify([v, want, s.banked, s.volley])];""",
"a ball that hit nothing leaves the volley on the table": """
  const p = fresh(), b = one(p); kill(p, 'coal', {ball: b}); const mw = p.volley.mw, k = one(p);
  k.scored = false; k.x = k.prevX = p.batX; k.y = GB.GEO.BAT_Y - 40; k.vx = 0; k.vy = 600; step(0.12);
  return [k.vy < 0 && p.banked === 0 && p.volley.mw === mw && p.volley.mult === 2, JSON.stringify([k.vy, p.banked, p.volley])];""",
"a crack scores MW, not MULT": """
  const p = fresh(), b = one(p), k = p.world.bricks.find(x => x.type === 'coal'); b.scored = false; p.world.hitBrick(k, 1, {ball: b});
  return [k.alive && p.volley.mw > 0 && p.volley.mult === 1 && b.scored, JSON.stringify(p.volley)];""",
"a flick of the bat makes a power shot that ploughs through four bricks": """
  const go = (flick) => { const p = fresh(), b = one(p), G = GB.GEO; p.batLog = []; b.x = G.CX; b.y = G.BAT_Y - 90; b.vx = 0; b.vy = 900;
    for (let i = 0; i < 12 && b.vy > 0; i++) { p.testSetBatX(G.CX + (flick ? (i - 4) * 26 * G.SX : 0)); step(0.016); }
    const power = b.power, n = p.world.bricksRemaining(), low = p.world.bricks.filter(k => k.type === 'coal').sort((q, r) => r.y - q.y)[0];
    b.x = low.x; b.y = low.y + 120; b.vx = 0; b.vy = -900; b.batCd = 0; let hp = low.hp; step(0.2); return [power, low.alive]; };
  const hard = go(true), soft = go(false);
  return [hard[0] === GB.CONFIG.powerBricks && !hard[1] && soft[0] === 0 && soft[1], JSON.stringify([hard, soft])];""",
"gas burns along its row, oil burns downward, a furnace blows up its neighbours, each link adds MULT": """
  const wall = (rows) => { const p = fresh(), b = one(p); b.parked = true; b.vx = b.vy = 0; const was = GB.ERAS.niagara.layout; GB.ERAS.niagara.layout = rows; p.world.buildWall('niagara'); GB.ERAS.niagara.layout = was; p.resetVolley(); return [p, b]; };
  const lit = (rows, row, col) => { const [p, b] = wall(rows), n = p.world.bricksRemaining(); p.world.hitBrick(p.world.brickAt(row, col), 9, {ball: b, noDrop: true}); step(1.5); const broke = n - p.world.bricksRemaining(); return [broke, p.volley.mult - 1]; };
  const gas = lit(['CGGGGC....', 'OOOOOOOOOO'], 0, 2), oil = lit(['CO........', 'CO........', 'CO........', 'CC........'], 0, 1), fur = lit(['OOO......C', 'O*O......C', 'OOO......C'], 1, 1);
  const [p, b] = wall(['CGGGGC....', 'OOOOOOOOOO']), n = p.world.bricksRemaining(); p.world.hitBrick(p.world.brickAt(0, 2), 9, {noDrop: true}); step(1.5);
  return [gas[0] >= 4 && gas[0] <= 6 && gas[1] === gas[0] && oil[0] === 3 && oil[1] === 3 && fur[0] === 9 && fur[1] === 9 && n - p.world.bricksRemaining() === 1, JSON.stringify([gas, oil, fur, n - p.world.bricksRemaining()])];""",
"three hits tear an armour part off, the core opens wider and a weapon drops": """
  const p = fresh('ny'); p.startBossBeat(); step(1.2); const b = one(p); b.parked = true; const B = p.bosses, q = B.parts()[0], n = B.getState().armour, m = p.volley.mult, d = p.world.drops.length;
  for (let i = 0; i < 3; i++) B.damage(3.2, q.x, q.y, {ball: b, part: q.part});
  return [n === 3 && B.getState().armour === 2 && p.world.drops.length > d && p.volley.mult >= m + 7, JSON.stringify([n, B.getState(), p.world.drops.length - d, p.volley])];""",
"a still bat is shrunk by a boss shot, a flicked bat sends it back": """
  const go = (flick) => { const p = fresh('ny'); p.startBossBeat(); step(1.2); one(p).parked = true; const B = p.bosses, hp = B.getState().hp; p.batLog = []; p.testSetBatX(GB.GEO.CX); step(0.1); B.attack();
    for (let i = 0; i < 400 && !B.shots().length; i++) step(0.0167); const s = B.shots()[0]; p.testSetBatX(s.x - (flick ? 100 * GB.GEO.SX : 0)); step(0.1);
    for (let i = 0; i < 120 && B.shots().includes(s) && !s.back; i++) { p.testSetBatX(!flick ? s.x : s.y > GB.GEO.BAT_Y - 110 ? p.batX + 22 * GB.GEO.SX : s.x - 100 * GB.GEO.SX); step(0.016); }
    step(1); return [!!s.back, (p.batShockTimer || 0) > 0, hp - B.getState().hp]; };
  const hard = go(true), soft = go(false);
  return [hard[0] && hard[2] >= 10 && !soft[0] && soft[1] && soft[2] === 0, JSON.stringify([hard, soft])];""",
"weapons add MW but not MULT": """
  const p = fresh(); kill(p, 'coal', {}); const v = p.getState().volley;
  return [v.mw > 0 && v.mult === 1, JSON.stringify(v)];""",
"losing the last ball loses the volley": """
  const p = fresh(), b = one(p); kill(p, 'coal', {ball: b}); const had = p.volley.mw;
  b.x = GB.GEO.FX0 + 40; p.testSetBatX(GB.GEO.FX1); b.y = 1640; b.vy = 900; b.vx = 0; step(0.3);
  return [had > 0 && p.volley.mw === 0 && p.banked === 0 && p.lives === 2, JSON.stringify([had, p.volley.mw, p.banked, p.lives])];""",
"the wall is never cut short by a clock": """
  const p = fresh(); p.balls.forEach(b => { b.parked = true; b.vx = b.vy = 0; });
  p.world.spawnDrop = () => null; const n = p.world.bricksRemaining(); step(70, 30);
  return [p.stageBeat === 'wall' && p.world.bricksRemaining() === n && !p.cardPick, p.stageBeat + ' ' + n + '->' + p.world.bricksRemaining()];""",
"the last bricks start a visible sweep countdown that ends the wall": """
  const p = fresh(); p.balls.forEach(b => { b.parked = true; b.vx = b.vy = 0; });
  p.world.testSkipWaves = true;
  while (p.world.bricksRemaining() > 2) p.world.hitBrick(p.world.bricks.find(b => b.alive), 99, {force: true, fromBlast: true, noDrop: true});
  step(0.5);
  const s1 = p.getState().sweep; step(12);
  return [s1 > 0 && p.world.bricksRemaining() === 0 && !!p.cardPick, JSON.stringify([s1, p.world.bricksRemaining(), !!p.cardPick])];""",
"a cleared wall stops the game for a card, and the 2 key takes the middle one": """
  const p = fresh(); p.world.damageWall(500); step(2.5);
  const pick = p.getState().cardPick; if (!pick) return [false, 'no pick'];
  const y = p.balls.map(b => b.y).join(); step(1); const still = y === p.balls.map(b => b.y).join();
  window.dispatchEvent(new KeyboardEvent('keydown', {code: 'Digit2', key: '2', keyCode: 50, bubbles: true}));
  p.input.keyboard.emit('keydown', {code: 'Digit2'});
  const s = p.getState();
  return [pick.offers.length === 3 && new Set(pick.offers.map(o => o.id)).size === 3 && still && !s.cardPick && s.cards.length === 1 && s.cards[0].id === pick.offers[1].id && s.stageBeat === 'challenge',
    JSON.stringify([pick.offers.map(o => o.id), still, s.cards, s.stageBeat])];""",
"with five cards a new one replaces the card you choose, or none": """
  const p = fresh(); ['baseload','coalexit','windfarm','peaker','twin'].forEach(id => p.grantCard(id));
  p.openCardPick(() => {}); p.cardPick.offers = [{id: 'battery', lvl: 1}, {id: 'oilcrash', lvl: 1}, {id: 'baseload', lvl: 2}];
  p.chooseCard(0); const mid = p.getState(); p.chooseSwap(1); const a = p.cards.map(c => c.id).join();
  p.openCardPick(() => {}); p.cardPick.offers = [{id: 'oilcrash', lvl: 1}, {id: 'gasbridge', lvl: 1}, {id: 'baseload', lvl: 2}];
  p.chooseCard(0); p.chooseSwap(-1); const b = p.cards.map(c => c.id).join();
  p.openCardPick(() => {}); p.cardPick.offers = [{id: 'baseload', lvl: 2}, {id: 'gasbridge', lvl: 1}, {id: 'oilcrash', lvl: 1}];
  p.chooseCard(0);
  return [mid.cardPick && mid.cardPick.stage === 'swap' && a === 'baseload,battery,windfarm,peaker,twin' && b === a && p.cards[0].lvl === 2 && !p.cardPick, JSON.stringify([mid.cardPick, a, b, p.cards])];""",
"PEAKER pays the last brick three times": """
  const p = fresh(), b = one(p); p.grantCard('peaker'); kill(p, 'oil', {ball: b}); const c = kill(p, 'coal', {ball: b});
  const v = Object.assign({}, p.volley), last = v.last; bank(p);
  return [p.banked === (v.mw + 2 * last) * (v.mult + 2), JSON.stringify([v, p.banked])];""",
"TWIN copies the card on its left": """
  const p = fresh(), b = one(p); p.grantCard('peaker'); p.grantCard('twin'); kill(p, 'oil', {ball: b});
  const v = Object.assign({}, p.volley); bank(p);
  return [p.banked === (v.mw + 4 * v.last) * (v.mult + 4), JSON.stringify([v, p.banked])];""",
"PEAKER ignores the clean sweep bonus": """
  const p = fresh(), b = one(p); p.grantCard('peaker'); b.parked = true; b.vx = b.vy = 0;
  while (p.world.bricksRemaining() > 1) p.world.hitBrick(p.world.bricks.find(k => k.alive), 99, {force: true, fromBlast: true, noDrop: true});
  p.sweepTimer = 5; p.resetVolley(); p.world.waveIndex = p.world.maxWaves = 1;
  p.world.hitBrick(p.world.bricks.find(k => k.alive), 99, {ball: b, force: true, fromBlast: true, noDrop: true});
  const last = p.volley.last; p.endWave = () => {}; p.checkStageClear(); delete p.endWave;
  return [last > 0 && last !== 100 && p.volley.last === last && p.volley.mw === last + 100, JSON.stringify([last, p.volley])];""",
"50 HERTZ pays for every change of brick, also by weapons": """
  const p = fresh(); one(p); p.grantCard('hertz'); ['coal', 'oil', 'gas', 'gas', 'coal'].forEach(t => kill(p, t, {}));
  return [p.volley.mult === 4, JSON.stringify(p.volley)];""",
"TWIN on CARBON CREDIT pays twice, not four times": """
  const p = fresh(); one(p); p.grantCard('carbon'); p.grantCard('twin'); p.onDropDodged(); p.onDropDodged();
  kill(p, 'coal', {}); p.fireCards('bank', {off: 1});
  return [p.volley.mult === 5, JSON.stringify([p.volley, p.cards])];""",
"BATTERY PARK with TWIN never keeps more than it banked": """
  const p = fresh(); one(p); p.grantCard('battery', 3); p.grantCard('twin'); p.storedMw = 1000; p.resetVolley(); const a = p.volley.mw;
  p.resetVolley();
  return [a > 600 && a < 1000 && p.volley.mw === a, JSON.stringify([a, p.volley.mw])];""",
"a ball lost after the beat is won uses up no save": """
  const go = (won) => { const p = fresh(); p.grantCard('blackstart'); p.world.armed.geo = true; p.world.effects.hydro = 0;
    if (won) { p.pendingPick = {t: 9, next: () => {}}; }
    const b = one(p); p.testSetBatX(GB.GEO.FX1); b.x = GB.GEO.FX0 + 40; b.y = 1640; b.vy = 900; b.vx = 0; step(0.3);
    const r = [p.world.armed.geo, p.eraSaves, p.lives, p.hasLiveRealBall()]; p.pendingPick = null; p.world.armed.geo = false; return r; };
  const won = go(true), play = go(false);
  return [won.join() === 'true,0,3,true' && play.join() === 'false,0,3,true', JSON.stringify([won, play])];""",
"the swap screen shows the new card and every rule, without overlap": """
  const p = fresh(), old = new Set(p.children.list); GB.CardArt.offerFace(p, {id: 'baseload', lvl: 1});
  ['baseload','coalexit','windfarm','peaker','twin'].forEach(id => p.grantCard(id));
  p.openCardPick(() => {}); p.cardPick.offers = [{id: 'battery', lvl: 1}]; p.chooseCard(0); p.updatePick(2);
  const c = p.children.list.filter(o => !old.has(o) && o.texture && /^card_.*_(row|tall)_/.test(o.texture.key) && o.depth > 100).map(o => ({k: o.texture.key, b: o.getBounds()}));
  let hit = 0; c.forEach((a, i) => c.forEach((b, j) => { if (j > i && a.b.x < b.b.right - 1 && b.b.x < a.b.right - 1 && a.b.y < b.b.bottom - 1 && b.b.y < a.b.bottom - 1) hit++; }));
  const out = c.filter(a => a.b.x < GB.GEO.CX - GB.GEO.VW / 2 || a.b.right > GB.GEO.CX + GB.GEO.VW / 2).length;
  p.chooseSwap(-1);
  return [c.length === 6 && c.some(a => /battery/.test(a.k)) && !hit && !out, JSON.stringify([c.map(a => a.k), hit, out])];""",
"two splits in a row never put two balls on the same path": """
  const p = fresh(), b = one(p); p.world.splitBalls(false); p.world.splitBalls(false);
  const v = p.balls.filter(q => !q.dead).map(q => Math.round(q.vx * 100) + '/' + Math.round(q.vy * 100));
  return [v.length === 3 && new Set(v).size === 3, v.join()];""",
"a missed demand is spelled out on the next card screen": """
  const go = (share) => { const p = fresh('denmark'), old = new Set(p.children.list); p.lives = 3; p.startBossBeat(); p.banked = Math.ceil(p.demand * share); p.resetVolley(); p.testDamageBoss(999); step(4);
    const t = p.children.list.filter(o => !old.has(o) && typeof o.text === 'string').map(o => o.text).join('|'); return /DEMAND MISSED/.test(t); };
  return [go(0.2) && !go(1.1), ''];""",
"the last payout stays readable in the score bar": """
  const p = fresh(), b = one(p); kill(p, 'coal', {ball: b}); kill(p, 'coal', {ball: b}); const v = Object.assign({}, p.volley); bank(p); step(0.25);
  const t = p.children.list.filter(o => typeof o.text === 'string' && o.y === 127).map(o => o.text);
  return [t.includes(String(v.mw)) && t.includes(String(v.mult)), JSON.stringify([v.mw, v.mult, t])];""",
"a lit window looks lit": """
  const p = fresh('ny'); p.startChallengeBeat(); p.balls.forEach(q => { q.parked = true; q.vx = q.vy = 0; q.y = 1400; }); step(0.2);   // one hit lights a pane, so no ball may stray into the other
  const pane = x => p.children.list.find(o => o.frame && /^coal|^furnace/.test(o.frame.name) && Math.abs(o.x - GB.GEO.fx(x)) < 2 && Math.abs(o.y - 460) < 2);
  const a = pane(210), b = pane(430); for (let i = 0; i < 4; i++) { p.challenges.hitAt(a.x, a.y, 60, 9); step(0.4); }
  return [a.tintTopLeft !== b.tintTopLeft, JSON.stringify([a.tintTopLeft, b.tintTopLeft])];""",
"card order matters: plus then times beats times then plus": """
  const go = (ids) => { const p = fresh(), b = one(p); ids.forEach(i => p.grantCard(i)); kill(p, 'oil', {ball: b}); bank(p, 0); return p.banked; };
  const x = go(['peaker', 'sweetspot']), y = go(['sweetspot', 'peaker']);
  return [x > y && y > 0, x + ' > ' + y];""",
"every card changes a payout, a ball or the bat": """
  const dead = [];
  const run = (ids) => {
    const p = fresh('denmark'); p.batW = GB.GEO.BAT_W; ids.forEach(i => p.grantCard(i)); p.resetVolley(); p.banked = 0; p.volleyNo = 0; step(0.05);
    let out = '';
    for (let n = 0; n < 4; n++) {
      const b = one(p); p.addBall(GB.GEO.CX, 700, 60, -500, {}).parked = true;
      ['coal','gas','oil','furnace','coal','gas'].forEach(t => kill(p, t, {ball: b}));
      kill(p, 'coal', {}); for (let i = 0; i < 4; i++) kill(p, 'oil', {ball: b});
      p.onWallBounce(b); p.onBossHitScore(3, false, {ball: b}); p.onDropCaught('catch'); p.onDropDodged();
      const k = one(p); k.x = p.batX; k.y = GB.GEO.BAT_Y - 40; k.vx = 0; k.vy = 600; step(0.12);
      out += p.banked + '/' + p.balls.filter(q => !q.dead).length + ' ';
      p.world.buildWall('denmark');
    }
    p.volley.mw = 50; const k = one(p); p.testSetBatX(GB.GEO.FX1); k.x = GB.GEO.FX0 + 40; k.y = 1640; k.vy = 900; step(0.3);
    return out + Math.round(p.batW) + '/' + p.lives + '/' + p.volley.mw;
  };
  const base = run([]);
  Object.keys(GB.CARDS).forEach(id => { if (id !== 'twin' && run([id]) === base) dead.push(id); });
  return [dead.length === 0 && Object.keys(GB.CARDS).length >= 18, 'cards ' + Object.keys(GB.CARDS).length + ', without effect: ' + dead.join()];""",
"missing the demand costs one life, meeting it costs none": """
  const go = (share) => { const p = fresh('denmark'); p.lives = 3; p.startBossBeat(); p.banked = Math.ceil(p.demand * share); p.resetVolley(); p.testDamageBoss(999); step(4); return [p.lives, !!p.cardPick, p.eraId]; };
  const miss = go(0.2), met = go(1.1);
  return [miss[0] === 2 && miss[1] && met[0] === 3 && met[1], JSON.stringify([miss, met])];""",
"the score a boss earns still counts toward the demand": """
  const p = fresh('denmark'); p.startBossBeat(); step(1); const b = one(p); p.resetVolley();
  p.bosses.damage(3.2, p.batX, 560, {ball: b}); const v = p.getState().volley;
  return [v.mw > 0 && v.mult > 1, JSON.stringify(v)];""",
"a boss takes the full damage of every hit": """
  const p = fresh('denmark'); p.startBossBeat(); step(1.2); one(p).parked = true; const h = p.bosses.getState().hp;
  for (let i = 0; i < 5; i++) p.bosses.damage(4, GB.GEO.FX0, 300); const d = h - p.bosses.getState().hp;
  return [Math.abs(d - 20) < 0.2, 'took ' + d + ' of 20'];""",
"meeting the demand gives a life back, up to 3": """
  const go = (lives) => { const p = fresh('denmark'); p.blackoutMode = false; p.unlimitedLives = false; p.lives = lives; p.startBossBeat(); p.banked = Math.ceil(p.demand * 1.1); p.resetVolley(); p.testDamageBoss(999); step(4); return p.lives; };
  const got = [go(1), go(2), go(3)];
  return [got.join() === '2,3,3', got.join()];""",
"grades are S 3x, A 1.7x, B 1x of demand, one step lower if a life was lost": """
  const p = fresh('denmark'), g = (r, lost) => { p.banked = Math.ceil(p.demand * r); p.eraLivesLost = lost; return p.gradeForEra(); };
  const got = [g(3, 0), g(2.9, 0), g(1.7, 0), g(1.6, 0), g(1, 0), g(0.9, 0), g(3, 1), g(1.7, 1), g(1, 1), g(0.5, 1)].join('');
  p.eraLivesLost = 0;
  return [got === 'SAABBCABCC', got];""",
"the last bricks pay triple against an 8 second countdown": """
  const p = fresh(); one(p).parked = true; kill(p, 'coal', {}); const plain = p.volley.mw;
  p.world.testSkipWaves = true;
  while (p.world.bricksRemaining() > 2) p.world.hitBrick(p.world.bricks.find(b => b.alive), 99, {force: true, fromBlast: true, noDrop: true});
  step(0.1); const left = p.getState().sweep; p.resetVolley(); kill(p, p.world.bricks.find(b => b.alive).type, {});
  const t = p.world.bricks.length && p.volley.last, raw = {coal: 30, gas: 20, oil: 10, furnace: 60};
  return [plain === 30 && left > 7.5 && left <= 8 && Object.values(raw).map(v => v * 3).includes(t), JSON.stringify([plain, left, t])];""",
"a clean sweep adds 10 MULT": """
  const p = fresh(), b = one(p); b.parked = true; b.vx = b.vy = 0;
  while (p.world.bricksRemaining() > 1) p.world.hitBrick(p.world.bricks.find(k => k.alive), 99, {force: true, fromBlast: true, noDrop: true});
  p.sweepTimer = 5; p.resetVolley(); p.world.waveIndex = p.world.maxWaves = 1;
  p.world.hitBrick(p.world.bricks.find(k => k.alive), 99, {ball: b, force: true, fromBlast: true, noDrop: true});
  const before = p.volley.mult; p.endWave = () => {}; p.checkStageClear(); delete p.endWave;
  return [p.volley.mult === before + 10, JSON.stringify([before, p.volley.mult])];""",
"21 cards, five slots, and three levels by picking the same card again": """
  const p = fresh(); for (let i = 0; i < 5; i++) p.grantCard('baseload'); const lvl = p.cards[0].lvl, n = p.cards.length;
  let again = 0; for (let i = 0; i < 300; i++) again += p.drawOffers().some(o => o.id === 'baseload');
  ['coalexit','windfarm','peaker','twin'].forEach(id => p.grantCard(id)); const sixth = p.grantCard('hertz');
  const total = Object.keys(GB.CARDS).length;
  return [total === 21 && lvl === 3 && n === 1 && !again && sixth === false && p.cards.length === 5, JSON.stringify([total, lvl, n, again, sixth, p.cards.length])];""",
"the demand is shown at the top in every era, wall and boss": """
  const miss = [];
  GB.ERA_ORDER.forEach(e => {
    const p = fresh(e); const seen = () => p.children.list.some(o => o.visible && o.y < 60 && typeof o.text === 'string' && o.text.indexOf('DEMAND ' + GB.fmt(GB.DEMAND[e])) >= 0);
    step(0.1); if (!seen()) miss.push(e + ' wall'); p.startBossBeat(); step(0.1); if (!seen()) miss.push(e + ' boss');
  });
  return [!miss.length, miss.join()];""",
"a frenzy draws every solar lance it fires": """
  const p = fresh(), xs = new Set(), G = Phaser.GameObjects.Graphics.prototype, was = G.lineBetween; one(p).parked = true; p.testSetBatX(GB.GEO.CX);
  p.weapons.startFrenzy(4);
  G.lineBetween = function (x1, y1, x2, y2) { if (x1 === x2 && y2 === GB.GEO.FY0 + 20) xs.add(Math.round(x1 - p.batX)); return was.apply(this, arguments); };
  step(0.1); G.lineBetween = was; p.weapons.resetAll();
  return [[-92, 0, 92].every(x => xs.has(x)) && xs.size === 3, JSON.stringify([...xs])];""",
"a hit ring or storm cell can be hit again after half its set time": """
  const out = ['denmark', 'europe'].map(era => { const p = fresh(era); one(p).parked = true; p.balls[0].y = 1700; p.startChallengeBeat(); step(0.3);
    const c = p.challenges, prog = () => c.getState().progress, spots = []; for (let x = GB.GEO.FX0; x < GB.GEO.FX1; x += 40) for (let y = 300; y < 1200; y += 40) spots.push([x, y]);
    const sweep = () => spots.forEach(s => c.hitAt(s[0], s[1], 24)); sweep(); const a = prog(); let t = 0; while (prog() === a && t < 2) { step(0.016); t += 0.016; sweep(); } return [a > 0, +t.toFixed(2)]; });
  return [out[0][0] && Math.abs(out[0][1] - 0.45) < 0.04 && out[1][0] && Math.abs(out[1][1] - 0.35) < 0.04, JSON.stringify(out)];""",
"demand rises every era and is on screen": """
  const p = fresh('niagara'), list = GB.ERA_ORDER.map(e => GB.DEMAND[e]);
  return [list.every((d, i) => !i || d > list[i - 1]) && p.getState().demand === GB.DEMAND.niagara && !!p.hud, JSON.stringify(list)];""",
}


def main():
    bad = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", args=["--use-angle=d3d11", "--enable-gpu", "--mute-audio"])
        for layout, vp in (("landscape", (1440, 900)), ("portrait", (393, 852))):
            page = browser.new_page(viewport={"width": vp[0], "height": vp[1]})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(f"{GAME}?layout={layout}")
            page.wait_for_function("() => window.__GB_TEST__ && GB._game && GB._game.scene.isActive('TitleScene')", timeout=240000)
            page.evaluate("() => __GB_TEST__.startGame()")
            page.wait_for_function("() => GB._playScene && GB._playScene.bat", timeout=60000)
            page.evaluate("() => GB._game.loop.sleep()")
            page.evaluate("() => {" + HELPERS + "}")
            for name, body in CASES.items():
                try:
                    ok, detail = page.evaluate("() => {" + body + "}")
                except Exception as e:  # a missing function is a failed rule, not a crash of the check
                    ok, detail = False, str(e).split("\n")[0][:160]
                bad += not ok
                print(("PASS" if ok else "FAIL"), layout, name, "" if ok else "| " + str(detail)[:400])
            for e in errors:
                bad += 1
                print("FAIL", layout, "page error", e[:300])
            page.close()
        browser.close()
    print("SCORING_OK" if not bad else f"SCORING_FAILED {bad}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
