// Gridbreaker Bosses: GB.Bosses.
// 6 large animated era bosses (baron, leviathan, kraken, hydra, junk, dragon),
// breathing/recoil/damage states, glowing weak spots (2.5x CRIT), health bar,
// two telegraphed attacks each, two-phase Coal Dragon finale, and full firework death shows.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, BOSSES = GB.BOSSES;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function hasTex(scene, key) { try { return !!(scene && scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }

  // Bold procedural stand-in boss sprites (replaced automatically whenever boss-<id> real art is loaded!)
  function ensureFallbackBossTextures(scene) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return;
    Object.keys(BOSSES).forEach(function (id) {
      var key = 'boss_fb_' + id;
      if (scene.textures.exists(key)) return;
      var def = BOSSES[id];
      var w = 360, h = 240;
      var tex = scene.textures.createCanvas(key, w, h);
      var ctx = tex.context || (tex.canvas && tex.canvas.getContext('2d'));
      if (!ctx) return;
      var cHex = '#' + ('000000' + def.color.toString(16)).slice(-6);
      var wHex = '#' + ('000000' + def.weakColor.toString(16)).slice(-6);
      ctx.clearRect(0, 0, w, h);

      // Outer dark silhouette rim
      ctx.fillStyle = '#0D0E14';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(22, 24, w - 44, h - 48, 32) : ctx.fillRect(22, 24, w - 44, h - 48);
      ctx.fill();

      // Hull gradient
      var g = ctx.createLinearGradient(0, 24, 0, h - 24);
      g.addColorStop(0, cHex);
      g.addColorStop(0.55, '#2B2D3A');
      g.addColorStop(1, '#151722');
      ctx.fillStyle = g;
      ctx.fillRect(32, 34, w - 64, h - 68);

      // Unique silhouette appendages per boss
      ctx.fillStyle = cHex;
      if (id === 'baron') {
        // Copper dynamo coils on shoulders
        ctx.fillRect(6, 56, 36, 112); ctx.fillRect(w - 42, 56, 36, 112);
        ctx.fillStyle = '#FFD93D';
        for (var y = 68; y < 160; y += 18) { ctx.fillRect(10, y, 28, 7); ctx.fillRect(w - 38, y, 28, 7); }
      } else if (id === 'leviathan') {
        // Twin smokestacks & iron jaw plates
        ctx.fillRect(80, 4, 42, 42); ctx.fillRect(w - 122, 4, 42, 42);
        ctx.fillStyle = '#E0F2FE';
        for (var x = 60; x < w - 60; x += 28) ctx.fillRect(x, h - 52, 16, 20);
      } else if (id === 'kraken') {
        // Tentacles curling out
        for (var t = 0; t < 6; t++) {
          ctx.fillRect(26 + t * 56, h - 42, 22, 38);
        }
      } else if (id === 'hydra') {
        // Three pipeline heads
        [75, 180, 285].forEach(function (hx) {
          ctx.beginPath(); ctx.arc(hx, 44, 34, 0, Math.PI * 2); ctx.fill();
        });
      } else if (id === 'junk') {
        // Haunted coal ship sails & lantern prow
        ctx.fillStyle = '#8E1616';
        ctx.beginPath(); ctx.moveTo(180, 4); ctx.lineTo(290, 96); ctx.lineTo(70, 96); ctx.closePath(); ctx.fill();
      } else if (id === 'dragon') {
        // Horned dragon crown & armored wings
        ctx.beginPath(); ctx.moveTo(40, 34); ctx.lineTo(6, 4); ctx.lineTo(95, 34); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(w - 40, 34); ctx.lineTo(w - 6, 4); ctx.lineTo(w - 95, 34); ctx.closePath(); ctx.fill();
      }

      // Glowing eyes & central weak core socket
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(92, 82, 40, 22); ctx.fillRect(w - 132, 82, 40, 22);
      ctx.fillStyle = wHex;
      ctx.fillRect(102, 88, 20, 12); ctx.fillRect(w - 122, 88, 20, 12);
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 22, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 22, 16, 0, Math.PI * 2); ctx.fill();

      if (tex.refresh) tex.refresh();
    });
  }

  // Painted weak spot as an offset from the sprite centre; the art's own measurement wins.
  function weakOffset(def) {
    var w = GB.LOCAL_ART && GB.LOCAL_ART.weak[def.id];
    return w ? { x: w[0] - 0.5, y: w[1] - 0.5 } : { x: 0, y: def.weakOffY != null ? def.weakOffY : -0.04 };
  }

  function createManager(scene, hooks) {
    ensureFallbackBossTextures(scene);
    hooks = hooks || {};
    var gfx = scene.add.graphics().setDepth(31).setVisible(false);
    var uiGfx = scene.add.graphics().setDepth(48).setVisible(false);
    var nameImg = null, nameBg = null, introImg = null, introBg = null, auraSp = null;
    var active = null; // Current boss instance

    function fw() { return hooks.getFireworks ? hooks.getFireworks() : null; }
    function audio(ev) { if (hooks.playAudio) hooks.playAudio(ev); }
    function callout(txt, col) { if (hooks.callout) hooks.callout(txt, col); }
    function pop(txt, x, y, col) { if (hooks.pop) hooks.pop(txt, x, y, col); }
    function shake(amt, ms) { if (hooks.shake) hooks.shake(amt, ms); }

    function clearIntro() {
      if (introImg) { try { introImg.destroy(); } catch (e) {} introImg = null; }
      if (introBg) { try { introBg.destroy(); } catch (e) {} introBg = null; }
    }

    function clearVisuals() {
      clearIntro();
      if (active && active.sprite) { try { active.sprite.destroy(); } catch (e) {} }
      if (auraSp) { try { auraSp.destroy(); } catch (e) {} auraSp = null; }
      if (nameImg) { try { nameImg.destroy(); } catch (e) {} nameImg = null; }
      if (nameBg) { try { nameBg.destroy(); } catch (e) {} nameBg = null; }
      gfx.clear().setVisible(false); uiGfx.clear().setVisible(false);
      active = null;
    }

    function startBoss(eraId) {
      clearVisuals();
      var era = GB.ERAS[eraId] || GB.ERAS.ny;
      var bossId = era.bossId || 'baron';
      var def = BOSSES[bossId] || BOSSES.baron;

      var realKey = 'boss-' + bossId;
      var texKey = hasTex(scene, realKey) ? realKey : ('boss_fb_' + bossId);
      var sp = scene.add.image(GEO.CX, 565, texKey).setDepth(22);

      // V4: Colossal full-brightness boss filling 75-92% of playfield width
      var scale = Math.min(def.w / (sp.width || def.w), def.h / (sp.height || def.h));
      sp.setScale(scale * 0.45);
      sp.clearTint();

      if (hasTex(scene, 'fw_atlas')) {
        var ADD = (typeof Phaser !== 'undefined' && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
        auraSp = scene.add.image(GEO.CX, 565, 'fw_atlas', 'fw_light').setDepth(21).setTint(def.color).setAlpha(0.32).setScale(def.w / 110);
        if (auraSp.setBlendMode) auraSp.setBlendMode(ADD);
      }

      // Slim top-wall name tag (y=210, strictly ABOVE boss sprite!) + temporary big Boss Intro card (V5)
      if (GB.Render && GB.Render.makeTextTexture) {
        GB.Render.makeTextTexture(scene, 'boss_name_tex', def.name, '#FFFFFF', GEO.LAND ? 4 : 2, 'D57', '#000000');
        var nw = Math.min(600, Math.max(200, (GB.Render.textWidth ? GB.Render.textWidth(def.name, 'D57', GEO.LAND ? 4 : 2) : 200) + 34));
        nameBg = scene.add.rectangle(GEO.CX, 210, nw, GEO.LAND ? 38 : 28, 0x090b12, 0.94).setDepth(48);
        nameBg.setStrokeStyle(2, def.color, 0.95);
        nameImg = scene.add.image(GEO.CX, 210, 'boss_name_tex').setDepth(49);

        // Big Boss Intro Banner shown BEFORE boss enters combat, then cleared!
        GB.Render.makeTextTexture(scene, 'boss_intro_tex', def.name, '#FFD93D', 5, 'D57', '#000000');
        var iw = Math.min(940, Math.max(380, (GB.Render.textWidth ? GB.Render.textWidth(def.name, 'D57', 5) : 420) + 76));
        introBg = scene.add.rectangle(GEO.CX, 920, iw, 92, 0x060812, 0.94).setDepth(78);
        introBg.setStrokeStyle(5, def.color, 1);
        introImg = scene.add.image(GEO.CX, 920, 'boss_intro_tex').setDepth(79);
      }

      var dispW = (sp.width || def.w) * scale;
      var dispH = (sp.height || def.h) * scale;
      var initWeakOffY = weakOffset(def).y * dispH;
      active = {
        id: def.id,
        eraId: eraId,
        name: def.name,
        def: def,
        hp: def.maxHp,
        maxHp: def.maxHp,
        trailHp: def.maxHp,
        maxDps: def.maxDps || 3.8,
        dpsBudget: def.maxDps || 3.8,
        phase: 1,
        x: GEO.CX, y: 565,
        baseX: GEO.CX, baseY: 565,
        w: dispW, h: dispH,
        baseScale: scale,
        sprite: sp,
        introTimer: 0.82,
        time: 0,
        recoil: 0,
        flashTimer: 0,
        weakX: GEO.CX + weakOffset(def).x * dispW, weakY: 565 + initWeakOffY, weakR: 54,
        attackTimer: 2.6,
        attackIndex: 0,
        dropCd: 4.8,
        dropIdx: 0,
        telegraph: null,
        hazards: [],
        dying: false,
        deathTimer: 0,
        deathSalvoCd: 0
      };

      audio('bossTelegraph');
      shake(0.012, 220);
      var f = fw();
      if (f) f.burst(GEO.CX, 565, { type: 'ring', color: def.color, scale: 2.0 });
      return active;
    }

    function damage(n, hitX, hitY, opts) {
      opts = opts || {};
      if (!active || active.dying) return false;
      if (active.introTimer > 0 && !opts.bypassDpsCap) return false;
      var rawAmt = Math.max(0.5, +n || 1);
      var isWeak = !opts.bypassDpsCap && (hitX != null && hitY != null) && (Math.hypot(hitX - active.weakX, hitY - active.weakY) <= active.weakR + 30);
      var amt = isWeak ? rawAmt * 1.8 : rawAmt;

      // V1: Smooth per-second DPS cap so bosses always run a full 25-50s (Dragon 45-75s) showdown!
      if (!opts.bypassDpsCap) {
        var allow = Math.max(0, active.dpsBudget + (isWeak ? 0.35 : 0));
        var applied = Math.min(amt, allow);
        active.dpsBudget = Math.max(0, active.dpsBudget - applied);
        amt = applied;
      }

      if (amt > 0.01) active.hp = Math.max(0, active.hp - amt);
      active.recoil = 0.85;
      active.flashTimer = 0.09;
      var hx = hitX != null ? hitX : active.x;
      var hy = hitY != null ? hitY : active.y;
      var f = fw();

      if (isWeak) {
        audio('bossCrit');
        pop('CRIT!', hx, hy, '#FFD93D');
        shake(0.009, 110);
        if (f) f.burst(hx, hy, { type: 'crackle', color: 0xffd93d, scale: 1.35 });
      } else {
        audio('bossHit');
        shake(0.004, 60);
        if (f) f.burst(hx, hy, { type: 'peony', color: active.def.color, scale: 0.95 });
      }

      if (hooks.onBossHit) hooks.onBossHit(amt, isWeak);

      // Coal Dragon Phase 2 transition at 50% HP!
      if (active.def.twoPhase && active.phase === 1 && active.hp > 0 && active.hp <= active.maxHp * 0.5) {
        active.phase = 2;
        callout('PHASE 2 - MOLTEN DRAGON!', '#FF4D1C');
        audio('ripOpen');
        shake(0.018, 320);
        if (f) {
          f.burst(active.x, active.y, { type: 'finale', color: 0xff4d1c, scale: 1.8 });
          f.burst(active.x - 180, active.y + 40, { type: 'palm', color: 0xffb703, scale: 1.4 });
          f.burst(active.x + 180, active.y + 40, { type: 'palm', color: 0xffb703, scale: 1.4 });
        }
      }

      // Boss defeated -> full firework death show!
      if (active.hp <= 0) {
        active.dying = true;
        active.deathTimer = 1.35;
        active.deathSalvoCd = 0;
        active.telegraph = null;
        active.hazards.length = 0;
        callout(active.name + ' SHATTERED!', '#FFD93D');
        audio('bossKill');
        shake(0.02, 420);
        if (hooks.triggerSlowMo) hooks.triggerSlowMo(GB.CONFIG.bossKillSlowMoMs || 480);
        if (f) f.burst(active.x, active.y, { type: 'finale', color: active.def.weakColor, scale: 2.1 });
      }
      return true;
    }

    function fireTelegraphedAttack(tel) {
      var f = fw();
      audio('bossAttack');
      shake(0.01, 140);
      if (tel.kind === 'lanes') {
        tel.lanes.forEach(function (lx) {
          active.hazards.push({
            x: lx, y: active.y + active.h * 0.34, vx: 0, vy: 620,
            r: 28, color: 0xff3b30, coreColor: active.def.weakColor, life: 2.8
          });
          if (f) f.burst(lx, active.y + active.h * 0.34, { type: 'ring', color: 0xff3b30, scale: 1.1 });
        });
      } else {
        var enemyMap = { baron: 'slick', leviathan: 'smog', kraken: 'slick', hydra: 'chain', junk: 'smog', dragon: 'train' };
        var en = enemyMap[active.id] || 'smog';
        if (hooks.spawnBossEnemy) hooks.spawnBossEnemy(en);
        if (f) f.burst(active.x, active.y + 80, { type: 'palm', color: active.def.color, scale: 1.35 });
      }
    }

    function updateBallCollision(balls) {
      if (!active || active.dying || !balls) return;
      for (var i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (b.dead) continue;
        var br = b.beam ? 8 : (b.huge ? 30 : GEO.BALL / 2);
        var nx = clamp(b.x, active.x - active.w * 0.44, active.x + active.w * 0.44);
        var ny = clamp(b.y, active.y - active.h * 0.42, active.y + active.h * 0.42);
        var dx = b.x - nx, dy = b.y - ny;
        if (dx * dx + dy * dy <= br * br) {
          if (!b.bossHitCd || b.bossHitCd <= 0) {
            b.bossHitCd = 0.14;
            if (!b.beam) {
              if (Math.abs(b.x - active.x) / (active.w * 0.44) > Math.abs(b.y - active.y) / (active.h * 0.42)) {
                b.vx = (b.x < active.x ? -1 : 1) * Math.abs(b.vx);
              } else {
                b.vy = (b.y < active.y ? -1 : 1) * Math.abs(b.vy);
              }
            }
            damage(b.huge ? 5.0 : 3.2, b.x, b.y);
          }
        }
      }
    }

    function update(dt, balls, batRect, calm) {
      if (!active) { if (gfx.visible) gfx.clear().setVisible(false); if (uiGfx.visible) uiGfx.clear().setVisible(false); return; }
      gfx.clear().setVisible(true);
      uiGfx.clear().setVisible(true);

      active.time += dt;
      active.trailHp += (active.hp - active.trailHp) * Math.min(1, dt * 5);

      if (balls) {
        for (var bi = 0; bi < balls.length; bi++) {
          if (balls[bi].bossHitCd > 0) balls[bi].bossHitCd = Math.max(0, balls[bi].bossHitCd - dt);
        }
      }

      // Death firework show sequence
      if (active.dying) {
        active.deathTimer -= dt;
        active.deathSalvoCd -= dt;
        if (active.sprite) {
          active.sprite.setAlpha(Math.max(0, active.deathTimer / 1.35));
          active.sprite.setPosition(active.x + rand(-14, 14), active.y + rand(-14, 14));
        }
        if (active.deathSalvoCd <= 0) {
          active.deathSalvoCd = 0.16;
          var f = fw();
          var types = ['finale', 'peony', 'willow', 'crackle', 'ring'];
          var cols = [0xff4d6d, 0xffd93d, 0x38e8ff, 0x52ffb8, 0xc77dff];
          if (f) {
            f.burst(
              active.x + rand(-active.w * 0.45, active.w * 0.45),
              active.y + rand(-active.h * 0.4, active.h * 0.4),
              { type: types[Math.floor(Math.random() * types.length)], color: cols[Math.floor(Math.random() * cols.length)], scale: rand(1.1, 1.7) }
            );
          }
          audio('fireworkBoom');
        }
        if (active.deathTimer <= 0) {
          var defeatedId = active.id;
          var defeatedEra = active.eraId;
          clearVisuals();
          if (hooks.onBossDefeated) hooks.onBossDefeated(defeatedId, defeatedEra);
        }
        return;
      }

      // Boss intro phase: show big boss name card BEFORE boss is in play, then clear it!
      active.dpsBudget = Math.min(active.maxDps * 1.15, active.dpsBudget + active.maxDps * dt);
      if (active.introTimer > 0) {
        active.introTimer = Math.max(0, active.introTimer - dt);
        var p = 1 - active.introTimer / 0.82;
        if (active.sprite) active.sprite.setScale(active.baseScale * (0.45 + 0.55 * p));
        var introDispH = active.sprite ? active.sprite.displayHeight : active.h;
        active.weakX = active.x + weakOffset(active.def).x * active.w;
        active.weakY = active.y + weakOffset(active.def).y * introDispH;
        if (active.introTimer <= 0) clearIntro();
        drawBossOverlays();
        return;
      }

      // Live animation: breathing, compact figure-8 sway (stays inside frame!), recoil, full brightness
      var spdMul = active.phase === 2 ? 1.45 : 1.0;
      var swayX = Math.max(36, Math.min(GEO.LAND ? 520 : 82, (GEO.FX1 - GEO.FX0 - active.w) * 0.42));
      active.x = GEO.CX + Math.sin(active.time * 0.95 * spdMul) * swayX;
      active.y = 565 + Math.sin(active.time * 1.8 * spdMul) * 24 - active.recoil * 16;
      active.recoil = Math.max(0, active.recoil - dt * 6);
      active.flashTimer = Math.max(0, active.flashTimer - dt);

      var breath = calm ? 1 : (1 + Math.sin(active.time * 3.1 * spdMul) * 0.035);
      var stretchX = breath + active.recoil * 0.06;
      var stretchY = (2 - breath) - active.recoil * 0.05;
      if (active.sprite) {
        active.sprite.setPosition(active.x, active.y);
        active.sprite.setScale(active.baseScale * stretchX, active.baseScale * stretchY);
        if (active.flashTimer > 0) active.sprite.setTint(0xffffff);
        else if (active.phase === 2) active.sprite.setTint(0xffaa77);
        else active.sprite.clearTint();
      }
      if (auraSp) {
        auraSp.setPosition(active.x, active.y);
        auraSp.setAlpha(0.28 + 0.1 * Math.sin(active.time * 4));
      }

      // Weak spot reticle stays locked dead-center on each boss's painted glowing core while swaying
      var dispH = active.sprite ? active.sprite.displayHeight : active.h;
      var wOffY = weakOffset(active.def).y * dispH;
      active.weakX = active.x + weakOffset(active.def).x * active.w;
      active.weakY = active.y + wOffY;

      // Damage smoke/sparks below 66% / 33% HP
      var hpRatio = active.hp / active.maxHp;
      var f2 = fw();
      if (f2 && hpRatio < 0.66 && Math.random() < (hpRatio < 0.33 ? 0.45 : 0.18)) {
        f2.trail(active.x + rand(-active.w * 0.35, active.w * 0.35), active.y + rand(-active.h * 0.3, active.h * 0.3), rand(-70, 70), -110, hpRatio < 0.33 ? 0xff4d1c : 0xffd93d, 0.7);
      }

      // Periodic boss-fight weapon drops keep spectacle & fireworks roaring while DPS cap paces the fight!
      active.dropCd -= dt;
      if (active.dropCd <= 0) {
        active.dropCd = 5.2;
        var bWeapons = ['rockets', 'solar', 'hydro', 'wind', 'link'];
        var wid = bWeapons[active.dropIdx % bWeapons.length];
        active.dropIdx++;
        var dxDrop = clamp((batRect ? batRect.x : GEO.CX) + rand(-45, 45), GEO.FX0 + 110, GEO.FX1 - 110);
        if (hooks.spawnBossDrop) hooks.spawnBossDrop(wid, dxDrop, active.y + 110);
      }

      // Telegraphed attacks
      if (active.telegraph) {
        active.telegraph.timer -= dt;
        if (active.telegraph.timer <= 0) {
          var t = active.telegraph;
          active.telegraph = null;
          fireTelegraphedAttack(t);
          active.attackTimer = active.phase === 2 ? 3.2 : 4.2;
        }
      } else {
        active.attackTimer -= dt;
        if (active.attackTimer <= 0) {
          var kind = (active.attackIndex % 3 === 2) ? 'enemy' : 'lanes';
          active.attackIndex++;
          var laneCount = active.phase === 2 ? 3 : 2;
          var lanes = [];
          var batTargetX = batRect ? batRect.x : GEO.CX;
          for (var li = 0; li < laneCount; li++) {
            var lx = li === 0 ? clamp(batTargetX + rand(-40, 40), GEO.FX0 + 90, GEO.FX1 - 90)
              : clamp(active.x + (li % 2 ? 1 : -1) * (GEO.LAND ? 480 : 260), GEO.FX0 + 90, GEO.FX1 - 90);
            lanes.push(lx);
          }
          active.telegraph = { kind: kind, timer: 1.2, maxTimer: 1.2, lanes: lanes };
          audio('bossTelegraph');
        }
      }

      // Update boss hazard orbs (telegraphed; hitting bat knocks bat back + triggers spark, never unfair instant death!)
      for (var hi = active.hazards.length - 1; hi >= 0; hi--) {
        var hz = active.hazards[hi];
        hz.life -= dt;
        hz.x += hz.vx * dt; hz.y += hz.vy * dt;
        if (batRect && Math.abs(hz.x - batRect.x) < batRect.w * 0.5 + hz.r && Math.abs(hz.y - batRect.y) < batRect.h * 0.5 + hz.r) {
          if (hooks.onHazardHitBat) hooks.onHazardHitBat(hz);
          if (f2) f2.burst(hz.x, hz.y, { type: 'ring', color: hz.color, scale: 0.8 });
          active.hazards.splice(hi, 1);
          continue;
        }
        if (hz.y > GEO.FY1 + 40 || hz.life <= 0) active.hazards.splice(hi, 1);
      }

      // Check ball collision
      updateBallCollision(balls);

      // Draw weak spot reticle, telegraphs, hazards, and top boss health bar
      drawBossOverlays();
    }

    function drawBossOverlays() {
      var pulse = 0.65 + 0.35 * Math.sin(active.time * 10);
      // Glowing weak spot reticle
      gfx.lineStyle(5, active.def.weakColor, 0.95);
      gfx.strokeCircle(active.weakX, active.weakY, active.weakR * (0.85 + 0.15 * pulse));
      gfx.lineStyle(3, 0xffffff, 0.95);
      gfx.strokeCircle(active.weakX, active.weakY, active.weakR * 0.45);
      gfx.fillStyle(active.def.weakColor, 0.45 * pulse);
      gfx.fillCircle(active.weakX, active.weakY, active.weakR * 0.72);
      // Crosshair ticks
      gfx.lineStyle(3, 0xffffff, 0.9);
      gfx.lineBetween(active.weakX - 24, active.weakY, active.weakX + 24, active.weakY);
      gfx.lineBetween(active.weakX, active.weakY - 24, active.weakX, active.weakY + 24);

      // Telegraph lanes warning (bold crimson threat columns + chevrons!)
      if (active.telegraph) {
        var blink = 0.45 + 0.5 * Math.abs(Math.sin(active.time * 18));
        if (active.telegraph.kind === 'lanes') {
          active.telegraph.lanes.forEach(function (lx) {
            var topY = active.y + active.h * 0.25;
            gfx.fillStyle(0xff2a1f, blink * 0.42);
            gfx.fillRect(lx - 42, topY, 84, GEO.BAT_Y - topY + 20);
            gfx.lineStyle(5, 0xffd93d, blink);
            gfx.strokeRect(lx - 42, topY, 84, GEO.BAT_Y - topY + 20);
            gfx.fillStyle(0xffd93d, blink);
            gfx.fillTriangle(lx - 24, GEO.BAT_Y - 76, lx + 24, GEO.BAT_Y - 76, lx, GEO.BAT_Y - 34);
          });
        } else {
          gfx.lineStyle(7, 0xffd93d, blink);
          gfx.strokeCircle(active.x, active.y, active.w * 0.48);
        }
      }

      // High-visibility threat hazards
      for (var i = 0; i < active.hazards.length; i++) {
        var hz = active.hazards[i];
        gfx.fillStyle(0xff2a1f, 0.45);
        gfx.fillCircle(hz.x, hz.y, hz.r * 1.45);
        gfx.fillStyle(hz.color, 0.96);
        gfx.fillCircle(hz.x, hz.y, hz.r);
        gfx.fillStyle(0xffffff, 0.98);
        gfx.fillCircle(hz.x, hz.y, hz.r * 0.45);
        gfx.lineStyle(4, 0xffd93d, 0.98);
        gfx.strokeCircle(hz.x, hz.y, hz.r);
      }

      // Slim Boss Health Bar pinned to top playfield border (y = 230..250, NEVER covers boss art!)
      var bw = 820, bh = 20, bx = GEO.CX - bw / 2, by = 230;
      uiGfx.fillStyle(0x090b12, 0.92);
      uiGfx.fillRoundedRect(bx - 4, by - 4, bw + 8, bh + 8, 8);
      uiGfx.fillStyle(0xffe066, 0.75);
      uiGfx.fillRoundedRect(bx, by, bw * clamp(active.trailHp / active.maxHp, 0, 1), bh, 6);
      uiGfx.fillStyle(active.phase === 2 ? 0xff3b30 : active.def.color, 1);
      uiGfx.fillRoundedRect(bx, by, bw * clamp(active.hp / active.maxHp, 0, 1), bh, 6);
      uiGfx.lineStyle(3, 0xffffff, 0.9);
      uiGfx.strokeRoundedRect(bx - 2, by - 2, bw + 4, bh + 4, 7);
      if (active.def.twoPhase) {
        uiGfx.lineStyle(4, 0xffffff, 0.95);
        uiGfx.lineBetween(bx + bw * 0.5, by - 3, bx + bw * 0.5, by + bh + 3);
      }
    }

    return {
      startBoss: startBoss,
      damage: damage,
      update: update,
      clear: clearVisuals,
      isActive: function () { return !!active; },
      isDying: function () { return !!(active && active.dying); },
      getHitbox: function () {
        if (!active || active.dying) return null;
        return { x: active.x, y: active.y, w: active.w, h: active.h, weakX: active.weakX, weakY: active.weakY };
      },
      getState: function () {
        if (!active) return null;
        return {
          id: active.id,
          name: active.name,
          hp: Math.ceil(active.hp),
          maxHp: active.maxHp,
          phase: active.phase
        };
      },
      destroy: function () {
        clearVisuals();
        try { gfx.destroy(); uiGfx.destroy(); } catch (e) {}
      }
    };
  }

  GB.Bosses = {
    createManager: createManager,
    ensureFallbackBossTextures: ensureFallbackBossTextures
  };
})();
