import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Brain,
  CheckCircle2,
  EyeOff,
  Flame,
  GitCompare,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { AskResponse, CounterfactualReplayResponse, MemoryRecord } from '../types';
import { CategoryBadge, NewlyLearnedBadge, RichInlineText, SourceBadge } from './BadgeHelpers';

interface LearningLabViewProps {
  onAskQuery: (query: string) => Promise<AskResponse>;
  onConfirmIncident: (payload: {
    title: string;
    service_id: string;
    team: string;
    symptom: string;
    root_cause: string;
    resolution: string;
    recommendation_update: string;
    severity: 'P0' | 'P1' | 'P2';
  }) => Promise<MemoryRecord[]>;
  onCompareReplay: (proposedChange: string, targetServiceId?: string | null) => Promise<CounterfactualReplayResponse>;
  onResetDemo: () => Promise<void>;
}

const LEARNING_QUERY =
  'We are designing a new high-throughput batch settlement job (~15k writes/sec). Should we route it directly through PgBouncer to ledger-db?';

const REPLAY_SCENARIOS = [
  {
    label: 'Swap Legacy Payment Auth to OAuth3',
    targetId: 'payment-auth',
    change: 'Replace legacy HMAC-SHA256 payment authentication with OAuth3 JWT bearer tokens across Payment Auth Service.',
  },
  {
    label: 'Rename Payment API Response Fields',
    targetId: 'payment-api',
    change: 'Nest transaction_ref_id under metadata and rename next_action in Payment Intent API v2 response.',
  },
  {
    label: 'Run 15k Batch Writes Through PgBouncer',
    targetId: 'settlement-batch',
    change: 'Scale Batch Settlement Worker to write 15,000 rows/sec directly through PgBouncer to Ledger Core DB.',
  },
];

export const LearningLabView: React.FC<LearningLabViewProps> = ({
  onAskQuery,
  onConfirmIncident,
  onCompareReplay,
  onResetDemo,
}) => {
  const [replay, setReplay] = useState<CounterfactualReplayResponse | null>(null);
  const [replayLoading, setReplayLoading] = useState(false);
  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState(0);

  const [beforeSnap, setBeforeSnap] = useState<AskResponse | null>(null);
  const [afterSnap, setAfterSnap] = useState<AskResponse | null>(null);
  const [learnedMemories, setLearnedMemories] = useState<MemoryRecord[]>([]);
  const [busyStep, setBusyStep] = useState<number | null>(null);

  const [incidentTitle, setIncidentTitle] = useState(
    'Database Pool Overload During High-Speed Settlement'
  );
  const [symptom, setSymptom] = useState(
    'PgBouncer connection pool maxed out at 14,000 writes/sec during Q4 batch payout, causing 503 errors'
  );
  const [rootCause, setRootCause] = useState(
    'Sending 14k direct writes/sec through PgBouncer locked rows in the Ledger Core DB'
  );
  const [resolution] = useState(
    'Added a Kafka + Redis micro-batch buffer committing 250 rows at a time'
  );
  const [recommendationUpdate, setRecommendationUpdate] = useState(
    'Do NOT send >10k writes/sec directly through PgBouncer to Ledger Core DB; buffer batches in Kafka first with 250-row chunks.'
  );

  const runCompare = async (idx: number) => {
    setSelectedScenarioIdx(idx);
    setReplayLoading(true);
    try {
      const sc = REPLAY_SCENARIOS[idx];
      const res = await onCompareReplay(sc.change, sc.targetId);
      setReplay(res);
    } finally {
      setReplayLoading(false);
    }
  };

  useEffect(() => {
    void runCompare(0);
  }, []);

  const runStep1Baseline = async () => {
    setBusyStep(1);
    try {
      const res = await onAskQuery(LEARNING_QUERY);
      setBeforeSnap(res);
      setAfterSnap(null);
    } finally {
      setBusyStep(null);
    }
  };

  const runStep2Confirm = async () => {
    setBusyStep(2);
    try {
      const created = await onConfirmIncident({
        title: incidentTitle,
        service_id: 'settlement-batch',
        team: 'Core Payments',
        symptom,
        root_cause: rootCause,
        resolution,
        recommendation_update: recommendationUpdate,
        severity: 'P1',
      });
      setLearnedMemories(created);
    } finally {
      setBusyStep(null);
    }
  };

  const runStep3Reask = async () => {
    setBusyStep(3);
    try {
      const res = await onAskQuery(LEARNING_QUERY);
      setAfterSnap(res);
    } finally {
      setBusyStep(null);
    }
  };

  const handleReset = async () => {
    setBusyStep(0);
    try {
      await onResetDemo();
      setBeforeSnap(null);
      setAfterSnap(null);
      setLearnedMemories([]);
      await runCompare(selectedScenarioIdx);
    } finally {
      setBusyStep(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: COUNTERFACTUAL REPLAY (WITHOUT MEMORY VS WITH HINDSIGHT) */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="accent-badge inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
              <GitCompare className="h-3.5 w-3.5" />
              Counterfactual Replay · Without Memory vs. With Hindsight
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
              Compare What a Stateless AI Misses vs. What CROSSMIND Catches
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Pick a proposed engineering change and click Compare to see why ordinary AI approves dangerous changes while Hindsight catches real organizational history.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void runCompare(selectedScenarioIdx)}
            disabled={replayLoading}
            className="accent-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition hover:brightness-110 disabled:opacity-50"
          >
            <GitCompare className="h-4 w-4" />
            {replayLoading ? 'Comparing...' : 'Compare'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {REPLAY_SCENARIOS.map((sc, idx) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => void runCompare(idx)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                selectedScenarioIdx === idx
                  ? 'accent-badge'
                  : 'surface-pill text-slate-300 hover:text-white'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {replay && (
          <>
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/[0.08] px-4 py-3 text-xs font-medium text-cyan-100">
              <span className="font-bold text-cyan-300">Replay Delta:</span> {replay.delta_summary}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* WITHOUT MEMORY */}
              <div className="surface-inset rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <EyeOff className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-bold text-slate-200">
                      {replay.without_memory.label}
                    </span>
                  </div>
                  <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-0.5 font-mono text-xs font-bold text-emerald-300">
                    {replay.without_memory.verdict} · {replay.without_memory.risk_score}/100
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  {replay.without_memory.reasoning}
                </p>

                <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-3">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                    Critical Blind Spots Missed ({replay.without_memory.blind_spots.length})
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-rose-200/90">
                    {replay.without_memory.blind_spots.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="font-mono text-[11px] text-slate-500">
                  Source Proof: {replay.without_memory.traceability_pct}% (No team memory)
                </div>
              </div>

              {/* WITH HINDSIGHT */}
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.06] p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm font-bold text-white">
                      {replay.with_hindsight.label}
                    </span>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-0.5 font-mono text-xs font-bold ${
                      replay.with_hindsight.verdict === 'BLOCK'
                        ? 'border-rose-500/45 bg-rose-500/20 text-rose-200'
                        : replay.with_hindsight.verdict === 'WARN'
                          ? 'border-amber-500/45 bg-amber-500/20 text-amber-200'
                          : 'border-emerald-500/45 bg-emerald-500/20 text-emerald-200'
                    }`}
                  >
                    {replay.with_hindsight.verdict} · {replay.with_hindsight.risk_score}/100
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-100">
                  {replay.with_hindsight.reasoning}
                </p>

                <div className="rounded-xl border border-emerald-500/25 bg-[#06080D]/80 p-3">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Evidence Cited Automatically ({replay.with_hindsight.citations.length})
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-emerald-100">
                    {replay.with_hindsight.citations.map((c, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between font-mono text-[11px] text-emerald-300">
                  <span>Source Proof: {replay.with_hindsight.traceability_pct}% Sourced</span>
                  <span>{replay.latency_ms}ms</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* SECTION 2: 3-STEP LIVE LEARNING SEQUENCE */}
      <div className="glass-panel relative overflow-hidden rounded-2xl border-cyan-500/25 p-6">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/12 blur-3xl" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              Live Memory Evolution · Record a New Incident
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
              Watch CROSSMIND Learn From Real Experience
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-300">
              Run these 3 steps to record a brand-new outage into Hindsight persistent memory and watch CROSSMIND immediately update its future advice.
            </p>
          </div>
          <button
            onClick={handleReset}
            disabled={busyStep !== null}
            className="surface-pill inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/30"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <button
            onClick={runStep1Baseline}
            disabled={busyStep !== null}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
              beforeSnap
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'surface-inset hover:border-cyan-400/60'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Step 1 · Before Incident
              </div>
              <div className="mt-1 text-sm font-bold text-white">Ask Baseline Question</div>
              <div className="mt-0.5 text-xs text-slate-400">
                See what the AI advises before any outage happens
              </div>
            </div>
            <span className="rounded-xl bg-cyan-500/15 p-2.5 text-cyan-300">
              {beforeSnap ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : <Play className="h-5 w-5" />}
            </span>
          </button>

          <button
            onClick={runStep2Confirm}
            disabled={busyStep !== null}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
              learnedMemories.length > 0
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'surface-inset hover:border-rose-400/60'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Step 2 · Save New Lesson
              </div>
              <div className="mt-1 text-sm font-bold text-white">Record Real Outage</div>
              <div className="mt-0.5 text-xs text-slate-400">
                Save the outage cause &amp; fix into persistent memory
              </div>
            </div>
            <span className="rounded-xl bg-rose-500/15 p-2.5 text-rose-300">
              {learnedMemories.length > 0 ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <Flame className="h-5 w-5" />
              )}
            </span>
          </button>

          <button
            onClick={runStep3Reask}
            disabled={busyStep !== null || learnedMemories.length === 0}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
              afterSnap
                ? 'border-cyan-400/60 bg-cyan-500/15'
                : learnedMemories.length === 0
                  ? 'surface-inset opacity-50 cursor-not-allowed'
                  : 'surface-inset hover:border-cyan-400/60'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Step 3 · After Learning
              </div>
              <div className="mt-1 text-sm font-bold text-white">Ask Again &amp; Compare</div>
              <div className="mt-0.5 text-xs text-slate-400">
                Watch the AI change its warning automatically
              </div>
            </div>
            <span className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-300">
              {afterSnap ? <Sparkles className="h-5 w-5 text-cyan-300" /> : <ArrowRight className="h-5 w-5" />}
            </span>
          </button>
        </div>
      </div>

      {/* Incident Form Editor */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
            <Flame className="h-4 w-4" />
            Step 2 Details · Incident to Save Into Memory (Editable)
          </div>
          <span className="text-xs text-slate-400">Affected: Batch Settlement Worker → Ledger Core DB</span>
        </div>
        <div className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-300">Incident Name</label>
            <input
              value={incidentTitle}
              onChange={(e) => setIncidentTitle(e.target.value)}
              className="surface-inset mt-1 w-full rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">What Went Wrong</label>
            <input
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              className="surface-inset mt-1 w-full rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Root Cause</label>
            <input
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              className="surface-inset mt-1 w-full rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">New Rule for Next Time</label>
            <input
              value={recommendationUpdate}
              onChange={(e) => setRecommendationUpdate(e.target.value)}
              className="surface-inset mt-1 w-full rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>
        </div>
      </div>

      {/* Newly Retained Memories Strip */}
      {learnedMemories.length > 0 && (
        <div className="rounded-2xl border border-cyan-500/35 bg-cyan-950/20 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Brain className="h-4 w-4" />
            Saved to Persistent Team Memory ({learnedMemories.length} new entries)
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {learnedMemories.map((m) => (
              <div key={m.id} className="surface-inset rounded-xl border border-cyan-400/35 p-4">
                <div className="flex items-center justify-between gap-2">
                  <CategoryBadge category={m.category} />
                  <NewlyLearnedBadge />
                </div>
                <div className="mt-2.5 text-sm font-bold text-white">{m.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  <RichInlineText text={m.content} />
                </p>
                <div className="mt-2.5">
                  <SourceBadge sourceType={m.source_type} sourceRef={m.source_ref} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-Side Before vs. After Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <span className="rounded-full border border-slate-600 bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Before Incident
              </span>
              <h3 className="mt-2 text-sm font-bold text-white">
                Old Answer (No Outage History Yet)
              </h3>
            </div>
            {beforeSnap && (
              <span className="text-xs font-medium text-slate-400">
                Used {beforeSnap.recalled_memories.length} memories
              </span>
            )}
          </div>

          {beforeSnap ? (
            <div className="mt-4 space-y-3">
              <div className="surface-inset rounded-xl p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Original Design Note
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  <RichInlineText text={beforeSnap.historical_context} />
                </p>
              </div>
              <div className="surface-inset rounded-xl p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Known Incidents
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  <RichInlineText text={beforeSnap.what_happened_previously} />
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Initial Advice
                </div>
                <p className="mt-1 text-xs leading-relaxed text-amber-100">
                  <RichInlineText text={beforeSnap.suggested_next_step} />
                </p>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Click <span className="font-semibold text-cyan-300">Step 1 · Ask Baseline Question</span> to see what the AI knew before.
            </div>
          )}
        </div>

        <div
          className={`rounded-2xl border p-5 transition ${
            afterSnap
              ? 'border-cyan-400/50 bg-gradient-to-b from-[#0E1A2D] to-[#0B101B] shadow-2xl shadow-cyan-500/15'
              : 'glass-panel'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <span className="rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                After Learning
              </span>
              <h3 className="mt-2 text-sm font-bold text-white">
                Smarter Answer (Uses Newly Learned Outage)
              </h3>
            </div>
            {afterSnap && (
              <span className="text-xs font-semibold text-cyan-300">
                Used {afterSnap.recalled_memories.length} memories (updated!)
              </span>
            )}
          </div>

          {afterSnap ? (
            <div className="mt-4 space-y-3">
              <div className="surface-inset rounded-xl p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Original Design Note
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  <RichInlineText text={afterSnap.historical_context} />
                </p>
              </div>
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/[0.1] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  Newly Recalled Outage Lesson
                </div>
                <p className="mt-1 text-xs leading-relaxed text-rose-100">
                  <RichInlineText text={afterSnap.what_happened_previously} />
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/[0.12] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Updated Advice (Changed Automatically!)
                </div>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-emerald-100">
                  <RichInlineText text={afterSnap.suggested_next_step} />
                </p>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Complete Step 2 and Step 3 to compare the before and after answers side by side.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
