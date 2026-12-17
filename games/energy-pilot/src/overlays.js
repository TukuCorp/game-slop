// Gridbreaker overlays: GB.Overlays — field guide, era postcards, toasts, era badges.
// All labels via GB.Render.makeTextTexture (bitmap font, no system fonts).
// Canvas + WebGL safe: plain rectangles/images only, defensive against sparse scenes.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var seq = 0;
  var FAM_HEX = { catch: '#10B981', dodge: '#DC2626', gamble: '#F59E0B' };
  var FAM_INT = { catch: 0x10b981, dodge: 0xdc2626, gamble: 0xf59e0b };
  var ERA_CODES = { ny: 'NY', niagara: 'NI', denmark: 'DK', europe: 'EU', vietnam: 'VN', asia: 'AS' };
  var ERA_ORDER_FALLBACK = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];
  var activeGuide = null, activePostcard = null, activeToast = null;

  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  function destroyObj(o) { if (o && o.destroy) safe(function () { o.destroy(); }); }
  function destroyList(list) {
    if (!list) return;
    for (var i = 0; i < list.length; i++) destroyObj(list[i]);
    list.length = 0;
  }
  function setDepth(o, d) { if (o && o.setDepth) safe(function () { o.setDepth(d); }); return o; }
  function setStroke(o, w, c) { if (o && o.setStrokeStyle) safe(function () { o.setStrokeStyle(w, c, 1); }); return o; }
  function hasTex(scene, key) {
    return safe(function () { return !!(scene && scene.textures && scene.textures.exists && scene.textures.exists(key)); }) || false;
  }
  function hexInt(h, fallback) {
    if (typeof h === 'number') return h;
    var m = String(h || '').replace('#', '');
    var n = parseInt(m, 16);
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
    return makeRect(scene, list, x, y, w || 112, h || 56, fallbackColor != null ? fallbackColor : 0x1c2733, 1, depth);
  }
  function makeText(scene, list, hint, text, color, scale, x, y, depth) {
    var t = String(text == null ? '' : text).toUpperCase();
    var img = null;
    if (GB.Render && GB.Render.makeTextTexture && scene.add && scene.add.image) {
      // Reuse deterministic texture keys so mobile Safari never leaks Canvas/WebGL textures on repeated toasts/overlays.
      var cleanHint = String(hint || 't').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 't';
      var key = 'ov_tex_' + cleanHint;
      safe(function () { GB.Render.makeTextTexture(scene, key, t, color || '#FFFFFF', scale || 3, 'D57'); });
      img = safe(function () { return scene.add.image(x, y, key); });
      if (img) {
        setDepth(img, depth);
        if (list) list.push(img);
        return img;
      }
    }
    // No system-font fallback: labels are always bitmap textures.
    return null;
  }
  function makeInteractive(o, cb) {
    if (!o) return;
    if (o.setInteractive) safe(function () { o.setInteractive({ useHandCursor: true }); });
    if (o.on) safe(function () { o.on('pointerdown', cb); });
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
      else if (r.kb && r.kb.removeListener) safe(function () { r.kb.removeListener(r.eventName, r.handler); });
    }
    store.length = 0;
  }
  function cancelTimer(timer) {
    if (!timer) return;
    if (timer.remove) safe(function () { timer.remove(false); });
    else if (timer.destroy) safe(function () { timer.destroy(); });
  }
  function onShutdown(scene, fn) {
    var ev = scene && scene.events;
    if (!ev) return null;
    if (ev.once) safe(function () { ev.once('shutdown', fn); });
    else if (ev.on) safe(function () { ev.on('shutdown', fn); });
    return { ev: ev, fn: fn };
  }
  function offShutdown(rec) {
    if (!rec) return;
    if (rec.ev && rec.ev.off) safe(function () { rec.ev.off('shutdown', rec.fn); });
  }
  function addPointer(scene, fn) {
    var inp = scene && scene.input;
    if (!inp || typeof inp.on !== 'function') return null;
    safe(function () { inp.on('pointerdown', fn); });
    return { inp: inp, fn: fn };
  }
  function removePointer(rec) {
    if (!rec) return;
    var inp = rec.inp;
    if (inp && inp.off) safe(function () { inp.off('pointerdown', rec.fn); });
    else if (inp && inp.removeListener) safe(function () { inp.removeListener('pointerdown', rec.fn); });
  }

  // ---------- 1. Field guide ----------
  function openGuide(scene, onClose) {
    if (activeGuide) closeGuide();
    var objects = [], keys = [], shutRec = null;
    var closed = false;
    var handle = {
      objects: objects,
      close: function () { close(); },
      destroy: function () { close(); }
    };
    function cleanup() {
      offShutdown(shutRec); shutRec = null;
      destroyList(objects); removeKeys(keys);
    }
    function close() {
      if (closed) return;
      closed = true;
      if (activeGuide === handle) activeGuide = null;
      cleanup();
      if (onClose) safe(function () { onClose(); });
    }
    handle._close = close;
    handle._cleanupOnly = function () {
      if (closed) return;
      closed = true;
      if (activeGuide === handle) activeGuide = null;
      cleanup();
    };
    activeGuide = handle;
    if (!scene || !scene.add) return handle;
    var DEPTH = 90;
    makeRect(scene, objects, 540, 960, 1080, 1920, 0x0b0d10, 0.94, DEPTH);
    makeText(scene, objects, 'guide_title', 'POWER-UP FIELD GUIDE', '#FFFFFF', 4, 540, 105, DEPTH + 1);
    // Family hero cards
    var fams = [
      { key: 'fam-clean', label: 'CATCH', family: 'catch' },
      { key: 'fam-trouble', label: 'DODGE', family: 'dodge' },
      { key: 'fam-gamble', label: 'GAMBLE', family: 'gamble' }
    ];
    for (var f = 0; f < fams.length; f++) {
      var cx = 216 + f * 324;
      makeRect(scene, objects, cx, 295, 300, 168, FAM_INT[fams[f].family], 1, DEPTH + 1, FAM_INT[fams[f].family], 4);
      makeImage(scene, objects, fams[f].key, cx, 295, 300, 168, DEPTH + 2, FAM_INT[fams[f].family]);
      makeText(scene, objects, 'fam_' + fams[f].family, fams[f].label, FAM_HEX[fams[f].family], 3, cx, 405, DEPTH + 3);
    }
    // 14 drops, 2 columns x 7 rows
    var ids = (GB.DROP_IDS && GB.DROP_IDS.length) ? GB.DROP_IDS : Object.keys(GB.DROPS || {});
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], drop = (GB.DROPS && GB.DROPS[id]) || {};
      var col = i % 2, row = Math.floor(i / 2);
      var cellX = col === 0 ? 280 : 800;
      var cellY = 545 + row * 150;
      var famInt = FAM_INT[drop.family] != null ? FAM_INT[drop.family] : 0xffd23f;
      makeRect(scene, objects, cellX, cellY, 460, 130, 0x15181d, 0.95, DEPTH + 1, famInt, 2);
      makeImage(scene, objects, 'icon-' + id, cellX - 165, cellY, 112, 56, DEPTH + 2, famInt);
      makeText(scene, objects, 'drop_' + id, drop.name || id, '#FFFFFF', 3, cellX + 60, cellY - 22, DEPTH + 3);
      makeText(scene, objects, 'fx_' + id, drop.effect || '', FAM_HEX[drop.family] || '#FFD23F', 2, cellX + 60, cellY + 24, DEPTH + 3);
    }
    // Close button
    var btn = makeRect(scene, objects, 540, 1705, 360, 84, 0x10b981, 1, DEPTH + 2, 0xffffff, 3);
    makeText(scene, objects, 'guide_close', 'CLOSE', '#000000', 4, 540, 1705, DEPTH + 3);
    makeInteractive(btn, close);
    makeText(scene, objects, 'guide_hint', 'ESC TO CLOSE', '#BCBCBC', 2, 540, 1795, DEPTH + 1);
    addKey(scene, 'keydown-ESC', close, keys);
    shutRec = onShutdown(scene, handle._cleanupOnly);
    return handle;
  }
  function closeGuide() {
    if (!activeGuide) return;
    var h = activeGuide;
    if (h._close) h._close();
    else if (h.close) h.close();
  }

  // ---------- 2. Era postcard ----------
  function showPostcard(scene, eraId, onDone) {
    if (activePostcard) dismissPostcard();
    var objects = [], keys = [];
    var done = false, dismissed = false, timer = null, shutRec = null, pointerRec = null;
    var handle = {
      objects: objects,
      dismiss: function () { dismiss(); },
      close: function () { dismiss(); },
      destroy: function () { dismiss(); }
    };
    function cleanup() {
      cancelTimer(timer); timer = null;
      removePointer(pointerRec); pointerRec = null;
      offShutdown(shutRec); shutRec = null;
      removeKeys(keys);
      destroyList(objects);
    }
    function fireDone() {
      if (done) return;
      done = true;
      if (onDone) safe(function () { onDone(); });
    }
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      if (activePostcard === handle) activePostcard = null;
      cleanup();
      fireDone();
    }
    function cleanupOnly() {
      if (dismissed) return;
      dismissed = true;
      if (activePostcard === handle) activePostcard = null;
      cleanup();
    }
    handle._dismiss = dismiss;
    handle._cleanupOnly = cleanupOnly;
    activePostcard = handle;
    if (!scene || !scene.add) { fireDone(); return handle; }
    var DEPTH = 88;
    var era = (GB.ERAS && GB.ERAS[eraId]) || {};
    // Full-frame invisible shield keeps the card above gameplay; dismissal is
    // handled by a scene-level pointerdown listener (alpha-0 shapes are not
    // hit-tested by Phaser) plus an interactive frame as a fallback.
    var blocker = makeRect(scene, objects, 540, 960, 1080, 1920, 0x000000, 0, DEPTH);
    makeInteractive(blocker, dismiss);
    var frame = makeRect(scene, objects, 540, 935, 920, 780, 0x0b0d10, 0.97, DEPTH + 1, 0xffd23f, 4);
    makeInteractive(frame, dismiss);
    makeImage(scene, objects, 'postcard-' + eraId, 540, 840, 860, 484, DEPTH + 2, hexInt(era.bg, 0x1c2733));
    makeText(scene, objects, 'postcard_name', era.name || String(eraId || '').toUpperCase(), '#FFFFFF', 4, 540, 1130, DEPTH + 3);
    var cue = String(era.ruleCue || '').toUpperCase();
    var cueW = Math.max(320, Math.min(840, cue.length * 20 + 90));
    makeRect(scene, objects, 540, 1200, cueW, 64, 0xffd23f, 1, DEPTH + 2);
    if (cue) makeText(scene, objects, 'postcard_cue', cue, '#000000', 3, 540, 1200, DEPTH + 3);
    makeText(scene, objects, 'postcard_skip', 'TAP OR SPACE TO SKIP', '#BCBCBC', 2, 540, 1278, DEPTH + 3);
    addKey(scene, 'keydown-SPACE', dismiss, keys);
    addKey(scene, 'keydown-ENTER', dismiss, keys);
    pointerRec = addPointer(scene, dismiss);
    shutRec = onShutdown(scene, cleanupOnly);
    var ms = (GB.CONFIG && GB.CONFIG.postcardMs) || 2200;
    if (scene.time && scene.time.delayedCall) {
      timer = safe(function () { return scene.time.delayedCall(ms, dismiss); });
    }
    return handle;
  }
  function dismissPostcard() {
    if (!activePostcard) return;
    var h = activePostcard;
    if (h._dismiss) h._dismiss();
    else if (h.dismiss) h.dismiss();
  }

  // ---------- 3. Toast ----------
  function showToast(scene, text, family) {
    if (activeToast) { var old = activeToast; activeToast = null; old._cleanupOnly(); }
    var objects = [], timer = null, gone = false, shutRec = null;
    var handle = {
      objects: objects,
      destroy: function () { cleanupOnly(); },
      close: function () { cleanupOnly(); }
    };
    function cleanupOnly() {
      if (gone) return;
      gone = true;
      if (activeToast === handle) activeToast = null;
      cancelTimer(timer); timer = null;
      offShutdown(shutRec); shutRec = null;
      destroyList(objects);
    }
    handle._cleanupOnly = cleanupOnly;
    activeToast = handle;
    if (!scene || !scene.add) return handle;
    var DEPTH = 82;
    var border = FAM_INT[family] != null ? FAM_INT[family] : 0xffd23f;
    var t = String(text == null ? '' : text).toUpperCase();
    var w = Math.max(240, Math.min(1000, t.length * 20 + 80));
    makeRect(scene, objects, 540, 248, w, 68, 0x0b0d10, 0.95, DEPTH, border, 4);
    makeText(scene, objects, 'toast', t, '#FFFFFF', 3, 540, 248, DEPTH + 1);
    shutRec = onShutdown(scene, cleanupOnly);
    var ms = (GB.CONFIG && GB.CONFIG.toastMs) || 1100;
    if (scene.time && scene.time.delayedCall) {
      timer = safe(function () { return scene.time.delayedCall(ms, cleanupOnly); });
    }
    return handle;
  }

  // ---------- 4. Era-clear badges ----------
  function drawBadges(scene, clearedEras, x, y) {
    var objects = [];
    var gone = false, shutRec = null;
    var handle = {
      objects: objects,
      destroy: function () { cleanupOnly(); },
      close: function () { cleanupOnly(); }
    };
    function cleanupOnly() {
      if (gone) return;
      gone = true;
      offShutdown(shutRec); shutRec = null;
      destroyList(objects);
    }
    handle._cleanupOnly = cleanupOnly;
    handle._destroy = cleanupOnly;
    if (!scene || !scene.add) return handle;
    var DEPTH = 52;
    var order = (GB.ERA_ORDER && GB.ERA_ORDER.length) ? GB.ERA_ORDER : ERA_ORDER_FALLBACK;
    var cleared = {};
    var list = [];
    if (clearedEras && typeof clearedEras.forEach === 'function') clearedEras.forEach(function (v) { list.push(v); });
    else if (clearedEras && typeof clearedEras[Symbol.iterator] === 'function') {
      try { Array.prototype.forEach.call(clearedEras, function (v) { list.push(v); }); } catch (e) {}
    } else if (clearedEras && typeof clearedEras === 'object') {
      list = Object.keys(clearedEras).filter(function (k) { return clearedEras[k]; });
    }
    list.forEach(function (v) {
      var id = typeof v === 'string' ? v : ((v && (v.id || v.eraId || v.era)) || '');
      if (id) cleared[String(id)] = true;
    });
    var cx = x == null ? 540 : x, cy = y == null ? 960 : y;
    var size = 64, gap = 12, n = Math.min(6, order.length);
    var totalW = n * size + (n - 1) * gap;
    var startX = cx - totalW / 2 + size / 2;
    for (var i = 0; i < n; i++) {
      var eraId = order[i];
      var era = (GB.ERAS && GB.ERAS[eraId]) || {};
      var isCleared = !!cleared[eraId];
      var palette = era.palette || [];
      var accent = hexInt(palette[2] || palette[1] || era.frame, 0xffd23f);
      var bx = startX + i * (size + gap);
      if (isCleared) {
        makeRect(scene, objects, bx, cy, size, size, 0xffd23f, 1, DEPTH, accent, 4);
        makeText(scene, objects, 'badge_' + eraId, ERA_CODES[eraId] || String(eraId).slice(0, 2).toUpperCase(), '#111111', 3, bx, cy, DEPTH + 1);
      } else {
        makeRect(scene, objects, bx, cy, size, size, 0x1a1d22, 0.9, DEPTH, 0x555555, 3);
        makeText(scene, objects, 'badge_' + eraId, ERA_CODES[eraId] || String(eraId).slice(0, 2).toUpperCase(), '#888888', 3, bx, cy, DEPTH + 1);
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
