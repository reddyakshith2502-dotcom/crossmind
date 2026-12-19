import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  GitPullRequest,
  MessageSquareText,
  Network,
  Search,
  Server,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { ServiceNode, UserRoleProfile } from '../types';

export type CommandTabKey = 'ask' | 'graph' | 'pr_gate' | 'learning' | 'memories' | 'telemetry';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  roles: UserRoleProfile[];
  services: ServiceNode[];
  onNavigateTab: (tab: CommandTabKey) => void;
  onSelectRole: (roleId: string) => void;
  onRunQuestion: (q: string) => void;
  onInspectService: (serviceId: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  roles,
  services,
  onNavigateTab,
  onSelectRole,
  onRunQuestion,
  onInspectService,
}) => {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (open) setSearch('');
  }, [open]);

  const items = useMemo(() => {
    const list: {
      id: string;
      group: string;
      label: string;
      sub: string;
      icon: React.ReactNode;
      action: () => void;
    }[] = [
      {
        id: 'tab-ask',
        group: 'Navigate',
        label: 'Go to Ask Team Memory',
        sub: 'Search why technical decisions were made',
        icon: <MessageSquareText className="h-4 w-4 text-cyan-400" />,
        action: () => onNavigateTab('ask'),
      },
      {
        id: 'tab-graph',
        group: 'Navigate',
        label: 'Go to Change Impact Map',
        sub: 'Simulate what breaks before changing code',
        icon: <Network className="h-4 w-4 text-indigo-400" />,
        action: () => onNavigateTab('graph'),
      },
      {
        id: 'tab-pr',
        group: 'Navigate',
        label: 'Go to PR Safety Gate',
        sub: 'Scan code diffs & generate GitHub review comments',
        icon: <GitPullRequest className="h-4 w-4 text-emerald-400" />,
        action: () => onNavigateTab('pr_gate'),
      },
      {
        id: 'tab-learn',
        group: 'Navigate',
        label: 'Go to Live Learning Demo',
        sub: 'Watch Before vs. After incident learning',
        icon: <Sparkles className="h-4 w-4 text-amber-400" />,
        action: () => onNavigateTab('learning'),
      },
      {
        id: 'q-auth',
        group: 'Quick Questions',
        label: 'Why keep the old payment login method?',
        sub: 'Run question in Ask Team Memory',
        icon: <Sparkles className="h-4 w-4 text-cyan-300" />,
        action: () =>
          onRunQuestion(
            'Why are we still using the old payment authentication method instead of the new OAuth3 service?'
          ),
      },
      {
        id: 'q-hsm',
        group: 'Quick Questions',
        label: 'Test Security Permission Gate (HSM Keys)',
        sub: 'Check restricted note protection',
        icon: <Sparkles className="h-4 w-4 text-rose-400" />,
        action: () => onRunQuestion('Can we automate cloud KMS rotation for Payment Auth HSM keys?'),
      },
    ];

    roles.forEach((r) => {
      list.push({
        id: `role-${r.id}`,
        group: 'Switch Role',
        label: `Switch to ${r.name} (${r.title})`,
        sub: `Team: ${r.team}`,
        icon: <UserCheck className="h-4 w-4 text-sky-400" />,
        action: () => onSelectRole(r.id),
      });
    });

    services.forEach((s) => {
      list.push({
        id: `svc-${s.id}`,
        group: 'Inspect System',
        label: `${s.name} (${s.team})`,
        sub: `Owner: ${s.owner}`,
        icon: <Server className="h-4 w-4 text-teal-400" />,
        action: () => onInspectService(s.id),
      });
    });

    if (!search.trim()) return list.slice(0, 12);
    const q = search.toLowerCase();
    return list.filter((it) => `${it.group} ${it.label} ${it.sub}`.toLowerCase().includes(q));
  }, [search, roles, services, onNavigateTab, onSelectRole, onRunQuestion, onInspectService]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 pt-[12vh] p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0B0F19] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-cyan-400" />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Jump to a screen, switch role, inspect a service, or ask a question..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No matching commands found.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white">{item.label}</div>
                    <div className="text-[11px] text-slate-400">
                      {item.group} · {item.sub}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/8 bg-[#070A11] px-4 py-2 text-[11px] text-slate-500">
          <span>Pro Command Bar</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
};
