// Grid cards: rule changers picked between beats. Five slots, read from left to right, three levels each.
// GB.CARDS holds the rules, GB.PlayCards (mixed into PlayScene) fires them, GB.CardArt draws them and runs the pick screen.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, UI = GB.UI;
  var SLOTS = 5, MAX_LVL = 3, GUARD = 0.35;   // seconds a fresh pick screen ignores input, so a drag or a mashed key picks nothing

  // kind: mw (blue), mult (red), times (gold), tool (green). n: the number at level 1, 2, 3.
  // on.<event>(volley, n, info, card, scene): start, brick, boss, wall, dodge, bank. Icons are paths on a 100 x 100 field.
  GB.CARDS = {
    baseload:  { name: 'BASELOAD', kind: 'mw', n: [60, 120, 220], text: 'Every volley starts with +# MW', icon: 'M12 86V40l22 14V40l22 14V40l20 12V12h14v74z',
      on: { start: function (v, n) { v.mw += n; } } },
    gasbridge: { name: 'GAS BRIDGE', kind: 'mw', n: [30, 60, 100], text: 'Gas bricks give +# MW', icon: 'M52 6c18 20 30 34 30 54a32 32 0 0 1-64 0c0-12 6-22 14-30 2 10 8 13 10 13s-2-19 10-37z',
      on: { brick: function (v, n, i) { if (i.type === 'gas') v.mw += n; } } },
    battery:   { name: 'BATTERY PARK', kind: 'mw', n: [30, 45, 60], text: 'Keep #% of the MW you just banked', icon: 'M12 26h64v14h10v20H76v14H12z M50 30L32 54h12l-4 16 20-24H48z',
      on: { start: function (v, n, i, c, s) { if (v.left == null) v.left = s.storedMw; var k = Math.round(v.left * n / 100); v.left -= k; v.mw += k; } } },
    coalexit:  { name: 'COAL EXIT', kind: 'mult', n: [2, 3, 5], text: 'Coal bricks give +# MULT', icon: 'M50 14l30 17 4 32-26 23-36-4-10-32z M20 88L12 80 80 12l8 8z',
      on: { brick: function (v, n, i) { if (i.type === 'coal') v.mult += n; } } },
    oilcrash:  { name: 'OIL CRASH', kind: 'mult', n: [2, 3, 5], text: 'Oil bricks give +# MULT', icon: 'M24 12h52v10h-4v18h4v10h-4v26h4v10H24V76h4V50h-4V40h4V22h-4z M50 44c7 9 11 13 11 19a11 11 0 0 1-22 0c0-6 4-10 11-19z',
      on: { brick: function (v, n, i) { if (i.type === 'oil') v.mult += n; } } },
    windfarm:  { name: 'WIND FARM', kind: 'mult', n: [1, 2, 3], text: 'Each bounce off a side wall gives +# MULT, up to 8 a volley', icon: 'M46 52h8l5 42H41z M50 44l-7-38h12z M54 50l34 16-7 11-29-20z M46 50L12 66l7 11 29-20z',
      on: { wall: function (v, n) { v.mult += n; } } },
    hertz:     { name: '50 HERTZ', kind: 'mult', n: [1, 2, 3], text: 'A brick of a different kind than the last one gives +# MULT', icon: 'M4 54C12 2 28 2 38 46s16 44 24 2 18-34 34 4l-10 5c-8-18-10-16-14 2-10 50-34 48-44 2-6-28-10-26-14-4z',
      on: { brick: function (v, n, i) { if (i.changed && v.lastType) v.mult += n; } } },
    rooftop:   { name: 'ROOFTOP SOLAR', kind: 'mult', n: [1, 2, 3], text: 'Bricks broken by weapons give +# MULT', icon: 'M50 10L94 50H82v38H18V50H6z M32 52v24h36V52z M47 52h5v24h-5z M32 61h36v5H32z',
      on: { brick: function (v, n, i) { if (!i.ball) v.mult += n; } } },
    phaseout:  { name: 'EARLY PHASE-OUT', kind: 'mult', n: [2, 4, 6], text: 'Ball hits on a boss give +# MULT', icon: 'M50 6a44 44 0 1 1 0 88a44 44 0 1 1 0-88z M50 18a32 32 0 1 0 0 64a32 32 0 1 0 0-64z M46 0h8v34h-8z M46 66h8v34h-8z M0 46h34v8H0z M66 46h34v8H66z',
      on: { boss: function (v, n, i) { if (i.ball) v.mult += n; } } },
    greendeal: { name: 'GREEN DEAL', kind: 'mult', n: [1, 2, 3], text: '+# MULT for every green drop caught in this era', icon: 'M14 88C6 40 40 12 90 10c2 48-18 76-58 70l-8 12z M30 72C40 54 52 42 70 30 50 38 36 50 24 68z',
      on: { bank: function (v, n, i, c, s) { v.mult += n * s.eraCatches; } } },
    carbon:    { name: 'CARBON CREDIT', kind: 'mult', n: [1, 2, 3], text: 'Every red drop you dodge gives +# MULT for good', icon: 'M50 6l36 12v28c0 24-16 38-36 48C30 84 14 70 14 46V18z M44 62L30 48l-7 8 21 21 34-36-8-7z',
      on: { dodge: function (v, n, i, c) { c.kept = (c.kept || 0) + n; }, bank: function (v, n, i, c) { v.mult += c.kept || 0; } } },
    interlink: { name: 'INTERCONNECTOR', kind: 'mult', n: [2, 4, 6], text: '+# MULT for every ball in play', icon: 'M22 34a16 16 0 1 1 0 32a16 16 0 1 1 0-32z M78 34a16 16 0 1 1 0 32a16 16 0 1 1 0-32z M36 45h28v10H36z M50 8a11 11 0 1 1 0 22a11 11 0 1 1 0-22z M46 28h8v44h-8z M50 70a11 11 0 1 1 0 22a11 11 0 1 1 0-22z',
      on: { bank: function (v, n, i, c, s) { v.mult += n * s.balls.filter(function (b) { return !b.dead && !b.beam; }).length; } } },
    peaker:    { name: 'PEAKER PLANT', kind: 'mult', n: [3, 5, 8], text: 'The last hit of a volley pays # times', icon: 'M8 88V64h18v24z M34 88V44h18v44z M60 88V8h30v80z', rare: true,
      on: { bank: function (v, n) { if (v.last) { v.mw += v.last * (n - 1); v.mult += n - 1; } } } },
    nightshift:{ name: 'THIRD SHIFT', kind: 'times', n: [2, 3, 4], text: 'Every third volley pays x#', icon: 'M62 6a46 46 0 1 0 32 62A38 38 0 0 1 62 6z', rare: true,
      on: { bank: function (v, n, i, c, s) { if (s.volleyNo % 3 === 0) v.mult *= n; } } },
    longline:  { name: 'LONG LINE', kind: 'times', n: [2, 3, 4], text: 'Volleys of 8 ball hits or more pay x#', icon: 'M8 20h8v70H8z M46 20h8v70h-8z M84 20h8v70h-8z M8 24c10 24 32 24 42 2 10 22 32 22 42-2v9C80 54 60 54 50 38 40 54 20 54 8 33z', rare: true,
      on: { bank: function (v, n) { if (v.hits >= 8) v.mult *= n; } } },
    sweetspot: { name: 'SWEET SPOT', kind: 'times', n: [1.5, 2, 3], text: 'Catch the ball on the middle of the bat: x#', icon: 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92z M50 17a33 33 0 1 0 0 66a33 33 0 1 0 0-66z M50 30a20 20 0 1 1 0 40a20 20 0 1 1 0-40z', rare: true,
      on: { bank: function (v, n, i) { if (Math.abs(i.off) <= 0.3) v.mult *= n; } } },
    meltdown:  { name: 'MELTDOWN', kind: 'times', n: [1.5, 2, 2.5], text: 'Breaking a furnace multiplies MULT by #', icon: 'M50 2l10 24 22-14-8 24 24 4-20 16 14 20-25-3 1 25-18-17-18 17 1-25-25 3 14-20L2 40l24-4-8-24 22 14z M50 38a12 12 0 1 0 0 24a12 12 0 1 0 0-24z', rare: true,
      on: { brick: function (v, n, i) { if (i.type === 'furnace') v.mult = Math.ceil(v.mult * n); } } },
    twin:      { name: 'DIGITAL TWIN', kind: 'times', n: [1, 1, 1], text: 'Works as a copy of the card on its left', icon: 'M8 8h56v66H8z M18 18v46h36V18z M36 82V92h56V26H72v10h10v46z', rare: true, top: 1, on: {} },
    substation:{ name: 'SUBSTATION', kind: 'tool', n: [20, 35, 50], text: 'The bat is #% wider', icon: 'M4 50l24-22v13h44V28l24 22-24 22V59H28v13z', on: {} },
    meter:     { name: 'SMART METER', kind: 'tool', n: [4, 3, 2], text: 'Every #th volley adds a ball', icon: 'M50 58a17 17 0 1 1 0 34a17 17 0 1 1 0-34z M22 8a15 15 0 1 1 0 30a15 15 0 1 1 0-30z M78 8a15 15 0 1 1 0 30a15 15 0 1 1 0-30z M28 38l12 20 7-4-12-20z M72 38L60 58l-7-4 12-20z',
      on: { bank: function (v, n, i, c, s) { if (s.volleyNo % n === 0 && s.world) s.world.splitBalls(false); } } },
    blackstart:{ name: 'BLACK START', kind: 'tool', n: [1, 2, 3], text: 'A lost last ball comes back with its volley, # per era', icon: 'M60 2L16 56h26l-9 42 51-60H56z', on: {} }
  };
  var KIND = { mw: '#1E62F0', mult: '#E8283C', times: '#F2A900', tool: '#12905A' };
  var FIRST = ['baseload', 'gasbridge', 'coalexit', 'windfarm', 'peaker', 'longline'];   // plain ones for the first pick of a run

  function numberOf(id, lvl) { return GB.CARDS[id].n[lvl - 1]; }
  function cardText(id, lvl) {
    var n = numberOf(id, lvl), t = GB.CARDS[id].text;
    if (id === 'meter') return t.replace('#th', n === 4 ? '4th' : n === 3 ? '3rd' : '2nd');
    return t.replace('#', n);
  }

  var P = (GB.PlayCards = {});
  P.cardAt = function (i) {   // follows TWIN to the card it copies
    while (i > 0 && this.cards[i].id === 'twin') i--;
    return this.cards[i];
  };
  P.fireCards = function (event, info) {
    var v = this.volley, steps = [];
    for (var i = 0; i < this.cards.length; i++) {
      var c = this.cardAt(i), rule = GB.CARDS[c.id].on[event];
      if (!rule || (event === 'dodge' && c !== this.cards[i])) continue;   // a dodge is counted once; TWIN copies the payout
      var mw = v.mw, mult = v.mult;
      rule(v, numberOf(c.id, c.lvl), info || {}, c, this);
      v.mult = Math.round(v.mult * 10) / 10;
      if (v.mw === mw && v.mult === mult && event !== 'dodge') continue;
      steps.push({ slot: i, mw: v.mw, mult: v.mult });
      if (event !== 'bank' && event !== 'start' && this.hud && this.hud.bump) this.hud.bump(i);
    }
    return steps;
  };
  P.cardLevel = function (id) {   // summed over copies, for the cards that are not about points
    var self = this, sum = 0;
    this.cards.forEach(function (c, i) { var real = self.cardAt(i); if (real.id === id) sum += numberOf(id, real.lvl); });
    return sum;
  };
  P.batScale = function () { return 1 + Math.min(100, this.cardLevel('substation')) / 100; };
  P.useBlackStart = function () {
    if (this.eraSaves >= this.cardLevel('blackstart')) return false;
    this.eraSaves++;
    this.showCallout('BLACK START - BALL SAVED', '#52FFB8');
    return true;
  };
  P.grantCard = function (id, lvl) {
    var have = this.cards.filter(function (c) { return c.id === id; })[0];
    if (have) { have.lvl = Math.min(MAX_LVL, lvl || have.lvl + 1); }
    else if (this.cards.length < SLOTS) this.cards.push({ id: id, lvl: lvl || 1 });
    else return false;
    if (this.hud && this.hud.showCards) this.hud.showCards(this.cards);
    return true;
  };
  P.drawOffers = function () {
    var self = this, own = {}, pool = [];
    this.cards.forEach(function (c) { own[c.id] = c.lvl; });
    var ids = this.cards.length ? Object.keys(GB.CARDS) : FIRST;
    var rareWeight = this.banked >= this.demand * 1.7 ? 1.1 : 0.45;   // a well supplied era brings better cards
    ids.forEach(function (id) {
      var d = GB.CARDS[id], lvl = (own[id] || 0) + 1;
      if (lvl > (d.top || MAX_LVL) || (id === 'twin' && !self.cards.length)) return;
      pool.push({ id: id, lvl: lvl, w: own[id] ? 1.5 : d.rare ? rareWeight : 1 });
    });
    var out = [];
    while (out.length < 3 && pool.length) {
      var sum = pool.reduce(function (a, o) { return a + o.w; }, 0), r = Math.random() * sum, k = 0;
      while (k < pool.length - 1 && (r -= pool[k].w) > 0) k++;
      var o = pool.splice(k, 1)[0];
      out.push({ id: o.id, lvl: o.lvl });
    }
    return out;
  };

  // ---------- the pick ----------
  P.openCardPick = function (next, offers) {
    if (this.ended) return;
    this.cardPick = { stage: 'pick', offers: offers || this.drawOffers(), next: next, t: 0, spots: [] };
    this.pointerDown = false; this.lastPointerX = null;
    if (this.callouts) this.callouts.clear();
    if (this.hud && this.hud.settle) this.hud.settle();
    this.pickView = GB.CardArt.openPick(this);
    UI.audioPlay('cards', this.eraId);
    this.getState();
  };
  P.updatePick = function (dt) { GB.Look.bakeAhead(this); this.cardPick.t += dt; if (this.pickView) this.pickView.update(dt); };
  P.pickReady = function () { return !!this.cardPick && this.cardPick.t >= GUARD; };
  P.chooseCard = function (i) {
    var pick = this.cardPick, o = pick && pick.stage === 'pick' && pick.offers[i];
    if (!o || this.holding) return;
    if (this.grantCard(o.id, o.lvl)) { this.closePick(o.id); return; }
    pick.stage = 'swap'; pick.chosen = o; pick.t = 0;
    this.pickView.close();
    this.pickView = GB.CardArt.openPick(this);
    this.getState();
  };
  // slot 0 to 4 makes room for the new card, -1 keeps the hand as it is
  P.chooseSwap = function (slot) {
    var pick = this.cardPick;
    if (!pick || this.holding || pick.stage !== 'swap' || slot >= this.cards.length) return;
    if (slot >= 0) { this.cards[slot] = { id: pick.chosen.id, lvl: pick.chosen.lvl }; this.hud.showCards(this.cards); }
    this.closePick(slot >= 0 ? pick.chosen.id : null);
  };
  P.closePick = function (gotId) {
    var next = this.cardPick.next, self = this;
    var era = (this.stageBeat === 'boss' && this.nextEraId()) || this.eraId;
    if (next && this.waitArt(GB.Assets.eraKeys(era), function () { self.closePick(gotId); })) return;
    this.pickView.close(); this.pickView = null; this.cardPick = null;
    UI.audioPlay(gotId ? 'cardTake' : 'toggle', this.eraId);
    if (gotId && this.hud) this.cards.forEach(function (c, i) { if (c.id === gotId) self.hud.bump(i, true); });
    if (next) next();
    // Play resumes from the bat, whatever the ball was doing when the wall fell
    this.balls.forEach(function (b) { if (!b.dead && !b.beam) { b.x = self.batX; b.y = GEO.BAT_Y - 170; b.homeX = null; b.idle = 0; b.vx = (Math.random() < 0.5 ? -1 : 1) * 180; b.vy = -GB.CONFIG.ballSpeed; self.aimBall = b; } });
    this.aimTimer = 1.2;
    this.resetVolley();
    this.getState();
  };
  P.pickKey = function (e) {
    if (!this.pickReady()) return;
    var n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code), swap = this.cardPick.stage === 'swap';
    if (n) { if (swap) this.chooseSwap(+n[1] - 1); else this.chooseCard(+n[1] - 1); }
    else if (e.code === 'Escape' && swap) this.chooseSwap(-1);
    else this.pickView.key(e.code);
  };

  // ---------- drawing ----------
  var LABEL = '900 #px "Arial Narrow", "Roboto Condensed", "Arial", sans-serif', BODY = '700 #px "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  function fit(ctx, font, size, str, maxW) { do { ctx.font = font.replace('#', size); } while (ctx.measureText(str).width > maxW && --size > 12); return size; }
  function wrap(ctx, str, maxW) {
    var lines = [], line = '';
    str.split(' ').forEach(function (w) { var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    lines.push(line);
    return lines;
  }
  function drawIcon(ctx, id, x, y, size, color) {
    ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 100, size / 100);
    ctx.fillStyle = color; ctx.fill(new Path2D(GB.CARDS[id].icon), 'evenodd'); ctx.restore();
  }
  function pips(ctx, id, lvl, x, y, r, on, off) {
    var top = GB.CARDS[id].top || MAX_LVL;
    if (top === 1) return;
    for (var i = 0; i < top; i++) { ctx.beginPath(); ctx.arc(x + i * r * 2.7, y, r, 0, Math.PI * 2); ctx.fillStyle = i < lvl ? on : off; ctx.fill(); }
  }
  // shape: chip (in the dock), row (phone pick), tall (desktop pick)
  function cardTexture(scene, id, lvl, shape, w, h, owned) {
    var key = 'card_' + [id, lvl, shape, w, h, owned ? 1 : 0].join('_');
    if (scene.textures.exists(key)) return key;
    var tex = scene.textures.createCanvas(key, w, h), ctx = tex.context, d = GB.CARDS[id], c = KIND[d.kind], ink = '#14110C', paper = '#F7F1E1', r = shape === 'chip' ? 14 : 26;
    GB.Look.round(ctx, 2, 2, w - 4, h - 4, r); ctx.fillStyle = '#0A0A0C'; ctx.fill();
    GB.Look.round(ctx, 6, 6, w - 12, h - 12, r - 4); ctx.fillStyle = paper; ctx.fill(); ctx.save(); ctx.clip();
    ctx.textBaseline = 'middle';
    if (shape === 'chip') {
      ctx.fillStyle = c; ctx.fillRect(0, 0, w, h * 0.66);
      drawIcon(ctx, id, w / 2, h * 0.35, h * 0.5, '#FFFFFF');
      ctx.fillStyle = ink; ctx.textAlign = 'center'; fit(ctx, LABEL, Math.round(h * 0.2), d.name, w - 24); ctx.fillText(d.name, w / 2, h * 0.81);
      pips(ctx, id, lvl, 20, 21, h * 0.04, '#FFFFFF', 'rgba(255,255,255,0.35)');
    } else {
      var row = shape === 'row', iw = row ? h : w, ih = row ? h : h * 0.44;
      ctx.fillStyle = c; ctx.fillRect(0, 0, iw, ih);
      drawIcon(ctx, id, iw / 2, ih / 2 + 4, Math.min(iw, ih) * 0.62, '#FFFFFF');
      var tx = row ? iw + 32 : 36, tw = row ? w - iw - 64 : w - 72, ty = row ? h * 0.24 : ih + 56;
      ctx.fillStyle = ink; ctx.textAlign = 'left'; fit(ctx, LABEL, row ? 56 : 62, d.name, tw); ctx.fillText(d.name, tx, ty);
      ctx.font = BODY.replace('#', 40);
      wrap(ctx, cardText(id, lvl), tw).forEach(function (l, i) { ctx.fillText(l, tx, ty + (row ? 58 : 66) + i * 48); });
      if (row) pips(ctx, id, lvl, 28, 28, 8, '#FFFFFF', 'rgba(255,255,255,0.35)'); else pips(ctx, id, lvl, tx + 9, h - 34, 9, c, 'rgba(20,17,12,0.2)');
      ctx.font = BODY.replace('#', 30); ctx.textAlign = 'right'; ctx.fillStyle = owned ? c : 'rgba(20,17,12,0.6)';
      ctx.fillText(owned ? 'LEVEL UP' : d.rare ? 'RARE' : '', w - 34, h - 34);
    }
    ctx.restore();
    tex.refresh();
    return key;
  }

  function offerFace(scene, o) {
    var own = scene.cards.some(function (c) { return c.id === o.id; });
    return GEO.LAND ? cardTexture(scene, o.id, o.lvl, 'tall', 600, 760, own) : cardTexture(scene, o.id, o.lvl, 'row', 940, 300, own);
  }
  function openPick(scene) {
    var pick = scene.cardPick, era = scene.eraId, D = 100, objs = [], cards = [], focus = -1, swap = pick.stage === 'swap', cx = GEO.CX;
    function keep(o, d) { o.setDepth(d); objs.push(o); return o; }
    keep(scene.add.rectangle(cx, 960, GEO.W, GEO.H, 0x05060b, 0.86).setInteractive(), D);
    keep(GB.Look.text(scene, era, cx, 250, swap ? 'SWAP WHICH CARD?' : 'PICK A CARD', GEO.LAND ? 110 : 96, 0xffd93d), D + 1);
    var boss = scene.stageBeat === 'boss', nextEra = boss ? scene.nextEraId() : scene.eraId;
    var line = swap ? 'NEW ON TOP - CARDS WORK LEFT TO RIGHT'
      : boss ? 'NEXT DEMAND ' + GB.fmt(GB.DEMAND[nextEra])
        : scene.banked >= scene.demand ? 'DEMAND MET - THE REST IS A BETTER GRADE' : GB.fmt(scene.demand - scene.banked) + ' STILL TO SUPPLY';
    keep(GB.Look.text(scene, era, cx, 345, line, GEO.LAND ? 56 : 44, 0xffffff), D + 1);

    var list = swap ? scene.cards : pick.offers;
    if (boss && !swap && scene.demandShort) keep(GB.Look.text(scene, era, cx, 420, 'DEMAND MISSED' + (scene.unlimitedLives ? '' : ' - 1 LIFE LOST'), GEO.LAND ? 56 : 44, 0xff6b5e), D + 1);
    var tall = GEO.LAND, z = tall && swap ? 0.7 : 1, w = tall ? 600 : 940, h = tall ? 760 : swap ? 180 : 300;   // z: a hand of five is shown smaller
    if (swap) {
      keep(scene.add.image(cx, 490, cardTexture(scene, pick.chosen.id, pick.chosen.lvl, 'row', 940, 180)), D + 2);
      keep(scene.add.rectangle(cx, 490, 956, 196, 0, 0).setStrokeStyle(8, 0xffd93d, 1), D + 3);
    }
    list.forEach(function (o, i) {
      var x, y;
      if (tall) { x = cx + (i - (list.length - 1) / 2) * (w * z + (swap ? 40 : 60)); y = swap ? 910 : 880; }
      else { x = cx; y = swap ? 745 + i * 196 : 640 + i * 330; }
      var img = keep(scene.add.image(x, y + 90, swap ? cardTexture(scene, o.id, o.lvl, tall ? 'tall' : 'row', w, h) : offerFace(scene, o)).setScale(z).setAlpha(0).setInteractive({ useHandCursor: true }), D + 2);
      cards.push({ img: img, y: y, act: function () { if (swap) scene.chooseSwap(i); else scene.chooseCard(i); } });
      if (GEO.LAND) keep(GB.Look.text(scene, era, x, y + h * z / 2 + 62, String(i + 1), 60, 0xbcc6d8), D + 2);
    });
    if (swap) {
      var by = GEO.LAND ? 1400 : 1710, btn = keep(scene.add.rectangle(cx, by, 620, 96, 0x162032, 1).setStrokeStyle(4, 0xffffff, 0.9).setInteractive({ useHandCursor: true }), D + 2);
      keep(GB.Look.text(scene, era, cx, by, 'KEEP MY FIVE', 52, 0xffffff), D + 3);
      cards.push({ img: btn, y: by, still: true, act: function () { scene.chooseSwap(-1); } });
    }
    var ring = keep(scene.add.rectangle(0, 0, 10, 10, 0, 0).setVisible(false), D + 4);
    function setFocus(i) {
      focus = i; var b = cards[i].img;
      ring.setPosition(b.x, cards[i].y).setSize(b.displayWidth + 22, b.displayHeight + 22).setOrigin(0.5, 0.5).setStrokeStyle(8, 0xffd93d, 1).setVisible(true);
    }
    cards.forEach(function (c, i) {
      c.img.on(Phaser.Input.Events.POINTER_DOWN, function () { UI.audioUnlock(); if (scene.pickReady()) c.act(); });
      if (GEO.LAND) c.img.on(Phaser.Input.Events.POINTER_OVER, function () { setFocus(i); });
    });
    pick.spots = cards.map(function (c) { return { x: Math.round(c.img.x), y: Math.round(c.y) }; });
    return {
      update: function () {
        cards.forEach(function (c, i) {
          if (c.still) return;
          var t = Math.max(0, Math.min(1, (pick.t - i * 0.07) / 0.24)), e = 1 - (1 - t) * (1 - t);
          c.img.setAlpha(t).setY(c.y + (1 - e) * 90);
        });
      },
      key: function (code) {
        var step = { ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1, ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, Tab: 1 }[code];
        if (step) setFocus(focus < 0 ? (step > 0 ? 0 : cards.length - 1) : (focus + step + cards.length) % cards.length);
        else if ((code === 'Enter' || code === 'NumpadEnter') && focus >= 0) cards[focus].act();
      },
      close: function () {
        objs.forEach(function (o) { o.destroy(); }); objs.length = 0;
        // A big face is a megabyte and is hardly ever the same twice; the chips stay for the dock
        scene.textures.getTextureKeys().forEach(function (k) { if (/^card_.*_(row|tall)_/.test(k)) scene.textures.remove(k); });
      }
    };
  }

  GB.CardArt = { openPick: openPick, offerFace: offerFace, texture: cardTexture, SLOTS: SLOTS };
})();
