// Frame, buttons, turbines, portals and the change of era, each drawn with the means of its time: GB.EraFrame.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, T = 36;   // the frame is 36 thick

  function draw() { return GB.Look.kit; }

  // A strip L long and T thick; its lower edge faces the field
  var STRIP = {
    ny: function (c, L, k) { for (var x = 0, i = 0; x < L; x += 54, i++) k.rect(c, x, 4, 48, T - 8, i % 2 ? '#FFFFFF' : '#C9CFDA'); },
    niagara: function (c, L, k) {
      for (var x = 0; x < L; x += T) {
        k.rect(c, x, 0, T, T, '#000000'); k.rect(c, x + 2, 2, 32, 32, '#0058F8'); k.rect(c, x + 2, 2, 32, 4, '#A4E4FC'); k.rect(c, x + 2, 2, 4, 32, '#3CBCFC');
        k.rect(c, x + 6, 30, 28, 4, '#0000A8'); k.rect(c, x + 30, 6, 4, 28, '#0000A8'); k.rect(c, x + 14, 14, 8, 8, '#F8B800'); k.rect(c, x + 14, 14, 4, 4, '#FCFCFC');
      }
    },
    denmark: function (c, L, k) {
      k.dither(c, 0, 0, L, T, 3, ['#0A1230', '#24407C', '#4A78C0', '#94BCF0', '#E8F4FF'], function (u, v) { return Math.sin((v * 0.86 + 0.1) * Math.PI) * 0.95; });
      for (var x = 30; x < L; x += 132) { k.disc(c, x, T / 2, 10, '#0A1230'); k.disc(c, x, T / 2, 7, '#FFB05A'); k.rect(c, x - 4, T / 2 - 4, 4, 3, '#FFFFFF'); }
      k.rect(c, 0, T - 3, L, 3, '#FF7B29');
    },
    europe: function (c, L, k) {
      for (var x = 0, i = 0; x < L + 60; x += 60, i++) {
        var a = 0.16 + k.noise(i, 3) * 0.3, b = 0.2 + k.noise(i, 9) * 0.35;
        k.poly(c, [[x - 30, 0], [x + 30, 0], [x, T]], k.light('#6E84AC', a)); k.poly(c, [[x + 30, 0], [x + 60, T], [x, T]], k.dark('#6E84AC', b));
      }
      k.rect(c, 0, 0, L, 2, '#D6E2F0'); k.rect(c, 0, T - 4, L, 4, '#141B2C');
    },
    vietnam: function (c, L, k) {   // lacquer and gold, with the sawtooth and rings of a Dong Son drum
      c.fillStyle = GB.Look.grad(c, 0, 0, 0, T, ['#5A1210', '#2A0706', '#120303']); c.fillRect(0, 0, L, T);
      c.shadowColor = '#FFC83D'; c.shadowBlur = 8;
      k.rect(c, 0, 2, L, 2, '#FFD97A'); k.rect(c, 0, T - 6, L, 3, '#FFE9A8');
      for (var x = 0; x < L; x += 24) k.poly(c, [[x, T - 8], [x + 12, T - 18], [x + 24, T - 8]], '#E0A93A');
      c.strokeStyle = '#FFD97A'; c.lineWidth = 2;
      for (var r = 12; r < L; r += 24) { c.beginPath(); c.arc(r, 11, 4, 0, 7); c.stroke(); }
      c.shadowBlur = 0;
    },
    asia: function (c, L, k) {   // scorched iron, glowing where it faces the fire
      c.fillStyle = GB.Look.grad(c, 0, 0, 0, T, ['#2A2A33', '#15151B', '#0B0A0E']); c.fillRect(0, 0, L, T);
      for (var x = 0; x < L; x += 6) k.rect(c, x, k.noise(x, 1) * T, 3, 2, 'rgba(255,255,255,0.06)');
      for (var p = 90; p < L; p += 180) { k.rect(c, p, 0, 3, T, '#000000'); k.disc(c, p - 14, 11, 4, '#4A4A55'); k.disc(c, p + 17, 11, 4, '#4A4A55'); }
      c.shadowColor = '#FF6A1F'; c.shadowBlur = 16; k.rect(c, 0, T - 5, L, 3, '#FFB070'); k.rect(c, 0, T - 5, L, 3, '#FF8A3C'); c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,120,40,0.75)'; c.lineWidth = 1.5;
      for (var f = 40; f < L; f += 97) { c.beginPath(); c.moveTo(f, T - 4); c.lineTo(f + 9, T - 14); c.lineTo(f + 4, T - 22 - k.noise(f, 2) * 8); c.stroke(); }
    }
  };

  // The three bars around the field. setEra redraws them.
  function createFrame(scene) {
    var W = GEO.FX1 - GEO.FX0 + T * 2, H = 1456, bars = [];
    var out = { setEra: function (era) {
      bars.forEach(function (b) { b.destroy(); });
      [['top', W], ['side', H]].forEach(function (s) {
        var key = 'frame_' + s[0];
        if (scene.textures.exists(key)) scene.textures.remove(key);
        var tex = scene.textures.createCanvas(key, s[1], T);
        STRIP[era](tex.context, s[1], draw()); tex.refresh();
      });
      bars = [
        scene.add.image(GEO.FX0 - T / 2, 192 + H / 2, 'frame_side').setAngle(-90), scene.add.image(GEO.FX1 + T / 2, 192 + H / 2, 'frame_side').setAngle(90),
        scene.add.image(GEO.CX, 210, 'frame_top')
      ];
      bars.forEach(function (b) { b.setDepth(5); });
    } };
    return out;
  }

  // ---------- buttons ----------
  function drawButton(c, era, w, h, col) {
    var k = draw();
    if (era === 'ny') { k.rect(c, 0, 0, w, h, '#FFFFFF'); k.rect(c, 5, 5, w - 10, h - 10, '#000000'); k.rect(c, 10, h - 14, w - 20, 5, col); }
    else if (era === 'niagara') { k.rect(c, 4, 0, w - 8, h, '#000000'); k.rect(c, 0, 4, w, h - 8, '#000000'); k.rect(c, 4, 4, w - 8, h - 8, col); k.rect(c, 4, 4, w - 8, 4, k.light(col, 0.6)); k.rect(c, 4, h - 12, w - 8, 8, k.dark(col, 0.5)); }
    else if (era === 'denmark') { k.dither(c, 0, 0, w, h, 4, [k.dark(col, 0.8), k.dark(col, 0.45), col, k.light(col, 0.35), k.light(col, 0.7)], function (u, v) { return Math.min(u * w, (1 - u) * w, v * h, (1 - v) * h) < 4 ? 0 : 0.95 - v * 0.75; }); }
    else if (era === 'europe') { k.poly(c, [[0, h], [12, h - 12], [w - 12, h - 12], [w, h]], k.dark(col, 0.6)); k.poly(c, [[w, 0], [w - 12, 12], [w - 12, h - 12], [w, h]], k.dark(col, 0.4)); k.poly(c, [[0, 0], [w, 0], [w - 12, 12], [12, 12]], k.light(col, 0.55)); k.poly(c, [[0, 0], [12, 12], [12, h - 12], [0, h]], k.light(col, 0.25)); k.rect(c, 12, 12, w - 24, h - 24, col); }
    else {
      var gold = era === 'vietnam', rim = gold ? '#FFD97A' : '#FF9A55';
      GB.Look.round(c, 8, 8, w - 16, h - 16, gold ? 24 : 10); c.shadowColor = rim; c.shadowBlur = 10; c.fillStyle = GB.Look.grad(c, 0, 8, 0, h - 8, [k.light(col, gold ? 0.35 : 0.08), col, k.dark(col, 0.6)]); c.fill(); c.shadowBlur = 0;
      c.strokeStyle = rim; c.lineWidth = gold ? 3 : 2; c.stroke();
    }
  }
  // Puts an era's face over a plain button; the rectangle underneath keeps taking the clicks
  function skinButton(scene, btn, era, col) {
    var r = btn.rect, key = 'btn_' + btn.label + '_' + era, k = draw();
    k.canvasTex(scene, key, r.width, r.height, function (c) { drawButton(c, era, r.width, r.height, col); });
    if (btn.face) btn.face.destroy();
    btn.face = scene.add.image(r.x, r.y, key).setDepth(btn.depth + 1);
    r.setAlpha(0.001);
    var str = btn.str;
    if (btn.text) btn.text.destroy();
    btn.text = GB.Look.text(scene, era, r.x, r.y, str, 38).setDepth(btn.depth + 5);
    btn.setLabel = function (t) { btn.str = t; GB.Look.setText(btn.text, t); };
  }

  // ---------- things in the field ----------
  function bakeProps(scene) {
    var k = draw();
    k.canvasTex(scene, 'rotor', 176, 176, function (c) {
      c.translate(88, 88);
      for (var i = 0; i < 3; i++) {
        c.save(); c.rotate(i * Math.PI * 2 / 3);
        c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-15, -26, -3, -84); c.lineTo(2, -84); c.quadraticCurveTo(6, -30, 6, 0); c.closePath();
        c.fillStyle = GB.Look.grad(c, -12, 0, 8, 0, ['#FFFFFF', '#DCE6F2', '#8FA3BE']); c.fill(); c.strokeStyle = '#1A2540'; c.lineWidth = 3; c.stroke();
        c.fillStyle = '#E8502A'; c.fillRect(-4, -82, 7, 10); c.restore();
      }
      k.disc(c, 0, 0, 13, '#1A2540'); k.disc(c, 0, 0, 10, '#E6EDF6'); k.disc(c, -3, -3, 4, '#FFFFFF');
    });
    k.canvasTex(scene, 'tower', 36, 200, function (c) {
      c.fillStyle = GB.Look.grad(c, 8, 0, 28, 0, ['#FFFFFF', '#C4D0E0', '#6E82A0']); c.beginPath(); c.moveTo(14, 0); c.lineTo(22, 0); c.lineTo(28, 200); c.lineTo(8, 200); c.closePath(); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = GB.Look.grad(c, 0, 90, 0, 200, ['rgba(0,0,0,0)', 'rgba(0,0,0,1)']); c.fillRect(0, 90, 36, 110);
    });
    k.canvasTex(scene, 'halo', 256, 256, function (c) {
      var g = c.createRadialGradient(128, 128, 8, 128, 128, 126); g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.35, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    });
    k.canvasTex(scene, 'portal', 176, 176, function (c) {
      c.translate(88, 88);
      var g = c.createRadialGradient(0, 0, 4, 0, 0, 84); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.28, 'rgba(255,255,255,0.25)'); g.addColorStop(0.62, 'rgba(255,255,255,0.5)'); g.addColorStop(0.76, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 84, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5; c.lineCap = 'round';
      for (var a = 0; a < 6; a++) { c.beginPath(); for (var t = 0; t <= 1; t += 0.1) { var an = a * Math.PI / 3 + t * 2.1, r = 12 + t * 48; c[t ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); } c.stroke(); }
    });
  }
  // The era's own obstacle as sprites. twist comes from the world: gust has turbines, portals has a and b.
  function twistArt(scene, twist, era) {
    var all = [], spin = [];
    function add(key, x, y, depth) { var s = scene.add.image(x, y, GB.Look.aged(scene, key, era, 176)).setDepth(depth); all.push(s); return s; }
    if (twist && twist.kind === 'gust') twist.turbines.forEach(function (t) { add('tower', t.x, t.y, 6).setOrigin(0.5, 0); spin.push(add('rotor', t.x, t.y, 7)); });
    if (twist && twist.kind === 'portals') [[twist.a, 0x2fd0ff], [twist.b, 0xffa53c]].forEach(function (p) { var s = add('portal', p[0].x, p[0].y, 7).setTint(p[1]); s.way = p[1] === 0x2fd0ff ? 1 : -1; spin.push(s); });
    return {
      update: function (dt, tw, time) {
        spin.forEach(function (s) {
          if (tw.kind === 'gust') s.rotation += dt * (tw.state === 'gust' ? tw.dir * 15 : 2.6);
          else { s.rotation += dt * 2.4 * s.way; s.setScale(1 + 0.05 * Math.sin(time * 5)); }
        });
      },
      destroy: function () { all.forEach(function (s) { s.destroy(); }); }
    };
  }

  // ---------- change of era: the field is walled up in the blocks of the new time, then they drop away. Bat and ball stay on top. ----------
  function transition(scene, era, calm, onCovered) {
    var cols = GEO.LAND ? 16 : 8, w = (GEO.FX1 - GEO.FX0) / cols, h = GEO.FY1 - 228, key = 'wipe_' + era, k = draw(), rows = 9, blocks = [];
    k.canvasTex(scene, key, w, Math.ceil(h / rows), function (c) { drawButton(c, era, w, Math.ceil(h / rows), k.dark(GB.Look.COL[era].gas, 0.55)); });
    var t = 0, half = calm ? 0.16 : 0.36, covered = false;
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) blocks.push({ s: scene.add.image(GEO.FX0 + (i + 0.5) * w, 0, key).setDepth(29).setVisible(false), y: 228 + (j + 0.5) * h / rows, late: calm ? 0 : (Math.abs(i - (cols - 1) / 2) / cols * 0.5 + (rows - 1 - j) / rows * 0.5) });
    function step(time, delta) {
      t += Math.min(delta, 40) / 1000;
      var closing = t < half, p = closing ? t / half : (t - half) / half;
      if (!closing && !covered) { covered = true; onCovered(); }
      blocks.forEach(function (b) {
        var q = Math.max(0, Math.min(1, (p - b.late * 0.6) / 0.4));
        if (calm) b.s.setAlpha(closing ? q : 1 - q).setPosition(b.s.x, b.y).setVisible(true);
        else b.s.setPosition(b.s.x, closing ? b.y - (1 - q * q) * 700 : b.y + q * q * 900).setAlpha(closing ? Math.min(1, q * 3) : 1 - q).setVisible(closing ? q > 0 : q < 1);
      });
      if (t >= half * 2) stop();
    }
    function stop() { scene.events.off('update', step); scene.events.off('shutdown', stop); blocks.forEach(function (b) { b.s.destroy(); }); blocks = []; }
    scene.events.on('update', step); scene.events.once('shutdown', stop);
  }

  GB.EraFrame = { createFrame: createFrame, skinButton: skinButton, bakeProps: bakeProps, twistArt: twistArt, transition: transition };
})();
