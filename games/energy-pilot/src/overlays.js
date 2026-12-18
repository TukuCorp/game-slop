// Gridbreaker overlays: GB.Overlays — field guide (15 drops incl. rockets), era postcards, toasts, era badges.
// All labels via GB.Render.makeTextTexture (bitmap font, no system fonts, reused keys).
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var FAM_HEX = { catch: '#10B981', dodge: '#DC2626', gamble: '#F59E0B' };
  var FAM_INT = { catch: 0x10b981, dodge: 0xdc2626, gamble: 0xf59e0b };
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

    var DEPTH = 90;
    makeRect(scene, objects, 540, 960, 1080, 1920, 0x090b12, 0.96, DEPTH);
    makeText(scene, objects, 'guide_title', 'WEAPONS AND POWER-UPS', '#FFD93D', 4, 540, 82, DEPTH + 1);

    // 3 Family hero cards
    var fams = [
      { key: 'fam-clean', label: 'WEAPONS', family: 'catch' },
      { key: 'fam-trouble', label: 'DODGE', family: 'dodge' },
      { key: 'fam-gamble', label: 'GAMBLE', family: 'gamble' }
    ];
    for (var f = 0; f < fams.length; f++) {
      var cx = 216 + f * 324;
      makeRect(scene, objects, cx, 232, 290, 136, FAM_INT[fams[f].family], 1, DEPTH + 1, FAM_INT[fams[f].family], 4);
      makeImage(scene, objects, fams[f].key, cx, 232, 290, 136, DEPTH + 2, FAM_INT[fams[f].family]);
      makeText(scene, objects, 'fam_' + fams[f].family, fams[f].label, FAM_HEX[fams[f].family], 3, cx, 326, DEPTH + 3);
    }

    // 15 drops (2 columns x 8 rows)
    var ids = (GB.DROP_IDS && GB.DROP_IDS.length) ? GB.DROP_IDS : Object.keys(GB.DROPS || {});
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], drop = (GB.DROPS && GB.DROPS[id]) || {};
      var col = i % 2, row = Math.floor(i / 2);
      var cellX = col === 0 ? 280 : 800;
      var cellY = 436 + row * 144;
      var famInt = id === 'rockets' ? 0xff4d6d : (FAM_INT[drop.family] != null ? FAM_INT[drop.family] : 0xffd23f);
      makeRect(scene, objects, cellX, cellY, 470, 124, 0x151924, 0.96, DEPTH + 1, famInt, 2);
      var iconKey = hasTex(scene, 'icon-' + id) ? ('icon-' + id) : 'drops_ny';
      var iconImg = (iconKey === 'drops_ny' && hasTex(scene, 'drops_ny'))
        ? safe(function () { var im = scene.add.image(cellX - 168, cellY, 'drops_ny', id).setDisplaySize(104, 52).setDepth(DEPTH + 2); objects.push(im); return im; })
        : makeImage(scene, objects, iconKey, cellX - 168, cellY, 104, 52, DEPTH + 2, famInt);
      makeText(scene, objects, 'drop_' + id, String(drop.name || id).slice(0, 18), '#FFFFFF', 2, cellX + 52, cellY - 22, DEPTH + 3);
      makeText(scene, objects, 'fx_' + id, String(drop.effect || '').slice(0, 24), id === 'rockets' ? '#FFD93D' : (FAM_HEX[drop.family] || '#FFD23F'), 2, cellX + 52, cellY + 20, DEPTH + 3);
    }

    var btn = makeRect(scene, objects, 540, 1730, 360, 84, 0x10b981, 1, DEPTH + 2, 0xffffff, 3);
    makeText(scene, objects, 'guide_close', 'CLOSE', '#000000', 4, 540, 1730, DEPTH + 3);
    makeInteractive(btn, close);
    makeText(scene, objects, 'guide_hint', 'ESC OR TAP CLOSE', '#BCBCBC', 2, 540, 1812, DEPTH + 1);
    addKey(scene, 'keydown-ESC', close, keys);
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
    var blocker = makeRect(scene, objects, 540, 960, 1080, 1920, 0x000000, 0.35, DEPTH);
    makeInteractive(blocker, dismiss);
    var frame = makeRect(scene, objects, 540, 935, 920, 740, 0x0b0e18, 0.96, DEPTH + 1, 0xffd93d, 4);
    makeInteractive(frame, dismiss);
    var artKey = hasTex(scene, 'bg-' + eraId) ? ('bg-' + eraId) : ('postcard-' + eraId);
    makeImage(scene, objects, artKey, 540, 820, 840, 440, DEPTH + 2, hexInt(era.bg, 0x1c2733));
    makeText(scene, objects, 'postcard_name', era.name || String(eraId || '').toUpperCase(), '#FFFFFF', 4, 540, 1095, DEPTH + 3);
    var cue = String(era.ruleCue || '').toUpperCase();
    var cueW = Math.max(320, Math.min(840, cue.length * 22 + 90));
    makeRect(scene, objects, 540, 1170, cueW, 60, 0xffd93d, 1, DEPTH + 2);
    if (cue) makeText(scene, objects, 'postcard_cue', cue, '#000000', 3, 540, 1170, DEPTH + 3);
    makeText(scene, objects, 'postcard_skip', 'TAP OR SPACE TO PLAY', '#BCBCBC', 2, 540, 1248, DEPTH + 3);
    addKey(scene, 'keydown-SPACE', dismiss, keys);
    addKey(scene, 'keydown-ENTER', dismiss, keys);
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
    var border = FAM_INT[family] != null ? FAM_INT[family] : 0xffd93d;
    var t = String(text == null ? '' : text).toUpperCase().slice(0, 32);
    var w = Math.max(260, Math.min(920, t.length * 14 + 54));
    makeRect(scene, objects, 540, 1718, w, 46, 0x090b12, 0.94, DEPTH, border, 3);
    makeText(scene, objects, 'toast', t, '#FFFFFF', 2, 540, 1718, DEPTH + 1);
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
    var cx = x == null ? 540 : x, cy = y == null ? 960 : y;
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
