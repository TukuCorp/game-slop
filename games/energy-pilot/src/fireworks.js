// Gridbreaker Fireworks Engine: GB.Fireworks.
// Pooled additive firework shells (peony, willow, ring, crackle, comet, glitter, palm, finale),
// secondary bursts, gravity, shockwave rings, and backdrop illumination blooms.
// Zero per-hit texture creation; adaptive frame-rate budget; Calm mode support.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});

  var MAX_PARTICLES = 420;
  var MAX_RINGS = 24;
  var MAX_LIGHTS = 8;
  var PI2 = Math.PI * 2;

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // Pack all 5 firework sprites into ONE CanvasTexture atlas ('fw_atlas') so WebGL batches every firework in 1 draw call!
  function ensureTextures(scene) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return;
    if (scene.textures.exists('fw_atlas')) return;
    var tex = scene.textures.createCanvas('fw_atlas', 256, 128);
    var ctx = tex.context || (tex.canvas && tex.canvas.getContext('2d'));
    if (!ctx) return;
    ctx.clearRect(0, 0, 256, 128);

    // 1. fw_spark at (0, 0, 32, 32)
    var g1 = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
    g1.addColorStop(0, 'rgba(255,255,255,1)');
    g1.addColorStop(0.28, 'rgba(255,255,255,0.92)');
    g1.addColorStop(0.62, 'rgba(255,255,255,0.34)');
    g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, 32, 32);
    tex.add('fw_spark', 0, 0, 0, 32, 32);

    // 2. fw_star at (32, 0, 32, 32)
    var g2 = ctx.createRadialGradient(48, 16, 1, 48, 16, 16);
    g2.addColorStop(0, 'rgba(255,255,255,1)');
    g2.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2; ctx.fillRect(32, 0, 32, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(48, 1); ctx.lineTo(51.5, 12.5); ctx.lineTo(63, 16);
    ctx.lineTo(51.5, 19.5); ctx.lineTo(48, 31); ctx.lineTo(44.5, 19.5);
    ctx.lineTo(33, 16); ctx.lineTo(44.5, 12.5); ctx.closePath(); ctx.fill();
    tex.add('fw_star', 0, 32, 0, 32, 32);

    // 3. fw_streak at (64, 0, 40, 14)
    var lg = ctx.createLinearGradient(64, 7, 104, 7);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.55, 'rgba(255,255,255,0.75)');
    lg.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(88, 7, 16, 4.5, 0, 0, PI2); ctx.fill();
    tex.add('fw_streak', 0, 64, 0, 40, 14);

    // 4. fw_light at (0, 40, 64, 64)
    var g4 = ctx.createRadialGradient(32, 72, 2, 32, 72, 32);
    g4.addColorStop(0, 'rgba(255,255,255,0.85)');
    g4.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g4.addColorStop(0.75, 'rgba(255,255,255,0.08)');
    g4.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g4; ctx.fillRect(0, 40, 64, 64);
    tex.add('fw_light', 0, 0, 40, 64, 64);

    // 5. fw_ring at (128, 16, 96, 96)
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(176, 64, 41, 0, PI2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(176, 64, 41, 0, PI2); ctx.stroke();
    tex.add('fw_ring', 0, 128, 16, 96, 96);

    if (tex.refresh) tex.refresh();
  }

  function createEngine(scene, opts) {
    opts = opts || {};
    ensureTextures(scene);
    var ADD = (typeof Phaser !== 'undefined' && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
    var depthBase = opts.depth != null ? opts.depth : 34;
    var lightDepth = opts.lightDepth != null ? opts.lightDepth : 4;

    var particles = [];
    var rings = [];
    var lights = [];
    var pendingSub = [];
    var activeCount = 0;
    var ewmaDt = 16.7;
    var lastWallMs = 0;
    var calm = !!opts.calm;
    var pCursor = 0, rCursor = 0, lCursor = 0;

    function allocSprite(frame, depth) {
      var sp = scene.add.image(-500, -500, 'fw_atlas', frame);
      sp.setDepth(depth);
      sp.setVisible(false);
      sp.setActive(false);
      if (sp.setBlendMode) sp.setBlendMode(ADD);
      return sp;
    }

    for (var i = 0; i < MAX_PARTICLES; i++) {
      particles.push({
        sp: allocSprite('fw_spark', depthBase),
        alive: false, x: 0, y: 0, vx: 0, vy: 0,
        drag: 0.96, grav: 240, life: 0, maxLife: 0.5,
        size0: 0.8, size1: 0.1, color: 0xffffff, alpha: 1,
        streak: false, twinkle: false, phase: 0, tex: 'fw_spark'
      });
    }
    for (var r = 0; r < MAX_RINGS; r++) {
      rings.push({
        sp: allocSprite('fw_ring', depthBase),
        alive: false, x: 0, y: 0, life: 0, maxLife: 0.36,
        scale0: 0.15, scale1: 2.2, alpha0: 0.9, color: 0xffffff
      });
    }
    for (var l = 0; l < MAX_LIGHTS; l++) {
      lights.push({
        sp: allocSprite('fw_light', lightDepth),
        alive: false, x: 0, y: 0, life: 0, maxLife: 0.42,
        scale0: 1.4, scale1: 3.6, alpha0: 0.55, color: 0xffffff
      });
    }

    function reportFrameMs(ms) {
      var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      var wall = lastWallMs ? (now - lastWallMs) : (ms || 16.7);
      lastWallMs = now;
      var sample = Math.max(ms || 0, wall);
      if (!sample || sample <= 0) return;
      var clamped = Math.min(120, sample);
      var react = clamped > ewmaDt ? 0.3 : 0.1;   // quick to cut back on a slow phone, slow to bring it all back
      ewmaDt = ewmaDt * (1 - react) + clamped * react;
      if (ewmaDt > 25 && activeCount > 40) {
        var targetKill = activeCount - 30;
        var killed = 0;
        for (var i = 0; i < MAX_PARTICLES && killed < targetKill; i++) {
          if (particles[i].alive) { particles[i].alive = false; particles[i].sp.setVisible(false).setActive(false); killed++; }
        }
        activeCount = Math.max(0, activeCount - killed);
        for (var r = 0; r < MAX_RINGS; r++) {
          if (rings[r].alive) { rings[r].alive = false; rings[r].sp.setVisible(false).setActive(false); }
        }
        for (var l = 0; l < MAX_LIGHTS; l++) {
          if (lights[l].alive) { lights[l].alive = false; lights[l].sp.setVisible(false).setActive(false); }
        }
        pendingSub.length = 0;
      }
    }

    function qualityFactor() {
      var q = 1.0;
      if (ewmaDt > 25) q = 0.12;
      else if (ewmaDt > 22) q = 0.3;
      else if (ewmaDt > 19.5) q = 0.65;   // a steady 60 a second is 16.7 and gets the full show
      if (activeCount > 260) q *= 0.45;
      if (calm) q *= 0.45;
      return q;
    }

    function takeParticle() {
      for (var tries = 0; tries < MAX_PARTICLES; tries++) {
        var idx = (pCursor + tries) % MAX_PARTICLES;
        if (!particles[idx].alive) { pCursor = (idx + 1) % MAX_PARTICLES; return particles[idx]; }
      }
      // Pool full: recycle oldest cursor slot to keep framerate steady
      var p = particles[pCursor];
      pCursor = (pCursor + 1) % MAX_PARTICLES;
      return p;
    }

    function spawnParticle(cfg) {
      if (ewmaDt > 25 && activeCount >= 30) return null;
      var p = takeParticle();
      if (!p.alive) activeCount++;
      var tex = cfg.tex || (cfg.streak ? 'fw_streak' : 'fw_spark');
      if (p.tex !== tex) { p.tex = tex; p.sp.setFrame(tex); }
      p.alive = true;
      p.x = cfg.x; p.y = cfg.y;
      p.vx = cfg.vx || 0; p.vy = cfg.vy || 0;
      p.drag = cfg.drag != null ? cfg.drag : 0.955;
      p.grav = cfg.grav != null ? cfg.grav : 280;
      p.life = cfg.life || 0.55;
      p.maxLife = p.life;
      p.size0 = cfg.size0 != null ? cfg.size0 : 0.9;
      p.size1 = cfg.size1 != null ? cfg.size1 : 0.1;
      p.color = cfg.color != null ? cfg.color : 0xffffff;
      p.alpha = cfg.alpha != null ? cfg.alpha : 1;
      p.streak = !!cfg.streak;
      p.twinkle = !!cfg.twinkle;
      p.phase = Math.random() * PI2;
      p.sp.setPosition(p.x, p.y);
      p.sp.setTint(p.color);
      p.sp.setAlpha(p.alpha);
      p.sp.setScale(p.size0);
      p.sp.setRotation(p.streak ? Math.atan2(p.vy, p.vx) : 0);
      p.sp.setVisible(true);
      p.sp.setActive(true);
      return p;
    }

    function spawnRing(x, y, color, scaleEnd, dur, alpha) {
      if (ewmaDt > 25) return;
      var ring = rings[rCursor];
      rCursor = (rCursor + 1) % MAX_RINGS;
      ring.alive = true;
      ring.x = x; ring.y = y;
      ring.life = dur || 0.34;
      ring.maxLife = ring.life;
      ring.scale0 = 0.15;
      ring.scale1 = scaleEnd || 2.1;
      ring.alpha0 = (alpha != null ? alpha : 0.9) * (calm ? 0.55 : 1);
      ring.color = color != null ? color : 0xffffff;
      ring.sp.setPosition(x, y).setTint(ring.color).setScale(ring.scale0).setAlpha(ring.alpha0).setVisible(true).setActive(true);
    }

    function spawnBackdropLight(x, y, color, radiusScale, dur, alpha) {
      if (ewmaDt > 25) return;
      if (calm && alpha > 0.25) alpha = 0.25;
      var lt = lights[lCursor];
      lCursor = (lCursor + 1) % MAX_LIGHTS;
      lt.alive = true;
      lt.x = x; lt.y = y;
      lt.life = dur || 0.36;
      lt.maxLife = lt.life;
      lt.scale0 = (radiusScale || 2.8) * 0.6;
      lt.scale1 = radiusScale || 2.8;
      lt.alpha0 = alpha != null ? alpha : 0.48;
      lt.color = color != null ? color : 0xffffff;
      lt.sp.setPosition(x, y).setTint(lt.color).setScale(lt.scale0).setAlpha(lt.alpha0).setVisible(true).setActive(true);
    }

    function paletteFor(colors, combo) {
      if (colors && colors.length) {
        if (combo >= 25) return colors.concat([0xffffff, 0xff5ec4, 0x38e8ff, 0xffd93d]);
        if (combo >= 10) return colors.concat([0xffffff, 0xffd93d]);
        return colors;
      }
      return [0xff4d6d, 0xffd93d, 0x38e8ff, 0x52ffb8, 0xc77dff];
    }

    // Core shell burst API: type in ['peony','willow','ring','crackle','comet','glitter','palm','finale']
    function burst(x, y, opts) {
      opts = opts || {};
      var type = opts.type || 'peony';
      var combo = Math.max(0, opts.combo || 0);
      var scale = (opts.scale || 1.0) * (1 + Math.min(0.85, combo * 0.032));
      var q = qualityFactor();
      if (ewmaDt > 25 && activeCount > 30) return;
      var pal = paletteFor(opts.colors, combo);
      var mainCol = opts.color != null ? opts.color : pick(pal);
      var altCol = pick(pal);

      // Light thrown onto backdrop
      spawnBackdropLight(x, y, mainCol, 2.2 * scale, 0.38, Math.min(0.68, 0.36 + combo * 0.012));

      // Core hot flash star (never full-screen strobe)
      spawnParticle({
        x: x, y: y, vx: 0, vy: 0, drag: 1, grav: 0, life: 0.14,
        size0: (type === 'finale' ? 5 : 2.2) * scale, size1: 0.2, color: 0xffffff, tex: 'fw_star', alpha: calm ? 0.6 : 1
      });

      if (type === 'peony') {
        var n = Math.max(6, Math.round(18 * scale * q));
        spawnRing(x, y, mainCol, 1.5 * scale, 0.28, 0.78);
        for (var i = 0; i < n; i++) {
          var ang = (i / n) * PI2 + rand(-0.14, 0.14);
          var spd = rand(180, 480) * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            drag: 0.94, grav: 240, life: rand(0.36, 0.68),
            size0: rand(0.75, 1.25) * Math.min(1.5, scale), size1: 0.08,
            color: (i % 3 === 0) ? altCol : mainCol,
            streak: (i % 2 === 0), tex: (i % 4 === 0) ? 'fw_star' : null
          });
        }
        if (combo >= 10 && q > 0.55 && activeCount < 280 && !opts.isSub) {
          pendingSub.push({ delay: 0.16, x: x + rand(-40, 40), y: y + rand(-30, 30), type: 'ring', scale: scale * 0.6, colors: pal, combo: 0 });
        }
      } else if (type === 'willow') {
        var nw = Math.max(6, Math.round(20 * scale * q));
        for (var w = 0; w < nw; w++) {
          var wa = rand(-Math.PI, 0) + rand(-0.45, 0.45);
          var wsp = rand(140, 380) * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(wa) * wsp, vy: Math.sin(wa) * wsp - 60,
            drag: 0.965, grav: 520, life: rand(0.65, 1.15),
            size0: rand(0.7, 1.15), size1: 0.05,
            color: (w % 3 === 0) ? 0xfff3b0 : mainCol, streak: true
          });
        }
      } else if (type === 'ring') {
        var nr = Math.max(8, Math.round(20 * scale * q));
        spawnRing(x, y, mainCol, 2.35 * scale, 0.38, 0.95);
        spawnRing(x, y, 0xffffff, 1.45 * scale, 0.24, 0.85);
        for (var k = 0; k < nr; k++) {
          var ra = (k / nr) * PI2;
          var rsp = 340 * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(ra) * rsp, vy: Math.sin(ra) * rsp,
            drag: 0.95, grav: 90, life: rand(0.38, 0.56),
            size0: 0.95, size1: 0.12, color: (k % 2 === 0) ? mainCol : 0xffffff,
            tex: 'fw_star'
          });
        }
      } else if (type === 'crackle') {
        var nc = Math.max(6, Math.round(14 * scale * q));
        spawnRing(x, y, mainCol, 1.65 * scale, 0.26, 0.85);
        for (var c = 0; c < nc; c++) {
          var ca = rand(0, PI2), csp = rand(200, 440) * scale;
          var vx = Math.cos(ca) * csp, vy = Math.sin(ca) * csp;
          spawnParticle({
            x: x, y: y, vx: vx, vy: vy, drag: 0.92, grav: 160,
            life: rand(0.24, 0.42), size0: 1.0, size1: 0.2,
            color: (c % 2 === 0) ? 0xffffff : mainCol, tex: 'fw_star'
          });
          if (!opts.isSub && c < 3 && q > 0.55 && activeCount < 280) {
            pendingSub.push({
              delay: rand(0.14, 0.24),
              x: x + vx * 0.18, y: y + vy * 0.18,
              type: 'miniCrackle', scale: 0.55 * scale, colors: [0xffffff, mainCol, altCol], combo: 0
            });
          }
        }
      } else if (type === 'miniCrackle') {
        var nm = Math.max(4, Math.round(7 * q));
        for (var m = 0; m < nm; m++) {
          var ma = rand(0, PI2), msp = rand(90, 220);
          spawnParticle({
            x: x, y: y, vx: Math.cos(ma) * msp, vy: Math.sin(ma) * msp,
            drag: 0.9, grav: 140, life: rand(0.18, 0.3),
            size0: 0.72, size1: 0.08, color: pick(pal), tex: 'fw_star'
          });
        }
      } else if (type === 'comet') {
        var ncm = Math.max(8, Math.round(24 * scale * q));
        spawnRing(x, y, mainCol, 2.1 * scale, 0.34, 0.95);
        spawnRing(x, y, altCol, 1.3 * scale, 0.22, 0.85);
        for (var j = 0; j < ncm; j++) {
          var ja = (j / ncm) * PI2 + rand(-0.1, 0.1);
          var jsp = (j % 2 === 0 ? rand(300, 540) : rand(140, 280)) * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(ja) * jsp, vy: Math.sin(ja) * jsp,
            drag: 0.94, grav: 260, life: rand(0.42, 0.78),
            size0: rand(0.85, 1.35), size1: 0.08,
            color: (j % 3 === 0) ? 0xffffff : (j % 2 === 0 ? mainCol : altCol),
            streak: true
          });
        }
      } else if (type === 'glitter') {
        var ng = Math.max(6, Math.round(20 * scale * q));
        spawnRing(x, y, mainCol, 1.7 * scale, 0.36, 0.7);
        for (var g = 0; g < ng; g++) {
          var ga = rand(0, PI2), gsp = rand(100, 340) * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(ga) * gsp, vy: Math.sin(ga) * gsp - 40,
            drag: 0.95, grav: 150, life: rand(0.6, 1.1),
            size0: rand(0.7, 1.15), size1: 0.15,
            color: (g % 2 === 0) ? mainCol : 0xe0fbff,
            tex: 'fw_star', twinkle: true
          });
        }
      } else if (type === 'palm') {
        var np = Math.max(8, Math.round(18 * scale * q));
        spawnRing(x, y, mainCol, 1.9 * scale, 0.32, 0.85);
        for (var pl = 0; pl < np; pl++) {
          var pa = -Math.PI * 0.5 + rand(-0.95, 0.95);
          var psp = rand(240, 560) * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(pa) * psp, vy: Math.sin(pa) * psp,
            drag: 0.95, grav: 540, life: rand(0.55, 0.95),
            size0: rand(0.95, 1.4), size1: 0.12,
            color: (pl % 3 === 0) ? 0xffe066 : mainCol, streak: true
          });
        }
      } else if (type === 'finale') {
        // Multi-ring grand chrysanthemum + cascading willow + crackles!
        var nf = Math.max(12, Math.round(34 * scale * q));
        spawnRing(x, y, mainCol, 3.2 * scale, 0.48, 1.0);
        spawnRing(x, y, altCol, 2.0 * scale, 0.34, 0.9);
        spawnBackdropLight(x, y, mainCol, 4.2 * scale, 0.55, 0.72);
        for (var fi = 0; fi < nf; fi++) {
          var fa = (fi / nf) * PI2;
          var outer = (fi % 2 === 0);
          var fsp = (outer ? rand(360, 620) : rand(160, 310)) * scale;
          spawnParticle({
            x: x, y: y, vx: Math.cos(fa) * fsp, vy: Math.sin(fa) * fsp,
            drag: 0.945, grav: outer ? 320 : 180, life: rand(0.55, 1.05),
            size0: outer ? 1.3 : 1.0, size1: 0.1,
            color: pal[fi % pal.length], streak: outer, tex: outer ? 'fw_streak' : 'fw_star'
          });
        }
        if (!opts.isSub && q > 0.55 && activeCount < 280) {
          for (var s2 = 0; s2 < 3; s2++) {
            pendingSub.push({
              delay: 0.18 + s2 * 0.12,
              x: x + rand(-110, 110), y: y + rand(-90, 90),
              type: s2 === 2 ? 'willow' : 'crackle',
              scale: scale * 0.72, colors: pal, combo: 0
            });
          }
        }
      }
    }

    // Continuous trail puff for rockets, plasma balls, tornadoes, beams
    function trail(x, y, vx, vy, color, size) {
      if (ewmaDt > 28 || activeCount > 340) return;
      if (calm && Math.random() < 0.55) return;
      spawnParticle({
        x: x + rand(-4, 4), y: y + rand(-4, 4),
        vx: (vx || 0) + rand(-35, 35), vy: (vy || 0) + rand(-25, 45),
        drag: 0.92, grav: 120, life: rand(0.18, 0.34),
        size0: size || 0.75, size1: 0.06,
        color: color != null ? color : 0xffd93d,
        streak: Math.hypot(vx || 0, vy || 0) > 80
      });
    }

    function update(dt) {
      if (!dt || dt <= 0) return;

      // Secondary scheduled firework bursts
      for (var si = pendingSub.length - 1; si >= 0; si--) {
        var sb = pendingSub[si];
        sb.delay -= dt;
        if (sb.delay <= 0) {
          pendingSub.splice(si, 1);
          burst(sb.x, sb.y, { type: sb.type, scale: sb.scale, colors: sb.colors, combo: sb.combo, isSub: true });
        }
      }

      var count = 0;
      var dragPow = dt * 60;
      for (var i = 0; i < MAX_PARTICLES; i++) {
        var p = particles[i];
        if (!p.alive) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.alive = false;
          p.sp.setVisible(false);
          p.sp.setActive(false);
          continue;
        }
        count++;
        var f = Math.pow(p.drag, dragPow);
        p.vx *= f;
        p.vy = p.vy * f + p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        var t = 1 - p.life / p.maxLife;
        var sc = p.size0 + (p.size1 - p.size0) * t;
        var al = p.alpha * (1 - t * t);
        if (p.twinkle) al *= (0.65 + 0.35 * Math.sin(t * 14 + p.phase)); // gentle shimmer, strobe-free
        p.sp.setPosition(p.x, p.y);
        p.sp.setScale(p.streak ? Math.max(0.25, sc * 1.35) : sc, p.streak ? Math.max(0.18, sc * 0.72) : sc);
        p.sp.setAlpha(al);
        if (p.streak) p.sp.setRotation(Math.atan2(p.vy, p.vx));
      }

      for (var r = 0; r < MAX_RINGS; r++) {
        var rg = rings[r];
        if (!rg.alive) continue;
        rg.life -= dt;
        if (rg.life <= 0) { rg.alive = false; rg.sp.setVisible(false).setActive(false); continue; }
        count++;
        var rt = 1 - rg.life / rg.maxLife;
        var ease = 1 - (1 - rt) * (1 - rt);
        rg.sp.setScale(rg.scale0 + (rg.scale1 - rg.scale0) * ease);
        rg.sp.setAlpha(rg.alpha0 * (1 - rt));
      }

      for (var l = 0; l < MAX_LIGHTS; l++) {
        var lt = lights[l];
        if (!lt.alive) continue;
        lt.life -= dt;
        if (lt.life <= 0) { lt.alive = false; lt.sp.setVisible(false).setActive(false); continue; }
        var ltT = 1 - lt.life / lt.maxLife;
        lt.sp.setScale(lt.scale0 + (lt.scale1 - lt.scale0) * ltT);
        lt.sp.setAlpha(lt.alpha0 * (1 - ltT));
      }
      activeCount = count;
    }

    function clear() {
      pendingSub.length = 0;
      for (var i = 0; i < MAX_PARTICLES; i++) { particles[i].alive = false; particles[i].sp.setVisible(false).setActive(false); }
      for (var r = 0; r < MAX_RINGS; r++) { rings[r].alive = false; rings[r].sp.setVisible(false).setActive(false); }
      for (var l = 0; l < MAX_LIGHTS; l++) { lights[l].alive = false; lights[l].sp.setVisible(false).setActive(false); }
      activeCount = 0;
    }

    function destroy() {
      clear();
      for (var i = 0; i < MAX_PARTICLES; i++) { try { particles[i].sp.destroy(); } catch (e) {} }
      for (var r = 0; r < MAX_RINGS; r++) { try { rings[r].sp.destroy(); } catch (e) {} }
      for (var l = 0; l < MAX_LIGHTS; l++) { try { lights[l].sp.destroy(); } catch (e) {} }
    }

    // Early eras throw square sparks; the soft backdrop light stays as it is
    function setEra(era) {
      var key = GB.Look.aged(scene, 'fw_atlas', era, 32);
      particles.concat(rings).forEach(function (p) { p.sp.setTexture(key, p.sp.frame.name); });
    }

    return {
      setEra: setEra,
      burst: burst,
      trail: trail,
      ring: spawnRing,
      light: spawnBackdropLight,
      reportFrameMs: reportFrameMs,
      update: update,
      clear: clear,
      destroy: destroy,
      setCalm: function (flag) { calm = !!flag; },
      getCount: function () { return activeCount; },
      getQuality: qualityFactor
    };
  }

  GB.Fireworks = {
    createEngine: createEngine,
    ensureTextures: ensureTextures
  };
})();
