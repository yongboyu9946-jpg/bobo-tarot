(() => {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, dpr = 1, stars = [], meteors = [];
  let driftX = 0, driftY = 0, targetX = 0, targetY = 0, nextMeteor = 0;

  function seedStars() {
    const count = Math.min(360, Math.max(130, Math.floor(width * height / 5200)));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      r: Math.random() < .08 ? 1.25 + Math.random() * 1.35 : .35 + Math.random() * .85,
      a: .18 + Math.random() * .75, phase: Math.random() * Math.PI * 2,
      speed: .00035 + Math.random() * .0011, depth: .15 + Math.random() * .85
    }));
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    width = innerWidth; height = innerHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); seedStars();
  }

  function spawnMeteor(now) {
    const fromRight = Math.random() > .22;
    meteors.push({
      x: fromRight ? width * (.55 + Math.random() * .42) : width * (.12 + Math.random() * .35),
      y: height * (.04 + Math.random() * .38),
      vx: fromRight ? -(9 + Math.random() * 7) : 7 + Math.random() * 5,
      vy: 4.2 + Math.random() * 4, life: 0,
      max: 44 + Math.random() * 30, length: 70 + Math.random() * 95
    });
    nextMeteor = now + 5200 + Math.random() * 9000;
  }

  function drawNebula() {
    const g1 = ctx.createRadialGradient(width * .76, height * .25, 0, width * .76, height * .25, width * .52);
    g1.addColorStop(0, 'rgba(71,65,128,.17)'); g1.addColorStop(.45, 'rgba(38,42,91,.08)'); g1.addColorStop(1, 'rgba(5,7,18,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, width, height);
    const g2 = ctx.createRadialGradient(width * .13, height * .72, 0, width * .13, height * .72, width * .44);
    g2.addColorStop(0, 'rgba(34,62,104,.11)'); g2.addColorStop(1, 'rgba(5,7,18,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, width, height);
  }

  function frame(now) {
    ctx.clearRect(0, 0, width, height); drawNebula();
    driftX += (targetX - driftX) * .018; driftY += (targetY - driftY) * .018;
    for (const s of stars) {
      const shimmer = reduceMotion ? 1 : .7 + Math.sin(now * s.speed + s.phase) * .3;
      const x = (s.x + driftX * s.depth + width) % width;
      const y = (s.y + driftY * s.depth + height) % height;
      ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(222,226,247,${s.a * shimmer})`; ctx.fill();
      if (s.r > 1.7) {
        ctx.strokeStyle = `rgba(215,188,133,${s.a * .35 * shimmer})`; ctx.lineWidth = .6;
        ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke();
      }
    }
    if (!reduceMotion && now > nextMeteor && document.visibilityState === 'visible') spawnMeteor(now);
    meteors = meteors.filter(m => m.life < m.max);
    for (const m of meteors) {
      m.x += m.vx; m.y += m.vy; m.life++;
      const opacity = Math.sin(Math.PI * m.life / m.max) * .92;
      const mag = Math.hypot(m.vx, m.vy), tx = m.x - m.vx / mag * m.length, ty = m.y - m.vy / mag * m.length;
      const gradient = ctx.createLinearGradient(m.x, m.y, tx, ty);
      gradient.addColorStop(0, `rgba(255,244,214,${opacity})`);
      gradient.addColorStop(.18, `rgba(196,207,255,${opacity * .58})`);
      gradient.addColorStop(1, 'rgba(128,149,240,0)');
      ctx.strokeStyle = gradient; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = `rgba(255,246,220,${opacity})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, 1.7, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  addEventListener('resize', resize, { passive: true });
  addEventListener('pointermove', e => {
    targetX = (e.clientX / Math.max(1, width) - .5) * -10;
    targetY = (e.clientY / Math.max(1, height) - .5) * -7;
  }, { passive: true });
  resize(); nextMeteor = performance.now() + 1800 + Math.random() * 2800;
  requestAnimationFrame(frame);
})();
