import React, { useEffect, useRef } from 'react';
import { COLOR_VARIANTS, type ColorVariant, type ThemeMode } from '../theme';

interface Background3DProps {
  theme: ThemeMode;
  variant: ColorVariant;
}

interface FloatingPoly {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  size: number;
  kind: 'octa' | 'cube' | 'node';
  colorIdx: 0 | 1 | 2;
}

const OCTA_VERTS: [number, number, number][] = [
  [0, 1, 0],
  [0, -1, 0],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];

const OCTA_EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
];

const CUBE_VERTS: [number, number, number][] = [
  [-0.7, -0.7, -0.7], [0.7, -0.7, -0.7], [0.7, 0.7, -0.7], [-0.7, 0.7, -0.7],
  [-0.7, -0.7, 0.7], [0.7, -0.7, 0.7], [0.7, 0.7, 0.7], [-0.7, 0.7, 0.7],
];

const CUBE_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

export const Background3D: React.FC<Background3DProps> = ({ theme, variant }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      mouseRef.current.tx = nx;
      mouseRef.current.ty = ny;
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
    const colors = [palette.primaryHex, palette.secondaryHex, palette.tertiaryHex];
    const isLight = theme === 'light';

    // Seed deterministic floating 3D objects
    const objects: FloatingPoly[] = Array.from({ length: 24 }, (_, i) => {
      const kind: FloatingPoly['kind'] = i % 5 === 0 ? 'octa' : i % 7 === 0 ? 'cube' : 'node';
      return {
        x: ((i * 197) % 100) / 50 - 1,
        y: ((i * 313) % 100) / 50 - 1,
        z: 0.25 + ((i * 73) % 100) / 110,
        vx: (((i % 5) - 2) * 0.00035) || 0.00025,
        vy: (((i % 7) - 3) * 0.00025) || -0.0002,
        vz: ((i % 3) - 1) * 0.0003,
        rx: i * 0.6,
        ry: i * 0.9,
        vrx: 0.004 + (i % 4) * 0.0015,
        vry: 0.005 + (i % 3) * 0.0018,
        size: kind === 'node' ? 4 : 26 + (i % 3) * 10,
        kind,
        colorIdx: (i % 3) as 0 | 1 | 2,
      };
    });

    let rafId = 0;
    let time = 0;

    const projectLocal = (
      v: [number, number, number],
      rx: number,
      ry: number,
      scale: number
    ): [number, number, number] => {
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = v[0] * cosY - v[2] * sinY;
      const z1 = v[0] * sinY + v[2] * cosY;
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = v[1] * cosX - z1 * sinX;
      const z2 = v[1] * sinX + z1 * cosX;
      return [x1 * scale, y2 * scale, z2 * scale];
    };

    const draw = () => {
      time += 0.012;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      // Smooth mouse parallax
      const m = mouseRef.current;
      m.cx += (m.tx - m.cx) * 0.05;
      m.cy += (m.ty - m.cy) * 0.05;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Volumetric 3D Atmospheric Orbs
      const orbs = [
        { x: w * 0.16 - m.cx * 36, y: h * 0.14 - m.cy * 26, r: Math.max(w, h) * 0.38, c: colors[0] },
        { x: w * 0.84 - m.cx * 42, y: h * 0.22 + m.cy * 24, r: Math.max(w, h) * 0.34, c: colors[1] },
        { x: w * 0.52 + m.cx * 28, y: h * 0.88 - m.cy * 32, r: Math.max(w, h) * 0.36, c: colors[2] },
      ];
      orbs.forEach((orb) => {
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        g.addColorStop(0, orb.c + (isLight ? '26' : '2b'));
        g.addColorStop(0.55, orb.c + (isLight ? '0d' : '11'));
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });

      // 2. Receding 3D Perspective Horizon Floor Grid (lower 44% of viewport)
      const horizonY = h * 0.56 - m.cy * 16;
      const vanishX = w * 0.5 - m.cx * 48;
      const gridColor = isLight ? 'rgba(15, 23, 42, 0.075)' : colors[0] + '26';
      const gridAccent = isLight ? colors[1] + '28' : colors[1] + '30';

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, w, h - horizonY);
      ctx.clip();

      // Perspective radiating rays
      const rayCount = 18;
      for (let i = -rayCount; i <= rayCount; i++) {
        const spread = i / rayCount;
        const bottomX = vanishX + spread * w * 1.65;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bottomX, h + 10);
        ctx.strokeStyle = i % 3 === 0 ? gridAccent : gridColor;
        ctx.lineWidth = i % 3 === 0 ? 1.15 : 0.8;
        ctx.stroke();
      }

      // Moving perspective depth rows
      const rowCount = 12;
      const flow = (time * 0.45) % 1;
      for (let r = 0; r < rowCount; r++) {
        const t = (r + flow) / rowCount;
        const depth = Math.pow(t, 2.25);
        const y = horizonY + depth * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.strokeStyle = colors[0] + Math.round((isLight ? 24 : 38) * depth).toString(16).padStart(2, '0');
        ctx.lineWidth = 0.7 + depth * 0.9;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Floating 3D Polyhedra & Memory Constellation
      const projectedNodes: { sx: number; sy: number; z: number; color: string }[] = [];

      objects.forEach((obj) => {
        obj.x += obj.vx;
        obj.y += obj.vy;
        obj.z += obj.vz;
        obj.rx += obj.vrx;
        obj.ry += obj.vry;

        if (obj.x > 1.15) obj.x = -1.15;
        if (obj.x < -1.15) obj.x = 1.15;
        if (obj.y > 1.15) obj.y = -1.15;
        if (obj.y < -1.15) obj.y = 1.15;
        if (obj.z > 1.25 || obj.z < 0.25) obj.vz *= -1;

        const depthScale = 1 / (obj.z + 0.55);
        const sx = w * 0.5 + obj.x * w * 0.46 * depthScale - m.cx * 42 * depthScale;
        const sy = h * 0.48 + obj.y * h * 0.44 * depthScale - m.cy * 32 * depthScale;
        const col = colors[obj.colorIdx];

        projectedNodes.push({ sx, sy, z: obj.z, color: col });

        if (obj.kind === 'node') {
          const r = obj.size * depthScale;
          ctx.fillStyle = col + (isLight ? '55' : '88');
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const verts = obj.kind === 'octa' ? OCTA_VERTS : CUBE_VERTS;
          const edges = obj.kind === 'octa' ? OCTA_EDGES : CUBE_EDGES;
          const localScale = obj.size * depthScale;
          const pts = verts.map((v) => projectLocal(v, obj.rx, obj.ry, localScale));

          ctx.strokeStyle = col + (isLight ? '42' : '54');
          ctx.lineWidth = 1.15;
          edges.forEach(([a, b]) => {
            ctx.beginPath();
            ctx.moveTo(sx + pts[a][0], sy + pts[a][1]);
            ctx.lineTo(sx + pts[b][0], sy + pts[b][1]);
            ctx.stroke();
          });

          // Translucent inner facet shimmer
          ctx.fillStyle = col + (isLight ? '12' : '16');
          ctx.beginPath();
          ctx.arc(sx, sy, localScale * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Subtle 3D constellation links between nearby floating points
      for (let i = 0; i < projectedNodes.length; i++) {
        for (let j = i + 1; j < projectedNodes.length; j++) {
          const a = projectedNodes[i];
          const b = projectedNodes[j];
          const dist = Math.hypot(a.sx - b.sx, a.sy - b.sy);
          if (dist < 175) {
            const alpha = (1 - dist / 175) * (isLight ? 0.16 : 0.22);
            ctx.strokeStyle = a.color + Math.round(alpha * 255).toString(16).padStart(2, '0');
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [theme, variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
};
