/* ============================================================
   SIGNAL — text, HUD, panels and screens
   Uses the globals from js/game.js and the art from js/art.js
   and js/art-objects.js. The render pass is in js/frame.js.
   ============================================================ */
/* --- text helpers ------------------------------------------- */
function spacedText(str, x, y, gap) {
  let cx = x;
  for (const ch of str) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + gap;
  }
}

function spacedWidth(str, gap) {
  let w = 0;
  for (const ch of str) w += ctx.measureText(ch).width + gap;
  return w - gap;
}

function spacedCenter(str, cx, y, gap) {
  ctx.textAlign = 'left';
  spacedText(str, cx - spacedWidth(str, gap) / 2, y, gap);
  ctx.textAlign = 'center';
}

/* --- radio log ---------------------------------------------- */
function wrapText(str, max) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line) line = w;
    else if ((line + ' ' + w).length <= max) line += ' ' + w;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

const PART_NAME = { resistor: 'RESISTOR', capacitor: 'CAPACITOR', tube: 'VALVE', transistor: 'TRANSISTOR' };

/* a part you picked up tells its piece of the story, without stopping play */
function drawCaption() {
  const c = L.d.c;
  const a = Math.min(1, captionT / 0.6);
  const lines = wrapText(caption.text, 44);
  const w = 344;
  const h = 34 + lines.length * 15;
  const x = 27;
  const y = 96;

  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,6,10,0.74)';
  rr(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = hexA(c.accent, 0.42);
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 7);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = c.accent;
  spacedText(PART_NAME[caption.part] + '  \u00B7  ' + caption.title, x + 12, y + 17, 1);

  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.88);
  lines.forEach((ln, i) => ctx.fillText(ln, x + 12, y + 34 + i * 15));
  ctx.restore();
}

/* the whole broadcast's story, on demand */
function drawLog() {
  const c = L.d.c;
  const p = panel(700, 430, c.accent);

  ctx.textAlign = 'center';
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = c.accent;
  spacedCenter('RADIO LOG', VIEW_W / 2, p.y + 40, 7);

  ctx.font = 'italic 16px Georgia, "Times New Roman", serif';
  ctx.fillStyle = hexA(c.text, 0.75);
  ctx.fillText(L.d.year + '  \u00B7  ' + L.d.station, VIEW_W / 2, p.y + 64);

  let y = p.y + 96;
  for (const e of (L.d.log || [])) {
    ctx.textAlign = 'left';
    ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = c.accent;
    spacedText(PART_NAME[e.part] || '', p.x + 34, y, 2);

    ctx.font = 'italic 15px Georgia, "Times New Roman", serif';
    ctx.fillStyle = hexA(c.text, 0.9);
    ctx.fillText(e.title, p.x + 132, y + 1);

    const lines = wrapText(e.text, 78);
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.text, 0.68);
    lines.forEach((ln, i) => ctx.fillText(ln, p.x + 34, y + 22 + i * 16));
    y += 24 + lines.length * 16 + 14;
  }

  ctx.textAlign = 'center';
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.45);
  spacedCenter('L OR ESC TO CLOSE  \u00B7  PARTS WIDEN THE TUNING BAND', VIEW_W / 2, p.y + 404, 2);
  ctx.restore();
}

/* --- screens ------------------------------------------------ */
function drawTitle() {
  ctx.save();
  ctx.fillStyle = 'rgba(6,4,8,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.font = '700 96px Georgia, "Times New Roman", serif';
  ctx.shadowColor = 'rgba(255,170,80,0.75)';
  ctx.shadowBlur = 46;
  ctx.fillStyle = '#ffe8c0';
  ctx.fillText('SIGNAL', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255,232,192,0.14)';
  ctx.fillRect(VIEW_W / 2 - 150, 206, 300, 1);

  ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(255,217,160,0.88)';
  ctx.fillText('a radio platformer in six broadcasts', VIEW_W / 2, 234);

  const pulse = 0.5 + 0.5 * Math.abs(Math.sin(time * 2));
  ctx.font = '600 17px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = 'rgba(255,232,192,' + (0.35 + pulse * 0.6).toFixed(3) + ')';
  spacedCenter('PRESS  SPACE  TO  TUNE  IN', VIEW_W / 2, 452, 3);

  ctx.font = 'italic 15px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(255,217,160,0.6)';
  ctx.fillText('reach the antenna, then tune the mast to lock three stations', VIEW_W / 2, 480);

  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = 'rgba(255,217,160,0.4)';
  spacedCenter('1925 \u00B7 1940 \u00B7 1955 \u00B7 1969 \u00B7 1977 \u00B7 1985', VIEW_W / 2, 508, 2);

  if (best.total > 0) {
    ctx.font = '600 13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = 'rgba(255,207,135,0.85)';
    spacedCenter('BEST RUN  ' + best.total + '  PARTS', VIEW_W / 2, 424, 2);
  }

  ctx.fillStyle = 'rgba(255,217,160,0.32)';
  spacedCenter('\u2190 \u2192  MOVE     SPACE  JUMP     SPACE AGAIN  TUNE-HOP', VIEW_W / 2, 62, 1);
  ctx.restore();
}

function drawTube(x, y, filled, c) {
  ctx.save();
  rr(ctx, x - 7, y - 12, 14, 22, 7);
  if (filled) {
    ctx.shadowColor = c.accent;
    ctx.shadowBlur = 14;
    ctx.fillStyle = hexA(c.accent, 0.9);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = hexA(c.text, filled ? 0.45 : 0.22);
  ctx.lineWidth = 1;
  rr(ctx, x - 7, y - 12, 14, 22, 7);
  ctx.stroke();
  ctx.strokeStyle = filled ? 'rgba(255,250,235,0.95)' : hexA(c.text, 0.2);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x, y - 8);
  ctx.stroke();
  ctx.restore();
}

/* the radio set on the level: the music comes out of this box */
function drawSet(s, cam, t, c) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (x < -140 || x > VIEW_W + 140) return;

  ctx.save();
  ctx.translate(x, y);

  const halo = ctx.createRadialGradient(0, -20, 2, 0, -20, 74);
  halo.addColorStop(0, hexA(c.note, 0.15));
  halo.addColorStop(1, hexA(c.accent, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -20, 74, 0, TAU);
  ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 27, 6, 0, 0, TAU);
  ctx.fill();

  const w = 46;
  const h = 34;
  const grad = ctx.createLinearGradient(0, -h, 0, 0);
  grad.addColorStop(0, c.body);
  grad.addColorStop(1, c.bodyDark);
  ctx.fillStyle = grad;
  rr(ctx, -w / 2, -h, w, h, 5);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, -w / 2 + 3, -h + 2, w - 6, 3, 2);
  ctx.fill();

  // speaker grille with a cone that moves with the music
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, -w / 2 + 5, -h + 6, 23, 23, 3);
  ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(t * 6.2);
  ctx.strokeStyle = hexA(c.chrome, 0.3 + 0.35 * pulse);
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(-w / 2 + 16, -h + 17, 2.5 + i * 3 + pulse * 2, 0, TAU);
    ctx.stroke();
  }

  // dial window
  ctx.fillStyle = hexA(c.note, 0.85);
  rr(ctx, 5, -h + 8, 14, 9, 2);
  ctx.fill();
  ctx.fillStyle = hexA(c.accent, 0.55);
  ctx.fillRect(7, -h + 12, 10, 1);

  // knobs
  ctx.fillStyle = hexA(c.chrome, 0.8);
  ctx.beginPath();
  ctx.arc(9, -h + 26, 3, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(17, -h + 26, 3, 0, TAU);
  ctx.fill();

  // feet
  ctx.fillStyle = c.bodyDark;
  ctx.fillRect(-w / 2 + 5, -2, 6, 4);
  ctx.fillRect(w / 2 - 11, -2, 6, 4);

  ctx.restore();
}

function drawHud() {
  const c = L.d.c;

  for (let i = 0; i < 3; i++) drawTube(30 + i * 27, 30, i < hearts, c);

  ctx.textAlign = 'left';
  ctx.font = '600 15px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.92);
  spacedText(String(L.d.year), 27, 64, 2);
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.5);
  spacedText(L.d.station, 27, 80, 1.6);

  ctx.textAlign = 'right';
  ctx.font = '600 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = c.hud;
  ctx.fillText(collected + ' / ' + L.notes.length, VIEW_W - 28, 32);
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.5);
  ctx.fillText('PARTS FITTED', VIEW_W - 28, 48);

  if (parts) {
    const third = L.d.year >= 1960 ? 'TRANS ' + parts.transistor : 'VALVE ' + parts.tube;
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.text, 0.36);
    ctx.fillText('R ' + parts.resistor + '  \u00B7  C ' + parts.capacitor + '  \u00B7  ' + third, VIEW_W - 28, 62);

    const rec = decadeBest(L.d.year);
    ctx.fillStyle = hexA(c.text, 0.3);
    ctx.fillText('BEST ' + rec, VIEW_W - 28, 76);
  }

  ctx.fillStyle = hexA(c.text, 0.34);
  ctx.textAlign = 'right';
  ctx.fillText('L  RADIO LOG', VIEW_W - 28, VIEW_H - 52);

  // progress dial
  const w = 280;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 30;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, x, y, w, 6, 3);
  ctx.fill();
  const prog = clamp((player ? player.x : 0) / L.widthPx, 0, 1);
  ctx.fillStyle = c.hud;
  rr(ctx, x, y, Math.max(5, w * prog), 6, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(x + w * prog, y + 3, 4.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = hexA(c.hud, 0.8);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.4);
  ctx.fillText('BROADCAST ' + (levelIndex + 1) + ' OF ' + DECADES.length, VIEW_W / 2, VIEW_H - 44);

  if (Sound.isMuted()) {
    ctx.textAlign = 'right';
    ctx.fillStyle = hexA(c.text, 0.45);
    ctx.fillText('\u2014 MUTED', VIEW_W - 28, VIEW_H - 26);
  }
}

function panel(w, h, accent) {
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  ctx.fillStyle = 'rgba(8,6,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(20,15,22,0.95)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = hexA(accent, 0.55);
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.strokeStyle = hexA(accent, 0.12);
  ctx.lineWidth = 1;
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 9);
  ctx.stroke();
  return { x: x, y: y };
}

function drawClear() {
  const a = Math.min(1, clearT / 0.3);
  const c = L.d.c;
  ctx.save();
  ctx.globalAlpha = a;
  const p = panel(560, 430, c.accent);

  ctx.textAlign = 'center';
  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = c.accent;
  spacedCenter('STATION LOCKED', VIEW_W / 2, p.y + 40, 5);

  ctx.font = '700 60px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#fff2cd';
  ctx.shadowColor = hexA(c.accent, 0.5);
  ctx.shadowBlur = 26;
  ctx.fillText(String(L.d.year), VIEW_W / 2, p.y + 104);
  ctx.shadowBlur = 0;

  ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
  ctx.fillStyle = hexA(c.text, 0.85);
  ctx.fillText(L.d.station, VIEW_W / 2, p.y + 136);

  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, 0.6);
  ctx.fillText(L.d.tag, VIEW_W / 2, p.y + 158);

  ctx.fillStyle = hexA(c.accent, 0.75);
  ctx.fillRect(VIEW_W / 2 - 90, p.y + 174, 180, 1);

  ctx.font = '600 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = c.hud;
  ctx.fillText(
    collected + ' / ' + L.notes.length + ' PARTS FITTED' +
    (collected === L.notes.length ? '  \u00B7  PERFECT' : ''),
    VIEW_W / 2, p.y + 198
  );

  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  if (newDecadeBest) {
    ctx.fillStyle = c.accent;
    spacedCenter('NEW BEST FOR THIS DECADE', VIEW_W / 2, p.y + 220, 2);
  } else {
    ctx.fillStyle = hexA(c.text, 0.5);
    spacedCenter('BEST HERE  ' + decadeBest(L.d.year) + ' PARTS', VIEW_W / 2, p.y + 220, 2);
  }

  /* the history card: three pieces of the story for this decade */
  ctx.textAlign = 'left';
  (L.d.log || []).forEach((e, i) => {
    const y = p.y + 246 + i * 22;
    ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.accent, 0.85);
    ctx.fillText(String(i + 1).padStart(2, '0'), p.x + 34, y);
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.text, 0.78);
    ctx.fillText(e.short, p.x + 58, y);
  });

  ctx.textAlign = 'center';
  ctx.font = 'italic 13px Georgia, "Times New Roman", serif';
  ctx.fillStyle = hexA(c.text, 0.62);
  ctx.fillText(L.d.ad, VIEW_W / 2, p.y + 324);

  const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.2));
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, pulse * 0.9);
  spacedCenter('PRESS SPACE  \u00B7  L  RADIO LOG', VIEW_W / 2, p.y + 386, 2);
  ctx.restore();
}

function drawWin() {
  const a = Math.min(1, clearT / 0.4);
  ctx.save();
  ctx.globalAlpha = a;
  const p = panel(560, 320, '#ffd79a');

  ctx.textAlign = 'center';
  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#ffcf87';
  spacedCenter('END OF TRANSMISSION', VIEW_W / 2, p.y + 56, 5);

  ctx.font = '700 46px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#fff2cd';
  ctx.shadowColor = 'rgba(255,180,90,0.55)';
  ctx.shadowBlur = 30;
  ctx.fillText('You stayed tuned.', VIEW_W / 2, p.y + 118);
  ctx.shadowBlur = 0;

  ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(255,217,160,0.8)';
  ctx.fillText('Six decades and sixty years of airtime.', VIEW_W / 2, p.y + 152);

  ctx.fillRect(VIEW_W / 2 - 110, p.y + 176, 220, 1);

  ctx.font = '600 26px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#ffd79a';
  ctx.fillText(totalSignals + ' radio parts fitted', VIEW_W / 2, p.y + 220);

  ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
  if (newTotalBest) {
    ctx.fillStyle = '#ffe8c0';
    spacedCenter('NEW BEST RUN  \u00B7  ' + best.total + ' PARTS', VIEW_W / 2, p.y + 246, 2);
  } else {
    ctx.fillStyle = 'rgba(255,217,160,0.6)';
    spacedCenter('BEST RUN  ' + best.total + ' PARTS', VIEW_W / 2, p.y + 246, 2);
  }

  const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.2));
  ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = 'rgba(255,232,192,' + (pulse * 0.9).toFixed(3) + ')';
  spacedCenter('PRESS SPACE TO PLAY AGAIN', VIEW_W / 2, p.y + 276, 3);
  ctx.restore();
}

function drawToast() {
  const a = Math.min(1, toastT / 0.35);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = '600 16px ui-monospace, Menlo, Consolas, monospace';
  const w = ctx.measureText(toast).width + 48;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 108;
  ctx.fillStyle = 'rgba(8,6,10,0.75)';
  rr(ctx, x, y - 24, w, 38, 8);
  ctx.fill();
  ctx.strokeStyle = hexA(L ? L.d.c.accent : '#ffcf87', 0.5);
  ctx.lineWidth = 1.5;
  rr(ctx, x, y - 24, w, 38, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffe8c0';
  ctx.fillText(toast, VIEW_W / 2, y + 2);
  ctx.restore();
}

function drawDial() {
  const c = L.d.c;
  const T = tuning;
  const w = 452;
  const h = 120;
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H - 216;
  const cx = x + w / 2;
  const sx0 = x + 32;
  const span = w - 64;
  const sy = y + 64;
  const S = span / 2 - 6;

  ctx.save();
  ctx.fillStyle = 'rgba(10,8,12,0.88)';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = hexA(c.accent, 0.5);
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.strokeStyle = hexA(c.accent, 0.13);
  ctx.lineWidth = 1;
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 8);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = c.accent;
  ctx.fillText('MAST TUNING', x + 20, y + 27);

  ctx.textAlign = 'right';
  ctx.fillStyle = hexA(c.text, 0.75);
  ctx.fillText('STATIONS ' + T.locks + '/3', x + w - 20, y + 27);

  // scale bed
  ctx.fillStyle = hexA(c.text, 0.1);
  rr(ctx, sx0, sy - 5, span, 10, 5);
  ctx.fill();

  // ticks and frequency marks
  ctx.strokeStyle = hexA(c.text, 0.3);
  ctx.lineWidth = 1;
  for (let i = 0; i <= 20; i++) {
    const px = sx0 + (span * i) / 20;
    const tall = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(px, sy - 9);
    ctx.lineTo(px, sy - 9 - (tall ? 7 : 3));
    ctx.stroke();
  }
  ctx.font = '8px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = hexA(c.text, 0.28);
  ['530', '800', '1200', '1600'].forEach((f, i) => {
    ctx.fillText(f, sx0 + (span * (i * 5 + 1)) / 20, sy + 22);
  });

  // station band
  const half = bandHalfNow();
  const bandX = cx + (T.band / 0.85) * S;
  const bandW = Math.max(13, (half / 0.85) * S);
  const glow = T.flash > 0 ? 1 : 0.5 + 0.5 * Math.abs(Math.sin(time * 3));

  ctx.save();
  ctx.shadowColor = c.note;
  ctx.shadowBlur = 16 * glow;
  ctx.fillStyle = hexA(c.note, 0.18 + 0.5 * glow);
  rr(ctx, bandX - bandW, sy - 6, bandW * 2, 12, 3);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = hexA(c.note, 0.95);
  ctx.fillRect(bandX - bandW, sy - 6, bandW * 2, 1.5);
  ctx.fillRect(bandX - bandW, sy + 4.5, bandW * 2, 1.5);

  // needle
  const nx = cx + (T.needle / 0.85) * S;
  ctx.save();
  ctx.shadowColor = T.err > 0 ? '#ff6b5a' : c.note;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = T.err > 0 ? '#ff8a76' : '#fff4d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, sy - 17);
  ctx.lineTo(nx, sy + 13);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#fff4d8';
  ctx.beginPath();
  ctx.arc(nx, sy, 2.6, 0, TAU);
  ctx.fill();

  // prompt
  const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.6));
  ctx.textAlign = 'center';
  ctx.font = '600 10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = hexA(c.text, pulse * 0.9);
  ctx.fillText('PRESS SPACE TO LOCK A STATION  \u00B7  WALK AWAY TO CANCEL', cx, y + h - 11);
  ctx.restore();
}
