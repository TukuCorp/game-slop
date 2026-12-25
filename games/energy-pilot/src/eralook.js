// How the graphics age. Each era is drawn with the means of its own time:
// 1976 flat blocks, 8-bit tiles, 16-bit dithering, early 3D boxes, HD glow, and the painted, lit art of today.
// GB.Look bakes bricks, balls, bats, drops, lettering and screen texture per era.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO;

  var STYLE = {
    ny:      { label: '1976 BLOCKS',   scan: 0.15 },
    niagara: { label: '8-BIT',         scan: 0.12 },
    denmark: { label: '16-BIT',        scan: 0.08 },
    europe:  { label: 'EARLY 3D',      scan: 0 },
    vietnam: { label: 'HD GLOW',       scan: 0 },
    asia:    { label: 'REAL-TIME LIGHT', scan: 0 }
  };
  // coal, gas, oil, furnace
  var COL = {
    ny:      { coal: '#E84830', gas: '#F59328', oil: '#F5DA3B', furnace: '#FF4D6D' },
    niagara: { coal: '#B8C4D8', gas: '#8B5CF6', oil: '#F85838', furnace: '#F8B800' },
    denmark: { coal: '#8A9CC0', gas: '#2F9BFF', oil: '#FF7B29', furnace: '#FFD84A' },
    europe:  { coal: '#8C7FB0', gas: '#00B4E8', oil: '#FF9F1C', furnace: '#F04818' },
    vietnam: { coal: '#5B7CFF', gas: '#14D8C8', oil: '#FF3B5C', furnace: '#FFC83D' },
    asia:    { coal: '#9BC4E8', gas: '#38F0FF', oil: '#D28BFF', furnace: '#FFD166' }
  };
  var FRAMES = ['coal', 'coal-cracked', 'coal-broken', 'gas', 'gas-cracked', 'oil', 'furnace', 'furnace-cracked', 'furnace-broken', 'locked'];
  var ORDER = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) {
    var A = rgb(a), B = rgb(b);
    return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(A[i] + (B[i] - A[i]) * t).toString(16)).slice(-2); }).join('');
  }
  function light(h, t) { return mix(h, '#FFFFFF', t); }
  function dark(h, t) { return mix(h, '#000000', t); }
  function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function poly(ctx, pts, c) { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); }
  function disc(ctx, x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function round(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function grad(ctx, x0, y0, x1, y1, cols) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    cols.forEach(function (c, i) { g.addColorStop(i / (cols.length - 1), c); });
    return g;
  }
  function noise(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function canvasTex(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return;
    var tex = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h));
    draw(tex.context, tex);
    tex.refresh();
  }
  // Shades of one hue picked by brightness 0..1 with an ordered dither: the 16-bit way to fake a gradient
  function dither(ctx, x, y, w, h, px, ramp, bright) {
    var nx = Math.floor(w / px), ny = Math.floor(h / px);
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
      var v = bright(i / (nx - 1), j / (ny - 1), i, j);
      if (v == null) continue;
      var k = Math.max(0, Math.min(0.999, v)) * (ramp.length - 1) + (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16;
      rect(ctx, x + i * px, y + j * px, px, px, ramp[Math.min(ramp.length - 1, Math.floor(k))]);
    }
  }
  function ramp(c) { return [dark(c, 0.86), dark(c, 0.62), dark(c, 0.36), c, light(c, 0.34), light(c, 0.7), '#FFFFFF']; }
  function crackPath(w, h) { return [[w * 0.42, h * 0.08], [w * 0.52, h * 0.34], [w * 0.40, h * 0.52], [w * 0.56, h * 0.72], [w * 0.48, h * 0.94]]; }
  function strokePath(ctx, pts, c, lw) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); }

  // ---------- bricks: draw(ctx, w, h, type, damage 0..2, colour, side -1..1) ----------
  var BRICK = {
    ny: function (ctx, w, h, t, d, c) {
      var u = h / 8;
      rect(ctx, 2, 2, w - 4, h - 4, '#05070D');
      rect(ctx, 4, 4, w - 8, h - 8, c);
      if (t === 'gas') rect(ctx, w / 2 - u, 4, u * 2, h - 8, '#05070D');
      if (t === 'furnace') rect(ctx, w / 2 - u * 2, h / 2 - u, u * 4, u * 2, '#FFFFFF');
      if (d > 0) { rect(ctx, 4, 4, u * 3, u * 2, '#05070D'); rect(ctx, w - 4 - u * 2, h - 4 - u * 3, u * 2, u * 3, '#05070D'); }
      if (d > 1) { rect(ctx, w * 0.36, h - 4 - u * 3, u * 3, u * 3, '#05070D'); rect(ctx, w * 0.62, 4, u * 2, u * 3, '#05070D'); }
    },
    niagara: function (ctx, w, h, t, d, c) {
      var p = h / 12, n = Math.floor(w / p), L = light(c, 0.55), D = dark(c, 0.5), K = '#000000';
      function px(x, y, ww, hh, col) { rect(ctx, x * p, y * p, ww * p, hh * p, col); }
      px(0, 0, n, 12, K); px(1, 1, n - 2, 10, c);
      if (t === 'coal') {
        px(1, 1, n - 2, 1, L); px(1, 5, n - 2, 1, K); px(1, 6, n - 2, 1, L); px(1, 10, n - 2, 1, D);
        for (var x = 6; x < n - 1; x += 8) { px(x, 1, 1, 4, K); px(x + 1, 2, 1, 3, L); }
        for (var x2 = 2; x2 < n - 1; x2 += 8) { px(x2, 6, 1, 5, K); px(x2 + 1, 7, 1, 3, L); }
      } else if (t === 'gas') {
        px(1, 1, n - 2, 2, D); px(1, 3, n - 2, 2, L); px(1, 8, n - 2, 3, D);
        [1, n - 5].forEach(function (e) { px(e, 1, 4, 10, D); px(e + 1, 2, 2, 8, L); px(e + 1, 5, 2, 1, K); });
      } else if (t === 'oil') {
        px(1, 1, n - 2, 1, L); px(1, 9, n - 2, 2, D); px(3, 1, 1, 10, D); px(n - 4, 1, 1, 10, D);
        var m = Math.floor(n / 2); px(m, 3, 1, 1, K); px(m - 1, 4, 3, 2, K); px(m - 2, 6, 5, 2, K); px(m - 1, 8, 3, 1, K); px(m - 1, 6, 1, 1, '#FFFFFF');
      } else {
        px(1, 1, n - 2, 1, '#FFFFFF'); px(1, 10, n - 2, 1, D);
        px(3, 3, n - 6, 6, K);
        for (var f = 4; f < n - 5; f += 3) { px(f, 5, 2, 4, '#F83800'); px(f, 7, 1, 2, '#FCE0A8'); }
      }
      if (d > 0) { var q = Math.floor(n * 0.4); [[0, 1], [1, 2], [1, 3], [0, 4], [-1, 5], [0, 6], [1, 7], [1, 8]].forEach(function (s) { px(q + s[0], s[1], 1, 1, K); }); }
      if (d > 1) { var z = Math.floor(n * 0.68); [[0, 2], [-1, 3], [0, 4], [1, 5], [0, 6], [0, 7], [-1, 8], [-1, 9]].forEach(function (s) { px(z + s[0], s[1], 2, 1, K); }); px(1, 1, 3, 2, K); px(n - 5, 9, 4, 2, K); }
    },
    denmark: function (ctx, w, h, t, d, c) {
      var p = Math.max(2, Math.round(h / 22)), R = ramp(c);
      dither(ctx, 1, 1, w - 2, h - 2, p, R, function (u, v, i, j) {
        var edge = Math.min(u * w, (1 - u) * w, v * h, (1 - v) * h);
        if (edge < p * 0.6) return 0;
        var b;
        if (t === 'coal') {
          var cx = (u * w / h * 1.6) % 1, row = v < 0.5 ? 0 : 1; cx = (cx + row * 0.5) % 1;
          var dx = cx - 0.4, dy = (v * 2) % 1 - 0.36;
          b = 0.86 - (dx * dx + dy * dy) * 2.6 + (noise(i, j) - 0.5) * 0.12;
        } else if (t === 'gas') {
          b = Math.sin((v * 0.9 + 0.08) * Math.PI) * 0.72 + (v > 0.2 && v < 0.32 ? 0.35 : 0);
          var end = Math.min(u, 1 - u) * w / h; if (end < 0.36) b *= 0.62; if (Math.abs(end - 0.36) < 0.05) b = 0.05;
        } else if (t === 'oil') {
          b = 0.62 - v * 0.42; var ox = (u - 0.5) * w / h, oy = v - 0.56, r = Math.sqrt(ox * ox * 1.2 + oy * oy);
          if (r < 0.3 && oy > -0.34) b = 0.95 - r * 1.8; if (v < 0.16) b = 0.95;
        } else {
          var gx = Math.abs(u - 0.5) * 2, gy = Math.abs(v - 0.5) * 2;
          b = gx < 0.8 && gy < 0.62 ? (Math.floor(u * 11) % 2 ? 0.08 : 1.05 - gx * 0.45) : 0.62 - v * 0.3;
        }
        return Math.max(0.12, b);
      });
      rect(ctx, p + 1, p + 1, w - 2 * p - 2, p, light(c, 0.75));
      if (d > 0) { strokePath(ctx, crackPath(w, h), dark(c, 0.88), p * 1.6); }
      if (d > 1) { strokePath(ctx, crackPath(w, h).map(function (q) { return [w * 1.16 - q[0], h - q[1]]; }), dark(c, 0.88), p * 1.6); rect(ctx, 1, h - p * 5, p * 6, p * 4, '#060A14'); }
    },
    europe: function (ctx, w, h, t, d, c, side) {
      // A box seen from the bat: its underside and one flank show. Low-resolution texture, no outline, flat light per face.
      var dx = Math.round(h * 0.26), dy = Math.round(h * 0.22), s = side || 0;
      var fx0 = 2 + (s < 0 ? dx : s === 0 ? dx / 2 : 0), fw = w - 4 - dx, fy0 = 2, fh = h - 4 - dy;
      var bx0 = fx0 + dx * 0.5 - s * dx * 0.5 + (s === 0 ? -dx * 0.25 : 0) - dx * 0.25, bw = fw * 0.94;
      if (s === 0) bx0 = fx0 + fw * 0.03;
      var by = h - 2;
      poly(ctx, [[fx0, fy0 + fh], [fx0 + fw, fy0 + fh], [bx0 + bw, by], [bx0, by]], dark(c, 0.72));
      if (s > 0) poly(ctx, [[fx0 + fw, fy0], [fx0 + fw + dx, fy0 + dy * 0.7], [fx0 + fw + dx, by - 2], [fx0 + fw, fy0 + fh]], dark(c, 0.5));
      if (s < 0) poly(ctx, [[fx0, fy0], [fx0 - dx, fy0 + dy * 0.7], [fx0 - dx, by - 2], [fx0, fy0 + fh]], dark(c, 0.5));
      var ty = 7, tx = Math.round(ty * fw / fh), cw = fw / tx, ch = fh / ty;
      for (var j = 0; j < ty; j++) for (var i = 0; i < tx; i++) {
        var lum = 0.42 - j / ty * 0.55 + (noise(i + 3, j + (t === 'coal' ? 9 : 2)) - 0.5) * (t === 'coal' ? 0.5 : 0.2), col = c;
        if (t === 'gas' && ((i + j) % 6) < 3 && (j === 0 || j === ty - 1)) col = '#10141E';
        if (t === 'oil' && Math.abs(i - tx / 2) < 2.2 - Math.abs(j - 4) * 0.7) col = '#1A0E06';
        if (t === 'furnace' && j > 0 && j < ty - 1 && i > 0 && i < tx - 1) { col = noise(i, j * 3) > 0.5 ? '#FFD040' : '#FF7A10'; lum *= 0.4; }
        if (d > 0 && noise(i * 5 + 1, j * 7) > (d > 1 ? 0.62 : 0.82)) { col = '#0A0C14'; lum = 0; }
        rect(ctx, fx0 + i * cw, fy0 + j * ch, Math.ceil(cw), Math.ceil(ch), lum >= 0 ? light(col, Math.min(0.8, lum)) : dark(col, Math.min(0.8, -lum)));
      }
      rect(ctx, fx0, fy0, fw, 2, light(c, 0.8));
    },
    vietnam: function (ctx, w, h, t, d, c) {
      var o = 10, W2 = w - 2 * o, H2 = h - 2 * o;
      ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 12; round(ctx, o + 2, o + 2, W2 - 4, H2 - 4, 11); ctx.fillStyle = dark(c, 0.55); ctx.fill(); ctx.fill(); ctx.restore();
      round(ctx, o + 2, o + 2, W2 - 4, H2 - 4, 11);
      ctx.fillStyle = grad(ctx, 0, o, 0, h - o, [mix(c, '#FFFFFF', 0.25), dark(c, 0.18), dark(c, 0.62), dark(c, 0.3)]); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.beginPath(); ctx.ellipse(w / 2, o + 1, W2 * 0.62, H2 * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      var g = ctx.createRadialGradient(w / 2, h - o, 2, w / 2, h - o, W2 * 0.45);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(o, o, W2, H2);
      if (d > 0) { strokePath(ctx, crackPath(w, h), 'rgba(4,6,20,0.85)', 4); strokePath(ctx, crackPath(w, h), 'rgba(255,255,255,0.9)', 1.4); }
      if (d > 1) { var c2 = crackPath(w, h).map(function (q) { return [w * 1.2 - q[0], h - q[1]]; }); strokePath(ctx, c2, 'rgba(4,6,20,0.85)', 4); strokePath(ctx, c2, 'rgba(255,255,255,0.9)', 1.4); }
      ctx.restore();
      ctx.save(); ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 5; icon(ctx, t, w / 2, h / 2 + 1, H2 * 0.27, '#FFFFFF'); ctx.restore();
      round(ctx, o + 2, o + 2, W2 - 4, H2 - 4, 11); ctx.strokeStyle = light(c, 0.62); ctx.lineWidth = 2.5; ctx.stroke();
    }
  };
  function icon(ctx, t, x, y, r, c) {
    if (t === 'coal') { ctx.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); }
    else if (t === 'gas') { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - r * 1.2); ctx.quadraticCurveTo(x + r * 1.3, y + r * 0.2, x, y + r); ctx.quadraticCurveTo(x - r * 1.3, y + r * 0.2, x, y - r * 1.2); ctx.fill(); }
    else if (t === 'oil') { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y + r * 0.25, r * 0.75, 0, Math.PI); ctx.lineTo(x, y - r * 1.2); ctx.closePath(); ctx.fill(); }
    else if (t === 'furnace') { disc(ctx, x, y, r * 0.55, c); ctx.strokeStyle = c; ctx.lineWidth = 2.5; for (var k = 0; k < 8; k++) { var b = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(b) * r * 0.8, y + Math.sin(b) * r * 0.8); ctx.lineTo(x + Math.cos(b) * r * 1.25, y + Math.sin(b) * r * 1.25); ctx.stroke(); } }
  }
  // The finale uses the painted brick art, lit from above, with a rim so it reads on the furnace backdrop
  function paintedBrick(scene, ctx, w, h, t, d) {
    var src = scene.textures.exists('bricks') ? scene.textures.get('bricks') : null;
    var name = t === 'coal' ? ['coal', 'coal-cracked', 'coal-broken'][d] : t, c = t === 'locked' ? '#E8F4FF' : COL.asia[t];
    if (!src || !src.has(name)) { BRICK.vietnam(ctx, w, h, t === 'locked' ? 'coal' : t, d, c); return; }
    var fr = src.get(name);
    round(ctx, 2, 2, w - 4, h - 4, 6); ctx.fillStyle = dark(c, 0.82); ctx.fill();
    ctx.save(); round(ctx, 4, 4, w - 8, h - 8, 5); ctx.clip();
    if ('filter' in ctx) ctx.filter = 'brightness(1.34) contrast(1.12)';
    ctx.drawImage(src.getSourceImage(), fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 4, 4, w - 8, h - 8);
    if ('filter' in ctx) ctx.filter = 'none';
    ctx.fillStyle = grad(ctx, 0, 4, 0, h - 4, ['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.03)', 'rgba(0,0,0,0.38)']); ctx.fillRect(4, 4, w - 8, h - 8);
    if (d && t !== 'coal') strokePath(ctx, crackPath(w, h), 'rgba(0,0,0,0.9)', 5);
    if (d > 1 && t !== 'coal') strokePath(ctx, crackPath(w, h).map(function (q) { return [w * 1.2 - q[0], h - q[1]]; }), 'rgba(0,0,0,0.9)', 5);
    ctx.restore();
    round(ctx, 3, 3, w - 6, h - 6, 6); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke();
  }
  function lockBars(ctx, w, h, pad) {
    rect(ctx, pad + 4, h / 2 - 4, w - 2 * pad - 8, 8, '#0A0C12'); rect(ctx, pad + 4, h / 2 - 2, w - 2 * pad - 8, 4, '#E8F4FF');
    rect(ctx, w / 2 - 12, h / 2 - 11, 24, 22, '#0A0C12'); rect(ctx, w / 2 - 9, h / 2 - 8, 18, 16, '#FFD93D'); rect(ctx, w / 2 - 2, h / 2 - 4, 4, 8, '#0A0C12');
  }
  function brickPad(era) { return era === 'vietnam' ? 8 : 0; }
  function bakeBricks(scene, era) {
    var pad = brickPad(era), w = GEO.BW + pad * 2, h = GEO.BH + pad * 2, sides = era === 'europe' ? [-1, 0, 1] : [0];
    canvasTex(scene, 'bricks_' + era, FRAMES.length * (w + 2), sides.length * (h + 2), function (ctx, tex) {
      sides.forEach(function (side, row) {
        FRAMES.forEach(function (f, i) {
          var type = f.split('-')[0], d = /broken/.test(f) ? 2 : /cracked/.test(f) ? 1 : 0, locked = f === 'locked';
          ctx.save(); ctx.translate(i * (w + 2), row * (h + 2));
          if (era === 'asia') paintedBrick(scene, ctx, w, h, type, d);
          else BRICK[era](ctx, w, h, locked ? 'coal' : type, d, COL[era][locked ? 'coal' : type], side);
          if (locked && !(era === 'asia')) lockBars(ctx, w, h, pad);
          ctx.restore();
          tex.add(sides.length > 1 ? f + '@' + side : f, 0, i * (w + 2), row * (h + 2), w, h);
        });
      });
      if (era === 'asia' && canLight(scene)) tex.setDataSource(normalsFrom(tex.canvas));
    });
  }
  function brickFrame(era, brick) {
    var f = brick.type;
    if (brick.locked) f = 'locked';
    else if (brick.hp < brick.maxHp && f !== 'oil') f += (f === 'gas' || brick.hp > 1) ? '-cracked' : '-broken';
    if (era === 'europe') f += '@' + (brick.baseX < GEO.CX - 180 ? 1 : brick.baseX > GEO.CX + 180 ? -1 : 0);
    return f;
  }

  // ---------- ball: always a white core inside a dark edge, whatever the era ----------
  var BALL = {
    ny: function (ctx) { rect(ctx, 5, 5, 34, 34, '#000000'); rect(ctx, 9, 9, 26, 26, '#FFFFFF'); },
    niagara: function (ctx) {
      ['..####..', '.#wwww#.', '#wwwwww#', '#wwwwwg#', '#wwwwwg#', '#wwwwgg#', '.#gggg#.', '..####..'].forEach(function (r, y) {
        for (var x = 0; x < 8; x++) { var c = r.charAt(x); if (c !== '.') rect(ctx, 2 + x * 5, 2 + y * 5, 5, 5, c === '#' ? '#000000' : c === 'w' ? '#FFFFFF' : '#A8C8F0'); }
      });
    },
    denmark: function (ctx) {
      dither(ctx, 2, 2, 40, 40, 2.5, ['#04060C', '#5878B0', '#A8C4F0', '#FFFFFF', '#FFFFFF'], function (u, v) {
        var x = u - 0.5, y = v - 0.5, r = Math.sqrt(x * x + y * y);
        if (r > 0.51) return null; if (r > 0.42) return 0;
        return 1.02 - Math.max(0, Math.sqrt((x + 0.1) * (x + 0.1) + (y + 0.12) * (y + 0.12)) - 0.14) * 1.5;
      });
    },
    europe: function (ctx) {
      var pts = [], i; for (i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2 - 0.4; pts.push([22 + Math.cos(a) * 17, 22 + Math.sin(a) * 17]); }
      disc(ctx, 22, 22, 21, '#05070D');
      for (i = 0; i < 9; i++) { var p = pts[i], q = pts[(i + 1) % 9], up = (44 - p[1] - q[1]) / 34; poly(ctx, [[18, 16], p, q], mix('#A9B8D0', '#FFFFFF', Math.max(0, Math.min(1, 0.62 + up * 0.5)))); }
      poly(ctx, [[14, 10], [24, 12], [18, 20]], '#FFFFFF');
    },
    vietnam: function (ctx) {
      disc(ctx, 22, 22, 21.5, 'rgba(0,0,0,0.88)');
      var g = ctx.createRadialGradient(22, 22, 8, 22, 22, 20); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#7DF9FF'); g.addColorStop(1, 'rgba(0,160,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(22, 22, 20, 0, Math.PI * 2); ctx.fill(); disc(ctx, 22, 22, 13, '#FFFFFF');
    },
    asia: function (ctx) {
      disc(ctx, 22, 22, 21.5, 'rgba(0,0,0,0.92)');
      var g = ctx.createRadialGradient(17, 15, 2, 22, 22, 18); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.66, '#FFFFFF'); g.addColorStop(0.9, '#FFD9A0'); g.addColorStop(1, '#E08A3C');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(22, 22, 17.5, 0, Math.PI * 2); ctx.fill();
    }
  };

  // ---------- bat ----------
  var BAT = {
    ny: function (ctx, w, h) { rect(ctx, 0, 4, w, h - 8, '#3F8FE0'); rect(ctx, 0, 4, h, h - 8, '#F5DA3B'); rect(ctx, w - h, 4, h, h - 8, '#F5DA3B'); },
    niagara: function (ctx, w, h) {
      var p = h / 9.5, e = p * 9;
      function px(x, y, ww, hh, c) { rect(ctx, x, y * p, ww, hh * p, c); }
      px(p, 0, w - 2 * p, 9, '#000000'); px(0, 1, w, 7, '#000000');
      px(p, 1, w - 2 * p, 7, '#A8A8B8'); px(p, 2, w - 2 * p, 1, '#FFFFFF'); px(p, 6, w - 2 * p, 2, '#585870');
      [p, w - p - e].forEach(function (x) { px(x, 1, e, 7, '#D82800'); px(x, 2, e, 1, '#FCA044'); px(x, 6, e, 2, '#881400'); px(x + e / 2 - p, 1, p * 2, 7, '#000000'); });
    },
    denmark: function (ctx, w, h) {
      var cyl = function (u, v) { return Math.sin((v * 0.94 + 0.05) * Math.PI) * 0.85 + (v > 0.18 && v < 0.32 ? 0.3 : 0) - 0.02; };
      dither(ctx, 0, 2, w, h - 4, 2, ramp('#8FA8D0'), cyl);
      dither(ctx, 0, 2, h * 1.4, h - 4, 2, ramp('#FF7B29'), cyl); dither(ctx, w - Math.floor(h * 0.7) * 2, 2, h * 1.4, h - 4, 2, ramp('#FF7B29'), cyl);
      rect(ctx, w / 2 - 12, 8, 24, h - 18, '#101C38'); rect(ctx, w / 2 - 8, 12, 16, 6, '#52FFB8');
    },
    europe: function (ctx, w, h) {
      poly(ctx, [[10, 0], [w - 10, 0], [w, 13], [0, 13]], '#F4F8FF');
      ctx.fillStyle = grad(ctx, 0, 13, 0, h, ['#C8D4E8', '#5A6A88', '#E0E8F4', '#28324A']); ctx.fillRect(0, 13, w, h - 13);
      [[0, 1], [w, -1]].forEach(function (s) {
        poly(ctx, [[s[0] + s[1] * 10, 0], [s[0] + s[1] * 54, 0], [s[0] + s[1] * 50, 13], [s[0], 13]], '#7CFFC0');
        ctx.fillStyle = grad(ctx, 0, 13, 0, h, ['#10E88A', '#046838']); ctx.fillRect(s[1] > 0 ? 0 : w - 50, 13, 50, h - 13);
      });
    },
    vietnam: function (ctx, w, h) {
      round(ctx, 1, 1, w - 2, h - 2, (h - 2) / 2); ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#FF8A7A', '#E6203C', '#6A0418', '#C01030']); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.beginPath(); ctx.ellipse(w / 2, 2, w * 0.52, h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = '#FFE27A'; ctx.shadowBlur = 10; [h * 1.5, w - h * 1.5].forEach(function (x) { rect(ctx, x - 3, 2, 6, h - 4, '#FFE27A'); }); ctx.restore();
      round(ctx, 2, 2, w - 4, h - 4, (h - 4) / 2); ctx.strokeStyle = '#FFE9A8'; ctx.lineWidth = 3; ctx.stroke();
    },
    asia: function (ctx, w, h) {
      round(ctx, 1, 1, w - 2, h - 2, 9); ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#8D97A8', '#3A4252', '#1A1E28', '#2C3340']); ctx.fill();
      for (var x = 16; x < w - 16; x += 22) rect(ctx, x, h - 11, 12, 4, 'rgba(0,0,0,0.45)');
      ctx.save(); ctx.shadowColor = '#10E88A'; ctx.shadowBlur = 9; round(ctx, 22, 10, w - 44, 9, 4.5); ctx.fillStyle = '#7CFFC8'; ctx.fill(); ctx.fill(); ctx.restore();
      rect(ctx, 12, 2, w - 24, 2, 'rgba(255,255,255,0.75)');
      [10, w - 10].forEach(function (x2) { disc(ctx, x2, h / 2, 5, '#FFB703'); disc(ctx, x2 - 1, h / 2 - 1, 2, '#FFF1C0'); });
    }
  };

  // ---------- drops, enemies, weapons: one drawing, aged to the era ----------
  // Redraws one rectangle in blocks of px, with colours cut to a few levels: the look of old hardware from any source.
  function age(ctx, x, y, w, h, px, levels) {
    var sw = Math.max(1, Math.round(w / px)), sh = Math.max(1, Math.round(h / px));
    var small = document.createElement('canvas'); small.width = sw; small.height = sh;
    var s = small.getContext('2d', { willReadFrequently: true });
    s.drawImage(ctx.canvas, x, y, w, h, 0, 0, sw, sh);
    var img = s.getImageData(0, 0, sw, sh), a = img.data, q = 255 / (levels - 1);
    for (var i = 0; i < a.length; i += 4) {
      a[i] = Math.round(a[i] / q) * q; a[i + 1] = Math.round(a[i + 1] / q) * q; a[i + 2] = Math.round(a[i + 2] / q) * q;
      a[i + 3] = a[i + 3] > 110 ? 255 : 0;
    }
    s.putImageData(img, 0, 0);
    ctx.clearRect(x, y, w, h); ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, sw, sh, x, y, w, h); ctx.imageSmoothingEnabled = true;
  }
  var AGE = { ny: [8, 3], niagara: [6, 4], denmark: [3, 7] };   // block size in world pixels, colour levels per channel
  function bakeDrops(scene, era) {
    var ids = GB.DROP_IDS, W = 144, H = 96;
    canvasTex(scene, 'drops_' + era, ids.length * W, H, function (ctx, tex) {
      ids.forEach(function (id, i) {
        ctx.save(); ctx.translate(i * W, 0); GB.Render.drawDrop(ctx, id);
        if (era === 'vietnam' || era === 'asia' || era === 'europe') {
          var catchIt = GB.DROPS[id].family === 'catch';
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = grad(ctx, 0, 8, 0, 88, ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.42)']);
          if (catchIt) { round(ctx, 16, 20, 112, 56, 28); ctx.fill(); } else disc(ctx, 72, 48, 34, ctx.fillStyle);
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.restore();
      });
      if (AGE[era]) age(ctx, 0, 0, ids.length * W, H, era === 'ny' ? 5 : AGE[era][0] * 0.75, AGE[era][1]);
      ids.forEach(function (id, i) { tex.add(id, 0, i * W, 0, W, H); });
    });
  }
  // An aged copy of a picture or atlas, with the same frame names; shownW is how wide one frame is drawn in the world.
  // Returns the key to draw with, which is the plain one from the early 3D era on.
  function aged(scene, key, era, shownW) {
    if (!AGE[era] || !scene.textures.exists(key)) return key;
    var name = key + '@' + era;
    if (scene.textures.exists(name)) return name;
    var src = scene.textures.get(key), im = src.getSourceImage(), names = src.getFrameNames();
    canvasTex(scene, name, im.width, im.height, function (ctx, tex) {
      ctx.drawImage(im, 0, 0);
      if (!names.length) age(ctx, 0, 0, im.width, im.height, Math.max(1, AGE[era][0] * im.width / shownW), AGE[era][1]);
      names.forEach(function (f) {
        var fr = src.get(f);
        age(ctx, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, Math.max(1, AGE[era][0] * fr.cutWidth / shownW), AGE[era][1]);
        tex.add(f, 0, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight);
      });
    });
    return name;
  }

  // ---------- the finale is lit for real: the ball and every blast throw light over the relief of the bricks ----------
  // Relief from the picture itself: brighter means higher, slopes become directions
  function normalsFrom(source) {
    var w = source.width, h = source.height, out = document.createElement('canvas'); out.width = w; out.height = h;
    var o = out.getContext('2d'), a = source.getContext('2d').getImageData(0, 0, w, h).data, img = o.createImageData(w, h), d = img.data;
    function up(x, y) { x = x < 0 ? 0 : x >= w ? w - 1 : x; y = y < 0 ? 0 : y >= h ? h - 1 : y; var i = (y * w + x) * 4; return (a[i] * 0.3 + a[i + 1] * 0.6 + a[i + 2] * 0.1) / 255; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var nx = (up(x - 1, y) - up(x + 1, y)) * 2.2, ny = (up(x, y + 1) - up(x, y - 1)) * 2.2, k = 127 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * w + x) * 4;
      d[i] = 128 + nx * k; d[i + 1] = 128 + ny * k; d[i + 2] = 128 + k; d[i + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    return out;
  }
  // The light shader takes seconds to compile on a laptop. A pixel drawn with it, out of sight, on the title screen makes the browser
  // compile it in the background; until it is ready, or where the browser cannot do that, the bricks stay unlit.
  function canLight(scene) { return scene.renderer.type === Phaser.WEBGL && !!scene.renderer.parallelShaderCompileExtension; }
  var lightReady = false;
  function lit(scene, era) {
    if (era !== 'asia' || !canLight(scene)) return false;
    if (lightReady) return true;
    var programs = scene.renderer.glProgramWrappers.filter(function (p) { return p.fragmentSource.indexOf('uLights') >= 0; });
    lightReady = programs.length > 0 && programs.every(function (p) { return !p.compiling; });
    return lightReady;
  }
  function warmLight(scene) {
    if (!canLight(scene)) return;
    scene.lights.enable().setAmbientColor(0xd0c8d4);
    canvasTex(scene, 'warm', 4, 4, function (ctx, tex) { rect(ctx, 0, 0, 4, 4, '#8080FF'); tex.setDataSource(tex.canvas); });
    var pixel = scene.add.image(0, 0, 'warm').setLighting(true);
    // Only this one shader may compile late: anything drawn with an unready shader is skipped, and a ball must never be
    var cfg = scene.game.config, off = scene.add.renderTexture(0, 0, 4, 4).setVisible(false);
    cfg.skipUnreadyShaders = true; off.draw(pixel, 2, 2).render(); cfg.skipUnreadyShaders = false;
    pixel.destroy(); off.destroy();
  }
  // Pictures, plain boxes and outlined ones: the graphics card builds their shaders while the title's picture is still coming down
  function warmBoot(scene) {
    if (!scene.game.config.skipUnreadyShaders) return;   // off where the browser cannot build them in the background
    var things = [scene.add.image(0, 0, '__WHITE'), scene.add.rectangle(0, 0, 2, 2, 0xffffff), scene.add.rectangle(0, 0, 2, 2, 0xffffff).setStrokeStyle(1, 0xffffff)], off = scene.add.renderTexture(0, 0, 4, 4).setVisible(false);
    off.draw(things, 2, 2).render();
    things.concat(off).forEach(function (o) { o.destroy(); });
  }
  // From here on nothing is drawn with a shader that is not ready, see warmLight
  function bootWarm(scene) {
    scene.game.config.skipUnreadyShaders = false;
    (scene.renderer.glProgramWrappers || []).forEach(function (p) { if (p.compiling) p._completeProgram(); });
  }
  function createLights(scene) {
    if (!canLight(scene)) return null;
    warmLight(scene);
    var ball = [0, 1].map(function () { return scene.lights.addLight(0, 0, 640, 0xffe2b0, 2.1, 90).setVisible(false); });
    var blasts = [0, 1].map(function () { var l = scene.lights.addLight(0, 0, 720, 0xff8a3c, 0, 110).setVisible(false); l.left = 0; return l; }), next = 0;
    return {
      blast: function (x, y, color) { var l = blasts[next]; next = (next + 1) % blasts.length; l.setPosition(x, y).setColor(color).setVisible(true); l.left = 0.45; },
      update: function (dt, balls) {
        var on = lit(scene, scene.eraId);
        ball.forEach(function (l, i) { var b = on && balls[i]; l.setVisible(!!b); if (b) l.setPosition(b.x, b.y); });
        blasts.forEach(function (l) { if (!(l.left > 0)) return; l.left -= dt; l.setIntensity((scene.calmMode ? 1 : 3) * Math.max(0, l.left / 0.45)); if (l.left <= 0 || !on) { l.left = 0; l.setVisible(false); } });
      }
    };
  }

  // ---------- lettering ----------
  var CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!%/+-()x', CELL_W = 48, CELL_H = 60, PX = 6;
  var SMOOTH = { vietnam: '900 46px "Arial Black", "Segoe UI Black", "Roboto Black", sans-serif', asia: '800 46px "Segoe UI", "SF Pro Display", Roboto, system-ui, sans-serif' };
  function glyph(ctx, rows, x, y, c, px) {
    ctx.fillStyle = c;
    rows.split('|').forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (r.charAt(i) === '#') ctx.fillRect(x + i * px, y + j * px, px, px); });
  }
  function bakeFont(scene, era) {
    var key = 'font_' + era, perRow = 16, rowsN = Math.ceil(CHARS.length / perRow), adv = {};
    canvasTex(scene, key, perRow * CELL_W, rowsN * CELL_H, function (ctx) {
      for (var i = 0; i < CHARS.length; i++) {
        var ch = CHARS.charAt(i), x = (i % perRow) * CELL_W + 6, y = Math.floor(i / perRow) * CELL_H + 8;
        if (SMOOTH[era]) {
          ctx.font = SMOOTH[era]; ctx.textBaseline = 'middle';
          var shown = ch === 'x' ? '\u00D7' : ch, m = ctx.measureText(shown).width, fit = Math.min(1, 36 / m);
          adv[ch] = ch === ' ' ? 18 : m * fit + 3;
          ctx.save(); ctx.translate(x, y + 23); ctx.scale(fit, 1);
          if (era === 'vietnam') { ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 9; ctx.strokeStyle = '#000000'; ctx.lineWidth = 5; ctx.strokeText(shown, 0, 0); ctx.shadowBlur = 0; }
          else { ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; }
          ctx.fillStyle = '#FFFFFF'; ctx.fillText(shown, 0, 0); ctx.restore();
          continue;
        }
        adv[ch] = ch === ' ' ? 22 : '.,:!'.indexOf(ch) >= 0 ? 24 : 36;
        if (ch === ' ') continue;
        var rows = GB.Render.glyphRows(ch), narrow = adv[ch] === 24 ? 2 * PX - PX : 0;
        x -= narrow;
        if (era === 'ny') glyph(ctx, rows, x, y, '#FFFFFF', PX);
        else if (era === 'niagara') { glyph(ctx, rows, x + PX, y + PX, '#000000', PX); glyph(ctx, rows, x, y, '#FFFFFF', PX); }
        else if (era === 'denmark') {
          for (var ox = -3; ox <= 3; ox += 3) for (var oy = -3; oy <= 6; oy += 3) glyph(ctx, rows, x + ox, y + oy, '#000000', PX);
          glyph(ctx, rows, x, y, grad(ctx, 0, y, 0, y + 42, ['#FFFFFF', '#FFFFFF', '#8E8E8E', '#E8E8E8', '#FFFFFF']), PX);
        } else {
          for (var k = 7; k > 0; k--) glyph(ctx, rows, x + k, y + k, k === 7 ? '#000000' : '#4A4A4A', PX);
          glyph(ctx, rows, x, y, grad(ctx, x, y, x + 20, y + 42, ['#FFFFFF', '#C4C4C4', '#FFFFFF', '#A8A8A8']), PX);
        }
      }
    });
    if (scene.cache.bitmapFont.exists(key)) return;
    var parsed = Phaser.GameObjects.RetroFont.Parse(scene, { image: key, width: CELL_W, height: CELL_H, chars: CHARS, charsPerRow: perRow, 'offset.x': 0, 'offset.y': 0, 'spacing.x': 0, 'spacing.y': 0, lineSpacing: 0 });
    var data = parsed.data;
    data.size = CELL_H; data.lineHeight = CELL_H;
    Object.keys(data.chars).forEach(function (code) { data.chars[code].xAdvance = adv[String.fromCharCode(code)]; });
    scene.cache.bitmapFont.add(key, parsed);
  }
  // Live text in the era's lettering. size is the letter-cell height in world pixels.
  function caps(str) { return String(str).toUpperCase().replace(/X(?=\s?\d)|^X$/g, 'x'); }   // x is the times sign
  function text(scene, era, x, y, str, size, color, originX) {
    var t = scene.add.bitmapText(x, y, 'font_' + era, caps(str), size);
    t.setOrigin(originX == null ? 0.5 : originX, 0.5).setTint(color == null ? 0xffffff : color);
    return t;
  }
  function setText(t, str) { t.setText(caps(str)); return t; }

  // ---------- panel behind the score, and the tube the picture used to be shown on ----------
  function drawPanel(ctx, era, x, y, w, h, classic) {
    if (classic || era === 'ny') { rect(ctx, x, y, w, h, '#000000'); rect(ctx, x, y + h - 5, w, 5, '#FFFFFF'); return; }
    if (era === 'niagara') {
      rect(ctx, x, y, w, h, '#000000');
      for (var i = x; i < x + w; i += 48) { rect(ctx, i, y + h - 20, 48, 20, '#0058F8'); rect(ctx, i, y + h - 20, 44, 4, '#3CBCFC'); rect(ctx, i, y + h - 20, 4, 16, '#3CBCFC'); rect(ctx, i + 44, y + h - 20, 4, 20, '#000000'); }
    } else if (era === 'denmark') {
      dither(ctx, x, y, w, h - 8, 4, ['#081038', '#102060', '#183C90', '#2458B8'], function (u, v) { return v * 0.9; });
      rect(ctx, x, y + h - 12, w, 4, '#FFFFFF'); rect(ctx, x, y + h - 8, w, 4, '#FF7B29'); rect(ctx, x, y + h - 4, w, 4, '#601800');
    } else if (era === 'europe') {
      ctx.fillStyle = grad(ctx, 0, y, 0, y + h, ['#5C6880', '#2C3448', '#1A2030', '#3A4660']); ctx.fillRect(x, y, w, h);
      for (var b = x; b < x + w; b += 4) if (noise(b, 1) > 0.5) rect(ctx, b, y, 2, h, 'rgba(255,255,255,0.05)');
      rect(ctx, x, y, w, 4, '#A8B8D0'); poly(ctx, [[x, y + h - 14], [x + w, y + h - 14], [x + w, y + h], [x, y + h]], '#0C101A'); rect(ctx, x, y + h - 14, w, 3, '#D6E2F0');
    } else if (era === 'vietnam') {
      ctx.fillStyle = grad(ctx, 0, y, 0, y + h, ['#1C2C6C', '#0A1030', '#05081C']); ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fillRect(x, y, w, h * 0.46);
      ctx.save(); ctx.shadowColor = '#FFC83D'; ctx.shadowBlur = 14; rect(ctx, x, y + h - 7, w, 3, '#FFE9A8'); rect(ctx, x, y + h - 7, w, 3, '#FFE9A8'); ctx.restore();
    } else {
      ctx.fillStyle = grad(ctx, 0, y, 0, y + h, ['rgba(12,10,16,0.94)', 'rgba(16,13,20,0.86)', 'rgba(20,14,16,0.72)']); ctx.fillRect(x, y, w, h);
      rect(ctx, x, y + h - 2, w, 2, 'rgba(255,190,120,0.65)');
    }
  }
  function bakeScan(scene, era) {
    var a = STYLE[era].scan;
    if (!a) return;
    canvasTex(scene, 'scan_' + era, 12, 12, function (ctx) {
      rect(ctx, 0, 0, 12, era === 'denmark' ? 3 : 5, 'rgba(0,0,0,' + a + ')');
      if (era === 'niagara') rect(ctx, 0, 0, 2, 12, 'rgba(0,0,0,' + a * 0.6 + ')');
    });
  }

  // An era's textures, in steps short enough for one frame each. A step that has been done costs nothing.
  var STEPS = [
    bakeBricks, bakeDrops, bakeFont,
    function (scene, era) {
      canvasTex(scene, 'ball_' + era, 44, 44, BALL[era]);
      canvasTex(scene, 'bat_' + era, GEO.BAT_W, GEO.BAT_H, function (ctx) { BAT[era](ctx, GEO.BAT_W, GEO.BAT_H); });
      bakeScan(scene, era);
    }
  ];
  function ensureEra(scene, era) { STEPS.forEach(function (step) { step(scene, era); }); }
  // One step a frame while the title or a card pick is on screen, so that the next era is ready before it starts
  var ahead = 0;
  function bakeAhead(scene) {
    var era = ORDER[Math.floor(ahead / STEPS.length)];
    if (!era || (era === 'asia' && !scene.textures.exists('bricks'))) return;   // the finale's bricks are painted from that picture
    STEPS[ahead++ % STEPS.length](scene, era);
  }

  GB.Look = { COL: COL, kit: { rect: rect, poly: poly, disc: disc, light: light, dark: dark, noise: noise, dither: dither, canvasTex: canvasTex }, STYLE: STYLE, ensureEra: ensureEra, bakeAhead: bakeAhead, brickFrame: brickFrame, brickPad: brickPad, aged: aged, lit: lit, warmLight: warmLight, warmBoot: warmBoot, bootWarm: bootWarm, createLights: createLights, text: text, setText: setText, drawPanel: drawPanel, grad: grad, round: round };
})();
