// Gridbreaker bosses: GB.Bosses. One painted boss per era, moving in parts (bossrig.js).
// The ball tears the armour parts off, each one opens the core wider and drops a weapon. Red spiked shots can be dodged,
// or flicked back at the boss with the same swing that makes a power shot.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, BOSSES = GB.BOSSES;
  var TOUGH = GEO.LAND ? 1.4 : 1;   // a wide field and a wide bat land more hits
  var HOME_Y = GEO.LAND ? 700 : 590, BIG = GEO.LAND ? 1.55 : 1.04;
  var PART_HP = 9, INTRO = 0.82, DEATH = 1.35, BAR_Y = 262;
  var MOVES = { baron: ['lanes', 'fan', 'enemy'], sturgeon: ['fan', 'lanes', 'enemy'], kraken: ['sweep', 'lanes', 'enemy'], hydra: ['fan', 'sweep', 'enemy'], junk: ['sweep', 'fan', 'enemy'], dragon: ['fan', 'sweep', 'lanes', 'enemy'] };
  var ENEMY = { baron: 'slick', sturgeon: 'smog', kraken: 'slick', hydra: 'chain', junk: 'smog', dragon: 'train' };
  var DROPS = ['rockets', 'solar', 'hydro', 'wind', 'link'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // The red spiked shot: the same shape language as a drop to dodge
  function shotTexture(scene) {
    if (scene.textures.exists('boss_shot')) return;
    var tex = scene.textures.createCanvas('boss_shot', 96, 96), c = tex.context;
    function star(r0, r1, fill) { c.beginPath(); for (var i = 0; i < 20; i++) { var a = i * Math.PI / 10, r = i % 2 ? r1 : r0; c.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } c.closePath(); c.fillStyle = fill; c.fill(); }
    star(47, 30, '#1a0508'); star(42, 27, '#ff2a1f'); star(30, 22, '#ff7a1f');
    c.beginPath(); c.arc(48, 48, 15, 0, 7); c.fillStyle = '#fff3c4'; c.fill();
    tex.refresh();
  }

  function createManager(scene, hooks) {
    var gfx = scene.add.graphics().setDepth(31).setVisible(false);
    var uiGfx = scene.add.graphics().setDepth(48).setVisible(false);
    var active = null, extras = [];
    shotTexture(scene);

    function burst(x, y, o) { var f = hooks.getFireworks(); if (f) f.burst(x, y, o); }
    function audio(ev) { hooks.playAudio(ev); }
    function keep(o) { extras.push(o); return o; }
    function light(depth, tint) { return keep(scene.add.image(0, 0, 'fw_atlas', 'fw_light').setDepth(depth).setTint(tint).setBlendMode(Phaser.BlendModes.ADD)); }

    function clearVisuals() {
      extras.forEach(function (o) { o.destroy(); }); extras = [];
      if (active) { active.rig.destroy(); active.shots.forEach(function (h) { h.sp.destroy(); }); }
      gfx.clear().setVisible(false); uiGfx.clear().setVisible(false);
      active = null;
    }

    function startBoss(eraId) {
      clearVisuals();
      var id = GB.ERAS[eraId].bossId, def = BOSSES[id], rig = GB.BossRig.create(scene, id, 'boss-' + id);
      var scale = Math.min(def.w / rig.W, def.h / rig.H) * BIG, weak = GB.LOCAL_ART.weak[id];
      active = {
        id: id, eraId: eraId, name: def.name, def: def, rig: rig, hp: def.maxHp * TOUGH, maxHp: def.maxHp * TOUGH, trailHp: def.maxHp * TOUGH, phase: 1,
        x: GEO.CX, y: -400, w: rig.W * scale, h: rig.H * scale, scale: scale, pose: null,
        weak: { x: weak[0] - 0.5, y: weak[1] - 0.5 }, weakX: 0, weakY: 0, weakR: GEO.LAND ? 74 : 56,
        intro: INTRO, landed: false, time: 0, recoil: 0, flash: 0, flashCd: 0, wind: 0,
        attackTimer: 2.2, attackIndex: 0, telegraph: null, queue: [], shots: [], dropCd: 9, dropIdx: 0, dying: false, deathTimer: 0, salvoCd: 0,
        aura: light(21, def.color).setAlpha(0.32).setScale(def.w * BIG / 110),
        core: light(23, def.weakColor), ring: keep(scene.add.image(0, 0, 'fw_atlas', 'fw_ring').setDepth(23).setTint(def.weakColor).setBlendMode(Phaser.BlendModes.ADD)),
        nameText: keep(GB.Look.text(scene, eraId, GEO.CX, BAR_Y, def.name, 34, 0xffffff).setDepth(49)),
        title: keep(GB.Look.text(scene, eraId, GEO.CX, 1130, def.name, 120, 0xffd93d).setDepth(79))
      };
      if (active.title.width > 960) active.title.setFontSize(Math.floor(120 * 960 / active.title.width));
      pose(0, true);
      audio('bossTelegraph');
      return active;
    }

    // Everything that moves the picture: breathing, sway, recoil, wind-up
    function pose(dt, calm) {
      var a = active, spd = a.phase === 2 ? 1.45 : 1, breath = calm ? 0 : Math.sin(a.time * 3.1 * spd) * 0.018;
      a.pose = { x: a.x, y: a.y, sx: a.scale * (1 + breath + a.recoil * 0.04), sy: a.scale * (1 - breath - a.recoil * 0.05), lean: calm ? 0 : Math.sin(a.time * 0.95 * spd + 0.6) * 0.035,
        t: a.time * spd, wind: a.wind, flash: a.flash > 0, tint: a.phase === 2 ? 0xffb58a : 0xffffff, alpha: a.dying ? clamp(a.deathTimer / 0.3, 0, 1) : 1 };
      a.rig.place(a.pose, dt); a.rig.updateLoose(dt);
      var ox = a.weak.x * a.rig.W * a.pose.sx, oy = a.weak.y * a.rig.H * a.pose.sy, c = Math.cos(a.pose.lean), s = Math.sin(a.pose.lean);
      a.weakX = a.x + ox * c - oy * s; a.weakY = a.y + ox * s + oy * c;
      var beat = 0.5 + 0.5 * Math.sin(a.time * 6);
      a.aura.setPosition(a.x, a.y).setAlpha(a.pose.alpha * (0.26 + 0.08 * beat));
      a.core.setPosition(a.weakX, a.weakY).setScale(a.weakR / 40 * (1 + 0.12 * beat)).setAlpha(a.pose.alpha * (0.55 + 0.25 * beat));
      a.ring.setPosition(a.weakX, a.weakY).setDisplaySize(a.weakR * (2.3 + 0.25 * beat), a.weakR * (2.3 + 0.25 * beat)).setAlpha(a.pose.alpha * 0.9);
    }

    function tearOff(p, opts) {
      var a = active, c = a.rig.partCentre(p, a.pose), dir = c.x < a.x - 20 ? -1 : c.x > a.x + 20 ? 1 : rand(0, 1) < 0.5 ? -1 : 1;
      a.rig.tearOff(p, dir);
      a.weakR += GEO.LAND ? 16 : 12;   // the core opens wider
      hooks.callout(p.name + ' TORN OFF!', '#FFD93D');
      audio('partBreak'); hooks.shake(0.016, 260);
      burst(c.x, c.y, { type: 'finale', color: a.def.color, scale: 1.5 });
      if (hooks.onPartBroken) hooks.onPartBroken(c.x, c.y, opts);
      drop(c.x, c.y);
    }
    function drop(x, y) {
      active.dropCd = 13;
      hooks.spawnBossDrop(DROPS[active.dropIdx++ % DROPS.length], clamp(x, GEO.FX0 + 110, GEO.FX1 - 110), y);
    }

    // opts: ball (the ball that hit), bat (a shot flicked back), part (armour hit), skipIntro (tests)
    function damage(n, hitX, hitY, opts) {
      opts = opts || {};
      var a = active;
      if (!a || a.dying || (a.intro > 0 && !opts.skipIntro)) return false;
      var raw = Math.max(0.5, +n || 1), at = hitX != null && hitY != null;
      var isWeak = !opts.skipIntro && at && Math.hypot(hitX - a.weakX, hitY - a.weakY) <= a.weakR + 30;
      var amt = Math.min(a.hp, isWeak ? raw * 1.8 : raw), x = at ? hitX : a.x, y = at ? hitY : a.y;
      a.hp = a.hp - amt < 0.01 ? 0 : a.hp - amt;
      a.recoil = Math.min(1, a.recoil + 0.25 + raw * 0.06);
      if (opts.part) { opts.part.flash = 0.06; opts.part.kick = 1; }
      else if (a.flashCd <= 0) { a.flash = 0.05; a.flashCd = 0.4; }   // under 3 flashes a second, whatever hits it
      if (isWeak) {
        audio('bossCrit'); hooks.pop('CRIT!', x, y, '#FFD93D'); hooks.shake(0.009, 110);
        burst(x, y, { type: 'crackle', color: 0xffd93d, scale: 1.35 });
      } else {
        audio('bossHit'); hooks.shake(0.004, 60);
        burst(x, y, { type: 'peony', color: a.def.color, scale: 0.95 });
      }
      hooks.onBossHit(amt, isWeak, opts);
      if (opts.part && a.hp > 0 && (opts.part.hp = (opts.part.hp == null ? PART_HP : opts.part.hp) - raw) <= 0) tearOff(opts.part, opts);
      if (a.def.twoPhase && a.phase === 1 && a.hp > 0 && a.hp <= a.maxHp * 0.5) {
        a.phase = 2;
        hooks.callout('PHASE 2 - MOLTEN DRAGON!', '#FF4D1C');
        audio('ripOpen'); hooks.shake(0.018, 320);
        burst(a.x, a.y, { type: 'finale', color: 0xff4d1c, scale: 1.8 });
        [-1, 1].forEach(function (d) { burst(a.x + d * 180, a.y + 40, { type: 'palm', color: 0xffb703, scale: 1.4 }); });
      }
      if (a.hp <= 0) {
        a.dying = true; a.deathTimer = DEATH; a.salvoCd = 0; a.telegraph = null; a.queue = []; a.wind = 0;
        a.shots.forEach(function (h) { h.sp.destroy(); }); a.shots = [];
        hooks.callout(a.name + ' SHATTERED!', '#FFD93D');
        audio('bossKill'); hooks.shake(0.02, 420);
        hooks.triggerSlowMo(GB.CONFIG.bossKillSlowMoMs || 480);
        burst(a.x, a.y, { type: 'finale', color: a.def.weakColor, scale: 2.1 });
      }
      return true;
    }

    function updateBallCollision(balls) {
      var a = active, boxes = a.rig.boxes(a.pose);
      balls.forEach(function (b) {
        if (b.dead || a.dying) return;
        if (b.bossHitCd > 0) b.bossHitCd = Math.max(0, b.bossHitCd - a.dt);
        var br = b.beam ? 8 : b.huge ? GEO.BALL * 0.9 : GEO.BALL / 2, hit = null, best = 1e9;
        if (b.homeX == null) boxes.forEach(function (q) {
          var dx = b.x - clamp(b.x, q.x - q.hw, q.x + q.hw), dy = b.y - clamp(b.y, q.y - q.hh, q.y + q.hh);
          if (dx * dx + dy * dy > br * br) return;
          var deep = Math.min(q.hw + br - Math.abs(b.x - q.x), q.hh + br - Math.abs(b.y - q.y));
          if (deep < best) { best = deep; hit = q; }
        });
        if (!hit) { b.inBoss = false; b.bossT = 0; return; }
        b.bossT = (b.bossT || 0) + a.dt;
        if (b.bossT > 0.25) b.vy = Math.abs(b.vy) || 600;   // caught between two parts: it falls through
        else if (!b.beam) {
          var sx = b.x < hit.x ? -1 : 1, sy = b.y < hit.y ? -1 : 1, deepX = hit.hw + br - Math.abs(b.x - hit.x), deepY = hit.hh + br - Math.abs(b.y - hit.y);
          if (deepX < deepY) { b.vx = sx * Math.abs(b.vx); if (deepX < 60) b.x += sx * deepX; }
          else { b.vy = sy * Math.abs(b.vy); if (deepY < 60) b.y += sy * deepY; }
        }
        // One hit per arrival: a ball the boss has swayed over leaves without hitting again
        if (!b.inBoss && !(b.bossHitCd > 0)) {
          b.bossHitCd = 0.14; b.idle = 0;
          var n = b.power ? 6.4 : b.huge ? 5.0 : 3.2;
          b.power = 0;
          damage(n, b.x, b.y, { ball: b, part: hit.part });
        }
        b.inBoss = true;
      });
    }

    // ---------- attacks: a wind-up of 1.2 s that shows every path, then the shots ----------
    function planAttack(batX) {
      var a = active, kind = MOVES[a.id][a.attackIndex++ % MOVES[a.id].length], more = a.phase === 2 ? 1 : 0, shots = [], y0 = a.y + a.h * 0.3, i;
      var lo = GEO.FX0 + 90, hi = GEO.FX1 - 90;
      if (kind === 'lanes') for (i = 0; i < 2 + more; i++) { var lx = clamp(i ? a.x + (i % 2 ? 1 : -1) * (GEO.LAND ? 480 : 260) : batX + rand(-40, 40), lo, hi); shots.push({ x0: lx, y0: y0, x1: lx, wait: 0 }); }
      else if (kind === 'fan') for (i = -1 - more; i <= 1 + more; i++) shots.push({ x0: a.weakX, y0: a.weakY, x1: clamp(batX + i * (GEO.LAND ? 460 : 300), lo, hi), wait: 0 });
      else if (kind === 'sweep') {   // rolls in from the far side, so there is always a free side
        var from = batX < GEO.CX ? 1 : -1, n = 4 + more;
        for (i = 0; i < n; i++) { var x = GEO.CX + from * (hi - GEO.CX) * (1 - i / n); shots.push({ x0: x, y0: y0, x1: x, wait: i * 0.18 }); }
      }
      a.telegraph = { kind: kind, timer: 1.2, shots: shots };
      audio('bossTelegraph');
    }
    function fire(tel) {
      var a = active;
      audio('bossAttack'); hooks.shake(0.01, 140); a.wind = -0.6;
      if (tel.kind === 'enemy') { hooks.spawnBossEnemy(ENEMY[a.id]); burst(a.x, a.y + 80, { type: 'palm', color: a.def.color, scale: 1.35 }); }
      else a.queue = tel.shots;
    }
    function updateShots(dt, bat) {
      var a = active;
      a.queue = a.queue.filter(function (s) {
        if ((s.wait -= dt) > 0) return true;
        var t = (GEO.BAT_Y - s.y0) / 680;
        a.shots.push({ x: s.x0, y: s.y0, vx: (s.x1 - s.x0) / t, vy: 680, r: 34, life: 4, sp: scene.add.image(s.x0, s.y0, 'boss_shot').setDisplaySize(96, 96).setDepth(32) });
        burst(s.x0, s.y0, { type: 'ring', color: 0xff3b30, scale: 0.9 });
        return false;
      });
      a.shots = a.shots.filter(function (h) {
        h.life -= dt; h.x += h.vx * dt; h.y += h.vy * dt;
        h.sp.setPosition(h.x, h.y); h.sp.rotation += dt * (h.back ? 16 : 6);
        var f = hooks.getFireworks(); if (f && h.back) f.trail(h.x, h.y, 0, 200, 0xffd93d, 0.8);
        var gone = h.life <= 0 || h.y > GEO.FY1 + 60;
        if (h.back) {
          if (h.y <= a.weakY + 20) { gone = true; damage(10, a.weakX, a.weakY, { bat: true }); if (!active || a.dying) return false; }
        } else if (bat && Math.abs(h.x - bat.x) < bat.w * 0.5 + h.r && Math.abs(h.y - bat.y) < bat.h * 0.5 + h.r) {
          if (Math.abs(bat.flick || 0) >= GB.CONFIG.flickSpeed * GEO.SX) {
            h.back = true; h.life = 3; h.vy = -1700; h.vx = (a.weakX - h.x) / ((h.y - a.weakY) / 1700); h.sp.setTint(0xffe066);
            hooks.pop('RETURNED!', h.x, h.y - 80, '#FFD93D'); audio('power'); hooks.shake(0.008, 90);
          } else { gone = true; hooks.onHazardHitBat(h); burst(h.x, h.y, { type: 'ring', color: 0xff3b30, scale: 0.8 }); }
        }
        if (gone) h.sp.destroy();
        return !gone;
      });
    }

    function update(dt, balls, bat, calm) {
      var a = active;
      if (!a) return;
      gfx.clear().setVisible(true); uiGfx.clear().setVisible(true);
      a.dt = dt; a.time += dt;
      a.trailHp += (a.hp - a.trailHp) * Math.min(1, dt * 5);
      a.recoil = Math.max(0, a.recoil - dt * 6); a.flash = Math.max(0, a.flash - dt); a.flashCd = Math.max(0, a.flashCd - dt);

      if (a.dying) { die(dt, calm); return; }
      if (a.intro > 0) {   // drops in from above, lands with a thud
        a.intro = Math.max(0, a.intro - dt);
        var p = clamp((INTRO - a.intro) / 0.5, 0, 1), over = p - 1;
        a.y = -a.h * 0.6 + (HOME_Y + a.h * 0.6) * (1 + 2.2 * over * over * over + 1.2 * over * over);
        if (p >= 1 && !a.landed) { a.landed = true; a.recoil = 1; hooks.shake(0.018, 260); audio('bossHit'); burst(a.x, a.y + a.h * 0.3, { type: 'ring', color: a.def.color, scale: 2.4 }); }
        a.title.setScale(calm ? 1 : 1 + 0.5 * Math.max(0, 1 - p * 3)).setAlpha(clamp(a.intro / 0.15, 0, 1));
        pose(dt, calm); drawBar();
        return;
      }
      a.title.setVisible(false);
      var spd = a.phase === 2 ? 1.45 : 1, sway = clamp((GEO.FX1 - GEO.FX0 - a.w) * 0.42, 36, GEO.LAND ? 460 : 82), st = a.swayT = (a.swayT || 0) + dt;
      a.x = GEO.CX + Math.sin(st * 0.95 * spd) * sway;
      a.y = HOME_Y + Math.sin(st * 1.8 * spd) * 22 - a.recoil * 16;
      a.wind = a.telegraph ? clamp(1 - a.telegraph.timer / 1.2, 0, 1) : a.wind * Math.max(0, 1 - dt * 5);
      pose(dt, calm);

      var share = a.hp / a.maxHp, f = hooks.getFireworks();
      if (f && share < 0.66 && Math.random() < (share < 0.33 ? 0.45 : 0.18)) f.trail(a.x + rand(-a.w, a.w) * 0.3, a.y + rand(-a.h, a.h) * 0.25, rand(-70, 70), -110, share < 0.33 ? 0xff4d1c : 0xffd93d, 0.8);
      a.dropCd -= dt;
      if (a.dropCd <= 0) drop((bat ? bat.x : GEO.CX) + rand(-45, 45), a.y + 110);
      if (a.telegraph) {
        a.telegraph.timer -= dt;
        if (a.telegraph.timer <= 0) { var t = a.telegraph; a.telegraph = null; fire(t); a.attackTimer = a.phase === 2 ? 2.8 : 3.6; }
      } else if ((a.attackTimer -= dt) <= 0) planAttack(bat ? bat.x : GEO.CX);
      updateShots(dt, bat);
      if (active !== a || a.dying) return;
      updateBallCollision(balls || []);
      drawWarnings(calm); drawBar();
    }

    // Comes apart piece by piece, then the last salvo
    function die(dt, calm) {
      var a = active;
      a.deathTimer -= dt; a.salvoCd -= dt;
      if (!calm) { a.x += rand(-9, 9); a.y += 60 * dt + rand(-6, 6); }
      if (a.salvoCd <= 0) {
        a.salvoCd = 0.16;
        var left = a.rig.parts.filter(function (p) { return p.alive; })[0];
        if (left) a.rig.tearOff(left, rand(0, 1) < 0.5 ? -1 : 1);
        burst(a.x + rand(-a.w, a.w) * 0.42, a.y + rand(-a.h, a.h) * 0.38, { type: ['finale', 'peony', 'willow', 'crackle', 'ring'][Math.floor(rand(0, 5))], color: GB.ERAS[a.eraId].fwColors[Math.floor(rand(0, GB.ERAS[a.eraId].fwColors.length))], scale: rand(1.1, 1.8) });
        audio('fireworkBoom');
      }
      pose(dt, calm);
      if (a.deathTimer > 0) return;
      var id = a.id, era = a.eraId;
      clearVisuals();
      hooks.onBossDefeated(id, era);
    }

    function drawWarnings(calm) {
      var a = active, tel = a.telegraph;
      if (!tel) return;
      var k = 1 - tel.timer / 1.2;
      if (tel.kind === 'enemy') { gfx.lineStyle(8, 0xffd93d, 0.35 + 0.5 * k); gfx.strokeCircle(a.x, a.y, a.w * (0.62 - 0.14 * k)); return; }
      tel.shots.forEach(function (s) {
        var dx = s.x1 - s.x0, dy = GEO.BAT_Y - s.y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        for (var d = (calm ? 0 : a.time * 420) % 96; d < len; d += 96) {   // red arrowheads run down the path to where the shot lands
          var x = s.x0 + ux * d, y = s.y0 + uy * d;
          gfx.fillStyle(0xff2a1f, (0.25 + 0.6 * k) * clamp(d / 160, 0.2, 1));
          gfx.fillTriangle(x + nx * 26, y + ny * 26, x - nx * 26, y - ny * 26, x + ux * 40, y + uy * 40);
        }
        gfx.lineStyle(7, 0xff2a1f, 0.4 + 0.6 * k); gfx.strokeEllipse(s.x1, GEO.BAT_Y, 150 - 60 * k, 64 - 24 * k);
      });
    }

    function drawBar() {
      var a = active, w = GEO.LAND ? 1100 : 840, h = 44, x = GEO.CX - w / 2, y = BAR_Y - h / 2;
      uiGfx.fillStyle(0x05070d, 0.9); uiGfx.fillRect(x - 6, y - 6, w + 12, h + 12);
      uiGfx.fillStyle(0xffe066, 0.9); uiGfx.fillRect(x, y, w * clamp(a.trailHp / a.maxHp, 0, 1), h);
      uiGfx.fillStyle(a.phase === 2 ? 0xc81e1e : 0x9f1d2c, 1); uiGfx.fillRect(x, y, w * clamp(a.hp / a.maxHp, 0, 1), h);
      if (a.def.twoPhase) { uiGfx.fillStyle(0xffffff, 0.9); uiGfx.fillRect(GEO.CX - 2, y, 4, h); }
    }

    return {
      startBoss: startBoss, damage: damage, update: update, clear: clearVisuals,
      isActive: function () { return !!active; },
      isDying: function () { return !!(active && active.dying); },
      hpShare: function () { return active ? active.hp / active.maxHp : null; },
      getHitbox: function () {
        if (!active || active.dying) return null;
        var b = active.pose && active.rig.boxes(active.pose)[0];
        return { x: active.x, y: active.y, w: active.w, h: active.h, weakX: active.weakX, weakY: active.weakY, body: b };
      },
      getState: function () {
        if (!active) return null;
        return { id: active.id, name: active.name, hp: Math.ceil(active.hp), maxHp: active.maxHp, phase: active.phase, armour: active.rig.parts.filter(function (p) { return p.alive && p.def.breaks; }).length };
      },
      parts: function () { return active ? active.rig.boxes(active.pose).slice(1) : []; },
      shots: function () { return active ? active.shots : []; },
      attack: function () { if (active && !active.telegraph) planAttack(GEO.CX); },
      destroy: function () { clearVisuals(); gfx.destroy(); uiGfx.destroy(); }
    };
  }

  GB.Bosses = { createManager: createManager };
})();
