// Volley scoring, era demand and the way a wall ends. Mixed into PlayScene by game.js.
// A volley runs until a ball that hit something is back on the bat. Bricks and cracks add MW, bricks broken by the ball or its
// chain reactions add MULT, and the bat banks MW x MULT toward the era's demand.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, UI = GB.UI;
  var P = (GB.PlayScoring = {});

  var BRICK_MW = { coal: 30, gas: 20, oil: 10, furnace: 60 };
  var CRACK_MW = { coal: 8, gas: 6, oil: 4, furnace: 15 };
  var SWEEP_SEC = 8;         // on-screen countdown once only a few bricks are left
  var PICK_DELAY = 1.1;      // time to enjoy the last payout before the cards come up
  var DROP_EVERY = 19;       // seconds without a weapon before the wall sends one

  P.initScoring = function () {
    this.cards = []; this.cardPick = null; this.pendingPick = null;
    this.volleyNo = 0; this.bestVolley = 0; this.lastPayout = 0; this.storedMw = 0;
    this.startDemand('ny');
  };
  P.startDemand = function (eraId) {
    this.demand = GB.DEMAND[eraId] || GB.DEMAND.ny;
    this.banked = 0; this.demandMet = false; this.sweepTimer = 0;
    this.eraCatches = 0; this.eraSaves = 0; this._lastWallDrop = 0;
    this.resetVolley();
  };
  P.resetVolley = function () {
    this.volley = { mw: 0, mult: 1, hits: 0, last: 0, lastType: '', bounces: 0, base: 0 };
    this.fireCards('start');
    this.volley.base = this.volley.mw;
    this.combo = 0;
  };
  P.volleyLive = function () { return this.volley.mw > this.volley.base || this.volley.hits > 0; };

  // Everything that earns goes through here. Only the ball builds MULT.
  P.charge = function (mw, byBall, mult, ball) {
    var v = this.volley;
    v.mw += mw; v.last = mw;
    if (!byBall) return;
    v.mult += mult || 1; v.hits++;
    if (ball) ball.scored = true; else this.balls.forEach(function (b) { b.scored = true; });
  };
  P.onBrickCracked = function (brick, dmg, opts) {   // a crack is worth a little MW, but only a break builds MULT
    if (!opts.ball) return;
    var last = this.volley.last;
    this.charge(CRACK_MW[brick.type] || 4, false);
    this.volley.last = last;
    opts.ball.scored = true;
  };
  // A fresh ball as a reward, straight into play
  P.gainBall = function (x, y, below) {
    if (this.balls.length >= below) return false;
    this.addBall(x, y, (x < GEO.CX ? 1 : -1) * 300, GB.CONFIG.ballSpeed * 0.9, {});
    return true;
  };
  P.onChainLink = function (run) {
    UI.audioPlay('link', this.eraId, run.n);
    if (this.callouts && this.callouts.showPop && run.n >= 2) this.callouts.showPop('CHAIN ' + run.n, run.x, run.y, run.n >= 8 ? '#FF7B29' : '#FFD93D', 'chain');
    if (run.n % 5 === 0) this.triggerShake(0.006 + run.n * 0.0005, 120);
    if (run.n === GB.CONFIG.chainBall && this.gainBall(run.x, run.y, 4)) this.showCallout('CHAIN REACTION! NEW BALL', '#FF9F1C');
  };
  P.scoreBrick = function (brick, opts) {
    var v = this.volley, mw = BRICK_MW[brick.type] || 10, byBall = !!(opts && opts.ball);
    this.charge(this.sweepTimer > 0 ? mw * 3 : mw, byBall, opts && opts.power ? 5 : 1, opts && opts.ball);   // bricks ploughed by a power shot build MULT five times as fast
    if (opts && opts.link) v.hits--;   // a link builds MULT, but it is not a hit of the ball
    this.fireCards('brick', { type: brick.type, ball: byBall, changed: brick.type !== v.lastType, x: brick.x, y: brick.y });
    v.lastType = brick.type;
  };
  P.onBossHitScore = function (amt, isWeak, opts) {
    var byBall = !!(opts && (opts.ball || opts.bat));   // a shot flicked back counts like the ball
    this.charge(Math.round(amt * (isWeak ? 12 : 8)), byBall, isWeak ? 2 : 1, opts && opts.ball);
    this.fireCards('boss', { ball: byBall });
  };
  P.onWallBounce = function () {
    if (this.volley.bounces++ < 8) this.fireCards('wall');
  };
  P.onDropCaught = function (family) { if (family === 'catch') this.eraCatches++; };
  P.onDropDodged = function () { this.fireCards('dodge'); };

  // A ball that hit nothing since it left the bat cashes nothing in: the volley stays on the table.
  P.landBall = function (ball, off) {
    if (!ball.scored) return 0;
    ball.scored = false;
    return this.bankVolley(off);
  };
  // The ball is back on the bat, or the beat is over: pay out. off is where on the bat it landed, -1 to 1.
  P.bankVolley = function (off, final) {
    if (!this.volleyLive()) { if (!final) this.resetVolley(); return 0; }
    var v = this.volley, mw0 = v.mw, mult0 = v.mult;
    this.volleyNo++;
    var steps = this.fireCards('bank', { off: off == null ? 1 : off });
    var total = Math.round(v.mw * v.mult);
    this.banked += total; this.score += total; this.lastPayout = total;
    if (total > this.bestVolley) this.bestVolley = total;
    var part = total / this.demand, tier = part >= 0.3 ? 3 : part >= 0.12 ? 2 : part >= 0.04 ? 1 : 0;
    if (this.hud && this.hud.payout) this.hud.payout({ mw: mw0, mult: mult0, endMw: v.mw, endMult: v.mult, total: total, steps: steps, tier: tier, x: this.batX });
    if (tier >= 2) this.triggerShake(tier === 3 ? 0.014 : 0.008, 160);
    if (!this.demandMet && this.banked >= this.demand) {
      this.demandMet = true;
      this.showCallout('DEMAND MET!', '#52FFB8');
      if (this.stage && !this.calmMode) this.stage.surge(0.3);   // the whole city comes on
      UI.audioPlay('demandMet', this.eraId);
    }
    this.storedMw = v.mw;
    this.resetVolley();
    return total;
  };
  P.loseVolley = function () {
    if (this.volleyLive() && this.hud && this.hud.lost) this.hud.lost(Math.round(this.volley.mw * this.volley.mult));
    this.storedMw = 0;
    this.resetVolley();
  };

  // ---------- the end of a wall ----------
  P.checkStageClear = function () {
    if (this.ended || this.tearing || this.pendingPick || this.cardPick || !this.world || this.stageBeat !== 'wall') return;
    var world = this.world, rem = world.bricksRemaining();
    if (this.rippedOpen && this.eraTimer >= 8 && this.eraTimer - this._lastWallDrop >= DROP_EVERY && world.drops.length < 3 &&
        (!this.weapons || !this.weapons.getActiveIds().length)) {
      this._lastWallDrop = this.eraTimer;
      var pool = ['rockets', 'solar', 'wind', 'hydro', 'geo', 'link'];
      world.spawnDrop(pool[(this._wallDropIdx = (this._wallDropIdx || 0) + 1) % pool.length], this.batX, 760, { guaranteed: true });
    }
    if (rem > 0) {
      if (!(this.sweepTimer > 0) && rem <= Math.max(4, Math.round(this.eraBrickTotal * (GEO.LAND ? 0.2 : 0.11)))) {
        this.sweepTimer = SWEEP_SEC;
        this.showCallout('LAST BRICKS PAY X3!', '#FFD93D');
        UI.audioPlay('sweep', this.eraId);
      }
      return;
    }
    if (this.sweepTimer > 0) { var last = this.volley.last; this.charge(100, true, 10); this.volley.last = last; this.showCallout('CLEAN SWEEP! +10 MULT', '#52FFB8'); }
    this.sweepTimer = 0;
    this.endWave();
  };
  P.updateSweep = function (dt) {
    if (!(this.sweepTimer > 0) || this.stageBeat !== 'wall' || this.pendingPick) return;
    this.sweepTimer -= dt;
    if (this.sweepTimer > 0) return;
    this.sweepTimer = 0;
    var self = this;
    this.world.bricks.forEach(function (b) {
      if (b.alive && self.fireworks) self.fireworks.burst(b.x, b.y, { type: 'miniCrackle', color: 0x94a3b8, scale: 0.6 });
    });
    this.world.clearWallOnly();
    this.endWave();
  };
  P.endWave = function () {
    if (this.world.spawnNextWave()) {
      this.showCallout('WAVE ' + this.world.waveIndex + ' OF ' + this.world.maxWaves, '#38E8FF');
      if (this.fireworks) this.fireworks.burst(GEO.CX, 420, { type: 'ring', color: 0x38e8ff, scale: 1.5 });
      return;
    }
    this.bankVolley(1, true);
    var self = this;
    this.queuePick(function () { self.startChallengeBeat(); });
  };

  // ---------- the end of an era ----------
  P.settleDemand = function () {
    this.bankVolley(1, true);
    this.demandShort = this.banked < this.demand;   // the next card screen says so
    if (!this.demandShort) return true;
    this.showCallout('DEMAND MISSED - LIFE LOST', '#FF4D6D');
    UI.audioPlay('demandMiss', this.eraId);
    this.loseLife('demand');
    return false;
  };
  P.gradeForEra = function () {
    var r = this.banked / this.demand, g = r >= 3 ? 3 : r >= 1.7 ? 2 : r >= 1 ? 1 : 0;
    if (this.eraLivesLost > 0) g = Math.max(0, g - 1);
    return ['C', 'B', 'A', 'S'][g];
  };
  P.queuePick = function (next) {
    this.pendingPick = { t: PICK_DELAY, next: next };
    if (this.world) this.world.clearDropsOnly();
  };
  P.updateFlow = function (dt) {
    this.updateSweep(dt);
    if (!this.pendingPick || this.ended) return;
    var p = this.pendingPick;
    p.t -= dt;
    if (!p.offers) { p.offers = this.drawOffers(); p.faces = p.offers.slice(); }
    else if (p.faces.length && p.t < 0.3 * p.faces.length) GB.CardArt.offerFace(this, p.faces.pop());   // one face at a time, so nothing stutters
    if (p.t > 0) return;
    this.pendingPick = null;
    this.openCardPick(p.next, p.offers);
  };
  P.scoringState = function () {
    var v = this.volley, pick = this.cardPick;
    return {
      volley: { mw: v.mw, mult: v.mult, hits: v.hits }, demand: this.demand, banked: this.banked,
      bestVolley: this.bestVolley, lastPayout: this.lastPayout, sweep: Math.max(0, this.sweepTimer || 0),
      cards: this.cards.map(function (c) { return { id: c.id, lvl: c.lvl }; }),
      cardPick: pick ? { stage: pick.stage, offers: pick.offers, spots: pick.spots || [] } : null
    };
  };
})();
