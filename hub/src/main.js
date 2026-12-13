// Hub controller: honest server/QR status + smooth 60fps spring-damped 3D tilt on game props.
const hint = document.getElementById('server-hint');
if (hint) {
  hint.textContent =
    location.protocol === 'http:' || location.protocol === 'https:'
      ? 'Server aktif. Pemain Kartu 24 bisa scan QR dari HP.'
      : 'File lokal tanpa server. Buzzer HP lewat QR butuh server laptop (npm start).';
}

const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia?.('(pointer: fine)').matches;

if (!reduceMotion && finePointer) {
  const states = [...document.querySelectorAll('.game-card')].map((card) => ({
    card,
    tx: 0,
    ty: 0,
    cx: 0,
    cy: 0,
    active: false,
  }));

  let rafId = 0;
  let lastT = performance.now();

  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const k = 1 - Math.exp(-12 * dt);
    let keepRunning = false;

    for (const s of states) {
      s.cx += (s.tx - s.cx) * k;
      s.cy += (s.ty - s.cy) * k;
      if (Math.abs(s.tx - s.cx) > 0.01 || Math.abs(s.ty - s.cy) > 0.01 || s.active) {
        keepRunning = true;
      } else {
        s.cx = s.tx;
        s.cy = s.ty;
      }
      s.card.style.setProperty('--rx', `${s.cx.toFixed(3)}deg`);
      s.card.style.setProperty('--ry', `${s.cy.toFixed(3)}deg`);
    }

    rafId = keepRunning ? requestAnimationFrame(tick) : 0;
  };

  const ensureTick = () => {
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  for (const s of states) {
    s.card.addEventListener('pointerenter', () => {
      s.active = true;
      ensureTick();
    });
    s.card.addEventListener('pointermove', (e) => {
      const rect = s.card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      s.ty = px * 4.2;
      s.tx = -py * 4.2;
      s.active = true;
      ensureTick();
    });
    s.card.addEventListener('pointerleave', () => {
      s.tx = 0;
      s.ty = 0;
      s.active = false;
      ensureTick();
    });
  }
}
