// Gridbreaker procedural renderer: GB.Render. Canvas textures only (WebGL + Canvas safe), zero system fonts.
(function () {
  var GB = (window.GB = window.GB || {});
  // ---------- colour helpers ----------
  function hexRgb(h) {
    h = String(h || '#000000'); if (h.charAt(0) !== '#') h = '#' + h;
    var n = parseInt(h.slice(1, 7), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function cssRgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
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
  // ---------- canvas helpers ----------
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
  // ---------- era style tables (adapted from docs/pilot/art/tools/look2/eras.py) ----------
  var BRICK_COLORS = {
    ny:      { C: '#E0442E', c: '#C0392B', G: '#E08A2E', g: '#B96F24', O: '#E6D23C', o: '#C9A227', '*': '#E0442E' },
    niagara: { C: '#BCBCBC', c: '#8C8C8C', G: '#8B5CF6', g: '#5A34C0', O: '#F87858', o: '#D82800', '*': '#FFD23F' },
    denmark: { C: '#8C93A8', c: '#B9A9B8', G: '#2F8FE0', g: '#1F63B8', O: '#F97316', o: '#C8431A', '*': '#FFE27A' },
    europe:  { C: '#7A2BE0', c: '#4A34E8', G: '#10A8E8', g: '#1E6CF0', O: '#F89010', o: '#F04818', '*': '#F8D810' },
    vietnam: { C: '#4A4E66', c: '#7E6A74', G: '#127C86', g: '#0E5A6C', O: '#C4261E', o: '#8E1616', '*': '#FFC24A' },
    asia:    { C: '#777C90', c: '#50546A', G: '#3E8C98', g: '#2E6B74', O: '#D8481E', o: '#B03A18', '*': '#FFB020' }
  };
  var FAM_COLORS = {
    ny:      { catch: '#10B981', dodge: '#DC2626', gamble: '#F59E0B' },
    niagara: { catch: '#00A844', dodge: '#D82800', gamble: '#E89000' },
    denmark: { catch: '#1FA86A', dodge: '#D03A3A', gamble: '#E08A1E' },
    europe:  { catch: '#12A84A', dodge: '#D01818', gamble: '#E0A000' },
    vietnam: { catch: '#0E9F6E', dodge: '#C81E1E', gamble: '#D98A0B' },
    asia:    { catch: '#0E9F6E', dodge: '#D02020', gamble: '#D98A0B' }
  };
  var RIM_COLORS = { ny: '#FFFFFF', niagara: '#FFFFFF', denmark: '#FFFFFF', europe: '#FFFFFF', vietnam: '#FFE2A8', asia: '#F2E9D8' };
  var BRICK_KINDS = ['C', 'c', 'G', 'g', 'O', 'o', '*'];
  // ---------- bitmap font: digits from GB.DIGITS + this 5x7 set ----------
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
    '/': '....#|...#.|...#.|..#..|.#...|.#...|#....', '.': '.....|.....|.....|.....|.....|.....|..#..'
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
  // ---------- brick / bat / drop painters (72x36, 232x36, 104x52 canvases) ----------
  function drawBrick(ctx, era, k) {
    var C = (BRICK_COLORS[era] || BRICK_COLORS.ny)[k] || '#888888';
    if (era === 'ny') {                                   // flat bar + colour gel
      rect(ctx, 0, 4, 68, 28, C);
      if (k === '*') rect(ctx, 18, 12, 32, 12, '#FFFFFF');
    } else if (era === 'niagara') {                       // 1px bevel (4px here) + rivets
      rect(ctx, 0, 0, 72, 36, '#000000'); rect(ctx, 0, 0, 68, 32, C);
      rect(ctx, 0, 0, 68, 4, light(C, 0.55)); rect(ctx, 0, 0, 4, 32, light(C, 0.55));
      rect(ctx, 0, 28, 68, 4, shade(C, 0.4)); rect(ctx, 64, 0, 4, 32, shade(C, 0.4));
      if (k === 'C' || k === 'c') { rect(ctx, 12, 12, 8, 8, shade(C, 0.4)); rect(ctx, 48, 12, 8, 8, shade(C, 0.4)); }
      if (k === '*') rect(ctx, 20, 8, 28, 16, '#FFFFFF');
    } else if (era === 'denmark') {                       // shaded block + inset slot
      vGrad(ctx, 0, 0, 72, 36, [light(C, 0.42), C, shade(C, 0.38)]);
      rect(ctx, 0, 0, 72, 3, light(C, 0.7)); rect(ctx, 0, 0, 3, 36, light(C, 0.5));
      rect(ctx, 0, 33, 72, 3, shade(C, 0.62)); rect(ctx, 69, 0, 3, 36, shade(C, 0.55));
      if ('cCgG'.indexOf(k) >= 0) { rrFill(ctx, 16, 12, 40, 12, 3, shade(C, 0.25)); rect(ctx, 16, 21, 40, 3, light(C, 0.4)); }
      if (k === 'O') rect(ctx, 8, 16, 56, 3, shade(C, 0.45));
      if (k === '*') { rect(ctx, 12, 8, 48, 20, '#FFF6CF'); rect(ctx, 34, 8, 4, 20, '#C87A1E'); }
    } else if (era === 'europe') {                        // mitred bevel
      rect(ctx, 0, 0, 72, 36, C);
      poly(ctx, [[0, 0], [72, 0], [64, 8], [8, 8]], light(C, 0.62));
      poly(ctx, [[0, 0], [8, 8], [8, 28], [0, 36]], light(C, 0.35));
      poly(ctx, [[0, 36], [72, 36], [64, 28], [8, 28]], shade(C, 0.6));
      poly(ctx, [[72, 0], [72, 36], [64, 28], [64, 8]], shade(C, 0.4));
      for (var j = 0; j < 5; j++) rect(ctx, 10 + j * 11, 10, 7, 16, mixH(light(C, 0.22), shade(C, 0.18), j / 4));
      if (k === 'C') { rect(ctx, 24, 14, 24, 8, shade(C, 0.5)); rect(ctx, 24, 22, 24, 2, light(C, 0.5)); }
      if (k === '*') rect(ctx, 22, 10, 28, 16, '#FFFFFF');
    } else if (era === 'vietnam') {                       // rounded lacquer tile, gold inset
      traceRR(ctx, 1, 1, 70, 34, 14);
      if (ctx.createLinearGradient) {
        var g = ctx.createLinearGradient(0, 0, 0, 36);
        g.addColorStop(0, light(C, 0.3)); g.addColorStop(0.5, C); g.addColorStop(1, shade(C, 0.45));
        ctx.fillStyle = g;
      } else ctx.fillStyle = C;
      ctx.fill();
      ctx.strokeStyle = k === '*' ? '#FFD682' : 'rgba(255,214,130,0.55)'; ctx.lineWidth = 2;
      traceRR(ctx, 12, 9, 48, 18, 8); ctx.stroke();
      rect(ctx, 16, 6, 40, 3, 'rgba(255,255,255,0.65)');
      if (k === '*') { rect(ctx, 18, 10, 36, 16, '#FFF6D2'); rect(ctx, 34, 10, 4, 16, '#965014'); }
    } else if (era === 'asia') {                          // 3D block: front face + lit furnace eyes
      if (k === '*') {
        vGrad(ctx, 0, 0, 72, 36, ['#FFF3B0', '#FFB020', '#E04808']);
        rect(ctx, 16, 8, 10, 20, '#3A0A00'); rect(ctx, 46, 8, 10, 20, '#3A0A00');
        rect(ctx, 19, 14, 4, 8, '#FFB020'); rect(ctx, 49, 14, 4, 8, '#FFB020');
      } else {
        vGrad(ctx, 0, 0, 72, 26, [light(C, 0.25), C]);
        vGrad(ctx, 0, 26, 72, 10, [shade(C, 0.5), shade(C, 0.72)]);
        rect(ctx, 0, 0, 72, 3, light(C, 0.6)); rect(ctx, 0, 0, 3, 26, light(C, 0.35));
        rect(ctx, 69, 0, 3, 26, shade(C, 0.4)); rect(ctx, 0, 26, 72, 2, shade(C, 0.65));
      }
    } else {
      rect(ctx, 0, 0, 72, 36, C);
    }
  }
  function drawBat(ctx, era) {
    if (era === 'ny') {
      rect(ctx, 0, 8, 232, 20, '#3F8FE0');
    } else if (era === 'niagara') {
      rect(ctx, 10, 10, 222, 26, '#04101A'); rect(ctx, 4, 2, 224, 32, '#000000');
      rect(ctx, 6, 4, 220, 14, '#8B5CF6'); rect(ctx, 6, 4, 220, 3, '#FFFFFF'); rect(ctx, 6, 15, 220, 4, '#5A34C0');
      rect(ctx, 6, 4, 40, 14, '#FFD23F'); rect(ctx, 6, 4, 40, 3, '#FFFFFF'); rect(ctx, 6, 15, 40, 3, '#E89000');
      rect(ctx, 186, 4, 40, 14, '#FFD23F'); rect(ctx, 186, 4, 40, 3, '#FFFFFF'); rect(ctx, 186, 15, 40, 3, '#E89000');
    } else if (era === 'denmark') {
      var ramp = ['#24344E', '#C2CEDC', '#FFFFFF', '#C2CEDC', '#97A8BE', '#6E829C', '#4D6080', '#4D6080', '#24344E'];
      for (var j = 0; j < ramp.length; j++) rect(ctx, 0, j * 4, 232, 4, ramp[j]);
      vGrad(ctx, 8, 4, 44, 28, ['#FFC07A', '#C85A14', '#9A3A08']);
      vGrad(ctx, 180, 4, 44, 28, ['#FFC07A', '#C85A14', '#9A3A08']);
    } else if (era === 'europe') {
      vGrad(ctx, 0, 0, 232, 36, ['#282C34', '#A8B0C0', '#FFFFFF', '#A8B0C0', '#282C34']);
      vGrad(ctx, 0, 0, 36, 36, ['#043818', '#A8FFC8', '#043818']);
      vGrad(ctx, 196, 0, 36, 36, ['#043818', '#A8FFC8', '#043818']);
      rect(ctx, 36, 0, 2, 36, '#000000'); rect(ctx, 194, 0, 2, 36, '#000000');
    } else if (era === 'vietnam') {
      vGrad(ctx, 0, 0, 232, 36, ['#FF8A6A', '#C4261E', '#8E1616', '#4A0A0A']);
      rect(ctx, 0, 0, 34, 36, '#D9A441'); rect(ctx, 0, 4, 34, 4, '#FFF0C0'); rect(ctx, 0, 28, 34, 4, '#8A5A14');
      rect(ctx, 198, 0, 34, 36, '#D9A441'); rect(ctx, 198, 4, 34, 4, '#FFF0C0'); rect(ctx, 198, 28, 34, 4, '#8A5A14');
      rect(ctx, 36, 5, 160, 3, '#FFC8B0');
    } else if (era === 'asia') {
      vGrad(ctx, 0, 0, 232, 26, ['#B8FFE0', '#20C890', '#0E9F6E']);
      vGrad(ctx, 0, 26, 232, 10, ['#075A40', '#03301F']);
      vGrad(ctx, 0, 0, 32, 26, ['#F2E9D8', '#A89878']); vGrad(ctx, 0, 26, 32, 10, ['#5A5040', '#2A251C']);
      vGrad(ctx, 200, 0, 32, 26, ['#F2E9D8', '#A89878']); vGrad(ctx, 200, 26, 32, 10, ['#5A5040', '#2A251C']);
    } else {
      rect(ctx, 0, 0, 232, 36, '#FFFFFF');
    }
  }
  function traceShape(ctx, fam, x, y, w, h) {
    if (fam === 'catch') { traceRR(ctx, x, y, w, h, h / 2); return; }
    ctx.beginPath();
    if (fam === 'gamble') {
      var k = h * 0.38;
      var pts = [[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]];
    } else {
      var n = h * 0.5 * 0.7;
      var pts2 = [[x, y], [x + w, y], [x + w - n, y + h / 2], [x + w, y + h], [x, y + h], [x + n, y + h / 2]];
      pts = pts2;
    }
    for (var i = 0; i < pts.length; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
    ctx.closePath();
  }
  function setHighContrast(flag) {
    GB._highContrast = !!flag;
    return GB._highContrast;
  }
  function drawDrop(ctx, era, id) {
    var drop = GB.DROPS[id], fam = drop.family;
    var fill = (FAM_COLORS[era] || FAM_COLORS.ny)[fam] || '#888888';
    var rim = RIM_COLORS[era] || '#FFFFFF';
    // #3: catch-family emerald glow ring around the pill silhouette so
    // catch drops pop from dodge/gamble at a glance (unless trails off).
    if (fam === 'catch' && !GB._trailsOff) {
      var aura = GB._highContrast ? '#2BFFB0' : '#22E69A';
      traceShape(ctx, fam, 0, 0, 104, 52); ctx.fillStyle = aura; ctx.fill();
      traceShape(ctx, fam, 2, 2, 100, 48); ctx.fillStyle = light(aura, 0.45); ctx.fill();
      traceShape(ctx, fam, 3, 3, 98, 46); ctx.fillStyle = rim; ctx.fill();
      traceShape(ctx, fam, 6, 6, 92, 40); ctx.fillStyle = fill; ctx.fill();
      if (GB._highContrast) {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
        traceShape(ctx, fam, 6, 6, 92, 40); ctx.stroke();
      }
    } else {
      traceShape(ctx, fam, 0, 0, 104, 52); ctx.fillStyle = rim; ctx.fill();
      traceShape(ctx, fam, 4, 4, 96, 44); ctx.fillStyle = fill; ctx.fill();
      if (GB._highContrast && fam === 'catch') {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
        traceShape(ctx, fam, 4, 4, 96, 44); ctx.stroke();
      }
    }
    var rows = String(drop.glyph).split('|'), cs = 4;
    var gx = (104 - 9 * cs) / 2, gy = (52 - rows.length * cs) / 2;
    for (var pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? shade(fill, 0.55) : '#FFFFFF';
      var ox = gx + (pass === 0 ? 2 : 0), oy = gy + (pass === 0 ? 2 : 0);
      for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++)
        if (rows[r].charAt(c) === '#') ctx.fillRect(ox + c * cs, oy + r * cs, cs, cs);
    }
  }
  // ---------- field / frame / dock / enemies ----------
  function drawField(ctx, era) {
    var W = 1008, H = 1456, x, y;
    if (era === 'ny' || era === 'europe') { rect(ctx, 0, 0, W, H, '#000000'); return; }
    if (era === 'niagara') {
      rect(ctx, 0, 0, W, H, '#0B2838');
      for (y = 0; y < H; y += 48) for (x = 0; x < W; x += 48) {
        var o = ((y / 48) % 2) ? 24 : 0;
        for (var i = 0; i < 3; i++) {
          rect(ctx, x + ((o + i * 4) % 48), y + 24 - i * 4, 4, 4, '#12405A');
          rect(ctx, x + ((o + 20 - i * 4) % 48), y + 24 - i * 4, 4, 4, '#12405A');
        }
        rect(ctx, x + ((o + 8) % 48), y + 36, 8, 4, '#081C28');
      }
      return;
    }
    if (era === 'denmark') {
      rect(ctx, 0, 0, W, H, '#1B3B6C');
      for (y = 0; y < H; y += 144) for (x = 0; x < W; x += 144) {
        rect(ctx, x, y, 144, 4, '#264C86'); rect(ctx, x, y, 4, 144, '#264C86');
        rect(ctx, x, y + 140, 144, 4, '#122C56'); rect(ctx, x + 140, y, 4, 144, '#122C56');
      }
      return;
    }
    if (era === 'vietnam') {
      vGrad(ctx, 0, 0, W, H, ['#0A0D1C', '#16265A', '#24346A']);
      for (x = 0; x <= W; x += 168) rect(ctx, x, 0, 4, H, 'rgba(255,255,255,0.10)');
      for (y = 0; y <= H; y += 504) rect(ctx, 0, y, W, 10, 'rgba(0,0,0,0.45)');
      for (x = 0; x <= W; x += 504) rect(ctx, x, 0, 10, H, 'rgba(0,0,0,0.45)');
      return;
    }
    if (era === 'asia') {
      rect(ctx, 0, 0, W, H, '#15171C');
      var shades = ['#171A20', '#13151A', '#1A1D23', '#15181F'];
      for (y = 0, x = 0; y < H; y += 252) for (x = 0; x < W; x += 252) {
        var idx = Math.abs(Math.floor(x / 252) + Math.floor(y / 252) * 3) % shades.length;
        rect(ctx, x + 2, y + 2, 248, 248, shades[idx]);
        rect(ctx, x + 24 + idx * 30, y + 40, 60, 4, 'rgba(255,255,255,0.05)');
        rect(ctx, x + 60, y + 150 + idx * 12, 80, 4, 'rgba(0,0,0,0.35)');
      }
      return;
    }
    rect(ctx, 0, 0, W, H, '#000000');
  }
  function wallStripes(ctx, vertical, ramp) {
    var i, sw = ramp.length ? (vertical ? 36 / ramp.length : 36 / ramp.length) : 1;
    for (i = 0; i < ramp.length; i++) {
      if (vertical) {
        rect(ctx, i * sw, 192, sw, 1456, ramp[i]);
        rect(ctx, 1044 + i * sw, 192, sw, 1456, ramp[i]);
      } else {
        rect(ctx, 0, 192 + i * sw, 1080, sw, ramp[i]);
      }
    }
  }
  function drawFrame(ctx, era) {
    var topH = 36;
    if (era === 'ny') {
      rect(ctx, 0, 192, 36, 1456, '#FFFFFF'); rect(ctx, 1044, 192, 36, 1456, '#FFFFFF');
      rect(ctx, 0, 192, 1080, topH, '#FFFFFF');
    } else if (era === 'niagara') {
      wallStripes(ctx, true, ['#F8F8F8', '#BCBCBC', '#BCBCBC', '#7C7C7C', '#7C7C7C', '#404040']);
      wallStripes(ctx, false, ['#F8F8F8', '#BCBCBC', '#BCBCBC', '#7C7C7C', '#7C7C7C', '#404040']);
      rect(ctx, 10, 202, 16, 16, '#8B5CF6'); rect(ctx, 13, 205, 10, 6, '#FFD23F');
      rect(ctx, 1054, 202, 16, 16, '#8B5CF6'); rect(ctx, 1057, 205, 10, 6, '#FFD23F');
    } else if (era === 'denmark') {
      wallStripes(ctx, true, ['#E8EEF4', '#C2CEDC', '#97A8BE', '#6E829C', '#4D6080', '#6E829C', '#97A8BE', '#4D6080', '#24344E']);
      wallStripes(ctx, false, ['#E8EEF4', '#C2CEDC', '#97A8BE', '#6E829C', '#4D6080', '#6E829C', '#97A8BE', '#4D6080']);
      for (var y = 254; y < 1620; y += 96) {
        rect(ctx, 8, y, 20, 16, '#24344E'); rect(ctx, 8, y + 3, 16, 10, '#F97316'); rect(ctx, 8, y + 3, 16, 3, '#FFE27A');
        rect(ctx, 1052, y, 20, 16, '#24344E'); rect(ctx, 1052, y + 3, 16, 10, '#F97316'); rect(ctx, 1052, y + 3, 16, 3, '#FFE27A');
      }
    } else if (era === 'europe') {
      var ramp = [];
      for (var i = 0; i < 18; i++) ramp.push(mixH('#30343C', '#FFFFFF', Math.max(0, 1 - Math.abs(i - 6) / 9)));
      wallStripes(ctx, true, ramp); wallStripes(ctx, false, ramp.slice(0, 18));
    } else if (era === 'vietnam') {
      vGrad(ctx, 0, 192, 36, 1456, ['#5A1410', '#2A0A08']); vGrad(ctx, 1044, 192, 36, 1456, ['#5A1410', '#2A0A08']);
      vGrad(ctx, 0, 192, 1080, topH, ['#5A1410', '#2A0A08']);
      rect(ctx, 29, 252, 3, 1360, '#D9A441'); rect(ctx, 1048, 252, 3, 1360, '#D9A441');
      rect(ctx, 36, 222, 1008, 3, '#D9A441');
    } else if (era === 'asia') {
      vGrad(ctx, 0, 192, 36, 1456, ['#4A4640', '#25231F']); vGrad(ctx, 1044, 192, 36, 1456, ['#4A4640', '#25231F']);
      vGrad(ctx, 0, 192, 1080, topH, ['#5A554C', '#3A362F']);
      rect(ctx, 36, 228, 1008, 10, 'rgba(0,0,0,0.5)');
      rect(ctx, 34, 238, 3, 1400, '#7A7264'); rect(ctx, 1043, 238, 3, 1400, '#7A7264');
    } else {
      rect(ctx, 0, 192, 36, 1456, '#FFFFFF'); rect(ctx, 1044, 192, 36, 1456, '#FFFFFF'); rect(ctx, 0, 192, 1080, topH, '#FFFFFF');
    }
  }
  function dockPlaceholder(ctx, era) {
    var e = GB.ERAS[era] || {}, bg = e.bg || '#000000', frame = e.frame || '#FFFFFF';
    rect(ctx, 0, 0, 1080, 272, shade(bg === '#000000' ? '#111111' : bg, 0.25));
    for (var x = 0; x < 1080; x += 72) {
      var hgt = 40 + Math.abs(Math.sin(x * 0.37 + era.length)) * 90;
      rect(ctx, x + 6, 272 - hgt, 60, hgt, shade(bg, 0.55));
    }
    rect(ctx, 0, 0, 1080, 5, frame);
  }
  function drawSmog(ctx) {
    var blobs = [[44, 50, 36], [86, 38, 46], [132, 46, 42], [178, 54, 36], [104, 62, 48], [62, 66, 32], [156, 66, 34]];
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i];
      if (ctx.createRadialGradient) {
        var g = ctx.createRadialGradient(b[0], b[1], b[2] * 0.2, b[0], b[1], b[2]);
        g.addColorStop(0, 'rgba(140,132,148,0.75)'); g.addColorStop(1, 'rgba(90,85,96,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill();
      } else circ(ctx, b[0], b[1], b[2], 'rgba(110,106,118,0.6)');
    }
    for (var j = 0; j < 4; j++) circ(ctx, blobs[j][0] - 4, blobs[j][1] - 6, blobs[j][2] * 0.55, 'rgba(180,172,186,0.35)');
  }
  function drawTrain(ctx) {
    rect(ctx, 0, 102, 144, 4, '#8A8F98'); rect(ctx, 0, 110, 144, 4, '#45484E');
    rect(ctx, 8, 38, 84, 44, '#4B4F58'); rect(ctx, 8, 38, 84, 6, '#7C8088'); rect(ctx, 8, 76, 84, 6, '#2E3136');
    ctx.fillStyle = '#1B1B1E';
    ctx.beginPath(); ctx.arc(26, 38, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(50, 34, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(74, 38, 13, 0, Math.PI * 2); ctx.fill();
    rect(ctx, 24, 52, 5, 24, '#2E3136'); rect(ctx, 48, 52, 5, 24, '#2E3136'); rect(ctx, 72, 52, 5, 24, '#2E3136');
    rect(ctx, 96, 30, 40, 52, '#3C3E46'); rect(ctx, 96, 30, 40, 6, '#6A6E78');
    rect(ctx, 104, 48, 24, 24, '#FFB020'); rect(ctx, 110, 54, 12, 12, '#FFE9A8');
    rect(ctx, 122, 12, 10, 20, '#3C3E46'); rect(ctx, 120, 12, 14, 4, '#6A6E78');
    [[28, 92], [72, 92], [116, 92]].forEach(function (p) { circ(ctx, p[0], p[1], 10, '#232428'); circ(ctx, p[0], p[1], 4, '#8A8F98'); });
  }
  function drawSlick(ctx) {
    rrFill(ctx, 2, 6, 220, 24, 12, '#1B1724');
    rect(ctx, 10, 6, 204, 4, '#D9C8FF');
    rect(ctx, 18, 13, 52, 5, '#A77BFF'); rect(ctx, 78, 13, 52, 5, '#4FD0E0'); rect(ctx, 138, 13, 52, 5, '#E86FB0');
    rect(ctx, 18, 24, 188, 4, '#0D0A12');
  }
  function drawChain(ctx) {
    for (var x = 4; x < 980; x += 26) {
      var mid = x > 470 && x < 540;
      if (mid) continue;
      rect(ctx, x, 12, 20, 12, '#8A8F98'); rect(ctx, x + 4, 16, 12, 4, '#15171C');
    }
    rect(ctx, 494, 2, 6, 14, '#8A8F98'); rect(ctx, 524, 2, 6, 14, '#8A8F98'); rect(ctx, 494, 2, 36, 6, '#8A8F98');
    rect(ctx, 484, 12, 56, 24, '#000000'); rect(ctx, 487, 15, 50, 18, '#FFB020');
    circ(ctx, 512, 22, 4, '#000000'); rect(ctx, 510, 24, 4, 8, '#000000');
  }
  // ---------- texture plumbing ----------
  function ctxOf(tex) {
    if (!tex) return null;
    if (tex.context) return tex.context;
    if (tex.canvas && tex.canvas.getContext) { try { return tex.canvas.getContext('2d'); } catch (e) { return null; } }
    return null;
  }
  function makeTex(scene, key, w, h, drawFn) {
    if (scene.textures.exists && scene.textures.exists(key)) return scene.textures.get ? scene.textures.get(key) : null;
    var tex = scene.textures.createCanvas(key, w, h);
    var ctx = ctxOf(tex);
    if (ctx) {
      try { if (ctx.clearRect) ctx.clearRect(0, 0, w, h); } catch (e) {}
      if (drawFn) drawFn(ctx, tex);
      try { if (tex.refresh) tex.refresh(); } catch (e) {}
    }
    return tex;
  }
  function initTextures(scene) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return;
    makeTex(scene, 'ball', 28, 28, function (ctx) { circ(ctx, 14, 14, 14, '#FFFFFF'); });
    var eras = GB.ERA_ORDER || ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];
    eras.forEach(function (era) {
      BRICK_KINDS.forEach(function (k) {
        makeTex(scene, 'brick_' + era + '_' + k, 72, 36, function (ctx) { drawBrick(ctx, era, k); });
      });
      makeTex(scene, 'bat_' + era, 232, 36, function (ctx) { drawBat(ctx, era); });
      (GB.DROP_IDS || []).forEach(function (d) {
        makeTex(scene, 'drop_' + era + '_' + d, 104, 52, function (ctx) { drawDrop(ctx, era, d); });
      });
      makeTex(scene, 'field_' + era, 1008, 1456, function (ctx) { drawField(ctx, era); });
      makeTex(scene, 'frame_' + era, 1080, 1920, function (ctx) { drawFrame(ctx, era); });
      var dockTex = makeTex(scene, 'dock_' + era, 1080, 272, function (ctx) { dockPlaceholder(ctx, era); });
      try {
        var src = GB.ART && GB.ART['dock-' + era];
        if (src && typeof Image !== 'undefined') {
          var img = new Image();
          img.onload = function () {
            try {
              var c2 = ctxOf(dockTex); if (!c2 || !img.width || !img.height) return;
              var s = Math.max(1080 / img.width, 272 / img.height);
              var dw = img.width * s, dh = img.height * s;
              c2.clearRect(0, 0, 1080, 272);
              c2.drawImage(img, (1080 - dw) / 2, (272 - dh) / 2, dw, dh);
              if (dockTex.refresh) dockTex.refresh();
            } catch (e) {}
          };
          img.onerror = function () {};
          img.src = src;
        }
      } catch (e) {}
    });
    // Banana art pack embedded in GB.ART: fam-*, icon-* and postcard-* keys
    // load as Phaser textures under their exact key names.
    try {
      var art = GB.ART || {};
      Object.keys(art).forEach(function (key) {
        if (key.indexOf('fam-') !== 0 && key.indexOf('icon-') !== 0 && key.indexOf('postcard-') !== 0) return;
        try {
          if (scene.textures.exists && scene.textures.exists(key)) return;
          if (!scene.textures.addImage || typeof Image === 'undefined' || !art[key]) return;
          var img = new Image();
          var added = false;
          var addImg = function () {
            if (added) return;
            try {
              if (scene.textures.exists && scene.textures.exists(key)) { added = true; return; }
              scene.textures.addImage(key, img);
              added = true;
            } catch (e) {}
          };
          img.onload = addImg;
          img.onerror = function () {};
          img.src = art[key];
          // Real images report complete=false while loading (onload adds them);
          // already-complete / stub images are added right away.
          try { if (img.complete !== false) addImg(); } catch (e) { addImg(); }
        } catch (e) {}
      });
    } catch (e) {}
    makeTex(scene, 'enemy_smog', 224, 96, drawSmog);
    makeTex(scene, 'enemy_train', 144, 120, drawTrain);
    makeTex(scene, 'enemy_slick', 224, 36, drawSlick);
    makeTex(scene, 'enemy_chain', 1008, 36, drawChain);
  }
  // ---------- text textures ----------
  function makeTextTexture(scene, key, text, color, scale, fontKey) {
    if (!scene || !scene.textures || !scene.textures.createCanvas) return key;
    scale = scale || 4;
    var font = fontFor(fontKey);
    var t = String(text == null ? '' : text).toUpperCase();
    var maxRows = 7;
    for (var i = 0; i < t.length; i++) {
      var r = glyphRows(font, t.charAt(i));
      if (r) maxRows = Math.max(maxRows, String(r).split('|').length);
    }
    var w = Math.max(1, Math.ceil(textWidth(t, fontKey, scale) + scale));
    var h = Math.max(1, maxRows * scale + scale);
    var tex = null, exists = false;
    try { exists = !!(scene.textures.exists && scene.textures.exists(key)); } catch (e) {}
    if (exists && scene.textures.get) { try { tex = scene.textures.get(key); } catch (e) {} }
    if (!tex) {
      tex = scene.textures.createCanvas(key, w, h);
    } else {
      try {
        var cv = tex.canvas;
        if (cv) { if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h; }
        if (typeof tex.setSize === 'function') tex.setSize(w, h);
        else if (typeof tex.resize === 'function') tex.resize(w, h);
      } catch (e) {}
    }
    var ctx = ctxOf(tex);
    if (ctx) {
      try { if (ctx.clearRect) ctx.clearRect(0, 0, w, h); } catch (e) {}
      drawBitmapText(ctx, t, 0, 0, color || '#FFFFFF', fontKey, scale, null);
      try { if (tex.refresh) tex.refresh(); } catch (e) {}
    }
    return key;
  }
  // ---------- HUD ----------
  function createHUD(scene) {
    var key = 'gb_hud', W = 1080, H = 192;
    var tex = null, exists = false;
    try { exists = !!(scene.textures.exists && scene.textures.exists(key)); } catch (e) {}
    if (exists && scene.textures.get) { try { tex = scene.textures.get(key); } catch (e) {} }
    if (!tex) tex = scene.textures.createCanvas(key, W, H);
    else {
      try {
        if (tex.canvas) { if (tex.canvas.width !== W) tex.canvas.width = W; if (tex.canvas.height !== H) tex.canvas.height = H; }
        if (typeof tex.setSize === 'function') tex.setSize(W, H);
        else if (typeof tex.resize === 'function') tex.resize(W, H);
      } catch (e) {}
    }
    var ctx = ctxOf(tex);
    var img = null;
    try {
      if (scene.add && scene.add.image) {
        img = scene.add.image(0, 0, key);
        if (img && img.setOrigin) img.setOrigin(0, 0);
        if (img && img.setDepth) img.setDepth(50);
      }
    } catch (e) {}
    var lastHudKey = null;
    function draw(state) {
      if (!ctx) return;
      state = state || {};
      var eraId = state.eraId || 'ny';
      var hc = state.highContrast != null ? !!state.highContrast : !!GB._highContrast;
      var surgeMax = Math.max(1, Math.floor(state.surgeMax != null ? state.surgeMax : 3));
      var surge = Math.max(0, Math.min(surgeMax, Math.floor(state.surge || 0)));
      var hudKey = eraId + '|' + Math.floor(state.score || 0) + '|' + Math.round(state.share || 0) + '|' + Math.floor(state.lives || 0) + '|' + (state.unlimitedLives ? 1 : 0) + '|' + surge + '|' + surgeMax + '|' + (state.reserveId || '') + '|' + (state.blackoutMode ? 1 : 0) + '|' + (hc ? 1 : 0);
      if (hudKey === lastHudKey) return;
      lastHudKey = hudKey;
      var era = GB.ERAS[eraId] || GB.ERAS.ny || {};
      var font = era.font || 'D57';
      var bg = era.bg || '#000000', fg = era.frame || '#FFFFFF';
      try { if (ctx.clearRect) ctx.clearRect(0, 0, W, H); } catch (e) {}
      rect(ctx, 0, 0, W, H, bg);
      rect(ctx, 0, H - 5, W, 5, fg);
      // score top-left
      drawBitmapText(ctx, 'SCORE', 36, 16, fg, 'D57', 3, null);
      var scoreStr = String(Math.max(0, Math.floor(state.score || 0)));
      drawBitmapText(ctx, scoreStr, 36, 50, fg, font, font === 'D35' ? 7 : 5, null);
      // 20-lamp clean-share meter top-centre
      var share = Math.max(0, Math.min(100, state.share || 0));
      var lit = Math.round(share / 100 * 20);
      var label = 'CLEAN SHARE';
      drawBitmapText(ctx, label, (W - textWidth(label, 'D57', 3)) / 2, 16, fg, 'D57', 3, null);
      var lampW = 22, gap = 6, totalW = 20 * lampW + 19 * gap, lx0 = (W - totalW) / 2;
      var onCol = (FAM_COLORS[eraId] || FAM_COLORS.ny).catch, offCol = mixH(bg, '#FFFFFF', 0.16);
      for (var i = 0; i < 20; i++) {
        var lx = lx0 + i * (lampW + gap), on = i < lit;
        rect(ctx, lx, 52, lampW, 28, on ? onCol : offCol);
        rect(ctx, lx, 52, lampW, 5, on ? light(onCol, 0.5) : light(offCol, 0.4));
      }
      var pct = String(Math.round(share)) + '%';
      var pScale = font === 'D35' ? 6 : 4;
      drawBitmapText(ctx, pct, (W - textWidth(pct, font, pScale)) / 2, 94, fg, font, pScale, null);
      // lives as mini bats top-right
      var livesLabel = 'LIVES';
      drawBitmapText(ctx, livesLabel, 1044 - textWidth(livesLabel, 'D57', 3), 16, fg, 'D57', 3, null);
      if (state.unlimitedLives) {
        drawBitmapText(ctx, 'INF', 1044 - textWidth('INF', 'D57', 5), 50, onCol, 'D57', 5, null);
      } else {
        var lives = Math.max(0, Math.min(8, Math.floor(state.lives || 0)));
        var batW = 64, batGap = 12, bw = lives ? lives * batW + (lives - 1) * batGap : 0;
        for (var b = 0; b < lives; b++) {
          var bx = 1044 - bw + b * (batW + batGap);
          rect(ctx, bx, 56, batW, 13, fg);
          rect(ctx, bx, 56, batW, 4, light(fg, 0.35));
        }
      }
      // #5 Surge pips + #6 Reserve slot (optional state fields, compact strip
      // in the free left/bottom area below SCORE so nothing overlaps).
      var hc = state.highContrast != null ? !!state.highContrast : !!GB._highContrast;
      var surgeMax = Math.max(1, Math.floor(state.surgeMax != null ? state.surgeMax : 3));
      var surge = Math.max(0, Math.min(surgeMax, Math.floor(state.surge || 0)));
      var surgeFull = surge >= surgeMax;
      drawBitmapText(ctx, 'SURGE', 36, 98, surgeFull ? '#FFD23F' : fg, 'D57', 2, null);
      var pipW = 30, pipH = 15, pipGap = 8;
      for (var p = 0; p < surgeMax; p++) {
        var px = 36 + p * (pipW + pipGap), litPip = p < surge;
        rect(ctx, px, 118, pipW, pipH, litPip ? (surgeFull ? '#FFD23F' : '#F59E0B') : mixH(bg, '#FFFFFF', 0.16));
        if (litPip) rect(ctx, px, 118, pipW, 4, '#FFF3B0');
        if (hc || surgeFull) {  // bright rim so pips read in high contrast / at full
          rect(ctx, px, 118, pipW, 2, '#FFFFFF'); rect(ctx, px, 131, pipW, 2, '#FFFFFF');
          rect(ctx, px, 118, 2, pipH, '#FFFFFF'); rect(ctx, px + pipW - 2, 118, 2, pipH, '#FFFFFF');
        }
      }
      if (hc && !surgeFull) drawBitmapText(ctx, 'HC', 36 + surgeMax * (pipW + pipGap) + 6, 98, '#FFFFFF', 'D57', 2, null);
      var reserveTxt = state.reserveId ? 'RES: ' + String(state.reserveId).toUpperCase() : null;
      var reserveW = 0;
      if (reserveTxt) {
        reserveW = textWidth(reserveTxt, 'D57', 3);
        // badge outline box around the reserve label
        rect(ctx, 30, 142, reserveW + 16, 32, '#FFD23F');
        rect(ctx, 34, 146, reserveW + 8, 24, bg);
        drawBitmapText(ctx, reserveTxt, 38, 147, '#FFD23F', 'D57', 3, null);
      }
      if (state.blackoutMode) {
        var blkTxt = 'BLK';
        drawBitmapText(ctx, blkTxt, (W - textWidth(blkTxt, 'D57', 3)) / 2, 148, '#FFD23F', 'D57', 3, null);
      }
      if (state.muted) {
        var mutedX = reserveTxt ? 38 + reserveW + 24 : 36;
        if (mutedX > 520) mutedX = 36;  // very long reserve id: fall back, never run off-strip
        drawBitmapText(ctx, 'MUTED', mutedX, 150, '#F87171', 'D57', 3, null);
      }
      if (state.calm) {
        var calmTxt = 'CALM';
        drawBitmapText(ctx, calmTxt, 1044 - textWidth(calmTxt, 'D57', 3), 150, onCol, 'D57', 3, null);
      }
      try { if (tex && tex.refresh) tex.refresh(); } catch (e) {}
    }
    draw({ score: 0, share: 0, lives: 0, eraId: 'ny', calm: false, muted: false });
    return {
      update: function (state) { draw(state); },
      destroy: function () {
        try { if (img && img.destroy) img.destroy(); } catch (e) {}
        try { if (scene.textures.remove) scene.textures.remove(key); } catch (e) {}
      }
    };
  }
  // ---------- screen tear ----------
  function playTearEffect(scene, fromEraId, toEraId, calmMode, onDone) {
    var g = null, finished = false;
    try { if (scene && scene.add && scene.add.graphics) g = scene.add.graphics(); } catch (e) {}
    try { if (g && g.setDepth) g.setDepth(1000); } catch (e) {}
    function finish() {
      if (finished) return; finished = true;
      try { if (g && g.clear) g.clear(); } catch (e) {}
      try { if (g && g.destroy) g.destroy(); } catch (e) {}
      if (onDone) onDone();
    }
    var to = GB.ERAS[toEraId] || GB.ERAS.ny || {};
    var dur = calmMode ? 250 : 420;
    var jag = [], seed = 1234567;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    for (var y = 192; y <= 1648; y += 72) jag.push({ y: y, off: (rnd() - 0.5) * 64 });
    function drawFrame(p) {
      if (!g || !g.clear) return;
      p = Math.max(0, Math.min(1, p));
      try { g.clear(); } catch (e) { return; }
      if (calmMode) {  // smooth fade, zero flash
        var a = 0.45 * Math.sin(Math.PI * p);
        if (g.fillStyle) g.fillStyle(intColor(to.bg || '#000000'), a);
        if (g.fillRect) g.fillRect(0, 192, 1080, 1456);
        return;
      }
      var gap = Math.sin(Math.PI * p) * 230;
      var alpha = 0.5 + 0.4 * Math.sin(Math.PI * p);
      if (g.fillStyle) g.fillStyle(intColor(to.frame || '#FFFFFF'), alpha * 0.85);
      if (g.beginPath) {
        g.beginPath();
        var i;
        for (i = 0; i < jag.length; i++) { var x1 = 540 + jag[i].off - gap; if (i === 0) g.moveTo(x1, jag[i].y); else g.lineTo(x1, jag[i].y); }
        for (i = jag.length - 1; i >= 0; i--) g.lineTo(540 + jag[i].off + gap, jag[i].y);
        if (g.closePath) g.closePath();
        if (g.fillPath) g.fillPath(); else if (g.fill) g.fill();
        [-gap, gap].forEach(function (go) {
          if (g.lineStyle) g.lineStyle(5, 0xFFFFFF, alpha);
          if (!g.beginPath) return;
          g.beginPath();
          jag.forEach(function (pt, idx) { var lx = 540 + pt.off + go; if (idx === 0) g.moveTo(lx, pt.y); else g.lineTo(lx, pt.y); });
          if (g.strokePath) g.strokePath();
        });
      }
    }
    var proxy = { t: 0 };
    try {
      if (scene && scene.tweens && scene.tweens.add) {
        scene.tweens.add({
          targets: proxy, t: 1, duration: dur,
          onUpdate: function () { drawFrame(proxy.t); },
          onComplete: function () { drawFrame(1); finish(); }
        });
        return;
      }
    } catch (e) {}
    try {
      if (scene && scene.time && scene.time.delayedCall) {
        var elapsed = 0;
        var step = function () {
          elapsed += 16;
          var p = Math.min(1, elapsed / dur);
          drawFrame(p);
          if (p < 1) scene.time.delayedCall(16, step);
          else finish();
        };
        scene.time.delayedCall(16, step);
        return;
      }
    } catch (e) {}
    drawFrame(1); finish();
  }
  // ---------- first-bounce aim preview ----------
  function drawAimPreview(gfx, x, y, vx, vy, highContrast) {
    if (!gfx) return;
    var GEO = GB.GEO || {};
    var FX0 = GEO.FX0 != null ? GEO.FX0 : 36, FX1 = GEO.FX1 != null ? GEO.FX1 : 1044;
    var FY0 = GEO.FY0 != null ? GEO.FY0 : 192, FY1 = GEO.FY1 != null ? GEO.FY1 : 1648;
    var WALL_Y = GEO.WALL_Y != null ? GEO.WALL_Y : 288;
    var hc = highContrast != null ? !!highContrast : !!GB._highContrast;
    var len = Math.sqrt((vx || 0) * (vx || 0) + (vy || 0) * (vy || 0));
    if (!len) return;
    var dx = vx / len, dy = vy / len;
    var px = +x || 0, py = +y || 0;
    var r = hc ? 8 : 5;
    var step = hc ? 30 : 38;
    var bounces = 0, travelled = 0, maxDist = 1800;
    try {
      while (travelled < maxDist) {
        // dot at current point
        try {
          if (gfx.fillStyle) gfx.fillStyle((Math.floor(travelled / step) % 2 === 0) ? 0xffffff : 0xffd23f, hc ? 1 : 0.9);
          if (typeof gfx.fillCircle === 'function') gfx.fillCircle(px, py, r);
          else if (typeof gfx.fillRect === 'function') gfx.fillRect(px - r, py - r, r * 2, r * 2);
          else if (typeof gfx.fillPoint === 'function') gfx.fillPoint(px, py, r);
          else if (typeof gfx.beginPath === 'function') {
            gfx.beginPath(); gfx.arc(px, py, r, 0, Math.PI * 2); if (gfx.fill) gfx.fill();
          }
        } catch (e) {}
        // advance one step, reflecting at most once off a side wall / WALL_Y
        var nx = px + dx * step, ny = py + dy * step;
        travelled += step;
        if (nx < FX0 || nx > FX1) {
          nx = Math.max(FX0, Math.min(FX1, nx));
          dx = -dx; bounces++;
          if (bounces > 1) break;
        }
        if (dy < 0 && py > WALL_Y && ny <= WALL_Y) {
          ny = WALL_Y; dy = -dy; bounces++;
          if (bounces > 1) break;
        } else if (ny < FY0) {
          ny = FY0; dy = -dy; bounces++;
          if (bounces > 1) break;
        }
        if (ny >= FY1) { px = nx; py = FY1; break; }
        px = nx; py = ny;
        if (px < FX0 || px > FX1 || py < FY0 || py > FY1) break;
      }
    } catch (e) {}
  }
  GB.Render = {
    initTextures: initTextures,
    drawBitmapText: drawBitmapText,
    makeTextTexture: makeTextTexture,
    createHUD: createHUD,
    playTearEffect: playTearEffect,
    drawAimPreview: drawAimPreview,
    setHighContrast: setHighContrast
  };
})();
