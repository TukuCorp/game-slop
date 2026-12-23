// Gridbreaker Weapons & Fusions: GB.Weapons.
// Power-ups that visibly transform the bat and shoot fireworks/beams/tornadoes/waves/plasma/magma/lightning.
// Every weapon works standalone (even with ball parked) and fuses in pairs into named super weapons.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function hasTex(scene, key) { try { return !!(scene && scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }

  function ensureWeaponTextures(scene) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return;
    if (!scene.textures.exists('wpn_rocket')) {
      var tex = scene.textures.createCanvas('wpn_rocket', 36, 72);
      var ctx = tex.context || (tex.canvas && tex.canvas.getContext('2d'));
      if (ctx) {
        // Thruster flame
        ctx.fillStyle = '#FFE066';
        ctx.beginPath(); ctx.moveTo(11, 52); ctx.lineTo(18, 70); ctx.lineTo(25, 52); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.moveTo(14, 52); ctx.lineTo(18, 63); ctx.lineTo(22, 52); ctx.closePath(); ctx.fill();
        // Fins
        ctx.fillStyle = '#FF3864';
        ctx.beginPath(); ctx.moveTo(10, 38); ctx.lineTo(2, 54); ctx.lineTo(11, 52); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(26, 38); ctx.lineTo(34, 54); ctx.lineTo(25, 52); ctx.closePath(); ctx.fill();
        // Rocket body (striped firework cylinder)
        ctx.fillStyle = '#FFF7E8';
        ctx.fillRect(10, 20, 16, 32);
        ctx.fillStyle = '#FF4D6D';
        ctx.fillRect(10, 25, 16, 7);
        ctx.fillRect(10, 39, 16, 7);
        ctx.fillStyle = '#FFD93D';
        ctx.fillRect(10, 20, 16, 4);
        ctx.fillRect(10, 48, 16, 4);
        // Specular stripe
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(13, 20, 3, 32);
        // Nosecone
        ctx.fillStyle = '#FF3864';
        ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(28, 22); ctx.lineTo(8, 22); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFD93D';
        ctx.beginPath(); ctx.moveTo(18, 2); ctx.lineTo(21, 14); ctx.lineTo(15, 14); ctx.closePath(); ctx.fill();
        if (tex.refresh) tex.refresh();
      }
    }
    if (!scene.textures.exists('wpn_plasma')) {
      var pt = scene.textures.createCanvas('wpn_plasma', 72, 72);
      var pc = pt.context || (pt.canvas && pt.canvas.getContext('2d'));
      if (pc) {
        var g = pc.createRadialGradient(36, 36, 4, 36, 36, 35);
        g.addColorStop(0, '#FFFFFF');
        g.addColorStop(0.35, '#C8FF55');
        g.addColorStop(0.7, '#22E67A');
        g.addColorStop(1, 'rgba(34,230,122,0)');
        pc.fillStyle = g;
        pc.fillRect(0, 0, 72, 72);
        if (pt.refresh) pt.refresh();
      }
    }
  }

  function createSystem(scene, hooks) {
    ensureWeaponTextures(scene);
    hooks = hooks || {};
    var gfx = scene.add.graphics().setDepth(35);
    var batGfx = gfx; // Share one Graphics object to save a WebGL batch flush every frame!
    var wkey = 'weapons';   // the weapon pictures of the current era
    function setEra(era) {
      wkey = GB.Look.aged(scene, 'weapons', era, 64);
      [cannonL, cannonR, lanceL, lanceR, boltSp].forEach(function (s) { if (s) s.setTexture(wkey, s.frame.name); });
    }
    function hasWpnFrame(name) { try { return hasTex(scene, 'weapons') && scene.textures.get('weapons').has(name); } catch (e) { return false; } }
    var cannonL = hasWpnFrame('cannon-left') ? scene.add.image(0, 0, wkey, 'cannon-left').setDisplaySize(54, 60).setDepth(36).setVisible(false) : null;
    var cannonR = hasWpnFrame('cannon-right') ? scene.add.image(0, 0, wkey, 'cannon-right').setDisplaySize(54, 60).setDepth(36).setVisible(false) : null;
    var lanceL = hasWpnFrame('lance') ? scene.add.image(0, 0, wkey, 'lance').setDisplaySize(44, 52).setDepth(36).setVisible(false) : null;
    var lanceR = hasWpnFrame('lance') ? scene.add.image(0, 0, wkey, 'lance').setDisplaySize(44, 52).setDepth(36).setVisible(false) : null;
    var boltSp = hasWpnFrame('bolt') ? scene.add.image(0, 0, wkey, 'bolt').setDisplaySize(64, 72).setDepth(36).setVisible(false) : null;
    var boltFlashTimer = 0;
    var shells = [];
    var SHELL_FRAMES = ['shell-peony', 'shell-willow', 'shell-ring', 'shell-crackle', 'shell-comet'];

    var active = {};     // id -> remaining seconds
    var overcharged = false;
    var overchargedIds = {};
    var fusion = null;   // { id, name, color, shell, timer }
    var frenzyTimer = 0;

    var rockets = [];    // { x, y, vx, vy, sprite, life, color, powered, chainLightning, age }
    var embers = [];     // Secondary sparks that fly from rocket bursts and break more bricks!
    var tornadoes = [];  // { x, y, vx, vy, r, life, maxLife, phase, powered }
    var debris = [];     // Bricks torn loose by wind tornado flying into other bricks
    var waves = [];      // { y, vy, life, maxLife, powered, hitSet }
    var plasmas = [];    // Standalone plasma suns fired by nuclear weapon
    var geysers = [];    // { x, w, h, maxH, state, timer, maxTimer, powered }
    var bolts = [];      // { points: [[x,y],...], life, maxLife, color }

    var timers = { rockets: 0, solar: 0, link: 0, geo: 0, wind: 0, hydro: 0, nuclear: 0 };
    var time = 0, ONCE = 99;   // one big strike per catch; only rockets and lances keep firing
    var WIDE = GEO.LAND ? 1.5 : 1;   // bricks are twice as wide there, so blasts have to be too

    function fw() { return hooks.getFireworks ? hooks.getFireworks() : null; }
    function bricks() { return hooks.getBricks ? hooks.getBricks() : []; }
    function bat() { return hooks.getBatRect ? hooks.getBatRect() : { x: GEO.CX, y: GEO.BAT_Y, w: GEO.BAT_W, h: GEO.BAT_H }; }
    function bossTarget() { return hooks.getBossHitbox ? hooks.getBossHitbox() : null; }
    function hitBrick(b, dmg, shell, col) {
      if (hooks.hitBrick) hooks.hitBrick(b, dmg, { force: true, ignoreCurtail: true, shell: shell, color: col });
    }
    function hitBoss(dmg, x, y) {
      if (hooks.damageBoss) return hooks.damageBoss(dmg, x, y);
      return false;
    }
    function hitChallenge(x, y, r) {
      if (hooks.hitChallenge) hooks.hitChallenge(x, y, r);
    }
    function audio(ev) { if (hooks.playAudio) hooks.playAudio(ev); }
    function callout(txt, col) { if (hooks.callout) hooks.callout(txt, col); }
    function shake(amt, ms) { if (hooks.shake) hooks.shake(amt, ms); }

    function nearestTarget(x, y) {
      var bs = bricks();
      var best = null, bestD = 1e9;
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i];
        if (!b.alive) continue;
        var d = Math.hypot(b.x - x, b.y - y);
        if (d < bestD) { bestD = d; best = { x: b.x, y: b.y, kind: 'brick', ref: b }; }
      }
      var bt = bossTarget();
      if (bt) {
        var bd = Math.hypot(bt.x - x, bt.y - y) * 0.72;
        if (bd < bestD) best = { x: bt.weakX || bt.x, y: bt.weakY || bt.y, kind: 'boss', ref: bt };
      }
      return best;
    }

    function checkFusion(newId) {
      var ids = Object.keys(active).filter(function (k) { return active[k] > 0; });
      if (ids.length < 2) return;
      for (var i = 0; i < ids.length; i++) {
        if (ids[i] === newId) continue;
        var pair = [newId, ids[i]].sort().join('+');
        var def = GB.FUSIONS && GB.FUSIONS[pair];
        if (!def) {
          def = { id: 'overdrive_' + pair.replace('+', '_'), name: 'OVERDRIVE FUSION', color: '#FF5EC4', shell: 'finale', desc: 'SUPER COMBO' };
        }
        if (!fusion || fusion.id !== def.id) {
          fusion = { id: def.id, name: def.name, color: def.color, shell: def.shell, timer: 6.5 };
          callout(def.name + '!', def.color);
          audio('fusion');
          shake(0.015, 220);
          var f = fw();
          var br = bat();
          if (f) f.burst(br.x, br.y - 40, { type: 'finale', scale: 1.35, color: parseInt(def.color.slice(1), 16) });
        } else {
          fusion.timer = Math.max(fusion.timer, 5.5);
        }
        return;
      }
    }

    function rocketSprite(x, y, powered) {
      var frame = (powered && hasWpnFrame('rocket-big')) ? 'rocket-big' : (hasWpnFrame('rocket') ? 'rocket' : null);
      var sp = frame ? scene.add.image(x, y, wkey, frame) : scene.add.image(x, y, 'wpn_rocket');
      if (frame) { sp.setDisplaySize(powered ? 112 : 92, powered ? 128 : 104); sp._atlasTilted = true; }
      else { sp.setDisplaySize(34, 68); sp._atlasTilted = false; }
      sp.setDepth(36);
      return sp;
    }

    function launchRocketSalvo(powered) {
      var br = bat();
      var count = powered ? 5 : 4;
      var offsets = count === 5 ? [-120, -60, 0, 60, 120] : [-108, -36, 36, 108];
      var cols = [0xff4d6d, 0xffd93d, 0x38e8ff, 0xff5ec4];
      var isThunder = fusion && fusion.id === 'thunder_barrage';
      var isSupernova = fusion && fusion.id === 'supernova_finale';
      audio('rocketLaunch');
      // V9: brief rising painted firework shell mortar orb from bat center
      var sf = SHELL_FRAMES[Math.floor(Math.random() * SHELL_FRAMES.length)];
      if (shells.length < 4 && hasWpnFrame(sf)) {
        var ssp = scene.add.image(br.x, br.y - 36, wkey, sf).setDisplaySize(70, 78).setDepth(36);
        shells.push({ x: br.x, y: br.y - 36, vx: rand(-60, 60), vy: -640, life: 0.42, sprite: ssp, shell: sf.replace('shell-', ''), color: cols[Math.floor(Math.random() * cols.length)] });
      }
      for (var i = 0; i < count; i++) {
        if (rockets.length >= 20) break;
        var rx = clamp(br.x + offsets[i], GEO.FX0 + 24, GEO.FX1 - 24);
        var ry = br.y - 34;
        var sp = rocketSprite(rx, ry, powered);
        var col = isThunder ? 0x7ce8ff : (isSupernova ? 0xa3ff33 : cols[i % cols.length]);
        rockets.push({
          x: rx, y: ry,
          vx: offsets[i] * 2.2 + rand(-35, 35),
          vy: -760 - rand(0, 140),
          sprite: sp, life: 2.2, color: col,
          powered: !!powered,
          chainLightning: isThunder,
          supernova: isSupernova,
          age: 0
        });
        var f = fw();
        if (f) f.trail(rx, ry + 26, rand(-80, 80), 190, 0xffd93d, 0.95);
      }
      shake(0.005, 80);
    }

    function explodeRocket(rk) {
      var f = fw();
      var splashR = (rk.powered ? 170 : 130) * WIDE;
      var shellType = rk.supernova ? 'finale' : (rk.chainLightning ? 'crackle' : 'comet');
      if (f) f.burst(rk.x, rk.y, { type: shellType, color: rk.color, scale: rk.powered ? 1.5 : 1.2 });
      audio('fireworkBoom');
      shake(rk.powered ? 0.011 : 0.007, 110);
      hitChallenge(rk.x, rk.y, splashR);

      // Splash damage to nearby bricks (capped so fireworks feel huge without ending walls in 2s!)
      var bs = bricks().slice(), hits = 0, maxHits = rk.powered ? 6 : 5;
      for (var i = 0; i < bs.length && hits < maxHits; i++) {
        var b = bs[i];
        if (!b.alive) continue;
        if (Math.hypot(b.x - rk.x, b.y - rk.y) <= splashR) {
          hitBrick(b, rk.powered ? 2 : 1, shellType, rk.color);
          hits++;
        }
      }
      var bt = bossTarget();
      if (bt && Math.hypot(bt.x - rk.x, bt.y - rk.y) <= Math.max(bt.w, bt.h) * 0.58 + splashR * 0.4) {
        hitBoss(rk.powered ? 2.2 : 1.5, rk.x, rk.y);
      }
      if (rk.chainLightning) fireChainFrom(rk.x, rk.y, 2, false);

      var sparkCount = rk.powered ? 3 : 2;
      for (var s = 0; s < sparkCount; s++) {
        if (embers.length >= 10) break;
        var ang = rand(0, Math.PI * 2);
        var spd = rand(420, 620);
        embers.push({
          x: rk.x, y: rk.y,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          life: 0.36, color: s % 2 === 0 ? 0xffd93d : rk.color
        });
      }
    }

    function launchTornado(powered) {
      var br = bat();
      audio('windCyclone');
      var tx = clamp(br.x, GEO.FX0 + 210, GEO.FX1 - 210);
      var tsp = hasWpnFrame('tornado') ? scene.add.image(tx, br.y - 60, wkey, 'tornado').setDisplaySize((powered ? 290 : 240) * WIDE, (powered ? 320 : 268) * WIDE).setDepth(36) : null;
      tornadoes.push({
        x: tx, y: br.y - 60, vx: (Math.random() < 0.5 ? 1 : -1) * 190, vy: -1020,
        r: (powered ? 165 : 138) * WIDE, sprite: tsp, hitSet: new Set(),
        life: 2.2, maxLife: 2.2, phase: 0, powered: !!powered
      });
      if (hooks.clearEnemies) hooks.clearEnemies('smog');
    }

    function launchHydroWave(powered) {
      audio('hydroWave');
      var wSprites = [];
      if (hasWpnFrame('wave')) {
        for (var wx = GEO.FX0 + 174; wx < GEO.FX1; wx += 330) {
          wSprites.push(scene.add.image(wx, GEO.BAT_Y - 16, wkey, 'wave').setDisplaySize(350, 200).setDepth(36).setAlpha(0.95));
        }
      }
      waves.push({
        y: GEO.BAT_Y - 12,
        vy: powered ? -1600 : -1440,
        life: 1.6, maxLife: 1.6,
        powered: !!powered,
        sprites: wSprites,
        hitSet: new Set()
      });
      if (hooks.clearEnemies) hooks.clearEnemies('slick');
      if (hooks.liftBalls) hooks.liftBalls();
      shake(0.008, 120);
    }

    function launchNuclearPlasma(powered) {
      var br = bat();
      audio('nuclearPulse');
      if (hooks.clearEnemies) hooks.clearEnemies('train');
      if (hooks.boostBallsNuclear) hooks.boostBallsNuclear(powered);
      var px = clamp(br.x, GEO.FX0 + 60, GEO.FX1 - 60);
      var sp = hasWpnFrame('plasma') ? scene.add.image(px, br.y - 52, wkey, 'plasma').setDepth(36) : scene.add.image(px, br.y - 52, 'wpn_plasma').setDepth(36);
      sp.setDisplaySize((powered ? 210 : 172) * WIDE, (powered ? 226 : 186) * WIDE);
      plasmas.push({
        x: px, y: br.y - 52, vx: rand(-50, 50), vy: -1380, r: (powered ? 90 : 74) * WIDE,
        sprite: sp, hitSet: new Set(), life: 1.9, powered: !!powered, pulseCd: 0
      });
      shake(0.01, 140);
    }

    function launchGeoEruptions(powered) {
      audio('geoErupt');
      var br = bat();
      var cols = powered ? 3 : 2;
      var bs = bricks().filter(function (b) { return b.alive; });
      for (var i = 0; i < cols; i++) {
        var gx;
        if (i === 0) gx = br.x;
        else if (bs.length) gx = bs[Math.floor((i / cols) * bs.length)].x;
        else gx = GEO.FX0 + 180 + (i * (GEO.FX1 - GEO.FX0 - 360) / Math.max(1, cols - 1));
        gx = clamp(gx, GEO.FX0 + 60, GEO.FX1 - 60);
        var vsp = hasWpnFrame('vent') ? scene.add.image(gx, GEO.FY1 - 36, wkey, 'vent').setDisplaySize((powered ? 180 : 150) * WIDE, powered ? 170 : 140).setDepth(36) : null;
        geysers.push({
          x: gx, w: (powered ? 150 : 124) * WIDE, h: 0, maxH: GEO.FY1 - GEO.FY0 - 30,
          state: 'telegraph', timer: 0.22, maxTimer: 0.22,
          sprite: vsp,
          powered: !!powered, damaged: false
        });
      }
      if (hooks.armGeoVent) hooks.armGeoVent();
      shake(0.011, 180);
    }

    function fireChainFrom(startX, startY, jumps, powered) {
      audio('chainZap');
      var bs = bricks().filter(function (b) { return b.alive; });
      var visited = new Set();
      var cx = startX, cy = startY;
      var pts = [[cx, cy]];
      var f = fw();
      var maxJumps = jumps || (powered ? 5 : 4);
      var hitCount = 0;

      for (var j = 0; j < maxJumps; j++) {
        var best = null, bestD = 1e9;
        for (var i = 0; i < bs.length; i++) {
          var b = bs[i];
          if (!b.alive || visited.has(b)) continue;
          var d = Math.hypot(b.x - cx, b.y - cy);
          if (d < bestD && (j === 0 || d < 360)) { bestD = d; best = b; }
        }
        if (!best) break;
        visited.add(best);
        var mx = (cx + best.x) * 0.5 + rand(-28, 28);
        var my = (cy + best.y) * 0.5 + rand(-22, 22);
        pts.push([mx, my], [best.x, best.y]);
        cx = best.x; cy = best.y;
        hitBrick(best, powered ? 2 : 1, 'crackle', 0x7ce8ff);
        hitChallenge(best.x, best.y, 70);
        if (f) f.burst(best.x, best.y, { type: 'crackle', color: 0x7ce8ff, scale: 0.85 });
        hitCount++;
      }

      var bt = bossTarget();
      if (bt) {
        var tx = bt.weakX || bt.x, ty = bt.weakY || bt.y;
        pts.push([(cx + tx) * 0.5 + rand(-30, 30), (cy + ty) * 0.5], [tx, ty]);
        hitBoss(powered ? 2.4 : 1.6, tx, ty);
        if (f) f.burst(tx, ty, { type: 'crackle', color: 0x7ce8ff, scale: 1.15 });
        hitCount++;
      }

      if (pts.length >= 2) {
        bolts.push({ points: pts, life: 0.32, maxLife: 0.32, color: powered ? 0xe0b0ff : 0x7ce8ff });
        if (boltSp) { boltSp.setPosition(pts[pts.length - 1][0], pts[pts.length - 1][1]).setVisible(true).setAlpha(1); boltFlashTimer = 0.28; }
      }
      if (hitCount > 0) shake(0.007, 90);
    }

    function launchLinkLightning(powered) {
      var br = bat();
      if (hooks.clearEnemies) hooks.clearEnemies('chain');
      if (hooks.splitBalls) hooks.splitBalls();
      fireChainFrom(br.x - 64, br.y - 24, powered ? 9 : 7, powered);
    }

    function fireSolarTick(powered) {
      var br = bat();
      var xs = powered ? [br.x - 92, br.x, br.x + 92] : [br.x - 72, br.x + 72];
      var bs = bricks();
      var bt = bossTarget();
      var f = fw();
      var isPrism = fusion && fusion.id === 'prism_storm';

      for (var i = 0; i < xs.length; i++) {
        var lx = xs[i];
        var lowest = null;
        for (var j = 0; j < bs.length; j++) {
          var b = bs[j];
          if (!b.alive) continue;
          if (Math.abs(lx - b.x) <= b.w * 0.62) {
            if (!lowest || b.y > lowest.y) lowest = b;
          }
        }
        if (lowest) {
          hitBrick(lowest, powered ? 2 : 1, 'willow', 0xffd93d);
          if (f) f.burst(lowest.x, lowest.y, { type: 'willow', color: 0xffd93d, scale: 0.72 });
          if (isPrism) fireChainFrom(lowest.x, lowest.y, 3, false);
        }
        if (bt && Math.abs(lx - bt.x) <= bt.w * 0.5) {
          hitBoss(powered ? 1.8 : 1.0, lx, bt.y + bt.h * 0.2);
          if (f) f.burst(lx, bt.y + bt.h * 0.2, { type: 'willow', color: 0xffd93d, scale: 0.75 });
        }
        hitChallenge(lx, 700, 64);
      }
      audio('solarBeam');
    }

    function activate(id, opts) {
      opts = opts || {};
      if (id === 'battery') {
        overcharged = true;
        callout('OVERCHARGE READY!', '#FFE066');
        // If any weapon is already running, immediately overcharge it!
        Object.keys(active).forEach(function (k) { if (active[k] > 0) overchargedIds[k] = true; });
        var f = fw(), br = bat();
        if (f) f.burst(br.x, br.y - 20, { type: 'ring', color: 0xffe066, scale: 1.3 });
        return;
      }
      if (GB.WEAPON_IDS.indexOf(id) < 0) return;

      var powered = !!opts.powered || overcharged;
      if (overcharged && !opts.keepOvercharge) {
        overcharged = false;
        callout('SUPERCHARGED ' + id.toUpperCase() + '!', '#FFE066');
      }
      if (powered) overchargedIds[id] = true;

      var durations = { rockets: 4.8, solar: 4.4, wind: 4.2, hydro: 4.0, nuclear: 4.8, geo: 4.2, link: 4.2 };
      var maxW = (GB.CONFIG && GB.CONFIG.maxActiveWeapons) || 2;
      var curKeys = Object.keys(active).filter(function (k) { return active[k] > 0 && k !== id; });
      while (curKeys.length >= maxW) {
        curKeys.sort(function (a, b) { return active[a] - active[b]; });
        var dropK = curKeys.shift();
        delete active[dropK];
        delete overchargedIds[dropK];
      }
      active[id] = Math.max(active[id] || 0, (durations[id] || 4.4) + (powered ? 1.2 : 0));
      checkFusion(id);

      // Immediate signature burst on activation (also guarantees check A4!)
      if (id === 'rockets') { launchRocketSalvo(powered); timers.rockets = powered ? 1.3 : 1.7; }
      else if (id === 'solar') { fireSolarTick(powered); timers.solar = powered ? 0.5 : 0.62; }
      else if (id === 'wind') { launchTornado(powered); timers.wind = ONCE; }
      else if (id === 'hydro') { launchHydroWave(powered); timers.hydro = ONCE; }
      else if (id === 'nuclear') { launchNuclearPlasma(powered); timers.nuclear = ONCE; }
      else if (id === 'geo') { launchGeoEruptions(powered); timers.geo = ONCE; }
      else if (id === 'link') { launchLinkLightning(powered); timers.link = ONCE; }
    }

    function startFrenzy(sec) {
      frenzyTimer = Math.max(frenzyTimer, sec || (GB.CONFIG.frenzySec || 4.5));
      callout('FRENZY - SOLAR SALVO!', '#FF5EC4');
      audio('frenzy');
      ['rockets', 'solar'].forEach(function (id) {
        activate(id, { powered: false, keepOvercharge: true });
      });
    }

    function updateRockets(dt) {
      var f = fw(), bs = bricks(), bt = bossTarget();
      for (var i = rockets.length - 1; i >= 0; i--) {
        var rk = rockets[i];
        if (!rk) continue;
        rk.age += dt;
        rk.life -= dt;
        var tgt = nearestTarget(rk.x, rk.y);
        if (tgt && rk.age > 0.08) {
          var dx = tgt.x - rk.x, dy = tgt.y - rk.y;
          var dist = Math.hypot(dx, dy) || 1;
          var desiredVx = (dx / dist) * 1020;
          var desiredVy = (dy / dist) * 1020;
          rk.vx += (desiredVx - rk.vx) * Math.min(1, dt * 6.5);
          rk.vy += (desiredVy - rk.vy) * Math.min(1, dt * 6.5);
        } else {
          rk.vy = Math.max(-1150, rk.vy - 420 * dt);
        }
        rk.x += rk.vx * dt;
        rk.y += rk.vy * dt;
        if (rk.sprite) {
          rk.sprite.setPosition(rk.x, rk.y);
          rk.sprite.setRotation(Math.atan2(rk.vy, rk.vx) + Math.PI / 2 - (rk.sprite._atlasTilted ? 0.58 : 0));
        }
        if (f) f.trail(rk.x - rk.vx * 0.02, rk.y - rk.vy * 0.02, -rk.vx * 0.25, -rk.vy * 0.25, rk.color, 0.85);

        var boom = rk.life <= 0 || rk.y < GEO.FY0 + 18 || rk.x < GEO.FX0 + 10 || rk.x > GEO.FX1 - 10;
        if (!boom) {
          for (var j = 0; j < bs.length; j++) {
            var b = bs[j];
            if (b.alive && Math.abs(rk.x - b.x) < b.w * 0.56 && Math.abs(rk.y - b.y) < b.h * 0.65) { boom = true; break; }
          }
        }
        if (!boom && bt && Math.abs(rk.x - bt.x) < bt.w * 0.45 && Math.abs(rk.y - bt.y) < bt.h * 0.45) boom = true;
        if (boom) {
          explodeRocket(rk);
          try { if (rk.sprite) rk.sprite.destroy(); } catch (e) {}
          rockets.splice(i, 1);
        }
      }

      // Secondary flying sparks that break more bricks!
      for (var ei = embers.length - 1; ei >= 0; ei--) {
        var em = embers[ei];
        if (!em) continue;
        em.life -= dt;
        em.vy += 320 * dt;
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        if (f) f.trail(em.x, em.y, 0, 0, em.color, 0.5);
        var hit = false;
        for (var k = 0; k < bs.length; k++) {
          var bk = bs[k];
          if (bk.alive && Math.abs(em.x - bk.x) < bk.w * 0.52 && Math.abs(em.y - bk.y) < bk.h * 0.58) {
            hitBrick(bk, 1, 'peony', em.color);
            hit = true; break;
          }
        }
        if (hit || em.life <= 0 || em.x < GEO.FX0 || em.x > GEO.FX1 || em.y < GEO.FY0 || em.y > GEO.FY1) {
          embers.splice(ei, 1);
        }
      }
    }

    function updateTornadoes(dt) {
      var f = fw(), bs = bricks(), bt = bossTarget();
      for (var i = tornadoes.length - 1; i >= 0; i--) {
        var tn = tornadoes[i];
        if (!tn) continue;
        tn.life -= dt;
        tn.phase += dt * 14;
        tn.x += (tn.vx + Math.sin(tn.phase * 0.5) * 260) * dt;
        tn.y += tn.vy * dt;
        if (tn.x < GEO.FX0 + tn.r) { tn.x = GEO.FX0 + tn.r; tn.vx = Math.abs(tn.vx); }
        if (tn.x > GEO.FX1 - tn.r) { tn.x = GEO.FX1 - tn.r; tn.vx = -Math.abs(tn.vx); }
        if (tn.y < GEO.WALL_Y + 90) tn.vy = Math.abs(tn.vy) * 0.35;
        if (f && Math.random() < 0.7) f.trail(tn.x + rand(-tn.r * 0.7, tn.r * 0.7), tn.y + rand(-60, 60), rand(-180, 180), -140, 0x52ffb8, 0.7);
        hitChallenge(tn.x, tn.y, tn.r);

        for (var j = 0; j < bs.length; j++) {
          var b = bs[j];
          if (!b.alive || (tn.hitSet && tn.hitSet.has(b))) continue;
          if (Math.hypot(b.x - tn.x, b.y - tn.y) < tn.r + 24) {
            if (tn.hitSet) tn.hitSet.add(b);
            var bx = b.x, by = b.y;
            hitBrick(b, tn.powered ? 2 : 1, 'glitter', 0x52ffb8);
            if (debris.length < 8) {
              debris.push({ x: bx, y: by, vx: rand(-480, 480), vy: rand(-560, -180), life: 0.55, color: 0x52ffb8 });
            }
          }
        }
        if (bt && Math.hypot(bt.x - tn.x, bt.y - tn.y) < tn.r + bt.w * 0.35) {
          hitBoss(dt * (tn.powered ? 3.5 : 2.5), tn.x, tn.y);
        }
        if (tn.sprite) {
          tn.sprite.setPosition(tn.x, tn.y);
          tn.sprite.setRotation(Math.sin(tn.phase * 0.7) * 0.16);
          tn.sprite.setAlpha(Math.min(1, tn.life * 2));
        }
        if (tn.life <= 0) { try { if (tn.sprite) tn.sprite.destroy(); } catch (e) {} tornadoes.splice(i, 1); }
      }
      // Torn brick debris smashing into other bricks
      for (var di = debris.length - 1; di >= 0; di--) {
        var db = debris[di];
        if (!db) continue;
        db.life -= dt;
        db.x += db.vx * dt; db.y += db.vy * dt;
        if (f) f.trail(db.x, db.y, 0, 0, 0x52ffb8, 0.55);
        for (var k = 0; k < bs.length; k++) {
          var bk = bs[k];
          if (bk.alive && Math.abs(db.x - bk.x) < bk.w * 0.55 && Math.abs(db.y - bk.y) < bk.h * 0.6) {
            hitBrick(bk, 2, 'glitter', 0x52ffb8);
            db.life = 0; break;
          }
        }
        if (db.life <= 0 || db.y < GEO.FY0 || db.x < GEO.FX0 || db.x > GEO.FX1) debris.splice(di, 1);
      }
    }

    function updateWaves(dt) {
      var f = fw(), bs = bricks(), bt = bossTarget();
      for (var i = waves.length - 1; i >= 0; i--) {
        var w = waves[i];
        if (!w) continue;
        w.life -= dt;
        w.y += w.vy * dt;
        if (f && Math.random() < 0.85) f.trail(rand(GEO.FX0 + 40, GEO.FX1 - 40), w.y, rand(-60, 60), 120, 0x38e8ff, 0.85);
        hitChallenge(GEO.CX, w.y, 460 * GEO.SX);
        if (w.sprites) {
          for (var ws = 0; ws < w.sprites.length; ws++) w.sprites[ws].setPosition(GEO.FX0 + 174 + ws * 330 + Math.sin(time * 8 + ws) * 18, w.y - 6);
        }
        for (var j = 0; j < bs.length; j++) {
          var b = bs[j];
          if (!b.alive || w.hitSet.has(b)) continue;
          if (Math.abs(b.y - w.y) < 42) {
            w.hitSet.add(b);
            hitBrick(b, w.powered ? 2 : 1, 'glitter', 0x38e8ff);
          }
        }
        if (bt && Math.abs(bt.y - w.y) < bt.h * 0.45 && !w.hitBoss) {
          w.hitBoss = true;
          hitBoss(w.powered ? 3.2 : 2.2, bt.x, w.y);
          if (f) f.burst(bt.x, w.y, { type: 'glitter', color: 0x38e8ff, scale: 1.4 });
        }
        if (w.y < GEO.FY0 + 20 || w.life <= 0) {
          if (w.sprites) w.sprites.forEach(function (sp) { try { sp.destroy(); } catch (e) {} });
          waves.splice(i, 1);
        }
      }
    }

    function updatePlasmas(dt) {
      var f = fw(), bs = bricks(), bt = bossTarget();
      for (var i = plasmas.length - 1; i >= 0; i--) {
        var pl = plasmas[i];
        if (!pl) continue;
        pl.life -= dt;
        pl.pulseCd -= dt;
        pl.x += pl.vx * dt;
        pl.y += pl.vy * dt;
        if (pl.x < GEO.FX0 + pl.r) { pl.x = GEO.FX0 + pl.r; pl.vx = Math.abs(pl.vx); }
        if (pl.x > GEO.FX1 - pl.r) { pl.x = GEO.FX1 - pl.r; pl.vx = -Math.abs(pl.vx); }
        if (pl.y < GEO.FY0 + pl.r) { pl.y = GEO.FY0 + pl.r; pl.vy = Math.abs(pl.vy); }
        if (pl.sprite) {
          pl.sprite.setPosition(pl.x, pl.y);
          pl.sprite.setRotation(time * 4);
        }
        if (f) f.trail(pl.x, pl.y, -pl.vx * 0.2, -pl.vy * 0.2, 0xa3ff33, 1.0);
        hitChallenge(pl.x, pl.y, pl.r + 35);

        var shocked = false;
        for (var j = 0; j < bs.length; j++) {
          var b = bs[j];
          if (!b.alive || (pl.hitSet && pl.hitSet.has(b))) continue;
          if (Math.hypot(b.x - pl.x, b.y - pl.y) < pl.r + 36) {
            if (pl.hitSet) pl.hitSet.add(b);
            hitBrick(b, pl.powered ? 3 : 2, 'ring', 0xa3ff33);
            shocked = true;
          }
        }
        if (shocked && pl.pulseCd <= 0) {
          pl.pulseCd = 0.34;
          var shockR = (pl.powered ? 200 : 165) * WIDE;
          if (f) f.burst(pl.x, pl.y, { type: 'ring', color: 0xa3ff33, scale: 1.35 });
          for (var k = 0; k < bs.length; k++) {
            var b2 = bs[k];
            if (b2.alive && !(pl.hitSet && pl.hitSet.has(b2)) && Math.hypot(b2.x - pl.x, b2.y - pl.y) <= shockR) {
              if (pl.hitSet) pl.hitSet.add(b2);
              hitBrick(b2, 1, 'ring', 0xa3ff33);
            }
          }
        }
        if (bt && Math.hypot(bt.x - pl.x, bt.y - pl.y) < pl.r + bt.w * 0.38 && pl.pulseCd <= 0) {
          pl.pulseCd = 0.45;
          hitBoss(pl.powered ? 2.6 : 1.8, pl.x, pl.y);
          if (f) f.burst(pl.x, pl.y, { type: 'ring', color: 0xa3ff33, scale: 1.5 });
        }
        if (pl.life <= 0 || pl.y > GEO.FY1) {
          try { if (pl.sprite) pl.sprite.destroy(); } catch (e) {}
          plasmas.splice(i, 1);
        }
      }
    }

    function updateGeysers(dt) {
      var f = fw(), bs = bricks(), bt = bossTarget();
      for (var i = geysers.length - 1; i >= 0; i--) {
        var g = geysers[i];
        g.timer -= dt;
        if (g.state === 'telegraph') {
          if (g.timer <= 0) {
            g.state = 'erupt';
            g.timer = 0.72; g.maxTimer = 0.72;
            if (f) f.burst(g.x, GEO.FY1 - 40, { type: 'palm', color: 0xff6b2b, scale: g.powered ? 1.5 : 1.15 });
          }
        } else {
          g.h = Math.min(g.maxH, g.h + 3600 * dt);
          if (!g.damaged && g.h > g.maxH * 0.45) {
            g.damaged = true;
            for (var j = 0; j < bs.length; j++) {
              var b = bs[j];
              if (b.alive && Math.abs(b.x - g.x) <= g.w * 0.72) {
                hitBrick(b, g.powered ? 2 : 1, 'palm', 0xff6b2b);
              }
            }
            if (bt && Math.abs(bt.x - g.x) <= bt.w * 0.45 + g.w * 0.4) {
              hitBoss(g.powered ? 2.4 : 1.6, g.x, bt.y);
            }
            hitChallenge(g.x, 760, g.w);
            if (fusion && fusion.id === 'volcano_sky') launchRocketSalvo(false);
          }
          if (f && Math.random() < 0.55) f.trail(g.x + rand(-g.w * 0.35, g.w * 0.35), GEO.FY1 - rand(40, g.h), rand(-60, 60), -340, 0xff7b29, 0.9);
          if (g.timer <= 0) { try { if (g.sprite) g.sprite.destroy(); } catch (e) {} geysers.splice(i, 1); }
        }
      }
    }

    function drawAll() {
      var ids = Object.keys(active).filter(function (k) { return active[k] > 0; });
      var hasAnything = ids.length > 0 || overcharged || frenzyTimer > 0 || tornadoes.length > 0 || debris.length > 0 || waves.length > 0 || geysers.length > 0 || bolts.length > 0 || embers.length > 0;
      if (!hasAnything) {
        if (gfx.visible) gfx.clear().setVisible(false);
        if (cannonL && cannonL.visible) cannonL.setVisible(false);
        if (cannonR && cannonR.visible) cannonR.setVisible(false);
        if (lanceL && lanceL.visible) lanceL.setVisible(false);
        if (lanceR && lanceR.visible) lanceR.setVisible(false);
        return;
      }
      gfx.clear().setVisible(true);
      var br = bat();

      // 1. Bat weapon hardware visual upgrades!
      if (overcharged || frenzyTimer > 0) {
        batGfx.lineStyle(5, frenzyTimer > 0 ? 0xff5ec4 : 0xffe066, 0.75 + 0.25 * Math.sin(time * 14));
        batGfx.strokeRect(br.x - br.w / 2 - 8, br.y - br.h / 2 - 8, br.w + 16, br.h + 16);
      }
      if (active.rockets > 0) {
        if (cannonL && cannonR) {
          cannonL.setPosition(br.x - br.w * 0.42, br.y - br.h * 0.5 - 16).setVisible(true);
          cannonR.setPosition(br.x + br.w * 0.42, br.y - br.h * 0.5 - 16).setVisible(true);
        } else {
          [-br.w * 0.36, br.w * 0.36].forEach(function (ox) {
            batGfx.fillStyle(0xff3864, 1);
            batGfx.fillRect(br.x + ox - 12, br.y - br.h / 2 - 22, 24, 24);
            batGfx.fillStyle(0xffd93d, 1);
            batGfx.fillTriangle(br.x + ox - 12, br.y - br.h / 2 - 22, br.x + ox + 12, br.y - br.h / 2 - 22, br.x + ox, br.y - br.h / 2 - 38);
          });
        }
      } else {
        if (cannonL && cannonL.visible) cannonL.setVisible(false);
        if (cannonR && cannonR.visible) cannonR.setVisible(false);
      }
      if (active.solar > 0) {
        var sx = overchargedIds.solar ? [-92, 0, 92] : [-72, 72];
        if (lanceL && lanceR) {
          lanceL.setPosition(br.x - 72, br.y - br.h * 0.5 - 16).setVisible(true);
          lanceR.setPosition(br.x + 72, br.y - br.h * 0.5 - 16).setVisible(true);
        }
        sx.forEach(function (ox) {
          var lx = br.x + ox;
          if (!lanceL) { batGfx.fillStyle(0xffd93d, 1); batGfx.fillRect(lx - 11, br.y - br.h / 2 - 19, 22, 22); }
          // Twin blazing solar lances!
          gfx.lineStyle(52 + 10 * Math.sin(time * 30), 0xff9f1c, 0.32);
          gfx.lineBetween(lx, br.y - 24, lx, GEO.FY0 + 20);
          gfx.lineStyle(26, 0xffd93d, 0.85);
          gfx.lineBetween(lx, br.y - 24, lx, GEO.FY0 + 20);
          gfx.lineStyle(11, 0xffffff, 0.98);
          gfx.lineBetween(lx, br.y - 24, lx, GEO.FY0 + 20);
        });
      } else {
        if (lanceL && lanceL.visible) lanceL.setVisible(false);
        if (lanceR && lanceR.visible) lanceR.setVisible(false);
      }
      if (active.link > 0) {
        [-br.w * 0.44, br.w * 0.44].forEach(function (ox) {
          batGfx.lineStyle(4, 0x7ce8ff, 0.95);
          batGfx.strokeRect(br.x + ox - 10, br.y - br.h / 2 - 24, 20, 20);
          batGfx.fillStyle(0xffffff, 1);
          batGfx.fillRect(br.x + ox - 4, br.y - br.h / 2 - 18, 8, 8);
        });
      }
      if (active.wind > 0) {
        batGfx.lineStyle(4, 0x52ffb8, 0.85);
        batGfx.strokeRect(br.x - br.w * 0.3, br.y - br.h / 2 - 10, br.w * 0.6, 10);
      }
      if (active.hydro > 0) {
        batGfx.fillStyle(0x38e8ff, 0.4);
        batGfx.fillRect(br.x - br.w / 2 - 10, br.y - br.h / 2 - 4, br.w + 20, br.h + 8);
      }
      if (active.geo > 0) {
        batGfx.fillStyle(0xff6b2b, 0.95);
        batGfx.fillRect(br.x - 28, br.y - br.h / 2 - 10, 56, 10);
      }
      if (active.nuclear > 0) {
        batGfx.fillStyle(0xa3ff33, 0.9);
        batGfx.fillRect(br.x - 12, br.y - 12, 24, 24);
      }

      // 2. Tornadoes (skip heavy bars when painted tornado sprite is active)
      for (var t = 0; t < tornadoes.length; t++) {
        var tn = tornadoes[t];
        if (tn.sprite) continue;
        var al = Math.min(1, tn.life * 2);
        for (var ring = 0; ring < 5; ring++) {
          var ry = tn.y + 76 - ring * 34;
          var rw = (26 + ring * 20) * (tn.powered ? 1.2 : 1);
          var off = Math.sin(tn.phase + ring * 1.1) * 16;
          gfx.fillStyle(ring % 2 === 0 ? 0x52ffb8 : 0xe0fff4, al * 0.85);
          gfx.fillRect(tn.x + off - rw, ry - 5, rw * 2, 10);
        }
      }
      // Torn debris
      for (var d = 0; d < debris.length; d++) {
        gfx.fillStyle(0x52ffb8, 0.95);
        gfx.fillRect(debris[d].x - 16, debris[d].y - 10, 32, 20);
      }

      // 3. Hydro Tidal Waves (fast layered crest bars)
      for (var wi = 0; wi < waves.length; wi++) {
        var wv = waves[wi];
        gfx.fillStyle(0x00b4d8, 0.34);
        gfx.fillRect(GEO.FX0, wv.y - 16, GEO.FX1 - GEO.FX0, 58);
        gfx.fillStyle(0x38e8ff, 0.88);
        gfx.fillRect(GEO.FX0, wv.y - 12, GEO.FX1 - GEO.FX0, 14);
        gfx.fillStyle(0xffffff, 0.96);
        gfx.fillRect(GEO.FX0, wv.y - 14, GEO.FX1 - GEO.FX0, 5);
      }

      // 4. Geothermal Magma Geysers
      for (var gi = 0; gi < geysers.length; gi++) {
        var g = geysers[gi];
        if (g.state === 'telegraph') {
          gfx.fillStyle(0xff6b2b, 0.7);
          gfx.fillRect(g.x - g.w / 2, GEO.FY1 - 24, g.w, 24);
          gfx.lineStyle(4, 0xffe066, 0.9);
          gfx.lineBetween(g.x, GEO.FY1 - 24, g.x, GEO.WALL_Y);
        } else {
          var ga = Math.min(1, g.timer / (g.maxTimer * 0.6));
          gfx.fillStyle(0xff4d1c, 0.45 * ga);
          gfx.fillRect(g.x - g.w * 0.72, GEO.FY1 - g.h, g.w * 1.44, g.h);
          gfx.fillStyle(0xff9f1c, 0.85 * ga);
          gfx.fillRect(g.x - g.w * 0.42, GEO.FY1 - g.h, g.w * 0.84, g.h);
          gfx.fillStyle(0xfff3b0, 0.95 * ga);
          gfx.fillRect(g.x - g.w * 0.16, GEO.FY1 - g.h, g.w * 0.32, g.h);
        }
      }

      // 5. Chain Lightning Bolts
      for (var bi = bolts.length - 1; bi >= 0; bi--) {
        var bt = bolts[bi];
        var ba = Math.max(0, bt.life / bt.maxLife);
        gfx.lineStyle(34, bt.color, ba * 0.4);
        gfx.beginPath();
        for (var p = 0; p < bt.points.length; p++) {
          if (p === 0) gfx.moveTo(bt.points[p][0], bt.points[p][1]);
          else gfx.lineTo(bt.points[p][0], bt.points[p][1]);
        }
        gfx.strokePath();
        gfx.lineStyle(10, 0xffffff, ba);
        gfx.beginPath();
        for (var p2 = 0; p2 < bt.points.length; p2++) {
          if (p2 === 0) gfx.moveTo(bt.points[p2][0], bt.points[p2][1]);
          else gfx.lineTo(bt.points[p2][0], bt.points[p2][1]);
        }
        gfx.strokePath();
      }

      // 6. Flying rocket ember sparks (fast quads)
      for (var em = 0; em < embers.length; em++) {
        var ex = embers[em].x, ey = embers[em].y;
        gfx.fillStyle(embers[em].color, 0.95);
        gfx.fillRect(ex - 7, ey - 7, 14, 14);
        gfx.fillStyle(0xffffff, 1);
        gfx.fillRect(ex - 3, ey - 3, 6, 6);
      }
    }

    function update(dt) {
      if (!dt || dt <= 0) return;
      time += dt;
      if (frenzyTimer > 0) frenzyTimer = Math.max(0, frenzyTimer - dt);
      if (fusion) {
        fusion.timer -= dt;
        if (fusion.timer <= 0) fusion = null;
      }

      Object.keys(active).forEach(function (id) {
        active[id] -= dt;
        if (active[id] <= 0) {
          delete active[id];
          delete overchargedIds[id];
          return;
        }
        var pow = !!overchargedIds[id] || frenzyTimer > 0;
        timers[id] -= dt;
        if (timers[id] <= 0) {
          if (id === 'rockets') { launchRocketSalvo(pow); timers.rockets = pow ? 1.3 : 1.7; }
          else if (id === 'solar') { fireSolarTick(pow); timers.solar = pow ? 0.5 : 0.62; }
          else if (id === 'wind') { launchTornado(pow); timers.wind = ONCE; }
          else if (id === 'hydro') { launchHydroWave(pow); timers.hydro = ONCE; }
          else if (id === 'nuclear') { launchNuclearPlasma(pow); timers.nuclear = ONCE; }
          else if (id === 'geo') { launchGeoEruptions(pow); timers.geo = ONCE; }
          else if (id === 'link') { launchLinkLightning(pow); timers.link = ONCE; }
        }
      });

      if (boltFlashTimer > 0) {
        boltFlashTimer -= dt;
        if (boltSp) {
          if (boltFlashTimer <= 0) boltSp.setVisible(false);
          else boltSp.setAlpha(boltFlashTimer / 0.28);
        }
      }
      for (var si = shells.length - 1; si >= 0; si--) {
        var sh = shells[si];
        if (!sh) continue;
        sh.life -= dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 420 * dt;
        if (sh.sprite) { sh.sprite.setPosition(sh.x, sh.y); sh.sprite.setRotation(sh.sprite.rotation + dt * 5); }
        if (sh.life <= 0) {
          var fsh = fw();
          if (fsh) fsh.burst(sh.x, sh.y, { type: sh.shell || 'peony', color: sh.color, scale: 1.05 });
          try { if (sh.sprite) sh.sprite.destroy(); } catch (e) {}
          shells.splice(si, 1);
        }
      }

      for (var bi = bolts.length - 1; bi >= 0; bi--) {
        if (!bolts[bi]) continue;
        bolts[bi].life -= dt;
        if (bolts[bi].life <= 0) bolts.splice(bi, 1);
      }

      updateRockets(dt);
      updateTornadoes(dt);
      updateWaves(dt);
      updatePlasmas(dt);
      updateGeysers(dt);
      drawAll();
    }

    function clearProjectiles() {
      rockets.forEach(function (r) { try { if (r.sprite) r.sprite.destroy(); } catch (e) {} });
      plasmas.forEach(function (p) { try { if (p.sprite) p.sprite.destroy(); } catch (e) {} });
      tornadoes.forEach(function (t) { try { if (t.sprite) t.sprite.destroy(); } catch (e) {} });
      geysers.forEach(function (g) { try { if (g.sprite) g.sprite.destroy(); } catch (e) {} });
      waves.forEach(function (w) { if (w.sprites) w.sprites.forEach(function (sp) { try { sp.destroy(); } catch (e) {} }); });
      shells.forEach(function (sh) { try { if (sh.sprite) sh.sprite.destroy(); } catch (e) {} });
      if (cannonL) cannonL.setVisible(false);
      if (cannonR) cannonR.setVisible(false);
      if (lanceL) lanceL.setVisible(false);
      if (lanceR) lanceR.setVisible(false);
      if (boltSp) boltSp.setVisible(false);
      boltFlashTimer = 0;
      rockets.length = 0; embers.length = 0; tornadoes.length = 0; debris.length = 0;
      waves.length = 0; plasmas.length = 0; geysers.length = 0; bolts.length = 0; shells.length = 0;
      gfx.clear(); batGfx.clear();
    }

    function resetAll() {
      clearProjectiles();
      active = {}; overcharged = false; overchargedIds = {}; fusion = null; frenzyTimer = 0;
    }

    function destroy() {
      resetAll();
      try { if (cannonL) cannonL.destroy(); } catch (e) {}
      try { if (cannonR) cannonR.destroy(); } catch (e) {}
      try { if (lanceL) lanceL.destroy(); } catch (e) {}
      try { if (lanceR) lanceR.destroy(); } catch (e) {}
      try { if (boltSp) boltSp.destroy(); } catch (e) {}
      try { gfx.destroy(); } catch (e) {}
    }

    return {
      activate: activate,
      setEra: setEra,
      startFrenzy: startFrenzy,
      update: update,
      clearProjectiles: clearProjectiles,
      resetAll: resetAll,
      destroy: destroy,
      getActiveIds: function () { return Object.keys(active).filter(function (k) { return active[k] > 0; }); },
      getFusion: function () { return fusion ? fusion.name : null; },
      isOvercharged: function () { return overcharged; },
      isFrenzy: function () { return frenzyTimer > 0; },
      getRocketCount: function () { return rockets.length; }
    };
  }

  GB.Weapons = {
    createSystem: createSystem,
    ensureWeaponTextures: ensureWeaponTextures
  };
})();
