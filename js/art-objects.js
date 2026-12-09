/* ============================================================
   SIGNAL — objects and post: shelves, pickups, hazards, mast,
   the radio, particles and the film finish. Collects every
   drawing function into the Art object used by js/screen.js.
   ============================================================ */

/* ---------------------------------------------------------- */
function shelf(ctx, sh, cam, c) {
  const x = sh.c0 * TILE - cam.x;
  const y = sh.row * TILE - cam.y + 6;
  const w = (sh.c1 - sh.c0 + 1) * TILE;
  const h = TILE - 8;
  if (x > VIEW_W || x + w < 0) return;

  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, c.groundTop);
  g.addColorStop(0.3, c.ground);
  g.addColorStop(1, c.groundDark);
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, x + 4, y + 2, w - 8, 2.5, 1);
  ctx.fill();
  ctx.strokeStyle = hexA(c.accent, 0.3);
  ctx.lineWidth = 1.5;
  rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5);
  ctx.stroke();

  // little brackets
  ctx.fillStyle = hexA(c.groundDark, 0.95);
  ctx.fillRect(x + 8, y + h, 4, 10);
  ctx.fillRect(x + w - 12, y + h, 4, 10);
}

/* ---------------------------------------------------------- */
function note(ctx, n, cam, t, c) {
  const bob = Math.sin(t * 2.6 + n.ph) * 4;
  const x = n.x - cam.x;
  const y = n.y - cam.y + bob;
  if (x < -40 || x > VIEW_W + 40) return;
  const r = 9 + Math.sin(t * 3 + n.ph) * 0.7;

  ctx.save();
  ctx.shadowColor = c.note;
  ctx.shadowBlur = 18;
  ctx.fillStyle = hexA(c.note, 0.92);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(x, y, r * (0.34 + i * 0.3), 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.36, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - r * 0.4, y - r * 0.45, 1.6, 0, TAU);
  ctx.fill();

  // sparkle
  const sp = 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + n.ph));
  ctx.strokeStyle = hexA(c.note, sp * 0.7);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + r + 4, y - 10);
  ctx.lineTo(x + r + 4, y - 3);
  ctx.moveTo(x + r + 0.5, y - 6.5);
  ctx.lineTo(x + r + 7.5, y - 6.5);
  ctx.stroke();
}

/* ---------------------------------------------------------- */
/* a spare part for the set: resistor, capacitor, valve or transistor */
function part(ctx, n, cam, t, c) {
  const bob = Math.sin(t * 2.6 + n.ph) * 4;
  const x = n.x - cam.x;
  const y = n.y - cam.y + bob;
  if (x < -40 || x > VIEW_W + 40) return;
  const kind = n.kind || 'resistor';

  ctx.save();
  ctx.translate(x, y);

  // socket glow, so a part reads as a thing to take
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  halo.addColorStop(0, hexA(c.note, 0.22));
  halo.addColorStop(1, hexA(c.note, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, TAU);
  ctx.fill();

  ctx.shadowColor = c.note;
  ctx.shadowBlur = 12;

  if (kind === 'resistor') {
    // wire legs
    ctx.strokeStyle = hexA(c.chrome, 0.85);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-15, 0); ctx.lineTo(-9, 0);
    ctx.moveTo(9, 0); ctx.lineTo(15, 0);
    ctx.stroke();
    // body
    const g = ctx.createLinearGradient(0, -6, 0, 6);
    g.addColorStop(0, '#e7d3a8');
    g.addColorStop(1, '#a98a5c');
    ctx.fillStyle = g;
    rr(ctx, -9, -5.5, 18, 11, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    // colour bands
    ctx.fillStyle = hexA(c.hazard, 0.95);
    ctx.fillRect(-4.5, -5.5, 2.6, 11);
    ctx.fillStyle = hexA(c.accent, 0.95);
    ctx.fillRect(0.5, -5.5, 2.6, 11);
    ctx.fillStyle = hexA(c.hud, 0.95);
    ctx.fillRect(5, -5.5, 2.4, 11);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    rr(ctx, -9, -5.5, 18, 11, 5);
    ctx.stroke();
  } else if (kind === 'capacitor') {
    // two legs
    ctx.strokeStyle = hexA(c.chrome, 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, 6); ctx.lineTo(-4, 13);
    ctx.moveTo(4, 6); ctx.lineTo(4, 13);
    ctx.stroke();
    // can
    const g = ctx.createLinearGradient(-2, 0, 8, 0);
    g.addColorStop(0, '#5f8fa8');
    g.addColorStop(1, '#274b60');
    ctx.fillStyle = g;
    rr(ctx, -7, -10, 14, 17, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
    // silver top and stripe
    ctx.fillStyle = c.chrome;
    rr(ctx, -7, -10, 14, 3.4, 2);
    ctx.fill();
    ctx.fillStyle = hexA(c.accent, 0.9);
    ctx.fillRect(-7, -3.5, 14, 2.6);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    rr(ctx, -7, -10, 14, 17, 3);
    ctx.stroke();
  } else if (kind === 'tube') {
    // glass envelope with a lit filament
    const g = ctx.createRadialGradient(-2, -5, 1, 0, -3, 13);
    g.addColorStop(0, hexA(c.note, 0.55));
    g.addColorStop(1, hexA(c.accent, 0.14));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -4, 9.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = hexA(c.chrome, 0.65);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // filament
    const lit = 0.55 + 0.45 * Math.sin(t * 5 + n.ph);
    ctx.strokeStyle = hexA('#ffd08a', 0.55 + lit * 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3, 2.5); ctx.lineTo(-3, -6);
    ctx.lineTo(3, -6); ctx.lineTo(3, 2.5);
    ctx.stroke();
    // base with pins
    ctx.fillStyle = hexA(c.bodyDark, 0.98);
    rr(ctx, -6, 4, 12, 6, 2);
    ctx.fill();
    ctx.fillStyle = hexA(c.chrome, 0.5);
    ctx.fillRect(-4, 9, 1.6, 4);
    ctx.fillRect(-0.8, 9, 1.6, 4);
    ctx.fillRect(2.4, 9, 1.6, 4);
  } else {
    // transistor: half-round can, two legs, a gold stripe
    ctx.strokeStyle = hexA(c.chrome, 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5, 4); ctx.lineTo(-5, 13);
    ctx.moveTo(0, 5); ctx.lineTo(0, 13);
    ctx.moveTo(5, 4); ctx.lineTo(5, 13);
    ctx.stroke();
    ctx.fillStyle = '#22202a';
    ctx.beginPath();
    ctx.arc(0, -1, 8.5, Math.PI, 0);
    ctx.lineTo(-8.5, 3);
    ctx.lineTo(8.5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = hexA(c.accent, 0.9);
    ctx.fillRect(-8.5, 1, 17, 2);
    ctx.fillStyle = hexA(c.hud, 0.85);
    ctx.beginPath();
    ctx.arc(-4, -3, 1.3, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -1, 8.5, Math.PI, 0);
    ctx.stroke();
  }

  ctx.restore();
}

/* ---------------------------------------------------------- */
function hazard(ctx, h, cam, t, c) {
  const bob = Math.sin(t * 3 + h.ph) * 5;
  const x = h.x - cam.x;
  const y = h.y - cam.y + bob;
  if (x < -60 || x > VIEW_W + 60) return;

  const pulse = 0.6 + 0.4 * Math.sin(t * 9 + h.ph);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, h.r * 2.4);
  glow.addColorStop(0, hexA(c.hazard, 0.28 * pulse));
  glow.addColorStop(1, hexA(c.hazard, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, h.r * 2.4, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = c.hazard;
  ctx.lineWidth = 2;
  ctx.shadowColor = c.hazard;
  ctx.shadowBlur = 10;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + t * 0.7 + h.ph;
    const wob = Math.sin(t * 11 + i * 2) * 0.18;
    const r1 = h.r * 0.42;
    const r2 = h.r * (0.95 + wob);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a + 0.12) * r2, y + Math.sin(a + 0.12) * r2);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(8,5,8,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, h.r * 0.44, 0, TAU);
  ctx.fill();
}

/* ---------------------------------------------------------- */
function goal(ctx, L, cam, t, ready, c) {
  const g = L.goal;
  const x = g.x - cam.x;
  const y = g.y - cam.y;
  const cx = x + g.w / 2;
  if (x < -160 || x > VIEW_W + 160) return;

  // pulsing rings when armed
  if (ready) {
    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.7 + i / 3) % 1);
      const r = 24 + p * 86;
      ctx.strokeStyle = hexA(c.accent, (1 - p) * 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, y + 10, r, 0, TAU);
      ctx.stroke();
    }
  }

  // lattice tower
  const baseW = 44;
  const topW = 8;
  const h = g.h;
  ctx.strokeStyle = hexA(c.chrome, ready ? 0.75 : 0.5);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(cx - topW, y + 10);
  ctx.moveTo(x + g.w, y + h);
  ctx.lineTo(cx + topW, y + 10);
  ctx.stroke();

  ctx.strokeStyle = hexA(c.chrome, 0.35);
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 7; i++) {
    const p = i / 7;
    const yy = y + 10 + h * p;
    const w = lerp(topW, baseW / 2, p);
    ctx.beginPath();
    ctx.moveTo(cx - w, yy);
    ctx.lineTo(cx + w, yy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - w, yy);
    ctx.lineTo(cx + w, y + 10 + h * (Math.min(1, p + 0.145)));
    ctx.stroke();
  }

  // beacon
  const blink = (Math.sin(t * 4.2) + 1) / 2;
  ctx.save();
  ctx.shadowColor = ready ? c.accent : c.hazard;
  ctx.shadowBlur = ready ? 22 + blink * 16 : 12;
  ctx.fillStyle = ready ? c.accent : hexA(c.hazard, 0.85);
  ctx.beginPath();
  ctx.arc(cx, y + 6, 4.5 + (ready ? blink * 1.6 : 0), 0, TAU);
  ctx.fill();
  ctx.restore();

  // ON AIR plate
  ctx.fillStyle = hexA(c.accent, ready ? 0.9 : 0.18);
  ctx.font = '700 9px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ON AIR', cx, y + h - 16);

  // base
  ctx.fillStyle = hexA(c.groundTop, 0.9);
  rr(ctx, x - 16, y + h - 6, g.w + 32, 12, 4);
  ctx.fill();
}

/* ---------------------------------------------------------- */
function radio(ctx, p, cam, t, d) {
  const c = d.c;
  const cx = p.x + p.w / 2 - cam.x;
  const cy = p.y + p.h - cam.y;
  const sq = p.squash || 0;

  const w = 38;
  const h = 33;

  ctx.save();
  ctx.translate(cx, cy);
  const sc = p.scale || 1;
  if (sc !== 1) ctx.scale(sc, sc);

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 21, 5, 0, 0, TAU);
  ctx.fill();

  // warm backlight so the character separates from the scenery
  const halo = ctx.createRadialGradient(0, -h / 2, 4, 0, -h / 2, 64);
  halo.addColorStop(0, hexA(c.note, 0.17));
  halo.addColorStop(0.5, hexA(c.accent, 0.07));
  halo.addColorStop(1, hexA(c.accent, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -h / 2, 64, 0, TAU);
  ctx.fill();

  ctx.scale(1 + sq * 0.3, 1 - sq * 0.3);

  // antenna
  const wob = Math.sin(t * 5.5) * 3;
  ctx.strokeStyle = hexA(c.chrome, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(11, -h + 2);
  ctx.quadraticCurveTo(17 + wob, -h - 12, 21 + wob, -h - 24);
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = c.note;
  ctx.shadowBlur = 12;
  ctx.fillStyle = c.note;
  ctx.beginPath();
  ctx.arc(21 + wob, -h - 24, 2.6, 0, TAU);
  ctx.fill();
  ctx.restore();

  // body
  const bodyGrad = ctx.createLinearGradient(0, -h, 0, 0);
  bodyGrad.addColorStop(0, c.body);
  bodyGrad.addColorStop(1, c.bodyDark);
  ctx.fillStyle = bodyGrad;
  rr(ctx, -w / 2, -h, w, h, 5);
  ctx.fill();

  // top sheen
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, -w / 2 + 3, -h + 2, w - 6, 4, 2);
  ctx.fill();

  // speaker grille
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  rr(ctx, -w / 2 + 4, -h + 10, 13, 13, 2.5);
  ctx.fill();
  ctx.strokeStyle = hexA(c.chrome, 0.5);
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const gx = -w / 2 + 6 + i * 4;
    ctx.beginPath();
    ctx.moveTo(gx, -h + 12);
    ctx.lineTo(gx, -h + 21);
    ctx.stroke();
  }

  // dial face + eyes
  const fx = w / 2 - 10;
  const fy = -h + 16;
  ctx.fillStyle = hexA(c.note, 0.18);
  rr(ctx, fx - 6.5, fy - 7.5, 13, 12, 2);
  ctx.fill();
  ctx.strokeStyle = hexA(c.chrome, 0.4);
  ctx.lineWidth = 0.8;
  rr(ctx, fx - 6.5, fy - 7.5, 13, 12, 2);
  ctx.stroke();

  const blink = (Math.sin(t * 1.4 + 1) > 0.965) ? 0.12 : 1;
  const ex = p.facing * 1.5;
  ctx.save();
  ctx.shadowColor = c.note;
  ctx.shadowBlur = 8;
  ctx.fillStyle = c.note;
  ctx.beginPath();
  ctx.ellipse(fx - 2.6 + ex, fy - 1.5, 1.7, 2.3 * blink, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(fx + 2.6 + ex, fy - 1.5, 1.7, 2.3 * blink, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // left rim light
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 2.5, -h + 10);
  ctx.lineTo(-w / 2 + 2.5, -7);
  ctx.stroke();

  // chrome base strip
  ctx.fillStyle = hexA(c.chrome, 0.45);
  ctx.fillRect(-w / 2 + 4, -5, w - 8, 2);

  // feet
  ctx.fillStyle = c.bodyDark;
  ctx.fillRect(-w / 2 + 5, -1, 6, 3);
  ctx.fillRect(w / 2 - 11, -1, 6, 3);

  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  rr(ctx, -w / 2, -h, w, h, 5);
  ctx.stroke();

  ctx.restore();
}

/* ---------------------------------------------------------- */
function particleFx(ctx, list, cam) {
  for (const p of list) {
    const a = clamp(p.life / p.max, 0, 1);
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (p.kind === 'spark') {
      ctx.fillStyle = hexA(p.color, a * 0.95);
      ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = hexA(p.color, a * 0.5);
      ctx.beginPath();
      ctx.arc(x, y, p.size * (0.4 + a * 0.9), 0, TAU);
      ctx.fill();
    }
  }
}

/* ---------------------------------------------------------- */
function post(ctx, t) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(-Math.random() * 180, -Math.random() * 180);
  ctx.fillStyle = grainPattern;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillRect(0, 0, VIEW_W + 200, VIEW_H + 200);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = scanPattern;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();

  ctx.drawImage(vignette, 0, 0, VIEW_W, VIEW_H);
}

const Art = { init, bg, ground, shelf, note, part, hazard, goal, radio, particles: particleFx, post };
