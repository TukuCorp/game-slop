// Gridbreaker Music Manager: GB.Music.
// Plays embedded music tracks from GB.ART (music-*) with intensity switching (calm/wall -> battle -> boss/frenzy),
// plus a lightweight Web Audio pulse bed fallback if no external track is decoded yet.
// Shares mute state with GB.Audio so Mute silences both music and SFX.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});

  var muted = false;
  var unlocked = false;
  var currentIntensity = 'title'; // 'title' | 'classic' | 'wall' | 'challenge' | 'boss' | 'frenzy'
  var tracks = {};      // key -> HTMLAudioElement
  var activeKey = null;
  var trackOrder = [];
  var playing = false;
  var grooveTimer = null;
  var grooveStep = 0;

  var BASE_VOL = 0.28;

  function discoverTracks() {
    var art = GB.ART || {};
    var keys = Object.keys(art).filter(function (k) { return k.indexOf('music-') === 0 && art[k]; }).sort();
    trackOrder = keys;
    keys.forEach(function (k) {
      if (tracks[k]) return;
      try {
        var el = new Audio();
        el.loop = true;
        el.preload = 'none';
        el.volume = muted ? 0 : BASE_VOL;
        if (GB.Assets.music(k)) el.src = GB.Assets.music(k);
        tracks[k] = el;
      } catch (e) {}
    });
  }

  function pickTrackFor(intensity) {
    discoverTracks();
    if (!trackOrder.length) return null;
    if (intensity === 'win') {
      for (var w = 0; w < trackOrder.length; w++) {
        if (/finale|win|victory|end/i.test(trackOrder[w])) return trackOrder[w];
      }
    }
    if (intensity === 'boss' || intensity === 'frenzy') {
      for (var i = 0; i < trackOrder.length; i++) {
        if (/boss|intense|fever|high/i.test(trackOrder[i])) return trackOrder[i];
      }
      return trackOrder[trackOrder.length - 1];
    }
    if (intensity === 'challenge') {
      for (var j = 0; j < trackOrder.length; j++) {
        if (/battle|action|fever|main|mid/i.test(trackOrder[j])) return trackOrder[j];
      }
      return trackOrder[Math.min(1, trackOrder.length - 1)];
    }
    for (var m = 0; m < trackOrder.length; m++) {
      if (/drive|main|wall|theme|loop|base|ny/i.test(trackOrder[m])) return trackOrder[m];
    }
    return trackOrder[0];
  }

  function stopAllAudio() {
    Object.keys(tracks).forEach(function (k) {
      try { tracks[k].pause(); } catch (e) {}
    });
    activeKey = null;
  }

  function startGrooveFallback() {
    if (grooveTimer || trackOrder.length > 0) return;
    var BASS = [110, 110, 146.8, 130.8, 110, 110, 164.8, 146.8];
    var LEAD = [440, 523.3, 659.3, 587.3, 523.3, 659.3, 784.0, 880.0];
    grooveTimer = setInterval(function () {
      if (muted || !playing || currentIntensity === 'classic' || currentIntensity === 'title') return;
      try {
        var ctx = GB.Audio && GB.Audio.getContext ? GB.Audio.getContext() : null;
        if (!ctx || ctx.state !== 'running') return;
        var t = ctx.currentTime + 0.01;
        var fast = (currentIntensity === 'boss' || currentIntensity === 'frenzy');
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = fast ? 'sawtooth' : 'triangle';
        var freq = BASS[grooveStep % BASS.length] * (fast ? 1.122 : 1.0);
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.18);
        if (fast || grooveStep % 2 === 0) {
          var o2 = ctx.createOscillator(), g2 = ctx.createGain();
          o2.type = 'sine';
          o2.frequency.setValueAtTime(LEAD[grooveStep % LEAD.length], t);
          g2.gain.setValueAtTime(fast ? 0.04 : 0.025, t);
          g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          o2.connect(g2); g2.connect(ctx.destination);
          o2.start(t); o2.stop(t + 0.16);
        }
        grooveStep++;
      } catch (e) {}
    }, 220);
  }

  function applyPlayback() {
    if (!playing || muted || document.hidden || currentIntensity === 'classic') {
      stopAllAudio();
      return;
    }
    var key = pickTrackFor(currentIntensity);
    if (!key) {
      startGrooveFallback();
      return;
    }
    if (activeKey && activeKey !== key && tracks[activeKey]) {
      try { tracks[activeKey].pause(); } catch (e) {}
    }
    activeKey = key;
    var el = tracks[key];
    if (!el) return;
    if (!el.src) {
      if (!GB.Assets.music(key)) { if (!el.waiting) { el.waiting = true; GB.Assets.when([key], function () { el.waiting = false; applyPlayback(); }); } return; }
      el.src = GB.Assets.music(key);
    }
    try {
      el.volume = muted ? 0 : (currentIntensity === 'boss' || currentIntensity === 'frenzy' ? 0.34 : BASE_VOL);
      el.playbackRate = currentIntensity === 'frenzy' ? 1.08 : (currentIntensity === 'boss' ? 1.04 : 1.0);
      if (el.paused) {
        var p = el.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }

  function setIntensity(level) {
    currentIntensity = level || 'wall';
    playing = (level !== 'stop');
    if (unlocked) applyPlayback();
  }

  function unlock() {
    unlocked = true;
    discoverTracks();
    if (playing && !muted) applyPlayback();
  }

  function setMuted(m) {
    muted = !!m;
    Object.keys(tracks).forEach(function (k) {
      try {
        tracks[k].muted = muted;
        tracks[k].volume = muted ? 0 : BASE_VOL;
        if (muted) tracks[k].pause();
      } catch (e) {}
    });
    if (!muted && unlocked && playing) applyPlayback();
  }

  function isMuted() { return muted; }
  function isPlaying() { return playing && !muted && currentIntensity !== 'classic'; }
  function getTrackCount() { discoverTracks(); return trackOrder.length; }

  // A page nobody looks at plays nothing: the game stands still there, and phones would keep the music going
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllAudio();
    else if (unlocked && playing) applyPlayback();
  });

  GB.Music = {
    unlock: unlock,
    setIntensity: setIntensity,
    setMuted: setMuted,
    isMuted: isMuted,
    isPlaying: isPlaying,
    getTrackCount: getTrackCount
  };
})();
