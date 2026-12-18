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

  var BRICK_COLORS = {
    ny:      { C: '#E84830', c: '#C43222', G: '#F59328', g: '#C96F18', O: '#F5DA3B', o: '#C9A820', '*': '#FF4D6D' },
    niagara: { C: '#C2CEDB', c: '#8C99A8', G: '#8B5CF6', g: '#5A34C0', O: '#FF704D', o: '#D82800', '*': '#FFD93D' },
    denmark: { C: '#95A4BD', c: '#74829C', G: '#2F9BFF', g: '#1C6AC8', O: '#FF7B29', o: '#C8431A', '*': '#FFE77A' },
    europe:  { C: '#9D4EDD', c: '#5A34E8', G: '#00C2FF', g: '#1C6CF0', O: '#FF9F1C', o: '#F04818', '*': '#FFE74C' },
    vietnam: { C: '#5A6282', c: '#8A6B7A', G: '#16A8A8', g: '#0E6B74', O: '#E6392E', o: '#9E1818', '*': '#FFD166' },
    asia:    { C: '#7C849C', c: '#50566E', G: '#2EC4B6', g: '#1E7D78', O: '#FF4D1C', o: '#B83214', '*': '#FFB703' }
  };
  var FAM_COLORS = {
    ny:      { catch: '#10B981', dodge: '#DC2626', gamble: '#F59E0B' },
    niagara: { catch: '#00B854', dodge: '#E02800', gamble: '#F09600' },
    denmark: { catch: '#1FB874', dodge: '#D93636', gamble: '#EA8C1E' },
    europe:  { catch: '#12B854', dodge: '#D81818', gamble: '#E8A400' },
    vietnam: { catch: '#0EB878', dodge: '#D41E1E', gamble: '#E0900B' },
    asia:    { catch: '#10C880', dodge: '#DC2020', gamble: '#E6960B' }
  };
  var RIM_COLORS = { ny: '#FFFFFF', niagara: '#E0F7FF', denmark: '#FFFFFF', europe: '#FFFFFF', vietnam: '#FFE4A8', asia: '#FFF0D6' };
  var BRICK_KINDS = ['C', 'c', 'G', 'g', 'O', 'o', '*'];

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

  // ---------- chunky 72x40 material bricks ----------
  function drawClassicBrick(ctx, k) {
    var C = BRICK_COLORS.ny[k] || '#E84830';
    rect(ctx, 2, 4, 68, 32, C);
    if (k === '*') rect(ctx, 18, 13, 36, 14, '#FFFFFF');
  }
  function drawBrick(ctx, era, k) {
    var C = (BRICK_COLORS[era] || BRICK_COLORS.ny)[k] || '#888888';
    var W = 72, H = 40;
    // Crisp dark mortar outline so bricks always pop against bright backdrops
    rect(ctx, 0, 0, W, H, '#080A12');
    if (k === '*') {
      vGrad(ctx, 2, 2, W - 4, H - 4, ['#FFF8C4', '#FFB703', '#E84808']);
      rect(ctx, 2, 2, W - 4, 4, '#FFFFFF');
      rect(ctx, 14, 10, 12, 20, '#3A0A00'); rect(ctx, 46, 10, 12, 20, '#3A0A00');
      rect(ctx, 18, 15, 5, 9, '#FFF3B0'); rect(ctx, 50, 15, 5, 9, '#FFF3B0');
      return;
    }
    if (era === 'ny') {
      vGrad(ctx, 2, 2, W - 4, H - 4, [light(C, 0.35), C, shade(C, 0.32)]);
      rect(ctx, 2, 2, W - 4, 4, light(C, 0.72));
      rect(ctx, 2, 2, 4, H - 4, light(C, 0.45));
      rect(ctx, 2, H - 6, W - 4, 4, shade(C, 0.55));
      rect(ctx, W - 6, 2, 4, H - 4, shade(C, 0.45));
      rect(ctx, 12, 14, 48, 8, light(C, 0.2));
    } else if (era === 'niagara') {
      vGrad(ctx, 2, 2, W - 4, H - 4, [light(C, 0.42), C, shade(C, 0.38)]);
      rect(ctx, 2, 2, W - 4, 4, light(C, 0.75));
      rect(ctx, 2, H - 6, W - 4, 4, shade(C, 0.52));
      if (k === 'C' || k === 'c') {
        circ(ctx, 14, 20, 5, shade(C, 0.55)); circ(ctx, 13, 19, 2, light(C, 0.6));
        circ(ctx, 58, 20, 5, shade(C, 0.55)); circ(ctx, 57, 19, 2, light(C, 0.6));
      } else {
        rect(ctx, 10, 12, 52, 4, 'rgba(255,255,255,0.45)');
      }
    } else if (era === 'denmark') {
      vGrad(ctx, 2, 2, W - 4, H - 4, [light(C, 0.45), C, shade(C, 0.4)]);
      rect(ctx, 2, 2, W - 4, 4, light(C, 0.75));
      rect(ctx, 2, H - 6, W - 4, 4, shade(C, 0.62));
      rrFill(ctx, 14, 13, 44, 14, 4, shade(C, 0.3));
      rect(ctx, 16, 23, 40, 3, light(C, 0.48));
    } else if (era === 'europe') {
      rect(ctx, 2, 2, W - 4, H - 4, C);
      poly(ctx, [[2, 2], [70, 2], [61, 10], [11, 10]], light(C, 0.65));
      poly(ctx, [[2, 2], [11, 10], [11, 30], [2, 38]], light(C, 0.35));
      poly(ctx, [[2, 38], [70, 38], [61, 30], [11, 30]], shade(C, 0.62));
      poly(ctx, [[70, 2], [70, 38], [61, 30], [61, 10]], shade(C, 0.42));
      for (var j = 0; j < 5; j++) rect(ctx, 12 + j * 10, 12, 6, 16, mixH(light(C, 0.25), shade(C, 0.15), j / 4));
    } else if (era === 'vietnam') {
      rrFill(ctx, 2, 2, W - 4, H - 4, 10, C);
      vGrad(ctx, 4, 4, W - 8, H - 8, [light(C, 0.35), C, shade(C, 0.45)]);
      ctx.strokeStyle = 'rgba(255,214,130,0.75)'; ctx.lineWidth = 2;
      traceRR(ctx, 10, 9, 52, 22, 7); ctx.stroke();
      rect(ctx, 16, 6, 40, 3, 'rgba(255,255,255,0.7)');
    } else {
      vGrad(ctx, 2, 2, W - 4, 26, [light(C, 0.34), C]);
      vGrad(ctx, 2, 28, W - 4, 10, [shade(C, 0.48), shade(C, 0.72)]);
      rect(ctx, 2, 2, W - 4, 4, light(C, 0.68));
      rect(ctx, 2, 28, W - 4, 2, shade(C, 0.65));
      rect(ctx, 14, 11, 44, 6, 'rgba(255,255,255,0.22)');
    }
  }

  function drawBat(ctx, era) {
    var W = 232, H = 38;
    if (era === 'ny') {
      rrFill(ctx, 0, 2, W, H - 4, 10, '#0C1220');
      vGrad(ctx, 3, 5, W - 6, H - 10, ['#90E0EF', '#38B6FF', '#1D4ED8']);
      rect(ctx, 14, 6, W - 28, 4, '#FFFFFF');
      vGrad(ctx, 4, 5, 28, H - 10, ['#FFE066', '#FF4D6D']);
      vGrad(ctx, W - 32, 5, 28, H - 10, ['#FFE066', '#FF4D6D']);
    } else if (era === 'niagara') {
      rrFill(ctx, 0, 2, W, H - 4, 10, '#04101A');
      vGrad(ctx, 4, 5, W - 8, H - 10, ['#C4B5FD', '#8B5CF6', '#4C1D95']);
      rect(ctx, 12, 6, W - 24, 4, '#FFFFFF');
      vGrad(ctx, 4, 5, 34, H - 10, ['#FFF3B0', '#FFD93D', '#D97706']);
      vGrad(ctx, W - 38, 5, 34, H - 10, ['#FFF3B0', '#FFD93D', '#D97706']);
    } else if (era === 'denmark') {
      rrFill(ctx, 0, 2, W, H - 4, 10, '#102A54');
      vGrad(ctx, 3, 5, W - 6, H - 10, ['#FFFFFF', '#97B8DC', '#3E6090']);
      vGrad(ctx, 6, 5, 38, H - 10, ['#FFE77A', '#FF7B29', '#B83808']);
      vGrad(ctx, W - 44, 5, 38, H - 10, ['#FFE77A', '#FF7B29', '#B83808']);
    } else if (era === 'europe') {
      rrFill(ctx, 0, 2, W, H - 4, 10, '#0A0D18');
      vGrad(ctx, 3, 5, W - 6, H - 10, ['#FFFFFF', '#A8C4E0', '#384660']);
      vGrad(ctx, 4, 5, 36, H - 10, ['#A8FFC8', '#10E88A', '#046838']);
      vGrad(ctx, W - 40, 5, 36, H - 10, ['#A8FFC8', '#10E88A', '#046838']);
    } else if (era === 'vietnam') {
      rrFill(ctx, 0, 2, W, H - 4, 10, '#2A0808');
      vGrad(ctx, 3, 5, W - 6, H - 10, ['#FF9A7A', '#E6392E', '#7A0E0E']);
      vGrad(ctx, 4, 5, 36, H - 10, ['#FFF4C0', '#F7C948', '#A66810']);
      vGrad(ctx, W - 40, 5, 36, H - 10, ['#FFF4C0', '#F7C948', '#A66810']);
    } else {
      rrFill(ctx, 0, 2, W, H - 4, 10, '#0D1E16');
      vGrad(ctx, 3, 5, W - 6, H - 10, ['#C8FFE8', '#10E88A', '#087A4E']);
      vGrad(ctx, 4, 5, 34, H - 10, ['#FFF4D8', '#FFB703', '#B85A08']);
      vGrad(ctx, W - 38, 5, 34, H - 10, ['#FFF4D8', '#FFB703', '#B85A08']);
    }
  }

  function traceShape(ctx, fam, x, y, w, h) {
    if (fam === 'catch') { traceRR(ctx, x, y, w, h, h / 2); return; }
    ctx.beginPath();
    var pts;
    if (fam === 'gamble') {
      var k = h * 0.36;
      pts = [[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]];
    } else {
      var n = h * 0.35;
      pts = [[x, y], [x + w, y], [x + w - n, y + h / 2], [x + w, y + h], [x, y + h], [x + n, y + h / 2]];
    }
    for (var i = 0; i < pts.length; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
    ctx.closePath();
  }
  function setHighContrast(flag) { GB._highContrast = !!flag; return GB._highContrast; }

  function drawDrop(ctx, era, id) {
    var drop = GB.DROPS[id] || GB.DROPS.solar, fam = drop.family;
    var fill = (id === 'rockets') ? '#FF3864' : ((FAM_COLORS[era] || FAM_COLORS.ny)[fam] || '#10B981');
    var rim = (id === 'rockets') ? '#FFD93D' : (RIM_COLORS[era] || '#FFFFFF');
    var W = 108, H = 54;
    if (fam === 'catch' && !GB._trailsOff) {
      var aura = (id === 'rockets') ? '#FFD93D' : (GB._highContrast ? '#2BFFB0' : '#22E69A');
      traceShape(ctx, fam, 0, 0, W, H); ctx.fillStyle = aura; ctx.fill();
      traceShape(ctx, fam, 3, 3, W - 6, H - 6); ctx.fillStyle = rim; ctx.fill();
      traceShape(ctx, fam, 7, 7, W - 14, H - 14); ctx.fillStyle = fill; ctx.fill();
    } else {
      traceShape(ctx, fam, 0, 0, W, H); ctx.fillStyle = rim; ctx.fill();
      traceShape(ctx, fam, 4, 4, W - 8, H - 8); ctx.fillStyle = fill; ctx.fill();
    }
    var rows = String(drop.glyph).split('|'), cs = 4;
    var gx = (W - 9 * cs) / 2, gy = (H - rows.length * cs) / 2;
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

  function wallStripes(ctx, vertical, ramp) {
    var sw = ramp.length ? (36 / ramp.length) : 1;
    for (var i = 0; i < ramp.length; i++) {
      if (vertical) {
        rect(ctx, i * sw, 192, sw, 1456, ramp[i]);
        rect(ctx, 1044 + i * sw, 192, sw, 1456, ramp[i]);
      } else {
        rect(ctx, 0, 192 + i * sw, 1080, sw, ramp[i]);
      }
    }
  }
  function drawFrame(ctx, era) {
    if (era === 'ny') {
      rect(ctx, 0, 192, 36, 1456, '#FFFFFF'); rect(ctx, 1044, 192, 36, 1456, '#FFFFFF'); rect(ctx, 0, 192, 1080, 36, '#FFFFFF');
    } else if (era === 'niagara') {
      wallStripes(ctx, true, ['#E0F7FF', '#7CE8FF', '#38B6FF', '#1D4ED8', '#0F2557']);
      wallStripes(ctx, false, ['#E0F7FF', '#7CE8FF', '#38B6FF', '#1D4ED8', '#0F2557']);
    } else if (era === 'denmark') {
      wallStripes(ctx, true, ['#E8F4FF', '#8FD3FF', '#2F9BFF', '#1C4B88', '#102A54']);
      wallStripes(ctx, false, ['#E8F4FF', '#8FD3FF', '#2F9BFF', '#1C4B88', '#102A54']);
    } else if (era === 'europe') {
      var ramp = [];
      for (var i = 0; i < 12; i++) ramp.push(mixH('#2B3244', '#FFFFFF', Math.max(0, 1 - Math.abs(i - 4) / 6)));
      wallStripes(ctx, true, ramp); wallStripes(ctx, false, ramp);
    } else if (era === 'vietnam') {
      vGrad(ctx, 0, 192, 36, 1456, ['#7A1410', '#2E0A08']); vGrad(ctx, 1044, 192, 36, 1456, ['#7A1410', '#2E0A08']);
      vGrad(ctx, 0, 192, 1080, 36, ['#7A1410', '#2E0A08']);
      rect(ctx, 29, 224, 4, 1420, '#F7C948'); rect(ctx, 1047, 224, 4, 1420, '#F7C948');
      rect(ctx, 32, 224, 1016, 4, '#F7C948');
    } else {
      vGrad(ctx, 0, 192, 36, 1456, ['#5A3828', '#221614']); vGrad(ctx, 1044, 192, 36, 1456, ['#5A3828', '#221614']);
      vGrad(ctx, 0, 192, 1080, 36, ['#6A402A', '#2E1A16']);
      rect(ctx, 30, 224, 4, 1420, '#FFB703'); rect(ctx, 1046, 224, 4, 1420, '#FFB703');
      rect(ctx, 32, 224, 1016, 4, '#FFB703');
    }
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
      if (scene.textures.exists(key)) return;
      if (atlases[key]) {
        try { scene.load.atlas(key, art[key], atlases[key]); } catch (e) {}
      } else {
        try { scene.load.image(key, art[key]); } catch (e) {}
      }
    });
  }

  function initTextures(scene) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return;
    // Pure white ball with crisp dark outer halo so it is ALWAYS findable over fireworks & painted art!
    makeTex(scene, 'ball', 44, 44, function (ctx) {
      circ(ctx, 22, 22, 21, 'rgba(0,0,0,0.92)');
      circ(ctx, 22, 22, 16.5, '#FFFFFF');
      circ(ctx, 18, 18, 5, '#FFFFFF');
    });
    // Pack classic 1976 bricks into ONE atlas texture ('bricks_ny_classic') for 1-draw-call rendering!
    makeTex(scene, 'bricks_ny_classic', BRICK_KINDS.length * 72, 40, function (ctx, tex) {
      BRICK_KINDS.forEach(function (k, idx) {
        ctx.save(); ctx.translate(idx * 72, 0); drawClassicBrick(ctx, k); ctx.restore();
        tex.add(k, 0, idx * 72, 0, 72, 40);
      });
    });
    makeTex(scene, 'bat_ny_classic', 232, 38, function (ctx) { rect(ctx, 0, 8, 232, 22, '#3F8FE0'); });

    var eras = GB.ERA_ORDER || ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];
    var dropIds = GB.DROP_IDS || [];
    eras.forEach(function (era) {
      // Pack all 7 brick kinds per era into ONE atlas ('bricks_' + era) -> 1 draw call for entire wall!
      makeTex(scene, 'bricks_' + era, BRICK_KINDS.length * 72, 40, function (ctx, tex) {
        BRICK_KINDS.forEach(function (k, idx) {
          ctx.save(); ctx.translate(idx * 72, 0); drawBrick(ctx, era, k); ctx.restore();
          tex.add(k, 0, idx * 72, 0, 72, 40);
        });
      });
      makeTex(scene, 'bat_' + era, 232, 38, function (ctx) { drawBat(ctx, era); });
      // Pack all 15 drop capsules per era into ONE atlas ('drops_' + era) -> 1 draw call for all drops!
      makeTex(scene, 'drops_' + era, dropIds.length * 108, 54, function (ctx, tex) {
        dropIds.forEach(function (d, idx) {
          ctx.save(); ctx.translate(idx * 108, 0); drawDrop(ctx, era, d); ctx.restore();
          tex.add(d, 0, idx * 108, 0, 108, 54);
        });
      });
      makeTex(scene, 'field_' + era, 504, 728, function (ctx) { ctx.save(); ctx.scale(0.5, 0.5); drawField(ctx, era); ctx.restore(); });
    });
    makeTex(scene, 'enemy_smog', 224, 96, drawSmog);
    makeTex(scene, 'enemy_train', 144, 120, drawTrain);
    makeTex(scene, 'enemy_slick', 224, 36, drawSlick);
    makeTex(scene, 'enemy_chain', 1008, 36, drawChain);

    // Build brightened, color-rimmed high-contrast runtime atlas ('bricks_lit') from painted 'bricks' atlas (V3)
    if (scene.textures.exists('bricks') && !scene.textures.exists('bricks_lit')) {
      try {
        var bTex = scene.textures.get('bricks');
        var srcImg = bTex.getSourceImage ? bTex.getSourceImage() : null;
        var names = ['coal', 'coal-cracked', 'coal-broken', 'gas', 'oil', 'furnace', 'locked', 'gold'];
        var rims = {
          coal: '#9BC4E8', 'coal-cracked': '#FFA62B', 'coal-broken': '#FFE066',
          gas: '#38F0FF', oil: '#D28BFF', furnace: '#FFD166', locked: '#E8F4FF', gold: '#FFF5B0'
        };
        var bases = {
          coal: '#243044', 'coal-cracked': '#3B2316', 'coal-broken': '#472814',
          gas: '#12384A', oil: '#2C1C3E', furnace: '#452110', locked: '#2B3A4D', gold: '#5A420C'
        };
        var lift = { coal: 1.48, 'coal-cracked': 1.32, 'coal-broken': 1.25, gas: 1.18, oil: 1.44, furnace: 1.2, locked: 1.25, gold: 1.15 };
        if (srcImg && bTex.has && bTex.has('coal')) {
          var tw = 192, th = 96;
          makeTex(scene, 'bricks_lit', names.length * tw, th, function (ctx, tex) {
            names.forEach(function (nm, idx) {
              var fr = bTex.get(nm);
              if (!fr) return;
              var ox = idx * tw;
              ctx.save();
              // High-contrast backing plate + glowing bevel rim so bricks pop on every dark backdrop
              ctx.fillStyle = bases[nm] || '#243044';
              ctx.fillRect(ox + 2, 2, tw - 4, th - 4);
              if ('filter' in ctx) ctx.filter = 'brightness(' + (lift[nm] || 1.25) + ') contrast(1.12)';
              ctx.drawImage(srcImg, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, ox + 5, 5, tw - 10, th - 10);
              if ('filter' in ctx) ctx.filter = 'none';
              ctx.strokeStyle = rims[nm] || '#FFFFFF';
              ctx.lineWidth = 5;
              ctx.strokeRect(ox + 3, 3, tw - 6, th - 6);
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.fillRect(ox + 6, 6, tw - 12, 4);
              ctx.restore();
              tex.add(nm, 0, ox, 0, tw, th);
            });
          });
        }
      } catch (e) {}
    }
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

  // ---------- Single-Lane Non-Stacking Callout + In-Place Floating CRIT Pops (V5) ----------
  function createCallouts(scene) {
    var LANE_Y = 1356; // Dedicated clear lane below bricks/boss/challenges and above bat
    var bg = scene.add.rectangle(540, LANE_Y, 420, 66, 0x060810, 0.88).setDepth(76).setVisible(false);
    bg.setStrokeStyle(4, 0xffd93d, 0.96);
    makeTextTexture(scene, 'gb_callout_0', 'GO', '#FFFFFF', 4, 'D57', '#000000');
    var img = scene.add.image(540, LANE_Y, 'gb_callout_0').setDepth(77).setVisible(false);
    var main = { bg: bg, img: img, key: 'gb_callout_0', alive: false, life: 0, maxLife: 1.0, y: LANE_Y };

    // Small pooled in-place pops (e.g. CRIT! right at boss weak-spot hit point)
    var POP_SLOTS = 3, pops = [], popCursor = 0;
    for (var pi = 0; pi < POP_SLOTS; pi++) {
      makeTextTexture(scene, 'gb_pop_' + pi, 'CRIT!', '#FFD93D', 3, 'D57', '#000000');
      var pimg = scene.add.image(-500, -500, 'gb_pop_' + pi).setDepth(78).setVisible(false);
      pops.push({ img: pimg, key: 'gb_pop_' + pi, alive: false, life: 0, maxLife: 0.5, x: 0, y: 0 });
    }

    function show(text, color, yPos) {
      var txt = String(text || '').toUpperCase().slice(0, 28);
      var scale = txt.length > 18 ? 3 : 4;
      makeTextTexture(scene, main.key, txt, color || '#FFD93D', scale, 'D57', '#000000');
      main.img.setTexture(main.key);
      var bw = Math.min(920, Math.max(260, textWidth(txt, 'D57', scale) + 60));
      main.bg.setSize(bw, scale === 4 ? 72 : 58);
      main.bg.setStrokeStyle(4, intColor(color || '#FFD93D'), 0.96);
      main.y = (yPos != null && yPos >= 1200) ? yPos : LANE_Y;
      main.life = 1.05;
      main.maxLife = 1.05;
      main.alive = true;
      main.bg.setPosition(540, main.y).setScale(1.18).setAlpha(0.92).setVisible(true);
      main.img.setPosition(540, main.y).setScale(1.18).setAlpha(1).setVisible(true);
    }

    function showPop(text, x, y, color) {
      var p = pops[popCursor];
      popCursor = (popCursor + 1) % POP_SLOTS;
      var txt = String(text || 'CRIT!').toUpperCase().slice(0, 12);
      makeTextTexture(scene, p.key, txt, color || '#FFD93D', 3, 'D57', '#000000');
      p.img.setTexture(p.key);
      p.x = Math.max(100, Math.min(980, x != null ? x : 540));
      p.y = Math.max(280, Math.min(1480, y != null ? y : 560));
      p.life = 0.52;
      p.maxLife = 0.52;
      p.alive = true;
      p.img.setPosition(p.x, p.y).setScale(1.22).setAlpha(1).setVisible(true);
    }

    function update(dt) {
      if (main.alive) {
        main.life -= dt;
        if (main.life <= 0) {
          main.alive = false; main.bg.setVisible(false); main.img.setVisible(false);
        } else {
          var t = 1 - main.life / main.maxLife;
          var sc = t < 0.14 ? (1.18 - (t / 0.14) * 0.18) : 1.0;
          var al = t > 0.72 ? (1 - (t - 0.72) / 0.28) : 1.0;
          main.bg.setPosition(540, main.y).setScale(sc).setAlpha(al * 0.9);
          main.img.setPosition(540, main.y).setScale(sc).setAlpha(al);
        }
      }
      for (var i = 0; i < POP_SLOTS; i++) {
        var p = pops[i];
        if (!p.alive) continue;
        p.life -= dt;
        if (p.life <= 0) { p.alive = false; p.img.setVisible(false); continue; }
        var pt = 1 - p.life / p.maxLife;
        p.y -= 95 * dt;
        p.img.setPosition(p.x, p.y).setScale(1.22 - pt * 0.25).setAlpha(pt > 0.6 ? (1 - (pt - 0.6) / 0.4) : 1);
      }
    }

    function clear() {
      main.alive = false; main.life = 0; main.bg.setVisible(false); main.img.setVisible(false);
      for (var i = 0; i < POP_SLOTS; i++) { pops[i].alive = false; pops[i].img.setVisible(false); }
    }

    function destroy() {
      try { main.bg.destroy(); main.img.destroy(); } catch (e) {}
      pops.forEach(function (p) { try { p.img.destroy(); } catch (e) {} });
    }

    return { show: show, showPop: showPop, update: update, clear: clear, destroy: destroy };
  }

  // ---------- HUD (throttled to ~8Hz during heavy barrages to avoid per-frame WebGL texture uploads) ----------
  function createHUD(scene) {
    var key = 'gb_hud', W = 1080, H = 192;
    var tex = scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, W / 2, H / 2);
    if (tex.canvas && (tex.canvas.width !== W / 2 || tex.canvas.height !== H / 2)) { tex.canvas.width = W / 2; tex.canvas.height = H / 2; }
    var ctx = ctxOf(tex);
    var img = scene.add.image(0, 0, key).setOrigin(0, 0).setDisplaySize(W, H).setDepth(50);
    var lastHudKey = null, lastDrawMs = 0;

    function draw(state) {
      if (!ctx) return;
      state = state || {};
      var eraId = state.eraId || 'ny';
      var hc = state.highContrast != null ? !!state.highContrast : !!GB._highContrast;
      var surgeMax = Math.max(1, Math.floor(state.surgeMax != null ? state.surgeMax : 3));
      var surge = Math.max(0, Math.min(surgeMax, Math.floor(state.surge || 0)));
      var combo = Math.floor(state.combo || 0);
      var rank = state.comboRank || '';
      var fusion = state.fusion || '';
      var beat = state.stageBeat || 'wall';
      var hudKey = [
        eraId, Math.floor(state.score || 0), Math.round(state.share || 0), Math.floor(state.lives || 0),
        state.unlimitedLives ? 1 : 0, surge, state.reserveId || '', state.blackoutMode ? 1 : 0,
        hc ? 1 : 0, state.muted ? 1 : 0, state.calm ? 1 : 0, combo, rank, fusion, beat, state.classic ? 1 : 0
      ].join('|');
      if (hudKey === lastHudKey) return;
      var now = Date.now();
      if (lastHudKey && (now - lastDrawMs) < 220) return;
      lastHudKey = hudKey;
      lastDrawMs = now;

      var era = GB.ERAS[eraId] || GB.ERAS.ny;
      var font = state.classic ? 'D35' : (era.font || 'D57');
      var bg = state.classic ? '#000000' : (era.bg || '#080C18');
      var fg = state.classic ? '#FFFFFF' : (era.frame || '#FFFFFF');

      ctx.save();
      ctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
      ctx.clearRect(0, 0, W, H);
      rect(ctx, 0, 0, W, H, bg);
      rect(ctx, 0, H - 5, W, 5, fg);

      // Score top-left
      drawBitmapText(ctx, 'SCORE', 36, 14, fg, 'D57', 3, null);
      var scoreStr = String(Math.max(0, Math.floor(state.score || 0)));
      drawBitmapText(ctx, scoreStr, 36, 48, '#FFFFFF', font, font === 'D35' ? 7 : 5, null);

      // 20-lamp clean-share meter top-centre
      var share = Math.max(0, Math.min(100, state.share || 0));
      var lit = Math.round(share / 100 * 20);
      var label = 'CLEAN SHARE';
      drawBitmapText(ctx, label, (W - textWidth(label, 'D57', 3)) / 2, 14, fg, 'D57', 3, null);
      var lampW = 20, gap = 5, totalW = 20 * lampW + 19 * gap, lx0 = (W - totalW) / 2;
      var onCol = (FAM_COLORS[eraId] || FAM_COLORS.ny).catch, offCol = mixH(bg, '#FFFFFF', 0.16);
      for (var i = 0; i < 20; i++) {
        var lx = lx0 + i * (lampW + gap), on = i < lit;
        rect(ctx, lx, 48, lampW, 24, on ? onCol : offCol);
        rect(ctx, lx, 48, lampW, 4, on ? light(onCol, 0.5) : light(offCol, 0.35));
      }
      var pct = String(Math.round(share)) + '%';
      drawBitmapText(ctx, pct, (W - textWidth(pct, 'D57', 4)) / 2, 82, '#FFFFFF', 'D57', 4, null);

      // Combo / Fusion highlight strip in lower center (y=130)
      if (fusion) {
        var fTxt = String(fusion).slice(0, 18);
        var fw2 = textWidth(fTxt, 'D57', 3);
        rect(ctx, (W - fw2) / 2 - 14, 126, fw2 + 28, 36, '#FF4D94');
        drawBitmapText(ctx, fTxt, (W - fw2) / 2, 134, '#FFFFFF', 'D57', 3, '#000000');
      } else if (combo >= 2) {
        var cTxt = combo + 'X ' + (rank || 'COMBO');
        var cw = textWidth(cTxt, 'D57', 3);
        drawBitmapText(ctx, cTxt, (W - cw) / 2, 134, combo >= 15 ? '#FF7B29' : '#FFD93D', 'D57', 3, '#000000');
      } else {
        var beatTxt = String(era.name || eraId).toUpperCase().slice(0, 18);
        drawBitmapText(ctx, beatTxt, (W - textWidth(beatTxt, 'D57', 2)) / 2, 140, light(fg, 0.25), 'D57', 2, null);
      }

      // Lives top-right
      var livesLabel = 'LIVES';
      drawBitmapText(ctx, livesLabel, 1044 - textWidth(livesLabel, 'D57', 3), 14, fg, 'D57', 3, null);
      if (state.unlimitedLives) {
        drawBitmapText(ctx, 'INF', 1044 - textWidth('INF', 'D57', 5), 48, onCol, 'D57', 5, null);
      } else {
        var lives = Math.max(0, Math.min(8, Math.floor(state.lives || 0)));
        var batW = 54, batGap = 10, bw = lives ? lives * batW + (lives - 1) * batGap : 0;
        for (var b = 0; b < lives; b++) {
          var bx = 1044 - bw + b * (batW + batGap);
          rect(ctx, bx, 52, batW, 14, fg);
          rect(ctx, bx, 52, batW, 4, '#FFFFFF');
        }
      }

      // Surge pips bottom-left
      var surgeFull = surge >= surgeMax;
      drawBitmapText(ctx, 'SURGE', 36, 98, surgeFull ? '#FFD93D' : fg, 'D57', 2, null);
      var pipW = 28, pipH = 14, pipGap = 7;
      for (var p = 0; p < surgeMax; p++) {
        var px = 36 + p * (pipW + pipGap), litPip = p < surge;
        rect(ctx, px, 118, pipW, pipH, litPip ? (surgeFull ? '#FFD93D' : '#F59E0B') : mixH(bg, '#FFFFFF', 0.16));
      }
      if (state.reserveId) {
        var rTxt = 'RES:' + String(state.reserveId).toUpperCase().slice(0, 6);
        drawBitmapText(ctx, rTxt, 36, 146, '#FFD93D', 'D57', 2, null);
      } else if (state.muted) {
        drawBitmapText(ctx, 'MUTED', 36, 146, '#F87171', 'D57', 2, null);
      }

      // Stage beat & Calm badge bottom-right
      var bTag = beat === 'boss' ? 'BOSS' : (beat === 'challenge' ? 'CHALLENGE' : 'STAGE ' + ((era.index || 0) + 1));
      var bCol = beat === 'boss' ? '#FF4D6D' : (beat === 'challenge' ? '#FFD93D' : light(fg, 0.2));
      drawBitmapText(ctx, bTag, 1044 - textWidth(bTag, 'D57', 3), 100, bCol, 'D57', 3, null);
      if (state.calm) {
        drawBitmapText(ctx, 'CALM', 1044 - textWidth('CALM', 'D57', 2), 146, onCol, 'D57', 2, null);
      } else if (state.blackoutMode) {
        drawBitmapText(ctx, 'BLK', 1044 - textWidth('BLK', 'D57', 2), 146, '#FFD93D', 'D57', 2, null);
      }

      ctx.restore();
      if (tex && tex.refresh) tex.refresh();
    }

    draw({ score: 0, share: 0, lives: 3, eraId: 'ny', calm: false, muted: false, classic: true });
    return {
      update: draw,
      destroy: function () {
        try { if (img) img.destroy(); } catch (e) {}
        try { if (scene.textures.remove) scene.textures.remove(key); } catch (e) {}
      }
    };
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
    createCallouts: createCallouts,
    createHUD: createHUD,
    drawAimPreview: drawAimPreview,
    setHighContrast: setHighContrast,
    textWidth: textWidth
  };
})();
