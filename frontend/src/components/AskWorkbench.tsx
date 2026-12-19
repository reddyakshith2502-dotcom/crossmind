import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  BookMarked,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  FileWarning,
  History,
  Lock,
  Mic,
  MicOff,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { AskResponse, UserRoleProfile } from '../types';
import type { ColorVariant, ThemeMode } from '../theme';
import {
  CategoryBadge,
  NewlyLearnedBadge,
  RichInlineText,
  ScopeBadge,
  SourceBadge,
} from './BadgeHelpers';
import { HindsightCore3D } from './HindsightCore3D';

interface AskWorkbenchProps {
  currentRole: UserRoleProfile;
  onAsk: (query: string) => Promise<AskResponse>;
  lastResponse: AskResponse | null;
  loading: boolean;
  onJumpToGraph: (serviceId?: string) => void;
  theme: ThemeMode;
  variant: ColorVariant;
  memoryCount: number;
  newlyLearnedCount: number;
  onNotify?: (msg: string) => void;
}

const PRESET_QUESTIONS = [
  {
    label: 'Why keep the old payment login?',
    query: 'Why are we still using the old payment authentication method instead of the new OAuth3 service?',
    tag: 'Design History',
  },
  {
    label: 'Who uses Payment API responses?',
    query: 'Which downstream teams or services depend on the Payment Intent API v2 response fields?',
    tag: 'Shared Data',
  },
  {
    label: 'Why PostgreSQL over DynamoDB?',
    query: 'Why did we choose PostgreSQL with an outbox pattern instead of DynamoDB for Ledger Core DB?',
    tag: 'Past Trade-off',
  },
  {
    label: 'Test privacy access rules',
    query: 'Can we automate cloud KMS rotation for Payment Auth HSM keys?',
    tag: 'Privacy Check',
  },
];

export const AskWorkbench: React.FC<AskWorkbenchProps> = ({
  currentRole,
  onAsk,
  lastResponse,
  loading,
  onJumpToGraph,
  theme,
  variant,
  memoryCount,
  newlyLearnedCount,
  onNotify,
}) => {
  const [query, setQuery] = useState(PRESET_QUESTIONS[0].query);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [listening, setListening] = useState(false);

  const handleSpeak = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onNotify?.('Voice input requires Chrome or Edge browser microphone support.');
      return;
    }
    const recognition = new Rec();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript;
      if (spoken) {
        setQuery(spoken);
        void onAsk(spoken);
      }
    };
    recognition.onerror = () => {
      setListening(false);
      onNotify?.('Microphone permission denied or unavailable.');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleCopyBrief = async () => {
    if (!lastResponse) return;
    const text = [
      `Question: ${lastResponse.query}`,
      `Summary: ${lastResponse.summary_answer}`,
      `Why It Was Built This Way: ${lastResponse.historical_context}`,
      `What Happened Last Time: ${lastResponse.what_happened_previously}`,
      `Recommended Next Step: ${lastResponse.suggested_next_step}`,
    ].join('\n\n');
    await navigator.clipboard.writeText(text);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    await onAsk(query.trim());
  };

  const handlePreset = async (q: string) => {
    setQuery(q);
    await onAsk(q);
  };

  return (
    <div className="space-y-6">
      {/* Hero Question Card + Interactive 3D Memory Core */}
      <div className="glass-panel relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl"
          style={{ background: 'var(--accent-glow-1)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full blur-3xl"
          style={{ background: 'var(--accent-glow-2)' }}
        />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-widest text-muted">
                    [ A ] Organizational Recall
                  </span>
                  <span className="accent-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                    <Sparkles className="h-3 w-3" />
                    {currentRole.name} · {currentRole.team}
                  </span>
                </div>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
                  Ask Why Any Technical Decision Was Made
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-300">
                  Search across past design docs, outages, team chats, and code changes—every answer includes real proof and respects your team permissions.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask a question like: Why did we build it this way? What broke last time?"
                  className="w-full rounded-xl border border-white/15 bg-[#06080D] py-3.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-500/25"
                />
              </div>
              <button
                type="button"
                onClick={handleSpeak}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3.5 text-sm font-semibold transition ${
                  listening
                    ? 'border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse'
                    : 'surface-solid text-main hover:border-white/30'
                }`}
                title="Speak your question using your microphone"
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{listening ? 'Listening...' : 'Speak'}</span>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="accent-gradient-btn inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
              >
                <Zap className="h-4 w-4" />
                {loading ? 'Searching Memory...' : 'Ask CROSSMIND'}
              </button>
            </form>

            {/* Plain-English Example Questions */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-slate-400">Try asking:</span>
              {PRESET_QUESTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handlePreset(item.query)}
                  className="surface-pill group inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                >
                  <span className="accent-badge rounded-md px-1.5 py-0.5 text-[10px] font-semibold">
                    {item.tag}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center lg:col-span-3">
            <HindsightCore3D
              theme={theme}
              variant={variant}
              memoryCount={memoryCount}
              newlyLearnedCount={newlyLearnedCount}
              pulseActive={loading}
            />
          </div>
        </div>
      </div>

      {/* Results Split Pane */}
      {lastResponse ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Clear Executive Answer */}
          <div className="space-y-4 lg:col-span-7">
            {/* Permission Gate Alert */}
            {lastResponse.redacted_notice && (
              <div className="flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-100">
                <div className="rounded-lg bg-rose-500/20 p-2">
                  <Lock className="h-4 w-4 text-rose-300" />
                </div>
                <div>
                  <div className="font-semibold text-white">
                    Private Records Protected by Access Controls
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-rose-200/90">
                    {lastResponse.redacted_notice.message} Switch to{' '}
                    <span className="font-semibold text-white underline decoration-rose-400/60">
                      Marcus Vance (Security Architect)
                    </span>{' '}
                    at the top right to see restricted security notes.
                  </p>
                </div>
              </div>
            )}

            {/* Conflicting / Outdated Warning */}
            {lastResponse.conflict_alerts.map((alert, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <AlertOctagon className="h-4 w-4" />
                  Heads Up: Conflicting or Outdated Docs Found · {alert.topic}
                </div>
                <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#06080D]/80 p-3 text-slate-300">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Older Note
                    </div>
                    <p className="mt-1 leading-relaxed">{alert.earlier_record}</p>
                  </div>
                  <div className="rounded-xl border border-amber-400/35 bg-[#06080D]/80 p-3 text-amber-100">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Newer Update
                    </div>
                    <p className="mt-1 leading-relaxed">{alert.newer_record}</p>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-amber-200/85">
                  Instead of guessing, CROSSMIND shows both timelines so your team can verify before changing code.
                </p>
              </div>
            ))}

            {/* Main Structured Briefing */}
            <div className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-emerald-500/15 p-1.5 text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Clear Answer From Team Memory</h3>
                    <p className="text-[11px] text-slate-400">
                      Built only from verified internal records
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 font-semibold text-emerald-300">
                    {lastResponse.evidence_traceability_pct}% Sourced
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-slate-300">
                    <Clock className="h-3 w-3 text-cyan-400" /> {lastResponse.latency_ms}ms
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyBrief}
                    className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                  >
                    {copiedBrief ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedBrief ? 'Copied' : 'Copy Brief'}
                  </button>
                </div>
              </div>

              {/* Short TL;DR */}
              <div className="rounded-xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Quick Summary
                </div>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-white">
                  <RichInlineText text={lastResponse.summary_answer} />
                </p>
              </div>

              <div className="rounded-xl border border-sky-500/20 bg-sky-500/[0.06] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                  <History className="h-4 w-4" />
                  Why It Was Built This Way
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  <RichInlineText text={lastResponse.historical_context} />
                </p>
              </div>

              <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                  <FileWarning className="h-4 w-4" />
                  What Happened Last Time (Past Incidents & Lessons)
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  <RichInlineText text={lastResponse.what_happened_previously} />
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <Compass className="h-4 w-4" />
                  Recommended Next Step
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-100">
                  <RichInlineText text={lastResponse.suggested_next_step} />
                </p>
              </div>

              {/* Connected Systems Footer */}
              {lastResponse.related_services.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">Connected Systems:</span>
                    {lastResponse.related_services.map((sid) => (
                      <button
                        key={sid}
                        onClick={() => onJumpToGraph(sid)}
                        className="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-cyan-300 transition hover:border-cyan-400/50 hover:bg-cyan-500/15"
                      >
                        {sid}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => onJumpToGraph(lastResponse.related_services[0])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
                  >
                    See What Could Break <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 5 cols: Supporting Proof & Sources */}
          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-cyan-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Supporting Proof Found ({lastResponse.recalled_memories.length})
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">Ranked by relevance</span>
            </div>

            {lastResponse.recalled_memories.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
                No visible records matched this question for your current access level.
              </div>
            ) : (
              <div className="space-y-3">
                {lastResponse.recalled_memories.map(({ memory, relevance_score }) => {
                  const pct = Math.min(Math.round(relevance_score * 100), 99);
                  return (
                    <div
                      key={memory.id}
                      className={`rounded-2xl border p-4 transition ${
                        memory.is_newly_learned
                          ? 'border-cyan-400/50 bg-cyan-950/25 shadow-lg shadow-cyan-500/15'
                          : 'border-white/10 bg-[#0C101A] hover:border-white/20'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <CategoryBadge category={memory.category} />
                          {memory.is_newly_learned && <NewlyLearnedBadge />}
                          {memory.superseded_by && (
                            <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              Replaced by Newer Doc
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-cyan-300">
                            {pct}% match
                          </span>
                        </div>
                      </div>

                      <h4 className="mt-2.5 text-sm font-semibold text-white">{memory.title}</h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{memory.content}</p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <SourceBadge sourceType={memory.source_type} sourceRef={memory.source_ref} />
                        <ScopeBadge scope={memory.permission_scope} />
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-white/6 pt-2 text-[11px] text-slate-400">
                        <span>Team: {memory.team}</span>
                        <span>Saved {memory.timestamp.slice(0, 10)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <p className="text-sm text-slate-400">
            Pick an example question above or type your own to search team memory.
          </p>
        </div>
      )}
    </div>
  );
};
