// Gridbreaker shared configuration, geometry, era data, drops, weapons, fusions, bosses, challenges.
// Exact 4x scale of 270x480 logical units -> 1080x1920 px.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});

  // Small helpers every file shares
  GB.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  GB.rand = function (a, b) { return a + Math.random() * (b - a); };
  GB.hasTex = function (scene, key) { return scene.textures.exists(key); };

  GB.GEO = {
    W: 1080, H: 1920,
    FX0: 36, FX1: 1044, FY0: 192, FY1: 1648,
    COLS: 10, BW: 96, BH: 48, WALL_X0: 60,
    WALL_Y: 430,         // room above the wall for a ball that got through
    BAT_Y: 1576, BAT_W: 232, BAT_H: 38,
    BALL: 36,
    CAP_W: 108, CAP_H: 54,
    LAND: false, CX: 540, VW: 1080, SCALE: 1, LOW_SCALE: 0.5
  };

  // Desktop landscape: same 1920-high world, wider field. The world is as wide as the widest
  // supported window (2.4:1), so a resize only changes VW (visible width) and nothing moves.
  var LAND_WIDTH = 4608;
  function landscapeVW() { return Math.round(1920 * Math.max(1.33, Math.min(2.4, window.innerWidth / Math.max(1, window.innerHeight)))); }
  function wantsLandscape() {
    var forced = /[?&]layout=(landscape|portrait)/.exec(window.location.search || '');
    if (forced) return forced[1] === 'landscape';
    var fine = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
    return fine && window.innerHeight >= 600 && window.innerWidth >= window.innerHeight * 1.2;
  }
  (function (g) {
    if (wantsLandscape()) {
      var cx = LAND_WIDTH / 2;
      Object.assign(g, {
        LAND: true, W: LAND_WIDTH, CX: cx, VW: landscapeVW(), SCALE: 0.5625, LOW_SCALE: 0.4,
        FX0: cx - 1210, FX1: cx + 1210, COLS: 12, BW: 196, BH: 60, WALL_X0: cx - 1176,
        BAT_W: 540, BALL: 46, WALL_Y: 430
      });
    }
    g.SX = (g.FX1 - g.FX0) / 1008;                                        // field width against portrait
    g.fx = function (x) { return g.FX0 + (x - 36) * g.SX; };              // portrait x, spread over the field
    g.ox = function (x) { return g.CX + (x - 540); };                     // portrait x, kept beside the centre line
    g.refitVW = function () { if (g.LAND) g.VW = landscapeVW(); return g.VW; };
  })(GB.GEO);

  GB.CONFIG = {
    lives: 3,
    ballSpeed: 1000,
    ballSpeedMax: 1400,
    ballSpeedMin: 760,
    flickSpeed: 900,        // bat speed at the landing, in portrait px/s, that turns a return into a power shot
    chainBall: 7,           // a chain reaction this long throws a new ball into play
    powerBricks: 4,         // bricks a power shot ploughs through before it is an ordinary ball again
    batSpeed: 1500,
    dropSpeed: 300,
    dropChance: 0.06,
    rallySpeedStep: 16,
    earlyDropBrick: 2,
    maxBalls: 30,
    normalBallCap: 6,
    maxActiveWeapons: 2,
    maxDrops: 12,
    nyClassicSec: 13.5,
    rocketGuaranteeSec: 15.0,
    shakeMs: 140,
    shakeIntensity: 0.011,
    bossKillSlowMoMs: 480,
    slickFriction: 0.65,
    slickTouchesToClear: 5,
    smogDurationMs: 6000,
    curtailDurationMs: 5000,
    brownoutDurationMs: 8000,
    aimPreview: true,
    surgeNeed: 3,
    toastMs: 1200,
    frenzySec: 4.5
  };
  if (GB.GEO.LAND) {
    GB.CONFIG.batSpeed = 3600;
    // Longer trips across the wide field, so a faster ball
    ['ballSpeed', 'ballSpeedMin', 'ballSpeedMax'].forEach(function (k) { GB.CONFIG[k] = Math.round(GB.CONFIG[k] * 1.03); });
  }

  // MW x MULT each era has to bank before its boss falls. Tuned from bot runs in both layouts.
  GB.DEMAND = { ny: 14000, niagara: 38000, denmark: 65000, europe: 90000, vietnam: 150000, asia: 210000 };
  // The ball comes back sooner on the narrow field and earns more
  if (!GB.GEO.LAND) Object.keys(GB.DEMAND).forEach(function (id) { GB.DEMAND[id] = Math.round(GB.DEMAND[id] * 1.4 / 1000) * 1000; });

  GB.ERA_ORDER = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];
  GB.ERA_CODES = { ny: 'NY', niagara: 'NI', denmark: 'DK', europe: 'EU', vietnam: 'VN', asia: 'AS' };

  // Walls leave alleys. Up an alley lies the fuse: gas burns along its row, oil burns downward, and fire sets furnaces off.
  GB.ERAS = {
    ny: {
      id: 'ny', name: 'New York, 1882',
      shareStart: 0, shareEnd: 18,
      bg: '#060812',
      fwColors: [0xff4d38, 0xffd93d, 0x38b6ff, 0x30e878, 0xff5ec4],
      backdropDim: 0.32,
      twist: 'classic', wallMotion: 'pulse',
      bossId: 'baron', challengeId: 'ny_windows', waves: 2,
      layout: [
        'CCCCCCCCCC',
        'CCOCCCCOCC',
        'C*OCCCCO*C',
        'GG*GGGG*GG',
        'CCC.CC.CCC',
        'GGG.GG.GGG',
        'OOO.OO.OOO',
        'OOO.OO.OOO'
      ]
    },
    niagara: {
      id: 'niagara', name: 'Niagara, 1896',
      shareStart: 18, shareEnd: 36,
      bg: '#082032',
      fwColors: [0x38e8ff, 0x8b5cf6, 0xffd93d, 0x4dffb8, 0xff6b4a],
      backdropDim: 0.28,
      twist: 'sine', wallMotion: 'march',
      bossId: 'sturgeon', challengeId: 'niagara_wave', waves: 2,
      layout: [
        '.CC*..*CC.',
        'CCOC..COCC',
        'CCOC..COCC',
        'GG*GGGG*GG',
        'CCCC..CCCC',
        'OOOO..OOOO',
        'OGGG..GGGO'
      ]
    },
    denmark: {
      id: 'denmark', name: 'Denmark, 1991',
      shareStart: 36, shareEnd: 54,
      bg: '#102A54',
      fwColors: [0x2f9bff, 0xffe77a, 0xff7b29, 0x52ffb8, 0xffffff],
      backdropDim: 0.28,
      twist: 'gust', wallMotion: 'orbit',
      bossId: 'kraken', challengeId: 'denmark_rings', waves: 2,
      layout: [
        '..CC**CC..',
        '.CCOCCOCC.',
        'CC*OCCO*CC',
        'GGGGCCGGGG',
        'CCC.CC.CCC',
        'OOO.GG.OOO',
        'OO..OO..OO'
      ]
    },
    europe: {
      id: 'europe', name: 'Europe, Open Grid',
      shareStart: 54, shareEnd: 72,
      bg: '#080B18',
      fwColors: [0x00c2ff, 0x9d4edd, 0xff9f1c, 0x38ff9c, 0xff4d94],
      backdropDim: 0.28,
      twist: 'portals', wallMotion: 'breathe',
      bossId: 'hydra', challengeId: 'europe_storm', waves: 2,
      layout: [
        '...CCCC...',
        '.CO*CC*OC.',
        'CCOGGGGOCC',
        'C*GG..GG*C',
        'CCCC..CCCC',
        '.GGO..OGG.',
        '.OOO..OOO.'
      ]
    },
    vietnam: {
      id: 'vietnam', name: 'Vietnam, 2020',
      shareStart: 72, shareEnd: 88,
      bg: '#0B1024',
      fwColors: [0xf7c948, 0xff5a36, 0x16d9c8, 0xffd166, 0xff3b8d],
      backdropDim: 0.34,
      twist: 'solarSplit', wallMotion: 'rebuild',
      bossId: 'junk', challengeId: 'vietnam_chain', waves: 3,
      layout: [
        '.CC....CC.',
        'CO*CCCC*OC',
        'COGGGGGGOC',
        'C*CC..CC*C',
        'GGGG..GGGG',
        'OOOO..OOOO',
        '.OOC..COO.'
      ]
    },
    asia: {
      id: 'asia', name: 'Asia, Coal Belt',
      shareStart: 88, shareEnd: 100,
      bg: '#141118',
      fwColors: [0xff4d1c, 0xffb703, 0x10e88a, 0x00e5ff, 0xff3b9a],
      backdropDim: 0.36,
      twist: 'dragonBoss', wallMotion: 'fortress',
      bossId: 'dragon', challengeId: 'asia_train', waves: 2,
      layout: [
        'C.C*CC*C.C',
        'CCOCCCCOCC',
        'C*OC**CO*C',
        'CCGGGGGGCC',
        'GG*C..C*GG',
        'OOOO..OOOO',
        '.OOO..OOO.'
      ]
    }
  };

  // One look per drop family in every era, toast and guide: green round = catch, red spiked = dodge.
  GB.FAMILY = {
    catch: { fill: '#22C55E', dark: '#14803C', rim: '#F0FDF4', toastBg: 0x0c3b1e },
    dodge: { fill: '#B91C1C', dark: '#1C0606', rim: '#FF6B5E', toastBg: 0x4a0a0a }
  };

  GB.DROPS = {
    rockets:  { id: 'rockets',  family: 'catch',  weapon: true, name: 'Firework Rockets', effect: 'HOMING FIREWORK SALVO',    toast: 'ROCKETS - FIREWORK BARRAGE!',     color: '#FF4D6D', glyph: '....#....|...###...|...###...|..#####..|..#.#.#..|.##.#.##.|##..#..##|...###...|..#...#..' },
    solar:    { id: 'solar',    family: 'catch',  weapon: true, name: 'Solar Lances',     effect: 'TWIN BAT LASER LANCES',    toast: 'SOLAR - TWIN LANCES!',            color: '#FFD93D', glyph: '....#....|.#.....#.|...###...|..#####..|#.#####.#|..#####..|...###...|.#.....#.|....#....' },
    wind:     { id: 'wind',     family: 'catch',  weapon: true, name: 'Wind Cyclone',     effect: 'TORNADO RIPS BRICKS',      toast: 'WIND - CYCLONE TORNADO!',         color: '#52FFB8', glyph: '..##.....|...##....|....#..##|....####.|..###....|.##.##...|.#..##...|....##...|....##...' },
    hydro:    { id: 'hydro',    family: 'catch',  weapon: true, name: 'Hydro Wave',       effect: 'TIDAL WAVE SWEEPS WALL',   toast: 'HYDRO - TIDAL SURGE!',            color: '#38E8FF', glyph: '....#....|....#....|...###...|..#####..|.#######.|.##.####.|.##.####.|..##.##..|...###...' },
    nuclear:  { id: 'nuclear',  family: 'catch',  weapon: true, name: 'Nuclear Plasma',   effect: 'PLASMA SUN + SHOCKWAVE',   toast: 'NUCLEAR - PLASMA SUN!',           color: '#A3FF33', glyph: '.##...##.|#..#.#..#|#...#...#|.#.###.#.|..#####..|.#.###.#.|#...#...#|#..#.#..#|.##...##.' },
    geo:      { id: 'geo',      family: 'catch',  weapon: true, name: 'Geothermal',       effect: 'FLOOR MAGMA ERUPTIONS',    toast: 'GEO - MAGMA ERUPTION!',           color: '#FF7B29', glyph: '..#...#..|.#...#...|..#...#..|...#...#.|..#...#..|.........|#########|.#######.|...###...' },
    link:     { id: 'link',     family: 'catch',  weapon: true, name: 'Interconnector',   effect: 'CHAIN LIGHTNING + X3',     toast: 'LINK - CHAIN LIGHTNING!',         color: '#7CE8FF', glyph: '......###|......###|....##...|###.#....|#########|###.#....|....##...|......###|......###' },
    battery:  { id: 'battery',  family: 'catch',  weapon: false, name: 'Battery Core',    effect: 'OVERCHARGES WEAPON',       toast: 'BATTERY - OVERCHARGE READY!',     color: '#FFE066', glyph: '...###...|.#######.|.#.....#.|.#.###.#.|.#.###.#.|.#.###.#.|.#.....#.|.#######.|...###...' },
    brownout: { id: 'brownout', family: 'dodge',  weapon: false, name: 'Brownout',        effect: 'SMALL BAT FOR 8S',         toast: 'BROWNOUT - SMALL BAT',            color: '#DC2626', glyph: '..#####..|.#.....#.|.#..#..#.|.#.#.#.#.|..#...#..|...###...|.........|...###...|....#....' },
    curtail:  { id: 'curtail',  family: 'dodge',  weapon: false, name: 'Curtailment',     effect: 'NO BREAKS 5S, FREEZE',     toast: 'CURTAILMENT - NO BREAKS 5S',      color: '#DC2626', glyph: '..#####..|.#.....#.|#.....#.#|#....#..#|#...#...#|#..#....#|#.#.....#|.#.....#.|..#####..' },
    trip:     { id: 'trip',     family: 'dodge',  weapon: false, name: 'Breaker Trip',    effect: 'LOSE A LIFE',              toast: 'BREAKER TRIP - LIFE LOST',        color: '#EF4444', glyph: '.....##..|....##...|...##....|..######.|.....##..|....##...|...##....|..##.....|..#......' }
  };

  GB.DROP_IDS = Object.keys(GB.DROPS);
  GB.WEAPON_IDS = ['rockets', 'solar', 'wind', 'hydro', 'nuclear', 'geo', 'link'];

  // Named weapon fusions when two active weapons combine.
  GB.FUSIONS = {
    'link+rockets':   { id: 'thunder_barrage',  name: 'THUNDER BARRAGE',  color: '#7CE8FF', shell: 'crackle' },
    'rockets+solar':  { id: 'solar_salvo',      name: 'SOLAR SALVO',      color: '#FFD93D', shell: 'willow' },
    'geo+rockets':    { id: 'volcano_sky',      name: 'VOLCANO SKY',      color: '#FF6B2B', shell: 'palm' },
    'link+solar':     { id: 'prism_storm',      name: 'PRISM STORM',      color: '#C77DFF', shell: 'crackle' },
    'hydro+wind':     { id: 'typhoon_deluge',   name: 'TYPHOON DELUGE',   color: '#38E8FF', shell: 'glitter' },
    'nuclear+rockets':{ id: 'supernova_finale', name: 'SUPERNOVA FINALE', color: '#A3FF33', shell: 'finale' }
  };

  GB.BOSSES = {
    baron:     { id: 'baron', name: 'DYNAMO BARON',      maxHp: 179,  w: 770, h: 510, color: 0xff9f2e, weakColor: 0x38e8ff },
    sturgeon:  { id: 'sturgeon', name: 'BOILER STURGEON',   maxHp: 166,  w: 800, h: 520, color: 0x8b5cf6, weakColor: 0xffd93d },
    kraken:    { id: 'kraken', name: 'OIL KRAKEN',        maxHp: 169,  w: 830, h: 530, color: 0x2f9bff, weakColor: 0xff7b29 },
    hydra:     { id: 'hydra', name: 'GAS HYDRA',         maxHp: 173,  w: 780, h: 560, color: 0x9d4edd, weakColor: 0x00e5ff },
    junk:      { id: 'junk', name: 'SMOG JUNK',         maxHp: 163,  w: 840, h: 540, color: 0xe6392e, weakColor: 0xf7c948 },
    dragon:    { id: 'dragon', name: 'COAL DRAGON',       maxHp: 326, w: 940, h: 610, color: 0xff4d1c, weakColor: 0x10e88a, twoPhase: true }
  };
  // The ball meets the boss less often across the wide field, so landscape bosses carry less health
  if (GB.GEO.LAND) Object.keys(GB.BOSSES).forEach(function (id) { GB.BOSSES[id].maxHp = Math.round(GB.BOSSES[id].maxHp * 0.41); });

  GB.CHALLENGES = {
    ny_windows:    { id: 'ny_windows', name: 'LIGHT THE WINDOWS',   goal: 6,  duration: 12, color: 0xffd93d },
    niagara_wave:  { id: 'niagara_wave', name: 'RIDE THE WAVE',       goal: 5, duration: 12, color: 0x38e8ff },
    denmark_rings: { id: 'denmark_rings', name: 'THREAD THE RINGS',    goal: 6, duration: 12, color: 0x52ffb8 },
    europe_storm:  { id: 'europe_storm', name: 'HIT THE STORM CELLS',  goal: 7, duration: 12, color: 0x9d4edd },
    vietnam_chain: { id: 'vietnam_chain', name: 'DEFUSE THE CHAIN',    goal: 5,  duration: 12, color: 0xf7c948 },
    asia_train:    { id: 'asia_train', name: 'RACE THE COAL TRAIN', goal: 3,  duration: 13, color: 0xff4d1c }
  };

  GB.COMBO_RANKS = [
    { min: 0,  label: '' },
    { min: 3,  label: 'SPARK' },
    { min: 8,  label: 'BLAZE' },
    { min: 15, label: 'INFERNO' },
    { min: 25, label: 'SUPERNOVA' },
    { min: 40, label: 'FEVER DREAM' }
  ];

  GB.ENEMIES = {
    smog:  { id: 'smog',  hardCounter: 'wind' },
    train: { id: 'train', hardCounter: 'nuclear' },
    slick: { id: 'slick', hardCounter: 'hydro' },
    chain: { id: 'chain', hardCounter: 'link' }
  };

  GB.DIGITS = {
    '0': '.###.|##.##|##.##|##.##|##.##|##.##|.###.',
    '1': '..##.|.###.|..##.|..##.|..##.|..##.|.####',
    '2': '####.|...##|...##|.###.|##...|##...|#####',
    '3': '####.|...##|...##|.###.|...##|...##|####.',
    '4': '##.##|##.##|##.##|#####|...##|...##|...##',
    '5': '#####|##...|##...|####.|...##|...##|####.',
    '6': '.###.|##...|##...|####.|##.##|##.##|.###.',
    '7': '#####|...##|...##|..##.|..##.|.##..|.##..',
    '8': '.###.|##.##|##.##|.###.|##.##|##.##|.###.',
    '9': '.###.|##.##|##.##|.####|...##|...##|.###.',
    '%': '##..#|##.##|..##.|.##..|##.##|#..##|.....'
  };
})();
