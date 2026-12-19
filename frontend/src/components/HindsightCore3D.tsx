import React, { useEffect, useRef } from 'react';
import { COLOR_VARIANTS, type ColorVariant, type ThemeMode } from '../theme';

interface HindsightCore3DProps {
  theme: ThemeMode;
  variant: ColorVariant;
  memoryCount: number;
  newlyLearnedCount: number;
  pulseActive?: boolean;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// Golden-ratio icosahedron vertices + edges for a crisp 3D geodesic core
const PHI = (1 + Math.sqrt(5)) / 2;
const RAW_VERTS: Vec3[] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return { x: x / len, y: y / len, z: z / len };
});

const ICO_EDGES: [number, number][] = [
  [0, 11], [0, 5], [0, 1], [0, 7], [0, 10],
  [1, 5], [5, 11], [11, 10], [10, 7], [7, 1],
  [3, 9], [3, 4], [3, 2], [3, 6], [3, 8],
  [4, 9], [2, 4], [6, 2], [8, 6], [9, 8],
  [1, 9], [5, 4], [11, 2], [10, 6], [7, 8],
  [5, 9], [4, 11], [2, 10], [6, 7], [8, 1],
];

export const HindsightCore3D: React.FC<HindsightCore3DProps> = ({
  theme,
  variant,
  memoryCount,
  newlyLearnedCount,
  pulseActive = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ rx: 0.42, ry: 0.3, vx: 0.003, vy: 0.009, dragging: false, lx: 0, ly: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const palette = COLOR_VARIANTS[variant];
    const isLight = theme === 'light';
    const primary = isLight ? palette.lightPrimaryHex : palette.primaryHex;

    const render = () => {
      tick += 0.025;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 220;
      const h = canvas.clientHeight || 220;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const st = rotRef.current;
      if (!st.dragging) {
        st.rx += st.vx * (pulseActive ? 2.1 : 1);
        st.ry += st.vy * (pulseActive ? 2.3 : 1);
        st.vx *= 0.992;
        st.vy = st.vy * 0.992 + 0.0085 * 0.008;
      }

      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.29;
      const fov = 340;

      // Ambient 3D radial aura
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.65);
      aura.addColorStop(0, primary + (isLight ? '33' : '44'));
      aura.addColorStop(0.55, palette.secondaryHex + (isLight ? '18' : '22'));
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      const project = (v: Vec3, scale = 1, extraRx = 0, extraRy = 0) => {
        const ax = st.rx + extraRx;
        const ay = st.ry + extraRy;
        // Rotate Y
        const cosY = Math.cos(ay);
        const sinY = Math.sin(ay);
        const x1 = v.x * cosY - v.z * sinY;
        const z1 = v.x * sinY + v.z * cosY;
        // Rotate X
        const cosX = Math.cos(ax);
        const sinX = Math.sin(ax);
        const y2 = v.y * cosX - z1 * sinX;
        const z2 = v.y * sinX + z1 * cosX;

        const px = x1 * radius * scale;
        const py = y2 * radius * scale;
        const pz = z2 * radius * scale;
        const factor = fov / (fov + pz + 120);
        return { x: cx + px * factor, y: cy + py * factor, z: pz, factor };
      };

      // Draw 3 tilted 3D orbital rings representing Hindsight memory layers
      const ringConfigs = [
        { tiltX: 0.9, tiltY: 0.2, color: primary, speed: 0.7, scale: 1.38 },
        { tiltX: -0.65, tiltY: 0.8, color: palette.secondaryHex, speed: -0.55, scale: 1.24 },
        { tiltX: 0.3, tiltY: -0.95, color: palette.tertiaryHex, speed: 0.45, scale: 1.48 },
      ];

      ringConfigs.forEach((ring, rIdx) => {
        ctx.beginPath();
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const pt = project(
            { x: Math.cos(ang), y: Math.sin(ang) * 0.36, z: Math.sin(ang) },
            ring.scale,
            ring.tiltX + tick * ring.speed * 0.15,
            ring.tiltY
          );
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = ring.color + (isLight ? '55' : '48');
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Orbiting data satellite dot
        const satAng = tick * ring.speed * 1.4 + rIdx * 2.1;
        const sat = project(
          { x: Math.cos(satAng), y: Math.sin(satAng) * 0.36, z: Math.sin(satAng) },
          ring.scale,
          ring.tiltX + tick * ring.speed * 0.15,
          ring.tiltY
        );
        ctx.fillStyle = ring.color;
        ctx.beginPath();
        ctx.arc(sat.x, sat.y, 3.3 * sat.factor, 0, Math.PI * 2);
        ctx.fill();
      });

      // Project geodesic core vertices
      const projected = RAW_VERTS.map((v) => project(v, 1 + Math.sin(tick * 2) * 0.02));

      // Depth-sorted edges
      const sortedEdges = ICO_EDGES.map(([a, b]) => ({
        a: projected[a],
        b: projected[b],
        z: (projected[a].z + projected[b].z) / 2,
      })).sort((e1, e2) => e2.z - e1.z);

      sortedEdges.forEach(({ a, b, z }) => {
        const depthNorm = Math.max(0.18, Math.min(1, 0.68 - z / (radius * 2.4)));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle =
          z < 0
            ? primary + Math.round(depthNorm * 235).toString(16).padStart(2, '0')
            : palette.secondaryHex + Math.round(depthNorm * 170).toString(16).padStart(2, '0');
        ctx.lineWidth = z < 0 ? 1.7 : 1.0;
        ctx.stroke();
      });

      // Glowing 3D nodes
      projected
        .slice()
        .sort((p1, p2) => p2.z - p1.z)
        .forEach((p, idx) => {
          const front = p.z < 0;
          ctx.fillStyle = front ? primary : palette.secondaryHex;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (front ? 3.8 : 2.3) * p.factor, 0, Math.PI * 2);
          ctx.fill();
          if (front && idx % 3 === 0) {
            ctx.strokeStyle = palette.tertiaryHex + '88';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 6.5 * p.factor, 0, Math.PI * 2);
            ctx.stroke();
          }
        });

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [theme, variant, pulseActive]);

  return (
    <div className="surface-inset relative flex flex-col items-center justify-center rounded-2xl p-3.5 backdrop-blur-md">
      <div className="mb-1 flex w-full items-center justify-between px-1 font-mono text-[9.5px] uppercase tracking-widest text-muted">
        <span>Core // 3D</span>
        <span>{newlyLearnedCount > 0 ? `+${newlyLearnedCount} Sync` : 'Synced'}</span>
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          rotRef.current.dragging = true;
          rotRef.current.lx = e.clientX;
          rotRef.current.ly = e.clientY;
        }}
        onPointerMove={(e) => {
          if (!rotRef.current.dragging) return;
          const dx = e.clientX - rotRef.current.lx;
          const dy = e.clientY - rotRef.current.ly;
          rotRef.current.lx = e.clientX;
          rotRef.current.ly = e.clientY;
          rotRef.current.ry += dx * 0.012;
          rotRef.current.rx += dy * 0.012;
          rotRef.current.vx = dy * 0.002;
          rotRef.current.vy = dx * 0.002;
        }}
        onPointerUp={() => {
          rotRef.current.dragging = false;
        }}
        onPointerLeave={() => {
          rotRef.current.dragging = false;
        }}
        className="h-[176px] w-[176px] cursor-grab active:cursor-grabbing touch-none"
        title="Drag to spin the 3D Hindsight Memory Core"
      />
      <div className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted">
        <span>Hindsight</span>
        <span>·</span>
        <span className="text-main">{memoryCount} Nodes</span>
      </div>
    </div>
  );
};
