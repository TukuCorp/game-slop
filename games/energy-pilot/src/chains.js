// Chain reactions, lit only by the ball: gas burns along its row, oil burns downward, furnaces blow up everything around them.
// GB.Chains.attach(world) adds world.ignite and world.updateChains. Every brick a chain breaks is a link: it adds MULT and a higher note.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var STEP = 0.06;        // seconds between two links, slow enough to see the fire travel
  var REACH = 3;          // gas bricks the flame runs through on each side
  var MAX_LINKS = 16;

  GB.Chains = { attach: function (W, note) {
    var queue = [];

    function push(run, row, col, dmg, dir, left, wait) {
      var b = W.brickAt(row, col);
      if (b && b.alive && run.n < MAX_LINKS) queue.push({ run: run, brick: b, dmg: dmg, dir: dir, left: left, t: wait || STEP });
    }
    // brick has just broken. opts.run is set when a chain broke it, otherwise this ball hit starts a new run.
    W.ignite = function (brick, opts) {
      if (!opts.ball || opts.ball.beam || opts.fromBlast) return;
      var run = opts.run || { n: 0, ball: opts.ball }, r = brick.row, c = brick.col;
      if (brick.type === 'gas') {
        var left = opts.left == null ? REACH : opts.left - 1;
        [-1, 1].forEach(function (d) { if (left > 0 && (!opts.dir || opts.dir === d)) push(run, r, c + d, 2, d, left); });
      } else if (brick.type === 'oil') push(run, r + 1, c, 2, 0);
      else if (brick.type === 'furnace') {
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) if (dr || dc) push(run, r + dr, c + dc, 3, 0, null, STEP * 1.5);
      }
    };
    W.updateChains = function (dt) {
      for (var i = 0; i < queue.length; i++) queue[i].t -= dt;
      var due = queue.filter(function (q) { return q.t <= 0; });
      if (!due.length) return;
      queue = queue.filter(function (q) { return q.t > 0; });
      due.forEach(function (q) {
        var b = q.brick;
        if (!b.alive || b.locked || q.run.n >= MAX_LINKS) return;
        if (b.hp <= q.dmg || b.type === 'furnace') { q.run.n++; q.run.x = b.x; q.run.y = b.y; note(q.run); }   // fire always sets a furnace off
        W.hitBrick(b, b.type === 'furnace' ? 9 : q.dmg, { ball: q.run.ball, run: q.run, link: q.run.n, dir: q.dir, left: q.left });
      });
    };
    W.clearChains = function () { queue = []; };
    W.chainsLive = function () { return queue.length > 0; };
  } };
})();
