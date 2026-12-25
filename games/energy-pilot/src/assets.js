// Gridbreaker assets: GB.Assets. Where pictures and music come from.
// GB.ART holds either the files themselves (data URIs, the single-file game: everything is a texture before the title)
// or their addresses (the web page: the title's picture first, the rest behind it in the order the game needs it).
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var ART = GB.ART || {}, ORDER = GB.ERA_ORDER, LANES = 3, PATIENCE = 60000;
  var whole = Object.keys(ART).every(function (k) { return ART[k].slice(0, 5) === 'data:'; });
  var urls = {}, busy = {}, waiting = [], queue = [], open = 0, asked = false, wake = [];

  function isMusic(key) { return key.indexOf('music-') === 0; }
  // Two compositions per picture: only the one this layout shows, always under the plain name
  function source(key) { return (GB.GEO.LAND && ART[key + '-wide']) || ART[key]; }
  function names() { return Object.keys(ART).filter(function (k) { return !/-wide$/.test(k); }); }
  function textures() { return GB._game.textures; }

  // What a moment of the game shows
  function eraKeys(era) { return ['weapons', 'bg-' + era].concat(era === 'asia' ? ['bricks'] : []); }
  function bossKey(era) { return 'boss-' + GB.ERAS[era].bossId; }
  function inOrder() {
    var list = ['weapons', 'bg-ny', 'music-drive', 'bricks', bossKey('ny')];
    ORDER.slice(1).forEach(function (e, i) { list.push('bg-' + e, bossKey(e)); if (i === 0) list.push('music-boss'); });
    names().forEach(function (k) { if (list.indexOf(k) < 0) list.push(k); });
    return list.filter(function (k) { return ART[k]; });
  }

  function has(key) { return isMusic(key) ? whole || !!urls[key] : !ART[key] || textures().exists(key); }
  function ready(keys) { return keys.every(has); }
  function settle() {
    var due = waiting.filter(function (w) { return ready(w.keys); });
    waiting = waiting.filter(function (w) { return due.indexOf(w) < 0; });   // first: what runs now may wait again
    due.forEach(function (w) { w.fn(); });
  }

  // ---------- fetching, with as many tries as it takes ----------
  window.addEventListener('online', function () { wake.splice(0).forEach(function (go) { go(); }); });
  function pause(ms) {
    return new Promise(function (go) {
      wake.push(go);
      setTimeout(function () { wake = wake.filter(function (w) { return w !== go; }); go(); }, ms);
    });
  }
  function fetchFile(url, tries) {
    var stop = new AbortController(), late = setTimeout(function () { stop.abort(); }, PATIENCE);
    return fetch(url, { signal: stop.signal }).then(function (r) {
      if (!r.ok) throw new Error(url + ': ' + r.status);
      return r.blob();
    }).then(function (b) { clearTimeout(late); return b; }, function () {
      clearTimeout(late);
      return pause(Math.min(15000, 500 * Math.pow(2, tries))).then(function () { return fetchFile(url, tries + 1); });
    });
  }
  function pump() {
    while (open < LANES && queue.length) take(queue.shift());
  }
  function take(key) {
    if (busy[key] || urls[key]) return;
    busy[key] = true; open++;
    fetchFile(source(key), 0).then(function (blob) {
      urls[key] = URL.createObjectURL(blob);
      busy[key] = false; open--;
      if (waiting.some(function (w) { return w.keys.indexOf(key) >= 0; })) show(key);
      settle(); pump();
    });
  }
  // A picture on hand becomes a texture. It is decoded off the main thread first.
  function show(key) {
    if (isMusic(key) || busy[key] || has(key)) return;
    busy[key] = true;
    var img = new Image();
    img.src = urls[key];
    function add() {
      busy[key] = false;
      if (has(key)) return;
      if (GB.ATLAS[key]) textures().addAtlas(key, img, GB.ATLAS[key]); else textures().addImage(key, img);
      settle();
    }
    img.decode().then(add, function () { if (img.naturalWidth) add(); else img.onload = add; });   // not decoded ahead: drawing it does the job
  }

  // Runs fn once all keys are there: at once when they are, so that the single-file game never waits
  function when(keys, fn) {
    if (ready(keys)) { fn(); return; }
    waiting.push({ keys: keys, fn: fn });
    keys.slice().reverse().forEach(function (key) {   // the first one asked for goes to the front last
      if (has(key)) return;
      if (urls[key]) show(key);
      else { queue = [key].concat(queue.filter(function (k) { return k !== key; })); }
    });
    pump();
  }

  // After the title: everything else, in the background
  function fetchAll() {
    if (whole || asked) return;
    asked = true;
    queue = queue.concat(inOrder().filter(function (k) { return queue.indexOf(k) < 0; }));
    pump();
  }

  GB.Assets = {
    eraKeys: eraKeys, bossKey: bossKey, ready: ready, when: when,
    // BootScene, single-file game: every picture becomes a texture before the title
    preload: function (scene) {
      if (whole) names().forEach(function (key) {
        if (isMusic(key) || !ART[key]) return;
        if (GB.ATLAS[key]) scene.load.atlas(key, source(key), GB.ATLAS[key]); else scene.load.image(key, source(key));
      });
    },
    fetchAll: fetchAll,
    // An era has begun: get the pictures of its boss and of the next era ready, and let go of the ones behind it
    eraBegan: function (era) {
      if (whole) return;
      var next = ORDER[ORDER.indexOf(era) + 1], keep = eraKeys(era).concat(bossKey(era), next ? eraKeys(next) : []);
      ORDER.forEach(function (e) { ['bg-' + e, bossKey(e)].forEach(function (k) { if (keep.indexOf(k) < 0 && textures().exists(k)) textures().remove(k); }); });
      when(keep, function () {});
      fetchAll();   // a start so quick that the title never drew
    },
    music: function (key) { return whole ? ART[key] : urls[key]; },
    settled: function () { return whole || names().every(function (k) { return k === 'title' || urls[k]; }); }
  };
})();
