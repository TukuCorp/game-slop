// Gridbreaker entities: data-driven walls, 15 drops (incl. rockets), 4 enemies, 6 era twists.
// Attached as GB.Entities.createWorld(scene, hooks).
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CFG = GB.CONFIG;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function typeFor(ch) {
    if (ch === 'O' || ch === 'o') return 'oil';
    if (ch === 'G' || ch === 'g') return 'gas';
    if (ch === '*' || ch === 'F') return 'furnace';
    return 'coal';
  }
  function maxHpFor(type, eraId) {
    if (type === 'furnace') return 4;
    if (type === 'coal') return 3;
    if (type === 'gas') return eraId === 'ny' ? 1 : 2;
    return 1;
  }
  function pointsFor(type) { return type === 'coal' ? 50 : type === 'furnace' ? 120 : type === 'gas' ? 25 : 15; }
  function typeColor(type) { return type === 'coal' ? 0x566078 : type === 'gas' ? 0xf97316 : type === 'furnace' ? 0xffb703 : 0x8b5cf6; }
  function familyColor(fam) { return fam === 'dodge' ? 0xc4261e : fam === 'gamble' ? 0xd9a441 : 0x2fae5f; }
  function hasTex(scene, key) { try { return !!(scene && scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }

  function pickBrickTexture(scene, eraId, ch, classic, hp, locked) {
    if (classic && eraId === 'ny' && hasTex(scene, 'bricks_ny_classic')) {
      return { key: 'bricks_ny_classic', frame: ch };
    }
    var atlasKey = hasTex(scene, 'bricks_lit') ? 'bricks_lit' : (hasTex(scene, 'bricks') ? 'bricks' : null);
    if (atlasKey) {
      var tex = scene.textures.get(atlasKey);
      if (tex && tex.has && tex.has('coal')) {
        var type = typeFor(ch);
        var f = 'coal';
        if (locked) f = 'locked';
        else if (ch === 'c' || ch === 'g') f = 'gold';
        else if (type === 'furnace') f = 'furnace';
        else if (type === 'oil') f = 'oil';
        else if (type === 'gas') f = 'gas';
        else f = (hp <= 1) ? 'coal-broken' : (hp <= 2 ? 'coal-cracked' : 'coal');
        if (tex.has(f)) return { key: atlasKey, frame: f };
      }
    }
    var ak = 'bricks_' + eraId;
    return hasTex(scene, ak) ? { key: ak, frame: ch } : null;
  }

  function addSprite(scene, key, frame, x, y, dw, dh, fallbackColor, fallbackAlpha) {
    var s = null;
    if (key && hasTex(scene, key)) {
      s = frame ? scene.add.image(x, y, key, frame) : scene.add.image(x, y, key);
      if (dw && dh) s.setDisplaySize(dw, dh);
    } else {
      s = scene.add.rectangle(x, y, dw || 72, dh || 40, fallbackColor, fallbackAlpha == null ? 1 : fallbackAlpha);
    }
    return s;
  }
  function destroyObj(o) { try { if (o && o.sprite && o.sprite.destroy) o.sprite.destroy(); } catch (e) {} }

  function createWorld(scene, hooks) {
    var W = {
      scene: scene, hooks: hooks || {}, eraId: 'ny', bricks: [], brickMap: new Map(),
      drops: [], enemies: [], effects: {}, armed: {}, twist: null,
      specs: [], initialCount: 0, time: 0, eraBricksBroken: 0, firstCounterDone: {},
      smogCd: 0, negTick: 0, twistGfx: null,
      surge: 0, reserveId: null, sinceBrickHit: 0, rocketsGiven: false
    };
    W.resetRunState = function () { W.surge = 0; W.reserveId = null; W.sinceBrickHit = 0; W.rocketsGiven = false; };
    function balls() { return (W.hooks.getBalls && W.hooks.getBalls()) || []; }
    function audio(ev) { try { if (W.hooks.playAudio) W.hooks.playAudio(ev); } catch (e) {} }
    function toast(dropId, text, family) { try { if (W.hooks.onDropToast) W.hooks.onDropToast(dropId, text, family); } catch (e) {} }
    function isClassic() { return !!(W.hooks.isClassic && W.hooks.isClassic()); }
    function speedOf(b) { return Math.hypot(b.vx, b.vy) || CFG.ballSpeed; }
    function renormalize(b, target) {
      var s = speedOf(b), t = clamp(target || s, CFG.ballSpeedMin, CFG.ballSpeedMax);
      if (b.beam) t = Math.max(t, 1320);
      b.vx = b.vx / s * t; b.vy = b.vy / s * t;
    }

    // ---------- wall ----------
    function spawnBrick(spec) {
      var type = typeFor(spec.ch);
      var x0 = GEO.WALL_X0 != null ? GEO.WALL_X0 : GEO.FX0;
      var x = x0 + spec.col * GEO.BW + GEO.BW / 2;
      var y = GEO.WALL_Y + spec.row * GEO.BH + GEO.BH / 2;
      var mhp = maxHpFor(type, W.eraId);
      var brick = {
        row: spec.row, col: spec.col, ch: spec.ch, type: type,
        hp: mhp, maxHp: mhp,
        x: x, y: y, baseX: x, baseY: y, w: GEO.BW, h: GEO.BH,
        alive: true, locked: false, hitBounce: 0, sprite: null
      };
      var texInfo = pickBrickTexture(scene, W.eraId, spec.ch, isClassic(), brick.hp, brick.locked);
      brick.sprite = addSprite(scene, texInfo ? texInfo.key : null, texInfo ? texInfo.frame : null, x, y, GEO.BW - 2, GEO.BH - 2, typeColor(type), 1);
      if (brick.sprite.setDepth) brick.sprite.setDepth(10);
      W.bricks.push(brick);
      W.brickMap.set(spec.row + ',' + spec.col, brick);
      return brick;
    }

    W.upgradeBrickTextures = function () {
      for (var i = 0; i < W.bricks.length; i++) {
        var b = W.bricks[i];
        if (!b.alive || !b.sprite || !b.sprite.setTexture) continue;
        var ti = pickBrickTexture(scene, W.eraId, b.ch, false, b.hp, b.locked);
        if (ti) {
          if (ti.frame) b.sprite.setTexture(ti.key, ti.frame);
          else b.sprite.setTexture(ti.key);
          b.sprite.setDisplaySize(GEO.BW - 2, GEO.BH - 2);
        }
      }
    };

    function makeTwist(eraId) {
      var t = GB.ERAS[eraId] ? GB.ERAS[eraId].twist : 'classic';
      if (t === 'sine') return { kind: 'sine', phase: 0 };
      if (t === 'gust') return { kind: 'gust', state: 'idle', timer: 3.5, dir: 1, angle: 0,
        turbines: [{ x: 250, y: 1020 }, { x: 830, y: 1020 }, { x: 540, y: 1260 }] };
      if (t === 'portals') return { kind: 'portals', a: { x: GEO.FX0 + 190, y: 920 }, b: { x: GEO.FX1 - 190, y: 1200 } };
      if (t === 'solarSplit') return { kind: 'solarSplit', panels: [
        { x: 270, y: 840, w: 250, h: 36, cd: 0 }, { x: 540, y: 1060, w: 250, h: 36, cd: 0 }, { x: 810, y: 840, w: 250, h: 36, cd: 0 }] };
      if (t === 'dragonBoss') return { kind: 'dragonBoss' };
      return { kind: 'classic' };
    }

    W.buildWall = function (eraId) {
      W.destroyAll();
      W.eraId = eraId; W.effects = {}; W.armed = {}; W.drops = []; W.enemies = [];
      W.bricks = []; W.brickMap = new Map(); W.specs = []; W.time = 0; W.eraBricksBroken = 0;
      W.smogCd = 0; W.negTick = 0; W.firstCounterDone = {}; W.sinceBrickHit = 0;
      W.twist = makeTwist(eraId);
      if (!W.twistGfx) { W.twistGfx = scene.add.graphics(); if (W.twistGfx.setDepth) W.twistGfx.setDepth(6); }
      var eraDef = GB.ERAS[eraId] || GB.ERAS.ny;
      W.waveIndex = 1;
      W.maxWaves = eraDef.waves || 1;
      W.surgeWaves = 0;
      W.testSkipWaves = false;
      var layout = eraDef.layout;
      layout.forEach(function (rowStr, row) {
        for (var col = 0; col < rowStr.length; col++) {
          var ch = rowStr.charAt(col);
          if (ch === '.') continue;
          W.specs.push({ row: row, col: col, ch: ch });
        }
      });
      W.specs.forEach(spawnBrick);
      W.initialCount = W.bricks.length;
      return W.bricks;
    };
    W.spawnNextWave = function (extraBonus) {
      if (W.testSkipWaves) return false;
      if (extraBonus) {
        W.surgeWaves++;
      } else {
        if (W.waveIndex >= (W.maxWaves || 1)) return false;
        W.waveIndex++;
      }
      var spawned = 0;
      var maxRow = extraBonus ? 3 : (W.eraId === 'ny' ? 2 : 4);
      for (var i = 0; i < W.specs.length; i++) {
        var sp = W.specs[i];
        if (sp.row > maxRow) continue;
        var cur = W.brickAt(sp.row, sp.col);
        if (!cur || !cur.alive) {
          if (cur) { var idx = W.bricks.indexOf(cur); if (idx >= 0) W.bricks.splice(idx, 1); }
          spawnBrick(sp);
          spawned++;
        }
      }
      return spawned > 0;
    };
    W.clearWallOnly = function () {
      W.bricks.forEach(destroyObj);
      W.bricks = [];
      W.brickMap = new Map();
    };
    W.clearDropsOnly = function () {
      W.drops.forEach(destroyObj);
      W.drops = [];
    };
    W.destroyAll = function () {
      W.bricks.forEach(destroyObj); W.drops.forEach(destroyObj); W.enemies.forEach(destroyObj);
      W.bricks = []; W.drops = []; W.enemies = [];
      if (W.twistGfx) { try { W.twistGfx.clear(); } catch (e) {} }
    };
    W.bricksRemaining = function () {
      var n = 0;
      for (var i = 0; i < W.bricks.length; i++) if (W.bricks[i].alive) n++;
      return n;
    };
    W.brickAt = function (row, col) { return W.brickMap.get(row + ',' + col) || null; };

    W.reviveWallSample = function (count) {
      var made = 0;
      for (var i = 0; i < W.specs.length && made < count; i++) {
        var sp = W.specs[i];
        if (typeFor(sp.ch) !== 'coal') continue;
        var cur = W.brickAt(sp.row, sp.col);
        if (!cur || !cur.alive) {
          if (cur) { var idx = W.bricks.indexOf(cur); if (idx >= 0) W.bricks.splice(idx, 1); }
          spawnBrick(sp);
          made++;
        }
      }
      return made;
    };

    function leakSmog(x, y, force) {
      if (W.time < W.smogCd && !force) return;
      if (W.enemies.some(function (e) { return e.type === 'smog'; }) && !force) return;
      W.smogCd = W.time + 2.2;
      W.spawnEnemy('smog', x, y);
    }

    function breakBrick(brick, opts) {
      opts = opts || {};
      W.sinceBrickHit = 0;
      brick.alive = false;
      destroyObj(brick);
      audio('brickBreak');
      if (brick.type === 'gas' && !opts.fromBlast) {
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          var nb = W.brickAt(brick.row + dr, brick.col + dc);
          if (nb && nb.alive) W.hitBrick(nb, 1, { fromBlast: true, shell: 'peony' });
        }
      }
      var inClassic = isClassic() && W.eraId === 'ny';
      if (!inClassic && brick.type === 'oil' && Math.random() < 0.22 && !W.enemies.some(function (e) { return e.type === 'slick'; })) W.spawnEnemy('slick');
      if (!inClassic && brick.type === 'coal' && Math.random() < 0.28) leakSmog(brick.x, brick.y, false);

      if (W.hooks.onBrickBroken) W.hooks.onBrickBroken(brick, pointsFor(brick.type), opts);

      W.eraBricksBroken = (W.eraBricksBroken || 0) + 1;
      if (!opts.noDrop && !inClassic) {
        if (W.eraBricksBroken === (CFG.earlyDropBrick || 2)) {
          var earlyId = !W.rocketsGiven ? 'rockets' : ['rockets', 'solar', 'link', 'wind', 'hydro'][Math.floor(Math.random() * 5)];
          if (earlyId === 'rockets') W.rocketsGiven = true;
          W.spawnDrop(earlyId, brick.x, brick.y, { guaranteed: true });
        } else if (Math.random() < (CFG.dropChance || 0.22)) {
          W.spawnDropAt(brick.x, brick.y);
        }
      }
    }

    W.hitBrick = function (brick, dmg, opts) {
      opts = opts || {};
      if (!brick || !brick.alive) return false;
      if (brick.locked && !opts.ignoreLock && !opts.force) return false;
      if (W.effects.curtail > 0 && !opts.force && !opts.ignoreCurtail) return false;
      var oneHit = (W.effects.negativePrices > 0) || (W.effects.flip > 0 && brick.type === 'coal');
      if (oneHit || dmg >= brick.hp) { breakBrick(brick, opts); return true; }
      brick.hp -= dmg;
      brick.hitBounce = 1.0;
      W.sinceBrickHit = 0;
      audio('brickHit');
      if (brick.sprite) {
        var ti2 = pickBrickTexture(scene, W.eraId, brick.ch, isClassic(), brick.hp, brick.locked);
        if (ti2 && (ti2.key === 'bricks' || ti2.key === 'bricks_lit') && brick.sprite.setFrame) {
          try { brick.sprite.setFrame(ti2.frame); brick.sprite.setDisplaySize(GEO.BW - 2, GEO.BH - 2); } catch (e) {}
        } else if (brick.sprite.setTint) {
          try { brick.sprite.setTint(brick.hp === 1 ? 0xffaa88 : 0xd8d8e8); } catch (e) {}
        }
      }
      return false;
    };

    W.damageWall = function (count) {
      if (count >= 40) { W.waveIndex = W.maxWaves || 1; W.testSkipWaves = true; }
      var broke = 0, guard = 0, startEra = W.eraId;
      while (broke < count && guard++ < 4000 && W.eraId === startEra) {
        var target = null;
        for (var i = 0; i < W.bricks.length; i++) if (W.bricks[i].alive) { target = W.bricks[i]; break; }
        if (!target) break;
        var before = W.bricksRemaining();
        W.hitBrick(target, 99, { force: true, ignoreLock: true, ignoreCurtail: true });
        if (W.bricksRemaining() < before) broke++;
      }
      return broke;
    };

    // ---------- drops ----------
    W.dropIds = function () { return W.drops.map(function (d) { return d.id; }); };
    W.spawnDropAt = function (x, y) {
      var catchIds = ['rockets', 'rockets', 'solar', 'wind', 'hydro', 'nuclear', 'geo', 'battery', 'link'];
      var gambleIds = ['fusion', 'gas', 'negative', 'flip'];
      var livesNow = W.hooks.getLives ? W.hooks.getLives() : 3;
      var dodgeIds = (livesNow <= 1 || (W.eraId === 'ny' && W.time < 22))
        ? ['brownout', 'curtail']
        : ['brownout', 'brownout', 'curtail', 'curtail', 'trip'];
      var roll = Math.random(), pool;
      if (roll < 0.72) pool = catchIds;
      else if (roll < 0.90) pool = gambleIds;
      else pool = dodgeIds;
      return W.spawnDrop(pool[Math.floor(Math.random() * pool.length)], x, y, {});
    };
    W.spawnDrop = function (dropId, x, y, opts) {
      opts = opts || {};
      if (!GB.DROPS[dropId]) dropId = 'rockets';
      if (W.drops.length >= (CFG.maxDrops || 12)) {
        if (!opts.guaranteed) return null;
        var idx = W.drops.findIndex(function (d) { return !d.guaranteed; });
        if (idx >= 0) { destroyObj(W.drops[idx]); W.drops.splice(idx, 1); }
        if (W.drops.length >= (CFG.maxDrops || 12)) return null;
      }
      var dx = (x == null ? 540 : x), dy = (y == null ? 640 : y);
      var meta = GB.DROPS[dropId];
      var speedMul = dropId === 'trip' ? 1.38 : 1;
      var drop = { id: dropId, x: dx, y: dy, guaranteed: !!opts.guaranteed, vy: CFG.dropSpeed * speedMul, sprite: null };
      drop.sprite = addSprite(scene, 'drops_' + W.eraId, dropId, dx, dy, GEO.CAP_W, GEO.CAP_H, familyColor(meta.family), 1);
      if (drop.sprite.setDepth) drop.sprite.setDepth(24);
      W.drops.push(drop);
      return drop;
    };
    function removeDrop(d) { var i = W.drops.indexOf(d); if (i >= 0) W.drops.splice(i, 1); destroyObj(d); }
    W.liftBalls = function () {
      balls().forEach(function (b) { if (!b.beam) { b.vy = -Math.abs(b.vy) || -CFG.ballSpeed; renormalize(b); } });
    };
    W.splitBalls = function (uncapped) {
      var cap = uncapped ? (CFG.maxBalls || 30) : (CFG.normalBallCap || 6);
      var src = balls().slice();
      if (!uncapped) src = src.slice(0, 1);
      src.forEach(function (b0) {
        var angs = uncapped ? [-0.42, 0.42] : [0.36];
        angs.forEach(function (ang) {
          if (balls().length >= cap || !W.hooks.addBall) return;
          var c = Math.cos(ang), s = Math.sin(ang);
          W.hooks.addBall(b0.x, b0.y, b0.vx * c - b0.vy * s, b0.vx * s + b0.vy * c, { piercing: b0.piercing, huge: b0.huge });
        });
      });
    };
    W.boostBallsNuclear = function () {
      var bs = balls();
      var b = bs[0] || (W.hooks.addBall ? W.hooks.addBall(W.hooks.getBatX ? W.hooks.getBatX() : 540, GEO.BAT_Y - 120, 80, -CFG.ballSpeed, {}) : null);
      if (b) { b.piercing = true; b.huge = true; if (b.sprite && b.sprite.setScale) b.sprite.setScale(2.0); }
    };

    function applyOnce(id, opts) {
      opts = opts || {};
      var bs = balls();
      var isWeapon = GB.WEAPON_IDS.indexOf(id) >= 0 || id === 'battery';
      if (isWeapon) {
        if (id === 'rockets') W.rocketsGiven = true;
        if (id === 'solar') W.effects.solar = 4.6;
        if (id === 'wind') { W.clearEnemies('smog'); W.liftBalls(); W.effects.windGust = 4; }
        if (id === 'hydro') { W.clearEnemies('slick'); W.effects.hydro = 4.2; W.liftBalls(); }
        if (id === 'nuclear') { W.clearEnemies('train'); W.effects.nuclear = 5.0; W.boostBallsNuclear(); }
        if (id === 'geo') { W.armed.geo = true; W.effects.geo = 4.5; }
        if (id === 'link') { W.clearEnemies('chain'); W.splitBalls(!!opts.forceImmediate); W.effects.link = 4.5; }
        if (id === 'battery') { W.armed.battery = true; }
        if (W.hooks.activateWeapon) W.hooks.activateWeapon(id);
        return;
      }
      switch (id) {
        case 'brownout': W.effects.brownout = CFG.brownoutDurationMs / 1000; audio('dropDodge'); break;
        case 'curtail': W.effects.curtail = CFG.curtailDurationMs / 1000; audio('dropDodge'); break;
        case 'trip': if (W.hooks.loseLife) W.hooks.loseLife('trip'); break;
        case 'fusion':
          audio('dropGamble');
          if (Math.random() < 0.55) {
            var minRow = 999;
            W.bricks.forEach(function (b) { if (b.alive && b.row < minRow) minRow = b.row; });
            if (minRow < 900) W.bricks.slice().forEach(function (b) {
              if (b.alive && b.row >= minRow && b.row <= minRow + 1) W.hitBrick(b, 2, { force: true, ignoreLock: true, ignoreCurtail: true, shell: 'finale' });
            });
          } else { bs.forEach(function (b) { renormalize(b, Math.min(CFG.ballSpeedMax, speedOf(b) * 1.2)); }); W.effects.fusionFaster = 5; }
          break;
        case 'gas':
          audio('dropGamble');
          W.effects.gasShock = CFG.gasShockDurationMs / 1000;
          W.bricks.forEach(function (b) { if (b.alive && b.baseY + GEO.BH < GEO.BAT_Y - 220) { b.baseY += GEO.BH; b.y = b.baseY; if (b.sprite) b.sprite.y = b.y; } });
          break;
        case 'negative': audio('dropGamble'); W.effects.negativePrices = CFG.negPriceDurationMs / 1000; break;
        case 'flip': audio('dropGamble'); W.effects.flip = CFG.flipDurationMs / 1000; break;
        default: break;
      }
    }

    W.stashDrop = function (dropId) {
      var def = GB.DROPS[dropId];
      if (!def || W.reserveId) return false;
      if (def.family !== 'catch' && def.family !== 'gamble') return false;
      W.reserveId = dropId;
      audio('reserve');
      toast(dropId, 'STASHED ' + String(def.name || dropId).toUpperCase(), def.family);
      return true;
    };
    W.releaseReserve = function () {
      if (!W.reserveId) return false;
      var id = W.reserveId; W.reserveId = null;
      audio('reserve');
      W.applyDrop(id, { forceImmediate: true });
      return id;
    };
    W.triggerSurge = function () {
      if ((W.surge || 0) < (CFG.surgeNeed || 3)) return false;
      W.surge = 0;
      W.clearEnemies('smog');
      W.clearEnemies('chain');
      W.bricks.forEach(function (b) { b.locked = false; });
      var targets = W.bricks.filter(function (b) { return b.alive; }).sort(function (a, b) { return b.y - a.y; }).slice(0, 6);
      targets.forEach(function (b) { if (b.alive) W.hitBrick(b, 3, { force: true, ignoreLock: true, ignoreCurtail: true, shell: 'finale' }); });
      if (W.hooks.onSurgeBlast) W.hooks.onSurgeBlast();
      audio('surge');
      toast('surge', 'SURGE - GRID OVERDRIVE!', 'catch');
      return true;
    };
    W.applyDrop = function (dropId, opts) {
      opts = opts || {};
      var dropDef = GB.DROPS[dropId];
      if (!dropDef) return;
      if (dropId === 'battery') {
        W.armed.battery = true;
        if (W.hooks.activateWeapon) W.hooks.activateWeapon('battery');
        audio('dropCatch');
      } else {
        applyOnce(dropId, opts);
        if (W.armed.battery && GB.WEAPON_IDS.indexOf(dropId) >= 0) W.armed.battery = false;
      }
      if (dropDef.family === 'catch') W.surge = Math.min(CFG.surgeNeed || 3, (W.surge || 0) + 1);
      toast(dropId, dropDef.toast, dropDef.family);
    };
    W.consumeLostBallSave = function () {
      if (W.armed.geo) { W.armed.geo = false; return 'geo'; }
      if (W.effects.hydro > 0) return 'hydro';
      return null;
    };

    // ---------- enemies ----------
    W.enemyIds = function () { return W.enemies.map(function (e) { return e.type; }); };
    function enemySprite(type, x, y) {
      var sizes = { smog: [340, 170], train: [420, 86], slick: [560, 68], chain: [980, 42] };
      var cols = { smog: 0x555555, train: 0x8a5a2a, slick: 0x222222, chain: 0xd9a441 };
      var sz = sizes[type] || [200, 120];
      var s = addSprite(scene, 'enemy_' + type, null, x, y, sz[0], sz[1], cols[type], type === 'smog' ? 0.52 : 0.95);
      if (s.setDepth) s.setDepth(16);
      return s;
    }
    W.spawnEnemy = function (enemyId, x, y) {
      if (!GB.ENEMIES[enemyId]) return null;
      var existing = W.enemies.filter(function (e) { return e.type === enemyId; });
      if (existing.length && (enemyId === 'slick' || enemyId === 'chain' || enemyId === 'train')) return existing[0];
      if (enemyId === 'smog' && existing.length >= 2) return existing[0];
      var ex = (x == null ? 540 : x), ey = (y == null ? GEO.WALL_Y + 200 : y);
      var e = { type: enemyId, x: ex, y: ey, age: 0, touches: 0, touchTimer: 0, refillTimer: 5, row: -1, sprite: null };
      if (enemyId === 'slick') { e.x = 540; e.y = GEO.BAT_Y + 64; }
      if (enemyId === 'train') { e.x = 540; e.y = GEO.WALL_Y + 380; }
      if (enemyId === 'chain') {
        var bestRow = 0, bestCount = -1, counts = {};
        W.bricks.forEach(function (b) { if (b.alive) counts[b.row] = (counts[b.row] || 0) + 1; });
        Object.keys(counts).forEach(function (r) { if (counts[r] > bestCount) { bestCount = counts[r]; bestRow = +r; } });
        e.row = bestRow; e.y = GEO.WALL_Y + bestRow * GEO.BH + GEO.BH / 2;
        W.bricks.forEach(function (b) { if (b.alive && b.row === bestRow) b.locked = true; });
      }
      e.sprite = enemySprite(enemyId, e.x, e.y);
      W.enemies.push(e);
      var counter = GB.ENEMIES[enemyId].hardCounter;
      if (!W.firstCounterDone[enemyId] && !(isClassic() && W.eraId === 'ny')) {
        W.firstCounterDone[enemyId] = true;
        W.spawnDrop(counter, 540, 640, { guaranteed: true });
      }
      return e;
    };
    function removeEnemyAt(i) {
      var e = W.enemies[i];
      if (e.type === 'chain') W.bricks.forEach(function (b) { if (b.row === e.row) b.locked = false; });
      destroyObj(e); W.enemies.splice(i, 1);
    }
    W.clearEnemies = function (type) {
      for (var i = W.enemies.length - 1; i >= 0; i--) if (W.enemies[i].type === type) removeEnemyAt(i);
    };
    W.releaseChains = function () { W.clearEnemies('chain'); };

    // ---------- era twists ----------
    function updateTwist(dt) {
      var tw = W.twist, gfx = W.twistGfx;
      if (!tw || !gfx) return;
      var bs = balls();
      // Skip redundant static portal/drop redraws on odd frames when busy
      W._twFrame = (W._twFrame || 0) + 1;
      var redraw = (W._twFrame % 2 === 1) || (bs.length <= 8);
      if (redraw) gfx.clear();
      if (tw.kind === 'sine') {
        tw.phase += dt * 2.4;
        bs.forEach(function (b) { if (!b.beam) { b.vx += Math.sin(W.time * 2.4 + b.y * 0.008) * 380 * dt; renormalize(b); } });
        if (bs.length) {
          var b0 = bs[0], sp = speedOf(b0), dx = b0.vx / sp, dy = b0.vy / sp, px = b0.x, py = b0.y;
          gfx.lineStyle(4, 0x38e8ff, 0.72);
          for (var i = 1; i <= 18; i++) {
            var off = Math.sin(W.time * 2.4 + (b0.y + dy * i * 30) * 0.008) * 24;
            var nx = b0.x + dx * i * 30 - dy * off, ny = b0.y + dy * i * 30 + dx * off;
            gfx.lineBetween(px, py, nx, ny); px = nx; py = ny;
          }
        }
      } else if (tw.kind === 'gust') {
        tw.angle += dt * 4.2;
        if (tw.state === 'idle') { tw.timer -= dt; if (tw.timer <= 0) { tw.state = 'telegraph'; tw.timer = 1; tw.dir = Math.random() < 0.5 ? -1 : 1; } }
        else if (tw.state === 'telegraph') {
          tw.timer -= dt;
          gfx.lineStyle(8, 0xffe77a, (Math.floor(W.time * 6) % 2 === 0) ? 0.9 : 0.3);
          gfx.lineBetween(540 - tw.dir * 380, 1060, 540 + tw.dir * 380, 1060);
          if (tw.timer <= 0) { tw.state = 'gust'; tw.timer = 2; }
        } else {
          tw.timer -= dt;
          var gustMul = W.bricksRemaining() > 0 ? 440 : 120;
          bs.forEach(function (b) { if (!b.beam) { b.vx += tw.dir * gustMul * dt; renormalize(b); } });
          gfx.lineStyle(5, 0x2f9bff, 0.75);
          for (var i2 = 0; i2 < 5; i2++) { var yy = 920 + i2 * 70; gfx.lineBetween(180, yy, 900, yy); }
          if (tw.timer <= 0) { tw.state = 'idle'; tw.timer = 3.5; }
        }
        tw.turbines.forEach(function (t) {
          gfx.lineStyle(5, 0xffffff, 0.88);
          for (var k = 0; k < 3; k++) { var a = tw.angle + k * 2.094; gfx.lineBetween(t.x, t.y, t.x + Math.cos(a) * 68, t.y + Math.sin(a) * 68); }
          gfx.fillStyle(0x2f9bff, 1); gfx.fillCircle(t.x, t.y, 13);
          if (W.bricksRemaining() > 0) bs.forEach(function (b) {
            b.turbineCd = Math.max(0, (b.turbineCd || 0) - dt);
            var ddx = b.x - t.x, ddy = b.y - t.y, dist = Math.hypot(ddx, ddy);
            if (dist < 84 && dist > 0.01 && b.turbineCd <= 0) {
              var nx2 = ddx / dist, ny2 = ddy / dist;
              b.x = t.x + nx2 * 88; b.y = t.y + ny2 * 88;
              var dot = b.vx * nx2 + b.vy * ny2;
              b.vx -= 2 * dot * nx2; b.vy -= 2 * dot * ny2;
              renormalize(b); b.turbineCd = 0.45;
            }
          });
        });
      } else if (tw.kind === 'portals') {
        if (redraw) {
          [[tw.a, 0x00c2ff], [tw.b, 0xff9f1c]].forEach(function (p) {
            var c = p[0], col = p[1];
            gfx.lineStyle(8, col, 0.92); gfx.strokeCircle(c.x, c.y, 64);
            gfx.lineStyle(3, 0xffffff, 0.8); gfx.strokeCircle(c.x, c.y, 46);
          });
        }
        bs.forEach(function (b) {
          b.portalCd = Math.max(0, (b.portalCd || 0) - dt);
          if (b.portalCd > 0 || b.beam) return;
          if (Math.hypot(b.x - tw.a.x, b.y - tw.a.y) < 62) { b.x = tw.b.x; b.y = tw.b.y; b.portalCd = 0.7; }
          else if (Math.hypot(b.x - tw.b.x, b.y - tw.b.y) < 62) { b.x = tw.a.x; b.y = tw.a.y; b.portalCd = 0.7; }
        });
      } else if (tw.kind === 'solarSplit') {
        tw.panels.forEach(function (p) {
          p.cd = Math.max(0, p.cd - dt);
          var x0 = p.x - p.w / 2, y0 = p.y - p.h / 2, ready = p.cd <= 0;
          // Glossy photovoltaic solar panel with aluminum bezel, cell grid and specular sheen
          gfx.fillStyle(0x07111f, 0.96);
          gfx.fillRoundedRect(x0 - 4, y0 - 4, p.w + 8, p.h + 8, 6);
          gfx.fillStyle(ready ? 0x0d3b7a : 0x0d4f5c, 0.98);
          gfx.fillRoundedRect(x0, y0, p.w, p.h, 4);
          // Upper-half glass reflection sheen
          gfx.fillStyle(ready ? 0x38bdf8 : 0x5eead4, ready ? 0.34 : 0.24);
          gfx.fillRoundedRect(x0 + 3, y0 + 2, p.w - 6, p.h * 0.44, 3);
          // Diagonal glossy glint sweeping softly across the glass
          var glintX = x0 + 26 + ((W.time * 55 + p.x) % (p.w - 64));
          gfx.fillStyle(0xffffff, ready ? 0.26 : 0.14);
          gfx.fillTriangle(glintX, y0 + 2, glintX + 26, y0 + 2, glintX + 10, y0 + p.h - 2);
          // Solar cell grid lines (6 cells x 2 rows)
          gfx.lineStyle(2, ready ? 0x7dd3fc : 0x99f6e4, 0.55);
          for (var c = 1; c < 6; c++) {
            var cx = x0 + (p.w * c) / 6;
            gfx.lineBetween(cx, y0 + 2, cx, y0 + p.h - 2);
          }
          gfx.lineStyle(1.5, 0xe0f2fe, 0.5);
          gfx.lineBetween(x0 + 2, p.y, x0 + p.w - 2, p.y);
          // Charged metallic rim (warm gold when ready, cool cyan on cooldown)
          gfx.lineStyle(3, ready ? 0xffd93d : 0x38e8ff, 0.95);
          gfx.strokeRoundedRect(x0, y0, p.w, p.h, 4);
          gfx.lineStyle(2, 0xffffff, 0.72);
          gfx.lineBetween(x0 + 6, y0 + 2, x0 + p.w - 6, y0 + 2);
          if (p.cd <= 0 && W.bricksRemaining() > 0) bs.forEach(function (b) {
            if (!b.beam && Math.abs(b.x - p.x) < p.w / 2 && Math.abs(b.y - p.y) < 34 && W.hooks.addBall && balls().length < (CFG.normalBallCap || 6)) {
              W.hooks.addBall(b.x, b.y - 20, 0, -1380, { piercing: false, beam: true });
              p.cd = 3.2;
            }
          });
        });
      }
      if (redraw && !GB._trailsOff && !(W.hooks.isCalm && W.hooks.isCalm()) && bs.length <= 12) {
        for (var di = 0; di < W.drops.length; di++) {
          var d = W.drops[di], meta = GB.DROPS[d.id];
          if (meta && meta.family === 'catch') {
            gfx.lineStyle(4, d.id === 'rockets' ? 0xffd93d : 0x22e69a, 0.55);
            gfx.lineBetween(d.x, d.y - 28, d.x, d.y - 84);
          }
        }
      }
    }

    function updateEffects(dt) {
      Object.keys(W.effects).forEach(function (k) { W.effects[k] -= dt; if (W.effects[k] <= 0) delete W.effects[k]; });
      if (W.effects.negativePrices > 0) {
        W.negTick += dt;
        if (W.negTick >= 1) { W.negTick = 0; if (W.hooks.addShare) W.hooks.addShare(-0.25); }
      }
    }
    function updateDrops(dt) {
      var rect = (W.hooks.getBatRect && W.hooks.getBatRect()) || null;
      var startEra = W.eraId;
      for (var i = W.drops.length - 1; i >= 0; i--) {
        if (W.eraId !== startEra) break;
        var d = W.drops[i];
        if (!d) continue;
        d.y += d.vy * dt;
        if (d.sprite) d.sprite.y = d.y;
        var caught = rect && Math.abs(d.x - rect.x) < (GEO.CAP_W / 2 + rect.w / 2) && Math.abs(d.y - rect.y) < (GEO.CAP_H / 2 + rect.h / 2);
        if (caught) { removeDrop(d); W.applyDrop(d.id); if (W.eraId !== startEra) break; }
        else if (d.y > GEO.FY1 + 60) removeDrop(d);
      }
    }
    function updateEnemies(dt) {
      var rect = (W.hooks.getBatRect && W.hooks.getBatRect()) || null;
      for (var i = W.enemies.length - 1; i >= 0; i--) {
        var e = W.enemies[i];
        e.age += dt;
        if (e.type === 'smog') {
          e.x += Math.sin(W.time * 0.8 + i) * 18 * dt;
          if (e.sprite) { e.sprite.x = e.x; if (e.sprite.setAlpha) e.sprite.setAlpha(e.age > 5 ? Math.max(0.12, 0.52 - (e.age - 5) * 0.2) : 0.52); }
          if (e.age >= CFG.smogDurationMs / 1000) removeEnemyAt(i);
        } else if (e.type === 'train') {
          if (!(W.effects.curtail > 0)) {
            e.refillTimer -= dt;
            if (e.refillTimer <= 0) { if (W.reviveWallSample(2) > 0 && W.hooks.addShare) W.hooks.addShare(-1.0); e.refillTimer = 6; }
          }
        } else if (e.type === 'slick') {
          var touch = rect && Math.abs(rect.x - e.x) < 300 && Math.abs(rect.y - e.y) < 95;
          if (touch) {
            e.touchTimer += dt;
            if (e.touchTimer >= 0.25) { e.touches++; e.touchTimer = 0; }
            if (e.touches >= (CFG.slickTouchesToClear || 5)) removeEnemyAt(i);
          } else e.touchTimer = 0;
        }
      }
    }
    function updateStuckPulse(dt) {
      W.sinceBrickHit = (W.sinceBrickHit || 0) + dt;
      if (W.sinceBrickHit < (CFG.stuckPulseSec || 12)) return;
      var live = balls().filter(function (b) { return !b.beam; });
      if (!live.length) return;
      W.sinceBrickHit = 0;
      live.forEach(function (b) {
        var sp = speedOf(b);
        if (Math.abs(b.vy) < 180) {
          b.vy = (b.vy < 0 ? -1 : 1) * 180;
          b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(Math.max(sp * sp - 180 * 180, 1));
        }
        var ang = (Math.random() < 0.5 ? -1 : 1) * 0.08;
        var c = Math.cos(ang), s = Math.sin(ang), vx = b.vx, vy = b.vy;
        b.vx = vx * c - vy * s; b.vy = vx * s + vy * c;
        renormalize(b, sp);
      });
    }

    W.update = function (dt) {
      if (!dt || dt <= 0) return;
      W.time += dt;
      updateEffects(dt); updateDrops(dt); updateEnemies(dt); updateTwist(dt); updateStuckPulse(dt);
    };
    W.isFrozenRefills = function () { return (W.effects.curtail > 0) || (W.effects.bossRefillPaused > 0); };
    W.getActiveEffects = function () {
      var out = Object.keys(W.effects);
      if (W.armed.geo) out.push('geoArmed');
      if (W.armed.battery) out.push('batteryArmed');
      if (W.effects.nuclear > 0) out.push('nuclearBall');
      return out;
    };
    return W;
  }

  GB.Entities = { createWorld: createWorld, pointsFor: pointsFor, typeFor: typeFor };
})();
