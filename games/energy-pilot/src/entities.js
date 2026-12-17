// Gridbreaker entities: data-driven walls, 14 drops, 4 enemies, 6 era twists, Asia dragon boss.
// Attached as GB.Entities.createWorld(scene, hooks). Hooks come from game.js:
//   getBalls(), addBall(x,y,vx,vy,opts), getBatX(), getBatRect(),
//   addScore(n), addShare(delta), onBrickBroken(brick), onFinalCoalBroken(),
//   loseLife(reason), playAudio(event), isCalm()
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
  function maxHpFor(type) { return (type === 'coal' || type === 'furnace') ? 3 : 1; }
  function pointsFor(type) { return type === 'coal' ? 50 : type === 'furnace' ? 100 : type === 'gas' ? 20 : 10; }
  function typeColor(type) { return type === 'coal' ? 0x3a3f4a : type === 'gas' ? 0xf97316 : type === 'furnace' ? 0xffb020 : 0x8b5cf6; }
  function familyColor(fam) { return fam === 'dodge' ? 0xc4261e : fam === 'gamble' ? 0xd9a441 : 0x2fae5f; }
  function hasTex(scene, key) { try { return !!(scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }
  function addSprite(scene, key, x, y, dw, dh, fallbackColor, fallbackAlpha) {
    var s = null;
    if (key && hasTex(scene, key)) {
      s = scene.add.image(x, y, key);
      if (dw && dh) s.setDisplaySize(dw, dh);
    } else {
      s = scene.add.rectangle(x, y, dw || 72, dh || 36, fallbackColor, fallbackAlpha == null ? 1 : fallbackAlpha);
    }
    return s;
  }
  function destroyObj(o) { try { if (o && o.sprite && o.sprite.destroy) o.sprite.destroy(); } catch (e) {} }

  function createWorld(scene, hooks) {
    var W = {
      scene: scene, hooks: hooks || {}, eraId: 'ny', bricks: [], brickMap: new Map(),
      drops: [], enemies: [], effects: {}, armed: {}, boss: null, twist: null,
      specs: [], initialCount: 0, time: 0, eraBricksBroken: 0, firstCounterDone: {}, gfx: null,
      solarCd: 0, smogCd: 0, negTick: 0, twistGfx: null, telegraph: null,
      surge: 0, reserveId: null, sinceBrickHit: 0
    };
    W.resetRunState = function () { W.surge = 0; W.reserveId = null; W.sinceBrickHit = 0; };
    function balls() { return (W.hooks.getBalls && W.hooks.getBalls()) || []; }
    function audio(ev) { try { if (W.hooks.playAudio) W.hooks.playAudio(ev); } catch (e) {} }
    function toast(dropId, text, family) {
      try { if (W.hooks.onDropToast) W.hooks.onDropToast(dropId, text, family); } catch (e) {}
    }
    function speedOf(b) { return Math.hypot(b.vx, b.vy) || CFG.ballSpeed; }
    function renormalize(b, target) {
      var s = speedOf(b), t = clamp(target || s, CFG.ballSpeedMin, CFG.ballSpeedMax);
      if (b.beam) t = Math.max(t, 1300);
      b.vx = b.vx / s * t; b.vy = b.vy / s * t;
    }
    function segmentFor(col) { return col < 5 ? 0 : col < 9 ? 1 : 2; }

    // ---------- wall ----------
    function spawnBrick(spec) {
      var type = typeFor(spec.ch);
      var x = GEO.FX0 + spec.col * GEO.BW + GEO.BW / 2;
      var y = GEO.WALL_Y + spec.row * GEO.BH + GEO.BH / 2;
      var isBossBrick = (W.eraId === 'asia' && (type === 'coal' || type === 'furnace'));
      var brick = {
        row: spec.row, col: spec.col, ch: spec.ch, type: type,
        hp: maxHpFor(type), maxHp: maxHpFor(type), x: x, y: y, w: GEO.BW, h: GEO.BH,
        alive: true, locked: false, segment: isBossBrick ? segmentFor(spec.col) : -1,
        sprite: null
      };
      brick.sprite = addSprite(scene, 'brick_' + W.eraId + '_' + spec.ch, x, y, GEO.BW, GEO.BH, typeColor(type), 1);
      if (brick.sprite.setDepth) brick.sprite.setDepth(10);
      W.bricks.push(brick);
      W.brickMap.set(spec.row + ',' + spec.col, brick);
      if (W.boss && brick.segment >= 0) {
        var seg = W.boss.segments[brick.segment];
        seg.total++; seg.remaining++;
      }
      return brick;
    }
    function makeBoss() {
      return { segments: [0, 1, 2].map(function () { return { alive: true, total: 0, remaining: 0 }; }),
        refillTimer: CFG.bossRefillMs / 1000, attackTimer: CFG.bossAttackMs / 1000, attackIndex: 0, telegraphType: null, telegraphTimer: 0 };
    }
    function makeTwist(eraId) {
      var t = GB.ERAS[eraId] ? GB.ERAS[eraId].twist : 'classic';
      if (t === 'sine') return { kind: 'sine', phase: 0 };
      if (t === 'gust') return { kind: 'gust', state: 'idle', timer: 4, dir: 1, angle: 0,
        turbines: [{ x: 250, y: 1000 }, { x: 830, y: 1000 }, { x: 540, y: 1280 }] };
      if (t === 'portals') return { kind: 'portals', a: { x: GEO.FX0 + 190, y: 880 }, b: { x: GEO.FX1 - 190, y: 1180 } };
      if (t === 'solarSplit') return { kind: 'solarSplit', panels: [
        { x: 270, y: 800, w: 260, h: 36, cd: 0 }, { x: 540, y: 1030, w: 260, h: 36, cd: 0 }, { x: 810, y: 800, w: 260, h: 36, cd: 0 }] };
      if (t === 'dragonBoss') return { kind: 'dragonBoss' };
      return { kind: 'classic' };
    }
    W.buildWall = function (eraId) {
      W.destroyAll();
      W.eraId = eraId; W.effects = {}; W.armed = {}; W.drops = []; W.enemies = [];
      W.bricks = []; W.brickMap = new Map(); W.specs = []; W.time = 0; W.eraBricksBroken = 0; W.solarCd = 0; W.smogCd = 0; W.negTick = 0;
      W.firstCounterDone = {}; W.telegraph = null; W.sinceBrickHit = 0;
      W.boss = eraId === 'asia' ? makeBoss() : null;
      W.twist = makeTwist(eraId);
      if (!W.twistGfx) { W.twistGfx = scene.add.graphics(); if (W.twistGfx.setDepth) W.twistGfx.setDepth(6); }
      var layout = (GB.ERAS[eraId] || GB.ERAS.ny).layout;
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
    W.destroyAll = function () {
      W.bricks.forEach(destroyObj); W.drops.forEach(destroyObj); W.enemies.forEach(destroyObj);
      W.bricks = []; W.drops = []; W.enemies = [];
      if (W.twistGfx) { try { W.twistGfx.clear(); } catch (e) {} }
    };
    W.bricksRemaining = function () { return W.bricks.reduce(function (n, b) { return n + (b.alive ? 1 : 0); }, 0); };
    W.brickAt = function (row, col) { return W.brickMap.get(row + ',' + col) || null; };

    function bossSegmentCheck(brick) {
      if (!W.boss || brick.segment < 0) return;
      var seg = W.boss.segments[brick.segment];
      seg.remaining = Math.max(0, seg.remaining - 1);
      if (seg.remaining === 0 && seg.alive) {
        seg.alive = false;
        W.effects.bossRefillPaused = CFG.bossPauseOnSegmentMs / 1000;
        audio('bossSegment');
      }
    }
    function leakSmog(x, y, force) {
      if (W.time < W.smogCd && !force) return;
      if (W.enemies.some(function (e) { return e.type === 'smog'; }) && !force) return;
      W.smogCd = W.time + 1.6;
      W.spawnEnemy('smog', x, y);
    }
    function breakBrick(brick, opts) {
      opts = opts || {};
      W.sinceBrickHit = 0;
      brick.alive = false;
      destroyObj(brick);
      audio('brickBreak');
      if (brick.type === 'gas' && !opts.fromBlastChainGuard) {
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          var nb = W.brickAt(brick.row + dr, brick.col + dc);
          if (nb && nb.alive) W.hitBrick(nb, 99, { fromBlast: true });
        }
      }
      if (brick.type === 'oil' && Math.random() < 0.4 && !W.enemies.some(function (e) { return e.type === 'slick'; })) W.spawnEnemy('slick');
      if (brick.type === 'coal') leakSmog(brick.x, brick.y, false);
      bossSegmentCheck(brick);
      if (W.hooks.onBrickBroken) W.hooks.onBrickBroken(brick, pointsFor(brick.type));
      W.eraBricksBroken = (W.eraBricksBroken || 0) + 1;
      if (!opts.noDrop && W.eraBricksBroken === (CFG.earlyDropBrick || 2)) {
        var earlyId = ['link', 'solar', 'nuclear', 'wind', 'hydro'][Math.floor(Math.random() * 5)];
        W.spawnDrop(earlyId, brick.x, brick.y, { guaranteed: true });
      } else if (!opts.noDrop && Math.random() < (CFG.dropChance || 0.50)) W.spawnDropAt(brick.x, brick.y);
      if (W.eraId === 'asia' && (brick.type === 'coal' || brick.type === 'furnace')) {
        var coalLeft = W.bricks.some(function (b) { return b.alive && (b.type === 'coal'); });
        if (!coalLeft && W.hooks.onFinalCoalBroken) W.hooks.onFinalCoalBroken();
      }
      if (W.eraId === 'asia' && W.bricksRemaining() === 0 && W.hooks.onFinalCoalBroken) W.hooks.onFinalCoalBroken();
      if (W.hooks.checkStageClear && W.bricksRemaining() === 0) W.hooks.checkStageClear();
    }
    W.hitBrick = function (brick, dmg, opts) {
      opts = opts || {};
      if (!brick || !brick.alive) return false;
      if (brick.locked && !opts.ignoreLock && !opts.force) return false;
      if (W.effects.curtail > 0 && !opts.force && !opts.ignoreCurtail) return false;
      var oneHit = (W.effects.negativePrices > 0) || (W.effects.flip > 0 && brick.type === 'coal');
      if (oneHit || dmg >= brick.hp) { breakBrick(brick, opts); return true; }
      brick.hp -= dmg;
      W.sinceBrickHit = 0;
      if (brick.type === 'coal') leakSmog(brick.x, brick.y, false);
      audio('brickHit');
      if (brick.sprite && brick.sprite.setTint) { try { brick.sprite.setTint(0xbbbbbb); brick.sprite.clearTint(); } catch (e) {} }
      return false;
    };
    W.damageWall = function (count) {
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
      var catchIds = ['solar', 'wind', 'hydro', 'nuclear', 'geo', 'battery', 'link'];
      var gambleIds = ['fusion', 'gas', 'negative', 'flip'];
      var dodgeIds = ['brownout', 'curtail', 'trip'];
      if (W.eraId === 'ny' && W.time < 12) dodgeIds = ['brownout', 'curtail'];
      var roll = Math.random(), pool;
      if (roll < 0.65) pool = catchIds;
      else if (roll < 0.87) pool = gambleIds;
      else pool = dodgeIds;
      return W.spawnDrop(pool[Math.floor(Math.random() * pool.length)], x, y, {});
    };
    W.spawnDrop = function (dropId, x, y, opts) {
      opts = opts || {};
      if (!GB.DROPS[dropId]) dropId = 'solar';
      if (W.drops.length >= (CFG.maxDrops || 12)) {
        if (!opts.guaranteed) return null;
        var idx = W.drops.findIndex(function (d) { return !d.guaranteed; });
        if (idx >= 0) { destroyObj(W.drops[idx]); W.drops.splice(idx, 1); }
        if (W.drops.length >= (CFG.maxDrops || 12)) return null;
      }
      var dx = (x == null ? 540 : x), dy = (y == null ? 640 : y);
      var meta = GB.DROPS[dropId];
      var speedMul = dropId === 'trip' ? 1.45 : 1;
      var drop = { id: dropId, x: dx, y: dy, guaranteed: !!opts.guaranteed, vy: CFG.dropSpeed * speedMul, sprite: null };
      drop.sprite = addSprite(scene, 'drop_' + W.eraId + '_' + dropId, dx, dy, GEO.CAP_W, GEO.CAP_H, familyColor(meta.family), 1);
      if (drop.sprite.setDepth) drop.sprite.setDepth(20);
      W.drops.push(drop);
      return drop;
    };
    function removeDrop(d) { var i = W.drops.indexOf(d); if (i >= 0) W.drops.splice(i, 1); destroyObj(d); }
    function liftBalls() {
      balls().forEach(function (b) { if (!b.beam) { b.vy = -Math.abs(b.vy) || -CFG.ballSpeed; renormalize(b); } });
    }
    function applyOnce(id) {
      var bs = balls();
      switch (id) {
        case 'solar': W.effects.solar = 6; break;
        case 'wind': W.clearEnemies('smog'); liftBalls(); W.effects.windGust = 2; break;
        case 'hydro':
          W.clearEnemies('slick'); W.effects.hydro = 3;
          if (!bs.length && W.hooks.addBall) W.hooks.addBall(W.hooks.getBatX ? W.hooks.getBatX() : 540, GEO.BAT_Y - 120, 0, -CFG.ballSpeed, {}); else liftBalls();
          break;
        case 'nuclear': {
          W.clearEnemies('train'); W.effects.nuclear = 10;
          var b = bs[0] || (W.hooks.addBall ? W.hooks.addBall(W.hooks.getBatX ? W.hooks.getBatX() : 540, GEO.BAT_Y - 120, 80, -CFG.ballSpeed, {}) : null);
          if (b) { b.piercing = true; b.huge = true; if (b.sprite && b.sprite.setScale) b.sprite.setScale(2.1); }
          break; }
        case 'geo': W.armed.geo = true; break;
        case 'link': {
          W.clearEnemies('chain');
          var src = balls().slice();
          src.forEach(function (b0) {
            [-0.45, 0.45].forEach(function (ang) {
              if (balls().length >= (CFG.maxBalls || 30) || !W.hooks.addBall) return;
              var c = Math.cos(ang), s = Math.sin(ang);
              W.hooks.addBall(b0.x, b0.y, b0.vx * c - b0.vy * s, b0.vx * s + b0.vy * c, { piercing: b0.piercing, huge: b0.huge });
            });
          });
          break; }
        case 'brownout': W.effects.brownout = CFG.brownoutDurationMs / 1000; break;
        case 'curtail': W.effects.curtail = CFG.curtailDurationMs / 1000; break;
        case 'trip': if (W.hooks.loseLife) W.hooks.loseLife('trip'); break;
        case 'fusion':
          if (Math.random() < 0.5) {
            var minRow = 999;
            W.bricks.forEach(function (b) { if (b.alive && b.row < minRow) minRow = b.row; });
            if (minRow < 900) W.bricks.slice().forEach(function (b) {
              if (b.alive && b.row >= minRow && b.row <= minRow + 2) W.hitBrick(b, 99, { force: true, ignoreLock: true, ignoreCurtail: true });
            });
          } else { bs.forEach(function (b) { renormalize(b, Math.min(CFG.ballSpeedMax, speedOf(b) * 1.3)); }); W.effects.fusionFaster = 5; }
          break;
        case 'gas':
          W.effects.gasShock = CFG.gasShockDurationMs / 1000;
          W.bricks.forEach(function (b) { if (b.alive && b.y + GEO.BH < GEO.BAT_Y - 180) { b.y += GEO.BH; if (b.sprite) b.sprite.y = b.y; } });
          break;
        case 'negative': W.effects.negativePrices = CFG.negPriceDurationMs / 1000; break;
        case 'flip': W.effects.flip = CFG.flipDurationMs / 1000; break;
        default: break;
      }
      audio('drop_' + id);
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
      var startEra = W.eraId;
      var targets = W.bricks.filter(function (b) { return b.alive; }).sort(function (a, b) { return b.y - a.y; }).slice(0, 6);
      targets.forEach(function (b) {
        if (W.eraId !== startEra) return;
        if (b.alive) W.hitBrick(b, 1, { force: true, ignoreLock: true, ignoreCurtail: true, piercing: true });
      });
      audio('surge');
      toast('surge', 'SURGE - GRID CLEARED', 'catch');
      return true;
    };
    W.applyDrop = function (dropId, opts) {
      opts = opts || {};
      var dropDef = GB.DROPS[dropId];
      if (!dropDef) return;
      // One-slot reserve: natural catch while a clean buff is already active stashes instead of wasting it.
      var cleanActive = (W.effects.solar > 0) || (W.effects.nuclear > 0) || (W.effects.battery > 0);
      if (!opts.forceImmediate && dropDef.family === 'catch' && cleanActive && W.stashDrop(dropId)) return;
      if (dropId === 'battery') {
        W.armed.battery = true; audio('drop_battery');
      } else {
        var times = 1;
        if (W.armed.battery) { W.armed.battery = false; times = 2; }
        for (var i = 0; i < times; i++) applyOnce(dropId);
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
      var sizes = { smog: [340, 170], train: [440, 90], slick: [580, 70], chain: [320, 190] };
      var cols = { smog: 0x555555, train: 0x8a5a2a, slick: 0x222222, chain: 0xd9a441 };
      var sz = sizes[type] || [200, 120];
      var s = addSprite(scene, 'enemy_' + type, x, y, sz[0], sz[1], cols[type], type === 'smog' ? 0.5 : 0.95);
      if (s.setDepth) s.setDepth(15);
      return s;
    }
    W.spawnEnemy = function (enemyId, x, y) {
      if (!GB.ENEMIES[enemyId]) return null;
      var existing = W.enemies.filter(function (e) { return e.type === enemyId; });
      if (existing.length && (enemyId === 'slick' || enemyId === 'chain' || enemyId === 'train')) return existing[0];
      if (enemyId === 'smog' && existing.length >= 2) return existing[0];
      var ex = (x == null ? 540 : x), ey = (y == null ? GEO.WALL_Y + 180 : y);
      var e = { type: enemyId, x: ex, y: ey, age: 0, touches: 0, touchTimer: 0, refillTimer: 5, row: -1, sprite: null };
      if (enemyId === 'slick') { e.x = 540; e.y = GEO.BAT_Y + 96; }
      if (enemyId === 'train') { e.x = 540; e.y = GEO.WALL_Y + Math.max(1, Math.ceil(W.specs.length ? (Math.max.apply(null, W.specs.map(function (s) { return s.row; })) + 1) : 8)) * GEO.BH + 64; }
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
      if (!W.firstCounterDone[enemyId]) {
        W.firstCounterDone[enemyId] = true;
        W.spawnDrop(counter, 540, 640, { guaranteed: true });
      }
      audio('enemy_' + enemyId);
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
    W.hasChainLocked = function () { return W.bricks.some(function (b) { return b.alive && b.locked; }); };

    function refillMissing(maxCount, coalOnly) {
      var made = 0;
      for (var i = 0; i < W.specs.length && made < maxCount; i++) {
        var spec = W.specs[i];
        if (coalOnly && !(typeFor(spec.ch) === 'coal' || typeFor(spec.ch) === 'furnace')) continue;
        var cur = W.brickAt(spec.row, spec.col);
        if (!cur || !cur.alive) { if (!cur) spawnBrick(spec); else {
          // revive in place: replace dead record
          var idx = W.bricks.indexOf(cur); if (idx >= 0) W.bricks.splice(idx, 1);
          spawnBrick(spec);
        } made++; }
      }
      return made;
    }

    // ---------- boss ----------
    function bossRefill() {
      var rows = {};
      W.specs.forEach(function (s) {
        var t = typeFor(s.ch); if (!(t === 'coal' || t === 'furnace')) return;
        rows[s.row] = rows[s.row] || 0;
        var cur = W.brickAt(s.row, s.col);
        if (!cur || !cur.alive) rows[s.row]++;
      });
      var bestRow = -1, best = 0;
      Object.keys(rows).forEach(function (r) { if (rows[r] > best) { best = rows[r]; bestRow = +r; } });
      if (bestRow < 0 || best === 0) return 0;
      var made = 0;
      W.specs.forEach(function (s) {
        if (s.row !== bestRow) return;
        var cur = W.brickAt(s.row, s.col);
        if (!cur || !cur.alive) {
          if (cur) { var idx = W.bricks.indexOf(cur); if (idx >= 0) W.bricks.splice(idx, 1); }
          spawnBrick(s); made++;
        }
      });
      if (made && W.hooks.addShare) W.hooks.addShare(-1);
      return made;
    }
    function updateBoss(dt) {
      var boss = W.boss; if (!boss) return;
      var frozen = (W.effects.curtail > 0) || (W.effects.bossRefillPaused > 0);
      if (!frozen) {
        boss.refillTimer -= dt;
        if (boss.refillTimer <= 0) { bossRefill(); boss.refillTimer = CFG.bossRefillMs / 1000; }
      }
      var attacks = ['smog', 'chain', 'train', 'slick'];
      if (boss.telegraphType) {
        boss.telegraphTimer -= dt;
        if (boss.telegraphTimer <= 0) {
          W.spawnEnemy(boss.telegraphType);
          boss.telegraphType = null; boss.attackTimer = CFG.bossAttackMs / 1000;
        }
      } else {
        boss.attackTimer -= dt;
        if (boss.attackTimer <= CFG.bossTelegraphMs / 1000) {
          boss.telegraphType = attacks[boss.attackIndex % attacks.length];
          boss.attackIndex++;
          boss.telegraphTimer = CFG.bossTelegraphMs / 1000;
          audio('bossTelegraph');
        }
      }
    }
    W.bossState = function () {
      if (!W.boss) return null;
      return {
        segmentsAlive: W.boss.segments.filter(function (s) { return s.alive; }).length,
        segments: W.boss.segments.map(function (s) { return { alive: s.alive, remaining: s.remaining, total: s.total }; }),
        refillsPaused: (W.effects.bossRefillPaused > 0),
        telegraph: W.boss.telegraphType
      };
    };

    // ---------- twists ----------
    function updateTwist(dt) {
      var tw = W.twist, gfx = W.twistGfx;
      if (!tw || !gfx) return;
      gfx.clear();
      var bs = balls();
      if (tw.kind === 'sine') {
        tw.phase += dt * 2.4;
        bs.forEach(function (b) { if (!b.beam) { b.vx += Math.sin(W.time * 2.4 + b.y * 0.008) * 420 * dt; renormalize(b); } });
        if (bs.length) {
          var b0 = bs[0], sp = speedOf(b0), dx = b0.vx / sp, dy = b0.vy / sp, px = b0.x, py = b0.y;
          gfx.lineStyle(3, 0xffd23f, 0.75);
          for (var i = 1; i <= 22; i++) {
            var off = Math.sin(W.time * 2.4 + (b0.y + dy * i * 30) * 0.008) * 26;
            var nx = b0.x + dx * i * 30 - dy * off, ny = b0.y + dy * i * 30 + dx * off;
            gfx.lineBetween(px, py, nx, ny); px = nx; py = ny;
          }
        }
      } else if (tw.kind === 'gust') {
        tw.angle += dt * 4;
        if (tw.state === 'idle') { tw.timer -= dt; if (tw.timer <= 0) { tw.state = 'telegraph'; tw.timer = 1; tw.dir = Math.random() < 0.5 ? -1 : 1; } }
        else if (tw.state === 'telegraph') {
          tw.timer -= dt;
          var blink = (Math.floor(W.time * 6) % 2 === 0) ? 0.95 : 0.3;
          gfx.lineStyle(8, 0xffe27a, blink);
          var gy = 1050;
          gfx.lineBetween(540 - tw.dir * 380, gy, 540 + tw.dir * 380, gy);
          if (tw.timer <= 0) { tw.state = 'gust'; tw.timer = 2; }
        } else {
          tw.timer -= dt;
          bs.forEach(function (b) { if (!b.beam) { b.vx += tw.dir * 480 * dt; renormalize(b); } });
          gfx.lineStyle(5, 0x2f8fe0, 0.8);
          for (var i2 = 0; i2 < 6; i2++) { var yy = 900 + i2 * 70 + Math.sin(W.time * 5 + i2) * 12; gfx.lineBetween(180, yy, 900, yy + (i2 % 2 ? 8 : -8)); }
          if (tw.timer <= 0) { tw.state = 'idle'; tw.timer = 3.5 + Math.random() * 2.5; }
        }
        tw.turbines.forEach(function (t) {
          gfx.lineStyle(5, 0xffffff, 0.9);
          for (var k = 0; k < 3; k++) {
            var a = tw.angle + k * 2.094;
            gfx.lineBetween(t.x, t.y, t.x + Math.cos(a) * 72, t.y + Math.sin(a) * 72);
          }
          gfx.fillStyle(0xffffff, 1); gfx.fillCircle(t.x, t.y, 12);
          bs.forEach(function (b) {
            b.turbineCd = Math.max(0, (b.turbineCd || 0) - dt);
            var ddx = b.x - t.x, ddy = b.y - t.y, dist = Math.hypot(ddx, ddy);
            if (dist < 92 && dist > 0.01 && b.turbineCd <= 0) {
              var nx2 = ddx / dist, ny2 = ddy / dist;
              b.x = t.x + nx2 * 94; b.y = t.y + ny2 * 94;
              var dot = b.vx * nx2 + b.vy * ny2;
              b.vx -= 2 * dot * nx2; b.vy -= 2 * dot * ny2;
              renormalize(b); b.turbineCd = 0.5; audio('turbine');
            }
          });
        });
      } else if (tw.kind === 'portals') {
        [[tw.a, 0x10a8e8], [tw.b, 0xf89010]].forEach(function (p) {
          var c = p[0], col = p[1];
          gfx.lineStyle(7, col, 0.95); gfx.strokeCircle(c.x, c.y, 68);
          gfx.lineStyle(3, 0xffffff, 0.7); gfx.strokeCircle(c.x, c.y, 50);
        });
        bs.forEach(function (b) {
          b.portalCd = Math.max(0, (b.portalCd || 0) - dt);
          if (b.portalCd > 0 || b.beam) return;
          if (Math.hypot(b.x - tw.a.x, b.y - tw.a.y) < 66) { b.x = tw.b.x; b.y = tw.b.y; b.portalCd = 0.7; audio('portal'); }
          else if (Math.hypot(b.x - tw.b.x, b.y - tw.b.y) < 66) { b.x = tw.a.x; b.y = tw.a.y; b.portalCd = 0.7; audio('portal'); }
        });
      } else if (tw.kind === 'solarSplit') {
        tw.panels.forEach(function (p) {
          p.cd = Math.max(0, p.cd - dt);
          gfx.fillStyle(p.cd > 0 ? 0x127c86 : 0xd9a441, 0.95); gfx.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
          gfx.lineStyle(3, 0xffffff, 0.8); gfx.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
          if (p.cd <= 0) bs.forEach(function (b) {
            if (!b.beam && Math.abs(b.x - p.x) < p.w / 2 && Math.abs(b.y - p.y) < 34 && W.hooks.addBall && balls().length < (CFG.maxBalls || 30)) {
              W.hooks.addBall(b.x, b.y - 20, 0, -1500, { piercing: true, beam: true });
              p.cd = 0.9; audio('solarSplit');
            }
          });
        });
      }
      if (!GB._trailsOff && !(W.hooks.isCalm && W.hooks.isCalm())) {
        W.drops.forEach(function (d) {
          var meta = GB.DROPS[d.id];
          if (meta && meta.family === 'catch') {
            gfx.lineStyle(3, 0x2fae5f, 0.45);
            gfx.lineBetween(d.x, d.y - 26, d.x, d.y - 86);
          }
        });
      }
      if (W.boss && W.boss.telegraphType) {
        var on = (Math.floor(W.time * 5) % 2 === 0);
        gfx.fillStyle(0xd8481e, on ? 0.85 : 0.35);
        gfx.fillRect(GEO.FX0, GEO.FY0, GEO.FX1 - GEO.FX0, 46);
      }
    }

    // ---------- per-frame update ----------
    function updateEffects(dt) {
      var startEra = W.eraId;
      Object.keys(W.effects).forEach(function (k) { W.effects[k] -= dt; if (W.effects[k] <= 0) delete W.effects[k]; });
      if (W.effects.negativePrices > 0) {
        W.negTick += dt;
        if (W.negTick >= 1) { W.negTick = 0; if (W.hooks.addShare) W.hooks.addShare(-0.25); }
        if (W.eraId !== startEra) return;
      }
      if (W.effects.solar > 0) {
        W.solarCd -= dt;
        if (W.solarCd <= 0) {
          W.solarCd = 0.18;
          var bx = W.hooks.getBatX ? W.hooks.getBatX() : 540;
          var cands = W.bricks.filter(function (b) { return b.alive && bx >= b.x - b.w / 2 && bx <= b.x + b.w / 2; }).sort(function (a, c) { return c.y - a.y; });
          if (cands.length) W.hitBrick(cands[0], 1, { piercing: true });
        }
      }
    }
    function updateDrops(dt) {
      var rect = (W.hooks.getBatRect && W.hooks.getBatRect()) || null;
      var startEra = W.eraId;
      for (var i = W.drops.length - 1; i >= 0; i--) {
        if (W.eraId !== startEra) break;
        if (i >= W.drops.length) continue;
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
      var startEra = W.eraId;
      for (var i = W.enemies.length - 1; i >= 0; i--) {
        if (W.eraId !== startEra) break;
        if (i >= W.enemies.length) continue;
        var e = W.enemies[i];
        if (!e) continue;
        e.age += dt;
        if (e.type === 'smog') {
          e.x += Math.sin(W.time * 0.8 + i) * 18 * dt;
          if (e.sprite) { e.sprite.x = e.x; if (e.sprite.setAlpha) e.sprite.setAlpha(e.age > 5 ? Math.max(0.12, 0.5 - (e.age - 5) * 0.2) : 0.5); }
          if (e.age >= CFG.smogDurationMs / 1000) removeEnemyAt(i);
        } else if (e.type === 'train') {
          if (W.effects.curtail > 0) { /* frozen soft counter */ }
          else {
            e.refillTimer -= dt;
            if (e.refillTimer <= 0) { if (refillMissing(2, true) > 0 && W.hooks.addShare) W.hooks.addShare(-1.5); e.refillTimer = 6; }
          }
        } else if (e.type === 'slick') {
          var touch = rect && Math.abs(rect.x - e.x) < 300 && Math.abs(rect.y - e.y) < 80;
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
      if (!live.length || !W.bricks.some(function (b) { return b.alive; })) return;
      W.sinceBrickHit = 0;
      live.forEach(function (b) {
        var sp = speedOf(b);
        if (Math.abs(b.vy) < 180) {
          var sign = b.vy < 0 ? -1 : 1;
          var vxSign = b.vx < 0 ? -1 : 1;
          var rest = Math.sqrt(Math.max(sp * sp - 180 * 180, 1));
          b.vy = sign * 180; b.vx = vxSign * rest;
        }
        // Slight angle jitter, speed preserved.
        var ang = (Math.random() < 0.5 ? -1 : 1) * 0.07;
        var vx = b.vx, vy = b.vy, c = Math.cos(ang), s = Math.sin(ang);
        b.vx = vx * c - vy * s; b.vy = vx * s + vy * c;
        renormalize(b, sp);
        if (Math.abs(b.vy) < 180) { var s2 = b.vy < 0 ? -1 : 1; b.vy = s2 * 180; b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(Math.max(sp * sp - 180 * 180, 1)); }
      });
    }
    W.update = function (dt) {
      if (!dt || dt <= 0) return;
      W.time += dt;
      updateEffects(dt); updateDrops(dt); updateEnemies(dt); updateBoss(dt); updateTwist(dt); updateStuckPulse(dt);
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

  GB.Entities = {
    createWorld: createWorld,
    pointsFor: pointsFor,
    typeFor: typeFor
  };
})();
