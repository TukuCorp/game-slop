// Ball handling for PlayScene: spawn, split, prune, substep collision. Mixed into its prototype by game.js.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CFG = GB.CONFIG, ERAS = GB.ERAS, UI = GB.UI;
  var P = (GB.PlayBalls = {});

  var MIN_CLIMB = 0.34;     // |vy| is never under this share of the speed (20 degrees), so no ball can stay level
  var IDLE_RESCUE = 5.5;    // seconds without touching the bat or doing damage before a ball is sent home

  // What a ball measures on screen
  P.ballSize = function (b) { return b.beam ? 18 : b.huge ? GEO.BALL * 2 : GEO.BALL * 1.28; };
  // Bat speed over the last 80 ms, whatever moves it: mouse, thumb or keys
  P.trackFlick = function (dt) {
    var log = this.batLog || (this.batLog = []);
    log.push({ x: this.batX, dt: dt });
    for (var sum = 0, i = log.length - 1; i > 0; i--) { sum += log[i].dt; if (sum >= 0.08) { log.splice(0, i - 1); break; } }
    this.batFlick = sum > 0.02 ? (this.batX - log[0].x) / Math.max(0.06, sum) : 0;
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // Runs once a frame, after wind, sine, portals, turbines and bosses have had their say.
  P.keepClimbing = function (b) {
    var sp = Math.hypot(b.vx, b.vy);
    if (!isFinite(b.x + b.y + sp)) { b.x = this.batX; b.y = GEO.BAT_Y - 220; b.vx = 0; b.vy = 0; sp = 0; }
    if (sp < 100) { sp = CFG.ballSpeed; b.vx = (b.x < GEO.CX ? 1 : -1) * sp * 0.3; b.vy = sp; }
    if (Math.abs(b.vy) >= MIN_CLIMB * sp) return;
    b.vy = (b.vy < 0 ? -1 : 1) * MIN_CLIMB * sp;
    b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(sp * sp - b.vy * b.vy);
  };
  // A ball that has done nothing for a while flies back to where the bat is now, through anything in its way.
  P.watchIdleBall = function (b, dt) {
    b.idle = (b.idle || 0) + dt;
    if (b.homeX == null) {
      var coming = b.vy > 0.45 * this.ballSpeedOf(b) && b.y > 900;
      if (b.idle < IDLE_RESCUE || coming) return;
      b.homeX = this.batX;
      if (this.fireworks) this.fireworks.burst(b.x, b.y, { type: 'ring', color: 0xffffff, scale: 0.9 });
    }
    var dx = b.homeX - b.x, dy = GEO.BAT_Y - b.y;
    if (dy < 20) { b.homeX = null; return; }
    var d = Math.hypot(dx, dy), sp = this.ballSpeedOf(b);
    b.vx = dx / d * sp; b.vy = dy / d * sp;
    b.portalCd = b.turbineCd = 0.5;
  };

  P.addBall = function (x, y, vx, vy, opts) {
    opts = opts || {};
    var liveCount = 0;
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead) liveCount++;
    if (liveCount >= (CFG.maxBalls || 30)) return null;
    var disp = this.ballSize(opts);
    var sprite = this.add.image(x, y, 'ball_' + this.eraId).setDisplaySize(disp, disp).setDepth(45);
    var ball = {
      x: x, y: y, vx: vx, vy: vy, sprite: sprite,
      piercing: !!opts.piercing, huge: !!opts.huge, beam: !!opts.beam,
      life: opts.beam ? 1.4 : 0, portalCd: 0, turbineCd: 0, batCd: 0, bossHitCd: 0,
      squash: 0, dead: false, power: 0, scored: false, prevX: x, prevY: y
    };
    this.balls.push(ball);
    return ball;
  };
  P.removeBall = function (b) {
    b.dead = true;
    try { if (b.sprite) b.sprite.destroy(); } catch (e) {}
    var i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1);
  };
  P.ballSpeedOf = function (b) { return Math.hypot(b.vx, b.vy) || CFG.ballSpeed; };
  P.spawnServeBall = function () {
    var b = this.addBall(this.batX, GEO.BAT_Y - 140, (Math.random() < 0.5 ? -1 : 1) * 180, -CFG.ballSpeed, {});
    this.aimBall = b; this.aimTimer = b ? 1.8 : 0;
    return b;
  };
  P.spawnMultiBall = function (target) {
    var live = this.balls.filter(function (b) { return !b.dead && !b.beam; }).length;
    for (var i = live; i < target; i++) {
      var ang = -Math.PI * 0.78 + (i / Math.max(1, target)) * Math.PI * 0.56;
      this.addBall(this.batX, GEO.BAT_Y - 140, Math.cos(ang) * CFG.ballSpeed, Math.sin(ang) * CFG.ballSpeed, {});
    }
  };
  P.hasLiveRealBall = function () {
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead && !this.balls[i].beam) return true;
    return false;
  };

  P.liftLowBalls = function () {
    for (var i = 0; i < this.balls.length; i++) {
      var b = this.balls[i];
      if (!b.dead && !b.beam && !b.parked && (b.y > GEO.BAT_Y - 260 || b.vy > 0)) {
        b.y = Math.min(b.y, GEO.BAT_Y - 220);
        b.vy = -Math.abs(b.vy || CFG.ballSpeed);
      }
    }
  };
  P.pruneBallsTo = function (keepN) {
    var kept = 0;
    for (var i = this.balls.length - 1; i >= 0; i--) {
      var b = this.balls[i];
      if (b.dead || b.beam || kept >= keepN) { this.removeBall(b); continue; }
      kept++;
      b.piercing = false; b.huge = false; b.parked = false; b.power = 0;
      b.y = Math.min(b.y, GEO.BAT_Y - 220); b.vy = -Math.abs(b.vy || CFG.ballSpeed);
      if (b.sprite && b.sprite.setDisplaySize) b.sprite.setDisplaySize(this.ballSize(b), this.ballSize(b));
    }
    if (!this.hasLiveRealBall()) this.spawnServeBall();
  };
  P.onPowerShot = function (b) {
    UI.audioPlay('power', this.eraId);
    this.triggerShake(0.007, 90);
    if (!this.calmMode) this.hitStopTimer = 0.03;
    if (this.callouts && this.callouts.showPop) this.callouts.showPop('POWER SHOT', b.x, GEO.BAT_Y - 110, '#FF9F1C');
    if (this.fireworks) this.fireworks.burst(b.x, GEO.BAT_Y - 30, { type: 'palm', color: 0xff9f1c, scale: 0.9 });
  };
  P.onPowerSpent = function (b) { if (this.fireworks) this.fireworks.burst(b.x, b.y, { type: 'ring', color: 0xff9f1c, scale: 0.8 }); };
  P.updateBalls = function (dt) {
    var r = GEO.BALL / 2, allBricks = this.world ? this.world.bricks : [];
    var canBreak = !(this.world && this.world.effects.curtail > 0);
    // Pre-filter alive bricks & Y-band once per frame (skips 100% of brick checks when balls are below wall!)
    var aliveBricks = [], wallMinY = 1e9, wallMaxY = -1e9;
    for (var ab = 0; ab < allBricks.length; ab++) {
      var bk = allBricks[ab];
      if (!bk.alive) continue;
      aliveBricks.push(bk);
      if (bk.y - bk.h * 0.5 < wallMinY) wallMinY = bk.y - bk.h * 0.5;
      if (bk.y + bk.h * 0.5 > wallMaxY) wallMaxY = bk.y + bk.h * 0.5;
    }
    var hasWall = aliveBricks.length > 0;
    var drawTrails = !this.trailsOff && !this.calmMode && this.rippedOpen && this.balls.length <= 8;
    this.trailGfx.setVisible(drawTrails);
    if (drawTrails) this.trailGfx.clear();

    for (var bi = this.balls.length - 1; bi >= 0; bi--) {
      var b = this.balls[bi];
      if (b.dead) continue;
      if (b.beam) { b.life -= dt; if (b.life <= 0) { this.removeBall(b); continue; } }
      b.batCd = Math.max(0, b.batCd - dt);
      b.squash = Math.max(0, (b.squash || 0) - dt * 9);
      b.prevX = b.x; b.prevY = b.y;
      if (b.parked) { if (b.sprite) b.sprite.setPosition(b.x, b.y); continue; }
      if (!b.beam) { this.watchIdleBall(b, dt); this.keepClimbing(b); }

      var dist = this.ballSpeedOf(b) * dt;
      var stepPx = this.balls.length >= 12 ? 24 : 14;
      var steps = Math.min(this.balls.length >= 12 ? (this._throttled ? 3 : 5) : 16, Math.max(1, Math.ceil(dist / stepPx)));
      var sdt = dt / steps, br = b.beam ? 8 : (b.huge ? GEO.BALL * 0.9 : r);
      var top = GEO.BAT_Y - GEO.BAT_H / 2, bot = GEO.BAT_Y + GEO.BAT_H / 2;

      for (var s = 0; s < steps && !b.dead; s++) {
        b.x += b.vx * sdt; b.y += b.vy * sdt;
        var atWall = b.x - br < GEO.FX0 ? 1 : b.x + br > GEO.FX1 ? -1 : 0;
        if (atWall) { b.x = atWall > 0 ? GEO.FX0 + br : GEO.FX1 - br; b.vx = atWall * Math.abs(b.vx); if (!b.beam) this.onWallBounce(); }
        if (b.y - br < GEO.FY0) { b.y = GEO.FY0 + br; b.vy = Math.abs(b.vy); }

        if (b.vy > 0 && b.batCd <= 0 && !b.beam && b.y + br >= top && b.y - br <= bot) {
          if (b.x + br > this.batX - this.batW / 2 && b.x - br < this.batX + this.batW / 2) {
            var off = clamp((b.x - this.batX) / (this.batW / 2), -1, 1);
            this.landBall(b, off);
            var flick = !b.huge && Math.abs(this.batFlick || 0) >= CFG.flickSpeed * GEO.SX;
            b.power = flick ? CFG.powerBricks : 0;
            if (Math.abs(off) < 0.05) off = (b.vx < 0 ? -1 : 1) * 0.05;   // never a dead straight ball that repeats itself
            var ang = off * (Math.PI / 3), sp = clamp(this.ballSpeedOf(b) + (CFG.rallySpeedStep || 18), CFG.ballSpeedMin, CFG.ballSpeedMax);
            b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp;
            b.y = top - br - 1; b.batCd = 0.08; b.idle = 0; b.homeX = null;
            this.batSquash = 1.0; b.squash = 1.0;
            if (flick) this.onPowerShot(b); else UI.audioPlay('hit', this.eraId);
          }
        }

        if (hasWall && b.homeX == null && b.y + br >= wallMinY && b.y - br <= wallMaxY) {
          var brick = null, best = br * br;
          for (var k = 0; k < aliveBricks.length; k++) {   // of all the bricks it touches, the nearest one takes the hit
            var cand = aliveBricks[k];
            if (!cand.alive) continue;
            if (Math.abs(b.x - cand.x) > cand.w * 0.5 + br || Math.abs(b.y - cand.y) > cand.h * 0.5 + br) continue;
            var ddx = b.x - clamp(b.x, cand.x - cand.w / 2, cand.x + cand.w / 2);
            var ddy = b.y - clamp(b.y, cand.y - cand.h / 2, cand.y + cand.h / 2);
            if (ddx * ddx + ddy * ddy <= best) { best = ddx * ddx + ddy * ddy; brick = cand; }
          }
          if (brick) {
            var px = (brick.w / 2 + br) - Math.abs(b.x - brick.x), py = (brick.h / 2 + br) - Math.abs(b.y - brick.y);
            var plough = b.power > 0 && canBreak && !brick.locked;
            var piercing = (b.piercing || b.beam || plough) && canBreak;
            if (!piercing) {
              var side = b.x < brick.x ? -1 : 1, face = b.y < brick.y ? -1 : 1, outX = b.x + side * px;
              var beside = this.world.brickAt(brick.row, brick.col + side);
              // A side that is covered by the next brick, or by the field wall, cannot be the side that was hit
              if (px < py && !(beside && beside.alive) && outX - br >= GEO.FX0 && outX + br <= GEO.FX1) { b.x = outX; b.vx = side * Math.abs(b.vx); }
              else { b.y += face * py; b.vy = face * Math.abs(b.vy); }
            }
            if (canBreak) {
              var hpWas = brick.hp;
              this.world.hitBrick(brick, plough ? 4 : b.huge && !b.beam ? 2 : 1, { piercing: piercing, ball: b, power: plough });
              if (plough && --b.power === 0) this.onPowerSpent(b);
              if (!brick.alive || brick.hp < hpWas) b.idle = 0;
            }
            if (b === this.aimBall) this.aimTimer = 0;
            b.squash = 0.85;
          }
        }
      }

      if (b.sprite) {
        b.sprite.setPosition(b.x, b.y);
        if (!this.calmMode && b.squash > 0.01 && b.sprite.setDisplaySize) {
          var disp = this.ballSize(b), bsq = b.squash * 0.22;
          b.sprite.setDisplaySize(disp * (1 + bsq), disp * (1 - bsq * 0.7));
          b._squashed = true;
        } else if (b._squashed && b.sprite.setDisplaySize) {
          var disp0 = this.ballSize(b);
          b.sprite.setDisplaySize(disp0, disp0);
          b._squashed = false;
        }
      }
      if (drawTrails) {
        this.trailGfx.lineStyle(b.huge || b.power ? 18 : 9, b.huge ? 0xa3ff33 : b.power ? 0xff9f1c : 0xffffff, b.power ? 0.7 : 0.35);
        this.trailGfx.lineBetween(b.prevX, b.prevY, b.x, b.y);
      }
      if (!b.beam && b.y - r > GEO.FY1) {
        this.removeBall(b);
        if (!this.hasLiveRealBall()) {
          var save = !this.beatWon() && (this.world.consumeLostBallSave() || this.useBlackStart());
          if (save) { this.spawnServeBall(); UI.audioPlay('dropCatch', this.eraId); }
          else this.loseLife();
        }
      }
    }
  };
})();
