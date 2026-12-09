/* ============================================================
   SIGNAL — game loop, physics, input, HUD
   ============================================================ */

(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(2, window.devicePixelRatio || 1);

  Art.init();

  function fit() {
    canvas.width = Math.floor(VIEW_W * DPR);
    canvas.height = Math.floor(VIEW_H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  /* --- tuning ------------------------------------------------- */
  const GRAVITY = 2300;
  const JUMP_V = 800;
  const MAXRUN = 300;
  const ACCEL = 2400;
  const AIR_ACCEL = 1600;
  const FRICTION = 2600;
  const MAXVY = 950;
  const COYOTE = 0.1;

  /* --- state -------------------------------------------------- */
  let state = 'title';
  let levelIndex = 0;
  let L = null;
  let player = null;
  let particles = [];
  const cam = { x: 0, y: 0 };
  let hearts = 3;
  let collected = 0;
  let totalSignals = 0;
  let time = 0;
  let shake = 0;
  let flash = 0;
  let toast = null;
  let toastT = 0;
  let clearT = 0;
  let titleCam = 0;
  let nearGoal = false;
  let tuning = null;

  const titleLevel = makeLevel(0);

  const keys = new Set();
  const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyZ'];
  const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
  const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
  const anyDown = (arr) => arr.some((k) => keys.has(k));

  /* --- level lifecycle ---------------------------------------- */
  function loadLevel(i) {
    L = makeLevel(i);
    levelIndex = i;
    player = {
      x: L.spawn.x, y: L.spawn.y, w: 26, h: 30,
      vx: 0, vy: 0, onGround: false, coyote: 0, jumpBuffer: 0,
      airJumps: 1, facing: 1, squash: 0, invuln: 0,
      lastSafe: { x: L.spawn.x, y: L.spawn.y }, checkT: 0, trailT: 0
    };
    hearts = 3;
    collected = 0;
    particles = [];
    toast = null;
    toastT = 0;
    nearGoal = false;
    tuning = { locks: 0, needle: 0, phase: Math.random() * TAU, band: newBand(), flash: 0, err: 0, missStreak: 0 };
    cam.x = clamp(player.x - VIEW_W / 2, 0, Math.max(0, L.widthPx - VIEW_W));
    cam.y = clamp(player.y - VIEW_H * 0.6, 0, Math.max(0, L.heightPx - VIEW_H));
    Sound.startMusic(i);
    Sound.setProximity(1);
    Sound.announce(L.d.id, 0.82 + i * 0.04);
  }

  function startRun() {
    state = 'play';
    clearT = 0;
    totalSignals = 0;
    loadLevel(0);
  }

  function nextLevel() {
    if (levelIndex >= DECADES.length - 1) {
      state = 'win';
      clearT = 0;
      Sound.stopMusic();
      Sound.sfx('win');
      return;
    }
    loadLevel(levelIndex + 1);
    state = 'play';
    clearT = 0;
  }

  /* --- input -------------------------------------------------- */
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'KeyW', 'KeyA', 'KeyS', 'KeyD'].indexOf(e.code) !== -1) e.preventDefault();
    Sound.unlock();
    if (e.repeat) return;
    keys.add(e.code);

    if (e.code === 'KeyM') { Sound.toggleMute(); return; }
    if (e.code === 'KeyV') {
      toast = Sound.toggleVoice() ? 'ANNOUNCER ON' : 'ANNOUNCER OFF';
      toastT = 1.2;
      return;
    }

    if (state === 'title') {
      if (JUMP_KEYS.indexOf(e.code) !== -1 || e.code === 'Enter') startRun();
      return;
    }
    if (state === 'play') {
      if (JUMP_KEYS.indexOf(e.code) !== -1 && player) {
        if (nearGoal) tryLock();
        else player.jumpBuffer = 0.14;
      }
      if (e.code === 'KeyR') loadLevel(levelIndex);
      return;
    }
    if (state === 'clear') {
      if ((JUMP_KEYS.indexOf(e.code) !== -1 || e.code === 'Enter') && clearT > 0.45) nextLevel();
      return;
    }
    if (state === 'win') {
      if ((JUMP_KEYS.indexOf(e.code) !== -1 || e.code === 'Enter') && clearT > 0.6) {
        state = 'title';
        clearT = 0;
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (JUMP_KEYS.indexOf(e.code) !== -1 && state === 'play' && player && player.vy < -170) {
      player.vy = -170;
    }
  });

  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', () => {
    Sound.unlock();
    if (state === 'title') startRun();
  });

  /* --- particles ---------------------------------------------- */
  function dust(x, y, n) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x, y: y - 2, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 50,
        life: 0.3 + Math.random() * 0.3, max: 0.6, size: 3 + Math.random() * 4,
        color: '#ffffff', kind: 'dust', grav: 140
      });
    }
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = Math.random() * speed;
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
        life: 0.35 + Math.random() * 0.55, max: 0.9, size: 2 + Math.random() * 3,
        color, kind: 'spark', grav: 420
      });
    }
  }

  /* --- collision ---------------------------------------------- */
  function solidAt(row, col) {
    if (row < 0 || row >= L.ROWS || col < 0 || col >= L.COLS) return false;
    return L.solid[row][col];
  }

  function collideX(p) {
    const rowTop = Math.floor((p.y + 1) / TILE);
    const rowBot = Math.floor((p.y + p.h - 1) / TILE);
    if (p.vx > 0) {
      const col = Math.floor((p.x + p.w - 0.01) / TILE);
      for (let r = rowTop; r <= rowBot; r++) {
        if (solidAt(r, col)) { p.x = col * TILE - p.w - 0.01; p.vx = 0; break; }
      }
    } else if (p.vx < 0) {
      const col = Math.floor(p.x / TILE);
      for (let r = rowTop; r <= rowBot; r++) {
        if (solidAt(r, col)) { p.x = (col + 1) * TILE + 0.01; p.vx = 0; break; }
      }
    }
  }

  function collideY(p) {
    const colL = Math.floor((p.x + 1) / TILE);
    const colR = Math.floor((p.x + p.w - 1) / TILE);
    if (p.vy > 0) {
      const row = Math.floor((p.y + p.h) / TILE);
      for (let c = colL; c <= colR; c++) {
        if (solidAt(row, c)) {
          p.y = row * TILE - p.h - 0.01;
          if (p.vy > 250) {
            p.squash = Math.min(0.55, p.vy / 1400);
            dust(p.x + p.w / 2, p.y + p.h, 5);
            Sound.sfx('land');
          }
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    } else if (p.vy < 0) {
      const row = Math.floor(p.y / TILE);
      for (let c = colL; c <= colR; c++) {
        if (solidAt(row, c)) { p.y = (row + 1) * TILE + 0.01; p.vy = 0; break; }
      }
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* --- damage ------------------------------------------------- */
  function respawn() {
    const p = player;
    p.x = p.lastSafe.x;
    p.y = p.lastSafe.y - 4;
    p.vx = 0;
    p.vy = 0;
    p.invuln = 1.6;
    shake = Math.max(shake, 6);
    cam.x = clamp(p.x - VIEW_W / 2, 0, Math.max(0, L.widthPx - VIEW_W));
  }

  function hurt() {
    hearts--;
    flash = 0.45;
    shake = 10;
    player.invuln = 1.3;
    player.vy = -320;
    player.vx = -player.facing * 250;
    burst(player.x + player.w / 2, player.y + player.h / 2, L.d.c.hazard, 16, 200);
    Sound.sfx('hurt');
    if (hearts <= 0) {
      hearts = 3;
      toast = 'SIGNAL LOST';
      toastT = 1.6;
      respawn();
    }
  }

  // a fall costs time, not signal integrity — keeps the flow forgiving
  function fallOut() {
    flash = 0.22;
    shake = 8;
    Sound.sfx('hurt');
    respawn();
  }

  /* --- mast tuning -------------------------------------------- */
  function newBand() {
    return (Math.random() * 2 - 1) * 0.56;
  }

  // more signals collected = a wider station band = easier to lock
  function bandHalfNow() {
    const total = L && L.notes.length ? L.notes.length : 1;
    return 0.16 + 0.17 * clamp(collected / total, 0, 1);
  }

  function tryLock() {
    if (state !== 'play' || !tuning) return;
    const half = bandHalfNow();
    const off = Math.abs(tuning.needle - tuning.band);

    if (off <= half) {
      tuning.locks++;
      tuning.missStreak = 0;
      tuning.flash = 0.35;
      tuning.err = 0;
      shake = Math.max(shake, 5);
      burst(player.x + player.w / 2, player.y - 4, L.d.c.note, 16, 170);
      Sound.sfx('lock');
      if (tuning.locks >= 3) {
        completeLevel();
      } else {
        tuning.band = newBand();
        tuning.phase += 0.9;
      }
    } else {
      tuning.missStreak++;
      tuning.err = 0.4;
      tuning.band = newBand();
      shake = Math.max(shake, 6);
      Sound.sfx('miss');
      toast = 'STATIC \u2014 MISSED THE STATION';
      toastT = 1.1;
    }
  }

  function completeLevel() {
    state = 'clear';
    clearT = 0;
    totalSignals += collected;
    burst(L.goal.x + L.goal.w / 2, L.goal.y + 18, L.d.c.accent, 34, 240);
    Sound.sfx('clear');
    Sound.announce(L.d.ad, 1.06);
  }

  /* --- physics ------------------------------------------------ */
  function physics(dt) {
    if (state !== 'play' || !player) return;
    const p = player;

    const left = anyDown(LEFT_KEYS);
    const right = anyDown(RIGHT_KEYS);
    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    const accel = p.onGround ? ACCEL : AIR_ACCEL;

    if (dir !== 0) {
      p.vx += dir * accel * dt;
      p.facing = dir;
      if (Math.abs(p.vx) > MAXRUN) p.vx = MAXRUN * Math.sign(p.vx);
    } else if (p.onGround) {
      const f = FRICTION * dt;
      if (Math.abs(p.vx) <= f) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * f;
    } else {
      p.vx *= 1 - 0.9 * dt;
    }

    // standing at the mast? then SPACE tunes instead of jumping
    const mast = L.goal;
    nearGoal = p.onGround &&
      p.x + p.w > mast.x - 26 && p.x < mast.x + mast.w + 26 &&
      p.y + p.h > mast.y + mast.h - 36;

    // jumping
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - dt);
    if (p.onGround) p.airJumps = 1;

    if (p.jumpBuffer > 0 && !nearGoal) {
      if (p.onGround || p.coyote > 0) {
        p.vy = -JUMP_V;
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuffer = 0;
        p.squash = -0.4;
        dust(p.x + p.w / 2, p.y + p.h, 6);
        Sound.sfx('jump');
      } else if (p.airJumps > 0) {
        p.airJumps--;
        p.vy = -JUMP_V * 0.92;
        p.jumpBuffer = 0;
        p.squash = -0.34;
        burst(p.x + p.w / 2, p.y + p.h - 6, L.d.c.note, 10, 130);
        Sound.sfx('hop');
      }
    }

    p.vy = Math.min(p.vy + GRAVITY * dt, MAXVY);
    p.squash = lerp(p.squash, 0, Math.min(1, dt * 9));
    if (p.invuln > 0) p.invuln -= dt;

    // horizontal move
    p.x += p.vx * dt;
    collideX(p);

    // vertical move
    p.onGround = false;
    p.y += p.vy * dt;
    collideY(p);

    // running dust
    p.trailT -= dt;
    if (p.onGround && Math.abs(p.vx) > 210 && p.trailT <= 0) {
      p.trailT = 0.07;
      dust(p.x + p.w / 2 - p.facing * 8, p.y + p.h, 1);
    }

    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    // signals
    for (const n of L.notes) {
      if (n.got) continue;
      const dx = n.x - pcx;
      const dy = n.y - pcy;
      if (dx * dx + dy * dy < 900) {
        n.got = true;
        collected++;
        burst(n.x, n.y, L.d.c.note, 14, 190);
        Sound.sfx('note');
      }
    }

    // static
    for (const h of L.hazards) {
      const hy = h.y + Math.sin(time * 3 + h.ph) * 5;
      if (p.invuln <= 0 && Math.abs(h.x - pcx) < h.r + 11 && Math.abs(hy - pcy) < h.r + 15) {
        hurt();
        break;
      }
    }

    // the void
    if (p.y > L.heightPx + 120) fallOut();

    // checkpoint
    p.checkT -= dt;
    if (p.onGround && p.checkT <= 0) {
      p.checkT = 0.3;
      p.lastSafe.x = p.x;
      p.lastSafe.y = p.y;
    }

  }

  /* --- effects / camera --------------------------------------- */
  function updateFx(dt) {
    shake = Math.max(0, shake - dt * 34);
    flash = Math.max(0, flash - dt * 2.4);
    toastT = Math.max(0, toastT - dt);
    if (state === 'clear' || state === 'win') clearT += dt;
    if (tuning) {
      // decade speed grows only a little: late broadcasts must stay lockable by hand
      const speed = 1 + levelIndex * 0.03;
      tuning.phase += dt * speed;
      tuning.needle = Math.sin(tuning.phase) * 0.85;
      tuning.flash = Math.max(0, tuning.flash - dt * 2.6);
      tuning.err = Math.max(0, tuning.err - dt * 2.6);
    }
    if (state === 'title') titleCam = (Math.sin(time * 0.07) * 0.5 + 0.5) * (titleLevel.widthPx - VIEW_W);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      p.vx *= 1 - 1.6 * dt;
    }

    if (state === 'play' && player) {
      const tx = clamp(player.x + player.w / 2 + player.facing * 80 - VIEW_W / 2, 0, Math.max(0, L.widthPx - VIEW_W));
      const ty = clamp(player.y + player.h / 2 - VIEW_H * 0.6, 0, Math.max(0, L.heightPx - VIEW_H));
      cam.x = lerp(cam.x, tx, 1 - Math.pow(0.0008, dt));
      cam.y = lerp(cam.y, ty, 1 - Math.pow(0.004, dt));
    }
  }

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
    ctx.fillText('SIGNALS', VIEW_W - 28, 48);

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
    return { x, y };
  }

  function drawClear() {
    const a = Math.min(1, clearT / 0.3);
    const c = L.d.c;
    ctx.save();
    ctx.globalAlpha = a;
    const p = panel(540, 384, c.accent);

    ctx.textAlign = 'center';
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = c.accent;
    spacedCenter('STATION LOCKED', VIEW_W / 2, p.y + 58, 5);

    ctx.font = '700 68px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#fff2cd';
    ctx.shadowColor = hexA(c.accent, 0.5);
    ctx.shadowBlur = 26;
    ctx.fillText(String(L.d.year), VIEW_W / 2, p.y + 138);
    ctx.shadowBlur = 0;

    ctx.font = 'italic 19px Georgia, "Times New Roman", serif';
    ctx.fillStyle = hexA(c.text, 0.85);
    ctx.fillText(L.d.station, VIEW_W / 2, p.y + 176);

    ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.text, 0.6);
    ctx.fillText(L.d.tag, VIEW_W / 2, p.y + 204);

    ctx.fillStyle = hexA(c.accent, 0.75);
    ctx.fillRect(VIEW_W / 2 - 90, p.y + 226, 180, 1);

    ctx.font = '600 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = c.hud;
    ctx.fillText('3 / 3 STATIONS LOCKED', VIEW_W / 2, p.y + 256);

    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.text, 0.62);
    ctx.fillText(
      collected + ' / ' + L.notes.length + ' SIGNALS' +
      (collected === L.notes.length ? '  \u00B7  PERFECT BROADCAST' : ''),
      VIEW_W / 2, p.y + 282
    );

    ctx.font = 'italic 14px Georgia, "Times New Roman", serif';
    ctx.fillStyle = hexA(c.text, 0.7);
    ctx.fillText(L.d.ad, VIEW_W / 2, p.y + 306);

    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.2));
    ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = hexA(c.text, pulse * 0.9);
    spacedCenter('PRESS SPACE', VIEW_W / 2, p.y + 348, 3);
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
    ctx.fillText(totalSignals + ' signals collected', VIEW_W / 2, p.y + 220);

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

  /* --- render ------------------------------------------------- */
  function render() {
    const sc = (state === 'title' || !L) ? titleLevel : L;
    let camX = cam.x;
    let camY = cam.y;
    if (state === 'title') {
      camX = titleCam;
      camY = 80 - 8 * Math.sin(time * 0.5);
    }

    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;
    const view = { x: camX, y: camY };

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.translate(sx, sy);

    Art.bg(ctx, sc, view, time);
    Art.ground(ctx, sc, view, time);
    for (const sh of sc.shelves) Art.shelf(ctx, sh, view, sc.d.c);
    if (sc.set) drawSet(sc.set, view, time, sc.d.c);
    Art.goal(ctx, sc, view, time, state !== 'title' && (nearGoal || state === 'clear'), sc.d.c);
    for (const h of sc.hazards) Art.hazard(ctx, h, view, time, sc.d.c);
    for (const n of sc.notes) if (!n.got) Art.note(ctx, n, view, time, sc.d.c);

    if (state === 'title') {
      const hero = {
        x: camX + VIEW_W / 2 - 13,
        y: 330 + Math.sin(time * 1.7) * 4,
        w: 26, h: 30, facing: 1, squash: Math.sin(time * 1.7) * 0.05, scale: 1.3
      };
      Art.radio(ctx, hero, view, time, sc.d);
    } else if (player) {
      Art.particles(ctx, particles, view);
      const hidden = player.invuln > 0 && Math.floor(time * 18) % 2 === 0;
      if (!hidden) Art.radio(ctx, player, view, time, L.d);
    }

    ctx.restore();

    Art.post(ctx, time);

    if (flash > 0.01) {
      ctx.fillStyle = hexA('#ff5a4a', Math.min(0.3, flash * 0.45));
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    if (state === 'title') {
      drawTitle();
    } else {
      drawHud();
      if (state === 'play' && nearGoal) drawDial();
      if (state === 'clear') drawClear();
      if (state === 'win') drawWin();
    }
    if (toastT > 0 && toast) drawToast();
  }

  /* --- loop --------------------------------------------------- */
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 120;

  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);
    time += dt;

    Sound.tick();

    if (state === 'play' && player && L.set) {
      const dx = player.x + player.w / 2 - L.set.x;
      const dy = player.y + player.h / 2 - L.set.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      Sound.setProximity(1 - (dist - 120) / 900);
    }

    if (state === 'play') {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard++ < 14) {
        physics(STEP);
        acc -= STEP;
      }
    } else {
      acc = 0;
    }

    updateFx(dt);
    render();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
