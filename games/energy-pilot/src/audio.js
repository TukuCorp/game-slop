// Gridbreaker Web Audio synth: GB.Audio. Pure oscillators + filtered noise, no assets.
(function () {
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
      master.gain.value = muted ? 0 : 0.42;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; master = null; }
    return ctx;
  }
  function unlock() {
    var c = ensure();
    if (!c || c.state !== 'suspended') return;
    try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function setMuted(m) {
    muted = !!m;
    if (master && ctx) {
      try {
        if (master.gain.setTargetAtTime) master.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.01);
        else master.gain.value = muted ? 0 : 0.42;
      } catch (e) {}
    }
  }
  function isMuted() { return muted; }

  function tone(freq, at, dur, type, vol, glideTo) {
    var t = at || 0;
    try {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(Math.max(20, freq), t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.18, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function noise(at, dur, vol, freq, q, type) {
    var t = at || 0;
    try {
      if (!noiseBuf) {
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      var f = ctx.createBiquadFilter(); f.type = type || 'bandpass';
      f.frequency.setValueAtTime(freq || 1200, t); f.Q.value = q || 0.8;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + dur + 0.02);
    } catch (e) {}
  }

  // Era timbre: base pitch, waveform, and how a single note is voiced.
  var ERAS = {
    ny:      { base: 392, wave: 'square' },
    niagara: { base: 440, wave: 'square' },
    denmark: { base: 523, wave: 'sine' },
    europe:  { base: 440, wave: 'triangle' },
    vietnam: { base: 494, wave: 'triangle' },
    asia:    { base: 196, wave: 'sine' }
  };
  function semi(base, n) { return base * Math.pow(2, n / 12); }

  function note(era, freq, at, dur, vol) {
    var cfg = ERAS[era] || ERAS.ny;
    var glide = null;
    if (era === 'asia' && freq < 320) glide = freq * 0.45;          // drum thud pitch drop
    if (era === 'europe') {                                           // metallic partial + springy bend
      tone(freq, at, dur, 'triangle', vol, freq * 1.6);
      tone(freq * 2.99, at, dur * 0.55, 'sine', vol * 0.35, null);
      return;
    }
    tone(freq, at, dur, cfg.wave, vol, glide);
    if (era === 'denmark') tone(freq * 2, at, dur * 0.7, 'sine', vol * 0.35, null);   // chime octave
    if (era === 'vietnam') tone(freq * 2.76, at, dur * 0.6, 'sine', vol * 0.22, null); // bell partial (pizz)
    if (era === 'niagara' && dur > 0.09) tone(freq * 0.5, at, dur * 0.5, 'square', vol * 0.4, freq * 0.35); // zap tail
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

  function play(event, eraId) {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    if (c.state === 'suspended') unlock();
    var era = ERAS[eraId] ? eraId : 'ny';
    var cfg = ERAS[era], base = cfg.base, t0 = c.currentTime + 0.01;
    try {
      if (event === 'hit') {
        if (era === 'ny') tone(semi(base, 12), t0, 0.05, 'square', 0.16, null);
        else if (era === 'asia') { tone(160, t0, 0.09, 'sine', 0.3, 70); noise(t0, 0.06, 0.08, 300, 0.7, 'lowpass'); }
        else if (era === 'europe') note(era, semi(base, 24), t0, 0.07, 0.16);
        else if (era === 'vietnam') note(era, semi(base, 12), t0, 0.12, 0.2);
        else note(era, semi(base, 12), t0, 0.08, 0.18);
      } else if (event === 'brick') {
        note(era, semi(base, 7), t0, 0.09, 0.2);
        if (era === 'ny') tone(1250, t0, 0.03, 'square', 0.12, null);              // relay click
        if (era === 'niagara') noise(t0, 0.05, 0.14, 2600, 1.2, 'highpass');       // zap crackle
        if (era === 'europe') tone(semi(base, 19), t0, 0.06, 'sine', 0.12, null);  // metallic clink
        if (era === 'asia') noise(t0, 0.08, 0.16, 500, 0.7, 'lowpass');            // furnace thud
      } else if (event === 'dropCatch') {
        seq(era, [0, 4, 7], 0.07, 0.16, 0.18);
      } else if (event === 'dropDodge') {
        seq(era, [7, 0], 0.11, 0.2, 0.18, era === 'europe' || era === 'niagara' ? 'sawtooth' : cfg.wave);
        if (era === 'asia') noise(t0, 0.18, 0.1, 240, 0.8, 'lowpass');
      } else if (event === 'dropGamble') {
        var t = seq(era, [0, 7, 4, 12], 0.06, 0.14, 0.18);
        if (era === 'europe') tone(semi(base, 0), t, 0.3, 'triangle', 0.14, semi(base, 14)); // spring twang
        if (era === 'asia') tone(90, t, 0.25, 'sine', 0.25, 45);
      } else if (event === 'tear') {
        noise(t0, 0.42, 0.3, 900, 0.6, 'bandpass');
        tone(1400, t0, 0.42, 'sawtooth', 0.14, 110);
        if (era === 'asia') noise(t0, 0.42, 0.28, 160, 0.6, 'lowpass');            // furnace rumble
        if (era === 'denmark') { tone(base, t0, 0.42, 'sine', 0.12, null); tone(semi(base, 7), t0, 0.42, 'sine', 0.1, null); }
        if (era === 'vietnam') tone(semi(base, 24), t0, 0.3, 'sine', 0.12, semi(base, 12));
      } else if (event === 'lifeLost') {
        seq(era, [12, 7, 0], 0.16, 0.24, 0.2);
        if (era === 'asia') noise(t0 + 0.32, 0.2, 0.2, 200, 0.7, 'lowpass');
      } else if (event === 'bossAttack') {
        for (var i = 0; i < 3; i++) {
          tone(semi(base, -12), t0 + i * 0.13, 0.1, era === 'asia' ? 'sine' : 'sawtooth', 0.22, null);
          if (era === 'niagara') noise(t0 + i * 0.13, 0.08, 0.12, 2000, 1, 'highpass');
        }
        if (era === 'asia') tone(65, t0, 0.4, 'sine', 0.3, 38);
      } else if (event === 'win') {
        seq(era, [0, 4, 7, 12, 16, 19, 24], 0.09, 0.3, 0.18);
      } else if (event === 'gameover') {
        seq(era, [12, 7, 3, 0], 0.2, 0.34, 0.18);
      } else if (event === 'start') {
        seq(era, [0, 7, 12], 0.08, 0.18, 0.18);
      } else if (event === 'surge') {
        // Bright ascending 4-note chord arpeggio + brief filtered whoosh.
        seq(era, [0, 4, 7, 12], 0.06, 0.28, 0.2);
        tone(semi(base, 0), t0, 0.3, 'sine', 0.12, null);
        tone(semi(base, 4), t0 + 0.06, 0.3, 'sine', 0.12, null);
        tone(semi(base, 7), t0 + 0.12, 0.3, 'sine', 0.12, null);
        tone(semi(base, 12), t0 + 0.18, 0.34, 'sine', 0.14, null);
        noise(t0, 0.32, 0.12, 1800, 0.7, 'bandpass');
      } else if (event === 'reserve') {
        // Short two-tone chime.
        tone(semi(base, 7), t0, 0.16, 'sine', 0.18, null);
        tone(semi(base, 12), t0 + 0.09, 0.22, 'sine', 0.18, null);
      }
    } catch (e) {}
  }

  GB.Audio = { unlock: unlock, setMuted: setMuted, isMuted: isMuted, play: play };
})();
