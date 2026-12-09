/* ============================================================
   SIGNAL — render pass and the frame loop
   Loaded last; it starts requestAnimationFrame.
   ============================================================ */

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
  for (const n of sc.notes) if (!n.got) Art.part(ctx, n, view, time, sc.d.c);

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
  if (state === 'play' && captionT > 0 && caption) drawCaption();
  if (toastT > 0 && toast) drawToast();
  if (logOpen) drawLog();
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

  if (state === 'play' && !logOpen) {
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
