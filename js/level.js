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
    motif: 'deco',
    c: {
      skyTop: '#17100e', skyBot: '#6d3f24', sun: '#ffd39a',
      far: '#281710', mid: '#180e0a', midWin: '#ffb96a',
      ground: '#6b3e23', groundDark: '#1f120a', groundTop: '#e2aa6c', groundLine: '#2b170c',
      accent: '#ffc46b', note: '#ffdd95', hazard: '#ff7a4d',
      body: '#a86f3e', bodyDark: '#6a4224', chrome: '#f5dcb2',
      text: '#f7e2bb', hud: '#ffd79a'
    },
    music: { bpm: 92, root: 57, padWave: 'triangle', leadWave: 'triangle',
      scale: [0, 2, 3, 5, 7, 9, 10], cutoff: 2100, swing: 0.14, hats: false,
      leadVol: 0.13, padVol: 0.085, bassVol: 0.19,
      sections: [
        { chords: [[0, 3, 7, 10], [5, 8, 12, 15], [7, 11, 14, 17], [0, 3, 7, 10]],
          melody: [4, -1, 3, 4, -1, 2, -1, -1, 4, -1, 6, 5, -1, 4, 3, -1,
                   6, -1, 5, 4, -1, 3, -1, 2, 0, -1, 2, 3, -1, 2, -1, -1,
                   2, -1, 4, -1, 5, -1, 4, 3, 2, -1, 0, -1, 2, 3, -1, -1,
                   4, -1, 6, -1, 5, 4, -1, 3, 2, -1, 0, -1, -1, -1, -1, -1] },
        { chords: [[5, 8, 12, 15], [0, 3, 7, 10], [3, 7, 10, 14], [7, 11, 14, 17]],
          melody: [5, -1, 6, 5, -1, 3, 4, -1, 5, -1, 7, 6, -1, 5, -1, -1,
                   4, -1, 3, 4, -1, 2, -1, -1, 0, -1, 2, -1, 3, -1, 4, -1,
                   3, -1, 4, 5, -1, 6, -1, 5, 4, -1, 3, -1, 2, -1, 0, -1,
                   2, -1, 3, -1, 4, 3, -1, 2, 0, -1, -1, -1, -1, -1, -1, -1] },
        { level: 0.86, chords: [[8, 12, 15, 19], [3, 7, 10, 14], [5, 8, 12, 15], [0, 3, 7, 10]],
          melody: [4, -1, -1, 6, 4, -1, 2, -1, 4, -1, -1, -1, 2, -1, 0, -1,
                   6, -1, 7, 6, -1, 4, -1, -1, 6, -1, 4, 2, -1, -1, -1, -1,
                   2, -1, 3, 2, -1, 0, -1, -1, 2, -1, 3, -1, 0, -1, 2, -1,
                   0, -1, 2, 4, -1, -1, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1] },
        { chords: [[0, 3, 7, 10], [5, 8, 12, 15], [8, 12, 15, 19], [0, 3, 7, 10]],
          melody: [4, -1, 2, -1, 4, -1, 6, -1, 4, -1, 2, -1, 0, -1, -1, -1,
                   2, -1, 3, -1, 2, -1, 0, -1, 3, -1, 2, -1, 0, -1, -1, -1,
                   4, -1, 6, 4, -1, 2, -1, -1, 4, -1, 6, -1, 4, -1, -1, -1,
                   6, -1, 4, -1, 2, -1, 4, -1, 0, -1, -1, -1, -1, -1, -1, -1] }
      ] }
  },
  {
    year: 1940,
    station: 'THE WAR BROADCAST',
    tag: 'NEWSREEL',
    id: 'Nineteen forty. The War Broadcast.',
    ad: 'News on the hour. The band follows.',
    motif: 'searchlight',
    c: {
      skyTop: '#123038', skyBot: '#568b74', sun: '#f2fbe4',
      far: '#1d3a33', mid: '#20463c', midWin: '#c8f2b8',
      ground: '#38513f', groundDark: '#17251e', groundTop: '#a8d4ae', groundLine: '#22322a',
      accent: '#b6f0b0', note: '#e2ffcc', hazard: '#ffa95e',
      body: '#6b7d55', bodyDark: '#3b4630', chrome: '#e8ecd4',
      text: '#f4fbee', hud: '#c8f7b8'
    },
    music: { bpm: 104, root: 55, padWave: 'triangle', leadWave: 'square',
      scale: [0, 2, 4, 5, 7, 9, 11], cutoff: 1500, swing: 0, hats: false,
      leadVol: 0.085, padVol: 0.09, bassVol: 0.2,
      sections: [
        { chords: [[0, 4, 7], [0, 4, 9], [7, 11, 14], [0, 4, 7]],
          melody: [2, 2, 3, -1, 5, -1, 4, 3, 2, -1, 0, -1, 2, 3, -1, -1,
                   4, -1, 5, 4, -1, 3, 2, -1, 3, -1, 2, 0, -1, -1, -1, -1,
                   2, 2, 3, -1, 5, -1, 4, 3, 2, -1, 0, -1, 2, 3, -1, -1,
                   5, -1, 4, -1, 3, 2, -1, 0, 2, -1, -1, -1, -1, -1, -1, -1] },
        { chords: [[7, 11, 14], [5, 9, 12], [3, 7, 10], [7, 11, 14]],
          melody: [4, -1, 6, 5, -1, 4, -1, 2, 3, -1, 4, -1, 5, 4, -1, -1,
                   6, -1, 7, 6, -1, 5, -1, 4, 3, -1, 2, -1, 0, -1, -1, -1,
                   3, -1, 4, 5, -1, 6, -1, 5, 4, -1, 2, -1, 0, -1, 2, -1,
                   4, -1, 2, 0, -1, 2, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1] },
        { level: 0.86, chords: [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
          melody: [2, -1, 2, 5, -1, 2, -1, -1, 0, -1, 2, -1, 5, -1, -1, -1,
                   3, -1, 5, 3, -1, 5, -1, -1, 3, -1, 5, -1, 7, -1, -1, -1,
                   4, -1, 2, 4, -1, 0, -1, -1, 2, -1, 4, -1, 2, -1, -1, -1,
                   6, -1, 4, 6, -1, 5, -1, -1, 6, -1, 4, -1, 1, -1, -1, -1] },
        { chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]],
          melody: [4, -1, 7, 4, -1, 2, 4, -1, 7, -1, -1, 4, -1, 2, -1, -1,
                   5, -1, 7, 5, -1, 3, -1, -1, 5, -1, 7, -1, 5, -1, -1, -1,
                   6, -1, 4, -1, 6, -1, 5, -1, 6, -1, 4, -1, 4, -1, -1, -1,
                   2, -1, 4, -1, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1, -1, -1] }
      ] }
  },
  {
    year: 1955,
    station: 'THE CHROME KITCHEN',
    tag: 'ROCK & ROLL',
    id: 'Nineteen fifty-five. The Chrome Kitchen.',
    ad: 'Chrome Kitchen. Clean sound, clean lines.',
    motif: 'checker',
    c: {
      skyTop: '#0b3a3d', skyBot: '#7fd6c7', sun: '#fff4d6',
      far: '#2a6b66', mid: '#1b4b47', midWin: '#ffe9a8',
      ground: '#2a7a72', groundDark: '#12383a', groundTop: '#bfeee1', groundLine: '#175452',
      accent: '#ff9e8a', note: '#ffe6a8', hazard: '#ff6f61',
      body: '#f2e7d1', bodyDark: '#b8a68a', chrome: '#8fd8cd',
      text: '#fff6e4', hud: '#ffd9a8'
    },
    music: { bpm: 132, root: 60, padWave: 'sawtooth', leadWave: 'sawtooth',
      scale: [0, 2, 4, 5, 7, 9, 10], cutoff: 2300, swing: 0.08, hats: true,
      leadVol: 0.09, padVol: 0.07, bassVol: 0.21,
      sections: [
        { chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]],
          melody: [4, 4, -1, 5, 4, -1, 2, -1, 3, 3, -1, 4, 3, -1, 0, -1,
                   5, 5, -1, 6, 5, -1, 4, -1, 2, 3, -1, 4, -1, 2, -1, -1,
                   4, 4, -1, 5, 7, -1, 6, -1, 5, -1, 4, 3, 2, -1, 0, -1,
                   2, 3, -1, 4, 5, -1, 4, -1, 0, -1, -1, -1, -1, -1, -1, -1] },
        { chords: [[5, 9, 12], [7, 11, 14], [0, 4, 7], [7, 11, 14]],
          melody: [6, 6, -1, 7, 6, -1, 5, -1, 4, -1, 3, 4, -1, 2, -1, -1,
                   5, 5, -1, 6, 5, -1, 4, -1, 2, 3, -1, 4, 5, -1, 4, -1,
                   2, -1, 4, -1, 5, 4, -1, 2, 3, -1, 4, -1, 5, -1, 7, -1,
                   6, -1, 5, 4, -1, 3, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1] },
        { level: 0.86, chords: [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
          melody: [2, -1, 4, 2, 5, -1, -1, -1, 2, -1, 0, -1, 2, -1, -1, -1,
                   5, -1, 3, 5, -1, 0, -1, -1, 3, -1, 5, -1, 3, -1, -1, -1,
                   4, -1, 2, 4, -1, 7, -1, -1, 4, -1, 2, -1, 0, -1, -1, -1,
                   4, -1, 1, -1, 4, -1, 2, -1, 4, -1, 1, -1, 1, -1, -1, -1] },
        { chords: [[5, 9, 12], [7, 11, 14], [0, 4, 7], [0, 4, 7]],
          melody: [5, -1, 7, 5, -1, 3, -1, -1, 5, -1, 7, -1, 3, -1, -1, -1,
                   4, -1, 1, 4, -1, 2, -1, -1, 4, -1, 1, -1, 1, -1, -1, -1,
                   4, -1, 2, -1, 7, -1, 4, -1, 2, -1, 4, -1, -1, -1, -1, -1,
                   2, -1, 0, -1, 4, -1, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1] }
      ] }
  },
  {
    year: 1969,
    station: 'THE MOON SHOT',
    id: 'Nineteen sixty-nine. Moon Shot Radio.',
    ad: 'Moon Shot. Made for the long distance.',
    tag: 'SPACE AGE',
    motif: 'space',
    c: {
      skyTop: '#06061a', skyBot: '#452a45', sun: '#ffdca8',
      far: '#151030', mid: '#1e1538', midWin: '#ffcf99',
      ground: '#5a4a3a', groundDark: '#241d16', groundTop: '#c8a878', groundLine: '#3a2f22',
      accent: '#ffb15c', note: '#ffd9a0', hazard: '#ff5f7a',
      body: '#e6e2d8', bodyDark: '#9a968c', chrome: '#ffb15c',
      text: '#fdf3e2', hud: '#ffc98a'
    },
    music: { bpm: 108, root: 52, padWave: 'triangle', leadWave: 'sine',
      scale: [0, 2, 3, 5, 7, 9, 10], cutoff: 2000, swing: 0, hats: true,
      leadVol: 0.13, padVol: 0.085, bassVol: 0.19,
      sections: [
        { chords: [[0, 3, 7, 10], [8, 12, 15, 19], [10, 14, 17], [0, 3, 7, 10]],
          melody: [0, -1, -1, 4, -1, -1, 2, -1, 4, -1, 5, -1, -1, -1, -1, -1,
                   4, -1, -1, 2, -1, -1, 0, -1, -1, -1, 3, -1, 2, -1, -1, -1,
                   0, -1, 4, -1, 5, -1, 6, -1, 5, -1, 4, -1, -1, -1, -1, -1,
                   2, -1, 3, -1, 4, -1, -1, -1, 0, -1, -1, -1, -1, -1, -1, -1] },
        { chords: [[10, 14, 17], [8, 12, 15, 19], [5, 9, 12, 16], [0, 3, 7, 10]],
          melody: [5, -1, -1, 6, -1, -1, 5, -1, 4, -1, -1, -1, 2, -1, -1, -1,
                   7, -1, 6, -1, 5, -1, 4, -1, -1, -1, 3, -1, 2, -1, -1, -1,
                   0, -1, 2, -1, 4, -1, 5, -1, -1, -1, 6, -1, 5, -1, 4, -1,
                   2, -1, -1, -1, 0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1] },
        { level: 0.86, chords: [[5, 9, 12, 16], [8, 12, 15, 19], [10, 14, 17], [0, 3, 7, 10]],
          melody: [3, -1, 0, 3, -1, 0, -1, -1, 0, -1, 4, -1, 3, -1, -1, -1,
                   7, -1, 4, 7, -1, 0, -1, -1, 7, -1, 4, -1, 0, -1, -1, -1,
                   6, -1, 3, -1, 1, -1, -1, -1, 3, -1, 6, -1, 3, -1, -1, -1,
                   4, -1, 2, -1, 4, -1, 6, -1, 2, -1, 0, -1, -1, -1, -1, -1] },
        { chords: [[8, 12, 15, 19], [10, 14, 17], [0, 3, 7, 10], [0, 3, 7, 10]],
          melody: [4, -1, 2, 4, -1, 2, -1, -1, 4, -1, 2, -1, 0, -1, -1, -1,
                   6, -1, 3, 6, -1, 1, -1, -1, 6, -1, 3, -1, 1, -1, -1, -1,
                   2, -1, 4, -1, 0, -1, 2, -1, 4, -1, 2, -1, 0, -1, -1, -1,
                   0, -1, 2, -1, 4, -1, 3, -1, 2, -1, 0, -1, -1, -1, -1, -1] }
      ] }
  },
  {
    year: 1977,
    station: 'THE NEON LIFT',
    id: 'Nineteen seventy-seven. The Neon Lift.',
    ad: 'Neon Lift. Low hum, high shine.',
    tag: 'DISCO ERA',
    motif: 'lava',
    c: {
      skyTop: '#1a0a24', skyBot: '#5e1a5e', sun: '#ff9ad5',
      far: '#2a0f34', mid: '#37143f', midWin: '#ffd166',
      ground: '#2b1030', groundDark: '#120614', groundTop: '#b05fc0', groundLine: '#1a0a1e',
      accent: '#ffd166', note: '#ffe9a8', hazard: '#ff5fa8',
      body: '#c9a86b', bodyDark: '#8a6d3c', chrome: '#ffd166',
      text: '#ffeccd', hud: '#ffd166'
    },
    music: { bpm: 118, root: 58, padWave: 'sawtooth', leadWave: 'square',
      scale: [0, 2, 3, 5, 7, 9, 10], cutoff: 2100, swing: 0, hats: true,
      leadVol: 0.075, padVol: 0.065, bassVol: 0.22,
      sections: [
        { chords: [[0, 3, 7, 10], [8, 12, 15, 19], [10, 14, 17, 21], [7, 11, 14, 17]],
          melody: [4, -1, 2, 4, -1, 5, -1, 4, 2, -1, 0, -1, 4, -1, 2, -1,
                   5, 5, -1, 4, -1, 2, 4, -1, 3, -1, 2, 0, -1, 2, -1, -1,
                   4, -1, 5, 6, -1, 5, 4, -1, 2, -1, 4, -1, 5, -1, 7, -1,
                   6, -1, 5, -1, 4, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1, -1] },
        { chords: [[5, 8, 12, 15], [3, 7, 10, 14], [8, 12, 15, 19], [7, 11, 14, 17]],
          melody: [2, -1, 4, -1, 5, -1, 6, -1, 7, -1, 6, -1, 5, -1, 4, -1,
                   3, -1, 4, -1, 5, -1, 4, -1, 2, -1, 0, -1, 2, -1, 4, -1,
                   5, -1, 4, 2, -1, 4, -1, 5, 6, -1, 5, -1, 4, -1, 2, -1,
                   0, -1, 2, -1, 3, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1] },
        { level: 0.86, chords: [[5, 8, 12, 15], [10, 14, 17, 21], [8, 12, 15, 19], [7, 11, 14, 17]],
          melody: [3, -1, 2, 3, -1, 0, -1, -1, 2, -1, 3, -1, 0, -1, -1, -1,
                   5, -1, 3, 5, -1, 6, -1, -1, 5, -1, 3, -1, 1, -1, -1, -1,
                   4, -1, 7, 4, -1, 2, -1, -1, 4, -1, 7, -1, 2, -1, -1, -1,
                   4, -1, 3, -1, 4, -1, 5, -1, 4, -1, 3, -1, 1, -1, -1, -1] },
        { chords: [[0, 3, 7, 10], [8, 12, 15, 19], [10, 14, 17, 21], [0, 3, 7, 10]],
          melody: [4, -1, 2, 4, -1, 6, -1, -1, 4, -1, 2, -1, 0, -1, -1, -1,
                   4, -1, 6, 4, -1, 2, -1, -1, 4, -1, 7, -1, 4, -1, -1, -1,
                   3, -1, 4, 3, -1, 1, -1, -1, 3, -1, 4, -1, 1, -1, -1, -1,
                   2, -1, 0, -1, 2, -1, 4, -1, 0, -1, -1, -1, -1, -1, -1, -1] }
      ] }
  },
  {
    year: 1985,
    station: 'THE CASSETTE BOOM',
    id: 'Nineteen eighty-five. The Cassette Boom.',
    ad: 'Cassette Boom. Tape it once, keep it always.',
    tag: 'SYNTHWAVE',
    motif: 'grid',
    c: {
      skyTop: '#05030f', skyBot: '#3a0a4a', sun: '#ff4fa0',
      far: '#1a0a2a', mid: '#260c3c', midWin: '#22e0ff',
      ground: '#170624', groundDark: '#08020e', groundTop: '#ff4fa0', groundLine: '#22093a',
      accent: '#22e0ff', note: '#7cf7ff', hazard: '#ff2d6f',
      body: '#d8d0e8', bodyDark: '#8f84a8', chrome: '#22e0ff',
      text: '#e9f6ff', hud: '#7cf7ff'
    },
    music: { bpm: 128, root: 57, padWave: 'sawtooth', leadWave: 'square',
      scale: [0, 2, 3, 5, 7, 9, 10], cutoff: 2400, swing: 0, hats: true,
      leadVol: 0.08, padVol: 0.06, bassVol: 0.22,
      sections: [
        { chords: [[0, 3, 7, 10], [8, 12, 15, 19], [5, 8, 12, 15], [7, 11, 14, 17]],
          melody: [4, -1, 2, 4, 6, -1, 4, -1, 2, -1, 4, -1, 5, 4, -1, -1,
                   6, -1, 5, 4, -1, 5, 6, -1, 4, -1, 2, -1, 0, 2, -1, -1,
                   4, -1, 2, 4, 6, -1, 7, -1, 6, -1, 5, 4, -1, 2, -1, -1,
                   5, -1, 6, -1, 7, 6, -1, 4, 2, -1, -1, -1, -1, -1, -1, -1] },
        { chords: [[3, 7, 10, 14], [10, 14, 17, 21], [8, 12, 15, 19], [7, 11, 14, 17]],
          melody: [2, -1, 4, -1, 5, -1, 4, 2, 0, -1, 2, -1, 4, -1, 5, -1,
                   7, -1, 6, 5, -1, 6, -1, 7, 6, -1, 5, -1, 4, -1, 2, -1,
                   4, -1, 5, 6, -1, 7, -1, 6, 5, -1, 4, -1, 2, -1, 0, -1,
                   2, -1, 3, -1, 4, -1, 5, -1, 0, -1, -1, -1, -1, -1, -1, -1] },
        { level: 0.86, chords: [[8, 12, 15, 19], [10, 14, 17, 21], [0, 3, 7, 10], [7, 11, 14, 17]],
          melody: [4, -1, 2, 4, -1, 7, -1, -1, 4, -1, 2, -1, 0, -1, -1, -1,
                   6, -1, 5, 6, -1, 3, -1, -1, 6, -1, 7, -1, 3, -1, -1, -1,
                   4, -1, 2, 4, -1, 0, -1, -1, 4, -1, 6, -1, 2, -1, -1, -1,
                   4, -1, 3, 4, -1, 1, -1, -1, 4, -1, 3, -1, 1, -1, -1, -1] },
        { chords: [[5, 8, 12, 15], [7, 11, 14, 17], [0, 3, 7, 10], [0, 3, 7, 10]],
          melody: [2, -1, 3, 2, -1, 0, -1, -1, 2, -1, 3, -1, 0, -1, -1, -1,
                   1, -1, 4, 1, -1, 3, -1, -1, 1, -1, 4, -1, 3, -1, -1, -1,
                   4, -1, 6, 4, -1, 2, -1, -1, 4, -1, 6, -1, 2, -1, -1, -1,
                   0, -1, 2, -1, 2, -1, 3, -1, 0, -1, -1, -1, -1, -1, -1, -1] }
      ] }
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
  const addNote = (x, y) => notes.push({ x, y, ph: rnd() * TAU, got: false });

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
