// Keyboard focus for menus, plus the pause menu. Arrow keys or Tab move a ring, Enter or Space presses.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, UI = GB.UI;

  // One key press must do one thing: whoever handles it first marks the DOM event.
  function eat(e) { if (e) e._gbEaten = true; }
  function eaten(e) { return !!(e && e._gbEaten); }

  // items: [{ btn, cb }] where btn comes from UI.makeButton. enabled() false suspends the ring (a guide is on top).
  function attach(scene, items, enabled) {
    var idx = 0, ring = scene.add.rectangle(0, 0, 10, 10, 0, 0).setDepth((items[0].btn.depth || 50) + 6);
    function place() {
      var r = items[idx].btn.rect;
      ring.setPosition(r.x, r.y).setSize(r.width + 24, r.height + 24).setStrokeStyle(8, 0xffd93d, 1);
      ring.setOrigin(0.5, 0.5);
    }
    function nearest(dx, dy) {
      var from = items[idx].btn.rect, best = -1, bestCost = Infinity;
      items.forEach(function (it, i) {
        var ox = it.btn.rect.x - from.x, oy = it.btn.rect.y - from.y;
        var along = ox * dx + oy * dy, across = Math.abs(ox * dy) + Math.abs(oy * dx);
        if (i === idx || along <= 4) return;
        var cost = along + across * 2;
        if (cost < bestCost) { bestCost = cost; best = i; }
      });
      if (best >= 0) { idx = best; place(); UI.audioPlay('toggle', 'ny'); }
    }
    function onKey(e) {
      if (eaten(e) || (enabled && !enabled())) return;
      var c = e.code;
      if (c === 'ArrowUp' || c === 'KeyW') nearest(0, -1);
      else if (c === 'ArrowDown' || c === 'KeyS') nearest(0, 1);
      else if (c === 'ArrowLeft' || c === 'KeyA') nearest(-1, 0);
      else if (c === 'ArrowRight' || c === 'KeyD') nearest(1, 0);
      else if (c === 'Tab') { idx = (idx + (e.shiftKey ? items.length - 1 : 1)) % items.length; place(); }
      else if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && !e.repeat) { eat(e); UI.audioUnlock(); items[idx].cb(); }
      else return;
      if (e.preventDefault) e.preventDefault();
      eat(e);
    }
    function destroy() {
      scene.events.off(Phaser.Scenes.Events.SHUTDOWN, destroy);
      try { scene.input.keyboard.off('keydown', onKey); ring.destroy(); } catch (err) {}
    }
    scene.input.keyboard.on('keydown', onKey);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, destroy);
    place();
    return { destroy: destroy };
  }

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(function () {});
    } catch (e) {}
  }

  // Pause menu for PlayScene. Returns { close }.
  function openPause(scene, actions) {
    var D = 90, objects = [], items = [], cx = GEO.CX;
    objects.push(scene.add.rectangle(cx, 960, GEO.W, GEO.H, 0x04060c, 0.78).setDepth(D).setInteractive());
    var frame = scene.add.rectangle(cx, 930, 860, 1060, 0x0b0e18, 0.98).setDepth(D + 1);
    frame.setStrokeStyle(5, 0xffd93d, 1); objects.push(frame);
    objects.push(UI.textImage(scene, 'pausetitle', 'PAUSED', '#FFD93D', 7, cx, 510, 'D57', '#000000').setDepth(D + 2));
    function add(label, text, y, cb, fill) {
      var b = UI.makeButton(scene, label, text, cx, y, 620, 92, cb, fill, D + 2);
      items.push({ btn: b, cb: cb });
      return b;
    }
    add('p_resume', 'RESUME', 640, actions.resume, 0x15803d);
    add('p_restart', 'RESTART RUN', 760, actions.restart);
    add('p_guide', 'GUIDE', 880, actions.guide);
    var sound = add('p_sound', UI.audioMuted() ? 'SOUND: OFF' : 'SOUND: ON', 1000, actions.sound);
    var calm = add('p_calm', scene.calmMode ? 'CALM: ON' : 'CALM: OFF', 1120, function () {
      actions.calm(); calm.setLabel(scene.calmMode ? 'CALM: ON' : 'CALM: OFF');
    });
    add('p_quit', 'QUIT TO TITLE', 1240, actions.quit, 0x7f1d1d);
    objects.push(UI.textImage(scene, 'pausehint', 'ARROWS AND ENTER, P RESUMES', '#BCBCBC', 2, cx, 1390, 'D57').setDepth(D + 2));
    var focus = attach(scene, items, function () { return !scene.guideOpen; });
    return {
      refreshSound: function () { sound.setLabel(UI.audioMuted() ? 'SOUND: OFF' : 'SOUND: ON'); },
      close: function () {
        focus.destroy();
        items.forEach(function (it) { it.btn.destroy(); });
        objects.forEach(function (o) { if (o) o.destroy(); });
      }
    };
  }

  // Key legend in the left margin; hidden when the window is too narrow for it.
  function keyLegend(scene) {
    if (!GEO.LAND) return null;
    var rows = [['ARROWS', 'MOVE'], ['SHIFT', 'SLOW'], ['SPACE', 'SURGE'], ['P', 'PAUSE'], ['G', 'GUIDE'], ['M', 'SOUND'], ['F', 'FULL SCREEN']];
    var objs = [], x = GEO.FX0 - 36 - 200;
    rows.forEach(function (r, i) {
      objs.push(UI.textImage(scene, 'lk' + i, r[0], '#FFD93D', 4, x, 620 + i * 120, 'D57').setDepth(90));
      objs.push(UI.textImage(scene, 'la' + i, r[1], '#D6DCE8', 3, x, 666 + i * 120, 'D57').setDepth(90));
    });
    var shownFor = '';
    return { update: function () {   // only while the game is paused
      var now = GEO.VW + (scene.pauseMenu ? 'p' : '');
      if (shownFor === now) return;
      shownFor = now;
      var show = !!scene.pauseMenu && (GEO.VW - (GEO.FX1 - GEO.FX0)) / 2 - 36 >= 320;
      objs.forEach(function (o) { o.setVisible(show); });
    } };
  }

  GB.Focus = { attach: attach, eat: eat, eaten: eaten, toggleFullscreen: toggleFullscreen, openPause: openPause, keyLegend: keyLegend };
})();
