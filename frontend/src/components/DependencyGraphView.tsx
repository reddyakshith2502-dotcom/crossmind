import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  CheckSquare,
  GitBranch,
  Layers,
  Network,
  Orbit,
  RotateCcw,
  ShieldCheck,
  Users,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DependencyEdge, ImpactAnalyzeResponse, ServiceNode } from '../types';
import type { ThemeMode } from '../theme';
import { ConfidenceBadge, SourceBadge } from './BadgeHelpers';

interface DependencyGraphViewProps {
  services: ServiceNode[];
  edges: DependencyEdge[];
  selectedServiceId: string;
  onSelectService: (id: string) => void;
  onAnalyzeImpact: (proposedChange: string, targetServiceId: string | null) => Promise<ImpactAnalyzeResponse>;
  impactResult: ImpactAnalyzeResponse | null;
  loading: boolean;
  theme: ThemeMode;
}

const TEAM_COLORS: Record<string, { ring: string; badge: string }> = {
  'Checkout UI': {
    ring: '#38bdf8',
    badge: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
  },
  'Cloud Platform': {
    ring: '#a78bfa',
    badge: 'text-violet-300 border-violet-500/30 bg-violet-500/10',
  },
  'Identity & Auth': {
    ring: '#fb7185',
    badge: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
  },
  'Core Payments': {
    ring: '#2dd4bf',
    badge: 'text-teal-300 border-teal-500/30 bg-teal-500/10',
  },
  'Ledger & Data': {
    ring: '#fbbf24',
    badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  },
};

const CRITICALITY_LABELS: Record<ServiceNode['criticality'], string> = {
  'tier-0': 'Mission Critical',
  'tier-1': 'High Priority',
  'tier-2': 'Reporting',
};

const CHANGE_PRESETS = [
  {
    label: 'Change Payment API Format',
    targetId: 'payment-api',
    text: 'Update the Payment Intent API v2 response format by nesting transaction_ref_id inside metadata and renaming next_action.',
  },
  {
    label: 'Replace Legacy Login Method',
    targetId: 'payment-auth',
    text: 'Switch Payment Auth Service from legacy HMAC signatures to OAuth3 tokens.',
  },
  {
    label: 'Send 15k Batch Writes/Sec to DB',
    targetId: 'settlement-batch',
    text: 'Scale Batch Settlement Worker to write 15,000 rows/sec directly through PgBouncer to Ledger Core DB.',
  },
];

export const DependencyGraphView: React.FC<DependencyGraphViewProps> = ({
  services,
  edges,
  selectedServiceId,
  onSelectService,
  onAnalyzeImpact,
  impactResult,
  loading,
  theme,
}) => {
  const [proposedChange, setProposedChange] = useState(CHANGE_PRESETS[0].text);
  const [targetId, setTargetId] = useState<string>(CHANGE_PRESETS[0].targetId);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [focusImpactedOnly, setFocusImpactedOnly] = useState(false);

  // 3D Camera State
  const [is3D, setIs3D] = useState(true);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [pitch, setPitch] = useState(26);
  const [yaw, setYaw] = useState(-10);
  const [zoom, setZoom] = useState(0.95);
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0, pitch: 26, yaw: -10 });

  useEffect(() => {
    if (!is3D || !autoOrbit || dragging) return;
    let raf = 0;
    const start = performance.now();
    const baseYaw = yaw;
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      setYaw(baseYaw + Math.sin(t * 0.7) * 14);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [is3D, autoOrbit, dragging]);

  const serviceById = useMemo(() => {
    const map: Record<string, ServiceNode> = {};
    services.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [services]);

  const impactedMap = useMemo(() => {
    const map: Record<string, { severity: string; confidence: string; hop: number }> = {};
    impactResult?.affected_services.forEach((a) => {
      map[a.service.id] = {
        severity: a.impact_severity,
        confidence: a.confidence,
        hop: a.hop_distance,
      };
    });
    return map;
  }, [impactResult]);

  const impactedEdgeIds = useMemo(() => {
    const set = new Set<string>();
    impactResult?.affected_services.forEach((a) => set.add(a.edge.id));
    return set;
  }, [impactResult]);

  const selectedService = serviceById[selectedServiceId] || services[0];

  const handleRunSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposedChange.trim() || loading) return;
    setCheckedItems({});
    await onAnalyzeImpact(proposedChange.trim(), targetId || null);
  };

  const applyPreset = async (preset: (typeof CHANGE_PRESETS)[number]) => {
    setTargetId(preset.targetId);
    setProposedChange(preset.text);
    onSelectService(preset.targetId);
    setCheckedItems({});
    await onAnalyzeImpact(preset.text, preset.targetId);
  };

  const resetCamera = () => {
    setIs3D(true);
    setAutoOrbit(false);
    setPitch(26);
    setYaw(-10);
    setZoom(0.95);
  };

  const isLight = theme === 'light';

  return (
    <div className="space-y-6">
      {/* Top Simulator Bar */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="accent-badge inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
              <Network className="h-3.5 w-3.5" />
              3D Dependency Topology · Pre-Change Safety Check
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
              See What Could Break in Interactive 3D
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Drag the 3D board to inspect service layers, or test a planned update to watch affected apps elevate in depth.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CHANGE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="surface-pill rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleRunSimulation} className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <select
              value={targetId}
              onChange={(e) => {
                setTargetId(e.target.value);
                onSelectService(e.target.value);
              }}
              className="w-full rounded-xl border border-white/15 bg-[#06080D] px-3.5 py-3 text-sm text-slate-100 outline-none focus:border-indigo-400"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.team})
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-7">
            <input
              type="text"
              value={proposedChange}
              onChange={(e) => setProposedChange(e.target.value)}
              placeholder="Describe the change you want to test (e.g., rename an API field or swap login method)..."
              className="w-full rounded-xl border border-white/15 bg-[#06080D] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400"
            />
          </div>
          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="accent-gradient-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition hover:brightness-110 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              {loading ? 'Checking...' : 'Check Impact'}
            </button>
          </div>
        </form>
      </div>

      {/* Main Split: 3D Interactive Stage + Plain-English Impact Report */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 3D Interactive Topology Canvas (7 cols) */}
        <div className="glass-panel rounded-2xl p-5 xl:col-span-7">
          {/* 3D Camera Controls + Legend */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <GitBranch className="h-4 w-4 text-cyan-400" />
              {is3D ? '3D Spatial System Map (Drag to Orbit)' : '2D Flat System Map'}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setIs3D((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
                  is3D
                    ? 'accent-badge'
                    : 'surface-pill text-slate-300 hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                {is3D ? '3D View' : '2D View'}
              </button>

              {is3D && (
                <button
                  type="button"
                  onClick={() => setAutoOrbit((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
                    autoOrbit
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                      : 'surface-pill text-slate-300 hover:text-white'
                  }`}
                >
                  <Orbit className="h-3.5 w-3.5" />
                  Auto-Orbit
                </button>
              )}

              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))}
                className="surface-pill rounded-lg p-1.5 text-slate-300 hover:text-white"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))}
                className="surface-pill rounded-lg p-1.5 text-slate-300 hover:text-white"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetCamera}
                className="surface-pill rounded-lg p-1.5 text-slate-300 hover:text-white"
                title="Reset 3D Camera"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Team Filter Pills + Focus Toggle */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'Checkout UI', 'Cloud Platform', 'Identity & Auth', 'Core Payments', 'Ledger & Data'].map(
                (tm) => (
                  <button
                    key={tm}
                    type="button"
                    onClick={() => setTeamFilter(tm)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                      teamFilter === tm
                        ? 'accent-badge font-semibold'
                        : 'surface-pill text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tm === 'ALL' ? 'All Teams' : tm}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setFocusImpactedOnly((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                focusImpactedOnly
                  ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                  : 'surface-pill text-slate-300 hover:text-white'
              }`}
            >
              {focusImpactedOnly ? 'Showing Impacted Only' : 'Highlight Impact Only'}
            </button>
          </div>

          {/* Interactive 3D Stage */}
          <div
            onPointerDown={(e) => {
              if (!is3D) return;
              setDragging(true);
              setDragOrigin({ x: e.clientX, y: e.clientY, pitch, yaw });
            }}
            onPointerMove={(e) => {
              if (!dragging || !is3D) return;
              const dx = e.clientX - dragOrigin.x;
              const dy = e.clientY - dragOrigin.y;
              setYaw(Math.max(-38, Math.min(38, dragOrigin.yaw + dx * 0.22)));
              setPitch(Math.max(4, Math.min(48, dragOrigin.pitch - dy * 0.22)));
            }}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
            className={`scene-3d-stage relative h-[450px] w-full overflow-hidden rounded-2xl border border-white/10 bg-grid-pattern ${
              is3D ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
            style={{
              backgroundColor: isLight ? '#eef4fc' : '#050810',
            }}
          >
            {/* Floating 3D HUD overlay */}
            <div
              className={`pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-3 rounded-lg border px-2.5 py-1 text-[10px] font-mono backdrop-blur-md ${
                isLight
                  ? 'border-slate-300/80 bg-white/85 text-slate-800 shadow-sm'
                  : 'border-white/10 bg-black/45 text-slate-200'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3.5 bg-emerald-500" /> Confirmed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-amber-500" /> Likely
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-3.5 border-t-2 border-dotted border-slate-500" /> Unverified
              </span>
            </div>

            {is3D && (
              <div
                className={`pointer-events-none absolute bottom-3 right-3 z-20 rounded-lg border px-2.5 py-1 font-mono text-[10px] backdrop-blur-md ${
                  isLight
                    ? 'border-slate-300/80 bg-white/85 text-slate-800 shadow-sm'
                    : 'border-white/10 bg-black/45 text-slate-200'
                }`}
              >
                3D Pitch {Math.round(pitch)}° · Yaw {Math.round(yaw)}° · {Math.round(zoom * 100)}%
              </div>
            )}

            {/* Transformed 3D Plane */}
            <div
              className="scene-3d-plane relative mx-auto h-full w-full max-w-[920px]"
              style={{
                transform: is3D
                  ? `scale(${zoom}) rotateX(${pitch}deg) rotateY(${yaw}deg)`
                  : `scale(${zoom})`,
              }}
            >
              {/* Base 3D Glowing Board Plate */}
              {is3D && (
                <div
                  className="pointer-events-none absolute inset-4 rounded-3xl border"
                  style={{
                    transform: 'translateZ(-12px)',
                    borderColor: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.08)',
                    background: isLight
                      ? 'linear-gradient(145deg, rgba(255,255,255,0.75), rgba(226,236,250,0.65))'
                      : 'linear-gradient(145deg, rgba(16,24,42,0.65), rgba(7,11,20,0.8))',
                    boxShadow: isLight
                      ? '0 30px 60px -15px rgba(15,23,42,0.18)'
                      : '0 35px 70px -15px rgba(0,0,0,0.85)',
                  }}
                />
              )}

              {/* Connection Curves on SVG layer */}
              <svg viewBox="0 0 920 470" className="absolute inset-0 h-full w-full select-none">
                <defs>
                  <marker id="arrow-verified" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                  </marker>
                  <marker id="arrow-inferred" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                  </marker>
                  <marker id="arrow-unconfirmed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                  </marker>
                  <marker id="arrow-impact" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
                  </marker>
                </defs>

                {edges.map((edge) => {
                  const src = serviceById[edge.source];
                  const dst = serviceById[edge.target];
                  if (!src || !dst) return null;

                  const isImpacted = impactedEdgeIds.has(edge.id);
                  const isHovered = hoveredEdgeId === edge.id;
                  const mx = (src.x + dst.x) / 2;
                  const my = (src.y + dst.y) / 2 - 22;

                  const strokeColor = isImpacted
                    ? '#f43f5e'
                    : edge.status === 'verified'
                      ? '#10b981'
                      : edge.status === 'inferred'
                        ? '#f59e0b'
                        : '#64748b';

                  const dashArray =
                    edge.status === 'inferred'
                      ? '6 4'
                      : edge.status === 'unconfirmed'
                        ? '2 5'
                        : isImpacted
                          ? '8 4'
                          : undefined;

                  const markerEnd = isImpacted
                    ? 'url(#arrow-impact)'
                    : edge.status === 'verified'
                      ? 'url(#arrow-verified)'
                      : edge.status === 'inferred'
                        ? 'url(#arrow-inferred)'
                        : 'url(#arrow-unconfirmed)';

                  return (
                    <g
                      key={edge.id}
                      onMouseEnter={() => setHoveredEdgeId(edge.id)}
                      onMouseLeave={() => setHoveredEdgeId(null)}
                      className="cursor-pointer"
                    >
                      <path
                        d={`M ${src.x} ${src.y} Q ${mx} ${my} ${dst.x} ${dst.y}`}
                        fill="none"
                        stroke={strokeColor}
                        strokeOpacity={isImpacted || isHovered ? 0.96 : isLight ? 0.55 : 0.44}
                        strokeWidth={isImpacted || isHovered ? 3.1 : 1.8}
                        strokeDasharray={dashArray}
                        className={isImpacted ? 'animate-dash-flow' : ''}
                        markerEnd={markerEnd}
                      />
                      {isHovered && (
                        <g transform={`translate(${mx}, ${my})`}>
                          <rect
                            x="-118"
                            y="-28"
                            width="236"
                            height="24"
                            rx="6"
                            fill={isLight ? '#0f172a' : '#0f172a'}
                            stroke={strokeColor}
                            strokeWidth="1.2"
                          />
                          <text
                            x="0"
                            y="-12"
                            textAnchor="middle"
                            fill="#f8fafc"
                            fontSize="10"
                            fontFamily="Inter, sans-serif"
                            fontWeight="600"
                          >
                            {edge.protocol} · {edge.status === 'verified' ? 'Confirmed' : edge.status === 'inferred' ? 'Likely' : 'Unverified'}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Floating 3D HTML Service Pedestals */}
              {services.map((svc) => {
                const isTarget = impactResult?.target_service?.id === svc.id;
                const impact = impactedMap[svc.id];
                const isSelected = selectedServiceId === svc.id;
                const teamStyle = TEAM_COLORS[svc.team] || TEAM_COLORS['Core Payments'];

                const dimmed =
                  (teamFilter !== 'ALL' && svc.team !== teamFilter && !isTarget && !impact) ||
                  (focusImpactedOnly && !isTarget && !impact);

                const zDepth = !is3D
                  ? 0
                  : isTarget
                    ? 46
                    : impact?.hop === 1
                      ? 30
                      : impact?.hop === 2
                        ? 18
                        : isSelected
                          ? 24
                          : 8;

                const leftPct = (svc.x / 920) * 100;
                const topPct = (svc.y / 470) * 100;

                return (
                  <button
                    key={svc.id}
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      onSelectService(svc.id);
                      setTargetId(svc.id);
                    }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: `translate(-50%, -50%) translateZ(${zDepth}px)`,
                      opacity: dimmed ? 0.25 : 1,
                      borderColor: isTarget
                        ? 'var(--accent-1)'
                        : impact
                          ? impact.confidence === 'verified'
                            ? '#f43f5e'
                            : '#f59e0b'
                          : isSelected
                            ? 'var(--accent-2)'
                            : undefined,
                      boxShadow: is3D
                        ? isTarget
                          ? '0 24px 36px -10px var(--accent-glow-1), 0 0 0 2px var(--accent-1)'
                          : impact
                            ? '0 18px 28px -12px rgba(244, 63, 94, 0.35)'
                            : isLight
                              ? '0 14px 24px -10px rgba(15, 23, 42, 0.22)'
                              : '0 16px 26px -10px rgba(0, 0, 0, 0.85)'
                        : undefined,
                    }}
                    className={`node-3d-float surface-solid absolute z-10 w-[144px] rounded-xl border p-2 text-left transition-all ${
                      isSelected || isTarget ? 'ring-1 ring-white/25' : ''
                    }`}
                  >
                    {/* Elevated 3D Status Pill */}
                    {isTarget && (
                      <span
                        className="accent-gradient-bg force-white absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[8.5px] font-extrabold uppercase tracking-wider shadow-md"
                        style={{ transform: 'translateZ(12px)' }}
                      >
                        Target Change
                      </span>
                    )}
                    {impact && !isTarget && (
                      <span
                        className={`force-white absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[8.5px] font-extrabold uppercase tracking-wider shadow-md ${
                          impact.confidence === 'verified' ? 'bg-rose-600' : 'bg-amber-600'
                        }`}
                        style={{ transform: 'translateZ(10px)' }}
                      >
                        {impact.hop === 1 ? 'Direct' : '2-Step'} · {impact.severity}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: teamStyle.ring }}
                      />
                      <span className="truncate text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                        {svc.team}
                      </span>
                    </div>

                    <div className="mt-0.5 truncate text-[11px] font-bold text-white">
                      {svc.name}
                    </div>
                    <div className="truncate text-[9px] text-slate-400">
                      {svc.owner.split(' ')[0]} · {CRITICALITY_LABELS[svc.criticality]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Service Details */}
          {selectedService && (
            <div className="surface-inset mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-white">{selectedService.name}</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      (TEAM_COLORS[selectedService.team] || TEAM_COLORS['Core Payments']).badge
                    }`}
                  >
                    {selectedService.team}
                  </span>
                  <span className="text-slate-400">Owner: {selectedService.owner}</span>
                </div>
                <p className="mt-1 text-slate-300">{selectedService.description}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetId(selectedService.id);
                  const txt = `Proposed update to ${selectedService.name} contract or scaling configuration.`;
                  setProposedChange(txt);
                  void onAnalyzeImpact(txt, selectedService.id);
                }}
                className="accent-badge rounded-lg px-3 py-1.5 text-xs font-semibold transition hover:brightness-110"
              >
                Test Changing This
              </button>
            </div>
          )}
        </div>

        {/* Right 5 cols: Impact Report */}
        <div className="space-y-4 xl:col-span-5">
          {impactResult ? (
            <div className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
                  <AlertTriangle className="h-4 w-4" />
                  Possible Side Effects Found
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                  {impactResult.headline_warning}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                  <div className="font-display text-xl font-extrabold text-emerald-300">
                    {impactResult.confirmed_count}
                  </div>
                  <div className="text-[11px] font-medium text-emerald-200/85">Confirmed Links</div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                  <div className="font-display text-xl font-extrabold text-amber-300">
                    {impactResult.inferred_count}
                  </div>
                  <div className="text-[11px] font-medium text-amber-200/85">Likely Links</div>
                </div>
                <div className="rounded-xl border border-slate-500/30 bg-slate-500/10 p-2.5">
                  <div className="font-display text-xl font-extrabold text-slate-300">
                    {impactResult.unconfirmed_count}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400">Unverified</div>
                </div>
              </div>

              {/* Affected Services */}
              <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
                {impactResult.affected_services.map((item) => (
                  <div
                    key={item.service.id}
                    className="surface-inset rounded-xl p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{item.service.name}</span>
                        <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                          {item.hop_distance === 1 ? 'Direct connection' : '2 steps away'}
                        </span>
                      </div>
                      <ConfidenceBadge status={item.confidence} />
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.why_affected}</p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-cyan-300">
                        What to check: {item.suggested_check}
                      </span>
                      <SourceBadge sourceType="adr" sourceRef={item.edge.evidence_ref} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Reviewers & Interactive Safety Checklist */}
              <div className="surface-inset rounded-xl p-4 space-y-3.5">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    <Users className="h-3.5 w-3.5 text-indigo-400" />
                    Teams Who Should Review This
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {impactResult.required_reviewers.map((rev) => (
                      <span
                        key={rev}
                        className="rounded-lg border border-indigo-500/35 bg-indigo-500/12 px-2.5 py-1 text-xs font-medium text-indigo-200"
                      >
                        {rev}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    <CheckSquare className="h-3.5 w-3.5 text-emerald-400" />
                    Safety Checklist Before Merging
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                    {impactResult.pre_merge_checklist.map((item, idx) => {
                      const done = !!checkedItems[idx];
                      return (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() =>
                              setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className={`flex w-full items-start gap-2.5 rounded-lg px-2 py-1 text-left transition hover:bg-white/[0.04] ${
                              done ? 'text-slate-500 line-through' : 'text-slate-200'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                done
                                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                  : 'border-white/25 bg-transparent'
                              }`}
                            >
                              {done ? <Check className="h-3 w-3 stroke-[3]" /> : <ShieldCheck className="h-2.5 w-2.5 opacity-40" />}
                            </span>
                            <span>{item}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel flex h-full flex-col items-center justify-center rounded-2xl p-10 text-center">
              <Layers className="h-8 w-8 text-indigo-400/75" />
              <h3 className="mt-3 text-sm font-bold text-white">Ready to Check Your Change</h3>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Choose a sample change above or describe your update to see which teams might be affected.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
