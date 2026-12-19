import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  GitBranch,
  Layers,
  Network,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { DependencyEdge, ImpactAnalyzeResponse, ServiceNode } from '../types';
import { ConfidenceBadge, SourceBadge } from './BadgeHelpers';

interface DependencyGraphViewProps {
  services: ServiceNode[];
  edges: DependencyEdge[];
  selectedServiceId: string;
  onSelectService: (id: string) => void;
  onAnalyzeImpact: (proposedChange: string, targetServiceId: string | null) => Promise<ImpactAnalyzeResponse>;
  impactResult: ImpactAnalyzeResponse | null;
  loading: boolean;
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
}) => {
  const [proposedChange, setProposedChange] = useState(CHANGE_PRESETS[0].text);
  const [targetId, setTargetId] = useState<string>(CHANGE_PRESETS[0].targetId);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [focusImpactedOnly, setFocusImpactedOnly] = useState(false);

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

  return (
    <div className="space-y-6">
      {/* Top Simulator Bar */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/35 bg-indigo-500/12 px-3 py-1 text-xs font-medium text-indigo-200">
              <Network className="h-3.5 w-3.5 text-indigo-300" />
              Signature Feature · Pre-Change Safety Check
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
              See What Could Break Before You Make a Change
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Pick a service or describe a planned update. CROSSMIND maps every affected team and separates confirmed links from guesses.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CHANGE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-400/50 hover:bg-indigo-500/15 hover:text-white"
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              {loading ? 'Checking...' : 'Check Impact'}
            </button>
          </div>
        </form>
      </div>

      {/* Main Split: Interactive SVG Map + Plain-English Impact Report */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Interactive Topology Canvas (7 cols) */}
        <div className="glass-panel rounded-2xl p-5 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <GitBranch className="h-4 w-4 text-cyan-400" />
              System Connection Map (Click any box to inspect)
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={() => setFocusImpactedOnly((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                  focusImpactedOnly
                    ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                }`}
              >
                {focusImpactedOnly ? 'Showing Impacted Only' : 'Highlight Impact Only'}
              </button>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-emerald-400" /> Confirmed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-400" /> Likely
              </span>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {['ALL', 'Checkout UI', 'Cloud Platform', 'Identity & Auth', 'Core Payments', 'Ledger & Data'].map(
              (tm) => (
                <button
                  key={tm}
                  type="button"
                  onClick={() => setTeamFilter(tm)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    teamFilter === tm
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tm === 'ALL' ? 'All Teams' : tm}
                </button>
              )
            )}
          </div>

          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#05070C] bg-grid-pattern">
            <svg viewBox="0 0 920 470" className="h-[430px] w-full select-none">
              <defs>
                <marker id="arrow-verified" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
                </marker>
                <marker id="arrow-inferred" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
                </marker>
                <marker id="arrow-unconfirmed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
                </marker>
                <marker id="arrow-impact" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
                </marker>
              </defs>

              {/* Edges */}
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
                      strokeOpacity={isImpacted || isHovered ? 0.95 : 0.42}
                      strokeWidth={isImpacted || isHovered ? 2.8 : 1.6}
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
                          fill="#0f172a"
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

              {/* Nodes */}
              {services.map((svc) => {
                const isTarget = impactResult?.target_service?.id === svc.id;
                const impact = impactedMap[svc.id];
                const isSelected = selectedServiceId === svc.id;
                const teamStyle = TEAM_COLORS[svc.team] || TEAM_COLORS['Core Payments'];
                const hopText = impact
                  ? `${impact.hop === 1 ? 'DIRECT' : '2-STEP'} · ${impact.severity.toUpperCase()}`
                  : '';

                return (
                  <g
                    key={svc.id}
                    transform={`translate(${svc.x}, ${svc.y})`}
                    opacity={
                      (teamFilter !== 'ALL' && svc.team !== teamFilter && !isTarget && !impact) ||
                      (focusImpactedOnly && !isTarget && !impact)
                        ? 0.22
                        : 1
                    }
                    onClick={() => {
                      onSelectService(svc.id);
                      setTargetId(svc.id);
                    }}
                    className="cursor-pointer transition-opacity duration-200"
                  >
                    {isTarget && (
                      <circle
                        r="52"
                        fill="rgba(34, 211, 238, 0.14)"
                        stroke="#22d3ee"
                        strokeWidth="2"
                        className="animate-pulse-ring"
                      />
                    )}
                    {impact && (
                      <circle
                        r="48"
                        fill={
                          impact.confidence === 'verified'
                            ? 'rgba(244, 63, 94, 0.11)'
                            : 'rgba(245, 158, 11, 0.11)'
                        }
                        stroke={impact.confidence === 'verified' ? '#f43f5e' : '#f59e0b'}
                        strokeWidth="1.8"
                        strokeDasharray={impact.confidence === 'inferred' ? '5 4' : undefined}
                      />
                    )}

                    <rect
                      x="-76"
                      y="-31"
                      width="152"
                      height="62"
                      rx="12"
                      fill={isSelected || isTarget ? '#131d33' : '#0c1220'}
                      stroke={
                        isTarget
                          ? '#22d3ee'
                          : impact
                            ? impact.confidence === 'verified'
                              ? '#f43f5e'
                              : '#f59e0b'
                            : isSelected
                              ? '#e2e8f0'
                              : 'rgba(255,255,255,0.16)'
                      }
                      strokeWidth={isSelected || isTarget || impact ? 2.2 : 1.2}
                    />

                    <circle cx="-60" cy="-13" r="4" fill={teamStyle.ring} />
                    <text x="-50" y="-10" fill="#94a3b8" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
                      {svc.team}
                    </text>

                    <text x="0" y="7" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700" fontFamily="Inter, sans-serif">
                      {svc.name}
                    </text>

                    <text x="0" y="22" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="Inter, sans-serif">
                      Owner: {svc.owner.split(' ')[0]} · {CRITICALITY_LABELS[svc.criticality]}
                    </text>

                    {/* Cleanly elevated pill above top edge so it never overlaps rounded card border */}
                    {impact && (
                      <g transform="translate(0, -40)">
                        <rect
                          x="-44"
                          y="-9"
                          width="88"
                          height="16"
                          rx="8"
                          fill={impact.confidence === 'verified' ? '#e11d48' : '#d97706'}
                        />
                        <text
                          x="0"
                          y="2"
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="8.5"
                          fontWeight="700"
                          fontFamily="Inter, sans-serif"
                        >
                          {hopText}
                        </text>
                      </g>
                    )}

                    {isTarget && (
                      <g transform="translate(0, -40)">
                        <rect x="-46" y="-9" width="92" height="16" rx="8" fill="#06b6d4" />
                        <text x="0" y="2" textAnchor="middle" fill="#04101a" fontSize="8.5" fontWeight="800" fontFamily="Inter, sans-serif">
                          TARGET CHANGE
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Service Details */}
          {selectedService && (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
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
                className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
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
                    className="rounded-xl border border-white/10 bg-[#06080D]/85 p-3.5"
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
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3.5">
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
