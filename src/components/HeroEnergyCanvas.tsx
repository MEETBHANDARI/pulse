import { useEffect, useRef } from 'react';

export type EnergyFocusMode = 'balanced' | 'study' | 'sleep' | 'recovery';

interface HeroEnergyCanvasProps {
  focusMode: EnergyFocusMode;
  balance?: {
    study: number;
    sleep: number;
    recovery: number;
  };
  className?: string;
}

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  alpha: number;
  band: 'study' | 'sleep' | 'recovery';
  depth: number;
}

const BAND_COLORS = {
  study: { r: 92, g: 162, b: 255 }, // Electric blue
  sleep: { r: 184, g: 169, b: 255 }, // Soft lavender
  recovery: { r: 110, g: 231, b: 183 }, // Subtle mint
};

export function HeroEnergyCanvas({
  focusMode,
  balance = { study: 36, sleep: 34, recovery: 30 },
  className = '',
}: HeroEnergyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, active: false });
  const focusModeRef = useRef<EnergyFocusMode>(focusMode);
  const balanceRef = useRef(balance);

  useEffect(() => {
    focusModeRef.current = focusMode;
  }, [focusMode]);

  useEffect(() => {
    balanceRef.current = balance;
  }, [balance]);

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

    // Seed deterministic orbiting particles
    const bands: Array<'study' | 'sleep' | 'recovery'> = ['study', 'sleep', 'recovery'];
    const particles: Particle[] = Array.from({ length: 42 }, (_, i) => {
      const s = (i * 9301 + 49297) % 233280;
      const rand = s / 233280;
      return {
        angle: (i / 42) * Math.PI * 2 + rand * 0.4,
        radius: 0.24 + (rand * 0.22),
        speed: (0.0022 + (i % 5) * 0.00055) * (i % 2 === 0 ? 1 : -0.78),
        size: 1.2 + (i % 4) * 0.55,
        alpha: 0.28 + rand * 0.5,
        band: bands[i % 3],
        depth: 0.7 + rand * 0.6,
      };
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, rect.width);
      height = Math.max(240, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const drawRibbonCurve = (
      cx: number,
      cy: number,
      minDim: number,
      t: number,
      phase: number,
      tilt: number,
      color: { r: number; g: number; b: number },
      emphasis: number,
      amplitudeScale: number,
      px: number,
      py: number
    ) => {
      ctx.save();
      ctx.translate(cx + px * (10 + phase * 3), cy + py * (10 + phase * 3));
      ctx.rotate(tilt);

      const baseR = minDim * (0.23 + phase * 0.024);
      const steps = 128;

      const buildPath = (radiusOffset: number) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i += 1) {
          const theta = (i / steps) * Math.PI * 2;
          const wave1 = Math.sin(theta * 3 + t * 1.15 + phase * 2.1) * (9 * amplitudeScale);
          const wave2 = Math.cos(theta * 2 - t * 0.8 + phase) * (6 * amplitudeScale);
          const rx = baseR * 1.1 + radiusOffset + wave1 + wave2 * 0.45;
          const ry = baseR * 0.56 + radiusOffset * 0.65 + wave2;
          const x = Math.cos(theta) * rx;
          const y = Math.sin(theta) * ry;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };

      // Soft outer halo stroke
      buildPath(0);
      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${0.14 * emphasis})`;
      ctx.lineWidth = 10 * emphasis;
      ctx.stroke();

      // Secondary delicate inner harmonic
      buildPath(-6);
      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${0.22 * emphasis})`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Primary crisp luminous curve
      buildPath(0);
      ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${0.78 * emphasis})`;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Traveling highlight arc node along the orbital path
      const nodeTheta = t * (0.55 + phase * 0.14) + phase * 2.2;
      const w1 = Math.sin(nodeTheta * 3 + t * 1.15 + phase * 2.1) * (12 * amplitudeScale);
      const w2 = Math.cos(nodeTheta * 2 - t * 0.8 + phase) * (8 * amplitudeScale);
      const nx = Math.cos(nodeTheta) * (baseR * 1.12 + w1 + w2 * 0.5);
      const ny = Math.sin(nodeTheta) * (baseR * 0.58 + w2);

      const nodeGlow = ctx.createRadialGradient(nx, ny, 0, nx, ny, 16);
      nodeGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * emphasis})`);
      nodeGlow.addColorStop(0.28, `rgba(${color.r}, ${color.g}, ${color.b}, ${0.85 * emphasis})`);
      nodeGlow.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
      ctx.fillStyle = nodeGlow;
      ctx.beginPath();
      ctx.arc(nx, ny, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawFlowingHorizonWaves = (t: number, px: number, py: number) => {
      const waveSpecs: Array<{
        band: 'study' | 'sleep' | 'recovery';
        offsetY: number;
        freq: number;
        amp: number;
        speed: number;
      }> = [
        { band: 'study', offsetY: 0.72, freq: 0.0085, amp: 16, speed: 0.75 },
        { band: 'sleep', offsetY: 0.76, freq: 0.007, amp: 13, speed: -0.58 },
        { band: 'recovery', offsetY: 0.8, freq: 0.01, amp: 11, speed: 0.92 },
      ];

      const mode = focusModeRef.current;

      waveSpecs.forEach((spec, idx) => {
        const color = BAND_COLORS[spec.band];
        const emphasis = mode === 'balanced' || mode === spec.band ? 1 : 0.35;
        ctx.beginPath();
        const baseY = height * spec.offsetY + py * (4 + idx * 2);
        for (let x = -20; x <= width + 20; x += 12) {
          const norm = x / width;
          const env = Math.sin(norm * Math.PI);
          const y =
            baseY +
            Math.sin(x * spec.freq + t * spec.speed + idx * 1.4 + px * 0.6) *
              spec.amp *
              (0.35 + env * 0.65);
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${0.32 * emphasis})`;
        ctx.lineWidth = mode === spec.band ? 1.8 : 1.1;
        ctx.stroke();
      });
    };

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
      if (!prefersReduced) {
        elapsed += dt;
      }

      // Smooth pointer easing
      const ptr = pointerRef.current;
      ptr.x += (ptr.targetX - ptr.x) * 0.06;
      ptr.y += (ptr.targetY - ptr.y) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const minDim = Math.min(width, height);
      const cx = width * 0.5;
      const cy = height * 0.48;
      const mode = focusModeRef.current;
      const bal = balanceRef.current;

      // Subtle atmospheric aura behind central orb
      const primaryColor =
        mode === 'study'
          ? BAND_COLORS.study
          : mode === 'sleep'
            ? BAND_COLORS.sleep
            : mode === 'recovery'
              ? BAND_COLORS.recovery
              : { r: 126, g: 158, b: 255 };

      const ambient = ctx.createRadialGradient(
        cx + ptr.x * 18,
        cy + ptr.y * 18,
        minDim * 0.02,
        cx + ptr.x * 12,
        cy + ptr.y * 12,
        minDim * 0.48
      );
      ambient.addColorStop(0, `rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.24)`);
      ambient.addColorStop(0.45, 'rgba(92, 162, 255, 0.07)');
      ambient.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, width, height);

      // Subtle precision concentric guide rings
      [0.24, 0.34, 0.44].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx + ptr.x * (idx * 2), cy + ptr.y * (idx * 2), minDim * r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Flowing curves underneath
      drawFlowingHorizonWaves(elapsed, ptr.x, ptr.y);

      // Three intertwined orbital harmony curves (Study / Sleep / Recovery)
      const studyAmp = 0.7 + (bal.study / 100) * 0.85;
      const sleepAmp = 0.7 + (bal.sleep / 100) * 0.85;
      const recoveryAmp = 0.7 + (bal.recovery / 100) * 0.85;

      drawRibbonCurve(
        cx,
        cy,
        minDim,
        elapsed,
        0,
        -0.36 + ptr.x * 0.06,
        BAND_COLORS.study,
        mode === 'balanced' || mode === 'study' ? 1 : 0.3,
        studyAmp,
        ptr.x,
        ptr.y
      );
      drawRibbonCurve(
        cx,
        cy,
        minDim,
        elapsed,
        1.15,
        0.52 - ptr.y * 0.06,
        BAND_COLORS.sleep,
        mode === 'balanced' || mode === 'sleep' ? 1 : 0.3,
        sleepAmp,
        ptr.x,
        ptr.y
      );
      drawRibbonCurve(
        cx,
        cy,
        minDim,
        elapsed,
        2.3,
        1.48 + ptr.x * 0.04,
        BAND_COLORS.recovery,
        mode === 'balanced' || mode === 'recovery' ? 1 : 0.3,
        recoveryAmp,
        ptr.x,
        ptr.y
      );

      // Central glowing breathing energy orb
      const breathe = 1 + Math.sin(elapsed * 1.45) * 0.045;
      const orbRadius = minDim * 0.135 * breathe;
      const ox = cx + ptr.x * 16;
      const oy = cy + ptr.y * 16;

      // Outer halo
      const outerHalo = ctx.createRadialGradient(ox, oy, orbRadius * 0.4, ox, oy, orbRadius * 2.25);
      outerHalo.addColorStop(0, `rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.32)`);
      outerHalo.addColorStop(0.5, 'rgba(184, 169, 255, 0.1)');
      outerHalo.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(ox, oy, orbRadius * 2.25, 0, Math.PI * 2);
      ctx.fill();

      // Orb core body with layered specular highlights
      const coreGrad = ctx.createRadialGradient(
        ox - orbRadius * 0.32,
        oy - orbRadius * 0.34,
        orbRadius * 0.08,
        ox,
        oy,
        orbRadius
      );
      coreGrad.addColorStop(0, 'rgba(248, 251, 255, 0.96)');
      coreGrad.addColorStop(0.28, 'rgba(184, 169, 255, 0.85)');
      coreGrad.addColorStop(0.62, 'rgba(92, 162, 255, 0.72)');
      coreGrad.addColorStop(0.92, 'rgba(110, 231, 183, 0.45)');
      coreGrad.addColorStop(1, 'rgba(15, 25, 52, 0.25)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(ox, oy, orbRadius, 0, Math.PI * 2);
      ctx.fill();

      // Fine glass rim on orb
      ctx.beginPath();
      ctx.arc(ox, oy, orbRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle orbiting equilibrium pulse ring inside core
      ctx.save();
      ctx.translate(ox, oy);
      ctx.strokeStyle = 'rgba(11, 16, 32, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const pw = orbRadius * 0.9;
      ctx.moveTo(-pw, 0);
      ctx.lineTo(-pw * 0.45, 0);
      ctx.lineTo(-pw * 0.2, -orbRadius * 0.34);
      ctx.lineTo(pw * 0.06, orbRadius * 0.36);
      ctx.lineTo(pw * 0.3, -orbRadius * 0.16);
      ctx.lineTo(pw * 0.45, 0);
      ctx.lineTo(pw, 0);
      ctx.stroke();
      ctx.restore();

      // Ambient particles drifting in harmony
      particles.forEach((p) => {
        if (!prefersReduced) {
          p.angle += p.speed;
        }
        const color = BAND_COLORS[p.band];
        const emphasis = mode === 'balanced' || mode === p.band ? 1 : 0.25;
        const r = minDim * p.radius;
        const x = cx + Math.cos(p.angle) * r * 1.18 + ptr.x * (12 * p.depth);
        const y = cy + Math.sin(p.angle) * r * 0.85 + ptr.y * (12 * p.depth);

        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${p.alpha * emphasis})`;
        ctx.fill();
      });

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

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerRef.current.targetX = Math.max(-1, Math.min(1, nx));
    pointerRef.current.targetY = Math.max(-1, Math.min(1, ny));
    pointerRef.current.active = true;
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
    pointerRef.current.active = false;
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="energy-orb-canvas"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive energy visualization showing the balance between Study, Sleep, and Recovery"
      className={`block w-full h-full cursor-crosshair ${className}`}
    />
  );
}
