// A boss is one painting cut into moving parts at run time: GB.BossRig.
// Coordinates are tenths of the painted figure. A part turns about its pivot behind the body; break makes it armour that can be torn off.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  function mirror(poly) { return poly.map(function (p) { return [10 - p[0], p[1]]; }); }

  var ARM = [[-0.1, 1.8], [1.8, 1.8], [3.3, 2.7], [3.1, 4.5], [2.2, 4.7], [1.65, 5.2], [1.65, 7.3], [-0.1, 7.3]];
  var SAIL = [[-0.1, -0.1], [2.2, -0.1], [3.05, 1.3], [3.05, 5.0], [2.3, 5.6], [2.2, 6.4], [-0.1, 6.5]];
  // amp: swing in degrees, spd: swings per second x 2 pi, r: how much of the joint stays on the body
  GB.BOSS_RIGS = {
    baron: { body: [2.2, 2.3, 7.8, 9.7], parts: [
      { name: 'LEFT ARM', poly: ARM, pivot: [2.9, 3.8], r: 0.75, amp: 7, spd: 2.1, raise: 16, breaks: true },
      { name: 'RIGHT ARM', poly: mirror(ARM), pivot: [7.1, 3.8], r: 0.75, amp: -7, spd: 2.4, raise: -16, breaks: true },
      { name: 'TOP HAT', poly: [[3.1, -0.1], [7.1, -0.1], [7.1, 2.0], [6.2, 2.2], [5, 2.05], [4.0, 2.3], [3.8, 2.9], [3.1, 2.9]], pivot: [5, 2.1], r: 0.2, amp: 3, spd: 4.2, raise: 5, breaks: true }] },
    sturgeon: { body: [1.2, 2.9, 7.3, 9.0], parts: [
      { name: 'TAIL', poly: [[0.9, -0.1], [3.5, -0.1], [3.2, 3.7], [2.8, 4.75], [1.9, 4.9], [1.4, 4.5], [1.0, 3.4]], pivot: [1.7, 4.5], r: 0.6, amp: 8, spd: 2.6, raise: 15, breaks: true },
      { name: 'FIN', poly: [[7.3, 5.2], [10.1, 6.4], [10.1, 8.0], [8.6, 7.9], [7.25, 6.9]], pivot: [7.35, 6.0], r: 0.5, amp: 10, spd: 3.4, raise: -20, breaks: true },
      { name: 'CHIMNEY', poly: [[3.3, 0.8], [4.2, -0.1], [6.05, -0.1], [6.05, 1.5], [4.98, 2.0], [4.98, 2.9], [4.35, 3.0], [3.3, 2.2]], pivot: [4.7, 2.8], r: 0.3, amp: 4, spd: 1.9, raise: 6, breaks: true },
      { name: 'BIG CHIMNEY', poly: [[6.1, -0.1], [9.5, -0.1], [9.5, 2.6], [6.7, 2.4], [6.7, 2.75], [6.1, 2.6]], pivot: [6.4, 2.6], r: 0.3, amp: -4, spd: 2.2, raise: -6, breaks: true }] },
    kraken: { body: [3.0, 3.1, 7.0, 8.9], parts: [
      { name: 'OIL RIG', poly: [[3.1, -0.1], [7.1, -0.1], [7.1, 2.2], [6.3, 3.2], [3.8, 3.2], [3.1, 2.2]], pivot: [4.9, 3.1], r: 0.35, amp: 3, spd: 1.6, raise: 4, breaks: true },
      { name: 'TENTACLE', poly: [[-0.1, 4.1], [1.4, 3.0], [2.9, 3.0], [2.9, 5.6], [3.2, 6.2], [2.7, 6.9], [1.7, 6.55], [-0.1, 6.5]], pivot: [2.9, 6.4], r: 0.5, amp: 9, spd: 1.7, raise: 20, breaks: true },
      { name: 'TENTACLE', poly: [[-0.1, 6.55], [1.7, 6.6], [2.6, 7.0], [3.4, 7.8], [3.9, 8.2], [3.5, 9.7], [-0.1, 9.9]], pivot: [3.6, 8.6], r: 0.55, amp: 6, spd: 2.0, raise: 12, breaks: true },
      { name: 'GREAT TENTACLE', poly: [[7.05, 2.1], [10.1, 2.1], [10.1, 8.2], [8.2, 8.3], [7.9, 9.7], [6.6, 9.8], [6.3, 8.4], [7.0, 7.4], [7.1, 5.6], [6.8, 5.2], [6.8, 4.5]], pivot: [6.8, 7.9], r: 0.7, amp: -5, spd: 1.5, raise: -12, breaks: true }] },
    hydra: { body: [2.5, 4.9, 7.5, 10], parts: [
      { name: 'LEFT HEAD', poly: [[0.4, 1.8], [2.9, 1.8], [4.2, 3.2], [4.3, 4.9], [3.4, 5.4], [2.95, 4.9], [2.7, 4.3], [1.8, 4.5], [1.6, 4.9], [0.4, 4.9]], pivot: [3.8, 4.8], r: 0.45, amp: 7, spd: 2.3, raise: 14, breaks: true },
      { name: 'MIDDLE HEAD', poly: [[3.5, -0.1], [6.3, -0.1], [6.3, 3.4], [5.75, 4.7], [4.4, 4.7], [4.4, 3.2], [3.5, 3.1]], pivot: [5.05, 4.6], r: 0.45, amp: 5, spd: 1.9, raise: -9, breaks: true },
      { name: 'RIGHT HEAD', poly: [[6.0, 1.0], [9.6, 1.0], [9.6, 4.3], [8.2, 4.2], [7.4, 3.6], [6.95, 4.9], [6.4, 5.4], [5.7, 4.9], [6.0, 3.6]], pivot: [6.2, 4.8], r: 0.45, amp: -7, spd: 2.6, raise: -14, breaks: true },
      { name: 'ARM', poly: [[-0.1, 10.1], [-0.1, 5.6], [1.4, 5.5], [2.6, 5.2], [3.2, 5.5], [3.1, 6.6], [2.2, 7.1], [2.15, 10.1]], pivot: [3.0, 6.1], r: 0.5, amp: 3, spd: 1.4, raise: 7 },
      { name: 'ARM', poly: mirror([[-0.1, 10.1], [-0.1, 5.6], [1.4, 5.5], [2.6, 5.2], [3.2, 5.5], [3.1, 6.6], [2.2, 7.1], [2.15, 10.1]]), pivot: [7.0, 6.1], r: 0.5, amp: -3, spd: 1.6, raise: -7 }] },
    junk: { body: [2.2, 4.4, 7.8, 9.7], parts: [
      { name: 'LEFT SAIL', poly: SAIL, pivot: [2.5, 5.7], r: 0.35, amp: 5, spd: 1.7, raise: 12, breaks: true },
      { name: 'RIGHT SAIL', poly: mirror(SAIL), pivot: [7.5, 5.7], r: 0.35, amp: -5, spd: 1.9, raise: -12, breaks: true },
      { name: 'COAL HEAP', poly: [[3.2, -0.1], [8.1, -0.1], [6.8, 2.7], [7.05, 4.8], [6.0, 4.5], [5.25, 4.1], [4.75, 4.1], [4.0, 4.5], [3.0, 4.8]], pivot: [5, 4.4], r: 0.3, amp: 1.5, spd: 2.8, raise: 2, breaks: true }] },
    dragon: { body: [3.5, 1.0, 6.6, 9.8], parts: [
      { name: 'LEFT COIL', poly: [[-0.1, 1.6], [3.0, 1.6], [4.2, 4.0], [4.2, 4.9], [3.6, 5.4], [3.6, 6.9], [4.0, 7.9], [3.2, 10.1], [-0.1, 10.1]], pivot: [3.8, 6.2], r: 0.8, amp: 3.5, spd: 1.6, raise: 9, breaks: true },
      { name: 'RIGHT COIL', poly: [[10.1, 1.6], [8, 1.6], [6.6, 3.5], [6.1, 4.9], [6.2, 6.4], [6.4, 8.9], [10.1, 8.9]], pivot: [6.3, 5.8], r: 0.8, amp: -3.5, spd: 1.8, raise: -9, breaks: true },
      { name: 'HEAD', poly: [[3.5, -0.1], [7.7, -0.1], [7.7, 1.9], [6.9, 3.6], [5.8, 4.0], [5.5, 4.9], [4.5, 4.9], [4.2, 4.0], [3.2, 3.6], [3.5, 1.9]], pivot: [5, 4.8], r: 0.5, amp: 4, spd: 2.2, raise: 8, front: true }] }
  };

  function trace(ctx, poly, w, h) {
    ctx.beginPath();
    poly.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0] * w / 10, p[1] * h / 10); });
    ctx.closePath();
  }

  function create(scene, id, texKey) {
    var def = GB.BOSS_RIGS[id], src = scene.textures.get(texKey).getSourceImage(), W = src.width, H = src.height, keys = [];
    function canvas(name, w, h) {
      var k = 'rig_' + name; keys.push(k);
      if (scene.textures.exists(k)) scene.textures.remove(k);
      return scene.textures.createCanvas(k, Math.ceil(w), Math.ceil(h));
    }
    var base = canvas('body', W, H), bx = base.context;
    bx.drawImage(src, 0, 0);
    bx.globalCompositeOperation = 'destination-out';
    def.parts.forEach(function (p) { trace(bx, p.poly, W, H); bx.fill(); });
    bx.globalCompositeOperation = 'source-over';
    def.parts.forEach(function (p) {   // the joint stays on the body, so a turning part never opens a gap
      if (p.front) return;
      bx.save(); bx.beginPath(); bx.arc(p.pivot[0] * W / 10, p.pivot[1] * H / 10, p.r * W / 10, 0, 7); bx.clip();
      bx.clearRect(0, 0, W, H); bx.drawImage(src, 0, 0); bx.restore();
    });
    base.refresh();
    var body = scene.add.image(0, 0, 'rig_body').setDepth(22);
    var parts = def.parts.map(function (p, i) {
      var xs = p.poly.map(function (q) { return Math.min(10, Math.max(0, q[0])); }), ys = p.poly.map(function (q) { return Math.min(10, Math.max(0, q[1])); });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      var tex = canvas(i, (x1 - x0) * W / 10, (y1 - y0) * H / 10), c = tex.context;
      c.translate(-x0 * W / 10, -y0 * H / 10); trace(c, p.poly, W, H); c.clip(); c.drawImage(src, 0, 0); tex.refresh();
      var sp = scene.add.image(0, 0, 'rig_' + i).setOrigin((p.pivot[0] - x0) / (x1 - x0), (p.pivot[1] - y0) / (y1 - y0)).setDepth(p.front ? 22.1 : 21.8);
      return { def: p, name: p.name, sp: sp, alive: true, flash: 0, kick: 0, phase: i * 1.7,
        box: [x0 + (x1 - x0) * 0.1, y0 + (y1 - y0) * 0.1, x1 - (x1 - x0) * 0.1, y1 - (y1 - y0) * 0.1] };
    });
    var rig = { W: W, H: H, body: body, parts: parts, loose: [] };

    // s: { x, y, sx, sy, lean, t, wind (0 to 1 while an attack winds up, below 0 as it lands), tint, calm }
    rig.place = function (s, dt) {
      var cos = Math.cos(s.lean), sin = Math.sin(s.lean);
      body.setPosition(s.x, s.y).setScale(s.sx, s.sy).setRotation(s.lean).setAlpha(s.alpha == null ? 1 : s.alpha);
      parts.forEach(function (p) {
        if (!p.alive) return;
        var ox = (p.def.pivot[0] / 10 - 0.5) * W * s.sx, oy = (p.def.pivot[1] / 10 - 0.5) * H * s.sy;
        p.kick = Math.max(0, p.kick - dt * 5);
        var deg = p.def.amp * Math.sin(s.t * p.def.spd + p.phase) + p.def.raise * s.wind + p.def.amp * 1.2 * p.kick;
        p.sp.setPosition(s.x + ox * cos - oy * sin, s.y + ox * sin + oy * cos).setScale(s.sx, s.sy).setRotation(s.lean + deg * Math.PI / 180).setAlpha(s.alpha == null ? 1 : s.alpha);
        paint(p.sp, p.flash > 0, s.tint); p.flash = Math.max(0, p.flash - dt);
      });
      paint(body, s.flash, s.tint);
    };
    function paint(sp, flash, tint) {
      if (flash) sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      else sp.setTintMode(Phaser.TintModes.MULTIPLY).setTint(tint || 0xffffff);
    }
    rig.updateLoose = function (dt) {
      rig.loose = rig.loose.filter(function (l) {
        l.life -= dt;
        if (l.life <= 0) { l.sp.destroy(); return false; }
        l.vy += 1500 * dt; l.sp.x += l.vx * dt; l.sp.y += l.vy * dt; l.sp.rotation += l.spin * dt; l.sp.setAlpha(Math.min(1, l.life / 0.4));
        return true;
      });
    };
    rig.tearOff = function (p, dir) {
      p.alive = false; paint(p.sp, false, 0x8f8f9a);
      p.sp.setDepth(23);
      rig.loose.push({ sp: p.sp, vx: dir * 420, vy: -620, spin: dir * 3.2, life: 1.3 });
    };
    rig.partCentre = function (p, s) {
      return { x: s.x + ((p.box[0] + p.box[2]) / 20 - 0.5) * W * s.sx, y: s.y + ((p.box[1] + p.box[3]) / 20 - 0.5) * H * s.sy };
    };
    // Boxes the ball bounces off: the body and every part still attached
    rig.boxes = function (s) {
      function world(b, part) { return { x: s.x + ((b[0] + b[2]) / 20 - 0.5) * W * s.sx, y: s.y + ((b[1] + b[3]) / 20 - 0.5) * H * s.sy, hw: (b[2] - b[0]) / 20 * W * s.sx, hh: (b[3] - b[1]) / 20 * H * s.sy, part: part }; }
      return [world(def.body, null)].concat(parts.filter(function (p) { return p.alive && p.def.breaks; }).map(function (p) { return world(p.box, p); }));
    };
    rig.destroy = function () {
      body.destroy(); parts.forEach(function (p) { p.sp.destroy(); }); rig.loose = [];
      keys.forEach(function (k) { if (scene.textures.exists(k)) scene.textures.remove(k); });
    };
    return rig;
  }

  GB.BossRig = { create: create };
})();
