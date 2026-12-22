// What the player reads: score bar, live MW x MULT, demand bar, payouts, callouts, card dock and the sweep clock.
// Lettering and panels come from GB.Look, so they age with the era.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, UI = GB.UI;
  var MW = 0x3d8bff, MULT = 0xff4152;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  GB.fmt = function (n) {
    n = Math.round(n);
    if (n >= 1e7) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    return String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  };
  function num(n) { return n >= 100 || n === Math.round(n) ? GB.fmt(n) : n.toFixed(1); }

  function createHUD(scene) {
    var L = GEO.FX0, R = GEO.FX1, CX = GEO.CX, H = 192, barW = GEO.LAND ? 760 : 400, barX = CX - barW / 2;
    var key = 'gb_hud', panel = null, panelKey = '', last = null, live = {}, texts = [], dock = [], dockVW = 0;
    var pay = null, shownBanked = 0, lostText = null, tickAt = 0;

    function rectAt(x, y, w, h, c, d) { return scene.add.rectangle(x, y, w, h, c, 1).setOrigin(0, 0.5).setDepth(d); }
    function say(x, y, str, size, color, ox, d) { var t = GB.Look.text(scene, 'ny', x, y, str, size, color, ox).setDepth(d || 52); texts.push(t); return t; }

    live.score = say(L, 66, '0', 62, 0xffffff, 0);
    say(L, 24, 'SCORE', 32, 0xc8d4e8, 0);
    live.surgeLabel = say(L, 122, 'SURGE', 26, 0xc8d4e8, 0);
    live.pips = [0, 1, 2].map(function (i) { return rectAt(L + i * 40, 150, 32, 16, 0x39435a, 52); });
    live.reserve = say(L + 130, 150, '', 26, 0xffd93d, 0);
    say(R, 24, 'LIVES', 32, 0xc8d4e8, 1);
    live.lives = [0, 1, 2, 3, 4].map(function (i) { return rectAt(R - 54 - i * 64, 62, 54, 16, 0xffffff, 52); });
    live.inf = say(R, 62, 'NO LIMIT', 34, 0x22c55e, 1);
    live.beat = say(R, 108, '', 34, 0xffffff, 1);
    live.mode = say(R, 148, '', 26, 0xc8d4e8, 1);

    live.demand = say(CX, 24, '', 32, 0xffffff, 0.5);
    rectAt(barX - 5, 60, barW + 10, 40, 0x000000, 51).setStrokeStyle(3, 0xffffff, 0.9);
    live.fill = rectAt(barX, 60, 1, 30, 0x22c55e, 52);
    live.banked = say(CX, 61, '', 36, 0xffffff, 0.5, 53);
    var boxW = GEO.LAND ? 300 : 200;
    live.mwBox = rectAt(CX - 24 - boxW, 126, boxW, 62, MW, 51);
    live.multBox = rectAt(CX + 24, 126, boxW * 0.76, 62, MULT, 51);
    live.mw = say(CX - 40, 127, '0', 52, 0xffffff, 1, 53);
    live.x = say(CX, 127, 'x', 44, 0xffffff, 0.5, 53);
    live.mult = say(CX + 40, 127, '1', 52, 0xffffff, 0, 53);
    var sweepBack = rectAt(CX - 300, 230, 600, 44, 0x000000, 49).setVisible(false), sweepFill = rectAt(CX - 300, 230, 600, 44, 0xb45309, 49).setVisible(false);
    var sweepText = say(CX, 231, '', 36, 0xffffff, 0.5, 50); sweepText.setVisible(false);
    var bumpMw = 0, bumpMult = 0;

    function drawPanel(era, classic) {
      var k = era + (classic ? 'c' : '');
      if (k === panelKey) return;
      panelKey = k;
      var tex = scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, GEO.W / 2, H / 2);
      var ctx = tex.context;
      ctx.setTransform(0.5, 0, 0, 0.5, 0, 0); ctx.clearRect(0, 0, GEO.W, H);
      GB.Look.drawPanel(ctx, era, 0, 0, GEO.W, H, classic);
      ctx.setTransform(1, 0, 0, 1, 0, 0); tex.refresh();
      if (!panel) panel = scene.add.image(0, 0, key).setOrigin(0, 0).setDisplaySize(GEO.W, H).setDepth(50);
      texts.forEach(function (t) { t.setFont('font_' + era, t.fontSize); });
    }
    function put(t, str) { if (t._str !== str) { t._str = str; GB.Look.setText(t, str); } }

    // ---------- card dock ----------
    function spot(i) {
      var margin = (GEO.VW - (GEO.FX1 - GEO.FX0)) / 2 - 36;
      if (GEO.LAND && margin >= 430) return { x: GEO.FX1 + 36 + margin / 2, y: 400 + i * 246, w: 360, h: 220 };
      return { x: CX + (i - 2) * 202, y: 1741, w: 190, h: 126 };
    }
    function showCards(cards) {
      dock.forEach(function (d) { d.img.destroy(); });
      dock = [];
      for (var i = 0; i < GB.CardArt.SLOTS; i++) {
        var s = spot(i), c = cards[i];
        var o = c ? scene.add.image(s.x, s.y, GB.CardArt.texture(scene, c.id, c.lvl, 'chip', 380, 252)).setDisplaySize(s.w, s.h)
          : scene.add.rectangle(s.x, s.y, s.w - 10, s.h - 10, 0x000000, 0.35).setStrokeStyle(4, 0xffffff, 0.22);
        o.setDepth(46);
        dock.push({ img: o, x: s.x, y: s.y, w: s.w, h: s.h, t: 0, full: !!c });
      }
      dockVW = GEO.VW;
    }
    function bump(i, big) { if (dock[i] && dock[i].full) { dock[i].t = big ? 0.5 : 0.22; dock[i].big = !!big; } }

    // ---------- payout: MW x MULT rises over the bat, the cards step in one by one, the total counts up and flies to the bar ----------
    var payText = GB.Look.text(scene, 'ny', CX, 1440, '', 60).setDepth(44).setVisible(false);
    function payout(p) {
      settle();
      pay = Object.assign({ t: 0, step: -1 }, p);
      pay.tSteps = 0.18; pay.tCount = pay.tSteps + Math.min(0.6, pay.steps.length * 0.12); pay.tFly = pay.tCount + 0.24 + pay.tier * 0.12; pay.tEnd = pay.tFly + 0.24;
      pay.x = clamp(p.x, GEO.FX0 + 260, GEO.FX1 - 260); pay.size = [58, 76, 100, 128][p.tier]; pay.from = shownBanked;
      payText.setFont('font_' + scene.eraId, 58).setVisible(true).setAlpha(1).setTint(0xffffff);
      GB.Look.setText(payText, num(p.mw) + ' x ' + num(p.mult));
    }
    function settle() { if (pay) { pay = null; payText.setVisible(false); } shownBanked = scene.banked; }
    function updatePayout(dt) {
      if (!pay) { shownBanked += (scene.banked - shownBanked) * Math.min(1, dt * 14); return; }
      pay.t += dt;
      var t = pay.t, y = 1440, sc = 1, calm = scene.calmMode;
      if (t < pay.tSteps) sc = calm ? 1 : 1 + 0.35 * Math.max(0, 1 - t / 0.12);
      else if (t < pay.tCount) {
        var s = Math.min(pay.steps.length - 1, Math.floor((t - pay.tSteps) / (pay.tCount - pay.tSteps) * pay.steps.length));
        if (s !== pay.step) { pay.step = s; bump(pay.steps[s].slot); GB.Look.setText(payText, num(pay.steps[s].mw) + ' x ' + num(pay.steps[s].mult)); UI.audioPlay('cardFire', scene.eraId, s * 3); }
        sc = calm ? 1 : 1.12;
      } else if (t < pay.tFly) {
        if (!pay.counting) { pay.counting = true; payText.setFontSize(pay.size).setTint(pay.tier >= 2 ? 0xffd93d : 0xffffff); tickAt = 0; if (pay.tier >= 2 && scene.fireworks) scene.fireworks.burst(pay.x, y, { type: pay.tier === 3 ? 'finale' : 'ring', color: 0xffd93d, colors: GB.ERAS[scene.eraId].fwColors, scale: pay.tier === 3 ? 1.5 : 1.1 }); }
        var c = Math.min(1, (t - pay.tCount) / ((pay.tFly - pay.tCount) * 0.7));
        GB.Look.setText(payText, GB.fmt(pay.total * c));
        if (c < 1 && t >= tickAt) { tickAt = t + 0.05; UI.audioPlay('tick', scene.eraId, Math.round(c * 14)); }
        if (c >= 1 && !pay.rung) { pay.rung = true; UI.audioPlay('bank', scene.eraId, pay.tier); }
        sc = calm ? 1 : 1 + 0.1 * Math.sin(c * Math.PI);
      } else {
        var f = clamp((t - pay.tFly) / 0.24, 0, 1), e = f * f;
        payText.setPosition(pay.x + (CX - pay.x) * e, y + (60 - y) * e).setScale(1 - 0.55 * e).setAlpha(1 - e * 0.4);
        shownBanked = pay.from + (scene.banked - pay.from) * e;
        if (t >= pay.tEnd) { settle(); return; }
        return;
      }
      payText.setPosition(pay.x, y).setScale(sc);
    }
    function lost(total) {
      if (lostText) lostText.destroy();
      lostText = GB.Look.text(scene, scene.eraId, clamp(scene.batX, GEO.FX0 + 260, GEO.FX1 - 260), 1480, 'LOST ' + GB.fmt(total), 60, 0xff6b5e).setDepth(44);
      lostText._t = 0.9;
    }

    function update(s, dt) {
      var classic = !!s.classic;
      drawPanel(s.eraId, classic);
      if (dockVW !== GEO.VW) showCards(scene.cards);
      updatePayout(dt);
      if (lostText) { lostText._t -= dt; lostText.y += 60 * dt; lostText.setAlpha(clamp(lostText._t / 0.4, 0, 1)); if (lostText._t <= 0) { lostText.destroy(); lostText = null; } }
      var v = scene.volley;
      if (v.mw !== live.mwWas) { bumpMw = v.mw > live.mwWas ? 1 : 0; live.mwWas = v.mw; }
      if (v.mult !== live.multWas) { bumpMult = v.mult > live.multWas ? 1 : 0; live.multWas = v.mult; }
      bumpMw = Math.max(0, bumpMw - dt * 6); bumpMult = Math.max(0, bumpMult - dt * 6);
      put(live.mw, num(pay && !scene.volleyLive() ? pay.endMw : v.mw)); put(live.mult, num(pay && !scene.volleyLive() ? pay.endMult : v.mult));   // the bar holds the banked hand while it pays out
      if (!s.calm) { live.mw.setScale(1 + bumpMw * 0.22); live.mult.setScale(1 + bumpMult * 0.3); }
      put(live.score, GB.fmt(s.score));
      var part = clamp(shownBanked / scene.demand, 0, 1), short = s.bossHp != null && s.bossHp < 0.5 && part < 1;
      live.fill.setSize(Math.max(1, barW * part), 30).setFillStyle(part >= 1 ? 0x22c55e : short && Math.floor(s.time * 4) % 2 ? 0xef4444 : 0xf59e0b);
      put(live.banked, GB.fmt(shownBanked));
      put(live.demand, scene.demandMet ? 'DEMAND ' + GB.fmt(scene.demand) + ' MET' : (short ? 'SHORT! ' : 'DEMAND ') + GB.fmt(scene.demand));
      dock.forEach(function (d) {
        if (!(d.t > 0)) return;
        d.t = Math.max(0, d.t - dt);
        var k = d.t / (d.big ? 0.5 : 0.22), z = s.calm ? 1 : 1 + 0.18 * k;
        d.img.setDisplaySize(d.w * z, d.h * z).setRotation(s.calm ? 0 : Math.sin(k * 14) * 0.05 * k);
        if (d.img.setTint) { if (k > 0.35) d.img.setTint(0xfff0a0); else d.img.clearTint(); }
      });
      var sweeping = s.sweep > 0;
      if (sweepText.visible !== sweeping) [sweepBack, sweepFill, sweepText].forEach(function (o) { o.setVisible(sweeping); });
      if (sweeping) { sweepFill.setSize(600 * clamp(s.sweep / 8, 0, 1), 44); put(sweepText, 'LAST BRICKS X3  ' + Math.ceil(s.sweep)); }

      var k2 = [s.lives, s.unlimitedLives, s.surge, s.reserveId, s.stageBeat, s.calm, s.muted, s.blackoutMode, s.eraId, s.wave].join();
      if (k2 === last) return;
      last = k2;
      live.pips.forEach(function (p, i) { p.setFillStyle(i < s.surge ? (s.surge >= s.surgeMax ? 0xffd93d : 0xf59e0b) : 0x39435a); });
      live.surgeLabel.setTint(s.surge >= s.surgeMax ? 0xffd93d : 0xc8d4e8);
      put(live.reserve, s.reserveId ? s.reserveId : '');
      live.lives.forEach(function (b, i) { b.setVisible(!s.unlimitedLives && i < s.lives); });
      live.inf.setVisible(!!s.unlimitedLives);
      put(live.beat, s.stageBeat === 'boss' ? 'BOSS' : s.stageBeat === 'challenge' ? 'CHALLENGE' : 'WALL ' + s.wave);
      put(live.mode, s.muted ? 'MUTED' : s.calm ? 'CALM' : s.blackoutMode ? 'BLACKOUT' : GB.Look.STYLE[s.eraId].label);
    }
    showCards([]);
    return { update: update, payout: payout, settle: settle, lost: lost, bump: bump, showCards: showCards, destroy: function () { texts.length = 0; } };
  }

  // ---------- callouts: one main lane between wall and bat, plus small pops where things happen ----------
  function createCallouts(scene) {
    var LANE_Y = 1330, POPS = 4;
    var bg = scene.add.rectangle(GEO.CX, LANE_Y, 420, 84, 0x05070d, 0.86).setDepth(76).setVisible(false);
    var main = GB.Look.text(scene, 'ny', GEO.CX, LANE_Y, '', 58).setDepth(77).setVisible(false), life = 0, MAX = 1.15, pops = [], cursor = 0;
    for (var i = 0; i < POPS; i++) pops.push({ t: GB.Look.text(scene, 'ny', -500, -500, '', 44).setDepth(78).setVisible(false), life: 0 });
    function int(c) { return typeof c === 'number' ? c : parseInt(String(c || '#FFD93D').slice(1), 16); }

    function show(text, color) {
      var str = String(text || '').slice(0, 30), c = int(color), size = 58;
      main.setFont('font_' + scene.eraId, size); GB.Look.setText(main, str);
      if (main.width > 940) main.setFontSize(Math.floor(size * 940 / main.width));
      main.setTint(c).setVisible(true);
      bg.setSize(main.width + 60, 84).setOrigin(0.5, 0.5).setStrokeStyle(scene.eraId === 'asia' || scene.eraId === 'vietnam' ? 2 : 5, c, 0.95).setVisible(true);
      life = MAX;
    }
    function showPop(text, x, y, color) {
      var p = pops[cursor]; cursor = (cursor + 1) % POPS;
      p.t.setFont('font_' + scene.eraId, 44); GB.Look.setText(p.t, String(text).slice(0, 14));
      p.x = clamp(x, GEO.FX0 + 90, GEO.FX1 - 90); p.y = clamp(y, 280, 1480); p.life = 0.55;
      p.t.setTint(int(color)).setPosition(p.x, p.y).setVisible(true);
    }
    function update(dt) {
      if (life > 0) {
        life -= dt;
        var t = 1 - life / MAX, sc = t < 0.12 && !scene.calmMode ? 1.25 - t / 0.12 * 0.25 : 1, al = t > 0.75 ? Math.max(0, (1 - t) / 0.25) : 1;
        main.setScale(sc).setAlpha(al); bg.setScale(sc).setAlpha(al * 0.88);
        if (life <= 0) { main.setVisible(false); bg.setVisible(false); }
      }
      pops.forEach(function (p) {
        if (!(p.life > 0)) return;
        p.life -= dt; p.y -= 95 * dt;
        p.t.setPosition(p.x, p.y).setScale(1 + p.life * 0.4).setAlpha(clamp(p.life / 0.2, 0, 1));
        if (p.life <= 0) p.t.setVisible(false);
      });
    }
    function clear() { life = 0; main.setVisible(false); bg.setVisible(false); pops.forEach(function (p) { p.life = 0; p.t.setVisible(false); }); }
    return { show: show, showPop: showPop, update: update, clear: clear, destroy: clear };
  }

  GB.Hud = { create: createHUD, createCallouts: createCallouts };
})();
