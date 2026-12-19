import React, { useEffect, useRef } from 'react';
import { COLOR_VARIANTS, type ColorVariant, type ThemeMode } from '../theme';

interface Background3DProps {
  theme: ThemeMode;
  variant: ColorVariant;
}

interface ShellParticle {
  theta: number;
  phi: number;
  radialJitter: number;
  size: number;
  alpha: number;
  speed: number;
  tinted: boolean;
}

interface DustDot {
  x: number;
  y: number;
  size: number;
  alpha: number;
  phase: number;
}

/**
 * Byotone-style 3D stippled particle torus/sphere halo + organic speckle dust
 * with smooth 3D rotation and gentle mouse parallax.
 */
export const Background3D: React.FC<Background3DProps> = ({ theme, variant }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = COLOR_VARIANTS[variant];
    const isLight = theme === 'light';
    const accent = isLight ? palette.lightPrimaryHex : palette.primaryHex;
    const cream = isLight ? '#1e293b' : '#ebe7dc';

    // Dense 3D hollow spherical-torus shell (~1,150 fine stippled particles)
    const shell: ShellParticle[] = Array.from({ length: 1150 }, (_, i) => {
      // Pseudo-random deterministic distribution concentrated near equatorial ring
      const u = ((i * 7919) % 1000) / 1000;
      const v = ((i * 6271) % 1000) / 1000;
      const w = ((i * 3571) % 1000) / 1000;
      const theta = u * Math.PI * 2;
      // Bias phi gently so the ring halo has the signature luminous rim + dark center
      const phi = (v - 0.5) * Math.PI * 0.92;
      const radialJitter = 0.72 + Math.pow(w, 0.55) * 0.42;
      return {
        theta,
        phi,
        radialJitter,
        size: 0.7 + ((i * 19) % 10) * 0.14,
        alpha: 0.22 + ((i * 31) % 100) / 155,
        speed: 0.0007 + ((i % 7) - 3) * 0.00012,
        tinted: i % 11 === 0,
      };
    });

    // Sparse ambient background grain particles
    const dust: DustDot[] = Array.from({ length: 240 }, (_, i) => ({
      x: ((i * 4999) % 1000) / 1000,
      y: ((i * 2347) % 1000) / 1000,
      size: 0.55 + (i % 3) * 0.35,
      alpha: 0.08 + (i % 5) * 0.045,
      phase: i * 0.21,
    }));

    let rafId = 0;
    let time = 0;

    const draw = () => {
      time += 0.008;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const m = mouseRef.current;
      m.cx += (m.tx - m.cx) * 0.04;
      m.cy += (m.ty - m.cy) * 0.04;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric aura centered behind the 3D ring
      const cx = w * 0.5 - m.cx * 20;
      const cy = Math.min(h * 0.49, 440) - m.cy * 16;
      const ringRadius = Math.min(w, h) * 0.39;

      const aura = ctx.createRadialGradient(cx, cy, ringRadius * 0.25, cx, cy, ringRadius * 1.45);
      aura.addColorStop(0, 'transparent');
      aura.addColorStop(0.55, accent + (isLight ? '12' : '14'));
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // 1. Background ambient speckle dust
      dust.forEach((d) => {
        const px = d.x * w - m.cx * 8;
        const py = d.y * h - m.cy * 8;
        const twinkle = 0.75 + Math.sin(time * 2 + d.phase) * 0.25;
        ctx.fillStyle = cream + Math.round(d.alpha * twinkle * 255).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. 3D Hollow Ring / Sphere Stippled Cloud
      const rotY = time * 0.22 + m.cx * 0.35;
      const rotX = 0.32 + Math.sin(time * 0.3) * 0.06 + m.cy * 0.25;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      shell.forEach((p) => {
        p.theta += p.speed;
        // Hollow ring-torus-sphere coordinates: keep center open like Byotone halo
        const majorR = ringRadius * 0.78;
        const tubeR = ringRadius * 0.29 * p.radialJitter;
        const ringX = (majorR + tubeR * Math.cos(p.phi)) * Math.cos(p.theta);
        const ringZ = (majorR + tubeR * Math.cos(p.phi)) * Math.sin(p.theta);
        const ringY = tubeR * Math.sin(p.phi) * 1.45;

        // 3D rotation
        const x1 = ringX * cosY - ringZ * sinY;
        const z1 = ringX * sinY + ringZ * cosY;
        const y2 = ringY * cosX - z1 * sinX;
        const z2 = ringY * sinX + z1 * cosX;

        const fov = 720;
        const factor = fov / (fov + z2 + 220);
        const sx = cx + x1 * factor;
        const sy = cy + y2 * factor;

        const depthAlpha = Math.max(0.1, Math.min(0.95, p.alpha * factor * (z2 < 0 ? 1.15 : 0.68)));
        const col = p.tinted ? accent : cream;
        ctx.fillStyle = col + Math.round(depthAlpha * 255).toString(16).padStart(2, '0');
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, p.size * factor * 1.15), 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [theme, variant]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
      <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-0" />
    </>
  );
};
