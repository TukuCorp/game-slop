// Gridbreaker overlays: GB.Overlays — field guide, toasts, era badges.
// All labels via GB.Render.makeTextTexture (bitmap font, no system fonts, reused keys).
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO;
  function famInt(fam) { return parseInt(GB.FAMILY[fam].fill.slice(1), 16); }
  var activeGuide = null, activeToast = null;   // each is the function that takes it off the screen
  var SHUTDOWN = Phaser.Scenes.Events.SHUTDOWN;

  function makeRect(scene, list, x, y, w, h, color, alpha, depth, strokeColor, strokeW) {
    var o = scene.add.rectangle(x, y, w, h, color, alpha).setDepth(depth);
    if (strokeColor != null) o.setStrokeStyle(strokeW, strokeColor, 1);
    list.push(o);
    return o;
  }
  function makeText(scene, list, hint, text, color, scale, x, y, depth) {
    var key = 'ov_tex_' + hint;
    GB.Render.makeTextTexture(scene, key, String(text).toUpperCase(), color, scale);
    list.push(scene.add.image(x, y, key).setDepth(depth));
  }
  function destroyAll(list) { list.forEach(function (o) { o.destroy(); }); }

  // ---------- 1. Field guide ----------
  function openGuide(scene, onClose) {
    closeGuide();
    var objects = [], KEYS = ['ESC', 'ENTER', 'SPACE', 'G', 'P'];
    function cleanup() {
      activeGuide = null;
      scene.events.off(SHUTDOWN, cleanup);
      KEYS.forEach(function (k) { scene.input.keyboard.off('keydown-' + k, closeKey); });
      destroyAll(objects);
    }
    function close() { if (activeGuide !== close) return; cleanup(); onClose(); }
    function closeKey(e) { GB.Focus.eat(e); close(); }
    activeGuide = close;

    var DEPTH = 110;   // above the pause menu (90 to 98)
    makeRect(scene, objects, GEO.CX, 960, GEO.W, GEO.H, 0x090b12, 0.96, DEPTH).setInteractive();   // stops clicks reaching what is below
    var cols = GEO.LAND ? 4 : 2, cellW = GEO.LAND ? 620 : 490;
    GB.Look.ensureEra(scene, 'ny');
    makeText(scene, objects, 'guide_title', 'FIELD GUIDE', '#FFD93D', 4, GEO.CX, 82, DEPTH + 1);

    // Two groups, same capsules as on the field: catch the green round ones, dodge the red spiked ones.
    var y = 190;
    ['catch', 'dodge'].forEach(function (fam) {
      var ids = GB.DROP_IDS.filter(function (id) { return GB.DROPS[id].family === fam; });
      makeRect(scene, objects, GEO.CX, y, cols * (cellW + 10) - 10, 78, famInt(fam), 1, DEPTH + 1, 0xffffff, 3);
      makeText(scene, objects, 'fam_' + fam, fam === 'catch' ? 'CATCH - GREEN AND ROUND' : 'DODGE - RED AND SPIKED', '#FFFFFF', 4, GEO.CX, y, DEPTH + 3);
      ids.forEach(function (id, i) {
        var drop = GB.DROPS[id], cellX = GEO.CX + (i % cols - (cols - 1) / 2) * (cellW + 10), cellY = y + 138 + Math.floor(i / cols) * 164;
        makeRect(scene, objects, cellX, cellY, cellW, 144, 0x151924, 0.96, DEPTH + 1, famInt(fam), 3);
        objects.push(scene.add.image(cellX - cellW / 2 + 85, cellY, 'drops_ny', id).setDisplaySize(144, 96).setDepth(DEPTH + 2));
        makeText(scene, objects, 'drop_' + id, String(drop.name).slice(0, 18), '#FFFFFF', GEO.LAND ? 3 : 2, cellX + 72, cellY - 22, DEPTH + 3);
        makeText(scene, objects, 'fx_' + id, String(drop.effect).slice(0, 24), fam === 'catch' ? '#86EFAC' : '#FCA5A5', GEO.LAND ? 3 : 2, cellX + 72, cellY + 22, DEPTH + 3);
      });
      y += 138 + Math.ceil(ids.length / cols) * 164;
    });
    makeRect(scene, objects, GEO.CX, y, cols * (cellW + 10) - 10, 60, 0x2f6bff, 1, DEPTH + 1, 0xffffff, 3);
    makeText(scene, objects, 'how_title', 'SCORE - MW X MULT', '#FFFFFF', 4, GEO.CX, y, DEPTH + 3);
    ['BRICKS ADD MW - BALL HITS ADD MULT', 'THE BAT BANKS MW X MULT TOWARD DEMAND', 'MISS THE DEMAND OF AN ERA AND LOSE A LIFE', 'PICK A CARD AGAIN TO LEVEL IT UP'].forEach(function (line, i) {
      makeText(scene, objects, 'how_' + i, line, '#E2E8F0', 3, GEO.CX, y + 62 + i * 44, DEPTH + 3);
    });

    var btn = makeRect(scene, objects, GEO.CX, 1730, 360, 84, 0x10b981, 1, DEPTH + 2, 0xffffff, 3);
    makeText(scene, objects, 'guide_close', 'CLOSE', '#000000', 4, GEO.CX, 1730, DEPTH + 3);
    btn.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.POINTER_DOWN, close);
    makeText(scene, objects, 'guide_hint', GEO.LAND ? 'ENTER OR ESC CLOSES' : 'ESC OR TAP CLOSE', '#BCBCBC', 2, GEO.CX, 1812, DEPTH + 1);
    KEYS.forEach(function (k) { scene.input.keyboard.on('keydown-' + k, closeKey); });
    scene.events.once(SHUTDOWN, cleanup);
  }
  function closeGuide() { if (activeGuide) activeGuide(); }

  // ---------- 2. Toast (dock-level band y=1718: never overlaps bricks, bosses, challenges, or callout lane) ----------
  function showToast(scene, text, family) {
    if (activeToast) activeToast();
    var objects = [], DEPTH = 82, look = GB.FAMILY[family];
    var t = String(text == null ? '' : text).slice(0, 32);
    var w = Math.max(260, Math.min(920, t.length * 14 + 54));
    makeRect(scene, objects, GEO.CX, 1632, w, 46, look ? look.toastBg : 0x090b12, 0.94, DEPTH, look ? famInt(family) : 0xffd93d, 4);
    makeText(scene, objects, 'toast', t, '#FFFFFF', 2, GEO.CX, 1632, DEPTH + 1);
    var timer = scene.time.delayedCall(GB.CONFIG.toastMs, cleanup);
    function cleanup() { activeToast = null; timer.remove(false); scene.events.off(SHUTDOWN, cleanup); destroyAll(objects); }
    scene.events.once(SHUTDOWN, cleanup);
    activeToast = cleanup;
  }

  // ---------- 3. Era-clear badges: they stay until the scene ends ----------
  function drawBadges(scene, clearedEras, x, y) {
    var DEPTH = 52, size = 62, gap = 12, n = GB.ERA_ORDER.length;
    var startX = x - (n * size + (n - 1) * gap) / 2 + size / 2;
    GB.ERA_ORDER.forEach(function (eraId, i) {
      var on = clearedEras.indexOf(eraId) >= 0, bx = startX + i * (size + gap);
      makeRect(scene, [], bx, y, size, size, on ? 0xffd93d : 0x161a24, on ? 1 : 0.92, DEPTH, on ? 0xffffff : 0x555c6e, 3);
      makeText(scene, [], 'badge_' + eraId, GB.ERA_CODES[eraId], on ? '#111111' : '#8890A4', 3, bx, y, DEPTH + 1);
    });
  }

  GB.Overlays = {
    openGuide: openGuide,
    closeGuide: closeGuide,
    showToast: showToast,
    drawBadges: drawBadges
  };
})();
