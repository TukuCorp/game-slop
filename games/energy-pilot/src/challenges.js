// Gridbreaker Mid-Stage Challenges: GB.Challenges.
// 6 distinct challenges (one per era), 12-15s each, visible progress + timer,
// huge FRENZY reward on clear, ZERO punishment on failure.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CHALLENGES = GB.CHALLENGES;
  var SHELL_FRAMES = ['shell-peony', 'shell-ring', 'shell-crackle', 'shell-willow', 'shell-comet'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function hasTex(scene, key) { try { return !!(scene && scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }
  function hasFrame(scene, key, frame) {
    try { return hasTex(scene, key) && scene.textures.get(key).has(frame); } catch (e) { return false; }
  }
  function destroySprite(s) { if (s) { try { s.destroy(); } catch (e) {} } }

  function createManager(scene, hooks) {
    hooks = hooks || {};
    var gfx = scene.add.graphics().setDepth(26).setVisible(false);
    var uiGfx = scene.add.graphics().setDepth(48).setVisible(false);
    var titleImg = null, titleBg = null;
    var active = null;
    var ADD = (typeof Phaser !== 'undefined' && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;

    function fw() { return hooks.getFireworks ? hooks.getFireworks() : null; }
    function audio(ev) { if (hooks.playAudio) hooks.playAudio(ev); }
    function callout(txt, col) { if (hooks.callout) hooks.callout(txt, col); }
    function brickAtlas() { var k = active && 'bricks_' + active.eraId; return k && hasFrame(scene, k, 'coal') ? k : null; }

    function makeImg(x, y, key, frame, depth, w, h, additive) {
      if (!hasFrame(scene, key, frame)) return null;
      var sp = scene.add.image(x, y, key, frame).setDepth(depth);
      if (w && h) sp.setDisplaySize(w, h);
      if (additive && sp.setBlendMode) sp.setBlendMode(ADD);
      return sp;
    }

    function destroyItemSprites(it) {
      if (!it) return;
      destroySprite(it.sp); it.sp = null;
      destroySprite(it.sp2); it.sp2 = null;
      destroySprite(it.glow); it.glow = null;
    }

    function clearVisuals() {
      if (active && active.items) {
        for (var i = 0; i < active.items.length; i++) destroyItemSprites(active.items[i]);
      }
      if (titleImg) { destroySprite(titleImg); titleImg = null; }
      if (titleBg) { destroySprite(titleBg); titleBg = null; }
      gfx.clear().setVisible(false); uiGfx.clear().setVisible(false);
      active = null;
    }

    function startChallenge(eraId) {
      clearVisuals();
      var era = GB.ERAS[eraId] || GB.ERAS.ny;
      var cid = era.challengeId || 'ny_windows';
      var def = CHALLENGES[cid] || CHALLENGES.ny_windows;

      if (GB.Render && GB.Render.makeTextTexture) {
        GB.Render.makeTextTexture(scene, 'chal_title_tex', def.name, '#FFD93D', 4, 'D57', '#000000');
        var tw = Math.min(700, Math.max(240, (GB.Render.textWidth ? GB.Render.textWidth(def.name, 'D57', 4) : 240) + 40));
        titleBg = scene.add.rectangle(GEO.CX, 212, tw, 38, 0x090b12, 0.94).setDepth(48);
        titleBg.setStrokeStyle(2, def.color, 0.95);
        titleImg = scene.add.image(GEO.CX, 212, 'chal_title_tex').setDepth(49);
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
        smoke: [],
        smokeCd: 0,
        spawnCd: 0
      };

      var bKey = brickAtlas();
      // Populate era-specific interactive challenge targets using embedded painted art
      if (cid === 'ny_windows') {
        for (var i = 0; i < 8; i++) {
          var col = i % 4, row = Math.floor(i / 4);
          var wx = GEO.fx(210 + col * 220), wy = 460 + row * 190;
          var wsp = bKey ? makeImg(wx, wy, bKey, 'coal', 25, 110, 86, false) : null;
          if (wsp) wsp.setTint(0x3a4d78);
          var wglow = makeImg(wx, wy, 'fw_atlas', 'fw_light', 24, 210, 180, true);
          if (wglow) wglow.setTint(0xffb703).setAlpha(0.12);
          active.items.push({ x: wx, y: wy, w: 120, h: 96, lit: false, hp: 2, cd: 0, sp: wsp, glow: wglow, litApplied: false });
        }
      } else if (cid === 'niagara_wave') {
        active.spawnCd = 0.25;
      } else if (cid === 'denmark_rings') {
        for (var r = 0; r < 3; r++) {
          var rx = GEO.fx(240 + r * 300), ry = 520 + (r % 2) * 180;
          var rOuter = makeImg(rx, ry, 'fw_atlas', 'fw_ring', 27, 186, 186, true);
          var rInner = makeImg(rx, ry, 'fw_atlas', 'fw_ring', 28, 128, 128, true);
          var rGlow = makeImg(rx, ry, 'fw_atlas', 'fw_light', 25, 220, 220, true);
          if (rOuter) rOuter.setTint(0x52ffb8).setAlpha(0.95);
          if (rInner) rInner.setTint(0xffe77a).setAlpha(0.88);
          if (rGlow) rGlow.setTint(0x38e8ff).setAlpha(0.35);
          active.items.push({ x: rx, y: ry, r: 78, vx: (r % 2 ? -1 : 1) * 140, cd: 0, sp: rOuter, sp2: rInner, glow: rGlow });
        }
      } else if (cid === 'europe_storm') {
        if (hooks.spawnMultiBall) hooks.spawnMultiBall(6);
        for (var b = 0; b < 5; b++) {
          var bx = GEO.fx(180 + b * 180), by = 520 + (b % 2) * 150;
          var sFrame = SHELL_FRAMES[b % SHELL_FRAMES.length];
          var bsp = makeImg(bx, by, GB.Look.aged(scene, 'weapons', active.eraId, 100), sFrame, 28, 120, 120, false);
          var bglow = makeImg(bx, by, 'fw_atlas', 'fw_light', 25, 165, 165, true);
          if (bglow) bglow.setTint(0x9d4edd).setAlpha(0.5);
          active.items.push({ x: bx, y: by, r: 52, cd: 0, sp: bsp, glow: bglow, phase: b * 1.1 });
        }
      } else if (cid === 'vietnam_chain') {
        for (var v = 0; v < 7; v++) {
          var t = v / 6;
          var vx = GEO.fx(150 + t * 780), vy = 520 + Math.sin(t * Math.PI) * 180;
          var vFrame = SHELL_FRAMES[v % SHELL_FRAMES.length];
          var vsp = makeImg(vx, vy, GB.Look.aged(scene, 'weapons', active.eraId, 100), vFrame, 28, 108, 108, false);
          var vglow = makeImg(vx, vy, 'fw_atlas', 'fw_light', 25, 150, 150, true);
          if (vglow) vglow.setTint(0xff4d1c).setAlpha(0.55);
          active.items.push({ x: vx, y: vy, r: 46, defused: false, hp: 2, cd: 0, sp: vsp, glow: vglow, defusedApplied: false });
        }
      } else if (cid === 'asia_train') {
        for (var c = 0; c < 6; c++) {
          var cx = GEO.ox(180 + c * 116), cy = 580;
          var cFrame = c === 0 ? 'furnace' : 'coal';
          var csp = bKey ? makeImg(cx, cy, bKey, cFrame, 28, 104, 72, false) : null;
          var cglow = c === 0 ? makeImg(cx, cy, 'fw_atlas', 'fw_light', 25, 160, 130, true) : null;
          if (cglow) cglow.setTint(0xff5a1f).setAlpha(0.55);
          active.items.push({ x: cx, y: cy, w: 96, h: 68, alive: true, hp: 4, cd: 0, sp: csp, glow: cglow, isLoco: c === 0 });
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
      if (hooks.onProgress) hooks.onProgress();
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
      var bKey = brickAtlas();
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
            if (car.hp <= 0) {
              car.alive = false;
              destroyItemSprites(car);
              addProgress(1, car.x, car.y);
            } else {
              if (!car.isLoco && car.sp && bKey) {
                var nextFrame = car.hp <= 1 ? 'coal-broken' : (car.hp === 2 ? 'coal-cracked' : 'coal');
                if (hasFrame(scene, bKey, nextFrame)) car.sp.setFrame(nextFrame).setDisplaySize(104, 72);
              }
              var f2 = fw(); if (f2) f2.burst(car.x, car.y, { type: 'peony', color: 0xff4d1c, scale: 0.65 });
            }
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
      var bKey = brickAtlas();

      if (cid === 'ny_windows') {
        for (var wi = 0; wi < active.items.length; wi++) {
          var w = active.items[wi];
          var pulseW = 0.72 + 0.28 * Math.sin(active.time * 6 + wi);
          if (w.lit && !w.litApplied) {
            w.litApplied = true;
            if (w.sp && bKey && hasFrame(scene, bKey, 'coal')) {
              w.sp.setFrame('coal').setDisplaySize(110, 86).setTint(0xffd23f).setTintMode(Phaser.TintModes.FILL);   // a lit pane is one flat yellow block
            }
          }
          if (w.glow) {
            w.glow.setAlpha(w.lit ? (0.68 * pulseW) : 0.1);
            w.glow.setScale(w.lit ? (1.85 + 0.2 * pulseW) : 1.1);
          }
          // Brownstone window casing, warm glow sill and muntin bars over painted brick pane
          gfx.lineStyle(6, w.lit ? 0xffe066 : 0x4b5d82, 0.96);
          gfx.strokeRoundedRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h, 8);
          if (w.lit) {
            gfx.fillStyle(0xffd93d, 0.24 * pulseW);
            gfx.fillRoundedRect(w.x - w.w / 2 - 8, w.y - w.h / 2 - 8, w.w + 16, w.h + 16, 12);
          }
          gfx.lineStyle(3, w.lit ? 0x92400e : 0x111827, 0.9);
          gfx.lineBetween(w.x, w.y - w.h / 2 + 4, w.x, w.y + w.h / 2 - 4);
          gfx.lineBetween(w.x - w.w / 2 + 4, w.y, w.x + w.w / 2 - 4, w.y);
          // Window sill ledge
          gfx.fillStyle(w.lit ? 0xd97706 : 0x2a334a, 0.95);
          gfx.fillRoundedRect(w.x - w.w / 2 - 8, w.y + w.h / 2 - 2, w.w + 16, 10, 3);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 34); });
      } else if (cid === 'niagara_wave') {
        active.spawnCd -= dt;
        if (active.spawnCd <= 0 && active.items.length < 10) {
          active.spawnCd = 1.05;
          var bx0 = GEO.fx(rand(180, 900));
          var osp = makeImg(bx0, 360, GB.Look.aged(scene, 'weapons', active.eraId, 100), 'plasma', 28, 86, 86, false);
          var oglow = makeImg(bx0, 360, 'fw_atlas', 'fw_light', 25, 130, 130, true);
          if (oglow) oglow.setTint(0x38e8ff).setAlpha(0.55);
          active.items.push({ baseX: bx0, x: bx0, y: 360, vy: 360, phase: rand(0, 6.28), r: 30, caught: false, sp: osp, glow: oglow });
        }
        // Flowing alternating-current sine-wave ribbons
        gfx.lineStyle(4, 0x38e8ff, 0.36);
        for (var wy = 440; wy < 1460; wy += 200) {
          gfx.beginPath();
          for (var sx = GEO.FX0 + 40; sx <= GEO.FX1 - 40; sx += 40) {
            var sy = wy + Math.sin(sx * 0.012 + active.time * 4 + wy) * 22;
            if (sx === GEO.FX0 + 40) gfx.moveTo(sx, sy); else gfx.lineTo(sx, sy);
          }
          gfx.strokePath();
        }
        for (var oi = active.items.length - 1; oi >= 0; oi--) {
          var orb = active.items[oi];
          orb.y += orb.vy * dt;
          orb.x = clamp(orb.baseX + Math.sin(active.time * 3.5 + orb.phase) * 140, GEO.FX0 + 50, GEO.FX1 - 50);
          if (orb.sp) { orb.sp.setPosition(orb.x, orb.y); orb.sp.rotation += dt * 3.6; }
          else { gfx.fillStyle(0x38e8ff, 0.92); gfx.fillCircle(orb.x, orb.y, orb.r); }
          if (orb.glow) orb.glow.setPosition(orb.x, orb.y);
          var caught = batRect && Math.abs(orb.x - batRect.x) < batRect.w * 0.55 + orb.r && Math.abs(orb.y - batRect.y) < batRect.h + orb.r;
          if (caught) {
            destroyItemSprites(orb);
            active.items.splice(oi, 1);
            addProgress(1, orb.x, orb.y);
            if (!active) return;
          } else if (orb.y > GEO.FY1 + 40) {
            destroyItemSprites(orb);
            active.items.splice(oi, 1);
          }
        }
      } else if (cid === 'denmark_rings') {
        for (var ri = 0; ri < active.items.length; ri++) {
          var rg = active.items[ri];
          rg.cd = Math.max(0, rg.cd - dt);
          rg.x += rg.vx * dt;
          if (rg.x < GEO.FX0 + 110 || rg.x > GEO.FX1 - 110) rg.vx = -rg.vx;
          var rPulse = 1 + 0.07 * Math.sin(active.time * 8 + ri * 2);
          if (rg.sp) {
            rg.sp.setPosition(rg.x, rg.y).setDisplaySize(186 * rPulse, 186 * rPulse);
            rg.sp.rotation += dt * 1.4;
            rg.sp.setTint(rg.cd > 0 ? 0xffffff : 0x52ffb8);
          } else {
            gfx.lineStyle(9, rg.cd > 0 ? 0xffffff : 0x52ffb8, 0.92); gfx.strokeCircle(rg.x, rg.y, rg.r);
          }
          if (rg.sp2) {
            rg.sp2.setPosition(rg.x, rg.y).setDisplaySize(128 / rPulse, 128 / rPulse);
            rg.sp2.rotation -= dt * 2.1;
          }
          if (rg.glow) {
            rg.glow.setPosition(rg.x, rg.y);
            rg.glow.setAlpha(rg.cd > 0 ? 0.72 : 0.34);
          }
          // Glowing firework spark dots orbiting ring rim
          for (var spk = 0; spk < 4; spk++) {
            var sa = active.time * 2.8 + ri + spk * 1.57;
            gfx.fillStyle(spk % 2 ? 0xffe77a : 0x52ffb8, 0.92);
            gfx.fillCircle(rg.x + Math.cos(sa) * rg.r, rg.y + Math.sin(sa) * rg.r, 6);
          }
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 24); });
      } else if (cid === 'europe_storm') {
        for (var si = 0; si < active.items.length; si++) {
          var bp = active.items[si];
          bp.cd = Math.max(0, bp.cd - dt);
          var bob = Math.sin(active.time * 4 + bp.phase) * 7;
          var sc = bp.cd > 0 ? 1.18 : (1 + 0.06 * Math.sin(active.time * 6 + bp.phase));
          if (bp.sp) {
            bp.sp.setPosition(bp.x, bp.y + bob).setDisplaySize(120 * sc, 120 * sc);
            bp.sp.rotation = Math.sin(active.time * 2.2 + bp.phase) * 0.16;
            if (bp.cd > 0) bp.sp.setTint(0xffffff); else bp.sp.clearTint();
          } else {
            gfx.fillStyle(bp.cd > 0 ? 0xffffff : 0x9d4edd, 0.85); gfx.fillCircle(bp.x, bp.y, bp.r);
          }
          if (bp.glow) {
            bp.glow.setPosition(bp.x, bp.y + bob);
            bp.glow.setTint(bp.cd > 0 ? 0x38e8ff : 0x9d4edd).setAlpha(bp.cd > 0 ? 0.85 : 0.45);
          }
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 26); });
      } else if (cid === 'vietnam_chain') {
        // Visible braided fuse rope with animated burning spark travelling along armed segments
        gfx.lineStyle(12, 0x1b120c, 0.92);
        gfx.beginPath();
        for (var f0 = 0; f0 < active.items.length; f0++) {
          if (f0 === 0) gfx.moveTo(active.items[f0].x, active.items[f0].y);
          else gfx.lineTo(active.items[f0].x, active.items[f0].y);
        }
        gfx.strokePath();
        for (var fi = 0; fi < active.items.length - 1; fi++) {
          var aNode = active.items[fi], bNode = active.items[fi + 1];
          var segSafe = aNode.defused && bNode.defused;
          gfx.lineStyle(6, segSafe ? 0x10b981 : 0xf7c948, 0.92);
          gfx.lineBetween(aNode.x, aNode.y, bNode.x, bNode.y);
          if (!segSafe) {
            var spT = (active.time * 1.4 + fi * 0.27) % 1;
            var spX = aNode.x + (bNode.x - aNode.x) * spT;
            var spY = aNode.y + (bNode.y - aNode.y) * spT;
            gfx.fillStyle(0xff4d1c, 0.9); gfx.fillCircle(spX, spY, 10);
            gfx.fillStyle(0xffffff, 0.98); gfx.fillCircle(spX, spY, 5);
          }
        }
        for (var vi = 0; vi < active.items.length; vi++) {
          var nd = active.items[vi];
          var ndPulse = 1 + 0.06 * Math.sin(active.time * 7 + vi);
          if (nd.defused && !nd.defusedApplied) {
            nd.defusedApplied = true;
            if (nd.sp) nd.sp.setTint(0x34d399).setAlpha(0.72);
            if (nd.glow) nd.glow.setTint(0x10b981).setAlpha(0.58);
          }
          if (nd.sp) {
            var sz = nd.defused ? 96 : 112 * ndPulse;
            nd.sp.setDisplaySize(sz, sz);
          } else {
            gfx.fillStyle(nd.defused ? 0x10b981 : 0xe6392e, 0.95); gfx.fillCircle(nd.x, nd.y, nd.r);
          }
          if (nd.glow) nd.glow.setAlpha(nd.defused ? 0.45 : (0.5 + 0.25 * Math.sin(active.time * 9 + vi)));
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 32); });
      } else if (cid === 'asia_train') {
        // Rail track with wooden sleepers and twin steel rails
        gfx.fillStyle(0x3b2a1e, 0.9);
        for (var sl = GEO.FX0 + 24; sl < GEO.FX1 - 20; sl += 34) {
          gfx.fillRect(sl - 5, 614, 10, 22);
        }
        gfx.lineStyle(5, 0xcbd5e1, 0.92);
        gfx.lineBetween(GEO.FX0 + 10, 619, GEO.FX1 - 10, 619);
        gfx.lineStyle(4, 0x64748b, 0.9);
        gfx.lineBetween(GEO.FX0 + 10, 629, GEO.FX1 - 10, 629);

        var minCarX = 1e9, maxCarX = -1e9, loco = null;
        active.items.forEach(function (c) {
          if (c.alive) {
            minCarX = Math.min(minCarX, c.x); maxCarX = Math.max(maxCarX, c.x);
            if (c.isLoco) loco = c;
          }
        });
        if (maxCarX > GEO.FX1 - 80) active.trainDir = -1;
        if (minCarX < GEO.FX0 + 80) active.trainDir = 1;

        // Spawn rising coal smoke puffs from the locomotive chimney
        active.smokeCd -= dt;
        var smokeSrc = loco || active.items.find(function (c) { return c.alive; });
        if (smokeSrc && active.smokeCd <= 0) {
          active.smokeCd = 0.09;
          active.smoke.push({ x: smokeSrc.x + rand(-14, 14), y: smokeSrc.y - 36, vx: -active.trainDir * rand(25, 65), vy: rand(-120, -75), r: rand(12, 20), life: 1.0 });
        }
        for (var sm = active.smoke.length - 1; sm >= 0; sm--) {
          var pSm = active.smoke[sm];
          pSm.life -= dt * 1.15;
          pSm.x += pSm.vx * dt; pSm.y += pSm.vy * dt; pSm.r += dt * 22;
          if (pSm.life <= 0) { active.smoke.splice(sm, 1); continue; }
          gfx.fillStyle(0x232632, pSm.life * 0.65);
          gfx.fillCircle(pSm.x, pSm.y, pSm.r);
          gfx.lineStyle(2, 0x94a3b8, pSm.life * 0.35);
          gfx.strokeCircle(pSm.x, pSm.y, pSm.r * 0.72);
        }

        // Draw couplers, wheels and move painted furnace/coal brick sprites
        var prevAlive = null;
        for (var ci = 0; ci < active.items.length; ci++) {
          var car = active.items[ci];
          if (!car.alive) continue;
          car.x += active.trainDir * 290 * dt;
          if (prevAlive) {
            gfx.lineStyle(6, 0x94a3b8, 0.95);
            gfx.lineBetween(prevAlive.x + 44, car.y + 12, car.x - 44, car.y + 12);
          }
          prevAlive = car;
          // Bogie wheels on rail
          gfx.fillStyle(0x1e293b, 1);
          gfx.fillCircle(car.x - 28, car.y + 34, 11);
          gfx.fillCircle(car.x + 28, car.y + 34, 11);
          gfx.lineStyle(3, 0xffb703, 0.9);
          gfx.strokeCircle(car.x - 28, car.y + 34, 11);
          gfx.strokeCircle(car.x + 28, car.y + 34, 11);
          if (car.sp) {
            car.sp.setPosition(car.x, car.y);
            if (car.cd > 0.35) car.sp.setTint(0xffffff); else car.sp.clearTint();
          } else {
            gfx.fillStyle(car.isLoco ? 0xff4d1c : 0x454a58, 0.95);
            gfx.fillRoundedRect(car.x - car.w / 2, car.y - car.h / 2, car.w, car.h, 8);
          }
          if (car.glow) car.glow.setPosition(car.x, car.y);
        }
        if (balls) balls.forEach(function (b) { if (!b.dead) hitAt(b.x, b.y, 32); });
      }

      if (!active) return;

      // Progress + Timer bar below slim challenge header (y = 234..252)
      var bw = 820, bh = 18, bx = GEO.CX - bw / 2, by = 234;
      uiGfx.fillStyle(0x090b12, 0.92);
      uiGfx.fillRoundedRect(bx - 4, by - 4, bw + 8, bh + 8, 8);
      uiGfx.fillStyle(active.def.color, 1);
      uiGfx.fillRoundedRect(bx, by, bw * clamp(active.progress / active.goal, 0, 1), bh, 6);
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
        destroySprite(gfx); destroySprite(uiGfx);
      }
    };
  }

  GB.Challenges = {
    createManager: createManager
  };
})();
