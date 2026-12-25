// Gridbreaker overlays: GB.Overlays — field guide (15 drops incl. rockets), era postcards, toasts, era badges.
// All labels via GB.Render.makeTextTexture (bitmap font, no system fonts, reused keys).
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO;
  function famHex(fam) { return (GB.FAMILY[fam] || GB.FAMILY.catch).fill; }
  function famInt(fam) { return parseInt(famHex(fam).slice(1), 16); }
  var ERA_CODES = { ny: 'NY', niagara: 'NI', denmark: 'DK', europe: 'EU', vietnam: 'VN', asia: 'AS' };
  var ERA_ORDER_FALLBACK = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];
  var activeGuide = null, activePostcard = null, activeToast = null;

  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function destroyObj(o) { if (o && o.destroy) safe(function () { o.destroy(); }); }
  function destroyList(list) { if (!list) return; for (var i = 0; i < list.length; i++) destroyObj(list[i]); list.length = 0; }
  function setDepth(o, d) { if (o && o.setDepth) safe(function () { o.setDepth(d); }); return o; }
  function setStroke(o, w, c) { if (o && o.setStrokeStyle) safe(function () { o.setStrokeStyle(w, c, 1); }); return o; }
  function hasTex(scene, key) { return safe(function () { return !!(scene && scene.textures && scene.textures.exists(key)); }) || false; }
  function hexInt(h, fallback) {
    if (typeof h === 'number') return h;
    var n = parseInt(String(h || '').replace('#', ''), 16);
    return isNaN(n) ? fallback : n;
  }
  function makeRect(scene, list, x, y, w, h, color, alpha, depth, strokeColor, strokeW) {
    var o = safe(function () { return scene.add.rectangle(x, y, w, h, color, alpha == null ? 1 : alpha); });
    if (!o) return null;
    setDepth(o, depth);
    if (strokeColor != null) setStroke(o, strokeW || 3, strokeColor);
    if (list) list.push(o);
    return o;
  }
  function makeImage(scene, list, key, x, y, w, h, depth, fallbackColor) {
    if (key && hasTex(scene, key)) {
      var img = safe(function () { return scene.add.image(x, y, key); });
      if (img) {
        if (w && h && img.setDisplaySize) safe(function () { img.setDisplaySize(w, h); });
        setDepth(img, depth);
        if (list) list.push(img);
        return img;
      }
    }
    return makeRect(scene, list, x, y, w || 100, h || 50, fallbackColor != null ? fallbackColor : 0x1c2733, 1, depth);
  }
  function makeText(scene, list, hint, text, color, scale, x, y, depth) {
    var t = String(text == null ? '' : text).toUpperCase();
    if (GB.Render && GB.Render.makeTextTexture && scene.add && scene.add.image) {
      var cleanHint = String(hint || 't').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 't';
      var key = 'ov_tex_' + cleanHint;
      safe(function () { GB.Render.makeTextTexture(scene, key, t, color || '#FFFFFF', scale || 3, 'D57'); });
      var img = safe(function () { return scene.add.image(x, y, key); });
      if (img) { setDepth(img, depth); if (list) list.push(img); return img; }
    }
    return null;
  }
  function makeInteractive(o, cb) {
    if (!o) return;
    if (o.setInteractive) safe(function () { o.setInteractive({ useHandCursor: true }); });
    if (o.on) safe(function () { o.on(Phaser.Input.Events.POINTER_DOWN, cb); });
  }
  function addKey(scene, eventName, handler, store) {
    var kb = scene && scene.input && scene.input.keyboard;
    if (!kb || typeof kb.on !== 'function') return null;
    safe(function () { kb.on(eventName, handler); });
    var rec = { kb: kb, eventName: eventName, handler: handler };
    if (store) store.push(rec);
    return rec;
  }
  function removeKeys(store) {
    if (!store) return;
    for (var i = 0; i < store.length; i++) {
      var r = store[i];
      if (r.kb && r.kb.off) safe(function () { r.kb.off(r.eventName, r.handler); });
    }
    store.length = 0;
  }
  function cancelTimer(timer) { if (timer && timer.remove) safe(function () { timer.remove(false); }); }
  function onShutdown(scene, fn) {
    var ev = scene && scene.events;
    if (!ev) return null;
    if (ev.once) safe(function () { ev.once(Phaser.Scenes.Events.SHUTDOWN, fn); });
    return { ev: ev, fn: fn };
  }
  function offShutdown(rec) { if (rec && rec.ev && rec.ev.off) safe(function () { rec.ev.off(Phaser.Scenes.Events.SHUTDOWN, rec.fn); }); }
  function addPointer(scene, fn) {
    var inp = scene && scene.input;
    if (!inp || typeof inp.on !== 'function') return null;
    safe(function () { inp.on(Phaser.Input.Events.POINTER_DOWN, fn); });
    return { inp: inp, fn: fn };
  }
  function removePointer(rec) { if (rec && rec.inp && rec.inp.off) safe(function () { rec.inp.off(Phaser.Input.Events.POINTER_DOWN, rec.fn); }); }

  // ---------- 1. Field guide ----------
  function openGuide(scene, onClose) {
    if (activeGuide) closeGuide();
    var objects = [], keys = [], shutRec = null, closed = false;
    var handle = { objects: objects, close: function () { close(); }, destroy: function () { close(); } };
    function cleanup() { offShutdown(shutRec); shutRec = null; destroyList(objects); removeKeys(keys); }
    function close() {
      if (closed) return;
      closed = true;
      if (activeGuide === handle) activeGuide = null;
      cleanup();
      if (onClose) safe(function () { onClose(); });
    }
    handle._close = close;
    handle._cleanupOnly = function () { if (closed) return; closed = true; if (activeGuide === handle) activeGuide = null; cleanup(); };
    activeGuide = handle;
    if (!scene || !scene.add) return handle;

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
        safe(function () { objects.push(scene.add.image(cellX - cellW / 2 + 85, cellY, 'drops_ny', id).setDisplaySize(144, 96).setDepth(DEPTH + 2)); });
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
    makeInteractive(btn, close);
    makeText(scene, objects, 'guide_hint', GEO.LAND ? 'ENTER OR ESC CLOSES' : 'ESC OR TAP CLOSE', '#BCBCBC', 2, GEO.CX, 1812, DEPTH + 1);
    function closeKey(e) { GB.Focus.eat(e); close(); }
    ['ESC', 'ENTER', 'SPACE', 'G', 'P'].forEach(function (k) { addKey(scene, 'keydown-' + k, closeKey, keys); });
    shutRec = onShutdown(scene, handle._cleanupOnly);
    return handle;
  }
  function closeGuide() { if (activeGuide && activeGuide._close) activeGuide._close(); }

  // ---------- 2. Era postcard ----------
  function showPostcard(scene, eraId, onDone) {
    if (activePostcard) dismissPostcard();
    var objects = [], keys = [], done = false, dismissed = false, timer = null, shutRec = null, pointerRec = null;
    var handle = { objects: objects, dismiss: function () { dismiss(); }, close: function () { dismiss(); }, destroy: function () { dismiss(); } };
    function cleanup() { cancelTimer(timer); removePointer(pointerRec); offShutdown(shutRec); removeKeys(keys); destroyList(objects); }
    function fireDone() { if (done) return; done = true; if (onDone) safe(function () { onDone(); }); }
    function dismiss() { if (dismissed) return; dismissed = true; if (activePostcard === handle) activePostcard = null; cleanup(); fireDone(); }
    function cleanupOnly() { if (dismissed) return; dismissed = true; if (activePostcard === handle) activePostcard = null; cleanup(); }
    handle._dismiss = dismiss; handle._cleanupOnly = cleanupOnly;
    activePostcard = handle;
    if (!scene || !scene.add) { fireDone(); return handle; }

    var DEPTH = 88;
    var era = (GB.ERAS && GB.ERAS[eraId]) || {};
    var blocker = makeRect(scene, objects, GEO.CX, 960, GEO.W, GEO.H, 0x000000, 0.35, DEPTH);
    makeInteractive(blocker, dismiss);
    var frame = makeRect(scene, objects, GEO.CX, 935, 920, 740, 0x0b0e18, 0.96, DEPTH + 1, 0xffd93d, 4);
    makeInteractive(frame, dismiss);
    var artKey = hasTex(scene, 'bg-' + eraId) ? ('bg-' + eraId) : ('postcard-' + eraId);
    makeImage(scene, objects, artKey, GEO.CX, 820, 840, 440, DEPTH + 2, hexInt(era.bg, 0x1c2733));
    makeText(scene, objects, 'postcard_name', era.name || String(eraId || '').toUpperCase(), '#FFFFFF', 4, GEO.CX, 1095, DEPTH + 3);
    var cue = String(era.ruleCue || '').toUpperCase();
    var cueW = Math.max(320, Math.min(840, cue.length * 22 + 90));
    makeRect(scene, objects, GEO.CX, 1170, cueW, 60, 0xffd93d, 1, DEPTH + 2);
    if (cue) makeText(scene, objects, 'postcard_cue', cue, '#000000', 3, GEO.CX, 1170, DEPTH + 3);
    makeText(scene, objects, 'postcard_skip', 'TAP OR SPACE TO PLAY', '#BCBCBC', 2, GEO.CX, 1248, DEPTH + 3);
    addKey(scene, 'keydown-SPACE', function (e) { GB.Focus.eat(e); dismiss(); }, keys);
    addKey(scene, 'keydown-ENTER', function (e) { GB.Focus.eat(e); dismiss(); }, keys);
    pointerRec = addPointer(scene, dismiss);
    shutRec = onShutdown(scene, cleanupOnly);
    var ms = (GB.CONFIG && GB.CONFIG.postcardMs) || 1600;
    if (scene.time && scene.time.delayedCall) timer = safe(function () { return scene.time.delayedCall(ms, dismiss); });
    return handle;
  }
  function dismissPostcard() { if (activePostcard && activePostcard._dismiss) activePostcard._dismiss(); }

  // ---------- 3. Toast (dock-level band y=1718: never overlaps bricks, bosses, challenges, or callout lane) ----------
  function showToast(scene, text, family) {
    if (activeToast) { var old = activeToast; activeToast = null; old._cleanupOnly(); }
    var objects = [], timer = null, gone = false, shutRec = null;
    var handle = { objects: objects, destroy: function () { cleanupOnly(); }, close: function () { cleanupOnly(); } };
    function cleanupOnly() { if (gone) return; gone = true; if (activeToast === handle) activeToast = null; cancelTimer(timer); offShutdown(shutRec); destroyList(objects); }
    handle._cleanupOnly = cleanupOnly;
    activeToast = handle;
    if (!scene || !scene.add) return handle;
    var DEPTH = 82;
    var look = GB.FAMILY[family], border = look ? famInt(family) : 0xffd93d;
    var t = String(text == null ? '' : text).toUpperCase().slice(0, 32);
    var w = Math.max(260, Math.min(920, t.length * 14 + 54));
    makeRect(scene, objects, GEO.CX, 1632, w, 46, look ? look.toastBg : 0x090b12, 0.94, DEPTH, border, 4);
    makeText(scene, objects, 'toast', t, '#FFFFFF', 2, GEO.CX, 1632, DEPTH + 1);
    shutRec = onShutdown(scene, cleanupOnly);
    var ms = (GB.CONFIG && GB.CONFIG.toastMs) || 1200;
    if (scene.time && scene.time.delayedCall) timer = safe(function () { return scene.time.delayedCall(ms, cleanupOnly); });
    return handle;
  }

  // ---------- 4. Era-clear badges ----------
  function drawBadges(scene, clearedEras, x, y) {
    var objects = [], gone = false, shutRec = null;
    var handle = { objects: objects, destroy: function () { cleanupOnly(); }, close: function () { cleanupOnly(); } };
    function cleanupOnly() { if (gone) return; gone = true; offShutdown(shutRec); destroyList(objects); }
    handle._cleanupOnly = cleanupOnly;
    if (!scene || !scene.add) return handle;
    var DEPTH = 52;
    var order = (GB.ERA_ORDER && GB.ERA_ORDER.length) ? GB.ERA_ORDER : ERA_ORDER_FALLBACK;
    var cleared = {};
    if (Array.isArray(clearedEras)) clearedEras.forEach(function (v) { if (v) cleared[String(v)] = true; });
    var cx = x == null ? GEO.CX : x, cy = y == null ? 960 : y;
    var size = 62, gap = 12, n = Math.min(6, order.length);
    var startX = cx - (n * size + (n - 1) * gap) / 2 + size / 2;
    for (var i = 0; i < n; i++) {
      var eraId = order[i], isCleared = !!cleared[eraId];
      var bx = startX + i * (size + gap);
      if (isCleared) {
        makeRect(scene, objects, bx, cy, size, size, 0xffd93d, 1, DEPTH, 0xffffff, 3);
        makeText(scene, objects, 'badge_' + eraId, ERA_CODES[eraId] || eraId.slice(0, 2).toUpperCase(), '#111111', 3, bx, cy, DEPTH + 1);
      } else {
        makeRect(scene, objects, bx, cy, size, size, 0x161a24, 0.92, DEPTH, 0x555c6e, 3);
        makeText(scene, objects, 'badge_' + eraId, ERA_CODES[eraId] || eraId.slice(0, 2).toUpperCase(), '#8890A4', 3, bx, cy, DEPTH + 1);
      }
    }
    shutRec = onShutdown(scene, cleanupOnly);
    return handle;
  }

  GB.Overlays = {
    openGuide: openGuide,
    closeGuide: closeGuide,
    showPostcard: showPostcard,
    dismissPostcard: dismissPostcard,
    showToast: showToast,
    drawBadges: drawBadges
  };
})();
