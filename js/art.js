/* ============================================================
   SIGNAL — procedural art. Everything is drawn with the 2D API;
   the only pre-rendered assets are noise, scanlines and vignette.
   ============================================================ */

let grainPattern = null;
let scanPattern = null;
let vignette = null;

function init() {
  // film grain
  const gc = document.createElement('canvas');
  gc.width = gc.height = 180;
  const gg = gc.getContext('2d');
  const img = gg.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 90 + Math.random() * 140;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  gg.putImageData(img, 0, 0);

  // scanlines
  const sc = document.createElement('canvas');
  sc.width = 1;
  sc.height = 4;
  const sg = sc.getContext('2d');
  sg.fillStyle = 'rgba(0,0,0,0.5)';
  sg.fillRect(0, 2, 1, 1);

  const probe = document.createElement('canvas').getContext('2d');
  grainPattern = probe.createPattern(gc, 'repeat');
  scanPattern = probe.createPattern(sc, 'repeat');

  // vignette
  vignette = document.createElement('canvas');
  vignette.width = VIEW_W;
  vignette.height = VIEW_H;
  const vg = vignette.getContext('2d');
  const rad = vg.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32,
    VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.72
  );
  rad.addColorStop(0, 'rgba(0,0,0,0)');
  rad.addColorStop(0.7, 'rgba(0,0,0,0.22)');
  rad.addColorStop(1, 'rgba(0,0,0,0.62)');
  vg.fillStyle = rad;
  vg.fillRect(0, 0, VIEW_W, VIEW_H);
}

/* ---------------------------------------------------------- */
function bg(ctx, L, cam, t) {
  const d = L.d;
  const c = d.c;

  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, c.skyTop);
  sky.addColorStop(1, c.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const horizon = 336 - cam.y * 0.1;

  // --- stars (space / synthwave only)
  if (d.motif === 'space' || d.motif === 'grid') {
    for (const s of L.stars) {
      const x = s.x - cam.x * 0.1;
      if (x < -4 || x > VIEW_W + 4) continue;
      const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.6 + s.tw));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, s.y - cam.y * 0.06, s.r, 0, TAU);
      ctx.fill();
    }
  }

  // --- sun / moon
  const sx = 712 - cam.x * 0.035;
  const sy = 156 - cam.y * 0.08;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 280);
  halo.addColorStop(0, hexA(c.sun, 0.45));
  halo.addColorStop(0.3, hexA(c.sun, 0.12));
  halo.addColorStop(1, hexA(c.sun, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // haze band above the horizon
  const haze = ctx.createLinearGradient(0, horizon - 150, 0, horizon + 60);
  haze.addColorStop(0, hexA(c.skyBot, 0));
  haze.addColorStop(0.6, hexA(c.sun, 0.1));
  haze.addColorStop(1, hexA(c.skyBot, 0));
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - 150, VIEW_W, 210);

  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, 46, 0, TAU);
  ctx.clip();
  ctx.fillStyle = hexA(c.sun, 0.8);
  ctx.fillRect(sx - 52, sy - 52, 104, 104);
  if (d.motif === 'grid') {
    // striped synthwave sun
    ctx.fillStyle = hexA(c.skyBot, 0.85);
    for (let i = 0; i < 7; i++) {
      const y = sy - 6 + i * 9;
      ctx.fillRect(sx - 60, y, 120, 2 + i * 1.4);
    }
  }
  ctx.restore();

  // --- far silhouette (hazed into the horizon)
  const farGrad = ctx.createLinearGradient(0, horizon - 320, 0, horizon + 70);
  farGrad.addColorStop(0, hexA(c.far, 0.96));
  farGrad.addColorStop(1, hexA(c.skyBot, 0.6));
  ctx.fillStyle = farGrad;
  for (const b of L.farBars) {
    const x = b.x - cam.x * 0.2;
    if (x + b.w < -30 || x > VIEW_W + 30) continue;
    const top = horizon - b.h;
    ctx.fillRect(x, top, b.w, VIEW_H - top + 40);
    if (b.win) {
      ctx.fillStyle = hexA(c.midWin, 0.11);
      for (let wy = top + 16; wy < horizon - 10; wy += 22) {
        for (let wx = x + 10; wx < x + b.w - 12; wx += 18) {
          if ((Math.round(wx) + Math.round(wy)) % 3 === 0) ctx.fillRect(wx, wy, 4, 6);
        }
      }
      ctx.fillStyle = farGrad;
    }
  }

  // --- mid silhouette with a lit cornice
  const midGrad = ctx.createLinearGradient(0, horizon - 210, 0, horizon + 130);
  midGrad.addColorStop(0, hexA(c.mid, 0.99));
  midGrad.addColorStop(1, hexA(c.far, 0.9));
  for (const b of L.midBars) {
    const x = b.x - cam.x * 0.42;
    if (x + b.w < -40 || x > VIEW_W + 40) continue;
    const top = horizon + 54 - b.h;
    ctx.fillStyle = midGrad;
    ctx.fillRect(x, top, b.w, VIEW_H - top);
    ctx.fillStyle = hexA(c.midWin, 0.2);
    ctx.fillRect(x, top, b.w, 2);
    ctx.fillStyle = hexA(c.midWin, 0.13);
    for (let wy = top + 16; wy < horizon + 44; wy += 26) {
      ctx.fillRect(x + 12, wy, b.w - 24, 2.5);
    }
    ctx.fillStyle = hexA(c.midWin, 0.07);
    ctx.fillRect(x + 12, top + 4, 2, horizon + 40 - top);
  }

  // --- per-decade flourish
  const extra = MOTIF[d.motif];
  if (extra) extra(ctx, L, cam, t, c, horizon);
}

/* ---------------------------------------------------------- */
const MOTIF = {
  deco(ctx, L, cam, t, c) {
    const off = -((cam.x * 0.3) % 340);
    const topY = 196 - cam.y * 0.06;
    for (let i = -1; i < 4; i++) {
      const x = off + i * 340;
      // solid arch bay
      ctx.beginPath();
      ctx.moveTo(x, VIEW_H);
      ctx.lineTo(x, topY + 132);
      ctx.quadraticCurveTo(x + 130, topY - 18, x + 260, topY + 132);
      ctx.lineTo(x + 260, VIEW_H);
      ctx.closePath();
      ctx.fillStyle = hexA(c.far, 0.72);
      ctx.fill();

      // glowing inner arch
      ctx.beginPath();
      ctx.moveTo(x + 24, VIEW_H);
      ctx.lineTo(x + 24, topY + 142);
      ctx.quadraticCurveTo(x + 130, topY + 4, x + 236, topY + 142);
      ctx.lineTo(x + 236, VIEW_H);
      ctx.strokeStyle = hexA(c.accent, 0.16);
      ctx.lineWidth = 2;
      ctx.stroke();

      // keystone and stepped crown
      ctx.fillStyle = hexA(c.accent, 0.14);
      ctx.fillRect(x + 126, topY + 22, 8, 20);
      ctx.fillRect(x + 96, topY + 58, 68, 3);
    }
  },

  searchlight(ctx, L, cam, t, c) {
    // drifting search beams
    const beams = [[210, 0], [790, 2.1]];
    for (const [px, ph] of beams) {
      const gx = px - cam.x * 0.08;
      const ang = -Math.PI / 2 + Math.sin(t * 0.32 + ph) * 0.5;
      const len = 1000;
      const grad = ctx.createLinearGradient(gx, VIEW_H, gx + Math.cos(ang) * len, VIEW_H + Math.sin(ang) * len);
      grad.addColorStop(0, hexA(c.accent, 0.22));
      grad.addColorStop(1, hexA(c.accent, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(gx - 7, VIEW_H);
      ctx.lineTo(gx + Math.cos(ang - 0.055) * len, VIEW_H + Math.sin(ang - 0.055) * len);
      ctx.lineTo(gx + Math.cos(ang + 0.055) * len, VIEW_H + Math.sin(ang + 0.055) * len);
      ctx.lineTo(gx + 7, VIEW_H);
      ctx.closePath();
      ctx.fill();
    }
    // rain
    ctx.strokeStyle = hexA('#dff2df', 0.14);
    ctx.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const seed = i * 137.5;
      const x = ((seed * 7 + t * 190) % (VIEW_W + 120)) - 60 - cam.x * 0.05;
      const y = ((seed * 3.3 + t * 620) % (VIEW_H + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2, y + 16);
      ctx.stroke();
    }
  },

  checker(ctx, L, cam, t, c) {
    const size = 20;
    const bandY = 356 - cam.y * 0.1;
    const off = (cam.x * 0.3) % (size * 2);
    for (let i = -1; i < VIEW_W / size + 2; i++) {
      for (let j = 0; j < 2; j++) {
        if ((i + j) % 2) continue;
        ctx.fillStyle = hexA(c.sun, 0.1);
        ctx.fillRect(i * size - off, bandY + j * size, size, size);
      }
    }
    // diner counter lights
    const goff = -((cam.x * 0.34) % 200);
    for (let i = -1; i < 6; i++) {
      const x = goff + i * 200;
      const g = ctx.createRadialGradient(x, 290 - cam.y * 0.08, 2, x, 290 - cam.y * 0.08, 90);
      g.addColorStop(0, hexA(c.accent, 0.28));
      g.addColorStop(1, hexA(c.accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 90, 200 - cam.y * 0.08, 180, 180);
    }
  },

  space(ctx, L, cam, t, c) {
    // ringed planet
    const px = 690 - cam.x * 0.06;
    const py = 148 - cam.y * 0.08;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.32);
    ctx.strokeStyle = hexA(c.midWin, 0.22);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 120, 26, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    const pl = ctx.createRadialGradient(px - 20, py - 20, 6, px, py, 60);
    pl.addColorStop(0, hexA(c.sun, 0.5));
    pl.addColorStop(1, hexA(c.far, 0.9));
    ctx.fillStyle = pl;
    ctx.beginPath();
    ctx.arc(px, py, 54, 0, TAU);
    ctx.fill();
    ctx.fillStyle = hexA(c.midWin, 0.1);
    ctx.beginPath();
    ctx.arc(px - 16, py + 12, 12, 0, TAU);
    ctx.arc(px + 18, py - 14, 8, 0, TAU);
    ctx.fill();
  },

  lava(ctx, L, cam, t, c) {
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 260 + t * (9 + i * 3) - cam.x * 0.3) % (VIEW_W + 420) + VIEW_W + 420) % (VIEW_W + 420) - 210;
      const by = 300 + Math.sin(t * 0.6 + i * 1.7) * 46 - cam.y * 0.12;
      const r = 46 + i * 13;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      g.addColorStop(0, hexA(c.accent, 0.2));
      g.addColorStop(0.55, hexA(c.hazard, 0.1));
      g.addColorStop(1, hexA(c.hazard, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, TAU);
      ctx.fill();
    }
    // disco ball
    const dx = 480 - cam.x * 0.06;
    const dy = 96 - cam.y * 0.05 + Math.sin(t * 0.8) * 4;
    ctx.strokeStyle = hexA(c.accent, 0.25);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(dx, 0);
    ctx.lineTo(dx, dy - 18);
    ctx.stroke();
    ctx.fillStyle = hexA(c.accent, 0.18);
    ctx.beginPath();
    ctx.arc(dx, dy, 20, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = hexA(c.accent, 0.35);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 20, Math.abs(i) * 5 + 2, 0, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = t * 0.9 + i * 0.8;
      ctx.fillStyle = hexA('#ffffff', 0.1 + 0.25 * Math.abs(Math.sin(a * 2)));
      ctx.fillRect(dx + Math.cos(a) * (24 + (i % 3) * 22), dy + Math.sin(a) * (16 + (i % 4) * 12), 3, 3);
    }
  },

  grid(ctx, L, cam, t, c) {
    const hz = 342 - cam.y * 0.08;
    const cx = VIEW_W / 2 - cam.x * 0.12;
    ctx.strokeStyle = hexA(c.accent, 0.12);
    ctx.lineWidth = 1;
    for (let i = -12; i <= 12; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, hz);
      ctx.lineTo(cx + i * 190, VIEW_H);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const p = i / 9;
      const y = hz + (VIEW_H - hz) * p * p;
      ctx.globalAlpha = 0.17 - p * 0.1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = hexA(c.sun, 0.1);
    ctx.fillRect(0, hz - 2, VIEW_W, 3);
  }
};

/* ---------------------------------------------------------- */
function ground(ctx, L, cam, t) {
  const c = L.d.c;
  const col0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const col1 = Math.min(L.COLS - 1, Math.ceil((cam.x + VIEW_W) / TILE) + 1);
  const bottom = L.heightPx - cam.y;
  let minTop = L.heightPx;

  for (let col = col0; col <= col1; col++) {
    const top = L.topAt[col];
    if (top < 0) continue;
    const x = col * TILE - cam.x;
    const y = top * TILE - cam.y;
    if (y < minTop) minTop = y;
    const bg = ctx.createLinearGradient(0, y, 0, bottom);
    bg.addColorStop(0, c.ground);
    bg.addColorStop(0.55, hexA(c.groundDark, 0.55));
    bg.addColorStop(1, c.groundDark);
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, TILE + 0.6, bottom - y);
  }

  // seams and brick texture
  for (let col = col0; col <= col1; col++) {
    const top = L.topAt[col];
    if (top < 0) continue;
    const x = col * TILE - cam.x;
    const y = top * TILE - cam.y;
    ctx.fillStyle = hexA(c.groundLine, 0.5);
    ctx.fillRect(x + TILE - 1, y, 1.4, bottom - y);
    ctx.fillStyle = hexA(c.groundLine, 0.3);
    for (let i = 1; i <= 4; i++) {
      const yy = y + i * 32;
      if (yy > VIEW_H || yy > bottom) break;
      ctx.fillRect(x + ((col + i) % 2 ? 7 : 19), yy, 15, 1.5);
    }
    // inner shadow under the lip, for volume
    ctx.fillStyle = hexA(c.groundDark, 0.4);
    ctx.fillRect(x, y + 7, TILE + 0.6, 9);
    // pebbles
    if ((col * 7) % 5 === 0) {
      ctx.fillStyle = hexA(c.groundTop, 0.16);
      ctx.fillRect(x + 12, y + 44, 4, 3);
    }
  }

  // depth shading
  const dg = ctx.createLinearGradient(0, minTop, 0, VIEW_H);
  dg.addColorStop(0, hexA(c.groundDark, 0));
  dg.addColorStop(1, hexA(c.groundDark, 0.3));
  ctx.fillStyle = dg;
  ctx.fillRect(0, minTop, VIEW_W, VIEW_H - minTop);

  // lit top face
  for (let col = col0; col <= col1; col++) {
    const top = L.topAt[col];
    if (top < 0) continue;
    const x = col * TILE - cam.x;
    const y = top * TILE - cam.y;
    ctx.fillStyle = c.groundTop;
    ctx.fillRect(x, y, TILE + 0.6, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, y, TILE + 0.6, 2);
    ctx.fillStyle = hexA(c.accent, 0.2);
    ctx.fillRect(x, y - 4, TILE + 0.6, 4);
  }
}

