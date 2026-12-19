// Ball handling for PlayScene: spawn, split, prune, substep collision. Mixed into its prototype by game.js.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CFG = GB.CONFIG, ERAS = GB.ERAS, UI = GB.UI;
  var P = (GB.PlayBalls = {});

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  P.addBall = function (x, y, vx, vy, opts) {
    opts = opts || {};
    var liveCount = 0;
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead) liveCount++;
    if (liveCount >= (CFG.maxBalls || 30)) return null;
    var disp = opts.beam ? 18 : (opts.huge ? 64 : 36);
    var sprite = UI.hasTex(this, 'ball')
      ? this.add.image(x, y, 'ball').setDisplaySize(disp, disp)
      : this.add.circle(x, y, disp / 2, 0xffffff);
    sprite.setDepth(45);
    var ball = {
      x: x, y: y, vx: vx, vy: vy, sprite: sprite,
      piercing: !!opts.piercing, huge: !!opts.huge, beam: !!opts.beam,
      life: opts.beam ? 1.4 : 0, portalCd: 0, turbineCd: 0, batCd: 0, bossHitCd: 0,
      squash: 0, dead: false, prevX: x, prevY: y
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
      b.piercing = false; b.huge = false; b.parked = false;
      b.y = Math.min(b.y, GEO.BAT_Y - 220); b.vy = -Math.abs(b.vy || CFG.ballSpeed);
      if (b.sprite && b.sprite.setDisplaySize) b.sprite.setDisplaySize(36, 36);
    }
    if (!this.hasLiveRealBall()) this.spawnServeBall();
  };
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

      var dist = this.ballSpeedOf(b) * dt;
      var stepPx = this.balls.length >= 12 ? 24 : 14;
      var steps = Math.min(this.balls.length >= 12 ? (this._throttled ? 3 : 5) : 16, Math.max(1, Math.ceil(dist / stepPx)));
      var sdt = dt / steps, br = b.beam ? 8 : (b.huge ? 30 : r);
      var top = GEO.BAT_Y - GEO.BAT_H / 2, bot = GEO.BAT_Y + GEO.BAT_H / 2;

      for (var s = 0; s < steps && !b.dead; s++) {
        b.x += b.vx * sdt; b.y += b.vy * sdt;
        if (b.x - br < GEO.FX0) { b.x = GEO.FX0 + br; b.vx = Math.abs(b.vx); }
        else if (b.x + br > GEO.FX1) { b.x = GEO.FX1 - br; b.vx = -Math.abs(b.vx); }
        if (b.y - br < GEO.FY0) { b.y = GEO.FY0 + br; b.vy = Math.abs(b.vy); }

        if (b.vy > 0 && b.batCd <= 0 && !b.beam && b.y + br >= top && b.y - br <= bot) {
          if (b.x + br > this.batX - this.batW / 2 && b.x - br < this.batX + this.batW / 2) {
            var off = clamp((b.x - this.batX) / (this.batW / 2), -1, 1);
            var ang = off * (Math.PI / 3), sp = clamp(this.ballSpeedOf(b) + (CFG.rallySpeedStep || 18), CFG.ballSpeedMin, CFG.ballSpeedMax);
            b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp;
            b.y = top - br - 1; b.batCd = 0.08;
            this.batSquash = 1.0; b.squash = 1.0;
            UI.audioPlay('hit', this.eraId);
          }
        }

        if (hasWall && b.y + br >= wallMinY && b.y - br <= wallMaxY) {
          var hitDone = false;
          for (var k = 0; k < aliveBricks.length && !hitDone; k++) {
            var brick = aliveBricks[k];
            if (!brick.alive) continue;
            if (Math.abs(b.x - brick.x) > brick.w * 0.5 + br || Math.abs(b.y - brick.y) > brick.h * 0.5 + br) continue;
            var nx = clamp(b.x, brick.x - brick.w / 2, brick.x + brick.w / 2);
            var ny = clamp(b.y, brick.y - brick.h / 2, brick.y + brick.h / 2);
            var ddx = b.x - nx, ddy = b.y - ny;
            if (ddx * ddx + ddy * ddy > br * br) continue;
            var px = (brick.w / 2 + br) - Math.abs(b.x - brick.x), py = (brick.h / 2 + br) - Math.abs(b.y - brick.y);
            var piercing = (b.piercing || b.beam) && canBreak;
            if (!piercing) {
              if (px < py) { b.x += (b.x < brick.x ? -px : px); b.vx = -b.vx; }
              else { b.y += (b.y < brick.y ? -py : py); b.vy = -b.vy; }
            }
            if (canBreak) this.world.hitBrick(brick, b.huge && !b.beam ? 2 : 1, { piercing: piercing });
            if (b === this.aimBall) this.aimTimer = 0;
            b.squash = 0.85; hitDone = true;
          }
        }
      }

      if (b.sprite) {
        b.sprite.setPosition(b.x, b.y);
        if (!this.calmMode && b.squash > 0.01 && b.sprite.setDisplaySize) {
          var disp = b.beam ? 18 : (b.huge ? 64 : 36), bsq = b.squash * 0.22;
          b.sprite.setDisplaySize(disp * (1 + bsq), disp * (1 - bsq * 0.7));
          b._squashed = true;
        } else if (b._squashed && b.sprite.setDisplaySize) {
          var disp0 = b.beam ? 18 : (b.huge ? 64 : 36);
          b.sprite.setDisplaySize(disp0, disp0);
          b._squashed = false;
        }
      }
      if (drawTrails) {
        this.trailGfx.lineStyle(b.huge ? 18 : 9, b.huge ? 0xa3ff33 : 0xffffff, 0.35);
        this.trailGfx.lineBetween(b.prevX, b.prevY, b.x, b.y);
      }
      if (!b.beam && b.y - r > GEO.FY1) {
        this.removeBall(b);
        if (!this.hasLiveRealBall()) {
          var save = this.world.consumeLostBallSave();
          if (save) { this.spawnServeBall(); UI.audioPlay('dropCatch', this.eraId); }
          else this.loseLife();
        }
      }
    }
  };
})();
