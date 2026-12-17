// Gridbreaker Phaser 4.3 bootstrap: Boot, Title, Play, End scenes, manual substep collision,
// one-control bat, mid-rally era tears, clean-share progression, window.__GB_TEST__ hook.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CFG = GB.CONFIG, ERAS = GB.ERAS, ORDER = GB.ERA_ORDER;
  var gameRef = null, lastState = null, pendingActions = [], textSeq = 0;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function calmDefault() { return false; }
  function bestGet() { try { var v = localStorage.getItem('gb_best'); return v ? (parseInt(v, 10) || 0) : 0; } catch (e) { return 0; } }
  function bestSet(v) { try { if (v > bestGet()) localStorage.setItem('gb_best', String(v)); } catch (e) {} }
  function clearedErasGet() { try { var v = JSON.parse(localStorage.getItem('gb_cleared_eras') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function clearedErasAdd(eraId) { if (!eraId) return; try { var a = clearedErasGet(); if (a.indexOf(eraId) < 0) { a.push(eraId); localStorage.setItem('gb_cleared_eras', JSON.stringify(a)); } } catch (e) {} }
  function blackoutUnlockedGet() { try { return localStorage.getItem('gb_won') === '1'; } catch (e) { return false; } }
  function blackoutUnlock() { try { localStorage.setItem('gb_won', '1'); } catch (e) {} }
  function applyHighContrast(flag) {
    GB._highContrast = !!flag;
    try { CFG.highContrast = !!flag; } catch (e) {}
    try { if (GB.Render && GB.Render.setHighContrast) GB.Render.setHighContrast(!!flag); } catch (e) {}
    patchLastState({ highContrast: !!flag });
    var p = activePlay(); if (p) { p.highContrast = !!flag; try { p.getState(); } catch (e) {} }
  }
  function applyTrailsOff(flag) {
    GB._trailsOff = !!flag;
    try { CFG.trailsOff = !!flag; } catch (e) {}
    patchLastState({ trailsOff: !!flag });
    var p = activePlay(); if (p) { p.trailsOff = !!flag; try { p.getState(); } catch (e) {} }
  }
  function audioPlay(ev, era) { try { if (GB.Audio && GB.Audio.play) GB.Audio.play(ev, era); } catch (e) {} }
  function audioUnlock() { try { if (GB.Audio && GB.Audio.unlock) GB.Audio.unlock(); } catch (e) {} }
  function audioMuted() { try { return (GB.Audio && GB.Audio.isMuted) ? !!GB.Audio.isMuted() : !!GB._muted; } catch (e) { return !!GB._muted; } }
  function audioSetMuted(m) { GB._muted = !!m; try { if (GB.Audio && GB.Audio.setMuted) GB.Audio.setMuted(!!m); } catch (e) {} }
  function hasTex(scene, key) { try { return !!(scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }
  function isProd() { try { return !!(window.location && /[?&]prod=1(&|$)/.test(window.location.search || '')); } catch (e) { return false; } }
  function defaultState() {
    return { scene: 'TitleScene', era: 'ny', share: 0, lives: CFG.lives, score: 0, balls: 0, drops: 0, dropIds: [],
      enemies: 0, enemyIds: [], calmMode: calmDefault(), unlimitedLives: !!GB._unlimitedLives, muted: audioMuted(), bricksRemaining: 0, fps: 0, activeEffects: [], batX: 540, boss: null,
      surge: 0, reserveId: null, highContrast: !!GB._highContrast, trailsOff: !!GB._trailsOff, blackoutMode: false,
      blackoutUnlocked: blackoutUnlockedGet(), clearedEras: clearedErasGet(), lastToast: null, guideOpen: false, postcardEra: null };
  }
  function activePlay() {
    var p = GB._playScene;
    try { return (p && p.scene && p.scene.isActive()) ? p : null; } catch (e) { return null; }
  }
  function patchLastState(fields) {
    if (lastState) lastState = Object.assign({}, lastState, fields);
  }
  function ensurePlay() { try { if (gameRef) gameRef.scene.start('PlayScene', { calmMode: GB._calmMode, unlimitedLives: !!GB._unlimitedLives, muted: audioMuted() }); } catch (e) {} }
  function queueOrRun(fn) { var p = activePlay(); if (p) { fn(p); return; } pendingActions.push(fn); ensurePlay(); }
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
      closeGuide: function () { var p = activePlay(); if (p) p.closeGuide(); else { try { if (GB.Overlays && GB.Overlays.closeGuide) GB.Overlays.closeGuide(); } catch (e) {} } },
      triggerSurge: function () { var p = activePlay(); if (!p) { queueOrRun(function (q) { if (q.world) q.world.triggerSurge(); }); return false; } var r = !!(p.world && p.world.triggerSurge()); p.getState(); return r; },
      stashDrop: function (dropId) { var p = activePlay(); if (!p) { queueOrRun(function (q) { if (q.world) q.world.stashDrop(dropId); }); return false; } var r = !!(p.world && p.world.stashDrop(dropId)); p.getState(); return r; },
      releaseReserve: function () { var p = activePlay(); if (!p) { queueOrRun(function (q) { if (q.world) q.world.releaseReserve(); }); return false; } var r = p.world ? p.world.releaseReserve() : false; p.getState(); return r; },
      setHighContrast: function (flag) { applyHighContrast(flag); },
      setTrailsOff: function (flag) { applyTrailsOff(flag); },
      unlockBlackout: function () { blackoutUnlock(); patchLastState({ blackoutUnlocked: true }); var p = activePlay(); if (p) p.getState(); },
      startBlackout: function () { try { if (gameRef) gameRef.scene.start('PlayScene', { calmMode: GB._calmMode, unlimitedLives: false, blackoutMode: true, muted: audioMuted() }); } catch (e) {} return true; },
      dismissPostcard: function () { var p = activePlay(); if (p) p.dismissPostcard(); else { try { if (GB.Overlays && GB.Overlays.dismissPostcard) GB.Overlays.dismissPostcard(); } catch (e) {} } }
    };
  }
  function textImage(scene, label, text, color, scale, x, y, fontKey) {
    if (!GB.Render || !GB.Render.makeTextTexture) return null;
    try {
      var key = 'txt_' + label + '_' + (++textSeq);
      var made = GB.Render.makeTextTexture(scene, key, text, color || '#FFFFFF', scale || 2, fontKey || 'D57');
      var img = scene.add.image(x, y, made || key);
      img.setDepth(55);
      return img;
    } catch (e) { return null; }
  }
  function makeButton(scene, label, text, x, y, w, h, cb, fill) {
    var rect = scene.add.rectangle(x, y, w, h, fill || 0x1c2733, 0.95).setDepth(50);
    try { rect.setStrokeStyle(4, 0xffffff, 0.9); } catch (e) {}
    var btn = { rect: rect, text: textImage(scene, label, text, '#FFFFFF', 2, x, y, 'D57'), label: label,
      setLabel: function (t) { if (btn.text) btn.text.destroy(); btn.text = textImage(scene, btn.label, t, '#FFFFFF', 2, x, y, 'D57'); } };
    rect.setInteractive({ useHandCursor: true });
    rect.on(Phaser.Input.Events.POINTER_DOWN, function () { audioUnlock(); if (cb) cb(); });
    return btn;
  }
  function backdrop(scene, eraId, depth) {
    var era = ERAS[eraId] || ERAS.ny;
    var bg = scene.add.rectangle(540, 960, GEO.W, GEO.H, parseInt((era.bg || '#000000').slice(1), 16), 1).setDepth(depth || 0);
    var img = null;
    if (hasTex(scene, 'field_' + eraId)) { img = scene.add.image(540, 960, 'field_' + eraId).setDepth((depth || 0) + 1); img.setDisplaySize(GEO.W, GEO.H); }
    return { bg: bg, img: img };
  }

  function BootScene() { Phaser.Scene.call(this, 'BootScene'); }
  BootScene.prototype = Object.create(Phaser.Scene.prototype);
  BootScene.prototype.constructor = BootScene;
  BootScene.prototype.create = function () {
    try { if (GB.Render && GB.Render.initTextures) GB.Render.initTextures(this); } catch (e) {}
    this.scene.start('TitleScene');
  };

  function TitleScene() { Phaser.Scene.call(this, 'TitleScene'); }
  TitleScene.prototype = Object.create(Phaser.Scene.prototype);
  TitleScene.prototype.constructor = TitleScene;
  TitleScene.prototype.create = function () {
    installTestHook();
    this.guideOpen = false;
    var self = this, calm = (GB._calmMode != null ? !!GB._calmMode : calmDefault());
    GB._calmMode = calm;
    var unlimited = !!GB._unlimitedLives;
    GB._unlimitedLives = unlimited;
    backdrop(this, 'ny', 0);
    if (hasTex(this, 'frame_ny')) this.add.image(540, 960, 'frame_ny').setDepth(2).setDisplaySize(GEO.W, GEO.H);
    if (hasTex(this, 'dock_ny')) this.add.image(540, 1784, 'dock_ny').setDepth(2).setDisplaySize(GEO.W, 272);
    textImage(this, 'title', 'GRIDBREAKER', '#FFFFFF', 4, 540, 400, 'D57');
    textImage(this, 'subtitle', 'CLEAN POWER VS FOSSIL WALL', '#3FA34D', 2, 540, 540, 'D57');
    textImage(this, 'best', 'BEST ' + bestGet(), '#E6D23C', 2, 540, 650, 'D57');
    try { if (GB.Overlays && GB.Overlays.drawBadges) GB.Overlays.drawBadges(this, clearedErasGet(), 540, 710); } catch (e) {}
    var hintY = blackoutUnlockedGet() ? 1710 : 1610;
    this.add.rectangle(540, hintY, 660, 50, 0x06080b, 0.9).setDepth(54);
    textImage(this, 'hint', 'DRAG, MOUSE OR A/D ARROWS', '#E8E8E8', 2, 540, hintY, 'D57');
    makeButton(this, 'start', 'START', 540, 810, 560, 96, function () {
      audioUnlock(); audioPlay('start', 'ny');
      self.scene.start('PlayScene', { calmMode: calm, unlimitedLives: unlimited, muted: audioMuted() });
    }, 0x14532d);
    var unlimitedBtn = makeButton(this, 'unlimited', unlimited ? 'UNLIMITED LIVES ON' : 'UNLIMITED LIVES OFF', 540, 928, 660, 96, function () {
      unlimited = !unlimited; GB._unlimitedLives = unlimited; unlimitedBtn.setLabel(unlimited ? 'UNLIMITED LIVES ON' : 'UNLIMITED LIVES OFF'); audioPlay('toggle', 'ny');
    }, 0x1c2733);
    var calmBtn = makeButton(this, 'calm', calm ? 'CALM MODE ON' : 'CALM MODE OFF', 540, 1046, 660, 96, function () {
      calm = !calm; GB._calmMode = calm; calmBtn.setLabel(calm ? 'CALM MODE ON' : 'CALM MODE OFF'); audioPlay('toggle', 'ny');
    }, 0x1c2733);
    var muteBtn = makeButton(this, 'mute', audioMuted() ? 'SOUND OFF' : 'SOUND ON', 540, 1164, 660, 96, function () {
      audioUnlock(); audioSetMuted(!audioMuted()); muteBtn.setLabel(audioMuted() ? 'SOUND OFF' : 'SOUND ON');
    }, 0x1c2733);
    makeButton(this, 'guide', 'FIELD GUIDE', 540, 1282, 660, 96, function () {
      audioUnlock(); audioPlay('toggle', 'ny');
      try {
        if (GB.Overlays && GB.Overlays.openGuide) {
          self.guideOpen = true;
          GB.Overlays.openGuide(self, function () { self.guideOpen = false; });
        }
      } catch (e) {}
    }, 0x1c2733);
    var hcBtn = makeButton(this, 'highcontrast', GB._highContrast ? 'HIGH CONTRAST ON' : 'HIGH CONTRAST OFF', 540, 1400, 660, 96, function () {
      applyHighContrast(!GB._highContrast); hcBtn.setLabel(GB._highContrast ? 'HIGH CONTRAST ON' : 'HIGH CONTRAST OFF'); audioPlay('toggle', 'ny');
    }, 0x1c2733);
    var trailsBtn = makeButton(this, 'trails', GB._trailsOff ? 'TRAILS OFF' : 'TRAILS ON', 540, 1518, 660, 96, function () {
      applyTrailsOff(!GB._trailsOff); trailsBtn.setLabel(GB._trailsOff ? 'TRAILS OFF' : 'TRAILS ON'); audioPlay('toggle', 'ny');
    }, 0x1c2733);
    if (blackoutUnlockedGet()) {
      makeButton(this, 'blackoutrun', 'BLACKOUT RUN (3 LIVES)', 540, 1636, 660, 96, function () {
        audioUnlock(); audioPlay('start', 'ny');
        self.scene.start('PlayScene', { calmMode: calm, unlimitedLives: false, blackoutMode: true, muted: audioMuted() });
      }, 0x7f1d1d);
    }
    var titleStarted = false;
    function detachTitleKeys() {
      try { self.input.keyboard.off('keydown-ENTER', onTitleKey); } catch (e) {}
      try { self.input.keyboard.off('keydown-SPACE', onTitleKey); } catch (e) {}
      try { self.events.off(Phaser.Scenes.Events.SHUTDOWN, detachTitleKeys); } catch (e) {}
    }
    function onTitleKey() {
      if (titleStarted || self.guideOpen) return;
      titleStarted = true;
      detachTitleKeys();
      audioUnlock();
      self.scene.start('PlayScene', { calmMode: calm, unlimitedLives: unlimited, muted: audioMuted() });
    }
    try {
      this.input.keyboard.on('keydown-ENTER', onTitleKey);
      this.input.keyboard.on('keydown-SPACE', onTitleKey);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, detachTitleKeys);
    } catch (e) {}
  };

  function EndScene() { Phaser.Scene.call(this, 'EndScene'); }
  EndScene.prototype = Object.create(Phaser.Scene.prototype);
  EndScene.prototype.constructor = EndScene;
  EndScene.prototype.create = function (data) {
    data = data || {};
    installTestHook();
    var self = this, win = !!data.win;
    backdrop(this, win ? 'asia' : 'ny', 0);
    textImage(this, 'endtitle', win ? '100% CLEAN GRID' : 'BLACKOUT', win ? '#3FA34D' : '#E0442E', 4, 540, 520, 'D57');
    textImage(this, 'endscore', 'SCORE ' + (data.score || 0), '#FFFFFF', 2, 540, 760, 'D57');
    textImage(this, 'endshare', 'CLEAN SHARE ' + (data.share || 0) + '%', '#E6D23C', 2, 540, 900, 'D57');
    textImage(this, 'endbest', 'BEST ' + (data.best || bestGet()), '#BCBCBC', 2, 540, 1040, 'D57');
    try { if (GB.Overlays && GB.Overlays.drawBadges) GB.Overlays.drawBadges(this, clearedErasGet(), 540, 740); } catch (e) {}
    makeButton(this, 'again', 'PLAY AGAIN', 540, 1220, 600, 120, function () {
      audioUnlock(); self.scene.start('PlayScene', { calmMode: data.calmMode, unlimitedLives: !!data.unlimitedLives, blackoutMode: !!data.blackoutMode, muted: audioMuted() });
    }, 0x14532d);
    if (win || blackoutUnlockedGet()) {
      makeButton(this, 'blackoutrun', 'BLACKOUT RUN', 540, 1380, 600, 120, function () {
        audioUnlock(); self.scene.start('PlayScene', { calmMode: data.calmMode, unlimitedLives: false, blackoutMode: true, muted: audioMuted() });
      }, 0x7f1d1d);
    }
    makeButton(this, 'title', 'TITLE', 540, win || blackoutUnlockedGet() ? 1540 : 1380, 600, 120, function () {
      audioUnlock(); self.scene.start('TitleScene');
    }, 0x1c2733);
    lastState = Object.assign({}, lastState || defaultState(), { scene: 'EndScene', win: win, score: data.score || 0,
      share: data.share || 0, lives: data.lives || 0, unlimitedLives: !!data.unlimitedLives, balls: 0, drops: 0, dropIds: [], enemies: 0, enemyIds: [], bricksRemaining: 0, activeEffects: [],
      surge: 0, reserveId: (lastState && lastState.reserveId) || null, highContrast: !!GB._highContrast, trailsOff: !!GB._trailsOff, blackoutMode: !!data.blackoutMode,
      blackoutUnlocked: blackoutUnlockedGet(), clearedEras: clearedErasGet(), lastToast: (lastState && lastState.lastToast) || null, guideOpen: false, postcardEra: null });
    var endStarted = false;
    function detachEndKeys() {
      try { self.input.keyboard.off('keydown-ENTER', onEndKey); } catch (e) {}
      try { self.input.keyboard.off('keydown-SPACE', onEndKey); } catch (e) {}
      try { self.events.off(Phaser.Scenes.Events.SHUTDOWN, detachEndKeys); } catch (e) {}
    }
    function onEndKey() {
      if (endStarted) return;
      endStarted = true;
      detachEndKeys();
      audioUnlock();
      self.scene.start('PlayScene', { calmMode: data.calmMode, unlimitedLives: !!data.unlimitedLives, muted: audioMuted() });
    }
    try {
      this.input.keyboard.on('keydown-ENTER', onEndKey);
      this.input.keyboard.on('keydown-SPACE', onEndKey);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, detachEndKeys);
    } catch (e) {}
  };

  function PlayScene() { Phaser.Scene.call(this, 'PlayScene'); }
  PlayScene.prototype = Object.create(Phaser.Scene.prototype);
  PlayScene.prototype.constructor = PlayScene;

  PlayScene.prototype.create = function (data) {
    data = data || {};
    var self = this;
    this.calmMode = data.calmMode != null ? !!data.calmMode : calmDefault();
    GB._calmMode = this.calmMode;
    this.blackoutMode = !!data.blackoutMode;
    this.unlimitedLives = data.unlimitedLives != null ? !!data.unlimitedLives : !!GB._unlimitedLives;
    if (this.blackoutMode) this.unlimitedLives = false;
    GB._unlimitedLives = this.unlimitedLives;
    this.highContrast = GB._highContrast != null ? !!GB._highContrast : !!CFG.highContrast;
    this.trailsOff = GB._trailsOff != null ? !!GB._trailsOff : !!CFG.trailsOff;
    this.skipPostcard = !!data.skipPostcard;
    this.paused = false; this.guideOpen = false; this.postcardEra = null; this.lastToast = null;
    this.aimTimer = 0; this.aimBall = null;
    this.batPunch = 0;
    if (data.muted != null) audioSetMuted(!!data.muted);
    this.eraId = 'ny'; this.score = 0; this.lives = this.blackoutMode ? 3 : CFG.lives; this.share = ERAS.ny.shareStart;
    this.eraTimer = 0; this.tearing = false; this.ended = false; this._pendingWin = false; this._pendingEnd = false; this._endedScene = false;
    this.fps = 0; this.batX = 540; this.batW = GEO.BAT_W; this.balls = []; this.hud = null; this.world = null;
    this._flashTimes = [];
    var bd = backdrop(this, 'ny', 0); this.bgRect = bd.bg; this.fieldImg = bd.img;
    this.frameImg = hasTex(this, 'frame_ny') ? this.add.image(540, 960, 'frame_ny').setDepth(1).setDisplaySize(GEO.W, GEO.H) : null;
    this.dockImg = hasTex(this, 'dock_ny') ? this.add.image(540, 1784, 'dock_ny').setDepth(1).setDisplaySize(GEO.W, 272) : null;
    try { if (GB.Render && GB.Render.createHUD) this.hud = GB.Render.createHUD(this); } catch (e) { this.hud = null; }
    this.beamGfx = this.add.graphics().setDepth(45);
    this.aimGfx = this.add.graphics(); if (this.aimGfx.setDepth) this.aimGfx.setDepth(18);
    this.dimRect = this.add.rectangle(540, 960, GEO.W, GEO.H, 0x000000, 0).setDepth(60);
    this.bat = this.makeBatSprite('ny');
    var hooks = {
      getBalls: function () { return self.balls.filter(function (b) { return !b.dead; }); },
      addBall: function (x, y, vx, vy, opts) { return self.addBall(x, y, vx, vy, opts || {}); },
      getBatX: function () { return self.batX; },
      getBatRect: function () { return { x: self.batX, y: GEO.BAT_Y, w: self.batW, h: GEO.BAT_H }; },
      addScore: function (n) { self.score += n * (self.world && self.world.effects.gasShock > 0 ? 5 : 1); },
      addShare: function (d) { self.addShare(d); },
      onBrickBroken: function (brick, pts) { self.onBrickBroken(brick, pts); },
      checkStageClear: function () { self.checkStageClear(); },
      onFinalCoalBroken: function () { self.winGame(); },
      loseLife: function (reason) { self.loseLife(reason); },
      playAudio: function (ev) { audioPlay(ev, self.eraId); },
      isCalm: function () { return self.calmMode; },
      onDropToast: function (id, text, fam) { self.lastToast = text; try { if (GB.Overlays && GB.Overlays.showToast) GB.Overlays.showToast(self, text, fam); } catch (e) {} try { self.getState(); } catch (e) {} }
    };
    this.world = GB.Entities.createWorld(this, hooks);
    if (this.world.resetRunState) this.world.resetRunState();
    this.world.buildWall('ny');
    this.showEraPostcard('ny');
    makeButton(this, 'guidebtn', 'GUIDE', 965, 228, 180, 64, function () { self.openGuide(); }, 0x1c2733);
    makeButton(this, 'surgebtn', 'SURGE', 150, 228, 200, 64, function () { self.pressSurgeOrReserve(); }, 0x14532d);
    this.eraBrickTotal = this.world.initialCount || 1;
    this.aimBall = this.addBall(this.batX, GEO.BAT_Y - 170, 180, -CFG.ballSpeed, {});
    this.aimTimer = this.aimBall ? 2.0 : 0;
    this.lastPointerX = null; this.pointerDown = false;
    this._onPointerDown = function (p) { audioUnlock(); self.pointerDown = true; self.lastPointerX = p.x; };
    this._onPointerMove = function (p) { self.handlePointerMove(p); };
    this._onPointerUp = function () { self.pointerDown = false; self.lastPointerX = null; };
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this._onPointerDown);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this._onPointerMove);
    this.input.on(Phaser.Input.Events.POINTER_UP, this._onPointerUp);
    // Window-wide desktop mouse steering: works even when the cursor leaves the canvas.
    this._onWinPointerMove = function (e) {
      if (e.pointerType === 'touch') return;
      if (self.ended || self.paused || self.guideOpen) return;
      var canvas = gameRef && gameRef.canvas;
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      var gx = ((e.clientX - rect.left) / rect.width) * GEO.W;
      var flip = self.world && self.world.effects.flip > 0;
      if (flip) gx = GEO.W - gx;
      var slick = self.world && self.world.enemies.some(function (en) { return en.type === 'slick'; });
      var factor = slick ? CFG.slickFriction : 1;
      gx = 540 + (gx - 540) * factor;
      self.batX = self.clampBatX(gx);
      if (self.bat) self.bat.x = self.batX;
    };
    // Clicking anywhere (canvas or sidebars) pulls browser focus so keyboard works in iframes/Pages.
    this._onWinPointerDown = function () { try { window.focus(); } catch (e) {} var gd = document.getElementById('game'); if (gd && gd.focus) { try { gd.focus(); } catch (e2) {} } };
    window.addEventListener('pointermove', this._onWinPointerMove);
    window.addEventListener('pointerdown', this._onWinPointerDown);
    this.keyLeft = null; this.keyRight = null; this.keyA = null; this.keyD = null; this.keyP = null; this.keySpace = null; this.keyR = null;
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
        try { this.input.keyboard.addCapture([KC.LEFT, KC.RIGHT, KC.SPACE, KC.UP, KC.DOWN]); } catch (e) {}
      }
    } catch (e) {}
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, function () {
      self.getState();
      try { self.input.off(Phaser.Input.Events.POINTER_DOWN, self._onPointerDown); } catch (e) {}
      try { self.input.off(Phaser.Input.Events.POINTER_MOVE, self._onPointerMove); } catch (e) {}
      try { self.input.off(Phaser.Input.Events.POINTER_UP, self._onPointerUp); } catch (e) {}
      try { window.removeEventListener('pointermove', self._onWinPointerMove); } catch (e) {}
      try { window.removeEventListener('pointerdown', self._onWinPointerDown); } catch (e) {}
      self.postcardEra = null; self.guideOpen = false; self.paused = false;
      try { if (GB.Overlays && GB.Overlays.dismissPostcard) GB.Overlays.dismissPostcard(); } catch (e) {}
      if (GB._playScene === self) GB._playScene = null;
    });
    GB._playScene = this;
    installTestHook();
    this.getState();
    var pend = pendingActions.splice(0, pendingActions.length);
    pend.forEach(function (fn) { try { fn(self); } catch (e) {} });
  };

  PlayScene.prototype.makeBatSprite = function (eraId) {
    if (this.bat) { try { this.bat.destroy(); } catch (e) {} }
    var b;
    if (hasTex(this, 'bat_' + eraId)) { b = this.add.image(this.batX, GEO.BAT_Y, 'bat_' + eraId); b.setDisplaySize(this.batW || GEO.BAT_W, GEO.BAT_H); }
    else b = this.add.rectangle(this.batX, GEO.BAT_Y, this.batW || GEO.BAT_W, GEO.BAT_H, 0xffffff, 1);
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
    if (isTouch) {
      if (this.pointerDown && this.lastPointerX != null) {
        var dx = p.x - this.lastPointerX;
        if (flip) dx = -dx;
        this.batX = this.clampBatX(this.batX + dx * factor);
      }
      this.lastPointerX = p.x;
    } else {
      var tx = p.x;
      if (flip) tx = GEO.W - tx;
      tx = 540 + (tx - 540) * factor;
      this.batX = this.clampBatX(tx);
    }
    if (this.bat) this.bat.x = this.batX;
  };
  PlayScene.prototype.resetRun = function () {
    if (GB._playScene === this) GB._playScene = null;
    this.scene.restart({ calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives, blackoutMode: !!this.blackoutMode, muted: audioMuted() });
  };
  PlayScene.prototype.openGuide = function () {
    if (this.guideOpen) return;
    var self = this;
    this.guideOpen = true; this.paused = true;
    try { if (GB.Overlays && GB.Overlays.openGuide) GB.Overlays.openGuide(this, function () { self.paused = false; self.guideOpen = false; try { self.getState(); } catch (e) {} }); } catch (e) {}
    this.getState();
  };
  PlayScene.prototype.closeGuide = function () {
    try { if (GB.Overlays && GB.Overlays.closeGuide) GB.Overlays.closeGuide(); } catch (e) {}
    this.paused = false; this.guideOpen = false; this.getState();
  };
  PlayScene.prototype.dismissPostcard = function () {
    try { if (GB.Overlays && GB.Overlays.dismissPostcard) GB.Overlays.dismissPostcard(); } catch (e) {}
    this.postcardEra = null; this._postcardDoneAt = Date.now(); try { this.getState(); } catch (e) {}
  };
  PlayScene.prototype.showEraPostcard = function (eraId) {
    if (this.skipPostcard || !eraId) return;
    var self = this;
    this.postcardEra = eraId;
    try {
      if (GB.Overlays && GB.Overlays.showPostcard) {
        var sync = true;
        GB.Overlays.showPostcard(this, eraId, function () {
          if (sync) return;
          self._postcardDoneAt = Date.now();
          if (self.postcardEra === eraId) self.postcardEra = null;
        });
        sync = false;
      }
    } catch (e) {}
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
    if (this.balls.filter(function (b) { return !b.dead; }).length >= (CFG.maxBalls || 30)) return null;
    var r = opts.beam ? 6 : (opts.huge ? 30 : GEO.BALL / 2), sprite;
    if (hasTex(this, 'ball')) { sprite = this.add.image(x, y, 'ball'); sprite.setDisplaySize(opts.beam ? 14 : (opts.huge ? 62 : GEO.BALL), opts.beam ? 14 : (opts.huge ? 62 : GEO.BALL)); }
    else sprite = this.add.circle(x, y, r, 0xffffff);
    sprite.setDepth(40);
    if (opts.huge && sprite.setScale) { try { sprite.setScale(2.1); } catch (e) {} }
    var ball = { x: x, y: y, vx: vx, vy: vy, sprite: sprite, piercing: !!opts.piercing, huge: !!opts.huge, beam: !!opts.beam,
      life: opts.beam ? 1.4 : 0, portalCd: 0, turbineCd: 0, batCd: 0, dead: false };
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
    var b = this.addBall(this.batX, GEO.BAT_Y - 140, (Math.random() < 0.5 ? -1 : 1) * 160, -CFG.ballSpeed, {});
    this.aimBall = b; this.aimTimer = b ? 2.0 : 0;
    return b;
  };
  PlayScene.prototype.hasLiveRealBall = function () {
    return this.balls.some(function (b) { return !b.dead && !b.beam; });
  };

  PlayScene.prototype.onBrickBroken = function (brick, pts) {
    var gas = this.world && this.world.effects.gasShock > 0;
    this.score += (pts || 10) * (gas ? 5 : 1);
    var era = ERAS[this.eraId];
    this.addShare((era.shareEnd - era.shareStart) / (this.eraBrickTotal || 1));
    this.checkStageClear();
  };
  PlayScene.prototype.checkStageClear = function () {
    if (this.ended || this.tearing || !this.world) return;
    if (this.world.bricksRemaining() === 0) {
      if (this.eraId !== 'asia') {
        this.share = Math.max(this.share, ERAS[this.eraId].shareEnd);
        this.triggerTear(this.nextEraId());
      } else {
        this.winGame();
      }
    }
  };
  PlayScene.prototype.addShare = function (delta) {
    if (this.ended && this._endedScene) return;
    var mult = delta > 0 ? 1 : 1;
    if (delta > 0 && this.world) {
      if (this.world.effects.brownout > 0) mult *= 2;
      if (this.world.effects.gasShock > 0) mult *= 2;
    }
    this.share = clamp(this.share + delta * mult, 0, 100);
    var era = ERAS[this.eraId];
    if (this.share >= era.shareEnd && this.eraId !== 'asia' && !this.tearing) this.triggerTear(this.nextEraId());
    else if (this.eraId === 'asia' && this.share >= 100) this.winGame();
  };
  PlayScene.prototype.nextEraId = function () {
    var i = ORDER.indexOf(this.eraId);
    return (i >= 0 && i < ORDER.length - 1) ? ORDER[i + 1] : null;
  };
  PlayScene.prototype.winGame = function () {
    if (this.ended) return;
    this.ended = true; this.share = 100; this._pendingWin = true;
    if (this.eraId === 'asia') { clearedErasAdd('asia'); blackoutUnlock(); }
    audioPlay('win', this.eraId);
  };
  PlayScene.prototype.loseLife = function (reason) {
    if (this.ended) return;
    audioPlay('lifeLost', this.eraId);
    if (this.unlimitedLives) {
      if (!this.hasLiveRealBall()) this.spawnServeBall();
      return;
    }
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives <= 0) { this.ended = true; this._pendingEnd = true; }
    else if (!this.hasLiveRealBall()) this.spawnServeBall();
  };
  PlayScene.prototype.doEnd = function (win) {
    if (this._endedScene) return;
    this._endedScene = true;
    if (win) { this.share = 100; clearedErasAdd(this.eraId); blackoutUnlock(); }
    bestSet(this.score);
    audioPlay(win ? 'win' : 'gameover', this.eraId);
    try { if (this.hud && this.hud.destroy) this.hud.destroy(); } catch (e) {}
    this.hud = null;
    lastState = this.buildState('EndScene');
    var data = { win: win, score: this.score, share: Math.round(this.share * 10) / 10, lives: this.lives, best: bestGet(), calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives, blackoutMode: !!this.blackoutMode, muted: audioMuted() };
    this.scene.start('EndScene', data);
  };

  PlayScene.prototype.switchEra = function (nextId) {
    if (!ERAS[nextId]) return false;
    var era = ERAS[nextId];
    if (this.world) this.world.releaseChains();
    this.eraId = nextId; this.share = era.shareStart; this.eraTimer = 0; this.tearing = false;
    if (this.world) { this.world.buildWall(nextId); this.eraBrickTotal = this.world.initialCount || 1; }
    try { if (this.bgRect && this.bgRect.setFillStyle) this.bgRect.setFillStyle(parseInt((era.bg || '#000000').slice(1), 16)); } catch (e) {}
    try { if (this.fieldImg && hasTex(this, 'field_' + nextId)) this.fieldImg.setTexture('field_' + nextId); } catch (e) {}
    try { if (this.frameImg && hasTex(this, 'frame_' + nextId)) this.frameImg.setTexture('frame_' + nextId); } catch (e) {}
    try { if (this.dockImg && hasTex(this, 'dock_' + nextId)) this.dockImg.setTexture('dock_' + nextId); } catch (e) {}
    this.bat = this.makeBatSprite(nextId);
    this.balls.forEach(function (b) {
      if (!b.beam) {
        b.piercing = false; b.huge = false;
        if (b.y > GEO.BAT_Y - 120) { b.y = GEO.BAT_Y - 170; b.vy = -Math.abs(b.vy || CFG.ballSpeed); }
        try { if (b.sprite && b.sprite.setScale) b.sprite.setScale(1); } catch (e) {}
      }
    });
    if (!this.balls.some(function (b) { return !b.dead; })) this.addBall(this.batX, GEO.BAT_Y - 170, 130, -CFG.ballSpeed, {});
    audioPlay('tear', nextId);
    this.showEraPostcard(nextId);
    return true;
  };
  PlayScene.prototype.triggerTear = function (nextEraId) {
    if (this.ended || this.tearing) return false;
    var next = nextEraId && ERAS[nextEraId] ? nextEraId : this.nextEraId();
    if (!next || next === this.eraId) return false;
    var from = this.eraId;
    clearedErasAdd(from);
    this.tearing = true;
    this.switchEra(next);
    this.tearing = false;
    try { if (GB.Render && GB.Render.playTearEffect) GB.Render.playTearEffect(this, from, next, this.calmMode, function () {}); } catch (e) {}
    return true;
  };
  PlayScene.prototype.jumpEra = function (eraId) {
    if (!ERAS[eraId]) return false;
    if (eraId === this.eraId) { this.world.buildWall(eraId); this.eraBrickTotal = this.world.initialCount || 1; this.share = ERAS[eraId].shareStart; return true; }
    return this.triggerTear(eraId);
  };

  PlayScene.prototype.updateBatVisuals = function (dt) {
    var brown = this.world && this.world.effects.brownout > 0;
    var want = brown ? Math.round(GEO.BAT_W * 0.6) : GEO.BAT_W;
    if (want !== this.batW) {
      this.batW = want;
      try { if (this.bat && this.bat.setDisplaySize) this.bat.setDisplaySize(want, GEO.BAT_H); } catch (e) {}
      this.batX = this.clampBatX(this.batX);
    }
    if (this.dimRect) this.dimRect.setAlpha(brown ? (this.calmMode ? 0.16 : 0.3) : 0);
    if (this.batPunch > 0) this.batPunch = Math.max(0, this.batPunch - (dt || 0.016) / 0.1);
    if (this.bat) {
      this.bat.x = this.batX;
      this.bat.y = GEO.BAT_Y + (!this.calmMode ? (this.batPunch || 0) * 8 : 0);
    }
  };
  PlayScene.prototype.updateBalls = function (dt) {
    var r = GEO.BALL / 2;
    for (var bi = this.balls.length - 1; bi >= 0; bi--) {
      var b = this.balls[bi];
      if (b.dead) continue;
      if (b.beam) { b.life -= dt; if (b.life <= 0) { this.removeBall(b); continue; } }
      b.batCd = Math.max(0, b.batCd - dt);
      var dist = this.ballSpeedOf(b) * dt;
      var steps = Math.min(48, Math.max(1, Math.ceil(dist / 8)));
      var sdt = dt / steps;
      for (var s = 0; s < steps && !b.dead; s++) {
        b.x += b.vx * sdt; b.y += b.vy * sdt;
        var br = b.beam ? 7 : (b.huge ? 30 : r);
        if (b.x - br < GEO.FX0) { b.x = GEO.FX0 + br; b.vx = Math.abs(b.vx); }
        else if (b.x + br > GEO.FX1) { b.x = GEO.FX1 - br; b.vx = -Math.abs(b.vx); }
        if (b.y - br < GEO.FY0) { b.y = GEO.FY0 + br; b.vy = Math.abs(b.vy); }
        // bat
        if (b.vy > 0 && b.batCd <= 0 && !b.beam) {
          var top = GEO.BAT_Y - GEO.BAT_H / 2, bot = GEO.BAT_Y + GEO.BAT_H / 2;
          if (b.y + br >= top && b.y - br <= bot && b.x + br > this.batX - this.batW / 2 && b.x - br < this.batX + this.batW / 2) {
            var off = clamp((b.x - this.batX) / (this.batW / 2), -1, 1);
            var ang = off * (Math.PI / 3), sp = clamp(this.ballSpeedOf(b) + (CFG.rallySpeedStep || 18), CFG.ballSpeedMin, CFG.ballSpeedMax);
            b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp;
            b.y = top - br - 1; b.batCd = 0.08;
            this.batPunch = 1;
            if (this.bat && !this.calmMode) this.bat.y = GEO.BAT_Y + this.batPunch * 8;
            audioPlay('hit', this.eraId);
          }
        }
        // bricks via exact grid neighbourhood (substep <= 8px: no tunnelling through 72x36)
        var col = Math.floor((b.x - GEO.FX0) / GEO.BW), row = Math.floor((b.y - GEO.WALL_Y) / GEO.BH);
        var hitDone = false;
        for (var dr = -1; dr <= 1 && !hitDone; dr++) for (var dc = -1; dc <= 1 && !hitDone; dc++) {
          var brick = this.world.brickAt(row + dr, col + dc);
          if (!brick || !brick.alive) continue;
          var nx = clamp(b.x, brick.x - brick.w / 2, brick.x + brick.w / 2);
          var ny = clamp(b.y, brick.y - brick.h / 2, brick.y + brick.h / 2);
          var ddx = b.x - nx, ddy = b.y - ny;
          if (ddx * ddx + ddy * ddy > br * br) continue;
          var cx = brick.x, cy = brick.y;
          var px = (brick.w / 2 + br) - Math.abs(b.x - cx), py = (brick.h / 2 + br) - Math.abs(b.y - cy);
          var canBreak = !(this.world.effects.curtail > 0);
          var piercing = (b.piercing || b.beam) && canBreak;
          if (!piercing) {
            if (px < py) { b.x += (b.x < cx ? -px : px); b.vx = -b.vx; }
            else { b.y += (b.y < cy ? -py : py); b.vy = -b.vy; }
          }
          if (canBreak) this.world.hitBrick(brick, b.huge && !b.beam ? 99 : 1, { piercing: piercing });
          if (b === this.aimBall) this.aimTimer = 0;
          hitDone = true;
        }
      }
      if (b.sprite) { b.sprite.x = b.x; b.sprite.y = b.y; }
      if (!b.beam && b.y - r > GEO.FY1) {
        this.removeBall(b);
        if (!this.hasLiveRealBall()) {
          var save = this.world.consumeLostBallSave();
          if (save) { this.spawnServeBall(); audioPlay('dropCatch', this.eraId); }
          else this.loseLife('lostBall');
        }
      }
    }
  };

  PlayScene.prototype.update = function (time, delta) {
    if (this._endedScene) return;
    var dt = Math.min((delta || 16) / 1000, 0.033);
    if (dt > 0) this.fps = this.fps ? (this.fps * 0.9 + (1 / dt) * 0.1) : 60;
    try {
      if (this.keyP && Phaser.Input.Keyboard.JustDown(this.keyP)) { if (this.guideOpen) this.closeGuide(); else this.openGuide(); }
    } catch (e) {}
    if (this.paused || this.guideOpen) return;
    try {
      // While an era postcard is up, Space skips the postcard (overlay) instead of firing surge/reserve.
      var postcardJustClosed = this._postcardDoneAt && (Date.now() - this._postcardDoneAt) < 250;
      if (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace) && !this.postcardEra && !postcardJustClosed) this.pressSurgeOrReserve();
      if (this.keyR && Phaser.Input.Keyboard.JustDown(this.keyR) && this.world && this.world.reserveId) { this.world.releaseReserve(); this.getState(); }
    } catch (e) {}
    if (this._pendingWin) { this._pendingWin = false; this.doEnd(true); return; }
    if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); return; }
    this.eraTimer += dt;
    if (this.eraId === 'ny' && this.eraTimer >= (CFG.nyTearSeconds || 45)) this.triggerTear('niagara');
    // keyboard bat
    var dir = 0;
    try {
      if (this.keyLeft && this.keyLeft.isDown) dir -= 1;
      if (this.keyA && this.keyA.isDown) dir -= 1;
      if (this.keyRight && this.keyRight.isDown) dir += 1;
      if (this.keyD && this.keyD.isDown) dir += 1;
    } catch (e) {}
    if (dir !== 0) {
      if (this.world && this.world.effects.flip > 0) dir = -dir;
      var slick = this.world && this.world.enemies.some(function (e) { return e.type === 'slick'; });
      this.batX = this.clampBatX(this.batX + dir * CFG.batSpeed * dt * (slick ? CFG.slickFriction : 1));
    }
    this.updateBatVisuals(dt);
    if (this.world) this.world.update(dt);
    // nuclear expiry clears huge flags
    if (this.world && !(this.world.effects.nuclear > 0)) this.balls.forEach(function (b) {
      if (b.huge) { b.huge = false; b.piercing = false; try { if (b.sprite && b.sprite.setScale) b.sprite.setScale(1); } catch (e) {} }
    });
    this.updateBalls(dt);
    if (!this.ended && (this.unlimitedLives || this.lives > 0) && !this.hasLiveRealBall()) this.spawnServeBall();
    this.checkStageClear();
    try {
      this.beamGfx.clear();
      if (this.world && this.world.effects.solar > 0) {
        this.beamGfx.lineStyle(7, 0xffe27a, 0.9); this.beamGfx.lineBetween(this.batX, GEO.BAT_Y - 24, this.batX, GEO.WALL_Y);
        this.beamGfx.lineStyle(2, 0xffffff, 0.95); this.beamGfx.lineBetween(this.batX, GEO.BAT_Y - 24, this.batX, GEO.WALL_Y);
      }
    } catch (e) {}
    try {
      if (this.aimGfx) this.aimGfx.clear();
      if (this.aimTimer > 0) {
        this.aimTimer -= dt;
        var ab = this.aimBall;
        if (this.aimTimer > 0 && ab && !ab.dead && CFG.aimPreview && !this.trailsOff && GB.Render && GB.Render.drawAimPreview) {
          GB.Render.drawAimPreview(this.aimGfx, ab.x, ab.y, ab.vx, ab.vy, this.highContrast);
        }
      }
    } catch (e) {}
    try { if (this.hud && this.hud.update) this.hud.update({ score: this.score, share: this.share, lives: this.lives, unlimitedLives: !!this.unlimitedLives, eraId: this.eraId, calm: this.calmMode, muted: audioMuted(), surge: this.world ? (this.world.surge || 0) : 0, surgeMax: CFG.surgeNeed || 3, reserveId: this.world ? (this.world.reserveId || null) : null, blackoutMode: !!this.blackoutMode, highContrast: !!this.highContrast }); } catch (e) {}
    if (this._pendingWin) { this._pendingWin = false; this.doEnd(true); return; }
    if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); return; }
  };

  PlayScene.prototype.buildState = function (sceneKey) {
    var aliveBalls = this.balls.filter(function (b) { return !b.dead; }).length;
    return {
      scene: sceneKey || this.sys.settings.key, era: this.eraId, eraIndex: ORDER.indexOf(this.eraId),
      share: Math.round(this.share * 10) / 10, lives: this.lives, score: this.score,
      balls: aliveBalls, drops: this.world ? this.world.drops.length : 0, dropIds: this.world ? this.world.dropIds() : [],
      enemies: this.world ? this.world.enemies.length : 0, enemyIds: this.world ? this.world.enemyIds() : [],
      calmMode: this.calmMode, unlimitedLives: !!this.unlimitedLives, muted: audioMuted(),
      bricksRemaining: this.world ? this.world.bricksRemaining() : 0,
      fps: Math.round(this.fps || 0), activeEffects: this.world ? this.world.getActiveEffects() : [],
      batX: Math.round(this.batX), boss: this.world ? this.world.bossState() : null,
      surge: this.world ? (this.world.surge || 0) : 0,
      reserveId: this.world ? (this.world.reserveId || null) : null,
      highContrast: !!this.highContrast, trailsOff: !!this.trailsOff,
      blackoutMode: !!this.blackoutMode, blackoutUnlocked: blackoutUnlockedGet(),
      clearedEras: clearedErasGet(), lastToast: this.lastToast || null,
      guideOpen: !!this.guideOpen, postcardEra: this.postcardEra || null
    };
  };
  PlayScene.prototype.getState = function () { var s = this.buildState(); lastState = s; return s; };
  PlayScene.prototype.testSpawnDrop = function (dropId, catchNow) {
    if (!GB.DROPS[dropId]) dropId = 'solar';
    if (catchNow) this.world.applyDrop(dropId, { forceImmediate: true });
    else if (!this.world.spawnDrop(dropId, 540, 640, {})) this.world.spawnDrop(dropId, 540, 640, { guaranteed: true });
    this.getState();
    return dropId;
  };
  PlayScene.prototype.testSpawnEnemy = function (enemyId) { var e = this.world.spawnEnemy(enemyId); this.getState(); return e ? e.type : enemyId; };
  PlayScene.prototype.testDamageWall = function (count) { var c = this.world.damageWall(parseInt(count, 10) || 1); this.getState(); return c; };
  PlayScene.prototype.testLoseLife = function () { this.loseLife('test'); this.getState(); if (this._pendingEnd) { this._pendingEnd = false; this.doEnd(false); } return this.lives; };
  PlayScene.prototype.testWinBoss = function () { this.ended = true; this.share = 100; this.doEnd(true); };
  PlayScene.prototype.flashAllowed = function () {
    var now = Date.now();
    this._flashTimes = this._flashTimes.filter(function (t) { return now - t < 1000; });
    if (this._flashTimes.length >= (CFG.maxFlashesPerSec || 3)) return false;
    this._flashTimes.push(now); return true;
  };

  GB._calmMode = calmDefault();
  GB._unlimitedLives = !!GB._unlimitedLives;
  try { if (!document.getElementById('game')) { var gd = document.createElement('div'); gd.id = 'game'; document.body.appendChild(gd); } } catch (e) {}
  var gameConfig = {
    type: Phaser.AUTO, width: GEO.W, height: GEO.H, backgroundColor: '#06080b', parent: 'game',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, TitleScene, PlayScene, EndScene],
    fps: { target: 60 }
  };
  gameRef = new Phaser.Game(gameConfig);
  GB._game = gameRef;
  installTestHook();
})();
