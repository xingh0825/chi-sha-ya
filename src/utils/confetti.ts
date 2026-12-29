interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  height: number;
  rotation: number;
  vRot: number;
  color: string;
  alpha: number;
}

const COLORS = ['#F25C2A', '#FF9F1C', '#D93829', '#158066', '#FFD166', '#FFF1D6'];

export function launchConfetti(origin?: { x: number; y: number }): () => void {
  if (typeof window === 'undefined') return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '60';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.scale(dpr, dpr);

  const startX = origin ? origin.x : width * 0.5;
  const startY = origin ? origin.y : height * 0.35;

  const particles: ConfettiParticle[] = Array.from({ length: 48 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
    const speed = 4 + Math.random() * 6.5;
    return {
      x: startX + (Math.random() - 0.5) * 40,
      y: startY + (Math.random() - 0.5) * 16,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      size: 6 + Math.random() * 5,
      height: 4 + Math.random() * 4,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.28,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      alpha: 1,
    };
  });

  let rafId = 0;
  const startTime = performance.now();
  const duration = 1450;

  const cleanup = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    canvas.remove();
  };

  const render = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);

    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.vy += 0.22;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.height / 2, p.size, p.height);
      ctx.restore();
    }

    if (progress < 1) {
      rafId = requestAnimationFrame(render);
    } else {
      cleanup();
    }
  };

  rafId = requestAnimationFrame(render);
  return cleanup;
}
