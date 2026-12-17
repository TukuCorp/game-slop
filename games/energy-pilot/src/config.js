// Gridbreaker shared configuration, geometry, era data, drops, enemies, and bitmap fonts.
// Exact 4x scale of docs/pilot/art/tools/look2/core.py (270x480 units -> 1080x1920 px).
(function () {
  const GB = (window.GB = window.GB || {});

  GB.GEO = {
    W: 1080, H: 1920, U: 4,
    FX0: 36, FX1: 1044, FY0: 192, FY1: 1648,
    COLS: 14, BW: 72, BH: 36,
    WALL_Y: 288,
    BAT_Y: 1576, BAT_W: 232, BAT_H: 36,
    BALL: 28,
    CAP_W: 104, CAP_H: 52
  };

  GB.CONFIG = {
    lives: 3,
    unlimitedLives: false,
    ballSpeed: 860,
    ballSpeedMax: 1280,
    ballSpeedMin: 620,
    batSpeed: 1220,
    batThumbOffset: 110,
    dropSpeed: 310,
    dropChance: 0.50,
    rallySpeedStep: 18,
    earlyDropBrick: 2,
    maxBalls: 30,
    maxDrops: 12,
    maxFlashesPerSec: 3,
    nyTearSeconds: 45,
    shakeMs: 0,
    shakeIntensity: 0,
    slickFriction: 0.65,
    slickTouchesToClear: 5,
    smogDurationMs: 6000,
    curtailDurationMs: 5000,
    flipDurationMs: 8000,
    gasShockDurationMs: 8000,
    negPriceDurationMs: 8000,
    brownoutDurationMs: 8000,
    bossRefillMs: 6000,
    bossAttackMs: 9000,
    bossTelegraphMs: 1200,
    bossPauseOnSegmentMs: 8000,
    calmMode: false,
    highContrast: false,
    trailsOff: false,
    aimPreview: true,
    surgeNeed: 3,
    stuckPulseSec: 12,
    toastMs: 1100,
    postcardMs: 2200
  };

  GB.ERA_ORDER = ['ny', 'niagara', 'denmark', 'europe', 'vietnam', 'asia'];

  GB.ERAS = {
    ny: {
      id: 'ny', index: 0, name: 'New York, 1882', artEra: '1976 Breakout',
      shareStart: 0, shareEnd: 20, targetSec: 42, capSec: 45,
      bg: '#000000', frame: '#FFFFFF',
      palette: ['#000000', '#FFFFFF', '#E0442E', '#E08A2E', '#3FA34D', '#E6D23C', '#3F8FE0'],
      font: 'D35', twist: 'classic', ruleCue: 'CLASSIC 45S',
      layout: [
        'CCCCCCCCCCCCCC', 'CCCCCCCCCCCCCC', 'CCCCCCCCCCCCCC',
        'GGGGGGGGGGGGGG', 'GGGGGGGGGGGGGG', 'GGGGGGGGGGGGGG',
        'OOOOOOOOOOOOOO', 'OOOOOOOOOOOOOO'
      ]
    },
    niagara: {
      id: 'niagara', index: 1, name: 'Niagara, 1896', artEra: '1986 Arkanoid / NES',
      shareStart: 20, shareEnd: 38, targetSec: 36, capSec: 0,
      bg: '#0B2838', frame: '#BCBCBC',
      palette: ['#0B2838', '#BCBCBC', '#8B5CF6', '#F87858', '#FFD23F'],
      font: 'D57', twist: 'sine', ruleCue: 'SINE WAVE',
      layout: [
        '...CC.........', '...cC.........', '...CC....CC...', '...cC....cC...',
        '..CCCC..CCCC..', '.CCCCCCCCCCCC.', '.GGGGGGGGGGGG.', '.G*GG*GG*GG*G.',
        '.GGGGGGGGGGGG.', 'gggggggggggggg', 'OOOOOOOOOOOOOO', 'OoOoOoOoOoOoOo'
      ]
    },
    denmark: {
      id: 'denmark', index: 2, name: 'Denmark, 1991', artEra: 'early-1990s 16-bit',
      shareStart: 38, shareEnd: 56, targetSec: 38, capSec: 0,
      bg: '#1B3B6C', frame: '#8C93A8',
      palette: ['#1B3B6C', '#8C93A8', '#2F8FE0', '#F97316', '#FFE27A'],
      font: 'D57', twist: 'gust', ruleCue: 'WIND GUST',
      layout: [
        '....ccc...ccc.', '..ccccc.cccccc', '...ccc...ccc..', '...cc....cc...',
        '...CC....CC...', '...CC....CC...', '..CCCC..CCCC..', 'GGGGGGGGGGGGGG',
        'G*GG*GGGG*GG*G', 'gggggggggggggg', 'OOOO.OOOO.OOOO', 'OooO.OooO.OooO',
        'OOOO.OOOO.OOOO'
      ]
    },
    europe: {
      id: 'europe', index: 3, name: 'Europe, open grid', artEra: '1996 PC (DX-Ball)',
      shareStart: 56, shareEnd: 74, targetSec: 38, capSec: 0,
      bg: '#000000', frame: '#C0C8D0',
      palette: ['#000000', '#C0C8D0', '#7A2BE0', '#10A8E8', '#F89010'],
      font: 'D57', twist: 'portals', ruleCue: 'PORTALS',
      layout: [
        '......C.......', '......CC......', '.....CCC......', '.....CCCC.....',
        '....CCCCCC....', '...CCCGGCC....', '...CCGGGGCCC..', '..CCGGGGGGCC..',
        '..CGGGOGGGGCC.', '..CGGOOOGGGGC.', '..GGGOOOOGGG..', '...GGOOOOGGG..',
        '....GGOOGGG...', '.OOOOOOOOOOOO.', 'OOOOOOOOOOOOOO'
      ]
    },
    vietnam: {
      id: 'vietnam', index: 4, name: 'Vietnam, 2020', artEra: 'about 2007-2011',
      shareStart: 74, shareEnd: 90, targetSec: 38, capSec: 0,
      bg: '#0A0D1C', frame: '#D9A441',
      palette: ['#0A0D1C', '#24346A', '#4A4E66', '#127C86', '#C4261E', '#D9A441'],
      font: 'D57', twist: 'solarSplit', ruleCue: 'SOLAR SPLIT',
      layout: [
        '...cc.........', '..CC..........', '..CC....C...C.', '.CCCC..CCC.CCC',
        '.CCCC.CCCCCCCC', '.G*G*.GGGGGGGG', '.GGGGGGGGGGGGG', 'gGgGgGgGgGgGgG',
        'OOOOOOOOOOOOOO', '.OoOoOoOoOoOo.', '..OOOOOOOOOO..'
      ]
    },
    asia: {
      id: 'asia', index: 5, name: 'Asia, coal belt', artEra: 'today (2018-2025)',
      shareStart: 90, shareEnd: 100, targetSec: 48, capSec: 0,
      bg: '#15171C', frame: '#777C90',
      palette: ['#15171C', '#777C90', '#3E8C98', '#D8481E', '#FFB020', '#0E9F6E'],
      font: 'D57', twist: 'dragonBoss', ruleCue: 'COAL DRAGON',
      layout: [
        'C............C', 'CC..........CC', '.CC..CCCC..CC.', '.CCCCCCCCCCCC.',
        '..CccCCCCccC..', '..C**cCCc**C..', '..CC*cCCc*CC..', '...CCCCCCCC...',
        '..GGCcCCcCGG..', '.GGGGGGGGGGGG.', '.G.OOOOOOOO.G.', '...O.OO.OO....',
        '....OOOOOO....'
      ]
    }
  };

  GB.DROPS = {
    solar:    { id: 'solar',    family: 'catch',  name: 'Solar',           effect: 'BEAM FROM PADDLE',        toast: 'SOLAR - BEAM FROM PADDLE',       glyph: '....#....|.#.....#.|...###...|..#####..|#.#####.#|..#####..|...###...|.#.....#.|....#....' },
    wind:     { id: 'wind',     family: 'catch',  name: 'Wind',            effect: 'CLEARS SMOG, LIFTS BALLS',toast: 'WIND - CLEARS SMOG',             glyph: '..##.....|...##....|....#..##|....####.|..###....|.##.##...|.#..##...|....##...|....##...' },
    hydro:    { id: 'hydro',    family: 'catch',  name: 'Hydro',           effect: 'SAVES BALLS, WASHES SLICK',toast: 'HYDRO - WASHES SLICK',          glyph: '....#....|....#....|...###...|..#####..|.#######.|.##.####.|.##.####.|..##.##..|...###...' },
    nuclear:  { id: 'nuclear',  family: 'catch',  name: 'Nuclear',         effect: 'GIANT PIERCING BALL',     toast: 'NUCLEAR - PIERCE THE TRAIN',     glyph: '.##...##.|#..#.#..#|#...#...#|.#.###.#.|..#####..|.#.###.#.|#...#...#|#..#.#..#|.##...##.' },
    geo:      { id: 'geo',      family: 'catch',  name: 'Geothermal',      effect: 'VENT SAVES NEXT BALL',    toast: 'GEO - SAFETY VENT ARMED',        glyph: '..#...#..|.#...#...|..#...#..|...#...#.|..#...#..|.........|#########|.#######.|...###...' },
    battery:  { id: 'battery',  family: 'catch',  name: 'Battery',         effect: 'DOUBLES NEXT CATCH',      toast: 'BATTERY - DOUBLES NEXT CATCH',   glyph: '...###...|.#######.|.#.....#.|.#.###.#.|.#.###.#.|.#.###.#.|.#.###.#.|.#.....#.|.#######.' },
    link:     { id: 'link',     family: 'catch',  name: 'Interconnector',  effect: 'SPLITS X3, BREAKS CHAINS',toast: 'LINK - SPLITS X3',               glyph: '......###|......###|....##...|###.#....|#########|###.#....|....##...|......###|......###' },
    brownout: { id: 'brownout', family: 'dodge',  name: 'Brownout',        effect: 'SMALL BAT, 2X SHARE',     toast: 'BROWNOUT - SMALL BAT',           glyph: '..#####..|.#.....#.|.#..#..#.|.#.#.#.#.|..#...#..|...###...|.........|...###...|....#....' },
    curtail:  { id: 'curtail',  family: 'dodge',  name: 'Curtailment',     effect: 'NO BREAKS FOR 5S',        toast: 'CURTAILMENT - NO BREAKS 5S',     glyph: '..#####..|.#.....#.|#.....#.#|#....#..#|#...#...#|#..#....#|#.#.....#|.#.....#.|..#####..' },
    trip:     { id: 'trip',     family: 'dodge',  name: 'Breaker trip',    effect: 'LOSE A LIFE',             toast: 'BREAKER TRIP - LIFE LOST',       glyph: '.....##..|....##...|...##....|..######.|.....##..|....##...|...##....|..##.....|..#......' },
    fusion:   { id: 'fusion',   family: 'gamble', name: 'Fusion',          effect: '3-ROW BLAST OR BLANK',    toast: 'FUSION - 3-ROW BLAST OR BLANK',  glyph: '....#....|.#..#..#.|..#.#.#..|....#....|####.####|....#....|..#.#.#..|.#..#..#.|....#....' },
    gas:      { id: 'gas',      family: 'gamble', name: 'Gas price shock', effect: '5X SCORE, WALL DROPS',    toast: 'GAS SHOCK - 5X SCORE',           glyph: '....#....|...##....|...###...|..####.#.|.##.####.|.##..###.|.#....##.|.##..##..|..####...' },
    negative: { id: 'negative', family: 'gamble', name: 'Negative prices', effect: '1-HIT BRICKS, SHARE DRIPS',toast: 'NEGATIVE PRICES - 1-HIT BRICKS',glyph: '..#####..|.#######.|#########|#########|##.....##|#########|#########|.#######.|..#####..' },
    flip:     { id: 'flip',     family: 'gamble', name: 'Polarity flip',   effect: 'UP IS DOWN 8S',           toast: 'POLARITY FLIP - CONTROLS FLIP',  glyph: '..#......|.###.....|#.#.#....|..#...#..|..#...#..|..#...#..|....#.#.#|.....###.|......#..' }
  };

  GB.DROP_IDS = Object.keys(GB.DROPS);

  GB.ENEMIES = {
    smog:  { id: 'smog',  hardCounter: 'wind',    softSec: 6 },
    train: { id: 'train', hardCounter: 'nuclear', softCounter: 'curtail' },
    slick: { id: 'slick', hardCounter: 'hydro',   softTouches: 5 },
    chain: { id: 'chain', hardCounter: 'link',    softCounter: 'tear' }
  };

  GB.DIGITS = {
    D57: {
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
    },
    D35: {
      '0': '###|#.#|#.#|#.#|###',
      '1': '..#|..#|..#|..#|..#',
      '2': '###|..#|###|#..|###',
      '3': '###|..#|###|..#|###',
      '4': '#.#|#.#|###|..#|..#',
      '5': '###|#..|###|..#|###',
      '6': '###|#..|###|#.#|###',
      '7': '###|..#|..#|..#|..#',
      '8': '###|#.#|###|#.#|###',
      '9': '###|#.#|###|..#|###',
      '%': '#.#|..#|.#.|#..|#.#'
    }
  };
})();
