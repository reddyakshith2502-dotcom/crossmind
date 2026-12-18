import React, { useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Flame,
  GitCompare,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { AskResponse, MemoryRecord } from '../types';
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
  onResetDemo: () => Promise<void>;
}

const LEARNING_QUERY =
  'We are designing a new high-throughput batch settlement job (~15k writes/sec). Should we route it directly through PgBouncer to ledger-db?';

export const LearningLabView: React.FC<LearningLabViewProps> = ({
  onAskQuery,
  onConfirmIncident,
  onResetDemo,
}) => {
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
    } finally {
      setBusyStep(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel relative overflow-hidden rounded-2xl border-cyan-500/25 p-6">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/12 blur-3xl" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <GitCompare className="h-3.5 w-3.5" />
              Live Memory Evolution · Before vs. After
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
              Watch CROSSMIND Learn From Real Experience
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-300">
              Ordinary AI forgets everything after a conversation ends. Run these 3 steps to see how recording one real incident permanently upgrades CROSSMIND&apos;s advice.
            </p>
          </div>
          <button
            onClick={handleReset}
            disabled={busyStep !== null}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/[0.08]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>
        </div>

        {/* 3-Step Interactive Control Rail */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <button
            onClick={runStep1Baseline}
            disabled={busyStep !== null}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
              beforeSnap
                ? 'border-emerald-500/45 bg-emerald-500/10'
                : 'border-white/15 bg-[#06080D]/85 hover:border-cyan-400/60'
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
                : 'border-white/15 bg-[#06080D]/85 hover:border-rose-400/60'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Step 2 · Save New Lesson
              </div>
              <div className="mt-1 text-sm font-bold text-white">Record Real Outage</div>
              <div className="mt-0.5 text-xs text-slate-400">
                Save the outage cause & fix into persistent memory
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
                  ? 'border-white/6 bg-[#06080D]/40 opacity-50 cursor-not-allowed'
                  : 'border-white/15 bg-[#06080D]/85 hover:border-cyan-400/60'
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Step 3 · After Learning
              </div>
              <div className="mt-1 text-sm font-bold text-white">Ask Again & Compare</div>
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
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">What Went Wrong</label>
            <input
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">Root Cause</label>
            <input
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-rose-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">New Rule for Next Time</label>
            <input
              value={recommendationUpdate}
              onChange={(e) => setRecommendationUpdate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3.5 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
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
              <div key={m.id} className="rounded-xl border border-cyan-400/35 bg-[#06080D]/90 p-4">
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
        {/* BEFORE */}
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
              <div className="rounded-xl border border-white/10 bg-[#06080D] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Original Design Note
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  <RichInlineText text={beforeSnap.historical_context} />
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#06080D] p-3.5">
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
            <div className="py-14 text-center text-xs text-slate-500">
              Click <span className="font-semibold text-cyan-300">Step 1 · Ask Baseline Question</span> to see what the AI knew before.
            </div>
          )}
        </div>

        {/* AFTER */}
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
              <div className="rounded-xl border border-white/10 bg-[#06080D] p-3.5">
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
            <div className="py-14 text-center text-xs text-slate-500">
              Complete Step 2 and Step 3 to compare the before and after answers side by side.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
