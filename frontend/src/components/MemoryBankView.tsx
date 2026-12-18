import React, { useMemo, useState } from 'react';
import { Database, Lock, Plus, Search, Sparkles } from 'lucide-react';
import type {
  MemoryCategory,
  MemoryRecord,
  PermissionScope,
  RedactedNotice,
  ServiceNode,
  SourceType,
} from '../types';
import {
  CATEGORY_META,
  CategoryBadge,
  NewlyLearnedBadge,
  RichInlineText,
  SCOPE_LABELS,
  ScopeBadge,
  SourceBadge,
} from './BadgeHelpers';

interface MemoryBankViewProps {
  memories: MemoryRecord[];
  redactedNotice?: RedactedNotice | null;
  services: ServiceNode[];
  onIngest: (payload: {
    title: string;
    raw_text: string;
    source_type: SourceType;
    source_ref: string;
    source_author: string;
    team: string;
    service_ids: string[];
    permission_scope: PermissionScope;
    category?: MemoryCategory;
  }) => Promise<MemoryRecord>;
}

export const MemoryBankView: React.FC<MemoryBankViewProps> = ({
  memories,
  redactedNotice,
  services,
  onIngest,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showIngest, setShowIngest] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('PR-2019: Prevent Duplicate Payments During Mobile Retries');
  const [rawText, setRawText] = useState(
    'Checkout Web App now generates a unique retry key before calling Payment Intent API v2 so flaky mobile connections never charge a customer twice.'
  );
  const [sourceType, setSourceType] = useState<SourceType>('github_pr');
  const [sourceRef, setSourceRef] = useState('PR-2019 · checkout-web');
  const [team, setTeam] = useState('Checkout UI');
  const [serviceId, setServiceId] = useState('checkout-web');
  const [scope, setScope] = useState<PermissionScope>('engineering');

  const filtered = useMemo(() => {
    return memories.filter((m) => {
      if (selectedCat !== 'all' && m.category !== selectedCat) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const blob = `${m.title} ${m.content} ${m.source_ref} ${m.team} ${m.tags.join(' ')}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [memories, selectedCat, searchTerm]);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !rawText.trim()) return;
    setSubmitting(true);
    try {
      await onIngest({
        title: title.trim(),
        raw_text: rawText.trim(),
        source_type: sourceType,
        source_ref: sourceRef.trim() || 'TEAM-NOTE',
        source_author: `${team} Lead`,
        team,
        service_ids: [serviceId],
        permission_scope: scope,
      });
      setShowIngest(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Controls */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Database className="h-4 w-4" />
            Saved Knowledge Library ({memories.length} notes visible to you)
          </div>
          <p className="mt-1 text-sm text-slate-300">
            Everything CROSSMIND remembers from code updates, design docs, team chats, and past outages.
          </p>
        </div>

        <button
          onClick={() => setShowIngest((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          {showIngest ? 'Close Form' : 'Add Team Note or Update'}
        </button>
      </div>

      {/* Add Knowledge Drawer */}
      {showIngest && (
        <form
          onSubmit={handleIngest}
          className="glass-panel rounded-2xl border-cyan-500/35 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-200">
            <Sparkles className="h-4 w-4" />
            Save New Knowledge Into Team Memory
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Document or Ticket ID</label>
              <input
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Where It Came From</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100"
              >
                <option value="github_pr">Code Change (GitHub PR)</option>
                <option value="adr">Design Decision Doc</option>
                <option value="incident">Incident / Outage Report</option>
                <option value="teams_chat">Team Chat Decision</option>
                <option value="jira">Task Ticket (Jira)</option>
                <option value="sharepoint">Team Wiki / SharePoint</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Related System</label>
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Who Can See This?</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as PermissionScope)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100"
              >
                <option value="public_org">{SCOPE_LABELS.public_org}</option>
                <option value="engineering">{SCOPE_LABELS.engineering}</option>
                <option value="payments_core">{SCOPE_LABELS.payments_core}</option>
                <option value="security_restricted">{SCOPE_LABELS.security_restricted}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Summary of Decision, Fix, or Observation (automatically categorized)
            </label>
            <textarea
              rows={3}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>Owning Team:</span>
              <input
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="rounded-lg border border-white/12 bg-[#06080D] px-2.5 py-1 text-xs text-slate-200"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save to Team Memory'}
            </button>
          </div>
        </form>
      )}

      {/* Redaction Notice */}
      {redactedNotice && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-100">
          <Lock className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{redactedNotice.message}</span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['all', 'world_fact', 'experience', 'opinion_rationale', 'observation'] as const).map(
            (cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCat(cat)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCat === cat
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/10 bg-[#0C101A] text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'all' ? 'All Notes' : CATEGORY_META[cat].label}
              </button>
            )
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search notes, teams, or keywords..."
            className="w-full rounded-xl border border-white/12 bg-[#0C101A] py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-cyan-400/50"
          />
        </div>
      </div>

      {/* Memory Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((mem) => (
          <div
            key={mem.id}
            className={`rounded-2xl border p-5 transition ${
              mem.is_newly_learned
                ? 'border-cyan-400/50 bg-cyan-950/20 shadow-lg shadow-cyan-500/10'
                : 'border-white/10 bg-[#0C101A] hover:border-white/20'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <CategoryBadge category={mem.category} />
                {mem.is_newly_learned && <NewlyLearnedBadge />}
                {mem.superseded_by && (
                  <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    Replaced by Newer Doc
                  </span>
                )}
              </div>
              <ScopeBadge scope={mem.permission_scope} />
            </div>

            <h3 className="mt-3 text-sm font-bold text-white">{mem.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              <RichInlineText text={mem.content} />
            </p>
            {mem.outcome && (
              <p className="mt-2.5 rounded-xl border border-white/8 bg-[#06080D]/80 px-3 py-2 text-[11px] text-slate-300">
                <span className="font-semibold text-white">Result:</span>{' '}
                <RichInlineText text={mem.outcome} />
              </p>
            )}

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
              <SourceBadge sourceType={mem.source_type} sourceRef={mem.source_ref} />
              <span className="text-[11px] text-slate-400">
                {mem.team} · {mem.timestamp.slice(0, 10)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
