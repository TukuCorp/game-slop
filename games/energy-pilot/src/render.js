// Gridbreaker renderer: GB.Render.
// Preloads embedded GB.ART assets in BootScene, bakes high-contrast haloed ball,
// chunky material bricks, bats, drops, bitmap fonts, pooled callouts, and HUD.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});

  function hexRgb(h) {
    h = String(h || '#000000'); if (h.charAt(0) !== '#') h = '#' + h;
    var n = parseInt(h.slice(1, 7), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixH(a, b, t) {
    var A = hexRgb(a), B = hexRgb(b), out = '#';
    for (var i = 0; i < 3; i++) {
      var v = Math.round(A[i] + (B[i] - A[i]) * t);
      out += ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2);
    }
    return out;
  }
  function light(h, t) { return mixH(h, '#FFFFFF', t); }
  function shade(h, t) { return mixH(h, '#000000', t); }
  function intColor(h) { var c = hexRgb(h); return (c[0] << 16) | (c[1] << 8) | c[2]; }

  function rect(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
  function vGrad(ctx, x, y, w, h, cols) {
    if (ctx.createLinearGradient && cols.length > 1) {
      var g = ctx.createLinearGradient(x, y, x, y + h);
      for (var i = 0; i < cols.length; i++) g.addColorStop(i / (cols.length - 1), cols[i]);
      ctx.fillStyle = g;
    } else ctx.fillStyle = cols[0];
    ctx.fillRect(x, y, w, h);
  }
  function poly(ctx, pts, col) {
    ctx.fillStyle = col; ctx.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
    ctx.closePath(); ctx.fill();
  }
  function traceRR(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function rrFill(ctx, x, y, w, h, r, col) { traceRR(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
  function circ(ctx, cx, cy, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); }

  var LETTERS = {
    'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
    'C': '.####|#....|#....|#....|#....|#....|.####', 'D': '####.|#...#|#...#|#...#|#...#|#...#|####.',
    'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
    'G': '.####|#....|#....|#.###|#...#|#...#|.###.', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
    'I': '#####|..#..|..#..|..#..|..#..|..#..|#####', 'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
    'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
    'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|##..#|#.#.#|#..##|#...#|#...#|#...#',
    'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 'P': '####.|#...#|#...#|####.|#....|#....|#....',
    'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
    'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
    'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.', 'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
    'W': '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#', 'X': '#...#|.#.#.|..#..|..#..|..#..|.#.#.|#...#',
    'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
    ' ': '.....|.....|.....|.....|.....|.....|.....', '-': '.....|.....|.....|#####|.....|.....|.....',
    ':': '.....|..#..|..#..|.....|..#..|..#..|.....', '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
    '/': '....#|...#.|...#.|..#..|.#...|.#...|#....', '.': '.....|.....|.....|.....|.....|.....|..#..',
    ',': '.....|.....|.....|.....|.....|..#..|.#...',
    'x': '.....|#...#|.#.#.|..#..|.#.#.|#...#|.....',   // the times sign; text itself is always upper case
    '+': '.....|..#..|..#..|#####|..#..|..#..|.....', '(': '..##.|.#...|#....|#....|#....|.#...|..##.',
    ')': '.##..|...#.|....#|....#|....#|...#.|.##..'
  };

  function fontFor(fontKey) {
    if (fontKey && typeof fontKey === 'object') return fontKey;
    if (fontKey && GB.DIGITS && GB.DIGITS[fontKey]) return GB.DIGITS[fontKey];
    return (GB.DIGITS && GB.DIGITS.D57) || LETTERS;
  }
  function fontWidth(font) {
    var s = (font && (font['0'] || font['%'])) || LETTERS.A;
    return String(s).split('|')[0].length;
  }
  function glyphRows(font, ch) {
    if (font && font[ch]) return font[ch];
    if (LETTERS[ch]) return LETTERS[ch];
    return null;
  }
  function drawGlyph(ctx, rowsStr, x, y, scale, col) {
    if (!rowsStr) return;
    ctx.fillStyle = col;
    var rows = String(rowsStr).split('|');
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) if (row.charAt(c) === '#') ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
    }
  }
  function textWidth(text, fontKey, scale) {
    var font = fontFor(fontKey), adv = (fontWidth(font) + 1) * (scale || 4);
    var t = String(text == null ? '' : text).toUpperCase();
    return t.length ? adv * t.length - (scale || 4) : 0;
  }
  function drawBitmapText(ctx, text, x, y, color, fontKey, scale, shadowColor) {
    if (!ctx) return 0;
    scale = scale || 4;
    var font = fontFor(fontKey), adv = (fontWidth(font) + 1) * scale;
    var t = String(text == null ? '' : text).toUpperCase();
    for (var i = 0; i < t.length; i++) {
      var rows = glyphRows(font, t.charAt(i));
      if (!rows) continue;
      var gx = x + i * adv;
      if (shadowColor) drawGlyph(ctx, rows, gx + scale, y + scale, scale, shadowColor);
      drawGlyph(ctx, rows, gx, y, scale, color || '#FFFFFF');
    }
    return t.length ? adv * t.length - scale : 0;
  }

  // Capsule cell is 144x96; inset shrinks the shape. Power-ups are a pill, penalties a spiked burst.
  var DROP_W = 144, DROP_H = 96;
  function traceShape(ctx, fam, inset) {
    var cx = DROP_W / 2, cy = DROP_H / 2;
    if (fam === 'catch') { var w = 132 - inset * 2, h = 72 - inset * 2; traceRR(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); return; }
    ctx.beginPath();
    for (var i = 0; i < 24; i++) {
      var out = i % 2 === 0, a = -Math.PI / 2 + i * Math.PI / 12;
      var px = cx + Math.cos(a) * ((out ? 72 : 52) - inset), py = cy + Math.sin(a) * ((out ? 48 : 32) - inset);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function setHighContrast(flag) { GB._highContrast = !!flag; return GB._highContrast; }

  function drawDrop(ctx, id) {
    var drop = GB.DROPS[id] || GB.DROPS.solar, fam = drop.family, look = GB.FAMILY[fam];
    var fill = look.fill;
    traceShape(ctx, fam, 0); ctx.fillStyle = look.dark; ctx.fill();
    traceShape(ctx, fam, 3); ctx.fillStyle = look.rim; ctx.fill();
    traceShape(ctx, fam, 8); ctx.fillStyle = fill; ctx.fill();
    var rows = String(drop.glyph).split('|'), cs = 5;
    var gx = (DROP_W - 9 * cs) / 2, gy = (DROP_H - rows.length * cs) / 2;
    for (var pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? shade(fill, 0.58) : '#FFFFFF';
      var ox = gx + (pass === 0 ? 2 : 0), oy = gy + (pass === 0 ? 2 : 0);
      for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++)
        if (rows[r].charAt(c) === '#') ctx.fillRect(ox + c * cs, oy + r * cs, cs, cs);
    }
  }

  // Fallback painted field textures if bg-<era> isn't loaded yet
  function drawField(ctx, era) {
    var W = 1008, H = 1456;
    var e = GB.ERAS[era] || GB.ERAS.ny;
    var c0 = e.bg || '#080C18';
    var c1 = (e.palette && e.palette[2]) || '#38B6FF';
    var c2 = (e.palette && e.palette[3]) || '#FF7B29';
    vGrad(ctx, 0, 0, W, H, [shade(c1, 0.72), c0, shade(c2, 0.76)]);
    // Subtle architectural grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    for (var y = 0; y < H; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (var x = 0; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  }

  function drawSmog(ctx) {
    var blobs = [[44, 50, 36], [86, 38, 46], [132, 46, 42], [178, 54, 36], [104, 62, 48]];
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      var g = ctx.createRadialGradient(b[0], b[1], b[2] * 0.2, b[0], b[1], b[2]);
      g.addColorStop(0, 'rgba(130,122,140,0.78)'); g.addColorStop(1, 'rgba(70,66,78,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawTrain(ctx) {
    rect(ctx, 0, 102, 144, 4, '#8A8F98'); rect(ctx, 8, 38, 84, 44, '#4B4F58');
    rect(ctx, 96, 30, 40, 52, '#3C3E46'); rect(ctx, 104, 48, 24, 24, '#FFB703');
    [[28, 92], [72, 92], [116, 92]].forEach(function (p) { circ(ctx, p[0], p[1], 10, '#232428'); circ(ctx, p[0], p[1], 4, '#8A8F98'); });
  }
  function drawSlick(ctx) {
    rrFill(ctx, 2, 6, 220, 24, 12, '#1B1724');
    rect(ctx, 10, 6, 204, 4, '#D9C8FF');
    rect(ctx, 18, 13, 52, 5, '#A77BFF'); rect(ctx, 78, 13, 52, 5, '#4FD0E0'); rect(ctx, 138, 13, 52, 5, '#E86FB0');
  }
  function drawChain(ctx) {
    for (var x = 4; x < 980; x += 26) {
      if (x > 470 && x < 540) continue;
      rect(ctx, x, 12, 20, 12, '#A0A8B8'); rect(ctx, x + 4, 16, 12, 4, '#15171C');
    }
    rect(ctx, 484, 10, 56, 24, '#000000'); rect(ctx, 487, 13, 50, 18, '#FFB703');
  }

  function ctxOf(tex) {
    if (!tex) return null;
    if (tex.context) return tex.context;
    if (tex.canvas && tex.canvas.getContext) { try { return tex.canvas.getContext('2d'); } catch (e) { return null; } }
    return null;
  }
  function makeTex(scene, key, w, h, drawFn) {
    if (scene.textures.exists && scene.textures.exists(key)) return scene.textures.get(key);
    var tex = scene.textures.createCanvas(key, w, h);
    var ctx = ctxOf(tex);
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      if (drawFn) drawFn(ctx, tex);
      if (tex.refresh) tex.refresh();
    }
    return tex;
  }

  // Called in BootScene.preload() so Phaser decodes all embedded data URIs cleanly before TitleScene!
  function preloadArt(scene) {
    var art = GB.ART || {};
    var atlases = GB.ATLAS || {};
    Object.keys(art).forEach(function (key) {
      if (!art[key] || typeof art[key] !== 'string') return;
      if (key.indexOf('music-') === 0) return;
      // Two compositions per picture: load only the one this layout shows, always under the plain name
      var wide = /-wide$/.test(key), name = key.replace(/-wide$/, '');
      if (wide ? !GB.GEO.LAND : (GB.GEO.LAND && art[key + '-wide'])) return;
      if (scene.textures.exists(name)) return;
      if (atlases[key]) {
        try { scene.load.atlas(key, art[key], atlases[key]); } catch (e) {}
      } else {
        try { scene.load.image(name, art[key]); } catch (e) {}
      }
    });
  }

  function initTextures(scene) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return;
    GB.ERA_ORDER.forEach(function (era) {
      makeTex(scene, 'field_' + era, 504, 728, function (ctx) { ctx.save(); ctx.scale(0.5, 0.5); drawField(ctx, era); ctx.restore(); });
    });
    makeTex(scene, 'enemy_smog', 224, 96, drawSmog);
    makeTex(scene, 'enemy_train', 144, 120, drawTrain);
    makeTex(scene, 'enemy_slick', 224, 36, drawSlick);
    makeTex(scene, 'enemy_chain', 1008, 36, drawChain);

    GB.Look.bake(scene);
  }

  function makeTextTexture(scene, key, text, color, scale, fontKey, shadowCol) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return key;
    scale = scale || 4;
    var font = fontFor(fontKey);
    var t = String(text == null ? '' : text).toUpperCase();
    var maxRows = 7;
    for (var i = 0; i < t.length; i++) {
      var r = glyphRows(font, t.charAt(i));
      if (r) maxRows = Math.max(maxRows, String(r).split('|').length);
    }
    var pad = shadowCol ? scale * 2 : scale;
    var w = Math.max(2, Math.ceil(textWidth(t, fontKey, scale) + pad));
    var h = Math.max(2, maxRows * scale + pad);
    var tex = scene.textures.exists(key) ? scene.textures.get(key) : null;
    if (!tex) {
      tex = scene.textures.createCanvas(key, w, h);
    } else {
      try {
        if (tex.canvas) { if (tex.canvas.width !== w) tex.canvas.width = w; if (tex.canvas.height !== h) tex.canvas.height = h; }
        if (typeof tex.setSize === 'function') tex.setSize(w, h);
        else if (typeof tex.resize === 'function') tex.resize(w, h);
      } catch (e) {}
    }
    var ctx = ctxOf(tex);
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      drawBitmapText(ctx, t, 0, 0, color || '#FFFFFF', fontKey, scale, shadowCol || null);
      if (tex.refresh) tex.refresh();
    }
    return key;
  }

  function drawAimPreview(gfx, x, y, vx, vy, highContrast) {
    if (!gfx) return;
    var GEO = GB.GEO || {};
    var FX0 = GEO.FX0 || 36, FX1 = GEO.FX1 || 1044, FY0 = GEO.FY0 || 192, FY1 = GEO.FY1 || 1648, WALL_Y = GEO.WALL_Y || 280;
    var hc = highContrast != null ? !!highContrast : !!GB._highContrast;
    var len = Math.hypot(vx || 0, vy || 0);
    if (!len) return;
    var dx = vx / len, dy = vy / len, px = +x || 0, py = +y || 0;
    var r = hc ? 7 : 5, step = hc ? 48 : 56, bounces = 0, travelled = 0;
    while (travelled < 1500) {
      gfx.fillStyle((Math.floor(travelled / step) % 2 === 0) ? 0xffffff : 0xffd93d, hc ? 1 : 0.9);
      gfx.fillRect(px - r, py - r, r * 2, r * 2);
      var nx = px + dx * step, ny = py + dy * step;
      travelled += step;
      if (nx < FX0 || nx > FX1) { nx = Math.max(FX0, Math.min(FX1, nx)); dx = -dx; bounces++; if (bounces > 1) break; }
      if (dy < 0 && py > WALL_Y && ny <= WALL_Y) { ny = WALL_Y; dy = -dy; bounces++; if (bounces > 1) break; }
      else if (ny < FY0) { ny = FY0; dy = -dy; bounces++; if (bounces > 1) break; }
      if (ny >= FY1) break;
      px = nx; py = ny;
    }
  }

  GB.Render = {
    preloadArt: preloadArt,
    initTextures: initTextures,
    drawBitmapText: drawBitmapText,
    makeTextTexture: makeTextTexture,
    drawDrop: drawDrop,
    glyphRows: function (ch) { return glyphRows(fontFor('D57'), ch); },
    drawAimPreview: drawAimPreview,
    setHighContrast: setHighContrast,
    textWidth: textWidth
  };
})();
