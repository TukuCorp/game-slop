// Gridbreaker Web Audio synth: GB.Audio.
// Pure oscillators + filtered noise with firework launches, pops, combo pitch scaling,
// weapon SFX, fusion fanfare, boss hits, and unified mute wiring with GB.Music.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var ctx = null, master = null, noiseBuf = null, muted = false;

  function AudioCtor() {
    if (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      return window.AudioContext || window.webkitAudioContext;
    }
    if (typeof globalThis !== 'undefined') return globalThis.AudioContext || globalThis.webkitAudioContext || null;
    return null;
  }
  function ensure() {
    if (ctx) return ctx;
    try {
      var Ctor = AudioCtor();
      if (!Ctor) return null;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.44;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; master = null; }
    return ctx;
  }
  function unlock() {
    var c = ensure();
    if (c && c.state === 'suspended') {
      try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
    try { if (GB.Music && GB.Music.unlock) GB.Music.unlock(); } catch (e) {}
  }
  function setMuted(m) {
    muted = !!m;
    if (master && ctx) {
      try {
        if (master.gain.setTargetAtTime) master.gain.setTargetAtTime(muted ? 0 : 0.44, ctx.currentTime, 0.01);
        else master.gain.value = muted ? 0 : 0.44;
      } catch (e) {}
    }
    try { if (GB.Music && GB.Music.setMuted) GB.Music.setMuted(muted); } catch (e) {}
  }
  function isMuted() { return muted; }
  function getContext() { return ensure(); }

  function tone(freq, at, dur, type, vol, glideTo) {
    var t = at || 0;
    try {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(Math.max(24, freq), t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(24, glideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function noise(at, dur, vol, freq, q, type) {
    var t = at || 0;
    try {
      if (!noiseBuf) {
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      var f = ctx.createBiquadFilter(); f.type = type || 'bandpass';
      f.frequency.setValueAtTime(freq || 1200, t); f.Q.value = q || 0.8;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + dur + 0.02);
    } catch (e) {}
  }

  var ERAS = {
    ny:      { base: 392, wave: 'square' },
    niagara: { base: 440, wave: 'square' },
    denmark: { base: 523, wave: 'sine' },
    europe:  { base: 440, wave: 'triangle' },
    vietnam: { base: 494, wave: 'triangle' },
    asia:    { base: 220, wave: 'sawtooth' }
  };
  function semi(base, n) { return base * Math.pow(2, n / 12); }

  function note(era, freq, at, dur, vol) {
    var cfg = ERAS[era] || ERAS.ny;
    var glide = (era === 'asia' && freq < 320) ? freq * 0.5 : null;
    tone(freq, at, dur, cfg.wave, vol, glide);
    if (era === 'denmark') tone(freq * 2, at, dur * 0.7, 'sine', vol * 0.3, null);
    if (era === 'vietnam') tone(freq * 2.5, at, dur * 0.5, 'sine', vol * 0.22, null);
  }
  function seq(era, semis, step, dur, vol, wave) {
    var cfg = ERAS[era] || ERAS.ny, t0 = ctx.currentTime + 0.01;
    for (var i = 0; i < semis.length; i++) {
      var f = semi(cfg.base, semis[i]);
      if (wave) tone(f, t0 + i * step, dur, wave, vol, null);
      else note(era, f, t0 + i * step, dur, vol);
    }
    return t0;
  }

  var SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];

  var lastPlayAt = {};
  var lastGlobalAt = 0;

  function play(event, eraId, combo) {
    if (muted) return;
    var nowMs = Date.now();
    var isHighFreq = (event === 'brick' || event === 'brickBreak' || event === 'brickHit' || event === 'hit' || event === 'fireworkBoom' || event === 'solarBeam' || event === 'chainZap');
    var minGap = isHighFreq ? 85 : 35;
    if (lastPlayAt[event] && (nowMs - lastPlayAt[event]) < minGap) return;
    if (isHighFreq && (nowMs - lastGlobalAt) < 55) return;
    lastPlayAt[event] = nowMs;
    lastGlobalAt = nowMs;
    var c = ensure();
    if (!c) return;
    if (c.state === 'suspended') { unlock(); return; }
    var era = ERAS[eraId] ? eraId : 'ny';
    var cfg = ERAS[era], base = cfg.base, t0 = c.currentTime + 0.01;
    var run = combo || 0, pitchStep = SCALE[Math.min(SCALE.length - 1, run)];   // every hit of a volley climbs the scale
    try {
      if (event === 'hit') {
        note(era, semi(base, 12), t0, 0.06, 0.16);
      } else if (event === 'brick' || event === 'brickBreak') {
        var f = semi(base, 7 + pitchStep);
        note(era, f, t0, 0.1, 0.18);
        if (era !== 'ny') noise(t0, 0.08, 0.14, 1500 + pitchStep * 90, 1.1, 'bandpass');   // 1976 had beeps, not noise
        if ((combo || 0) >= 6) tone(f * 1.5, t0 + 0.02, 0.11, 'sine', 0.1, null);
      } else if (event === 'brickHit') {
        note(era, semi(base, 2), t0, 0.05, 0.12);
      } else if (event === 'link') {   // each link of a chain reaction is one note higher
        note(era, semi(base, 7 + SCALE[Math.min(SCALE.length - 1, run)]), t0, 0.13, 0.2);
        tone(semi(base, -5 + SCALE[Math.min(SCALE.length - 1, run)]), t0, 0.16, 'sine', 0.14, null);
        if (era !== 'ny') noise(t0, 0.12, 0.15, 700 + run * 120, 0.8, 'lowpass');
      } else if (event === 'power') {
        tone(150, t0, 0.2, 'sawtooth', 0.22, 620);
        noise(t0, 0.16, 0.2, 1200, 0.8, 'bandpass');
        note(era, semi(base, 19), t0, 0.12, 0.16);
      } else if (event === 'rocketLaunch') {
        tone(340, t0, 0.22, 'sine', 0.12, 1480);
        noise(t0, 0.18, 0.16, 2600, 1.5, 'bandpass');
      } else if (event === 'fireworkBoom') {
        tone(140, t0, 0.22, 'sine', 0.24, 38);
        noise(t0, 0.28, 0.22, 900, 0.7, 'lowpass');
        noise(t0 + 0.08, 0.18, 0.12, 3400, 1.4, 'highpass');
      } else if (event === 'solarBeam') {
        tone(880, t0, 0.14, 'sawtooth', 0.08, 1320);
      } else if (event === 'windCyclone') {
        noise(t0, 0.45, 0.2, 620, 2.2, 'bandpass');
        tone(220, t0, 0.35, 'triangle', 0.12, 540);
      } else if (event === 'hydroWave') {
        noise(t0, 0.42, 0.22, 1100, 0.7, 'lowpass');
        tone(180, t0, 0.32, 'sine', 0.18, 420);
      } else if (event === 'nuclearPulse') {
        tone(110, t0, 0.35, 'sawtooth', 0.24, 42);
        tone(440, t0, 0.25, 'sine', 0.14, 880);
      } else if (event === 'geoErupt') {
        tone(95, t0, 0.38, 'sawtooth', 0.24, 45);
        noise(t0, 0.34, 0.24, 480, 0.8, 'lowpass');
      } else if (event === 'chainZap') {
        tone(1400, t0, 0.09, 'sawtooth', 0.14, 320);
        noise(t0, 0.12, 0.18, 3600, 1.6, 'highpass');
      } else if (event === 'fusion' || event === 'frenzy') {
        seq(era, [0, 4, 7, 12, 16, 19], 0.055, 0.26, 0.2, 'sawtooth');
        tone(110, t0, 0.45, 'sine', 0.25, 220);
      } else if (event === 'ripOpen') {
        noise(t0, 0.55, 0.28, 1400, 0.7, 'bandpass');
        seq(era, [0, 7, 12, 19, 24], 0.06, 0.32, 0.2, 'sawtooth');
      } else if (event === 'bossHit') {
        tone(180, t0, 0.12, 'triangle', 0.22, 70);
        noise(t0, 0.09, 0.14, 700, 1.0, 'bandpass');
      } else if (event === 'partBreak') {
        noise(t0, 0.4, 0.28, 520, 0.7, 'lowpass');
        tone(300, t0, 0.35, 'sawtooth', 0.2, 48);
        seq(era, [12, 7, 16], 0.05, 0.2, 0.16);
      } else if (event === 'bossCrit') {
        tone(880, t0, 0.16, 'square', 0.16, 1760);
        tone(160, t0, 0.18, 'sine', 0.24, 55);
      } else if (event === 'bossKill') {
        tone(110, t0, 0.65, 'sine', 0.3, 30);
        noise(t0, 0.65, 0.28, 750, 0.6, 'lowpass');
        seq(era, [0, 4, 7, 12, 16, 19, 24], 0.08, 0.34, 0.2);
      } else if (event === 'challengeWin') {
        seq(era, [0, 4, 7, 12, 16], 0.06, 0.24, 0.2);
      } else if (event === 'dropCatch' || (event && event.indexOf('drop_') === 0)) {
        seq(era, [0, 4, 7], 0.06, 0.15, 0.17);
      } else if (event === 'dropDodge') {
        seq(era, [7, 0], 0.1, 0.18, 0.17, 'sawtooth');
      } else if (event === 'tear') {
        noise(t0, 0.42, 0.26, 1100, 0.7, 'bandpass');
        tone(1200, t0, 0.38, 'sawtooth', 0.14, 140);
      } else if (event === 'lifeLost') {
        seq(era, [12, 7, 0], 0.14, 0.22, 0.2);
      } else if (event === 'bossAttack' || event === 'bossTelegraph') {
        for (var i = 0; i < 3; i++) tone(semi(base, -12), t0 + i * 0.12, 0.09, 'sawtooth', 0.18, null);
      } else if (event === 'win') {
        seq(era, [0, 4, 7, 12, 16, 19, 24], 0.085, 0.32, 0.2);
      } else if (event === 'gameover') {
        seq(era, [12, 7, 3, 0], 0.18, 0.32, 0.18);
      } else if (event === 'start' || event === 'toggle') {
        seq(era, [0, 7, 12], 0.06, 0.16, 0.16);
      } else if (event === 'surge') {
        seq(era, [0, 4, 7, 12], 0.055, 0.26, 0.2);
        noise(t0, 0.28, 0.14, 1800, 0.7, 'bandpass');
      } else if (event === 'tick') {
        note(era, semi(base, 7 + run), t0, 0.04, 0.09);
      } else if (event === 'cardFire') {
        note(era, semi(base, 12 + run), t0, 0.12, 0.15);
        if (era !== 'ny') noise(t0, 0.04, 0.1, 5200, 2, 'highpass');
      } else if (event === 'bank') {   // run is the size of the payout, 0 to 3
        seq(era, [0, 4, 7, 12, 16, 19, 24].slice(0, 2 + run * 2 - (run === 3 ? 1 : 0)), 0.05, 0.16 + run * 0.06, 0.14 + run * 0.03);
        if (run >= 2) tone(98, t0, 0.4, 'sine', 0.26, 40);
      } else if (event === 'demandMet') {
        seq(era, [0, 7, 12, 16, 19, 24], 0.075, 0.34, 0.2);
      } else if (event === 'demandMiss') {
        seq(era, [7, 3, 0, -5], 0.16, 0.3, 0.2, 'sawtooth');
      } else if (event === 'sweep') {
        seq(era, [12, 7, 12, 7], 0.09, 0.09, 0.17);
      } else if (event === 'cards') {
        for (var s = 0; s < 3; s++) noise(t0 + s * 0.07, 0.05, 0.16, 2600 + s * 700, 1.4, 'bandpass');
      } else if (event === 'cardTake') {
        noise(t0, 0.05, 0.16, 3000, 1.4, 'bandpass');
        seq(era, [0, 7, 12], 0.05, 0.2, 0.18);
      } else if (event === 'reserve') {
        tone(semi(base, 7), t0, 0.14, 'sine', 0.16, null);
        tone(semi(base, 12), t0 + 0.08, 0.2, 'sine', 0.16, null);
      }
    } catch (e) {}
  }

  GB.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    getContext: getContext,
    play: play
  };
})();
