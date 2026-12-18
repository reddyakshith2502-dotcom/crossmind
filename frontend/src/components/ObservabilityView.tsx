import React from 'react';
import { Activity, CheckCircle2, Cpu, ShieldCheck, Sparkles, Timer } from 'lucide-react';
import type { MetricsSummary, TelemetryEvent } from '../types';
import { CATEGORY_META } from './BadgeHelpers';

interface ObservabilityViewProps {
  metrics: MetricsSummary | null;
  telemetry: TelemetryEvent[];
}

const OP_LABELS: Record<TelemetryEvent['operation'], string> = {
  retain: 'Saved Memory',
  recall: 'Searched Memory',
  reflect: 'Updated Advice',
  impact_scan: 'Checked Breakage',
  permission_filter: 'Privacy Check',
};

export const ObservabilityView: React.FC<ObservabilityViewProps> = ({ metrics, telemetry }) => {
  if (!metrics) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
        Loading system trust and activity logs...
      </div>
    );
  }

  const totalMem = Math.max(metrics.total_memories, 1);

  return (
    <div className="space-y-6">
      {/* Top Evaluation KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>Answers With Real Proof</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-white">
            {metrics.answer_traceability_pct}%
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Every response links directly to real docs, PRs, or outage reports
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>System Links Mapped</span>
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-white">
            {metrics.dependency_coverage_pct}%
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {metrics.edge_breakdown.verified} confirmed · {metrics.edge_breakdown.inferred} likely ·{' '}
            {metrics.edge_breakdown.unconfirmed} unverified
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>Total Memories Stored</span>
            <Cpu className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-white">
            {metrics.total_memories}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {metrics.newly_learned_count} learned today · {metrics.superseded_count} replaced old docs
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>Live Actions Logged</span>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-white">
            {metrics.total_operations}
          </div>
          <p className="mt-1 text-xs text-slate-400">Engine: {metrics.memory_mode}</p>
        </div>
      </div>

      {/* Category Breakdown + Live Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-white">What CROSSMIND Remembers</h3>
          <p className="mt-1 text-xs text-slate-400">
            Organized into 4 clear memory types so answers separate hard facts from past lessons.
          </p>
          <div className="mt-5 space-y-4">
            {(
              ['world_fact', 'experience', 'opinion_rationale', 'observation'] as const
            ).map((cat) => {
              const count = metrics.by_category[cat] || 0;
              const pct = Math.round((count / totalMem) * 100);
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{CATEGORY_META[cat].label}</span>
                    <span className="text-slate-400">
                      {count} notes ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Activity className="h-4 w-4 text-cyan-400" />
              Live Memory & Privacy Activity Log
            </div>
            <span className="text-xs text-slate-400">Last {telemetry.length} events</span>
          </div>

          <div className="mt-3 max-h-[330px] space-y-2 overflow-y-auto pr-1">
            {telemetry.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#06080D]/85 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      ev.operation === 'retain'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : ev.operation === 'recall'
                          ? 'bg-cyan-500/15 text-cyan-300'
                          : ev.operation === 'permission_filter'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-indigo-500/15 text-indigo-300'
                    }`}
                  >
                    {OP_LABELS[ev.operation]}
                  </span>
                  <span className="text-slate-200">{ev.summary}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1 text-slate-400">
                    <Timer className="h-3 w-3" /> {ev.latency_ms}ms
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
