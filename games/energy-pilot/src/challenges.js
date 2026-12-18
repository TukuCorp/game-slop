// Gridbreaker Mid-Stage Challenges: GB.Challenges.
// 6 distinct challenges (one per era), 12-15s each, visible progress + timer,
// huge FRENZY reward on clear, ZERO punishment on failure.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CHALLENGES = GB.CHALLENGES;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function createManager(scene, hooks) {
    hooks = hooks || {};
    var gfx = scene.add.graphics().setDepth(26).setVisible(false);
    var uiGfx = scene.add.graphics().setDepth(48).setVisible(false);
    var titleImg = null, titleBg = null;
    var active = null;

    function fw() { return hooks.getFireworks ? hooks.getFireworks() : null; }
    function audio(ev) { if (hooks.playAudio) hooks.playAudio(ev); }
    function callout(txt, col) { if (hooks.callout) hooks.callout(txt, col); }

    function clearVisuals() {
      if (titleImg) { try { titleImg.destroy(); } catch (e) {} titleImg = null; }
      if (titleBg) { try { titleBg.destroy(); } catch (e) {} titleBg = null; }
      gfx.clear().setVisible(false); uiGfx.clear().setVisible(false);
      active = null;
    }

    function startChallenge(eraId) {
      clearVisuals();
      var era = GB.ERAS[eraId] || GB.ERAS.ny;
      var cid = era.challengeId || 'ny_windows';
      var def = CHALLENGES[cid] || CHALLENGES.ny_windows;

      if (GB.Render && GB.Render.makeTextTexture) {
        GB.Render.makeTextTexture(scene, 'chal_title_tex', def.name, '#FFD93D', 2, 'D57', '#000000');
        var tw = Math.min(700, Math.max(240, (GB.Render.textWidth ? GB.Render.textWidth(def.name, 'D57', 2) : 240) + 40));
        titleBg = scene.add.rectangle(540, 212, tw, 30, 0x090b12, 0.94).setDepth(48);
        titleBg.setStrokeStyle(2, def.color, 0.95);
        titleImg = scene.add.image(540, 212, 'chal_title_tex').setDepth(49);
      }

      active = {
        id: def.id,
        eraId: eraId,
        name: def.name,
        def: def,
        progress: 0,
        goal: def.goal,
        timeLeft: def.duration,
        duration: def.duration,
        time: 0,
        items: [],
        spawnCd: 0
      };

      // Populate era-specific interactive challenge targets!
      if (cid === 'ny_windows') {
        for (var i = 0; i < 8; i++) {
          var col = i % 4, row = Math.floor(i / 4);
          active.items.push({ x: 210 + col * 220, y: 460 + row * 190, w: 120, h: 96, lit: false, hp: 2, cd: 0 });
        }
      } else if (cid === 'niagara_wave') {
        active.spawnCd = 0.25;
      } else if (cid === 'denmark_rings') {
        for (var r = 0; r < 3; r++) {
          active.items.push({ x: 240 + r * 300, y: 520 + (r % 2) * 180, r: 78, vx: (r % 2 ? -1 : 1) * 140, cd: 0 });
        }
      } else if (cid === 'europe_storm') {
        if (hooks.spawnMultiBall) hooks.spawnMultiBall(6);
        for (var b = 0; b < 5; b++) {
          active.items.push({ x: 180 + b * 180, y: 520 + (b % 2) * 150, r: 52, cd: 0 });
        }
      } else if (cid === 'vietnam_chain') {
        for (var v = 0; v < 7; v++) {
          var t = v / 6;
          active.items.push({
            x: 150 + t * 780,
            y: 520 + Math.sin(t * Math.PI) * 180,
            r: 46, defused: false, hp: 2, cd: 0
          });
        }
      } else if (cid === 'asia_train') {
        for (var c = 0; c < 6; c++) {
          active.items.push({ x: 180 + c * 116, y: 580, w: 96, h: 68, alive: true, hp: 4, cd: 0 });
        }
        active.trainDir = 1;
      }

      callout(def.name + '!', '#FFD93D');
      audio('start');
      return active;
    }

    function addProgress(n, x, y) {
      if (!active) return;
      active.progress = Math.min(active.goal, active.progress + (n || 1));
      var f = fw();
      if (f && x != null && y != null) f.burst(x, y, { type: 'peony', color: active.def.color, scale: 1.15 });
      audio('brickBreak');
      // V1: Never allow an instant <7.5s challenge skip — complete smoothly once pacing minimum is met
      if (active.progress >= active.goal && active.time >= 9.5) {
        var cid = active.id;
        clearVisuals();
        callout('CHALLENGE CLEAR - FRENZY!', '#FF5EC4');
        audio('challengeWin');
        if (hooks.onChallengeComplete) hooks.onChallengeComplete(cid, true);
      }
    }

    function hitAt(x, y, radius) {
      if (!active) return;
      var rad = radius || 65;
      var cid = active.id;
      if (cid === 'ny_windows') {
        active.items.forEach(function (w) {
          if (!w.lit && w.cd <= 0 && Math.abs(x - w.x) < w.w * 0.55 + rad * 0.5 && Math.abs(y - w.y) < w.h * 0.55 + rad * 0.5) {
            w.cd = 0.65; w.hp--;
            if (w.hp <= 0) { w.lit = true; addProgress(1, w.x, w.y); }
            else { var f0 = fw(); if (f0) f0.burst(w.x, w.y, { type: 'ring', color: 0xffd93d, scale: 0.7 }); }
          }
        });
      } else if (cid === 'denmark_rings') {
        active.items.forEach(function (rg) {
          if (rg.cd <= 0 && Math.hypot(x - rg.x, y - rg.y) < rg.r + rad * 0.5) {
            rg.cd = 0.9; addProgress(1, rg.x, rg.y);
          }
        });
      } else if (cid === 'europe_storm') {
        active.items.forEach(function (bp) {
          if (bp.cd <= 0 && Math.hypot(x - bp.x, y - bp.y) < bp.r + rad * 0.5) {
            bp.cd = 0.7; addProgress(1, bp.x, bp.y);
          }
        });
      } else if (cid === 'vietnam_chain') {
        active.items.forEach(function (nd) {
          if (!nd.defused && nd.cd <= 0 && Math.hypot(x - nd.x, y - nd.y) < nd.r + rad * 0.55) {
            nd.cd = 0.75; nd.hp--;
            if (nd.hp <= 0) { nd.defused = true; addProgress(1, nd.x, nd.y); }
            else { var f1 = fw(); if (f1) f1.burst(nd.x, nd.y, { type: 'ring', color: 0xf7c948, scale: 0.7 }); }
          }
        });
      } else if (cid === 'asia_train') {
        active.items.forEach(function (car) {
          if (car.alive && car.cd <= 0 && Math.abs(x - car.x) < car.w * 0.55 + rad * 0.5 && Math.abs(y - car.y) < car.h * 0.55 + rad * 0.5) {
            car.cd = 0.5; car.hp--;
            if (car.hp <= 0) { car.alive = false; addProgress(1, car.x, car.y); }
            else { var f2 = fw(); if (f2) f2.burst(car.x, car.y, { type: 'peony', color: 0xff4d1c, scale: 0.65 }); }
          }
        });
      }
    }

    function update(dt, balls, batRect) {
      if (!active) { if (gfx.visible) gfx.clear().setVisible(false); if (uiGfx.visible) uiGfx.clear().setVisible(false); return; }
      gfx.clear().setVisible(true);
      uiGfx.clear().setVisible(true);

      active.time += dt;
      active.timeLeft = Math.max(0, active.timeLeft - dt);
      for (var cdI = 0; cdI < active.items.length; cdI++) {
        if (active.items[cdI].cd > 0) active.items[cdI].cd = Math.max(0, active.items[cdI].cd - dt);
      }
      if (active.progress >= active.goal && active.time >= 9.5) {
        var wonCid = active.id;
        clearVisuals();
        callout('CHALLENGE CLEAR - FRENZY!', '#FF5EC4');
        audio('challengeWin');
        if (hooks.onChallengeComplete) hooks.onChallengeComplete(wonCid, true);
        return;
      }
      var cid = active.id;

      if (cid === 'ny_windows') {
        for (var wi = 0; wi < active.items.length; wi++) {
          var w = active.items[wi];
          gfx.fillStyle(w.lit ? 0xffd93d : 0x161b2c, w.lit ? 0.95 : 0.88);
          gfx.fillRoundedRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h, 8);
          gfx.lineStyle(4, w.lit ? 0xffffff : 0x38b6ff, 0.95);
          gfx.strokeRoundedRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h, 8);
          // Window muntin cross
          gfx.lineStyle(3, w.lit ? 0xb45309 : 0x0b0e18, 0.85);
          gfx.lineBetween(w.x, w.y - w.h / 2, w.x, w.y + w.h / 2);
          gfx.lineBetween(w.x - w.w / 2, w.y, w.x + w.w / 2, w.y);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 34); });
      } else if (cid === 'niagara_wave') {
        active.spawnCd -= dt;
        if (active.spawnCd <= 0 && active.items.length < 10) {
          active.spawnCd = 1.05;
          active.items.push({ baseX: rand(180, 900), x: 540, y: 360, vy: 360, phase: rand(0, 6.28), r: 30, caught: false });
        }
        // Draw sweeping wave guides
        gfx.lineStyle(4, 0x38e8ff, 0.4);
        for (var wy = 420; wy < 1460; wy += 160) {
          gfx.lineBetween(GEO.FX0 + 40, wy, GEO.FX1 - 40, wy);
        }
        for (var oi = active.items.length - 1; oi >= 0; oi--) {
          var orb = active.items[oi];
          orb.y += orb.vy * dt;
          orb.x = clamp(orb.baseX + Math.sin(active.time * 3.5 + orb.phase) * 140, GEO.FX0 + 50, GEO.FX1 - 50);
          gfx.fillStyle(0x38e8ff, 0.92); gfx.fillCircle(orb.x, orb.y, orb.r);
          gfx.lineStyle(4, 0xffffff, 0.95); gfx.strokeCircle(orb.x, orb.y, orb.r);
          var caught = batRect && Math.abs(orb.x - batRect.x) < batRect.w * 0.55 + orb.r && Math.abs(orb.y - batRect.y) < batRect.h + orb.r;
          if (caught) {
            active.items.splice(oi, 1);
            addProgress(1, orb.x, orb.y);
            if (!active) return;
          } else if (orb.y > GEO.FY1 + 40) {
            active.items.splice(oi, 1);
          }
        }
      } else if (cid === 'denmark_rings') {
        for (var ri = 0; ri < active.items.length; ri++) {
          var rg = active.items[ri];
          rg.cd = Math.max(0, rg.cd - dt);
          rg.x += rg.vx * dt;
          if (rg.x < GEO.FX0 + 110 || rg.x > GEO.FX1 - 110) rg.vx = -rg.vx;
          gfx.lineStyle(9, rg.cd > 0 ? 0xffffff : 0x52ffb8, 0.92);
          gfx.strokeCircle(rg.x, rg.y, rg.r);
          gfx.lineStyle(4, 0xffe77a, 0.8);
          gfx.strokeCircle(rg.x, rg.y, rg.r * 0.72);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 24); });
      } else if (cid === 'europe_storm') {
        for (var si = 0; si < active.items.length; si++) {
          var bp = active.items[si];
          bp.cd = Math.max(0, bp.cd - dt);
          gfx.fillStyle(bp.cd > 0 ? 0xffffff : 0x9d4edd, 0.85);
          gfx.fillCircle(bp.x, bp.y, bp.r);
          gfx.lineStyle(5, 0x00c2ff, 0.95);
          gfx.strokeCircle(bp.x, bp.y, bp.r);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 26); });
      } else if (cid === 'vietnam_chain') {
        // Draw glowing fuse line connecting nodes
        gfx.lineStyle(6, 0xf7c948, 0.8);
        gfx.beginPath();
        for (var fi = 0; fi < active.items.length; fi++) {
          var fn = active.items[fi];
          if (fi === 0) gfx.moveTo(fn.x, fn.y); else gfx.lineTo(fn.x, fn.y);
        }
        gfx.strokePath();
        for (var vi = 0; vi < active.items.length; vi++) {
          var nd = active.items[vi];
          gfx.fillStyle(nd.defused ? 0x10b981 : 0xe6392e, 0.95);
          gfx.fillCircle(nd.x, nd.y, nd.r);
          gfx.lineStyle(5, nd.defused ? 0xffffff : 0xf7c948, 0.95);
          gfx.strokeCircle(nd.x, nd.y, nd.r);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 32); });
      } else if (cid === 'asia_train') {
        // Rail track
        gfx.lineStyle(6, 0x8a92a8, 0.85);
        gfx.lineBetween(GEO.FX0 + 10, 618, GEO.FX1 - 10, 618);
        var minCarX = 1e9, maxCarX = -1e9;
        active.items.forEach(function (c) { if (c.alive) { minCarX = Math.min(minCarX, c.x); maxCarX = Math.max(maxCarX, c.x); } });
        if (maxCarX > GEO.FX1 - 80) active.trainDir = -1;
        if (minCarX < GEO.FX0 + 80) active.trainDir = 1;
        for (var ci = 0; ci < active.items.length; ci++) {
          var car = active.items[ci];
          if (!car.alive) continue;
          car.x += active.trainDir * 290 * dt;
          gfx.fillStyle(ci === 0 ? 0xff4d1c : 0x454a58, 0.95);
          gfx.fillRoundedRect(car.x - car.w / 2, car.y - car.h / 2, car.w, car.h, 8);
          gfx.lineStyle(4, 0xffb703, 0.95);
          gfx.strokeRoundedRect(car.x - car.w / 2, car.y - car.h / 2, car.w, car.h, 8);
          gfx.fillStyle(0xffb703, 0.9);
          gfx.fillRect(car.x - 16, car.y - 12, 32, 22);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 32); });
      }

      if (!active) return;

      // Progress + Timer bar below slim challenge header (y = 234..252)
      var bw = 820, bh = 18, bx = 540 - bw / 2, by = 234;
      uiGfx.fillStyle(0x090b12, 0.92);
      uiGfx.fillRoundedRect(bx - 4, by - 4, bw + 8, bh + 8, 8);
      uiGfx.fillStyle(active.def.color, 1);
      uiGfx.fillRoundedRect(bx, by, bw * clamp(active.progress / active.goal, 0, 1), bh, 6);
      // Time bar thin stripe right below
      uiGfx.fillStyle(0xffffff, 0.9);
      uiGfx.fillRect(bx, by + bh + 6, bw * clamp(active.timeLeft / active.duration, 0, 1), 5);
      uiGfx.lineStyle(3, 0xffffff, 0.9);
      uiGfx.strokeRoundedRect(bx - 2, by - 2, bw + 4, bh + 4, 7);

      // Timeout -> no punishment, proceed smoothly to Boss!
      if (active.timeLeft <= 0) {
        var cidEnd = active.id;
        clearVisuals();
        callout('BOSS APPROACHING!', '#FF9F1C');
        if (hooks.onChallengeComplete) hooks.onChallengeComplete(cidEnd, false);
      }
    }

    return {
      startChallenge: startChallenge,
      hitAt: hitAt,
      update: update,
      clear: clearVisuals,
      isActive: function () { return !!active; },
      getState: function () {
        if (!active) return null;
        return {
          id: active.id,
          name: active.name,
          progress: active.progress,
          goal: active.goal,
          timeLeft: Math.round(active.timeLeft * 10) / 10
        };
      },
      destroy: function () {
        clearVisuals();
        try { gfx.destroy(); uiGfx.destroy(); } catch (e) {}
      }
    };
  }

  GB.Challenges = {
    createManager: createManager
  };
})();
