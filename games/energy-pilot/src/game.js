// Gridbreaker PlayScene, substep collision, 3-beat eras (wall -> challenge -> boss),
// 15s 1976-to-fever rip-open, juice, Phaser 4.3 bootstrap, and window.__GB_TEST__ hook.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CFG = GB.CONFIG, ERAS = GB.ERAS, ORDER = GB.ERA_ORDER, UI = GB.UI;
  var gameRef = null, lastState = null, pendingActions = [];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function isProd() { try { return !!(window.location && /[?&]prod=1(&|$)/.test(window.location.search || '')); } catch (e) { return false; } }
  function rankForCombo(c) {
    var ranks = GB.COMBO_RANKS || [], label = '';
    for (var i = 0; i < ranks.length; i++) if (c >= ranks[i].min) label = ranks[i].label;
    return label;
  }

  function defaultState() {
    return {
      scene: 'TitleScene', era: 'ny', eraIndex: 0, stageBeat: 'wall',
      share: 0, lives: CFG.lives, score: 0, combo: 0, bestCombo: 0, comboRank: '',
      grades: {}, balls: 0, drops: 0, dropIds: [], enemies: 0, enemyIds: [],
      calmMode: UI.calmDefault(), unlimitedLives: !!GB._unlimitedLives, muted: UI.audioMuted(),
      bricksRemaining: 0, fps: 0, activeEffects: [], batX: GEO.CX,
      boss: null, challenge: null, weapons: [], fusion: null, particles: 0,
      rippedOpen: false, musicPlaying: false, shaking: false,
      surge: 0, reserveId: null, highContrast: !!GB._highContrast, trailsOff: !!GB._trailsOff,
      blackoutMode: false, blackoutUnlocked: UI.blackoutUnlockedGet(), clearedEras: UI.clearedErasGet(),
      lastToast: null, guideOpen: false, postcardEra: null,
      volley: { mw: 0, mult: 1, hits: 0 }, demand: GB.DEMAND.ny, banked: 0, bestVolley: 0, lastPayout: 0, sweep: 0, cards: [], cardPick: null
    };
  }
  function activePlay() { var p = GB._playScene; try { return (p && p.scene && p.scene.isActive()) ? p : null; } catch (e) { return null; } }
  function patchLastState(fields) { if (lastState) lastState = Object.assign({}, lastState, fields); }
  function setLastState(fields) { lastState = Object.assign({}, lastState || defaultState(), fields); }
  function ensurePlay() { try { if (gameRef) { gameRef.scene.stop('TitleScene'); gameRef.scene.stop('EndScene'); gameRef.scene.start('PlayScene', { calmMode: GB._calmMode, unlimitedLives: !!GB._unlimitedLives, muted: UI.audioMuted() }); } } catch (e) {} }
  function queueOrRun(fn) { var p = activePlay(); if (p) { fn(p); return; } pendingActions.push(fn); ensurePlay(); }
  function applyHighContrast(flag) {
    GB._highContrast = !!flag; CFG.highContrast = !!flag; if (GB.Render && GB.Render.setHighContrast) GB.Render.setHighContrast(!!flag);
    patchLastState({ highContrast: !!flag }); var p = activePlay(); if (p) { p.highContrast = !!flag; p.getState(); }
  }
  function applyTrailsOff(flag) {
    GB._trailsOff = !!flag; CFG.trailsOff = !!flag; patchLastState({ trailsOff: !!flag });
    var p = activePlay(); if (p) { p.trailsOff = !!flag; p.getState(); }
  }
  function applyCalmMode(flag) {
    GB._calmMode = !!flag; patchLastState({ calmMode: !!flag }); var p = activePlay();
    if (p) { p.calmMode = !!flag; if (p.fireworks) p.fireworks.setCalm(!!flag); if (flag) { p.shakeTimer = 0; p.slowMoTimer = 0; p.hitStopTimer = 0; } p.getState(); }
  }

  function installTestHook() {
    if (isProd() || window.__GB_TEST__) return;
    window.__GB_TEST__ = {
      getState: function () { var p = activePlay(); if (p) return p.getState(); return lastState ? Object.assign({}, lastState) : defaultState(); },
      startGame: function () { var p = activePlay(); if (p) p.resetRun(); else ensurePlay(); },
      jumpEra: function (eraId) { queueOrRun(function (p) { p.jumpEra(eraId); }); },
      spawnDrop: function (dropId, catchNow) { queueOrRun(function (p) { p.testSpawnDrop(dropId, catchNow); }); },
      spawnEnemy: function (enemyId) { queueOrRun(function (p) { p.testSpawnEnemy(enemyId); }); },
      triggerTear: function (nextEraId) { queueOrRun(function (p) { p.triggerTear(nextEraId); }); },
      damageWall: function (count) { queueOrRun(function (p) { p.testDamageWall(count); }); },
      loseLife: function () { queueOrRun(function (p) { p.testLoseLife(); }); },
      winBoss: function () { queueOrRun(function (p) { p.testWinBoss(); }); },
      setUnlimitedLives: function (flag) { GB._unlimitedLives = !!flag; var p = activePlay(); if (p) { p.unlimitedLives = !!flag; p.getState(); } },
      setShare: function (val) { queueOrRun(function (p) { p.share = clamp(+val || 0, 0, 100); p.getState(); }); },
      setBatX: function (x) { queueOrRun(function (p) { p.testSetBatX(x); }); },
      openGuide: function () { queueOrRun(function (p) { p.openGuide(); }); },
      closeGuide: function () { var p = activePlay(); if (p) p.closeGuide(); else { if (GB.Overlays) GB.Overlays.closeGuide(); } },
      triggerSurge: function () { var p = activePlay(); if (!p) { queueOrRun(function (q) { if (q.world) q.world.triggerSurge(); }); return false; } var r = !!(p.world && p.world.triggerSurge()); p.getState(); return r; },
      stashDrop: function (dropId) { var p = activePlay(); if (!p) { queueOrRun(function (q) { if (q.world) q.world.stashDrop(dropId); }); return false; } var r = !!(p.world && p.world.stashDrop(dropId)); p.getState(); return r; },
      releaseReserve: function () { var p = activePlay(); if (!p) { queueOrRun(function (q) { if (q.world) q.world.releaseReserve(); }); return false; } var r = p.world ? p.world.releaseReserve() : false; p.getState(); return r; },
      setHighContrast: applyHighContrast,
      setTrailsOff: applyTrailsOff,
      setCalmMode: applyCalmMode,
      setMuted: UI.audioSetMuted,
      unlockBlackout: function () { UI.blackoutUnlock(); patchLastState({ blackoutUnlocked: true }); var p = activePlay(); if (p) p.getState(); },
      startBlackout: function () { try { if (gameRef) { gameRef.scene.stop('TitleScene'); gameRef.scene.stop('EndScene'); gameRef.scene.start('PlayScene', { calmMode: GB._calmMode, unlimitedLives: false, blackoutMode: true, muted: UI.audioMuted() }); } } catch (e) {} return true; },
      dismissPostcard: function () { var p = activePlay(); if (p) p.dismissPostcard(); else { if (GB.Overlays) GB.Overlays.dismissPostcard(); } },
      fireWeapon: function (id) { queueOrRun(function (p) { p.fireWeapon(id); }); },
      startChallenge: function () { queueOrRun(function (p) { p.lives = Math.max(p.lives, 3); p.startChallengeBeat(); }); },
      startBoss: function () { queueOrRun(function (p) { p.lives = Math.max(p.lives, 3); p.startBossBeat(); }); },
      damageBoss: function (n) { queueOrRun(function (p) { p.testDamageBoss(n); }); },
      setCombo: function (n) { queueOrRun(function (p) { p.setCombo(n); }); },
      ripOpen: function () { queueOrRun(function (p) { p.ripOpen(); }); },
      parkBalls: function () { queueOrRun(function (p) { p.testParkBalls(); }); },
      getBalls: function () {
        var p = activePlay();
        if (!p) return [];
        return p.balls.filter(function (b) { return !b.dead && !b.beam; }).map(function (b) {
          return { x: Math.round(b.x), y: Math.round(b.y), vx: Math.round(b.vx), vy: Math.round(b.vy) };
        });
      }
    };
  }

  GB._installTestHook = installTestHook;
  GB._patchLastState = patchLastState;
  GB._setLastState = setLastState;
  GB._applyHighContrast = applyHighContrast;
  GB._applyTrailsOff = applyTrailsOff;

  // ==================== PlayScene ====================
  function PlayScene() { Phaser.Scene.call(this, 'PlayScene'); }
  PlayScene.prototype = Object.create(Phaser.Scene.prototype);
  PlayScene.prototype.constructor = PlayScene;
  Object.assign(PlayScene.prototype, GB.PlayBalls, GB.PlayScoring, GB.PlayCards);

  PlayScene.prototype.create = function (data) {
    UI.setupCamera(this);
    data = data || {};
    var self = this;
    this.calmMode = data.calmMode != null ? !!data.calmMode : UI.calmDefault();
    GB._calmMode = this.calmMode;
    this.blackoutMode = !!data.blackoutMode;
    this.unlimitedLives = data.unlimitedLives != null ? !!data.unlimitedLives : !!GB._unlimitedLives;
    if (this.blackoutMode) this.unlimitedLives = false;
    GB._unlimitedLives = this.unlimitedLives;
    this.highContrast = GB._highContrast != null ? !!GB._highContrast : !!CFG.highContrast;
    this.trailsOff = GB._trailsOff != null ? !!GB._trailsOff : !!CFG.trailsOff;
    if (data.muted != null) UI.audioSetMuted(!!data.muted);

    this.paused = false; this.pauseMenu = null; this.guideOpen = false; this.postcardEra = null; this.lastToast = null;
    this.eraId = 'ny'; this.stageBeat = 'wall'; this.rippedOpen = false;
    this.score = 0; this.lives = this.blackoutMode ? 3 : CFG.lives; this.share = ERAS.ny.shareStart;
    this.combo = 0; this.bestCombo = 0; this.grades = {};
    this.eraTimer = 0; this.eraLivesLost = 0; this.tearing = false; this.ended = false;
    this._pendingWin = false; this._pendingEnd = false; this._endedScene = false;
    this.fps = 60; this.batX = GEO.CX; this.batW = GEO.BAT_W; this.batSquash = 0;
    this.balls = []; this._flashTimes = []; this.aimTimer = 0; this.aimBall = null;
    this.shakeTimer = 0; this.shakeMag = 0; this.hitStopTimer = 0; this.slowMoTimer = 0; this.camPunch = 0;
    this.rocketDropGuaranteed = false; this.batShockTimer = 0; this.halos = null;

    this.hud = null; this.callouts = null; this.world = null; this.pickView = null;   // left over when the scene restarts
    this.initScoring();

    this.holding = 0;
    GB.Look.ensureEra(this, 'ny');
    GB.Assets.eraBegan('ny');
    this.stage = GB.Stages.createStageRenderer(this);
    this.stage.applyEra('ny', true);
    this.frame = GB.EraFrame.createFrame(this);
    this.frame.setEra('ny');
    if (GEO.LAND) {
      // Dark margins beside the field keep the play area readable over a full-width backdrop
      var sideW = GEO.FX0 - 36;
      [sideW / 2, GEO.W - sideW / 2].forEach(function (x) { self.add.rectangle(x, 1056, sideW, 1728, 0x05070d, 0.4).setDepth(4); });
    }
    this.dockImg = null;
    this.hud = GB.Hud.create(this);
    this.fireworks = GB.Fireworks.createEngine(this, { depth: 34, lightDepth: 4, calm: this.calmMode });
    this.callouts = GB.Hud.createCallouts(this);
    this.aimGfx = this.add.graphics().setDepth(18).setVisible(false);
    this.trailGfx = this.add.graphics().setDepth(42).setVisible(false);
    this.dimRect = this.add.rectangle(GEO.CX, 960, GEO.W, GEO.H, 0x000000, 0).setDepth(60).setVisible(false);
    this.bat = this.makeBatSprite('ny');
    this.fireworks.setEra('ny');
    this.debris = GB.Debris.create(this);
    this.scan = this.add.tileSprite(GEO.CX, 960, GEO.W, GEO.H, 'scan_ny').setDepth(44);   // the picture tube, under the ball, the score bar and the cards
    this.lightRig = GB.Look.createLights(this);

    this.weapons = GB.Weapons.createSystem(this, {
      getFireworks: function () { return self.fireworks; },
      getBricks: function () { return self.world ? self.world.bricks : []; },
      getBatRect: function () { return { x: self.batX, y: GEO.BAT_Y, w: self.batW, h: GEO.BAT_H }; },
      getBossHitbox: function () { return self.bosses ? self.bosses.getHitbox() : null; },
      hitBrick: function (b, dmg, opts) { if (self.world) self.world.hitBrick(b, dmg, opts); },
      damageBoss: function (dmg, x, y) { return self.bosses ? self.bosses.damage(dmg, x, y) : false; },
      hitChallenge: function (x, y, r) { if (self.challenges) self.challenges.hitAt(x, y, r); },
      clearEnemies: function (type) { if (self.world) self.world.clearEnemies(type); },
      liftBalls: function () { if (self.world) self.world.liftBalls(); },
      splitBalls: function () { if (self.world) self.world.splitBalls(); },
      boostBallsNuclear: function () { if (self.world) self.world.boostBallsNuclear(); },
      armGeoVent: function () { if (self.world) self.world.armed.geo = true; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      callout: function (txt, col) { self.showCallout(txt, col); },
      shake: function (amt, ms) { self.triggerShake(amt, ms); }
    });

    this.weapons.setEra('ny');

    this.bosses = GB.Bosses.createManager(this, {
      getFireworks: function () { return self.fireworks; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      callout: function (txt, col) { self.showCallout(txt, col); },
      pop: function (txt, x, y, col) { if (self.callouts && self.callouts.showPop) self.callouts.showPop(txt, x, y, col); },
      shake: function (amt, ms) { self.triggerShake(amt, ms); },
      triggerSlowMo: function (ms) { if (!self.calmMode) self.slowMoTimer = (ms || 480) / 1000; },
      onBossHit: function (amt, isWeak, opts) {
        self.bumpCombo();
        self.onBossHitScore(amt, isWeak, opts);
        if (isWeak && !self.calmMode) self.hitStopTimer = 0.024;
        if (self.stage) self.stage.pulse(isWeak ? 0xffd93d : 0xff4d6d, 0.12);
      },
      spawnBossEnemy: function (en) { if (self.world) self.world.spawnEnemy(en); },
      spawnBossDrop: function (id, x, y) { if (self.world) self.world.spawnDrop(id, x, y, { guaranteed: true }); },
      onHazardHitBat: function () {
        self.triggerShake(0.014, 180); self.batSquash = 1.0;
        self.batShockTimer = 3.2; self.eraHazardsHit = (self.eraHazardsHit || 0) + 1;
        self.showCallout('SHOCKWAVE - BAT SHRUNK!', '#FF4D6D');
      },
      onPartBroken: function (x, y, opts) { self.charge(80, true, 4, opts && opts.ball); if (self.gainBall(x, y, 3)) self.callouts.showPop('NEW BALL', x, y, '#52FFB8', 'ball'); if (!self.calmMode) self.hitStopTimer = 0.06; },
      onBossDefeated: function (bossId, defeatedEra) { self.onBossDefeated(bossId, defeatedEra); }
    });

    this.challenges = GB.Challenges.createManager(this, {
      getFireworks: function () { return self.fireworks; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      callout: function (txt, col) { self.showCallout(txt, col); },
      spawnMultiBall: function (n) { self.spawnMultiBall(n); },
      onProgress: function () { self.bumpCombo(); self.charge(25, true); },
      onTouch: function () { self.charge(10, true); },
      onChallengeComplete: function (cid, won) { self.onChallengeComplete(cid, won); }
    });

    this.world = GB.Entities.createWorld(this, {
      getBalls: function () { return self.balls.filter(function (b) { return !b.dead; }); },
      addBall: function (x, y, vx, vy, opts) { return self.addBall(x, y, vx, vy, opts || {}); },
      getBatX: function () { return self.batX; },
      getBatRect: function () { return { x: self.batX, y: GEO.BAT_Y, w: self.batW, h: GEO.BAT_H }; },
      addShare: function (d) { self.addShare(d); },
      onBrickBroken: function (brick, opts) { self.onBrickBroken(brick, opts); },
      onBrickCracked: function (brick, dmg, opts) { self.onBrickCracked(brick, dmg, opts); },
      onChainLink: function (run) { self.onChainLink(run); },
      onDropCaught: function (family) { self.onDropCaught(family); },
      onDropDodged: function () { self.onDropDodged(); },
      loseLife: function (reason) { self.loseLife(reason); }, getLives: function () { return self.lives; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      isCalm: function () { return self.calmMode; },
      isClassic: function () { return self.eraId === 'ny' && !self.rippedOpen; },
      activateWeapon: function (id) { self.useWeapon(id); },
      onSurgeBlast: function () {
        self.triggerShake(0.015, 220);
        if (self.bosses && self.bosses.isActive()) self.bosses.damage(8, GEO.CX, 495);
        if (self.fireworks) self.fireworks.burst(GEO.CX, 620, { type: 'finale', color: 0x38e8ff, scale: 1.8 });
      },
      onDropToast: function (id, text, fam) {
        self.lastToast = text;
        if (GB.WEAPON_IDS.indexOf(id) >= 0) {   // catching a weapon is an event: its name in big letters, a kick and a held breath
          var d = GB.DROPS[id];
          if (!self.weapons.getFusion()) self.showCallout(text.split(' - ')[1], d.color);
          self.fireworks.burst(self.batX, GEO.BAT_Y - 30, { type: 'ring', color: parseInt(d.color.slice(1), 16), scale: 1.7 });
          if (!self.calmMode) { self.hitStopTimer = 0.08; self.triggerShake(0.01, 160); }
        } else if (GB.Overlays && GB.Overlays.showToast) GB.Overlays.showToast(self, text, fam);
        self.getState();
      }
    });

    this.world.resetRunState();
    this.world.buildWall('ny');
    this.eraBrickTotal = this.world.initialCount || 1;
    UI.musicSet('classic');

    this.surgeBtn = UI.makeButton(this, 'surgebtn', 'SURGE', GEO.ox(175), 1852, 240, 68, function () { self.pressSurgeOrReserve(); }, 0x15803d);
    this.muteBtn = UI.makeButton(this, 'mutebtn', UI.audioMuted() ? 'MUTED' : 'AUDIO', GEO.CX, 1852, 220, 68, function () { self.toggleMute(); }, 0x162032);
    this.guideBtn = UI.makeButton(this, 'guidebtn', 'GUIDE', GEO.ox(905), 1852, 240, 68, function () { self.openGuide(); }, 0x162032);

    this.skinEra('ny');

    this.aimBall = this.addBall(this.batX, GEO.BAT_Y - 170, 180, -CFG.ballSpeed, {});
    this.aimTimer = this.aimBall ? 2.0 : 0;

    this.lastPointerX = null; this.pointerDown = false;
    this._onPointerDown = function (p) { UI.audioUnlock(); self.pointerDown = true; self.lastPointerX = p.worldX != null ? p.worldX : p.x * 2; };
    this._onPointerMove = function (p) { self.handlePointerMove(p); };
    this._onPointerUp = function () { self.pointerDown = false; self.lastPointerX = null; };
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this._onPointerDown);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this._onPointerMove);
    this.input.on(Phaser.Input.Events.POINTER_UP, this._onPointerUp);

    this._onWinPointerMove = function (e) {
      if (e.pointerType === 'touch' || self.ended || self.paused || self.guideOpen || self.holding || self.mouseParked(e.clientX)) return;
      var canvas = gameRef && gameRef.canvas;
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      var gx = GEO.CX + ((e.clientX - rect.left) / rect.width - 0.5) * GEO.VW;
      var slick = self.world && self.world.enemies.some(function (en) { return en.type === 'slick'; });
      gx = GEO.CX + (gx - GEO.CX) * (slick ? CFG.slickFriction : 1);
      self.batX = self.clampBatX(gx);
      if (self.bat) self.bat.x = self.batX;
    };
    this._onWinPointerDown = function () {
      UI.audioUnlock();
      try { window.focus(); var gd = document.getElementById('game'); if (gd && gd.focus) gd.focus(); } catch (e) {}
    };
    window.addEventListener('pointermove', this._onWinPointerMove);
    window.addEventListener('pointerdown', this._onWinPointerDown);

    var KC = Phaser.Input.Keyboard.KeyCodes, kb = this.input.keyboard;
    this.moveKeys = { left: [kb.addKey(KC.LEFT), kb.addKey(KC.A)], right: [kb.addKey(KC.RIGHT), kb.addKey(KC.D)], slow: kb.addKey(KC.SHIFT) };
    kb.addCapture([KC.LEFT, KC.RIGHT, KC.SPACE, KC.UP, KC.DOWN, KC.TAB]);
    this.batV = 0; this.mouseParkX = null;
    kb.on('keydown', function (e) { self.handleKey(e); });
    this.keyLegend = GB.Focus.keyLegend(this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, function () {
      self.getState();
      try { self.input.off(Phaser.Input.Events.POINTER_DOWN, self._onPointerDown); } catch (e) {}
      try { self.input.off(Phaser.Input.Events.POINTER_MOVE, self._onPointerMove); } catch (e) {}
      try { self.input.off(Phaser.Input.Events.POINTER_UP, self._onPointerUp); } catch (e) {}
      try { window.removeEventListener('pointermove', self._onWinPointerMove); } catch (e) {}
      try { window.removeEventListener('pointerdown', self._onWinPointerDown); } catch (e) {}
      try { if (self.fireworks) self.fireworks.destroy(); } catch (e) {}
      try { if (self.weapons) self.weapons.destroy(); } catch (e) {}
      try { if (self.bosses) self.bosses.destroy(); } catch (e) {}
      try { if (self.challenges) self.challenges.destroy(); } catch (e) {}
      try { if (self.stage) self.stage.destroy(); } catch (e) {}
      try { if (self.callouts) self.callouts.destroy(); } catch (e) {}
      if (GB._playScene === self) GB._playScene = null;
    });

    GB._playScene = this;
    installTestHook();
    this.getState();
    pendingActions.splice(0, pendingActions.length).forEach(function (fn) { try { fn(self); } catch (e) {} });
  };

  PlayScene.prototype.showCallout = function (txt, col, yPos) { if (this.callouts) this.callouts.show(txt, col, yPos); };
  PlayScene.prototype.triggerShake = function (intensity, ms) {
    if (this.calmMode) return;
    this.shakeMag = Math.max(this.shakeMag, intensity || CFG.shakeIntensity || 0.01);
    this.shakeTimer = Math.max(this.shakeTimer, (ms || CFG.shakeMs || 140) / 1000);
  };
  PlayScene.prototype.bumpCombo = function () {
    this.combo++;   // hits in this volley
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
  };
  PlayScene.prototype.setCombo = function (n) {
    this.combo = Math.max(0, Math.floor(+n || 0));
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.getState();
  };

  PlayScene.prototype.makeBatSprite = function (eraId) {
    if (this.bat) { try { this.bat.destroy(); } catch (e) {} }
    return this.add.image(this.batX, GEO.BAT_Y, 'bat_' + eraId).setDisplaySize(this.batW || GEO.BAT_W, GEO.BAT_H).setDepth(30);
  };
  PlayScene.prototype.clampBatX = function (x) { return clamp(x, GEO.FX0 + this.batW / 2, GEO.FX1 - this.batW / 2); };
  PlayScene.prototype.testSetBatX = function (x) { this.batX = this.clampBatX(+x || GEO.CX); if (this.bat) this.bat.x = this.batX; return this.batX; };

  PlayScene.prototype.handlePointerMove = function (p) {
    if (this.paused || this.guideOpen || this.holding) this.lastPointerX = null;   // a drag held across resume must not jump the bat
    if (this.ended || this.paused || this.guideOpen || this.holding) return;
    var isTouch = p.pointerType === 'touch' || (p.sourceEvent && p.sourceEvent.pointerType === 'touch');
    var slick = this.world && this.world.enemies.some(function (e) { return e.type === 'slick'; });
    var factor = slick ? CFG.slickFriction : 1;
    var wx = p.worldX != null ? p.worldX : p.x * 2;
    if (isTouch) {
      if (this.pointerDown && this.lastPointerX != null) {
        var dx = wx - this.lastPointerX;
        this.batX = this.clampBatX(this.batX + dx * factor);
      }
      this.lastPointerX = wx;
    } else {
      if (this.mouseParked(p.event && p.event.clientX)) return;
      this.batX = this.clampBatX(GEO.CX + (wx - GEO.CX) * factor);
    }
    if (this.bat) this.bat.x = this.batX;
  };

  // Keys take the bat from the mouse until the mouse really moves again.
  PlayScene.prototype.mouseParked = function (clientX) {
    if (this.mouseParkX == null || clientX == null) return this.mouseParkX != null;
    if (this.mouseParkX === 'next') this.mouseParkX = clientX;
    if (Math.abs(clientX - this.mouseParkX) < 24) return true;
    this.mouseParkX = null;
    return false;
  };
  PlayScene.prototype.moveBatByKeys = function (dt) {
    function down(keys) { return keys.some(function (k) { return k.isDown; }); }
    var dir = (down(this.moveKeys.right) ? 1 : 0) - (down(this.moveKeys.left) ? 1 : 0);
    if (dir) this.mouseParkX = 'next';
    var slick = this.world && this.world.enemies.some(function (e) { return e.type === 'slick'; });
    var want = dir * CFG.batSpeed * (this.moveKeys.slow.isDown ? 0.38 : 1) * (slick ? CFG.slickFriction : 1);
    this.batV += (want - this.batV) * Math.min(1, dt * (dir ? 20 : 34));   // full speed in about 0.1 s, stops faster
    if (!dir && Math.abs(this.batV) < 20) { this.batV = 0; return; }
    this.batX = this.clampBatX(this.batX + this.batV * dt);
  };
  PlayScene.prototype.handleKey = function (e) {
    if (e.repeat || this.ended || GB.Focus.eaten(e)) return;
    var c = e.code;
    if (this.cardPick && c !== 'KeyF' && c !== 'KeyM') { this.pickKey(e); return; }
    if (c === 'KeyF') { GB.Focus.toggleFullscreen(); return; }
    if (c === 'KeyM') { this.toggleMute(); return; }
    if (this.pauseMenu) { if (c === 'KeyP' || c === 'Escape') this.closePause(); return; }
    if (this.postcardEra || this.guideOpen) return;
    if (c === 'KeyP' || c === 'Escape') this.openPause();
    else if (c === 'KeyG') this.openGuide();
    else if (c === 'Space') this.pressSurgeOrReserve();
    else if (c === 'KeyR' && !this.holding && this.world && this.world.reserveId) { this.world.releaseReserve(); this.getState(); }
  };
  PlayScene.prototype.toggleMute = function () {
    UI.audioUnlock(); UI.audioSetMuted(!UI.audioMuted());
    if (this.muteBtn) this.muteBtn.setLabel(UI.audioMuted() ? 'MUTED' : 'AUDIO');
    if (this.pauseMenu) this.pauseMenu.refreshSound();
  };
  PlayScene.prototype.openPause = function () {
    if (this.pauseMenu || this.ended || this.guideOpen || this.postcardEra) return;
    var self = this;
    this.paused = true;
    this.pauseMenu = GB.Focus.openPause(this, {
      resume: function () { self.closePause(); },
      restart: function () { self.scene.start('PlayScene', { calmMode: self.calmMode, unlimitedLives: self.unlimitedLives, blackoutMode: self.blackoutMode, muted: UI.audioMuted() }); },
      guide: function () { self.openGuide(); },
      sound: function () { self.toggleMute(); },
      calm: function () { applyCalmMode(!self.calmMode); },
      quit: function () { self.scene.start('TitleScene'); }
    });
    this.getState();
  };
  PlayScene.prototype.closePause = function () {
    if (!this.pauseMenu) return;
    this.pauseMenu.close(); this.pauseMenu = null;
    this.paused = false; this.getState();
  };

  // The game stands still until the pictures of the next moment are here. With all of them at hand (always so in the
  // single-file game) it answers false and nothing waits; otherwise fn runs once they have come.
  PlayScene.prototype.waitArt = function (keys, fn) {
    if (GB.Assets.ready(keys)) return false;
    if (!this.holding) this.loadingNote = GB.Look.text(this, this.eraId, GEO.CX, 960, 'LOADING', 60).setDepth(120);
    var self = this, note = this.loadingNote;
    this.holding++;
    GB.Assets.when(keys, function () {
      if (GB._playScene !== self || !note.active) return;   // the player left meanwhile
      if (!--self.holding) note.destroy();
      fn.call(self);
    });
    return true;
  };

  PlayScene.prototype.ripOpen = function () {
    if (this.rippedOpen || this.waitArt(GB.Assets.eraKeys(this.eraId), this.ripOpen)) return;
    this.weapons.setEra(this.eraId);
    this.rippedOpen = true;
    this.stage.applyEra(this.eraId, false);
    this.bat = this.makeBatSprite(this.eraId);
    this.showCallout('FEVER DREAM!', '#FF4D6D');
    UI.audioPlay('ripOpen', this.eraId);
    UI.musicSet('wall');
    this.triggerShake(0.016, 280);
    if (!this.calmMode) this.camPunch = 0.04;
    if (this.fireworks) {
      this.fireworks.burst(GEO.CX, 620, { type: 'finale', colors: ERAS[this.eraId].fwColors, scale: 1.65 });
      this.fireworks.burst(GEO.fx(280), 480, { type: 'comet', colors: ERAS[this.eraId].fwColors, scale: 1.25 });
      this.fireworks.burst(GEO.fx(800), 480, { type: 'comet', colors: ERAS[this.eraId].fwColors, scale: 1.25 });
    }
    if (this.world && !this.rocketDropGuaranteed) {
      this.rocketDropGuaranteed = true;
      this.world.rocketsGiven = true;
      this.world.spawnDrop('rockets', this.batX, 620, { guaranteed: true });
    }
  };

  PlayScene.prototype.resetRun = function () {
    if (GB._playScene === this) GB._playScene = null;
    this.scene.restart({ calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives, blackoutMode: !!this.blackoutMode, muted: UI.audioMuted() });
  };
  PlayScene.prototype.openGuide = function () {
    if (this.guideOpen) return;
    var self = this;
    this.guideOpen = true; this.paused = true;
    if (GB.Overlays && GB.Overlays.openGuide) GB.Overlays.openGuide(this, function () { self.paused = !!self.pauseMenu; self.guideOpen = false; self.getState(); });
    this.getState();
  };
  PlayScene.prototype.closeGuide = function () {
    if (GB.Overlays) GB.Overlays.closeGuide();
    this.paused = !!this.pauseMenu; this.guideOpen = false; this.getState();
  };
  PlayScene.prototype.dismissPostcard = function () {
    if (GB.Overlays) GB.Overlays.dismissPostcard();
    this.postcardEra = null; this._postcardDoneAt = Date.now(); this.getState();
  };
  PlayScene.prototype.pressSurgeOrReserve = function () {
    if (this.holding) return;
    var r = false;
    if (this.world && (this.world.surge || 0) >= (CFG.surgeNeed || 3)) r = this.world.triggerSurge();
    else if (this.world && this.world.reserveId) r = this.world.releaseReserve();
    this.getState();
    return r;
  };

  PlayScene.prototype.startChallengeBeat = function () {
    if (this.ended || this.waitArt(GB.Assets.eraKeys(this.eraId), this.startChallengeBeat)) return;
    if (this.eraId === 'ny' && !this.rippedOpen) this.ripOpen();
    this.stageBeat = 'challenge'; this.eraChallengeWon = false;
    if (this.weapons) this.weapons.resetAll();
    this.pruneBallsTo(1);
    if (this.bosses) this.bosses.clear();
    if (this.world) { this.world.clearWallOnly(); if (this.world.clearDropsOnly) this.world.clearDropsOnly(); }
    UI.musicSet('challenge');
    if (this.callouts && this.callouts.clear) this.callouts.clear();
    if (this.challenges) this.challenges.startChallenge(this.eraId);
    this.getState();
  };
  PlayScene.prototype.onChallengeComplete = function (cid, won) {
    if (this.ended) return;
    this.eraChallengeWon = !!won;
    if (won) { this.charge(100, true, 5); if (this.weapons) this.weapons.startFrenzy(CFG.frenzySec || 4.5); }
    this.bankVolley(1, true);
    this.startBossBeat(!!won);
  };
  PlayScene.prototype.startBossBeat = function (keepFrenzy) {
    if (this.ended || this.waitArt(GB.Assets.eraKeys(this.eraId).concat(GB.Assets.bossKey(this.eraId)), function () { this.startBossBeat(keepFrenzy); })) return;
    if (this.eraId === 'ny' && !this.rippedOpen) this.ripOpen();
    this.stageBeat = 'boss'; this.bossHazardHits = 0;
    if (!keepFrenzy && this.weapons) this.weapons.resetAll();
    this.pruneBallsTo(1);
    if (this.challenges) this.challenges.clear();
    if (this.world) { this.world.clearWallOnly(); if (this.world.clearDropsOnly) this.world.clearDropsOnly(); }
    UI.musicSet('boss');
    if (this.callouts && this.callouts.clear) this.callouts.clear();
    if (this.bosses) this.bosses.startBoss(this.eraId);
    if (this.world) this.world.spawnDrop('rockets', GEO.CX, 820, { guaranteed: true });
    this.getState();
  };
  PlayScene.prototype.onBossDefeated = function (bossId, defeatedEra) {
    if (this.ended) return;
    var era = ERAS[defeatedEra] || ERAS[this.eraId], met = this.settleDemand(), self = this;
    this.grades[defeatedEra] = this.gradeForEra();
    UI.clearedErasAdd(defeatedEra);
    this.share = Math.max(this.share, era.shareEnd);
    if (this.ended) return;   // the missed demand took the last life
    if (met) {
      if (!this.blackoutMode && this.lives < 3) this.lives++;
      this.showCallout('GRADE ' + this.grades[defeatedEra] + '!', '#52FFB8');
    }
    var next = this.nextEraId();
    if (next) this.queuePick(function () { self.triggerTear(next); });
    else this.winGame();
  };

  PlayScene.prototype.onBrickBroken = function (brick, opts) {
    opts = opts || {};
    this.bumpCombo();
    this.scoreBrick(brick, opts);
    var era = ERAS[this.eraId];
    this.addShare(((era.shareEnd - era.shareStart) * 0.65) / Math.max(1, this.eraBrickTotal));

    if (this.fireworks) {
      if (this.eraId === 'ny' && !this.rippedOpen) {
        this.fireworks.burst(brick.x, brick.y, { type: 'miniCrackle', color: 0xffffff, scale: 0.6 });
      } else {
        var shell = opts.shell || (brick.type === 'furnace' ? 'finale' : (brick.type === 'gas' ? 'ring' : (brick.type === 'coal' ? 'crackle' : 'peony')));
        this.fireworks.burst(brick.x, brick.y, {
          type: shell, color: opts.color, colors: era.fwColors, combo: this.combo,
          scale: brick.type === 'furnace' ? 1.35 : 0.95
        });
        if (this.fireworks.getQuality() > 0.31) this.debris.shatter(brick, this.eraId, brick.type === 'furnace');
        if (brick.type === 'furnace' && !this.calmMode) this.hitStopTimer = Math.max(this.hitStopTimer, 0.035);
        if (this.stage) this.stage.pulse(opts.color || era.fwColors[0], 0.05);
        if (this.lightRig && this.eraId === 'asia') this.lightRig.blast(brick.x, brick.y, era.fwColors[this.combo % era.fwColors.length]);
      }
    }
    if (!this.calmMode && this.rippedOpen && (brick.type === 'furnace' || this.combo % 10 === 0)) this.triggerShake(0.007, 90);
  };

  PlayScene.prototype.addShare = function (delta) {
    if (this.ended && this._endedScene) return;
    var mult = 1;
    if (delta > 0 && this.world) {
      if (this.world.effects.brownout > 0) mult *= 2;
    }
    this.share = clamp(this.share + delta * mult, 0, 100);
  };
  PlayScene.prototype.nextEraId = function () {
    var i = ORDER.indexOf(this.eraId);
    return (i >= 0 && i < ORDER.length - 1) ? ORDER[i + 1] : null;
  };
  PlayScene.prototype.winGame = function () {
    if (this.ended) return;
    this.ended = true; this.share = 100; this._pendingWin = true;
    UI.clearedErasAdd('asia'); UI.blackoutUnlock();
    UI.audioPlay('win', this.eraId);
  };
  PlayScene.prototype.beatWon = function () { return !!this.pendingPick || !!(this.bosses && this.bosses.isDying()); };
  PlayScene.prototype.loseLife = function () {
    if (this.ended) return;
    if (this.beatWon()) {   // a ball lost now costs nothing
      if (!this.hasLiveRealBall()) this.spawnServeBall();
      return;
    }
    this.loseVolley(); this.eraLivesLost++;
    UI.audioPlay('lifeLost', this.eraId);
    this.triggerShake(0.014, 200);
    if (this.unlimitedLives) { if (!this.hasLiveRealBall()) this.spawnServeBall(); return; }
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives <= 0) { this.ended = true; this._pendingEnd = true; }
    else if (!this.hasLiveRealBall()) this.spawnServeBall();
  };
  PlayScene.prototype.doEnd = function (win) {
    if (this._endedScene || this.waitArt(['bg-' + (win ? 'asia' : this.eraId)], function () { this.doEnd(win); })) return;
    this._endedScene = true;
    if (win) { this.share = 100; UI.clearedErasAdd(this.eraId); UI.blackoutUnlock(); }
    UI.bestSet(this.score);
    UI.audioPlay(win ? 'win' : 'gameover', this.eraId);
    try { if (this.hud && this.hud.destroy) this.hud.destroy(); } catch (e) {}
    this.hud = null;
    lastState = this.buildState('EndScene');
    this.scene.start('EndScene', {
      win: win, era: this.eraId, score: this.score, share: Math.round(this.share * 10) / 10,
      lives: this.lives, best: UI.bestGet(), bestCombo: this.bestCombo, bestVolley: this.bestVolley, grades: this.grades,
      cards: this.cards.map(function (c) { return { id: c.id, lvl: c.lvl }; }),
      calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives,
      blackoutMode: !!this.blackoutMode, muted: UI.audioMuted()
    });
  };

  PlayScene.prototype.switchEra = function (nextId) {
    if (!ERAS[nextId]) return false;
    var era = ERAS[nextId];
    GB.Look.ensureEra(this, nextId);
    if (this.world) this.world.releaseChains();
    if (this.bosses) this.bosses.clear();
    if (this.challenges) this.challenges.clear();
    if (this.weapons) this.weapons.resetAll();
    if (this.callouts && this.callouts.clear) this.callouts.clear();

    this.eraId = nextId; this.stageBeat = 'wall'; this.share = era.shareStart;
    this.eraTimer = 0; this.eraLivesLost = 0; this.eraHazardsHit = 0; this.eraChallengeWon = false; this.batShockTimer = 0; this.tearing = false;
    if (nextId !== 'ny') this.rippedOpen = true;

    this.stage.applyEra(nextId, nextId === 'ny' && !this.rippedOpen);
    if (this.world) { this.world.buildWall(nextId); this.eraBrickTotal = this.world.initialCount || 1; }
    this.skinEra(nextId);
    this.bat = this.makeBatSprite(nextId);
    this.pruneBallsTo(1);
    this.balls.forEach(function (b) { if (b.sprite) b.sprite.setTexture('ball_' + nextId); });
    this.startDemand(nextId);
    this.fireworks.setEra(nextId); this.weapons.setEra(nextId);
    var scanKey = 'scan_' + nextId;
    this.scan.setVisible(UI.hasTex(this, scanKey));
    if (this.scan.visible) this.scan.setTexture(scanKey);
    UI.audioPlay('tear', nextId);
    UI.musicSet((nextId === 'ny' && !this.rippedOpen) ? 'classic' : 'wall');
    this.showCallout(era.name.toUpperCase(), '#FFD93D');
    GB.Assets.eraBegan(nextId);
    return true;
  };
  // Frame, buttons and screen effects of an era
  PlayScene.prototype.skinEra = function (era) {
    var self = this;
    this.frame.setEra(era);
    [['surgeBtn', '#15803D'], ['muteBtn', '#2A3A5C'], ['guideBtn', '#2A3A5C']].forEach(function (b) { GB.EraFrame.skinButton(self, self[b[0]], era, b[1]); });
    this.debris.setEra();
    if (!this.halos) this.halos = [0, 1, 2, 3].map(function () { return self.add.image(0, 0, 'halo').setBlendMode(Phaser.BlendModes.ADD).setDepth(8).setVisible(false); });
    this.haloOn = era === 'vietnam' || era === 'asia';   // light only blooms once games could do it
    this.halos.forEach(function (h) { h.setTint(era === 'asia' ? 0xffa050 : 0x3cc8ff).setVisible(false); });
  };
  PlayScene.prototype.updateHalos = function () {
    if (!this.haloOn) return;
    for (var i = 0; i < this.halos.length; i++) { var b = this.balls[i]; this.halos[i].setVisible(!!b); if (b) this.halos[i].setPosition(b.x, b.y).setAlpha(b.power ? 1 : 0.6); }
  };
  PlayScene.prototype.triggerTear = function (nextEraId) {
    if (this.ended || this.tearing) return false;
    var next = nextEraId && ERAS[nextEraId] ? nextEraId : this.nextEraId();
    if (!next || next === this.eraId) return false;
    if (this.waitArt(GB.Assets.eraKeys(next), function () { this.triggerTear(next); })) return true;
    UI.clearedErasAdd(this.eraId);
    this.tearing = true;
    this.switchEra(next);
    this.tearing = false;
    GB.EraFrame.transition(this, next, this.calmMode, function () {});
    return true;
  };
  PlayScene.prototype.jumpEra = function (eraId) {
    if (!ERAS[eraId]) return false;
    this.ended = false; this.tearing = false; this.lives = Math.max(this.lives, CFG.lives || 3);
    if (this.weapons) this.weapons.resetAll();
    if (this.bosses) this.bosses.clear();
    if (this.challenges) this.challenges.clear();
    if (eraId !== 'ny') this.rippedOpen = true;
    if (eraId === this.eraId) {
      this.stageBeat = 'wall'; this.eraTimer = 0; this.eraLivesLost = 0;
      this.pendingPick = null;
      this.startDemand(eraId);
      this.liftLowBalls();
      this.world.buildWall(eraId);
      this.eraBrickTotal = this.world.initialCount || 1;
      this.share = ERAS[eraId].shareStart;
      this.stage.applyEra(eraId, eraId === 'ny' && !this.rippedOpen);
      this.getState();
      return true;
    }
    var ok = this.triggerTear(eraId);
    this.getState();
    return ok;
  };
  PlayScene.prototype.useWeapon = function (id) {
    if (this.waitArt(GB.Assets.eraKeys(this.eraId), function () { this.useWeapon(id); })) return;
    if (this.eraId === 'ny' && !this.rippedOpen) this.ripOpen();
    if (this.weapons) this.weapons.activate(id);
  };
  PlayScene.prototype.fireWeapon = function (id) {
    this.useWeapon(id);
    if (this.world && GB.DROPS[id]) {
      if (id === 'nuclear') { this.world.effects.nuclear = 8.5; this.world.boostBallsNuclear(); }
      if (id === 'link') this.world.clearEnemies('chain');
      if (id === 'wind') this.world.clearEnemies('smog');
      if (id === 'hydro') this.world.clearEnemies('slick');
    }
    this.getState();
  };

  PlayScene.prototype.updateBatVisuals = function (dt) {
    if (this.batShockTimer > 0) this.batShockTimer = Math.max(0, this.batShockTimer - dt);
    var brown = (this.world && this.world.effects.brownout > 0) || this.batShockTimer > 0;
    var want = Math.round(GEO.BAT_W * this.batScale() * (brown ? 0.65 : 1));
    if (want !== this.batW) {
      this.batW = want;
      if (this.bat && this.bat.setDisplaySize) this.bat.setDisplaySize(want, GEO.BAT_H);
      this.batX = this.clampBatX(this.batX);
    }
    if (this.dimRect) this.dimRect.setVisible(!!brown).setAlpha(brown ? (this.calmMode ? 0.14 : 0.28) : 0);
    if (this.batSquash > 0) this.batSquash = Math.max(0, this.batSquash - dt * 8);
    if (this.bat) {
      this.bat.x = this.batX;
      var sq = this.calmMode ? 0 : this.batSquash;
      this.bat.y = GEO.BAT_Y + sq * 9;
      if (this.bat.setDisplaySize) this.bat.setDisplaySize(this.batW * (1 + sq * 0.12), GEO.BAT_H * (1 - sq * 0.2));
    }
  };

  PlayScene.prototype.update = function (time, delta) {
    if (this._endedScene) return;
    var nowWall = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var wallMs = this._lastWallMs ? (nowWall - this._lastWallMs) : (delta || 16);
    this._lastWallMs = nowWall;
    var realDelta = Math.max(delta || 16, wallMs);
    this._throttled = realDelta > 24;
    if (UI.checkResolutionFallback) UI.checkResolutionFallback(this, wallMs);
    if (this.fireworks && this.fireworks.reportFrameMs) this.fireworks.reportFrameMs(realDelta);
    // Prevent positive-feedback spiral under CPU throttle by capping simulation dt
    var rawDt = Math.min(realDelta / 1000, realDelta > 26 ? 0.02 : 0.033);
    if (realDelta > 0) this.fps = this.fps ? (this.fps * 0.88 + (1000 / Math.max(8, realDelta)) * 0.12) : 60;

    if (this.keyLegend) this.keyLegend.update();
    if (this.paused || this.guideOpen || this.holding) return;

    if (this._pendingWin) { this._pendingWin = false; this.doEnd(true); return; }
    if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); return; }

    var cam = this.cameras && this.cameras.main;
    if (cam) {
      var cb = UI.getCameraBaseScroll ? UI.getCameraBaseScroll() : { x: 0, y: 0, zoom: 1.0 };
      if (this.shakeTimer > 0 && !this.calmMode) {
        this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
        var px = this.shakeMag * 900 * (this.shakeTimer > 0 ? 1 : 0);
        cam.setScroll(cb.x + (Math.random() - 0.5) * px, cb.y + (Math.random() - 0.5) * px);
      } else { this.shakeTimer = 0; this.shakeMag = 0; cam.setScroll(cb.x, cb.y); }
      if (this.camPunch > 0 && !this.calmMode) {
        this.camPunch = Math.max(0, this.camPunch - rawDt * 0.18);
        cam.setZoom(cb.zoom * (1 + this.camPunch));
      } else { this.camPunch = 0; cam.setZoom(cb.zoom); }
    }

    if (this.cardPick) {   // the game waits while a card is chosen
      this.updatePick(rawDt);
      if (this.fireworks) this.fireworks.update(rawDt);
      return;
    }
    if (this.hitStopTimer > 0 && !this.calmMode) {
      this.hitStopTimer -= rawDt;
      if (this.fireworks) this.fireworks.update(rawDt * 0.35);
      return;
    }
    var timeScale = (this.slowMoTimer > 0 && !this.calmMode) ? (this.slowMoTimer -= rawDt, 0.28) : 1.0;
    var dt = rawDt * timeScale;

    this.eraTimer += dt;
    if (this.eraId === 'ny' && !this.rippedOpen && this.eraTimer >= (CFG.nyClassicSec || 15)) this.ripOpen();
    if (this.eraId === 'ny' && this.rippedOpen && !this.rocketDropGuaranteed && this.eraTimer >= (CFG.rocketGuaranteeSec || 18)) {
      this.rocketDropGuaranteed = true;
      if (this.world) this.world.spawnDrop('rockets', this.batX, 640, { guaranteed: true });
    }

    this.moveBatByKeys(dt);
    this.trackFlick(rawDt);
    this.updateHalos();
    this.debris.update(dt);
    this.stage.setLit(clamp(this.banked / this.demand, 0, 1));
    this.updateBatVisuals(dt);
    if (this.stage) this.stage.update(dt, this.batX, this.calmMode);
    if (this.world) {
      this._wallFrame = (this._wallFrame || 0) + 1;
      if (this.stageBeat === 'wall' && this.rippedOpen && (realDelta <= 24 || this._wallFrame % 3 === 0)) {
        GB.Stages.updateWallMotion(this.world.bricks, this.eraId, this.eraTimer, dt, this.calmMode, this.world);
      }
      this.world.update(dt);
      if (!(this.world.effects.nuclear > 0)) {
        for (var nb = 0; nb < this.balls.length; nb++) {
          if (this.balls[nb].huge) {
            this.balls[nb].huge = false; this.balls[nb].piercing = false;
            if (this.balls[nb].sprite && this.balls[nb].sprite.setDisplaySize) this.balls[nb].sprite.setDisplaySize(this.ballSize(this.balls[nb]), this.ballSize(this.balls[nb]));
          }
        }
      }
    }

    if (this.weapons) this.weapons.update(dt);
    if (this.challenges) this.challenges.update(dt, this.balls, { x: this.batX, y: GEO.BAT_Y, w: this.batW, h: GEO.BAT_H });
    if (this.bosses) this.bosses.update(dt, this.balls, { x: this.batX, y: GEO.BAT_Y, w: this.batW, h: GEO.BAT_H, flick: this.batFlick }, this.calmMode);
    this.updateBalls(dt);
    if (this.lightRig) this.lightRig.update(dt, this.balls);
    if (this.fireworks) this.fireworks.update(rawDt);
    if (this.callouts) this.callouts.update(rawDt);

    if (!this.ended && (this.unlimitedLives || this.lives > 0) && !this.hasLiveRealBall()) this.spawnServeBall();
    this.checkStageClear();
    this.updateFlow(dt);

    if (this.aimTimer > 0) {
      this.aimTimer -= dt;
      var showAim = this.aimTimer > 0 && this.aimBall && !this.aimBall.dead && CFG.aimPreview && !this.trailsOff;
      this.aimGfx.setVisible(!!showAim);
      if (showAim) {
        this.aimGfx.clear();
        GB.Render.drawAimPreview(this.aimGfx, this.aimBall.x, this.aimBall.y, this.aimBall.vx, this.aimBall.vy, this.highContrast);
      }
    } else if (this.aimGfx.visible) {
      this.aimGfx.clear().setVisible(false);
    }

    if (this.hud && this.hud.update) {
      this.hud.update({
        score: this.score, share: this.share, lives: this.lives, unlimitedLives: !!this.unlimitedLives,
        eraId: this.eraId, calm: this.calmMode, muted: UI.audioMuted(),
        surge: this.world ? (this.world.surge || 0) : 0, surgeMax: CFG.surgeNeed || 3,
        reserveId: this.world ? (this.world.reserveId || null) : null,
        blackoutMode: !!this.blackoutMode, highContrast: !!this.highContrast,
        combo: this.combo, comboRank: rankForCombo(this.combo),
        fusion: this.weapons ? this.weapons.getFusion() : null,
        stageBeat: this.stageBeat, classic: (this.eraId === 'ny' && !this.rippedOpen), time: this.eraTimer,
        sweep: this.sweepTimer, wave: this.world ? this.world.waveIndex : 1, bossHp: this.bosses ? this.bosses.hpShare() : null
      }, rawDt);
    }

    if (this._pendingWin) { this._pendingWin = false; this.doEnd(true); return; }
    if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); return; }
  };

  PlayScene.prototype.buildState = function (sceneKey) {
    var aliveBalls = 0;
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead) aliveBalls++;
    return Object.assign(this.scoringState(), {
      scene: sceneKey || this.sys.settings.key, era: this.eraId, eraIndex: ORDER.indexOf(this.eraId),
      stageBeat: this.stageBeat, share: Math.round(this.share * 10) / 10, lives: this.lives, score: this.score,
      combo: this.combo, bestCombo: this.bestCombo, comboRank: rankForCombo(this.combo),
      grades: Object.assign({}, this.grades), balls: aliveBalls,
      drops: this.world ? this.world.drops.length : 0, dropIds: this.world ? this.world.dropIds() : [],
      enemies: this.world ? this.world.enemies.length : 0, enemyIds: this.world ? this.world.enemyIds() : [],
      calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives, muted: UI.audioMuted(),
      bricksRemaining: this.world ? this.world.bricksRemaining() : 0, fps: Math.round(this.fps || 0),
      activeEffects: this.world ? this.world.getActiveEffects() : [], batX: Math.round(this.batX),
      boss: this.bosses ? this.bosses.getState() : null,
      challenge: this.challenges ? this.challenges.getState() : null,
      weapons: this.weapons ? this.weapons.getActiveIds() : [],
      fusion: this.weapons ? this.weapons.getFusion() : null,
      particles: this.fireworks ? this.fireworks.getCount() : 0,
      rippedOpen: !!this.rippedOpen, musicPlaying: !!(GB.Music && GB.Music.isPlaying && GB.Music.isPlaying()),
      shaking: this.shakeTimer > 0 && !this.calmMode,
      surge: this.world ? (this.world.surge || 0) : 0, reserveId: this.world ? (this.world.reserveId || null) : null,
      highContrast: !!this.highContrast, trailsOff: !!this.trailsOff,
      blackoutMode: !!this.blackoutMode, blackoutUnlocked: UI.blackoutUnlockedGet(),
      clearedEras: UI.clearedErasGet(), lastToast: this.lastToast || null,
      paused: !!this.paused, guideOpen: !!this.guideOpen, postcardEra: this.postcardEra || null
    });
  };

  PlayScene.prototype.getState = function () { var s = this.buildState(); lastState = s; return s; };
  PlayScene.prototype.testSpawnDrop = function (dropId, catchNow) {
    if (!GB.DROPS[dropId]) dropId = 'rockets';
    if (catchNow) this.world.applyDrop(dropId, { forceImmediate: true });
    else if (!this.world.spawnDrop(dropId, GEO.CX, 640, {})) this.world.spawnDrop(dropId, GEO.CX, 640, { guaranteed: true });
    this.getState(); return dropId;
  };
  PlayScene.prototype.testSpawnEnemy = function (enemyId) { var e = this.world.spawnEnemy(enemyId); this.getState(); return e ? e.type : enemyId; };
  PlayScene.prototype.testDamageWall = function (count) { var c = this.world.damageWall(parseInt(count, 10) || 1); this.checkStageClear(); this.getState(); return c; };
  PlayScene.prototype.testDamageBoss = function (n) {
    if (!this.bosses || !this.bosses.isActive()) this.startBossBeat();
    var r = this.bosses ? this.bosses.damage(+n || 10, GEO.CX, 565, { skipIntro: true }) : false;
    this.getState(); return r;
  };
  PlayScene.prototype.testParkBalls = function () {
    this.balls.forEach(function (b) { b.parked = true; b.vx = 0; b.vy = 0; b.x = 120; b.y = 1440; if (b.sprite) b.sprite.setPosition(b.x, b.y); });
    this.getState();
  };
  PlayScene.prototype.testLoseLife = function () { this.loseLife(); this.getState(); if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); } return this.lives; };
  PlayScene.prototype.testWinBoss = function () { this.ended = true; this.share = 100; this.doEnd(true); };
  PlayScene.prototype.flashAllowed = function () {
    if (this.calmMode) return false;
    var now = Date.now();
    this._flashTimes = this._flashTimes.filter(function (t) { return now - t < 1000; });
    if (this._flashTimes.length >= (CFG.maxFlashesPerSec || 3)) return false;
    this._flashTimes.push(now); return true;
  };

  GB._calmMode = UI.calmDefault();
  GB._unlimitedLives = !!GB._unlimitedLives;
  try { if (!document.getElementById('game')) { var gd = document.createElement('div'); gd.id = 'game'; document.body.appendChild(gd); } } catch (e) {}
  var gameConfig = {
    type: Phaser.AUTO, width: Math.round(GEO.VW * GEO.SCALE), height: GEO.H * GEO.SCALE, backgroundColor: '#060812', parent: 'game',
    render: { antialias: true, antialiasGL: false, stencil: false, maxLights: 4, maxTextures: 1, skipUnreadyShaders: true, powerPreference: 'high-performance' },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [GB.Scenes.BootScene, GB.Scenes.TitleScene, PlayScene, GB.Scenes.EndScene],
    audio: { noAudio: true },   // audio.js and music.js make their own sound
    fps: { target: 60 }
  };
  gameRef = new Phaser.Game(gameConfig);
  GB._game = gameRef;
  if (GEO.LAND) window.addEventListener('resize', UI.refitWindow);
  installTestHook();
})();
