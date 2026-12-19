import React, { useState } from 'react';
import {
  AlertOctagon,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  GitPullRequest,
  ShieldAlert,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { PRReviewResponse } from '../types';
import { ConfidenceBadge, SourceBadge } from './BadgeHelpers';

interface PRSafetyGateViewProps {
  onReviewPR: (payload: {
    pr_title: string;
    author: string;
    changed_files: string[];
    diff_snippet: string;
  }) => Promise<PRReviewResponse>;
  reviewResult: PRReviewResponse | null;
  loading: boolean;
  onNotify: (msg: string) => void;
}

const PR_PRESETS = [
  {
    label: 'PR #2104 · Change Payment API Fields',
    pr_title: 'PR #2104: Nest transaction_ref_id under metadata in Payment Intent API v2',
    author: 'elena.rostova',
    changed_files: [
      'services/payment_api/schemas/response.py',
      'services/payment_api/routes/authorize.py',
    ],
    diff_snippet: `- return {"status": "authorized", "transaction_ref_id": ref_id, "next_action": action}\n+ return {"status": "authorized", "metadata": {"transaction_ref_id": ref_id}, "action_flow": action}`,
  },
  {
    label: 'PR #2112 · Switch Auth to OAuth3',
    pr_title: 'PR #2112: Replace legacy HMAC x-veloce-sig with OAuth3 JWT bearer check',
    author: 'alex.rivera',
    changed_files: [
      'services/payment_auth/middleware.py',
      'infra/envoy/ext_authz.yaml',
    ],
    diff_snippet: `- verify_hmac_sha256(headers.get("x-veloce-sig"), body)\n+ verify_oauth3_jwt(headers.get("authorization"), jwks_url)`,
  },
  {
    label: 'PR #2119 · Scale Batch Writes 15k/s',
    pr_title: 'PR #2119: Increase Batch Settlement Worker pool concurrency to 15k writes/sec',
    author: 'priya.nair',
    changed_files: [
      'services/settlement_batch/worker.py',
      'infra/pgbouncer/pgbouncer.ini',
    ],
    diff_snippet: `- BATCH_CONCURRENCY = 2000\n+ BATCH_CONCURRENCY = 15000  # Direct PgBouncer writes to ledger-db`,
  },
];

export const PRSafetyGateView: React.FC<PRSafetyGateViewProps> = ({
  onReviewPR,
  reviewResult,
  loading,
  onNotify,
}) => {
  const [prTitle, setPrTitle] = useState(PR_PRESETS[0].pr_title);
  const [author, setAuthor] = useState(PR_PRESETS[0].author);
  const [filesText, setFilesText] = useState(PR_PRESETS[0].changed_files.join('\n'));
  const [diffSnippet, setDiffSnippet] = useState(PR_PRESETS[0].diff_snippet);
  const [copied, setCopied] = useState(false);

  const runPreset = async (preset: (typeof PR_PRESETS)[number]) => {
    setPrTitle(preset.pr_title);
    setAuthor(preset.author);
    setFilesText(preset.changed_files.join('\n'));
    setDiffSnippet(preset.diff_snippet);
    await onReviewPR(preset);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prTitle.trim() || loading) return;
    await onReviewPR({
      pr_title: prTitle.trim(),
      author: author.trim() || 'engineer',
      changed_files: filesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      diff_snippet: diffSnippet,
    });
  };

  const handleCopyComment = async () => {
    if (!reviewResult) return;
    await navigator.clipboard.writeText(reviewResult.github_comment_markdown);
    setCopied(true);
    onNotify('Copied GitHub PR review comment to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const score = reviewResult?.risk_score ?? 0;
  const gaugeColor =
    score >= 70 ? '#f43f5e' : score >= 42 ? '#f59e0b' : '#10b981';
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Header + Presets */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <GitPullRequest className="h-3.5 w-3.5" />
              Automated PR Safety Gate · Pre-Merge Risk Scanner
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold tracking-tight text-white">
              Catch Cross-Team Breakage Inside Any Code Change
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Paste a Pull Request title and code diff below. CROSSMIND checks past incidents, calculates a safety score, and generates a GitHub review comment automatically.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {PR_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => runPreset(p)}
                className="rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-emerald-400/50 hover:bg-emerald-500/12 hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Left Diff Input / Right Automated Gate Verdict */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 5 cols: PR Diff Form */}
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <FileCode2 className="h-4 w-4 text-cyan-400" />
              Pull Request Input
            </div>
            <span className="font-mono text-[11px] text-slate-400">@{author}</span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">Pull Request Title</label>
            <input
              value={prTitle}
              onChange={(e) => setPrTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">Author</label>
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">Changed Files (one per line)</label>
              <textarea
                rows={2}
                value={filesText}
                onChange={(e) => setFilesText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 font-mono text-[11px] text-slate-200 outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">Code Diff Preview</label>
            <textarea
              rows={4}
              value={diffSnippet}
              onChange={(e) => setDiffSnippet(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#06080D] px-3 py-2 font-mono text-[11px] text-slate-200 outline-none focus:border-cyan-400"
            />
            {/* Colorized Diff Preview */}
            <div className="mt-2 overflow-hidden rounded-xl border border-white/8 bg-[#05070B] p-2.5 font-mono text-[11px]">
              {diffSnippet.split('\n').map((line, i) => {
                const isDel = line.trim().startsWith('-');
                const isAdd = line.trim().startsWith('+');
                return (
                  <div
                    key={i}
                    className={`truncate rounded px-2 py-0.5 ${
                      isDel
                        ? 'bg-rose-500/12 text-rose-300'
                        : isAdd
                          ? 'bg-emerald-500/12 text-emerald-300'
                          : 'text-slate-400'
                    }`}
                  >
                    {line || ' '}
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {loading ? 'Scanning PR Against Memory...' : 'Run PR Safety Scan'}
          </button>
        </form>

        {/* Right 7 cols: Risk Gauge + Verdict + Copyable GitHub Review Comment */}
        <div className="space-y-4 xl:col-span-7">
          {reviewResult ? (
            <div className="glass-panel rounded-2xl p-6 space-y-5">
              {/* Risk Gauge + Verdict Header */}
              <div className="flex flex-wrap items-center gap-5 border-b border-white/10 pb-5">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                    <circle
                      cx="48"
                      cy="48"
                      r={radius}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={radius}
                      fill="none"
                      stroke={gaugeColor}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <div className="font-display text-xl font-extrabold text-white">{score}</div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Risk / 100
                    </div>
                  </div>
                </div>

                <div className="flex-1 min-w-[220px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                        reviewResult.verdict === 'block_until_verified'
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                          : reviewResult.verdict === 'review_required'
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                            : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      }`}
                    >
                      {reviewResult.verdict === 'block_until_verified' ? (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      ) : reviewResult.verdict === 'review_required' ? (
                        <AlertOctagon className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      {reviewResult.verdict_label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {reviewResult.latency_ms}ms
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {reviewResult.verdict_summary}
                  </p>
                </div>
              </div>

              {/* Action Items & Reviewers */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#06080D]/80 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Required Checks Before Merge
                  </div>
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                    {reviewResult.action_items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#06080D]/80 p-4 space-y-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
                      <Users className="h-3.5 w-3.5" />
                      Auto-Tagged Team Reviewers
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {reviewResult.required_reviewers.map((r) => (
                        <span
                          key={r}
                          className="rounded-lg border border-indigo-500/35 bg-indigo-500/12 px-2 py-1 text-[11px] font-medium text-indigo-200"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                  {reviewResult.recalled_warnings.length > 0 && (
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Matched Past Lessons
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {reviewResult.recalled_warnings.slice(0, 3).map((w) => (
                          <SourceBadge
                            key={w.memory.id}
                            sourceType={w.memory.source_type}
                            sourceRef={w.memory.source_ref}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Affected Systems Strip */}
              {reviewResult.affected_services.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Connected Systems Flagged ({reviewResult.affected_services.length})
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {reviewResult.affected_services.slice(0, 4).map((a) => (
                      <div
                        key={a.service.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">{a.service.name}</div>
                          <div className="text-[11px] text-slate-400">{a.service.team}</div>
                        </div>
                        <ConfidenceBadge status={a.confidence} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Copy-Ready GitHub PR Comment */}
              <div className="rounded-xl border border-cyan-500/25 bg-[#060911] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-cyan-300">
                    Auto-Generated GitHub PR Review Comment
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyComment}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy Markdown'}
                  </button>
                </div>
                <pre className="mt-2.5 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/8 bg-[#04060A] p-3 font-mono text-[11px] leading-relaxed text-slate-300">
                  {reviewResult.github_comment_markdown}
                </pre>
              </div>
            </div>
          ) : (
            <div className="glass-panel flex h-full items-center justify-center rounded-2xl p-12 text-center text-sm text-slate-400">
              Click <span className="mx-1 font-semibold text-emerald-300">Run PR Safety Scan</span> to evaluate cross-team risk.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
