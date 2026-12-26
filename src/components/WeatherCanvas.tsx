import { useEffect, useRef } from 'react';
import type { WeatherCondition } from '../types/pulse';

interface WeatherCanvasProps {
  condition: WeatherCondition;
  className?: string;
}

interface CloudPuff {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

export function WeatherCanvas({ condition, className = '' }: WeatherCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const conditionRef = useRef<WeatherCondition>(condition);

  useEffect(() => {
    conditionRef.current = condition;
  }, [condition]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(200, rect.width);
      height = Math.max(140, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // Deterministic visual actors
    const clouds: CloudPuff[] = Array.from({ length: 7 }, (_, i) => ({
      x: (i / 7) * 1.3 - 0.15,
      y: 0.24 + (i % 3) * 0.16,
      w: 0.28 + (i % 4) * 0.08,
      h: 0.13 + (i % 3) * 0.04,
      speed: 0.012 + (i % 4) * 0.004,
      alpha: 0.14 + (i % 3) * 0.06,
    }));

    const raindrops: RainDrop[] = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      len: 12 + (i % 5) * 4,
      speed: 0.55 + (i % 4) * 0.14,
      alpha: 0.18 + (i % 3) * 0.1,
    }));

    const stars: Star[] = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73 + 19) % 100) / 100,
      y: ((i * 41 + 11) % 62) / 100,
      r: 0.9 + (i % 3) * 0.45,
      phase: i * 0.9,
    }));

    let elapsed = 0;
    let lastTime = performance.now();
    let isVisible = true;

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isVisible && !prefersReduced) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(render);
        }
        isVisible = nowVisible;
      },
      { threshold: 0.02 }
    );
    visibilityObserver.observe(canvas);

    const render = (now: number) => {
      if (!isVisible && !prefersReduced) {
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!prefersReduced) elapsed += dt;

      const c = conditionRef.current;

      // Sky gradient tailored strictly to PULSE dark midnight aesthetic
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      if (c === 'clear') {
        bg.addColorStop(0, '#0E1936');
        bg.addColorStop(0.55, '#112246');
        bg.addColorStop(1, '#0C1428');
      } else if (c === 'partly-cloudy') {
        bg.addColorStop(0, '#101830');
        bg.addColorStop(0.58, '#17203B');
        bg.addColorStop(1, '#0D1325');
      } else if (c === 'overcast') {
        bg.addColorStop(0, '#131727');
        bg.addColorStop(0.6, '#1D2234');
        bg.addColorStop(1, '#0D111F');
      } else {
        bg.addColorStop(0, '#131120');
        bg.addColorStop(0.58, '#231A2D');
        bg.addColorStop(1, '#0D1020');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Stars on clear / partly-cloudy
      if (c === 'clear' || c === 'partly-cloudy') {
        const starBoost = c === 'clear' ? 0.65 : 0.3;
        stars.forEach((s) => {
          const twinkle = 0.6 + Math.sin(elapsed * 1.4 + s.phase) * 0.4;
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(220, 232, 255, ${starBoost * twinkle})`;
          ctx.fill();
        });
      }

      // Celestial disc (mint-blue serenity moon/sun for clear, soft halo for partly-cloudy)
      const orbX = width * 0.72;
      const orbY = height * 0.32;
      const orbR = Math.min(width, height) * 0.14;
      const auraColor =
        c === 'clear'
          ? 'rgba(110, 231, 183, 0.28)'
          : c === 'partly-cloudy'
            ? 'rgba(184, 169, 255, 0.22)'
            : c === 'overcast'
              ? 'rgba(245, 158, 11, 0.12)'
              : 'rgba(248, 113, 113, 0.18)';

      const aura = ctx.createRadialGradient(orbX, orbY, orbR * 0.2, orbX, orbY, orbR * 2.6);
      aura.addColorStop(0, auraColor);
      aura.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 2.6, 0, Math.PI * 2);
      ctx.fill();

      if (c === 'clear' || c === 'partly-cloudy') {
        const disc = ctx.createRadialGradient(
          orbX - orbR * 0.25,
          orbY - orbR * 0.25,
          orbR * 0.1,
          orbX,
          orbY,
          orbR
        );
        if (c === 'clear') {
          disc.addColorStop(0, '#E9FFF6');
          disc.addColorStop(0.55, '#7DE7C5');
          disc.addColorStop(1, 'rgba(92, 162, 255, 0.35)');
        } else {
          disc.addColorStop(0, '#F3EFFF');
          disc.addColorStop(0.6, '#B8A9FF');
          disc.addColorStop(1, 'rgba(92, 162, 255, 0.28)');
        }
        ctx.fillStyle = disc;
        ctx.beginPath();
        ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft layered clouds based on condition
      const cloudMultiplier =
        c === 'clear' ? 0.25 : c === 'partly-cloudy' ? 0.75 : c === 'overcast' ? 1.35 : 1.6;
      const cloudSpeedMult = c === 'storm' ? 2.6 : c === 'overcast' ? 1.4 : 0.7;

      clouds.forEach((cl) => {
        if (!prefersReduced) {
          cl.x += cl.speed * dt * cloudSpeedMult;
          if (cl.x > 1.3) cl.x = -0.35;
        }
        const cx = cl.x * width;
        const cy = cl.y * height;
        const rw = cl.w * width;
        const rh = cl.h * height;
        const g = ctx.createRadialGradient(cx, cy, rw * 0.08, cx, cy, rw * 0.65);
        const rgb =
          c === 'storm'
            ? '120, 108, 142'
            : c === 'overcast'
              ? '148, 163, 184'
              : '165, 190, 235';
        g.addColorStop(0, `rgba(${rgb}, ${Math.min(0.45, cl.alpha * cloudMultiplier)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, rh / rw);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rw * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Rain / mist streaks for overcast & storm
      if (c === 'overcast' || c === 'storm') {
        const count = c === 'storm' ? raindrops.length : 18;
        ctx.lineCap = 'round';
        ctx.lineWidth = c === 'storm' ? 1.3 : 0.9;
        for (let i = 0; i < count; i += 1) {
          const drop = raindrops[i];
          if (!prefersReduced) {
            drop.y += drop.speed * dt * (c === 'storm' ? 1.55 : 0.7);
            drop.x -= drop.speed * dt * (c === 'storm' ? 0.28 : 0.06);
            if (drop.y > 1.08) {
              drop.y = -0.08;
              drop.x = ((i * 37 + elapsed * 17) % 100) / 100;
            }
          }
          const dx = drop.x * width;
          const dy = drop.y * height;
          const slant = c === 'storm' ? -5 : -1.5;
          ctx.strokeStyle =
            c === 'storm'
              ? `rgba(248, 185, 185, ${drop.alpha * 0.85})`
              : `rgba(186, 206, 240, ${drop.alpha * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(dx + slant, dy + drop.len);
          ctx.stroke();
        }
      }

      // Subtle horizon mist wave
      const waveColor =
        c === 'clear'
          ? 'rgba(110, 231, 183, 0.16)'
          : c === 'partly-cloudy'
            ? 'rgba(184, 169, 255, 0.14)'
            : c === 'overcast'
              ? 'rgba(245, 158, 11, 0.14)'
              : 'rgba(248, 113, 113, 0.18)';

      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 14) {
        const y =
          height * 0.84 +
          Math.sin(x * 0.014 + elapsed * 0.9) * 6 +
          Math.cos(x * 0.008 - elapsed * 0.6) * 4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = waveColor;
      ctx.fill();

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      observer.disconnect();
      visibilityObserver.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid={`weather-canvas-${condition}`}
      aria-label={`Animated ${condition} energy weather visual`}
      className={`block w-full h-full ${className}`}
    />
  );
}
