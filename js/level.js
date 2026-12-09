/* ============================================================
   SIGNAL — level data, palettes, shared helpers
   ============================================================ */

const TILE = 40;
const VIEW_W = 960;
const VIEW_H = 540;
const ROWS = 16;
const TAU = Math.PI * 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

function hexA(hex, a) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ------------------------------------------------------------
   The six broadcasts
   ------------------------------------------------------------ */
const DECADES = [
  {
    year: 1925,
    station: 'THE BAKELITE HOUR',
    tag: 'JAZZ AGE',
    id: 'Nineteen twenty-five. The Bakelite Hour.',
    ad: 'Bakelite. Warm tone, solid case.',
    log: [
      { part: 'resistor', title: 'THE FIRST SIGNAL', short: 'Marconi bridged the Atlantic with a spark, 1901.',
        text: 'In 1901 Marconi sent a signal from Cornwall to Newfoundland, 3,400 km with no wire. Radio could cross an ocean.' },
      { part: 'capacitor', title: 'THE TUNED SET', short: 'A coil and a capacitor pick one voice out of the air.',
        text: 'A coil and a capacitor form a tuned circuit. Turn the dial and the set hears one station, not all of them. Armstrong\u2019s regenerative set made weak signals loud.' },
      { part: 'tube', title: 'THE TITANIC CALL', short: 'In 1912 the Titanic\u2019s radio brought the Carpathia.',
        text: 'The Titanic sent distress calls by wireless. The Carpathia heard and came. After that, ships had to keep a radio watch.' }
    ],
    motif: 'deco',
    c: {
      skyTop: '#17100e', skyBot: '#6d3f24', sun: '#ffd39a',
      far: '#281710', mid: '#180e0a', midWin: '#ffb96a',
      ground: '#6b3e23', groundDark: '#1f120a', groundTop: '#e2aa6c', groundLine: '#2b170c',
      accent: '#ffc46b', note: '#ffdd95', hazard: '#ff7a4d',
      body: '#a86f3e', bodyDark: '#6a4224', chrome: '#f5dcb2',
      text: '#f7e2bb', hud: '#ffd79a'
    },
  },
  {
    year: 1940,
    station: 'THE WAR BROADCAST',
    tag: 'NEWSREEL',
    id: 'Nineteen forty. The War Broadcast.',
    ad: 'News on the hour. The band follows.',
    log: [
      { part: 'resistor', title: 'NEWS AT SPEED', short: 'Shortwave carried the news across oceans and fronts.',
        text: 'Shortwave radio bounced off the sky. In war, reports reached home in hours, not weeks. Codes went the other way.' },
      { part: 'capacitor', title: 'THE SUPERHET', short: 'Armstrong\u2019s 1918 circuit still sits in your phone.',
        text: 'Armstrong\u2019s superheterodyne changed the frequency of a signal before it amplified it. Every modern receiver still uses the idea.' },
      { part: 'tube', title: 'FM AND THE FIGHT', short: 'Armstrong showed FM in 1933. RCA fought it.',
        text: 'Armstrong\u2019s FM gave clear sound with little static. RCA, which backed AM radio, opposed it for years. FM won in the end.' }
    ],
    motif: 'searchlight',
    c: {
      skyTop: '#123038', skyBot: '#568b74', sun: '#f2fbe4',
      far: '#1d3a33', mid: '#20463c', midWin: '#c8f2b8',
      ground: '#38513f', groundDark: '#17251e', groundTop: '#a8d4ae', groundLine: '#22322a',
      accent: '#b6f0b0', note: '#e2ffcc', hazard: '#ffa95e',
      body: '#6b7d55', bodyDark: '#3b4630', chrome: '#e8ecd4',
      text: '#f4fbee', hud: '#c8f7b8'
    },
  },
  {
    year: 1955,
    station: 'THE CHROME KITCHEN',
    tag: 'ROCK & ROLL',
    id: 'Nineteen fifty-five. The Chrome Kitchen.',
    ad: 'Chrome Kitchen. Clean sound, clean lines.',
    log: [
      { part: 'resistor', title: 'THE MUSIC BOX', short: 'Sarnoff saw a radio in every home.',
        text: 'Sarnoff\u2019s 1915 memo described a \u201cradio music box\u201d for the home. By the 1920s, millions of sets were sold.' },
      { part: 'capacitor', title: 'THE KIT SET', short: 'A coil, a capacitor and a valve made a receiver.',
        text: 'A coil, a capacitor and a valve made a receiver. Kits and repair shops taught a generation to build and fix radios.' },
      { part: 'tube', title: 'THE NETWORK', short: 'Sarnoff built NBC in 1926 and sold the airtime.',
        text: 'Sarnoff rose from wireless operator to head of RCA. NBC, founded in 1926, made radio a national business of sponsored shows.' }
    ],
    motif: 'checker',
    c: {
      skyTop: '#0b3a3d', skyBot: '#7fd6c7', sun: '#fff4d6',
      far: '#2a6b66', mid: '#1b4b47', midWin: '#ffe9a8',
      ground: '#2a7a72', groundDark: '#12383a', groundTop: '#bfeee1', groundLine: '#175452',
      accent: '#ff9e8a', note: '#ffe6a8', hazard: '#ff6f61',
      body: '#f2e7d1', bodyDark: '#b8a68a', chrome: '#8fd8cd',
      text: '#fff6e4', hud: '#ffd9a8'
    },
  },
  {
    year: 1969,
    station: 'THE MOON SHOT',
    id: 'Nineteen sixty-nine. Moon Shot Radio.',
    ad: 'Moon Shot. Made for the long distance.',
    tag: 'SPACE AGE',
    log: [
      { part: 'resistor', title: 'INTO THE POCKET', short: 'The transistor radio took music outside, 1954.',
        text: 'The Regency TR-1, the first transistor radio, went on sale in 1954. Radio left the living room and went to the beach.' },
      { part: 'capacitor', title: 'THE TRANSISTOR', short: 'Bell Labs made the first transistor in 1947.',
        text: 'Bardeen, Brattain and Shockley made a switch from germanium and wire. It was small, cool, and did not break like glass.' },
      { part: 'transistor', title: 'FROM THE MOON', short: 'Apollo 11 sent voice and pictures from the Moon.',
        text: 'In 1969 Apollo 11 sent voice and slow-scan pictures from the Moon. Radio had left the planet.' }
    ],
    motif: 'space',
    c: {
      skyTop: '#06061a', skyBot: '#452a45', sun: '#ffdca8',
      far: '#151030', mid: '#1e1538', midWin: '#ffcf99',
      ground: '#5a4a3a', groundDark: '#241d16', groundTop: '#c8a878', groundLine: '#3a2f22',
      accent: '#ffb15c', note: '#ffd9a0', hazard: '#ff5f7a',
      body: '#e6e2d8', bodyDark: '#9a968c', chrome: '#ffb15c',
      text: '#fdf3e2', hud: '#ffc98a'
    },
  },
  {
    year: 1977,
    station: 'THE NEON LIFT',
    id: 'Nineteen seventy-seven. The Neon Lift.',
    ad: 'Neon Lift. Low hum, high shine.',
    tag: 'DISCO ERA',
    log: [
      { part: 'resistor', title: 'FM TAKES OVER', short: 'Free-form FM played whole albums in stereo.',
        text: 'FM grew through the 1970s. Free-form stations played whole albums, and stereo made the music wider.' },
      { part: 'capacitor', title: 'THE DIAL GOES DIGITAL', short: 'A chip replaced the dial and the needle.',
        text: 'Digital tuning chips found the station for you. The glass dial and its moving needle became history.' },
      { part: 'transistor', title: 'THE CB BOOM', short: 'CB radio let drivers talk to each other.',
        text: 'In the 1970s CB radio put a transceiver in trucks and cars. Drivers talked on channel 19 to pass the miles.' }
    ],
    motif: 'lava',
    c: {
      skyTop: '#1a0a24', skyBot: '#5e1a5e', sun: '#ff9ad5',
      far: '#2a0f34', mid: '#37143f', midWin: '#ffd166',
      ground: '#2b1030', groundDark: '#120614', groundTop: '#b05fc0', groundLine: '#1a0a1e',
      accent: '#ffd166', note: '#ffe9a8', hazard: '#ff5fa8',
      body: '#c9a86b', bodyDark: '#8a6d3c', chrome: '#ffd166',
      text: '#ffeccd', hud: '#ffd166'
    },
  },
  {
    year: 1985,
    station: 'THE CASSETTE BOOM',
    id: 'Nineteen eighty-five. The Cassette Boom.',
    ad: 'Cassette Boom. Tape it once, keep it always.',
    tag: 'SYNTHWAVE',
    log: [
      { part: 'resistor', title: 'THE COMPACT DISC', short: 'The CD went on sale in 1982.',
        text: 'The compact disc arrived in 1982. Radio now shared the shelf with tapes and shiny discs.' },
      { part: 'capacitor', title: 'STEREO ON A BELT', short: 'The Walkman put your own tapes in your ears.',
        text: 'Sony\u2019s Walkman (1979) made music personal. Radio had to compete with the tape in your pocket.' },
      { part: 'transistor', title: 'A RADIO IN A PHONE', short: 'The spark of 1901 now fits in a pocket.',
        text: 'Chip radios put a receiver in every phone. Marconi\u2019s spark became a signal in your pocket.' }
    ],
    motif: 'grid',
    c: {
      skyTop: '#05030f', skyBot: '#3a0a4a', sun: '#ff4fa0',
      far: '#1a0a2a', mid: '#260c3c', midWin: '#22e0ff',
      ground: '#170624', groundDark: '#08020e', groundTop: '#ff4fa0', groundLine: '#22093a',
      accent: '#22e0ff', note: '#7cf7ff', hazard: '#ff2d6f',
      body: '#d8d0e8', bodyDark: '#8f84a8', chrome: '#22e0ff',
      text: '#e9f6ff', hud: '#7cf7ff'
    },
  }
];

/* ------------------------------------------------------------
   Seeded RNG so every broadcast looks the same each run
   ------------------------------------------------------------ */
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------
   Level builder
   ------------------------------------------------------------ */
function makeLevel(index) {
  const d = DECADES[index];
  const rnd = mulberry32(9173 + index * 7919);
  const COLS = 128 + index * 11;
  const BASE = 11;

  /* --- ground segments: a chain of platforms with jumpable gaps --- */
  const segs = [{ c0: 0, c1: 6, top: BASE }];
  let c = 7;
  let top = BASE;
  while (c < COLS - 16) {
    let gap = 2 + Math.floor(rnd() * 3);            // 2..4 tiles wide
    let w = 3 + Math.floor(rnd() * 4);              // 3..6 tiles
    const prevTop = top;
    top = clamp(top + Math.floor(rnd() * 5) - 2, 8, 13);   // +/-2 tiles of rise
    /* only a drop gives the air time for a long jump */
    const rise = prevTop - top;                     // + = landing higher
    if (rise >= 0) gap = Math.min(gap, 3);          // level or uphill: 3 tiles at most
    if (rise >= 2) gap = Math.min(gap, 2);          // a 2-tile climb needs a short hop
    if (c + gap + w > COLS - 12) w = COLS - 12 - c - gap;
    if (w < 2) break;
    c += gap;
    segs.push({ c0: c, c1: c + w - 1, top });
    c += w;
  }
  c = Math.min(c + 2, COLS - 6);
  segs.push({ c0: c, c1: COLS - 1, top: clamp(top, 10, 12) });

  /* --- rasterize solids --- */
  const solid = [];
  for (let r = 0; r < ROWS; r++) solid.push(new Array(COLS).fill(false));
  const topAt = new Array(COLS).fill(-1);
  for (const s of segs) {
    for (let col = Math.max(0, s.c0); col <= Math.min(COLS - 1, s.c1); col++) {
      topAt[col] = s.top;
      for (let r = s.top; r < ROWS; r++) solid[r][col] = true;
    }
  }

  /* --- collectibles, shelves, static --- */
  const shelves = [];
  const notes = [];
  const hazards = [];
  /* valves up to the 1950s, transistors from the 1960s on */
  const kinds = index >= 3
    ? ['resistor', 'capacitor', 'transistor']
    : ['resistor', 'capacitor', 'tube'];
  let kindNo = 0;
  const addNote = (x, y) => notes.push({
    x, y, ph: rnd() * TAU, got: false, kind: kinds[kindNo++ % kinds.length]
  });

  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const w = s.c1 - s.c0 + 1;
    const surf = s.top * TILE;

    /* static first: 2 tiles in from the landing edge, 2 tiles from the take-off edge */
    let hcol = null;
    if (i > 0 && i < segs.length - 1 && w >= 6 && rnd() < 0.7) {
      hcol = s.c0 + 3 + Math.floor(rnd() * (w - 5));
      hazards.push({ x: hcol * TILE + TILE / 2, y: surf - 30, r: 13, ph: rnd() * TAU });
    }

    if (i > 0 && w >= 2) {
      const count = w >= 6 && rnd() > 0.45 ? 2 : 1;
      const used = [];
      for (let k = 0; k < count; k++) {
        let col = s.c0 + 1 + Math.floor(rnd() * Math.max(1, w - 2));
        if (hcol !== null && Math.abs(col - hcol) <= 1) col = clamp(hcol + 2, s.c0 + 1, s.c1 - 1);
        if (used.indexOf(col) !== -1) col = clamp(col + 2, s.c0 + 1, s.c1 - 1);
        used.push(col);
        addNote(col * TILE + TILE / 2, surf - 56);
      }
    }

    if (i > 0 && i < segs.length - 1 && w >= 5 && rnd() < 0.5) {
      /* a shelf hangs one tile above the floor, so it must never cover the
         jump-off: keep two clean tiles before the edge, one after the landing */
      let sw = 2 + Math.floor(rnd() * 2);
      sw = Math.min(sw, w - 3);
      let sc0 = s.c0 + 1 + Math.floor(rnd() * Math.max(1, w - sw - 3));
      sc0 = Math.min(sc0, s.c1 - 2 - sw + 1);
      /* keep the shelf clear of the static */
      if (hcol !== null && hcol >= sc0 - 1 && hcol <= sc0 + sw) {
        sc0 = hcol + 2;
        if (sc0 + sw - 1 > s.c1 - 2) sc0 = hcol - sw - 1;
      }
      const okShelf = sc0 >= s.c0 + 1 && sc0 + sw - 1 <= s.c1 - 2 &&
        (hcol === null || hcol < sc0 - 1 || hcol > sc0 + sw);
      if (okShelf) {
        const row = Math.max(4, s.top - 2);
        shelves.push({ c0: sc0, c1: sc0 + sw - 1, row });
        for (let col = sc0; col <= sc0 + sw - 1; col++) solid[row][col] = true;
        addNote((sc0 + sw / 2) * TILE, row * TILE - 52);
      }
    }
  }

  /* --- notes floating over the gaps --- */
  for (let i = 1; i < segs.length; i++) {
    const a = segs[i - 1];
    const b = segs[i];
    const gap = b.c0 - a.c1 - 1;
    if (gap >= 3) {
      addNote((a.c1 + 1 + gap / 2) * TILE, Math.min(a.top, b.top) * TILE - 46);
    }
  }

  /* --- safety: a part is never inside a solid tile, or it cannot be taken --- */
  for (const n of notes) {
    const col = Math.floor(n.x / TILE);
    let row = Math.floor(n.y / TILE);
    while (row > 0 && solid[row] && solid[row][col]) { row--; n.y -= TILE; }
  }

  /* --- exit antenna --- */
  const last = segs[segs.length - 1];
  const goal = { x: (COLS - 3) * TILE - 26, y: last.top * TILE - 150, w: 52, h: 150 };

  /* --- background silhouette bands --- */
  const farBars = [];
  const midBars = [];
  let bx = -220;
  while (bx < COLS * TILE + 400) {
    const w = 60 + rnd() * 150;
    farBars.push({ x: bx, w, h: 60 + rnd() * 190, win: rnd() < 0.55 });
    bx += w + 18 + rnd() * 90;
  }
  bx = -140;
  while (bx < COLS * TILE + 400) {
    const w = 90 + rnd() * 190;
    midBars.push({ x: bx, w, h: 40 + rnd() * 130 });
    bx += w + 28 + rnd() * 150;
  }
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({ x: rnd() * COLS * TILE, y: rnd() * 340, r: 0.5 + rnd() * 1.5, tw: rnd() * TAU });
  }

  return {
    index, d, COLS, ROWS, solid, topAt, segs, shelves, notes, hazards, goal,
    farBars, midBars, stars,
    widthPx: COLS * TILE,
    heightPx: ROWS * TILE,
    spawn: { x: 2 * TILE + 7, y: BASE * TILE - 32 },
    set: { x: 1.2 * TILE, y: BASE * TILE }
  };
}
