// Gridbreaker shared helpers & UI scenes: BootScene, TitleScene, EndScene (with Fireworks Finale Replay).
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, CFG = GB.CONFIG, ORDER = GB.ERA_ORDER;
  var textSeq = 0;

  function calmDefault() { return false; }
  function bestGet() { try { var v = localStorage.getItem('gb_best'); return v ? (parseInt(v, 10) || 0) : 0; } catch (e) { return 0; } }
  function bestSet(v) { try { if (v > bestGet()) localStorage.setItem('gb_best', String(v)); } catch (e) {} }
  function clearedErasGet() { try { var v = JSON.parse(localStorage.getItem('gb_cleared_eras') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function clearedErasAdd(eraId) { if (!eraId) return; try { var a = clearedErasGet(); if (a.indexOf(eraId) < 0) { a.push(eraId); localStorage.setItem('gb_cleared_eras', JSON.stringify(a)); } } catch (e) {} }
  function blackoutUnlockedGet() { try { return localStorage.getItem('gb_won') === '1'; } catch (e) { return false; } }
  function blackoutUnlock() { try { localStorage.setItem('gb_won', '1'); } catch (e) {} }
  function audioPlay(ev, era, combo) { try { if (GB.Audio && GB.Audio.play) GB.Audio.play(ev, era, combo); } catch (e) {} }
  function audioUnlock() { try { if (GB.Audio && GB.Audio.unlock) GB.Audio.unlock(); } catch (e) {} }
  function audioMuted() { try { return (GB.Audio && GB.Audio.isMuted) ? !!GB.Audio.isMuted() : !!GB._muted; } catch (e) { return !!GB._muted; } }
  function audioSetMuted(m) {
    GB._muted = !!m;
    try { if (GB.Audio && GB.Audio.setMuted) GB.Audio.setMuted(!!m); } catch (e) {}
    if (GB._patchLastState) GB._patchLastState({ muted: !!m });
  }
  function musicSet(intensity) { try { if (GB.Music && GB.Music.setIntensity) GB.Music.setIntensity(intensity); } catch (e) {} }
  function hasTex(scene, key) { try { return !!(scene && scene.textures && scene.textures.exists(key)); } catch (e) { return false; } }

  function textImage(scene, label, text, color, scale, x, y, fontKey, shadow) {
    if (!GB.Render || !GB.Render.makeTextTexture) return null;
    var key = 'txt_' + label + '_' + (++textSeq);
    GB.Render.makeTextTexture(scene, key, text, color || '#FFFFFF', scale || 2, fontKey || 'D57', shadow || null);
    var img = scene.add.image(x, y, key).setDepth(55);
    img.once(Phaser.GameObjects.Events.DESTROY, function () { scene.textures.remove(key); });   // each label has a texture of its own
    return img;
  }
  function makeButton(scene, label, text, x, y, w, h, cb, fill, depth) {
    depth = depth || 50;
    var rect = scene.add.rectangle(x, y, w, h, fill || 0x162032, 0.94).setDepth(depth);
    function drawLabel(t) { return textImage(scene, label, t, '#FFFFFF', btnScale(t), x, y, 'D57', '#000000').setDepth(depth + 5); }
    rect.setStrokeStyle(4, 0xffffff, 0.9);
    function btnScale(t) { return (String(t || '').length * 18) <= (w - 34) ? 3 : 2; }
    var btn = {
      rect: rect, text: drawLabel(text), str: text, label: label, depth: depth, cb: cb,
      setLabel: function (t) { if (btn.text) btn.text.destroy(); btn.text = drawLabel(t); },
      destroy: function () { rect.destroy(); if (btn.text) btn.text.destroy(); }
    };
    rect.setInteractive({ useHandCursor: true });
    rect.on(Phaser.Input.Events.POINTER_DOWN, function () { audioUnlock(); if (cb) cb(); });
    if (scene.menuItems) scene.menuItems.push({ btn: btn, cb: cb });
    return btn;
  }

  GB._resScale = GEO.SCALE;
  var slowFrameStreak = 0;

  function setupCamera(scene) {
    var cam = scene && scene.cameras && scene.cameras.main;
    var sc = GB._resScale;
    if (cam) { cam.setZoom(sc); cam.centerOn(GEO.CX, GEO.H / 2); }
    return cam;
  }
  function getCameraBaseScroll() {
    var sc = GB._resScale;
    return { x: GEO.CX - GEO.VW * sc / 2, y: (GEO.H * (1 - sc)) / 2, zoom: sc };
  }
  function coverImage(scene, key) {
    var img = scene.add.image(GEO.CX, 960, key).setDepth(1);
    img.setScale(Math.max(GEO.VW / img.width, GEO.H / img.height));
    scene.coverImg = img;
    return img;
  }
  // Landscape window resize or full screen: show more or less of the sides, never move the field.
  var titleRefit = null;
  function relayoutTitle() {
    var title = GB._game.scene.getScene('TitleScene');
    if (!GB._game.scene.isActive('TitleScene')) return;
    if (title.guideOpen) titleRefit = setTimeout(relayoutTitle, 150);   // a restart would close the guide: wait for the player
    else title.scene.restart();
  }
  function refitWindow() {
    var game = GB._game;
    if (!game || !game.scale) return;
    var oldVW = GEO.VW;
    GEO.refitVW();
    game.scale.setGameSize(Math.round(GEO.VW * GB._resScale), GEO.H * GB._resScale);
    game.scene.getScenes(true).forEach(function (scene) {
      setupCamera(scene);
      var img = scene.coverImg;
      if (img && img.active) img.setScale(Math.max(GEO.VW / img.width, GEO.H / img.height));
      if (scene.stage && scene.stage.refit) scene.stage.refit();   // also while paused, when update() does not run
    });
    // The title's lettering and buttons hang off the left edge: lay it out again once the window settles.
    if (GEO.VW !== oldVW) {
      clearTimeout(titleRefit);
      titleRefit = setTimeout(relayoutTitle, 150);
    }
  }
  function checkResolutionFallback(scene, wallMs) {
    if (GB._resScale <= GEO.LOW_SCALE) return false;
    if (wallMs > 23.5) {
      slowFrameStreak++;
      if (slowFrameStreak >= 10) {
        GB._resScale = GEO.LOW_SCALE;
        slowFrameStreak = 0;
        try {
          scene.scale.setGameSize(Math.round(GEO.VW * GB._resScale), GEO.H * GB._resScale);
          setupCamera(scene);
        } catch (e) {}
        return true;
      }
    } else if (slowFrameStreak > 0) {
      slowFrameStreak = Math.max(0, slowFrameStreak - 1);
    }
    return false;
  }

  GB.UI = {
    calmDefault: calmDefault, bestGet: bestGet, bestSet: bestSet,
    clearedErasGet: clearedErasGet, clearedErasAdd: clearedErasAdd,
    blackoutUnlockedGet: blackoutUnlockedGet, blackoutUnlock: blackoutUnlock,
    audioPlay: audioPlay, audioUnlock: audioUnlock, audioMuted: audioMuted,
    audioSetMuted: audioSetMuted, musicSet: musicSet, hasTex: hasTex,
    textImage: textImage, makeButton: makeButton, setupCamera: setupCamera, refitWindow: refitWindow,
    getCameraBaseScroll: getCameraBaseScroll, checkResolutionFallback: checkResolutionFallback
  };

  // ==================== BootScene ====================
  function BootScene() { Phaser.Scene.call(this, 'BootScene'); }
  BootScene.prototype = Object.create(Phaser.Scene.prototype);
  BootScene.prototype.constructor = BootScene;
  BootScene.prototype.preload = function () {
    GB.Assets.preload(this);
  };
  BootScene.prototype.create = function () {
    this.game.config.skipUnreadyShaders = false;   // on at start only so that the light shader can use it, see eralook.js
    try { if (GB.Render && GB.Render.initTextures) GB.Render.initTextures(this); } catch (e) {}
    try { if (GB.Fireworks && GB.Fireworks.ensureTextures) GB.Fireworks.ensureTextures(this); } catch (e) {}
    try { if (GB.Weapons && GB.Weapons.ensureWeaponTextures) GB.Weapons.ensureWeaponTextures(this); } catch (e) {}
    this.scene.start('TitleScene');
  };

  // ==================== TitleScene ====================
  function TitleScene() { Phaser.Scene.call(this, 'TitleScene'); }
  TitleScene.prototype = Object.create(Phaser.Scene.prototype);
  TitleScene.prototype.constructor = TitleScene;
  TitleScene.prototype.create = function () {
    setupCamera(this);
    if (GB._installTestHook) GB._installTestHook();
    this.guideOpen = false; this.shown = false;
    this.menuItems = [];
    var self = this, calm = (GB._calmMode != null ? !!GB._calmMode : calmDefault());
    GB._calmMode = calm;
    var unlimited = !!GB._unlimitedLives;
    GB._unlimitedLives = unlimited;
    musicSet('title');
    GB.Look.warmLight(this);

    this.add.rectangle(GEO.CX, 960, GEO.W, GEO.H, 0x060812, 1).setDepth(0);
    var heroKey = hasTex(this, 'title') ? 'title' : (hasTex(this, 'bg-ny') ? 'bg-ny' : null);
    // Ink-wash title: dark lettering on its paper, no fireworks. The wide picture keeps its left 38 percent clear.
    var ink = GB.LOCAL_ART && GB.LOCAL_ART.used.indexOf(GEO.LAND ? 'title-wide' : 'title') >= 0;
    var ux = function (x) { return (ink && GEO.LAND ? GEO.CX - GEO.VW * 0.31 : GEO.CX) + (x - 540); };
    var C = ink ? { title: '#16110E', sub: '#A3201A', best: '#16110E', go: 0xa3201a, btn: 0x211a16, shadow: '#F3E9D2' }
      : { title: '#FFD93D', sub: '#38E8FF', best: '#FFFFFF', go: 0x15803d, btn: 0x162032, shadow: '#000000' };
    if (heroKey) {
      coverImage(this, heroKey);
    }
    this.add.rectangle(GEO.CX, 960, GEO.W, GEO.H, 0x050712, ink ? 0 : (heroKey === 'title' ? 0.14 : 0.45)).setDepth(2);

    this.titleFw = GB.Fireworks && !ink ? GB.Fireworks.createEngine(this, { depth: 8, lightDepth: 3, calm: calm }) : null;
    this.fwCd = 0.2;

    // Title, subtitle, best score, era badges. The portrait ink picture has the dragon's coil at top left, so they sit right of it.
    var tx = ink && !GEO.LAND ? 700 : ux(540);
    textImage(this, 'title', 'GRIDBREAKER', C.title, ink ? 9 : 7, tx, 152, 'D57', C.shadow);
    textImage(this, 'subtitle', 'CLEAN POWER FIREWORKS FEVER', C.sub, 3, tx, 242, 'D57', C.shadow);
    textImage(this, 'best', 'BEST ' + bestGet(), C.best, 3, tx, 308, 'D57', C.shadow);
    try { if (GB.Overlays && GB.Overlays.drawBadges) GB.Overlays.drawBadges(this, clearedErasGet(), tx, 384); } catch (e) {}

    // Lower-middle calm dark band (y=1160..1620): Start Run + 2-column option grid
    makeButton(this, 'start', 'START RUN', ux(540), 1216, 680, 98, function () {
      audioUnlock(); audioPlay('start', 'ny');
      self.scene.start('PlayScene', { calmMode: calm, unlimitedLives: unlimited, muted: audioMuted() });
    }, C.go);

    makeButton(this, 'guide', 'GUIDE', ux(364), 1326, 328, 74, function () {
      audioUnlock(); audioPlay('toggle', 'ny');
      if (GB.Overlays && GB.Overlays.openGuide) { self.guideOpen = true; GB.Overlays.openGuide(self, function () { self.guideOpen = false; }); }
    }, C.btn);
    var muteBtn = makeButton(this, 'mute', audioMuted() ? 'SOUND: OFF' : 'SOUND: ON', ux(716), 1326, 328, 74, function () {
      audioUnlock(); audioSetMuted(!audioMuted()); muteBtn.setLabel(audioMuted() ? 'SOUND: OFF' : 'SOUND: ON');
    }, C.btn);

    var calmBtn = makeButton(this, 'calm', calm ? 'CALM: ON' : 'CALM: OFF', ux(364), 1414, 328, 74, function () {
      calm = !calm; GB._calmMode = calm; calmBtn.setLabel(calm ? 'CALM: ON' : 'CALM: OFF');
      if (self.titleFw) self.titleFw.setCalm(calm);
      audioPlay('toggle', 'ny');
    }, C.btn);
    var unlimitedBtn = makeButton(this, 'unlimited', unlimited ? 'LIVES: INF' : 'LIVES: 3', ux(716), 1414, 328, 74, function () {
      unlimited = !unlimited; GB._unlimitedLives = unlimited; unlimitedBtn.setLabel(unlimited ? 'LIVES: INF' : 'LIVES: 3'); audioPlay('toggle', 'ny');
    }, C.btn);

    var hcBtn = makeButton(this, 'highcontrast', GB._highContrast ? 'CONTRAST: HI' : 'CONTRAST: STD', ux(364), 1502, 328, 74, function () {
      if (GB._applyHighContrast) GB._applyHighContrast(!GB._highContrast);
      hcBtn.setLabel(GB._highContrast ? 'CONTRAST: HI' : 'CONTRAST: STD'); audioPlay('toggle', 'ny');
    }, C.btn);
    var trailsBtn = makeButton(this, 'trails', GB._trailsOff ? 'TRAILS: OFF' : 'TRAILS: ON', ux(716), 1502, 328, 74, function () {
      if (GB._applyTrailsOff) GB._applyTrailsOff(!GB._trailsOff);
      trailsBtn.setLabel(GB._trailsOff ? 'TRAILS: OFF' : 'TRAILS: ON'); audioPlay('toggle', 'ny');
    }, C.btn);

    if (blackoutUnlockedGet()) {
      makeButton(this, 'blackoutrun', 'BLACKOUT RUN', ux(540), 1588, 440, 68, function () {
        audioUnlock(); audioPlay('start', 'ny');
        self.scene.start('PlayScene', { calmMode: calm, unlimitedLives: false, blackoutMode: true, muted: audioMuted() });
      }, 0x991b1b);
    }
    var hintY = blackoutUnlockedGet() ? 1656 : 1588;
    this.add.rectangle(ux(540), hintY, 720, 48, 0x050712, 0.86).setDepth(54);
    textImage(this, 'hint', GEO.LAND ? 'ARROWS OR MOUSE MOVE, ENTER STARTS' : 'MOVE BAT: DRAG, MOUSE OR ARROWS', '#E8ECF4', 2, ux(540), hintY, 'D57');

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, function () { try { if (self.titleFw) self.titleFw.destroy(); } catch (e) {} });
    GB.Focus.attach(this, this.menuItems, function () { return !self.guideOpen; });
    if (GB._setLastState) GB._setLastState({ scene: 'TitleScene', calmMode: calm, unlimitedLives: unlimited, muted: audioMuted() });
  };
  TitleScene.prototype.update = function (time, delta) {
    if (this.shown) GB.Look.bakeAhead(this);
    else { this.shown = true; GB.Assets.fetchAll(); }
    var dt = Math.min((delta || 16) / 1000, 0.033);
    if (this.titleFw) {
      this.titleFw.update(dt);
      this.fwCd -= dt;
      if (this.fwCd <= 0) {
        this.fwCd = GB._calmMode ? 1.4 : 0.65;
        var types = ['peony', 'willow', 'ring', 'crackle', 'glitter'];
        var cols = [0xff4d6d, 0xffd93d, 0x38e8ff, 0x52ffb8, 0xc77dff];
        this.titleFw.burst(GEO.fx(160 + Math.random() * 760), 140 + Math.random() * 440, {
          type: types[Math.floor(Math.random() * types.length)],
          color: cols[Math.floor(Math.random() * cols.length)],
          scale: 1.0 + Math.random() * 0.45
        });
      }
    }
  };

  // ==================== EndScene (Fireworks Finale Replay!) ====================
  function EndScene() { Phaser.Scene.call(this, 'EndScene'); }
  EndScene.prototype = Object.create(Phaser.Scene.prototype);
  EndScene.prototype.constructor = EndScene;
  EndScene.prototype.create = function (data) {
    setupCamera(this);
    data = data || {};
    if (GB._installTestHook) GB._installTestHook();
    this.menuItems = [];
    var self = this, win = !!data.win;
    musicSet(win ? 'win' : 'title');

    this.add.rectangle(GEO.CX, 960, GEO.W, GEO.H, 0x060812, 1).setDepth(0);
    var bgKey = 'bg-' + (win ? 'asia' : data.era || 'ny');   // a lost run ends where the lights went out
    if (!hasTex(this, bgKey)) bgKey = null;
    if (bgKey) {
      coverImage(this, bgKey);
    }
    // V6: Bright celebratory win screen (0.18 light scrim on win vs 0.56 on blackout)
    this.add.rectangle(GEO.CX, 960, GEO.W, GEO.H, 0x050712, win ? 0.18 : 0.56).setDepth(2);

    this.endFw = GB.Fireworks ? GB.Fireworks.createEngine(this, { depth: 8, lightDepth: 3, calm: !!data.calmMode }) : null;
    this.fwCd = 0.05;
    this.endWin = win;
    if (this.endFw && win && !data.calmMode) {
      this.endFw.burst(GEO.fx(240), 260, { type: 'finale', color: 0xffd93d, scale: 1.7 });
      this.endFw.burst(GEO.fx(840), 290, { type: 'peony', color: 0x38e8ff, scale: 1.6 });
      this.endFw.burst(GEO.CX, 180, { type: 'willow', color: 0x52ffb8, scale: 1.8 });
    }

    // Huge celebratory title banner
    var titleBg = this.add.rectangle(GEO.CX, 224, 960, 124, 0x060914, win ? 0.72 : 0.85).setDepth(49);
    titleBg.setStrokeStyle(5, win ? 0xffd93d : 0xff4d6d, 1);
    textImage(this, 'endtitle', win ? '100% CLEAN GRID!' : 'BLACKOUT', win ? '#52FFB8' : '#FF4D6D', 6, GEO.CX, 224, 'D57', '#000000');

    // Clean translucent stat card
    var statCard = this.add.rectangle(GEO.CX, 505, 840, 344, 0x070a14, win ? 0.72 : 0.84).setDepth(49);
    statCard.setStrokeStyle(4, win ? 0x38e8ff : 0x64748b, 0.92);
    textImage(this, 'endscore', 'SCORE ' + GB.fmt(data.score || 0), '#FFFFFF', 5, GEO.CX, 392, 'D57', '#000000');
    textImage(this, 'endshare', 'CLEAN SHARE ' + (data.share || 0) + '%', '#FFD93D', 4, GEO.CX, 480, 'D57', '#000000');
    textImage(this, 'endcombo', 'BEST VOLLEY ' + GB.fmt(data.bestVolley || 0), '#38E8FF', 3, GEO.CX, 558, 'D57', '#000000');
    textImage(this, 'endbest', 'HIGH SCORE ' + GB.fmt(data.best || bestGet()), '#E2E8F0', 3, GEO.CX, 626, 'D57', '#000000');

    // V6: Six BIG phone-readable stage grade tiles (era code + scale-4 grade letter)
    var grades = data.grades || {};
    var ERA_SHORT = { ny: 'NY', niagara: 'NI', denmark: 'DK', europe: 'EU', vietnam: 'VN', asia: 'AS' };
    var GRADE_COL = { S: '#FFD93D', A: '#52FFB8', B: '#38E8FF', C: '#F97316' };
    var GRADE_BG = { S: 0x3b2c06, A: 0x0b3528, B: 0x0e2a45, C: 0x3b1d12 };
    var cleared = clearedErasGet();
    var cardW = 148, cardH = 144, gap = 16;
    var rowW = 6 * cardW + 5 * gap, startX = GEO.CX - rowW / 2 + cardW / 2;
    for (var gi = 0; gi < ORDER.length; gi++) {
      var eid = ORDER[gi], gVal = grades[eid] || (cleared.indexOf(eid) >= 0 ? 'A' : '-');
      var cx = startX + gi * (cardW + gap), cy = 842;
      var borderHex = GRADE_COL[gVal] || '#64748B';
      var borderInt = parseInt(borderHex.slice(1), 16) || 0x64748b;
      var tile = this.add.rectangle(cx, cy, cardW, cardH, GRADE_BG[gVal] || 0x111827, 0.92).setDepth(50);
      tile.setStrokeStyle(4, borderInt, 1);
      textImage(this, 'gr_e_' + eid, ERA_SHORT[eid] || eid.slice(0, 2).toUpperCase(), '#E2E8F0', 3, cx, cy - 38, 'D57', '#000000');
      textImage(this, 'gr_v_' + eid, gVal, borderHex, 5, cx, cy + 20, 'D57', '#000000');
    }

    (data.cards || []).forEach(function (c, i, all) {
      self.add.image(GEO.CX + (i - (all.length - 1) / 2) * 190, 1014, GB.CardArt.texture(self, c.id, c.lvl, 'chip', 380, 252)).setDisplaySize(176, 117).setDepth(50);
    });

    makeButton(this, 'again', 'PLAY AGAIN', GEO.CX, 1170, 640, 108, function () {
      audioUnlock(); self.scene.start('PlayScene', { calmMode: data.calmMode, unlimitedLives: !!data.unlimitedLives, blackoutMode: !!data.blackoutMode, muted: audioMuted() });
    }, 0x15803d);
    if (win || blackoutUnlockedGet()) {
      makeButton(this, 'blackoutrun', 'BLACKOUT RUN', GEO.CX, 1308, 640, 104, function () {
        audioUnlock(); self.scene.start('PlayScene', { calmMode: data.calmMode, unlimitedLives: false, blackoutMode: true, muted: audioMuted() });
      }, 0x991b1b);
    }
    makeButton(this, 'title', 'TITLE', GEO.CX, (win || blackoutUnlockedGet()) ? 1444 : 1308, 640, 104, function () {
      audioUnlock(); self.scene.start('TitleScene');
    }, 0x162032);

    GB.Focus.attach(this, this.menuItems);
    if (GB._setLastState) GB._setLastState({
      scene: 'EndScene', win: win, score: data.score || 0, share: data.share || 0,
      lives: data.lives || 0, bestCombo: data.bestCombo || 0, bestVolley: data.bestVolley || 0, cards: data.cards || [], cardPick: null, grades: grades,
      unlimitedLives: !!data.unlimitedLives, balls: 0, drops: 0, dropIds: [],
      enemies: 0, enemyIds: [], bricksRemaining: 0, activeEffects: [], boss: null, challenge: null,
      weapons: [], fusion: null, surge: 0, blackoutMode: !!data.blackoutMode,
      blackoutUnlocked: blackoutUnlockedGet(), clearedEras: clearedErasGet(), guideOpen: false, postcardEra: null
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, function () { try { if (self.endFw) self.endFw.destroy(); } catch (e) {} });
  };
  EndScene.prototype.update = function (time, delta) {
    var dt = Math.min((delta || 16) / 1000, 0.033);
    if (this.endFw) {
      this.endFw.update(dt);
      this.fwCd -= dt;
      if (this.fwCd <= 0) {
        this.fwCd = this.endWin ? (GB._calmMode ? 0.85 : 0.22) : 1.0;
        var cols = [0xff4d6d, 0xffd93d, 0x38e8ff, 0x52ffb8, 0xc77dff, 0xff7b29];
        var types = this.endWin ? ['finale', 'peony', 'willow', 'crackle', 'ring', 'palm'] : ['peony', 'willow'];
        this.endFw.burst(GEO.fx(110 + Math.random() * 860), 110 + Math.random() * 1250, {
          type: types[Math.floor(Math.random() * types.length)],
          color: cols[Math.floor(Math.random() * cols.length)],
          scale: this.endWin ? (1.2 + Math.random() * 0.7) : 0.85
        });
      }
    }
  };

  GB.Scenes = { BootScene: BootScene, TitleScene: TitleScene, EndScene: EndScene };
})();
