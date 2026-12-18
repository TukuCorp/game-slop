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
      bricksRemaining: 0, fps: 0, activeEffects: [], batX: 540,
      boss: null, challenge: null, weapons: [], fusion: null, particles: 0,
      rippedOpen: false, musicPlaying: false, shaking: false,
      surge: 0, reserveId: null, highContrast: !!GB._highContrast, trailsOff: !!GB._trailsOff,
      blackoutMode: false, blackoutUnlocked: UI.blackoutUnlockedGet(), clearedEras: UI.clearedErasGet(),
      lastToast: null, guideOpen: false, postcardEra: null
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

    this.paused = false; this.guideOpen = false; this.postcardEra = null; this.lastToast = null;
    this.eraId = 'ny'; this.stageBeat = 'wall'; this.rippedOpen = false;
    this.score = 0; this.lives = this.blackoutMode ? 3 : CFG.lives; this.share = ERAS.ny.shareStart;
    this.combo = 0; this.bestCombo = 0; this.comboTimer = 0; this.grades = {};
    this.eraTimer = 0; this.eraLivesLost = 0; this.tearing = false; this.ended = false;
    this._pendingWin = false; this._pendingEnd = false; this._endedScene = false;
    this.fps = 60; this.batX = 540; this.batW = GEO.BAT_W; this.batSquash = 0;
    this.balls = []; this._flashTimes = []; this.aimTimer = 0; this.aimBall = null;
    this.shakeTimer = 0; this.shakeMag = 0; this.hitStopTimer = 0; this.slowMoTimer = 0; this.camPunch = 0;
    this.rocketDropGuaranteed = false;

    this.stage = GB.Stages.createStageRenderer(this);
    this.stage.applyEra('ny', true);
    // 3 thin border strips instead of a full-screen 1080x1920 transparent frame texture (saves 93% overdraw + 50MB VRAM!)
    this.frameBars = [
      this.add.rectangle(18, 920, 36, 1456, 0xffffff, 1).setDepth(5),
      this.add.rectangle(1062, 920, 36, 1456, 0xffffff, 1).setDepth(5),
      this.add.rectangle(540, 210, 1080, 36, 0xffffff, 1).setDepth(5)
    ];
    this.dockImg = null;
    this.hud = GB.Render.createHUD(this);
    this.fireworks = GB.Fireworks.createEngine(this, { depth: 34, lightDepth: 4, calm: this.calmMode });
    this.callouts = GB.Render.createCallouts(this);
    this.aimGfx = this.add.graphics().setDepth(18).setVisible(false);
    this.trailGfx = this.add.graphics().setDepth(42).setVisible(false);
    this.dimRect = this.add.rectangle(540, 960, GEO.W, GEO.H, 0x000000, 0).setDepth(60).setVisible(false);
    this.bat = this.makeBatSprite('ny', true);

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

    this.bosses = GB.Bosses.createManager(this, {
      getFireworks: function () { return self.fireworks; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      callout: function (txt, col) { self.showCallout(txt, col); },
      pop: function (txt, x, y, col) { if (self.callouts && self.callouts.showPop) self.callouts.showPop(txt, x, y, col); },
      shake: function (amt, ms) { self.triggerShake(amt, ms); },
      triggerSlowMo: function (ms) { if (!self.calmMode) self.slowMoTimer = (ms || 480) / 1000; },
      onBossHit: function (amt, isWeak) {
        self.bumpCombo();
        self.score += Math.round(amt * (isWeak ? 120 : 50));
        if (isWeak && !self.calmMode) self.hitStopTimer = 0.024;
        if (self.stage) self.stage.pulse(isWeak ? 0xffd93d : 0xff4d6d, 0.12);
      },
      spawnBossEnemy: function (en) { if (self.world) self.world.spawnEnemy(en); },
      spawnBossDrop: function (id, x, y) { if (self.world) self.world.spawnDrop(id, x, y, { guaranteed: true }); },
      onHazardHitBat: function () {
        self.triggerShake(0.014, 180); self.batSquash = 1.0; self.combo = 0;
        self.batShockTimer = 3.2; self.eraHazardsHit = (self.eraHazardsHit || 0) + 1;
        self.showCallout('SHOCKWAVE - BAT SHRUNK!', '#FF4D6D');
      },
      onBossDefeated: function (bossId, defeatedEra) { self.onBossDefeated(bossId, defeatedEra); }
    });

    this.challenges = GB.Challenges.createManager(this, {
      getFireworks: function () { return self.fireworks; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      callout: function (txt, col) { self.showCallout(txt, col); },
      spawnMultiBall: function (n) { self.spawnMultiBall(n); },
      onChallengeComplete: function (cid, won) { self.onChallengeComplete(cid, won); }
    });

    this.world = GB.Entities.createWorld(this, {
      getBalls: function () { return self.balls.filter(function (b) { return !b.dead; }); },
      addBall: function (x, y, vx, vy, opts) { return self.addBall(x, y, vx, vy, opts || {}); },
      getBatX: function () { return self.batX; },
      getBatRect: function () { return { x: self.batX, y: GEO.BAT_Y, w: self.batW, h: GEO.BAT_H }; },
      addScore: function (n) { self.score += n * (self.world && self.world.effects.gasShock > 0 ? 5 : 1); },
      addShare: function (d) { self.addShare(d); },
      onBrickBroken: function (brick, pts, opts) { self.onBrickBroken(brick, pts, opts); },
      checkStageClear: function () { self.checkStageClear(); },
      loseLife: function (reason) { self.loseLife(reason); }, getLives: function () { return self.lives; },
      playAudio: function (ev) { UI.audioPlay(ev, self.eraId, self.combo); },
      isCalm: function () { return self.calmMode; },
      isClassic: function () { return self.eraId === 'ny' && !self.rippedOpen; },
      activateWeapon: function (id) {
        if (self.eraId === 'ny' && !self.rippedOpen) self.ripOpen();
        if (self.weapons) self.weapons.activate(id);
      },
      onSurgeBlast: function () {
        self.triggerShake(0.015, 220);
        if (self.bosses && self.bosses.isActive()) self.bosses.damage(8, 540, 495);
        if (self.fireworks) self.fireworks.burst(540, 620, { type: 'finale', color: 0x38e8ff, scale: 1.8 });
      },
      onDropToast: function (id, text, fam) {
        self.lastToast = text;
        if (GB.Overlays && GB.Overlays.showToast) GB.Overlays.showToast(self, text, fam);
        self.getState();
      }
    });

    this.world.resetRunState();
    this.world.buildWall('ny');
    this.eraBrickTotal = this.world.initialCount || 1;
    UI.musicSet('classic');

    UI.makeButton(this, 'surgebtn', 'SURGE', 175, 1852, 240, 68, function () { self.pressSurgeOrReserve(); }, 0x15803d);
    this.muteBtn = UI.makeButton(this, 'mutebtn', UI.audioMuted() ? 'MUTED' : 'AUDIO', 540, 1852, 220, 68, function () {
      UI.audioUnlock(); UI.audioSetMuted(!UI.audioMuted());
      if (self.muteBtn) self.muteBtn.setLabel(UI.audioMuted() ? 'MUTED' : 'AUDIO');
    }, 0x162032);
    UI.makeButton(this, 'guidebtn', 'GUIDE', 905, 1852, 240, 68, function () { self.openGuide(); }, 0x162032);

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
      if (e.pointerType === 'touch' || self.ended || self.paused || self.guideOpen) return;
      var canvas = gameRef && gameRef.canvas;
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      var gx = ((e.clientX - rect.left) / rect.width) * GEO.W;
      if (self.world && self.world.effects.flip > 0) gx = GEO.W - gx;
      var slick = self.world && self.world.enemies.some(function (en) { return en.type === 'slick'; });
      gx = 540 + (gx - 540) * (slick ? CFG.slickFriction : 1);
      self.batX = self.clampBatX(gx);
      if (self.bat) self.bat.x = self.batX;
    };
    this._onWinPointerDown = function () {
      UI.audioUnlock();
      try { window.focus(); var gd = document.getElementById('game'); if (gd && gd.focus) gd.focus(); } catch (e) {}
    };
    window.addEventListener('pointermove', this._onWinPointerMove);
    window.addEventListener('pointerdown', this._onWinPointerDown);

    this.keyLeft = null; this.keyRight = null; this.keyA = null; this.keyD = null;
    this.keyP = null; this.keySpace = null; this.keyR = null;
    try {
      if (this.input.keyboard) {
        var KC = Phaser.Input.Keyboard.KeyCodes;
        this.keyLeft = this.input.keyboard.addKey(KC.LEFT);
        this.keyRight = this.input.keyboard.addKey(KC.RIGHT);
        this.keyA = this.input.keyboard.addKey(KC.A);
        this.keyD = this.input.keyboard.addKey(KC.D);
        this.keyP = this.input.keyboard.addKey(KC.P);
        this.keySpace = this.input.keyboard.addKey(KC.SPACE);
        this.keyR = this.input.keyboard.addKey(KC.R);
        this.input.keyboard.addCapture([KC.LEFT, KC.RIGHT, KC.SPACE, KC.UP, KC.DOWN]);
      }
    } catch (e) {}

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
    this.combo++; this.comboTimer = CFG.comboDecaySec || 3.8;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
  };
  PlayScene.prototype.setCombo = function (n) {
    this.combo = Math.max(0, Math.floor(+n || 0));
    this.comboTimer = this.combo > 0 ? (CFG.comboDecaySec || 3.8) : 0;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.getState();
  };

  PlayScene.prototype.makeBatSprite = function (eraId, classic) {
    if (this.bat) { try { this.bat.destroy(); } catch (e) {} }
    var key = (classic && eraId === 'ny' && UI.hasTex(this, 'bat_ny_classic')) ? 'bat_ny_classic' : ('bat_' + eraId);
    var b = UI.hasTex(this, key)
      ? this.add.image(this.batX, GEO.BAT_Y, key).setDisplaySize(this.batW || GEO.BAT_W, GEO.BAT_H)
      : this.add.rectangle(this.batX, GEO.BAT_Y, this.batW || GEO.BAT_W, GEO.BAT_H, 0xffffff, 1);
    b.setDepth(30);
    return b;
  };
  PlayScene.prototype.clampBatX = function (x) { return clamp(x, GEO.FX0 + this.batW / 2, GEO.FX1 - this.batW / 2); };
  PlayScene.prototype.testSetBatX = function (x) { this.batX = this.clampBatX(+x || 540); if (this.bat) this.bat.x = this.batX; return this.batX; };

  PlayScene.prototype.handlePointerMove = function (p) {
    if (this.ended) return;
    var isTouch = p.pointerType === 'touch' || (p.sourceEvent && p.sourceEvent.pointerType === 'touch');
    var slick = this.world && this.world.enemies.some(function (e) { return e.type === 'slick'; });
    var factor = slick ? CFG.slickFriction : 1;
    var flip = this.world && this.world.effects.flip > 0;
    var wx = p.worldX != null ? p.worldX : p.x * 2;
    if (isTouch) {
      if (this.pointerDown && this.lastPointerX != null) {
        var dx = wx - this.lastPointerX;
        if (flip) dx = -dx;
        this.batX = this.clampBatX(this.batX + dx * factor);
      }
      this.lastPointerX = wx;
    } else {
      var tx = flip ? (GEO.W - wx) : wx;
      this.batX = this.clampBatX(540 + (tx - 540) * factor);
    }
    if (this.bat) this.bat.x = this.batX;
  };

  PlayScene.prototype.ripOpen = function () {
    if (this.rippedOpen) return;
    this.rippedOpen = true;
    this.stage.applyEra(this.eraId, false);
    if (this.world) this.world.upgradeBrickTextures();
    this.bat = this.makeBatSprite(this.eraId, false);
    this.showCallout('FEVER DREAM!', '#FF4D6D');
    UI.audioPlay('ripOpen', this.eraId);
    UI.musicSet('wall');
    this.triggerShake(0.016, 280);
    if (!this.calmMode) this.camPunch = 0.04;
    if (this.fireworks) {
      this.fireworks.burst(540, 620, { type: 'finale', colors: ERAS[this.eraId].fwColors, scale: 1.65 });
      this.fireworks.burst(280, 480, { type: 'comet', colors: ERAS[this.eraId].fwColors, scale: 1.25 });
      this.fireworks.burst(800, 480, { type: 'comet', colors: ERAS[this.eraId].fwColors, scale: 1.25 });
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
    if (GB.Overlays && GB.Overlays.openGuide) GB.Overlays.openGuide(this, function () { self.paused = false; self.guideOpen = false; self.getState(); });
    this.getState();
  };
  PlayScene.prototype.closeGuide = function () {
    if (GB.Overlays) GB.Overlays.closeGuide();
    this.paused = false; this.guideOpen = false; this.getState();
  };
  PlayScene.prototype.dismissPostcard = function () {
    if (GB.Overlays) GB.Overlays.dismissPostcard();
    this.postcardEra = null; this._postcardDoneAt = Date.now(); this.getState();
  };
  PlayScene.prototype.pressSurgeOrReserve = function () {
    var r = false;
    if (this.world && (this.world.surge || 0) >= (CFG.surgeNeed || 3)) r = this.world.triggerSurge();
    else if (this.world && this.world.reserveId) r = this.world.releaseReserve();
    this.getState();
    return r;
  };

  PlayScene.prototype.addBall = function (x, y, vx, vy, opts) {
    opts = opts || {};
    var liveCount = 0;
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead) liveCount++;
    if (liveCount >= (CFG.maxBalls || 30)) return null;
    var disp = opts.beam ? 18 : (opts.huge ? 64 : 36);
    var sprite = UI.hasTex(this, 'ball')
      ? this.add.image(x, y, 'ball').setDisplaySize(disp, disp)
      : this.add.circle(x, y, disp / 2, 0xffffff);
    sprite.setDepth(45);
    var ball = {
      x: x, y: y, vx: vx, vy: vy, sprite: sprite,
      piercing: !!opts.piercing, huge: !!opts.huge, beam: !!opts.beam,
      life: opts.beam ? 1.4 : 0, portalCd: 0, turbineCd: 0, batCd: 0, bossHitCd: 0,
      squash: 0, dead: false, prevX: x, prevY: y
    };
    this.balls.push(ball);
    return ball;
  };
  PlayScene.prototype.removeBall = function (b) {
    b.dead = true;
    try { if (b.sprite) b.sprite.destroy(); } catch (e) {}
    var i = this.balls.indexOf(b); if (i >= 0) this.balls.splice(i, 1);
  };
  PlayScene.prototype.ballSpeedOf = function (b) { return Math.hypot(b.vx, b.vy) || CFG.ballSpeed; };
  PlayScene.prototype.spawnServeBall = function () {
    var b = this.addBall(this.batX, GEO.BAT_Y - 140, (Math.random() < 0.5 ? -1 : 1) * 180, -CFG.ballSpeed, {});
    this.aimBall = b; this.aimTimer = b ? 1.8 : 0;
    return b;
  };
  PlayScene.prototype.spawnMultiBall = function (target) {
    var live = this.balls.filter(function (b) { return !b.dead && !b.beam; }).length;
    for (var i = live; i < target; i++) {
      var ang = -Math.PI * 0.78 + (i / Math.max(1, target)) * Math.PI * 0.56;
      this.addBall(this.batX, GEO.BAT_Y - 140, Math.cos(ang) * CFG.ballSpeed, Math.sin(ang) * CFG.ballSpeed, {});
    }
  };
  PlayScene.prototype.hasLiveRealBall = function () {
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead && !this.balls[i].beam) return true;
    return false;
  };

  PlayScene.prototype.liftLowBalls = function () {
    for (var i = 0; i < this.balls.length; i++) {
      var b = this.balls[i];
      if (!b.dead && !b.beam && !b.parked && (b.y > GEO.BAT_Y - 260 || b.vy > 0)) {
        b.y = Math.min(b.y, GEO.BAT_Y - 220);
        b.vy = -Math.abs(b.vy || CFG.ballSpeed);
      }
    }
  };
  PlayScene.prototype.pruneBallsTo = function (keepN) {
    var kept = 0;
    for (var i = this.balls.length - 1; i >= 0; i--) {
      var b = this.balls[i];
      if (b.dead || b.beam || kept >= keepN) { this.removeBall(b); continue; }
      kept++;
      b.piercing = false; b.huge = false; b.parked = false;
      b.y = Math.min(b.y, GEO.BAT_Y - 220); b.vy = -Math.abs(b.vy || CFG.ballSpeed);
      if (b.sprite && b.sprite.setDisplaySize) b.sprite.setDisplaySize(36, 36);
    }
    if (!this.hasLiveRealBall()) this.spawnServeBall();
  };
  PlayScene.prototype.startChallengeBeat = function () {
    if (this.ended) return;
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
    if (won) { this.score += 1500; if (this.weapons) this.weapons.startFrenzy(CFG.frenzySec || 4.5); }
    this.startBossBeat(!!won);
  };
  PlayScene.prototype.startBossBeat = function (keepFrenzy) {
    if (this.ended) return;
    if (this.eraId === 'ny' && !this.rippedOpen) this.ripOpen();
    this.stageBeat = 'boss'; this.bossHazardHits = 0;
    if (!keepFrenzy && this.weapons) this.weapons.resetAll();
    this.pruneBallsTo(1);
    if (this.challenges) this.challenges.clear();
    if (this.world) { this.world.clearWallOnly(); if (this.world.clearDropsOnly) this.world.clearDropsOnly(); }
    UI.musicSet('boss');
    if (this.callouts && this.callouts.clear) this.callouts.clear();
    if (this.bosses) this.bosses.startBoss(this.eraId);
    if (this.world) this.world.spawnDrop('rockets', 540, 820, { guaranteed: true });
    this.getState();
  };
  PlayScene.prototype.gradeForEra = function () {
    if (this.eraLivesLost === 0 && (this.eraHazardsHit || 0) === 0 && this.eraChallengeWon && this.bestCombo >= 18) return 'S';
    if (this.eraLivesLost === 0 && (this.eraHazardsHit || 0) <= 4) return 'A';
    if (this.eraLivesLost <= 1) return 'B';
    return 'C';
  };
  PlayScene.prototype.onBossDefeated = function (bossId, defeatedEra) {
    if (this.ended) return;
    var era = ERAS[defeatedEra] || ERAS[this.eraId];
    this.grades[defeatedEra] = this.gradeForEra();
    UI.clearedErasAdd(defeatedEra);
    this.share = Math.max(this.share, era.shareEnd);
    this.score += 2500;
    if (defeatedEra !== 'asia' && !this.blackoutMode && this.lives < 3) this.lives = Math.min(3, this.lives + 1);
    this.showCallout('GRADE ' + this.grades[defeatedEra] + '!', '#52FFB8');
    if (defeatedEra === 'asia') { this.winGame(); }
    else {
      var next = this.nextEraId();
      if (next) this.triggerTear(next);
      else this.winGame();
    }
  };

  PlayScene.prototype.onBrickBroken = function (brick, pts, opts) {
    opts = opts || {};
    this.bumpCombo();
    var gas = this.world && this.world.effects.gasShock > 0;
    var comboMul = 1 + Math.min(3, Math.floor(this.combo / 5) * 0.25);
    this.score += Math.round((pts || 15) * (gas ? 5 : 1) * comboMul);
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
        if (this.stage) this.stage.pulse(opts.color || era.fwColors[0], 0.05);
      }
    }
    if (!this.calmMode && this.rippedOpen && (brick.type === 'furnace' || this.combo % 10 === 0)) this.triggerShake(0.007, 90);
  };

  PlayScene.prototype.checkStageClear = function () {
    if (this.ended || this.tearing || !this.world || this.stageBeat !== 'wall') return;
    var rem = this.world.bricksRemaining();
    if (this.rippedOpen && this.eraTimer >= 8) {
      var noWpn = !this.weapons || this.weapons.getActiveIds().length === 0;
      var gap = this.eraTimer >= 31 ? 4.0 : 8.5;
      if ((this.eraTimer >= 31 || noWpn) && this.eraTimer - (this._wallRescueAt || 0) >= gap && this.world.drops.length < 3) {
        this._wallRescueAt = this.eraTimer;
        var wPool = this.eraTimer >= 31 ? ['rockets'] : ['rockets', 'solar', 'wind', 'hydro', 'geo', 'link'];
        var wid = wPool[(this._wallDropIdx = (this._wallDropIdx || 0) + 1) % wPool.length];
        if (this.eraTimer >= 32 && this.weapons) { this.weapons.activate('rockets'); this.showCallout('GRID OVERDRIVE!', '#FF4D6D'); }
        else this.world.spawnDrop(wid, this.batX, this.eraTimer >= 28 ? 1120 : 760, { guaranteed: true });
      }
    }
    var clearCut = this.eraTimer >= 32 ? 9 : (this.eraTimer >= 28 ? 6 : Math.min(4, Math.floor(this.eraBrickTotal * 0.08)));
    if (rem <= clearCut || rem === 0 || (this.eraTimer >= 37 && !this.world.testSkipWaves)) {
      var nextWave = this.eraTimer < 36 && this.world.spawnNextWave && (this.world.spawnNextWave(false) || (this.eraTimer < 21.5 && this.world.spawnNextWave(true)));
      if (nextWave) {
        this.showCallout(this.world.surgeWaves > 0 ? 'SURGE WAVE!' : 'WAVE ' + this.world.waveIndex + ' INCOMING!', '#38E8FF');
        if (this.fireworks) this.fireworks.burst(540, 420, { type: 'ring', color: 0x38e8ff, scale: 1.5 });
        return;
      }
      this.startChallengeBeat();
    }
  };
  PlayScene.prototype.addShare = function (delta) {
    if (this.ended && this._endedScene) return;
    var mult = 1;
    if (delta > 0 && this.world) {
      if (this.world.effects.brownout > 0) mult *= 2;
      if (this.world.effects.gasShock > 0) mult *= 2;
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
  PlayScene.prototype.loseLife = function () {
    if (this.ended) return;
    this.combo = 0; this.eraLivesLost++;
    UI.audioPlay('lifeLost', this.eraId);
    this.triggerShake(0.014, 200);
    if (this.unlimitedLives) { if (!this.hasLiveRealBall()) this.spawnServeBall(); return; }
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives <= 0) { this.ended = true; this._pendingEnd = true; }
    else if (!this.hasLiveRealBall()) this.spawnServeBall();
  };
  PlayScene.prototype.doEnd = function (win) {
    if (this._endedScene) return;
    this._endedScene = true;
    if (win) { this.share = 100; UI.clearedErasAdd(this.eraId); UI.blackoutUnlock(); }
    UI.bestSet(this.score);
    UI.audioPlay(win ? 'win' : 'gameover', this.eraId);
    try { if (this.hud && this.hud.destroy) this.hud.destroy(); } catch (e) {}
    this.hud = null;
    lastState = this.buildState('EndScene');
    this.scene.start('EndScene', {
      win: win, score: this.score, share: Math.round(this.share * 10) / 10,
      lives: this.lives, best: UI.bestGet(), bestCombo: this.bestCombo, grades: this.grades,
      calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives,
      blackoutMode: !!this.blackoutMode, muted: UI.audioMuted()
    });
  };

  PlayScene.prototype.switchEra = function (nextId) {
    if (!ERAS[nextId]) return false;
    var era = ERAS[nextId];
    if (this.world) this.world.releaseChains();
    if (this.bosses) this.bosses.clear();
    if (this.challenges) this.challenges.clear();
    if (this.weapons) this.weapons.resetAll();
    if (this.callouts && this.callouts.clear) this.callouts.clear();

    this.eraId = nextId; this.stageBeat = 'wall'; this.share = era.shareStart;
    this.eraTimer = 0; this.eraLivesLost = 0; this.eraHazardsHit = 0; this._wallRescueAt = 0; this.eraChallengeWon = false; this.batShockTimer = 0; this.tearing = false;
    if (nextId !== 'ny') this.rippedOpen = true;

    this.stage.applyEra(nextId, nextId === 'ny' && !this.rippedOpen);
    if (this.world) { this.world.buildWall(nextId); this.eraBrickTotal = this.world.initialCount || 1; }
    if (this.frameBars) {
      var fCol = parseInt(String(era.frame || '#FFFFFF').replace('#', ''), 16) || 0xffffff;
      for (var fi = 0; fi < this.frameBars.length; fi++) this.frameBars[fi].setFillStyle(fCol, 1);
    }
    this.bat = this.makeBatSprite(nextId, nextId === 'ny' && !this.rippedOpen);
    this.pruneBallsTo(1);
    UI.audioPlay('tear', nextId);
    UI.musicSet((nextId === 'ny' && !this.rippedOpen) ? 'classic' : 'wall');
    this.showCallout(era.name.toUpperCase(), '#FFD93D');
    return true;
  };
  PlayScene.prototype.triggerTear = function (nextEraId) {
    if (this.ended || this.tearing) return false;
    var next = nextEraId && ERAS[nextEraId] ? nextEraId : this.nextEraId();
    if (!next || next === this.eraId) return false;
    var from = this.eraId;
    UI.clearedErasAdd(from);
    this.tearing = true;
    this.switchEra(next);
    this.tearing = false;
    if (GB.Stages && GB.Stages.playTransition) GB.Stages.playTransition(this, from, next, this.calmMode, this.fireworks, function () {});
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
      this.stageBeat = 'wall';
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
  PlayScene.prototype.fireWeapon = function (id) {
    if (this.eraId === 'ny' && !this.rippedOpen) this.ripOpen();
    if (this.weapons) this.weapons.activate(id);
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
    var want = brown ? Math.round(GEO.BAT_W * 0.65) : GEO.BAT_W;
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

  PlayScene.prototype.updateBalls = function (dt) {
    var r = GEO.BALL / 2, allBricks = this.world ? this.world.bricks : [];
    var canBreak = !(this.world && this.world.effects.curtail > 0);
    // Pre-filter alive bricks & Y-band once per frame (skips 100% of brick checks when balls are below wall!)
    var aliveBricks = [], wallMinY = 1e9, wallMaxY = -1e9;
    for (var ab = 0; ab < allBricks.length; ab++) {
      var bk = allBricks[ab];
      if (!bk.alive) continue;
      aliveBricks.push(bk);
      if (bk.y - bk.h * 0.5 < wallMinY) wallMinY = bk.y - bk.h * 0.5;
      if (bk.y + bk.h * 0.5 > wallMaxY) wallMaxY = bk.y + bk.h * 0.5;
    }
    var hasWall = aliveBricks.length > 0;
    var drawTrails = !this.trailsOff && !this.calmMode && this.rippedOpen && this.balls.length <= 8;
    this.trailGfx.setVisible(drawTrails);
    if (drawTrails) this.trailGfx.clear();

    for (var bi = this.balls.length - 1; bi >= 0; bi--) {
      var b = this.balls[bi];
      if (b.dead) continue;
      if (b.beam) { b.life -= dt; if (b.life <= 0) { this.removeBall(b); continue; } }
      b.batCd = Math.max(0, b.batCd - dt);
      b.squash = Math.max(0, (b.squash || 0) - dt * 9);
      b.prevX = b.x; b.prevY = b.y;
      if (b.parked) { if (b.sprite) b.sprite.setPosition(b.x, b.y); continue; }

      var dist = this.ballSpeedOf(b) * dt;
      var stepPx = this.balls.length >= 12 ? 24 : 14;
      var steps = Math.min(this.balls.length >= 12 ? (this._throttled ? 3 : 5) : 16, Math.max(1, Math.ceil(dist / stepPx)));
      var sdt = dt / steps, br = b.beam ? 8 : (b.huge ? 30 : r);
      var top = GEO.BAT_Y - GEO.BAT_H / 2, bot = GEO.BAT_Y + GEO.BAT_H / 2;

      for (var s = 0; s < steps && !b.dead; s++) {
        b.x += b.vx * sdt; b.y += b.vy * sdt;
        if (b.x - br < GEO.FX0) { b.x = GEO.FX0 + br; b.vx = Math.abs(b.vx); }
        else if (b.x + br > GEO.FX1) { b.x = GEO.FX1 - br; b.vx = -Math.abs(b.vx); }
        if (b.y - br < GEO.FY0) { b.y = GEO.FY0 + br; b.vy = Math.abs(b.vy); }

        if (b.vy > 0 && b.batCd <= 0 && !b.beam && b.y + br >= top && b.y - br <= bot) {
          if (b.x + br > this.batX - this.batW / 2 && b.x - br < this.batX + this.batW / 2) {
            var off = clamp((b.x - this.batX) / (this.batW / 2), -1, 1);
            var ang = off * (Math.PI / 3), sp = clamp(this.ballSpeedOf(b) + (CFG.rallySpeedStep || 18), CFG.ballSpeedMin, CFG.ballSpeedMax);
            b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp;
            b.y = top - br - 1; b.batCd = 0.08;
            this.batSquash = 1.0; b.squash = 1.0;
            UI.audioPlay('hit', this.eraId);
          }
        }

        if (hasWall && b.y + br >= wallMinY && b.y - br <= wallMaxY) {
          var hitDone = false;
          for (var k = 0; k < aliveBricks.length && !hitDone; k++) {
            var brick = aliveBricks[k];
            if (!brick.alive) continue;
            if (Math.abs(b.x - brick.x) > brick.w * 0.5 + br || Math.abs(b.y - brick.y) > brick.h * 0.5 + br) continue;
            var nx = clamp(b.x, brick.x - brick.w / 2, brick.x + brick.w / 2);
            var ny = clamp(b.y, brick.y - brick.h / 2, brick.y + brick.h / 2);
            var ddx = b.x - nx, ddy = b.y - ny;
            if (ddx * ddx + ddy * ddy > br * br) continue;
            var px = (brick.w / 2 + br) - Math.abs(b.x - brick.x), py = (brick.h / 2 + br) - Math.abs(b.y - brick.y);
            var piercing = (b.piercing || b.beam) && canBreak;
            if (!piercing) {
              if (px < py) { b.x += (b.x < brick.x ? -px : px); b.vx = -b.vx; }
              else { b.y += (b.y < brick.y ? -py : py); b.vy = -b.vy; }
            }
            if (canBreak) this.world.hitBrick(brick, b.huge && !b.beam ? 2 : 1, { piercing: piercing });
            if (b === this.aimBall) this.aimTimer = 0;
            b.squash = 0.85; hitDone = true;
          }
        }
      }

      if (b.sprite) {
        b.sprite.setPosition(b.x, b.y);
        if (!this.calmMode && b.squash > 0.01 && b.sprite.setDisplaySize) {
          var disp = b.beam ? 18 : (b.huge ? 64 : 36), bsq = b.squash * 0.22;
          b.sprite.setDisplaySize(disp * (1 + bsq), disp * (1 - bsq * 0.7));
          b._squashed = true;
        } else if (b._squashed && b.sprite.setDisplaySize) {
          var disp0 = b.beam ? 18 : (b.huge ? 64 : 36);
          b.sprite.setDisplaySize(disp0, disp0);
          b._squashed = false;
        }
      }
      if (drawTrails) {
        this.trailGfx.lineStyle(b.huge ? 18 : 9, b.huge ? 0xa3ff33 : 0xffffff, 0.35);
        this.trailGfx.lineBetween(b.prevX, b.prevY, b.x, b.y);
      }
      if (!b.beam && b.y - r > GEO.FY1) {
        this.removeBall(b);
        if (!this.hasLiveRealBall()) {
          var save = this.world.consumeLostBallSave();
          if (save) { this.spawnServeBall(); UI.audioPlay('dropCatch', this.eraId); }
          else this.loseLife();
        }
      }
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

    try { if (this.keyP && Phaser.Input.Keyboard.JustDown(this.keyP)) { if (this.guideOpen) this.closeGuide(); else this.openGuide(); } } catch (e) {}
    if (this.paused || this.guideOpen) return;

    try {
      var postcardJustClosed = this._postcardDoneAt && (Date.now() - this._postcardDoneAt) < 250;
      if (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace) && !this.postcardEra && !postcardJustClosed) this.pressSurgeOrReserve();
      if (this.keyR && Phaser.Input.Keyboard.JustDown(this.keyR) && this.world && this.world.reserveId) { this.world.releaseReserve(); this.getState(); }
    } catch (e) {}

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

    if (this.hitStopTimer > 0 && !this.calmMode) {
      this.hitStopTimer -= rawDt;
      if (this.fireworks) this.fireworks.update(rawDt * 0.35);
      return;
    }
    var timeScale = (this.slowMoTimer > 0 && !this.calmMode) ? (this.slowMoTimer -= rawDt, 0.28) : 1.0;
    var dt = rawDt * timeScale;

    this.eraTimer += dt;
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }
    if (this.eraId === 'ny' && !this.rippedOpen && this.eraTimer >= (CFG.nyClassicSec || 15)) this.ripOpen();
    if (this.eraId === 'ny' && this.rippedOpen && !this.rocketDropGuaranteed && this.eraTimer >= (CFG.rocketGuaranteeSec || 18)) {
      this.rocketDropGuaranteed = true;
      if (this.world) this.world.spawnDrop('rockets', this.batX, 640, { guaranteed: true });
    }

    var dir = 0;
    try {
      if ((this.keyLeft && this.keyLeft.isDown) || (this.keyA && this.keyA.isDown)) dir -= 1;
      if ((this.keyRight && this.keyRight.isDown) || (this.keyD && this.keyD.isDown)) dir += 1;
    } catch (e) {}
    if (dir !== 0) {
      if (this.world && this.world.effects.flip > 0) dir = -dir;
      var slick = this.world && this.world.enemies.some(function (e) { return e.type === 'slick'; });
      this.batX = this.clampBatX(this.batX + dir * CFG.batSpeed * dt * (slick ? CFG.slickFriction : 1));
    }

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
            if (this.balls[nb].sprite && this.balls[nb].sprite.setDisplaySize) this.balls[nb].sprite.setDisplaySize(36, 36);
          }
        }
      }
    }

    if (this.weapons) this.weapons.update(dt);
    if (this.challenges) this.challenges.update(dt, this.balls, { x: this.batX, y: GEO.BAT_Y, w: this.batW, h: GEO.BAT_H });
    if (this.bosses) this.bosses.update(dt, this.balls, { x: this.batX, y: GEO.BAT_Y, w: this.batW, h: GEO.BAT_H }, this.calmMode);
    this.updateBalls(dt);
    if (this.fireworks) this.fireworks.update(rawDt);
    if (this.callouts) this.callouts.update(rawDt);

    if (!this.ended && (this.unlimitedLives || this.lives > 0) && !this.hasLiveRealBall()) this.spawnServeBall();
    this.checkStageClear();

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
        stageBeat: this.stageBeat, classic: (this.eraId === 'ny' && !this.rippedOpen)
      });
    }

    if (this._pendingWin) { this._pendingWin = false; this.doEnd(true); return; }
    if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); return; }
  };

  PlayScene.prototype.buildState = function (sceneKey) {
    var aliveBalls = 0;
    for (var i = 0; i < this.balls.length; i++) if (!this.balls[i].dead) aliveBalls++;
    return {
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
      guideOpen: !!this.guideOpen, postcardEra: this.postcardEra || null
    };
  };

  PlayScene.prototype.getState = function () { var s = this.buildState(); lastState = s; return s; };
  PlayScene.prototype.testSpawnDrop = function (dropId, catchNow) {
    if (!GB.DROPS[dropId]) dropId = 'rockets';
    if (catchNow) this.world.applyDrop(dropId, { forceImmediate: true });
    else if (!this.world.spawnDrop(dropId, 540, 640, {})) this.world.spawnDrop(dropId, 540, 640, { guaranteed: true });
    this.getState(); return dropId;
  };
  PlayScene.prototype.testSpawnEnemy = function (enemyId) { var e = this.world.spawnEnemy(enemyId); this.getState(); return e ? e.type : enemyId; };
  PlayScene.prototype.testDamageWall = function (count) { var c = this.world.damageWall(parseInt(count, 10) || 1); this.checkStageClear(); this.getState(); return c; };
  PlayScene.prototype.testDamageBoss = function (n) {
    if (!this.bosses || !this.bosses.isActive()) this.startBossBeat();
    var r = this.bosses ? this.bosses.damage(+n || 10, 540, 565, { bypassDpsCap: true }) : false;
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
    type: Phaser.AUTO, width: GEO.W, height: GEO.H, backgroundColor: '#060812', parent: 'game',
    render: { antialias: true, antialiasGL: false, stencil: false, powerPreference: 'high-performance' },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [GB.Scenes.BootScene, GB.Scenes.TitleScene, PlayScene, GB.Scenes.EndScene],
    fps: { target: 60 }
  };
  gameRef = new Phaser.Game(gameConfig);
  GB._game = gameRef;
  installTestHook();
})();
