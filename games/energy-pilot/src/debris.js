// Broken bricks leave pieces of themselves: GB.Debris. A fixed pool of cropped brick pictures that tumble and fade.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, POOL = 72, CUTS = 4;

  function create(scene) {
    var pool = [], next = 0;
    for (var i = 0; i < POOL; i++) pool.push({ sp: scene.add.image(0, 0, 'bricks_ny').setDepth(33).setVisible(false), life: 0 });
    return {
      shatter: function (brick, era, hot) {
        var key = 'bricks_' + era, frame = GB.Look.brickFrame(era, { type: brick.type, hp: 1, maxHp: 1, baseX: brick.baseX });
        if (!scene.textures.get(key).has(frame)) return;
        for (var i = 0; i < CUTS; i++) {
          var p = pool[next], fx = (i % 2 + 0.5) / 2, fy = (Math.floor(i / 2) + 0.5) / 2; next = (next + 1) % POOL;
          p.sp.setTexture(key, frame); var w = p.sp.frame.width, h = p.sp.frame.height;
          p.sp.setOrigin(fx, fy).setCrop((fx - 0.25) * w, (fy - 0.25) * h, w / 2, h / 2).setPosition(brick.x + (fx - 0.5) * GEO.BW, brick.y + (fy - 0.5) * GEO.BH).setRotation(0).setAlpha(1).setVisible(true);
          var f = hot ? 1.9 : 1;
          p.vx = (fx - 0.5) * 900 * f * Math.sqrt(GEO.SX) + (Math.random() - 0.5) * 260; p.vy = (fy - 0.9) * 620 * f - Math.random() * 200; p.spin = (Math.random() - 0.5) * 16; p.life = p.max = 0.55 + Math.random() * 0.35;
        }
      },
      update: function (dt) {
        pool.forEach(function (p) {
          if (p.life <= 0) return;
          p.life -= dt; p.vy += 2100 * dt;
          if (p.life <= 0) { p.sp.setVisible(false); return; }
          p.sp.x += p.vx * dt; p.sp.y += p.vy * dt; p.sp.rotation += p.spin * dt;
          var k = p.life / p.max; p.sp.setAlpha(Math.min(1, k * 2)).setScale(0.55 + 0.45 * k);
        });
      },
      setEra: function () { pool.forEach(function (p) { p.life = 0; p.sp.setVisible(false); }); }
    };
  }
  GB.Debris = { create: create };
})();
