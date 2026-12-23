// Gridbreaker stages: GB.Stages. The backdrop of an era (lit by city.js) and the way its wall of bricks moves.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, ERAS = GB.ERAS;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hexInt(h, fb) {
    if (typeof h === 'number') return h;
    var n = parseInt(String(h || '').replace('#', ''), 16);
    return isNaN(n) ? (fb || 0xffffff) : n;
  }
  function hasTex(scene, key) { try { return !!(scene && scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }

  function createStageRenderer(scene) {
    var bgBase = scene.add.rectangle(GEO.CX, 960, GEO.W, GEO.H, 0x000000, 1).setDepth(0);
    var bgImg = null, city = null, cityEra = null, wantLit = 0;
    var pulseRect = scene.add.rectangle(GEO.CX, 920, GEO.W, GEO.H, 0xffffff, 0).setDepth(3).setVisible(false);
    var ADD = (typeof Phaser !== 'undefined' && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
    if (pulseRect.setBlendMode) pulseRect.setBlendMode(ADD);

    var eraId = 'ny';
    var classicMode = true;
    var pulseAlpha = 0;
    var time = 0;
    var baseScaleX = 1, baseScaleY = 1, fittedVW = 0;

    function fitBackdrop(img) {
      if (!img || !img.width || !img.height) return;
      // Cover the entire 1080x1920 canvas with a 6% overscan margin for smooth parallax
      var s = Math.max((GEO.VW * 1.07) / img.width, (GEO.H * 1.07) / img.height);
      baseScaleX = s; baseScaleY = s; fittedVW = GEO.VW;
      img.setScale(s);
    }

    function applyEra(newEraId, isClassic) {
      eraId = newEraId || 'ny';
      classicMode = !!isClassic;
      var era = ERAS[eraId] || ERAS.ny;
      bgBase.setFillStyle(classicMode ? 0x000000 : hexInt(era.bg, 0x080c18), 1);

      var key = hasTex(scene, 'bg-' + eraId) ? ('bg-' + eraId) : (hasTex(scene, 'field_' + eraId) ? ('field_' + eraId) : null);
      if (!bgImg && key) {
        bgImg = scene.add.image(GEO.CX, 960, key).setDepth(1);
      } else if (bgImg && key) {
        bgImg.setTexture(key);
      }
      if (bgImg) {
        fitBackdrop(bgImg);
        bgImg.setVisible(!classicMode);
        bgImg.setAlpha(classicMode ? 0 : 1);
        // Use multiplicative tint instead of a full-screen alpha-blended veil rect (saves 100% full-screen overdraw!)
        var dim = clamp(1 - (era.backdropDim || 0.28), 0.55, 0.92);
        var ch = Math.round(dim * 255);
        bgImg.setTint((ch << 16) | (ch << 8) | ch);
      }
      if (city && (cityEra !== eraId || classicMode)) { city.destroy(); city = null; }
      if (!classicMode && !city) { city = GB.City.create(scene, eraId, clamp(1.04 - (era.backdropDim || 0.28) * 0.75, 0.6, 0.92)); cityEra = eraId; }
      if (city && bgImg) bgImg.setVisible(false);
      bgBase.setVisible(classicMode || !bgImg);
    }

    function pulse(color, strength) {
      if (classicMode) return;
      pulseAlpha = Math.min(0.2, pulseAlpha + (strength || 0.08));
      pulseRect.setFillStyle(color != null ? color : 0xffffff, pulseAlpha).setVisible(true);
    }

    function update(dt, batX, calm) {
      time += dt;
      if (pulseAlpha > 0) {
        pulseAlpha = Math.max(0, pulseAlpha - dt * 0.7);
        if (pulseAlpha <= 0.005) { pulseAlpha = 0; pulseRect.setVisible(false); }
        else pulseRect.setAlpha(calm ? pulseAlpha * 0.35 : pulseAlpha);
      }
      if (city) {
        city.setLit(wantLit);
        city.update(dt, calm ? 0 : (batX - GEO.CX) / (GEO.FX1 - GEO.CX) * 22, calm ? 0 : Math.sin(time * 0.55) * 14, calm ? 1 : 1 + pulseAlpha * 0.14, calm);
      } else if (bgImg && bgImg.visible) {
        if (fittedVW !== GEO.VW) fitBackdrop(bgImg);
        var parX = calm ? 0 : ((batX - GEO.CX) / (GEO.FX1 - GEO.CX)) * -22;
        var parY = calm ? 0 : Math.sin(time * 0.55) * 14;
        var zoom = calm ? 1 : (1 + pulseAlpha * 0.14);
        bgImg.setPosition(GEO.CX + parX, 960 + parY);
        bgImg.setScale(baseScaleX * zoom, baseScaleY * zoom);
      }
    }

    function destroy() {
      try { if (city) city.destroy(); bgBase.destroy(); pulseRect.destroy(); if (bgImg) bgImg.destroy(); } catch (e) {}
    }

    return {
      applyEra: applyEra,
      pulse: pulse,
      setLit: function (v) { wantLit = v; },
      litShare: function () { return city ? city.litShare() : 0; },
      surge: function (k) { if (city) city.surge(k); },
      update: update,
      refit: function () { fitBackdrop(bgImg); if (city) city.refit(); },
      destroy: destroy,
      isClassic: function () { return classicMode; }
    };
  }

  // Living wall choreography: updates brick x/y smoothly while keeping exact bounds
  function updateWallMotion(bricks, eraId, time, dt, calm, world) {
    if (!bricks || !bricks.length) return;
    var era = ERAS[eraId] || ERAS.ny;
    var motion = era.wallMotion || 'pulse';
    var amp = calm ? 0.35 : 1.0;

    var minX = GEO.FX0 + GEO.BW * 0.5 + 4;
    var maxX = GEO.FX1 - GEO.BW * 0.5 - 4;
    var minY = GEO.WALL_Y + GEO.BH * 0.5;
    var maxY = GEO.WALL_Y + 620;

    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive) continue;
      if (b.baseX == null) { b.baseX = b.x; b.baseY = b.y; }
      var tx = b.baseX, ty = b.baseY;

      if (motion === 'pulse') {
        ty = b.baseY + Math.sin(time * 2.8 + b.col * 0.45 + b.row * 0.3) * 6 * amp;
      } else if (motion === 'march') {
        var dir = (b.row % 2 === 0) ? 1 : -1;
        tx = b.baseX + Math.sin(time * 1.55) * 46 * dir * amp;
        ty = b.baseY + Math.cos(time * 2.2 + b.col * 0.35) * 5 * amp;
      } else if (motion === 'orbit') {
        var cx = GEO.CX, cy = GEO.WALL_Y + 190;
        var dx = b.baseX - cx, dy = b.baseY - cy;
        var dist = Math.hypot(dx, dy);
        var ang = Math.sin(time * 0.9) * (dist > 220 ? 0.14 : -0.09) * amp;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        tx = cx + dx * ca - dy * sa;
        ty = cy + dx * sa + dy * ca;
      } else if (motion === 'breathe') {
        var sc = 1 + Math.sin(time * 1.8) * 0.065 * amp;
        tx = GEO.CX + (b.baseX - GEO.CX) * sc;
        ty = (GEO.WALL_Y + 185) + (b.baseY - (GEO.WALL_Y + 185)) * sc;
      } else if (motion === 'rebuild') {
        tx = b.baseX + Math.sin(time * 1.9 + b.row * 0.65) * 28 * amp;
        ty = b.baseY + Math.sin(time * 2.4 + b.col * 0.5) * 7 * amp;
      } else if (motion === 'fortress') {
        var phalanx = (b.row < 4 ? 1 : -1) * Math.sin(time * 1.4) * 34 * amp;
        tx = b.baseX + phalanx;
        ty = b.baseY + Math.cos(time * 2.1 + b.col * 0.4) * 6 * amp;
      }

      if (b.hitBounce > 0) {
        b.hitBounce = Math.max(0, b.hitBounce - dt * 6);
        ty -= Math.sin(b.hitBounce * Math.PI) * 10;
      }
      b.x = clamp(tx, minX, maxX);
      b.y = clamp(ty, minY, maxY);
      if (b.sprite) { b.sprite.x = b.x; b.sprite.y = b.y; }
    }

    // Vietnam rebuilding coal formation (gentle: revives at most 2 coal bricks every 8s during wall beat)
    if (motion === 'rebuild' && world && !world.isFrozenRefills()) {
      world._rebuildTimer = (world._rebuildTimer || 8) - dt;
      if (world._rebuildTimer <= 0) {
        world._rebuildTimer = 8;
        if (world.reviveWallSample) world.reviveWallSample(2);
      }
    }
  }

  GB.Stages = {
    createStageRenderer: createStageRenderer,
    updateWallMotion: updateWallMotion
  };
})();
