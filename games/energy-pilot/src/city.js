// The painted city behind the game: GB.City. It starts dark and drained, and light and colour come back as supply nears demand.
// One shader draws the backdrop: grade, lamps, running water and drifting mist.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  var GEO = GB.GEO, LM_W = 192, LM_H = GEO.LAND ? 108 : 340;

  // Places in the painting, as fractions of its width and height from the top left.
  // lamps: x, y, radius (of the width). They come on in this order. water: x0, y0, x1, y1, and 1 for falling, 0 for lapping.
  // mist: from y, to y, strength.
  var WIDE = {
    ny: { glow: '#FFB04A', lamps: [[0.223, 0.775, 0.15], [0.708, 0.775, 0.15], [0.08, 0.84, 0.1], [0.42, 0.85, 0.12], [0.405, 0.555, 0.06], [0.505, 0.62, 0.06], [0.545, 0.74, 0.06], [0.84, 0.72, 0.12], [0.12, 0.55, 0.12], [0.36, 0.17, 0.1], [0.7, 0.12, 0.14]], water: [[0.24, 0.24, 0.8, 0.33, 0], [0, 0, 0, 0, 0]], mist: [0.3, 0.75, 0.10] },
    niagara: { glow: '#FFD98A', lamps: [[0.655, 0.835, 0.07], [0.7, 0.84, 0.07], [0.75, 0.845, 0.07], [0.8, 0.85, 0.07], [0.86, 0.85, 0.08], [0.9, 0.62, 0.08], [0.83, 0.62, 0.07], [0.64, 0.66, 0.06], [0.16, 0.62, 0.08], [0.08, 0.52, 0.08], [0.5, 0.18, 0.3]], water: [[0.16, 0.08, 0.89, 0.29, 1], [0.3, 0.74, 0.62, 1.0, 0]], mist: [0.18, 0.4, 0.14] },
    denmark: { glow: '#FFE0A0', lamps: [[0.858, 0.57, 0.07], [0.92, 0.585, 0.06], [0.177, 0.57, 0.04], [0.237, 0.57, 0.04], [0.295, 0.57, 0.04], [0.345, 0.57, 0.04], [0.395, 0.57, 0.04], [0.44, 0.57, 0.04], [0.48, 0.57, 0.04], [0.565, 0.57, 0.04], [0.645, 0.57, 0.04], [0.55, 0.22, 0.3]], water: [[0.0, 0.59, 1.0, 0.8, 0], [0, 0, 0, 0, 0]], mist: [0.4, 0.62, 0.08] },
    europe: { glow: '#FFC24A', lamps: [[0.05, 0.775, 0.07], [0.16, 0.775, 0.07], [0.27, 0.775, 0.07], [0.35, 0.775, 0.07], [0.27, 0.34, 0.14], [0.79, 0.27, 0.07], [0.85, 0.31, 0.08], [0.915, 0.27, 0.07], [0.828, 0.61, 0.16], [0.75, 0.86, 0.2]], water: [[0.4, 0.36, 1.0, 0.66, 0], [0, 0, 0, 0, 0]], mist: [0.3, 0.6, 0.05] },
    vietnam: { glow: '#FFC83D', lamps: [[0.16, 0.24, 0.14], [0.075, 0.28, 0.08], [0.255, 0.28, 0.08], [0.65, 0.07, 0.12], [0.15, 0.76, 0.08], [0.08, 0.9, 0.14], [0.22, 0.86, 0.12], [0.45, 0.88, 0.16], [0.7, 0.86, 0.16], [0.86, 0.92, 0.12]], water: [[0.3, 0.33, 1.0, 0.41, 0], [0.76, 0.86, 1.0, 1.0, 0]], mist: [0.4, 0.75, 0.05] },
    asia: { glow: '#FF9A45', lamps: [[0.145, 0.8, 0.07], [0.165, 0.83, 0.07], [0.38, 0.76, 0.07], [0.9, 0.69, 0.07], [0.29, 0.21, 0.07], [0.13, 0.21, 0.08], [0.52, 0.28, 0.07], [0.82, 0.78, 0.1], [0.68, 0.87, 0.12], [0.31, 0.88, 0.1], [0.5, 0.1, 0.25]], water: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], mist: [0.12, 0.8, 0.30] }
  };
  var TALL = {
    ny: { glow: '#FFB04A', lamps: [[0.205, 0.755, 0.24], [0.7, 0.76, 0.24], [0.05, 0.78, 0.18], [0.4, 0.8, 0.2], [0.53, 0.73, 0.1], [0.4, 0.58, 0.1], [0.49, 0.66, 0.1], [0.92, 0.72, 0.2], [0.22, 0.15, 0.16], [0.75, 0.12, 0.2]], water: [[0.0, 0.19, 1.0, 0.27, 0], [0, 0, 0, 0, 0]], mist: [0.25, 0.65, 0.10] },
    niagara: { glow: '#FFD98A', lamps: [[0.45, 0.82, 0.1], [0.53, 0.82, 0.1], [0.61, 0.825, 0.1], [0.7, 0.83, 0.1], [0.8, 0.83, 0.12], [0.92, 0.64, 0.1], [0.78, 0.67, 0.1], [0.65, 0.69, 0.09], [0.5, 0.18, 0.4]], water: [[0.2, 0.07, 0.92, 0.31, 1], [0.15, 0.78, 0.75, 1.0, 0]], mist: [0.15, 0.36, 0.14] },
    denmark: { glow: '#FFE0A0', lamps: [[0.13, 0.49, 0.1], [0.22, 0.495, 0.08], [0.41, 0.49, 0.06], [0.5, 0.49, 0.06], [0.585, 0.49, 0.06], [0.68, 0.49, 0.06], [0.79, 0.49, 0.06], [0.92, 0.49, 0.06], [0.62, 0.27, 0.4]], water: [[0.0, 0.51, 1.0, 0.72, 0], [0, 0, 0, 0, 0]], mist: [0.35, 0.55, 0.08] },
    europe: { glow: '#FFC24A', lamps: [[0.08, 0.653, 0.1], [0.24, 0.653, 0.1], [0.42, 0.653, 0.1], [0.6, 0.653, 0.1], [0.6, 0.25, 0.2], [0.76, 0.34, 0.1], [0.84, 0.36, 0.1], [0.93, 0.34, 0.1], [0.72, 0.72, 0.2], [0.5, 0.88, 0.4]], water: [[0.45, 0.32, 1.0, 0.45, 0], [0, 0, 0, 0, 0]], mist: [0.25, 0.5, 0.05] },
    vietnam: { glow: '#FFC83D', lamps: [[0.33, 0.17, 0.22], [0.13, 0.22, 0.14], [0.52, 0.23, 0.14], [0.78, 0.07, 0.18], [0.28, 0.715, 0.1], [0.12, 0.79, 0.2], [0.4, 0.77, 0.18], [0.75, 0.79, 0.24], [0.3, 0.88, 0.26], [0.75, 0.93, 0.2]], water: [[0.6, 0.25, 1.0, 0.3, 0], [0.4, 0.9, 1.0, 1.0, 0]], mist: [0.35, 0.65, 0.05] },
    asia: { glow: '#FF9A45', lamps: [[0.28, 0.71, 0.12], [0.35, 0.77, 0.1], [0.93, 0.7, 0.12], [0.22, 0.23, 0.12], [0.33, 0.23, 0.1], [0.67, 0.2, 0.1], [0.74, 0.85, 0.16], [0.6, 0.94, 0.18], [0.15, 0.85, 0.16], [0.6, 0.08, 0.3]], water: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], mist: [0.12, 0.75, 0.30] }
  };
  var PLACES = GEO.LAND ? WIDE : TALL;

  var FRAG = [
    '#pragma phaserTemplate(shaderName)',
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform sampler2D uMain; uniform sampler2D uLight; uniform sampler2D uNoise;',
    'uniform float uTime; uniform float uLit; uniform float uDim; uniform vec2 uShift; uniform float uZoom; uniform vec2 uCover;',
    'uniform vec4 uWaterA; uniform vec4 uWaterB; uniform vec2 uFall; uniform vec3 uMist; uniform vec3 uGlow; uniform float uKick;',
    'varying vec2 outTexCoord;',
    'float n(vec2 p) { return texture2D(uNoise, fract(p / 32.0)).r; }',   // 32 soft bumps a side, seamless
    'float inBox(vec4 r, vec2 p) { vec2 s = vec2(0.03, 0.015); vec2 a = smoothstep(r.xy, r.xy + s, p) * (1.0 - smoothstep(r.zw - s, r.zw, p)); return a.x * a.y * step(0.001, r.z); }',
    'void main() {',
    '  vec2 v = (outTexCoord - 0.5) * uCover / uZoom + 0.5 + uShift;',
    '  vec2 p = vec2(v.x, 1.0 - v.y);',                        // p runs from the top left, like the places above
    '  float wa = inBox(uWaterA, p), wb = inBox(uWaterB, p);',
    '  float fall = wa * uFall.x + wb * uFall.y, sea = wa + wb - fall;',
    '  vec2 q = p;',
    '  q.x += sea * sin(p.y * 260.0 + uTime * 1.7) * 0.0016 + fall * sin(p.y * 60.0 - uTime * 6.0) * 0.0012;',
    '  q.y += sea * sin(p.x * 60.0 + p.y * 190.0 + uTime * 1.3) * 0.0010;',
    '  vec3 c = texture2D(uMain, vec2(q.x, 1.0 - q.y)).rgb;',
    '  float lum = dot(c, vec3(0.3, 0.59, 0.11));',
    '  vec3 lamp = texture2D(uLight, vec2(p.x, 1.0 - p.y)).rgb;',
    '  float near = clamp(max(lamp.r, lamp.g) * 1.5, 0.0, 1.0);',
    '  float lit = clamp(uLit * uLit * 0.75 + uLit * 0.1 + near * 0.8, 0.0, 1.0);',
    '  vec3 dark = lum * vec3(0.30, 0.36, 0.50) * 0.95;',
    '  vec3 full = mix(vec3(lum), c, 1.18) * (0.86 + 0.14 * uLit);',
    '  vec3 col = mix(dark, full, lit) * uDim;',
    '  col += uGlow * lamp * (0.24 + 0.55 * lum) * (0.94 + 0.06 * sin(uTime * 9.0 + p.x * 40.0));',
    // The noise lookups are half the cost of a frame, so each runs only where it shows
    '  if (fall > 0.0) {',
    '    float drops = n(vec2(p.x * 150.0, p.y * 22.0 - uTime * 5.5));',
    '    col += fall * (drops - 0.45) * 0.34 * (0.35 + lum) * (0.4 + 0.6 * lit);',
    '  }',
    '  if (sea > 0.0) {',
    '    float glint = smoothstep(0.72, 0.95, n(vec2(p.x * 70.0 + uTime * 0.5, p.y * 420.0 - uTime * 0.7)));',
    '    col += sea * glint * (0.10 + 0.32 * lit) * mix(vec3(0.6, 0.75, 1.0), uGlow, lit * 0.6);',
    '  }',
    '  float band = smoothstep(uMist.x, uMist.x + 0.12, p.y) * (1.0 - smoothstep(uMist.y - 0.12, uMist.y, p.y));',
    '  if (band > 0.0) {',
    '    float fog = n(vec2(p.x * 3.2 - uTime * 0.05, p.y * 9.0 + uTime * 0.02)) * 0.65 + n(vec2(p.x * 8.0 + uTime * 0.07, p.y * 20.0)) * 0.35;',
    '    col = mix(col, vec3(0.42, 0.45, 0.52) * (0.35 + 0.65 * lit) * uDim, band * smoothstep(0.42, 0.85, fog) * uMist.z * 1.6);',
    '  }',
    '  col += uGlow * uKick * (0.25 + lum);',
    '  gl_FragColor = vec4(clamp(col, 0.0, 0.74), 1.0);',       // never as bright as the ball
    '}'].join('\n');

  // Soft noise that repeats without a seam; one lookup is far cheaper than computing it for every pixel
  function bakeNoise(scene) {
    if (scene.textures.exists('city_noise')) return;
    var N = 32, S = 256, tex = scene.textures.createCanvas('city_noise', S, S), im = tex.context.createImageData(S, S), v = [], x, y;
    for (x = 0; x < N * N; x++) v.push(Math.random());
    function at(i, j) { return v[(j % N) * N + i % N]; }
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      var fx = x * N / S, fy = y * N / S, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j, o = (y * S + x) * 4; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
      im.data[o] = im.data[o + 1] = im.data[o + 2] = 255 * ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w); im.data[o + 3] = 255;
    }
    tex.context.putImageData(im, 0, 0); tex.refresh();
  }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

  // Returns null where shaders are not available; the plain picture is used then
  function create(scene, eraId, dim) {
    if (scene.renderer.type !== Phaser.WEBGL) return null;
    var pl = PLACES[eraId], key = 'bg-' + eraId, src = scene.textures.get(key).getSourceImage(), glow = rgb(pl.glow);
    var lit = 0, target = 0, kick = 0, time = 0, on = pl.lamps.map(function () { return 0; }), shift = [0, 0], zoom = 1, wait = 0, stale = false;
    if (scene.textures.exists('city_light')) scene.textures.remove('city_light');
    var map = scene.textures.createCanvas('city_light', LM_W, LM_H), c = map.context;
    function drawLamps() {
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, LM_W, LM_H); c.globalCompositeOperation = 'lighter';
      pl.lamps.forEach(function (l, i) {
        if (on[i] <= 0) return;
        var x = l[0] * LM_W, y = l[1] * LM_H, r = l[2] * LM_W, g = c.createRadialGradient(x, y, 0, x, y, r), a = on[i];
        g.addColorStop(0, 'rgba(255,255,255,' + a * 0.85 + ')'); g.addColorStop(0.25, 'rgba(255,255,255,' + a * 0.38 + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      });
      map.refresh();
    }
    drawLamps(); bakeNoise(scene);
    var sh = scene.add.shader({ name: 'City', fragmentSource: FRAG, setupUniforms: function (set) {
      // The game keeps Phaser to one texture per draw (maxTextures: 1), so the two extra maps are bound here
      scene.renderer.glTextureUnits.bind(map.source[0].glTexture, 1); scene.renderer.glTextureUnits.bind(scene.textures.get('city_noise').source[0].glTexture, 2);
      var s = Math.max(GEO.VW / src.width, GEO.H / src.height) * 1.07;
      set('uMain', 0); set('uLight', 1); set('uNoise', 2); set('uTime', time); set('uLit', lit); set('uDim', dim); set('uZoom', zoom); set('uShift', shift); set('uKick', kick);
      set('uCover', [GEO.VW / (src.width * s), GEO.H / (src.height * s)]);
      set('uWaterA', pl.water[0].slice(0, 4)); set('uWaterB', pl.water[1].slice(0, 4)); set('uFall', [pl.water[0][4], pl.water[1][4]]);
      set('uMist', pl.mist); set('uGlow', glow);
    } }, GEO.CX, 960, GEO.VW, GEO.H, [key]).setDepth(1);

    return {
      sprite: sh,
      setLit: function (v) { target = v; },
      litShare: function () { return lit; },
      refit: function () { if (sh.width !== GEO.VW) sh.setSize(GEO.VW, GEO.H).setOrigin(0.5, 0.5); },   // the origin does not follow the size by itself
      surge: function (k) { kick = Math.max(kick, k); },   // the whole city brightens for a moment
      update: function (dt, x, y, z, calm) {
        if (!calm) time += dt; else time += dt * 0.3;
        lit += (target - lit) * Math.min(1, dt * 1.6); kick = Math.max(0, kick - dt * 0.35);
        shift = [x / (GEO.VW || 1), y / GEO.H]; zoom = z;
        this.refit();
        var dirty = false;
        on.forEach(function (a, i) {   // lamp by lamp
          var want = lit >= (i + 0.6) / (pl.lamps.length + 0.4) * 0.96 ? 1 : 0;
          if (a !== want) { on[i] = want > a ? Math.min(1, a + dt * 2.2) : Math.max(0, a - dt * 3); dirty = true; }
        });
        // Sending the map to the graphics card is dear on a phone, so ten times a second at most
        wait -= dt; stale = stale || dirty;
        if (stale && wait <= 0) { drawLamps(); stale = false; wait = 0.1; }
      },
      destroy: function () { sh.destroy(); }
    };
  }

  GB.City = { create: create };
})();
