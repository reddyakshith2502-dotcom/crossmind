import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  FileCode2,
  GitPullRequest,
  HelpCircle,
  Lightbulb,
  Lock,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Ticket,
} from 'lucide-react';
import type { ConfidenceLevel, MemoryCategory, PermissionScope, SourceType } from '../types';

export const CATEGORY_META: Record<
  MemoryCategory,
  { label: string; shortLabel: string; badgeClass: string; desc: string }
> = {
  world_fact: {
    label: 'Team & System Facts',
    shortLabel: 'System Fact',
    badgeClass: 'bg-sky-500/12 text-sky-300 border-sky-500/30',
    desc: 'Who owns each service and how systems connect',
  },
  experience: {
    label: 'Past Incidents & Fixes',
    shortLabel: 'Past Incident',
    badgeClass: 'bg-rose-500/12 text-rose-300 border-rose-500/30',
    desc: 'Real outages, failed updates, and what fixed them',
  },
  opinion_rationale: {
    label: 'Why We Chose This',
    shortLabel: 'Design Choice',
    badgeClass: 'bg-violet-500/12 text-violet-300 border-violet-500/30',
    desc: 'Architecture choices, trade-offs, and rejected options',
  },
  observation: {
    label: 'Learned Patterns',
    shortLabel: 'Pattern Alert',
    badgeClass: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
    desc: 'Recurring risks and patterns noticed across teams',
  },
};

export const SCOPE_LABELS: Record<PermissionScope, string> = {
  public_org: 'All Staff',
  engineering: 'All Engineers',
  payments_core: 'Payments Team Only',
  security_restricted: 'Security Team Only',
};

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  github_pr: 'Code Change',
  adr: 'Design Doc',
  incident: 'Incident Report',
  teams_chat: 'Team Chat',
  jira: 'Task Ticket',
  sharepoint: 'Team Wiki',
};

export function CategoryBadge({ category }: { category: MemoryCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight ${meta.badgeClass}`}
      title={meta.desc}
    >
      <Lightbulb className="h-3 w-3" />
      {meta.shortLabel}
    </span>
  );
}

export function SourceBadge({ sourceType, sourceRef }: { sourceType: SourceType; sourceRef: string }) {
  const iconMap: Record<SourceType, React.ReactNode> = {
    github_pr: <GitPullRequest className="h-3 w-3 text-emerald-400" />,
    adr: <FileCode2 className="h-3 w-3 text-violet-400" />,
    incident: <ShieldAlert className="h-3 w-3 text-rose-400" />,
    teams_chat: <MessageSquare className="h-3 w-3 text-cyan-400" />,
    jira: <Ticket className="h-3 w-3 text-blue-400" />,
    sharepoint: <BookOpen className="h-3 w-3 text-amber-400" />,
  };

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300"
      title={`Source type: ${SOURCE_TYPE_LABELS[sourceType]}`}
    >
      {iconMap[sourceType]}
      <span className="text-slate-400">{SOURCE_TYPE_LABELS[sourceType]}:</span>
      <span className="truncate max-w-[180px] font-medium text-slate-200">{sourceRef}</span>
    </span>
  );
}

export function ConfidenceBadge({ status }: { status: ConfidenceLevel }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Confirmed Link
      </span>
    );
  }
  if (status === 'inferred') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
        <AlertTriangle className="h-3 w-3" />
        Likely Link (Check First)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-500/35 bg-slate-500/12 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
      <HelpCircle className="h-3 w-3" />
      Unverified Mention
    </span>
  );
}

export function ScopeBadge({ scope }: { scope: PermissionScope }) {
  const styles: Record<PermissionScope, string> = {
    public_org: 'border-slate-700 bg-slate-800/70 text-slate-300',
    engineering: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300',
    payments_core: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-300',
    security_restricted: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${styles[scope]}`}
    >
      {scope === 'security_restricted' ? <Lock className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
      {SCOPE_LABELS[scope]}
    </span>
  );
}

export function NewlyLearnedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-400/15 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-200 shadow-sm shadow-cyan-500/20">
      <Sparkles className="h-2.5 w-2.5" />
      Just Learned
    </span>
  );
}

export function RichInlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={i}
              className="mx-0.5 rounded-md border border-cyan-500/20 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[0.88em] text-cyan-200"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}

export function QuickGuideBadge({ icon, text }: { icon?: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
      {icon || <Compass className="h-3.5 w-3.5 text-cyan-300" />}
      {text}
    </span>
  );
}
