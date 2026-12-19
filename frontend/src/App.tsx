import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Command,
  Database,
  GitCompare,
  GitPullRequest,
  Layers,
  MessageSquareText,
  Moon,
  Network,
  Palette,
  Settings,
  Shield,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from './api';
import { AskWorkbench } from './components/AskWorkbench';
import { Background3D } from './components/Background3D';
import { ByotoneHero } from './components/ByotoneHero';
import { CommandPalette, type CommandTabKey } from './components/CommandPalette';
import { DependencyGraphView } from './components/DependencyGraphView';
import { LearningLabView } from './components/LearningLabView';
import { MemoryBankView } from './components/MemoryBankView';
import { ObservabilityView } from './components/ObservabilityView';
import { PRSafetyGateView } from './components/PRSafetyGateView';
import { SettingsModal } from './components/SettingsModal';
import { COLOR_VARIANTS, type ColorVariant, type ThemeMode } from './theme';
import type {
  AskResponse,
  DependencyEdge,
  ImpactAnalyzeResponse,
  MemoryCategory,
  MemoryRecord,
  MetricsSummary,
  OnboardingBriefResponse,
  PRReviewResponse,
  PermissionScope,
  RedactedNotice,
  RuntimeConfig,
  ServiceNode,
  SourceType,
  TelemetryEvent,
  TimelineItem,
  UserRoleProfile,
} from './types';

type TabKey = CommandTabKey;

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('ask');
  const [roles, setRoles] = useState<UserRoleProfile[]>([]);
  const [roleId, setRoleId] = useState<string>('dev_payments');

  const [services, setServices] = useState<ServiceNode[]>([]);
  const [edges, setEdges] = useState<DependencyEdge[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('payment-api');

  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [onboardingBrief, setOnboardingBrief] = useState<OnboardingBriefResponse | null>(null);
  const [redactedNotice, setRedactedNotice] = useState<RedactedNotice | null>(null);
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([]);
  const [config, setConfig] = useState<RuntimeConfig | null>(null);

  const [lastAsk, setLastAsk] = useState<AskResponse | null>(null);
  const [askLoading, setAskLoading] = useState(false);

  const [impactResult, setImpactResult] = useState<ImpactAnalyzeResponse | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);

  const [prReview, setPrReview] = useState<PRReviewResponse | null>(null);
  const [prLoading, setPrLoading] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('crossmind_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [variant, setVariant] = useState<ColorVariant>(() => {
    const saved = localStorage.getItem('crossmind_variant') as ColorVariant | null;
    return saved && saved in COLOR_VARIANTS ? saved : 'mint';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('crossmind_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', variant);
    localStorage.setItem('crossmind_variant', variant);
  }, [variant]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  const jumpToWorkspace = useCallback((tab?: TabKey) => {
    if (tab) setActiveTab(tab);
    setMenuOpen(false);
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const refreshMetadata = useCallback(async (activeRole: string) => {
    try {
      const [memRes, tlRes, obRes, metricsRes, telRes, cfgRes] = await Promise.all([
        api.getMemories(activeRole),
        api.getTimeline(activeRole),
        api.getOnboardingBrief(activeRole),
        api.getMetrics(),
        api.getTelemetry(30),
        api.getConfig(),
      ]);
      setMemories(memRes.memories);
      setTimeline(tlRes.items);
      setOnboardingBrief(obRes);
      setRedactedNotice(memRes.redacted_notice || null);
      setMetrics(metricsRes);
      setTelemetry(telRes.events);
      setConfig(cfgRes);
      setBannerError(null);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to reach CROSSMIND backend');
    }
  }, []);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [rolesRes, graphRes] = await Promise.all([api.getRoles(), api.getGraph()]);
        setRoles(rolesRes.roles);
        setServices(graphRes.services);
        setEdges(graphRes.edges);
        await refreshMetadata('dev_payments');

        setAskLoading(true);
        const [initialAsk, initialImpact, initialPR] = await Promise.all([
          api.ask(
            'Why are we still using the old payment authentication method instead of the new OAuth3 service?',
            'dev_payments'
          ),
          api.analyzeImpact(
            'Update the Payment Intent API v2 response format by nesting transaction_ref_id inside metadata and renaming next_action.',
            'payment-api',
            'lead_eng'
          ),
          api.reviewPR({
            pr_title: 'PR #2104: Nest transaction_ref_id under metadata in Payment Intent API v2',
            author: 'elena.rostova',
            changed_files: [
              'services/payment_api/schemas/response.py',
              'services/payment_api/routes/authorize.py',
            ],
            diff_snippet:
              '- return {"status": "authorized", "transaction_ref_id": ref_id, "next_action": action}\n+ return {"status": "authorized", "metadata": {"transaction_ref_id": ref_id}, "action_flow": action}',
            role_id: 'lead_eng',
          }),
        ]);
        setLastAsk(initialAsk);
        setImpactResult(initialImpact);
        setPrReview(initialPR);
        setAskLoading(false);
        await refreshMetadata('dev_payments');
      } catch (err) {
        setAskLoading(false);
        setBannerError(err instanceof Error ? err.message : 'Failed to initialize CROSSMIND');
      }
    };
    void bootstrap();
  }, [refreshMetadata]);

  const handleRoleChange = async (newRoleId: string) => {
    setRoleId(newRoleId);
    const chosen = roles.find((r) => r.id === newRoleId);
    if (chosen) showToast(`Switched view to ${chosen.name} (${chosen.title})`);
    await refreshMetadata(newRoleId);
    if (lastAsk?.query) {
      setAskLoading(true);
      try {
        const refreshedAsk = await api.ask(lastAsk.query, newRoleId);
        setLastAsk(refreshedAsk);
      } finally {
        setAskLoading(false);
      }
    }
  };

  const handleAsk = async (query: string) => {
    setAskLoading(true);
    try {
      const res = await api.ask(query, roleId);
      setLastAsk(res);
      await refreshMetadata(roleId);
      return res;
    } finally {
      setAskLoading(false);
    }
  };

  const handleAnalyzeImpact = async (proposedChange: string, targetServiceId: string | null) => {
    setImpactLoading(true);
    try {
      const res = await api.analyzeImpact(proposedChange, targetServiceId, roleId);
      setImpactResult(res);
      if (res.target_service) {
        setSelectedServiceId(res.target_service.id);
      }
      await refreshMetadata(roleId);
      return res;
    } finally {
      setImpactLoading(false);
    }
  };

  const handleReviewPR = async (payload: {
    pr_title: string;
    author: string;
    changed_files: string[];
    diff_snippet: string;
  }) => {
    setPrLoading(true);
    try {
      const res = await api.reviewPR({ ...payload, role_id: roleId });
      setPrReview(res);
      await refreshMetadata(roleId);
      return res;
    } finally {
      setPrLoading(false);
    }
  };

  const handleIngest = async (payload: {
    title: string;
    raw_text: string;
    source_type: SourceType;
    source_ref: string;
    source_author: string;
    team: string;
    service_ids: string[];
    permission_scope: PermissionScope;
    category?: MemoryCategory;
  }) => {
    const res = await api.ingestKnowledge(payload, roleId);
    showToast(`Saved "${res.memory.title}" to Hindsight memory`);
    await refreshMetadata(roleId);
    return res.memory;
  };

  const handleConfirmIncident = async (payload: {
    title: string;
    service_id: string;
    team: string;
    symptom: string;
    root_cause: string;
    resolution: string;
    recommendation_update: string;
    severity: 'P0' | 'P1' | 'P2';
  }) => {
    const res = await api.confirmIncident(payload, roleId);
    showToast('New outage lesson saved to persistent memory');
    await refreshMetadata(roleId);
    return res.memories_created;
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    showToast('Demo memory bank reset to initial baseline');
    await refreshMetadata(roleId);
    if (lastAsk?.query) {
      const refreshed = await api.ask(lastAsk.query, roleId);
      setLastAsk(refreshed);
    }
  };

  const currentRole =
    roles.find((r) => r.id === roleId) ||
    ({
      id: 'dev_payments',
      name: 'Priya Nair',
      title: 'Senior Software Engineer',
      team: 'Core Payments',
      allowed_scopes: ['public_org', 'engineering', 'payments_core'],
      description: '',
    } satisfies UserRoleProfile);

  const navTabs: {
    key: TabKey;
    chapter: string;
    label: string;
    hint: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      key: 'ask',
      chapter: 'A',
      label: 'Ask Team Memory',
      hint: 'Why decisions were made',
      icon: <MessageSquareText className="h-3.5 w-3.5" />,
    },
    {
      key: 'graph',
      chapter: 'B',
      label: 'Change Impact Map',
      hint: 'See what might break in 3D',
      icon: <Network className="h-3.5 w-3.5" />,
      badge: '3D',
    },
    {
      key: 'pr_gate',
      chapter: 'C',
      label: 'PR Safety Gate',
      hint: 'Scan code diffs before merging',
      icon: <GitPullRequest className="h-3.5 w-3.5" />,
      badge: 'Pro',
    },
    {
      key: 'learning',
      chapter: 'D',
      label: 'Live Learning Demo',
      hint: 'Before vs. After',
      icon: <GitCompare className="h-3.5 w-3.5" />,
    },
    {
      key: 'memories',
      chapter: 'E',
      label: 'History & Library',
      hint: 'Timeline, notes & onboarding guide',
      icon: <Database className="h-3.5 w-3.5" />,
      badge: metrics ? String(metrics.total_memories) : undefined,
    },
    {
      key: 'telemetry',
      chapter: 'F',
      label: 'Trust & Activity',
      hint: 'Privacy & accuracy',
      icon: <Activity className="h-3.5 w-3.5" />,
    },
  ];

  const activeChapter = navTabs.find((t) => t.key === activeTab)?.chapter || 'A';

  return (
    <div className="app-shell min-h-screen">
      <Background3D theme={theme} variant={variant} />

      <div className="relative z-10">
        {/* Floating Toast */}
        {toast && (
          <div className="glass-panel fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-main shadow-2xl">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Byotone-Inspired Minimalist Top Bar */}
        <header className="app-header sticky top-0 z-30 border-b backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-8">
            {/* Brand: Dual-Wave Orbital Mark + Wordmark */}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-3 text-left transition hover:opacity-85"
            >
              <svg viewBox="0 0 44 26" className="h-6 w-10 text-main" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="15" cy="13" r="10" />
                <circle cx="29" cy="13" r="10" />
                <path d="M5 13c4-4 8-4 12 0s8 4 12 0 7-4 10 0" strokeLinecap="round" />
              </svg>
              <div>
                <div className="font-display text-sm font-bold tracking-[0.14em] text-main uppercase">
                  CROSSMIND
                </div>
                <div className="hidden font-mono text-[9.5px] uppercase tracking-widest text-muted sm:block">
                  Hindsight · Memory Agent
                </div>
              </div>
            </button>

            {/* Right Studio Controls: 4 Color Swatches + Light/Dark + Role + MENU [A] */}
            <div className="flex items-center gap-2">
              {/* 4 Color Variant Swatches */}
              <div
                className="surface-solid hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 sm:flex"
                title="Choose Color Variant"
              >
                <Palette className="h-3.5 w-3.5 text-muted" />
                {(Object.keys(COLOR_VARIANTS) as ColorVariant[]).map((key) => {
                  const cfg = COLOR_VARIANTS[key];
                  const active = variant === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setVariant(key);
                        showToast(`Palette switched to ${cfg.name}`);
                      }}
                      title={`${cfg.name} (${cfg.tagline})`}
                      className={`h-4 w-4 rounded-full transition-transform ${
                        active ? 'scale-110 ring-2 ring-white/60' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${cfg.swatchA}, ${cfg.swatchB})`,
                      }}
                    />
                  );
                })}
              </div>

              {/* Light / Dark Toggle */}
              <button
                type="button"
                onClick={() => {
                  const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
                  setTheme(next);
                  showToast(`Switched to ${next === 'light' ? 'Light Ivory' : 'Dark Charcoal'} theme`);
                }}
                className="surface-solid inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-main transition hover:border-white/30"
                title="Toggle Light / Dark Theme"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-300" />
                    <span className="hidden md:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-600" />
                    <span className="hidden md:inline">Dark</span>
                  </>
                )}
              </button>

              {/* Active Role Selector */}
              <div
                className="surface-solid hidden items-center gap-1.5 rounded-full px-3 py-1.5 lg:flex"
                title="Switch role to test access control"
              >
                <UserCheck className="h-3.5 w-3.5" style={{ color: 'var(--accent-hero)' }} />
                <select
                  value={roleId}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="max-w-[160px] cursor-pointer truncate bg-transparent font-mono text-[11px] font-semibold text-main outline-none"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id} className="bg-[#0c0d0f] text-slate-100">
                      {r.name} · {r.team}
                    </option>
                  ))}
                </select>
              </div>

              {/* Byotone MENU + Circular Chapter Badge */}
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2.5 rounded-full pl-2 pr-1 py-1 font-mono text-xs font-bold uppercase tracking-widest text-main transition hover:opacity-85"
              >
                <span>MENU</span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full border font-mono text-xs font-bold"
                  style={{
                    borderColor: 'var(--accent-hero)',
                    color: 'var(--accent-hero)',
                  }}
                >
                  {activeChapter}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Byotone-Style Full Chapter MENU Overlay */}
        {menuOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-end bg-black/70 p-4 pt-20 backdrop-blur-md"
            onClick={() => setMenuOpen(false)}
          >
            <div
              className="glass-panel w-full max-w-md rounded-2xl p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-mono text-xs uppercase tracking-widest text-muted">
                  Chapter Index // Navigation
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-1 text-muted hover:text-main"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                {navTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => jumpToWorkspace(tab.key)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                      activeTab === tab.key
                        ? 'accent-badge font-semibold'
                        : 'surface-pill text-main hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold">[{tab.chapter}]</span>
                      <div>
                        <div className="text-sm font-semibold">{tab.label}</div>
                        <div className="text-[11px] text-muted">{tab.hint}</div>
                      </div>
                    </div>
                    {tab.badge && (
                      <span className="font-mono text-[10px] uppercase tracking-wider">{tab.badge}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* Mobile-friendly Role + Color + Quick Actions inside Menu */}
              <div className="space-y-3 border-t border-white/10 pt-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Viewing Role
                  </label>
                  <select
                    value={roleId}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className="surface-inset mt-1.5 w-full rounded-xl px-3 py-2 text-xs font-semibold text-main outline-none"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id} className="bg-[#0c0d0f] text-slate-100">
                        {r.name} ({r.title})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                    Color Variant
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(Object.keys(COLOR_VARIANTS) as ColorVariant[]).map((key) => {
                      const cfg = COLOR_VARIANTS[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setVariant(key);
                            showToast(`Palette switched to ${cfg.name}`);
                          }}
                          className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-medium ${
                            variant === key ? 'accent-badge' : 'surface-inset text-main'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full"
                            style={{ background: `linear-gradient(135deg, ${cfg.swatchA}, ${cfg.swatchB})` }}
                          />
                          <span className="truncate">{cfg.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setCmdOpen(true);
                    }}
                    className="surface-inset flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-mono text-xs text-main"
                  >
                    <Command className="h-3.5 w-3.5" /> Quick Jump (Ctrl+K)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setSettingsOpen(true);
                    }}
                    className="surface-inset flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-mono text-xs text-main"
                  >
                    <Settings className="h-3.5 w-3.5" /> Cloud AI
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BYOTONE-INSPIRED HERO EXPERIENCE */}
        <ByotoneHero
          variant={variant}
          memoryCount={metrics?.total_memories || memories.length || 10}
          servicesCount={metrics?.services_count || services.length || 8}
          edgesCount={metrics?.edges_count || edges.length || 10}
          onPrimaryAction={() => jumpToWorkspace('ask')}
          onSecondaryAction={() => jumpToWorkspace('graph')}
          onCompareAction={() => jumpToWorkspace('learning')}
          onScrollToWorkspace={() => jumpToWorkspace()}
        />

        {/* INTERACTIVE WORKSPACE STUDIO */}
        <div ref={workspaceRef} className="app-subnav border-t">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
            <nav className="flex flex-wrap items-center gap-1.5 py-2.5">
              {navTabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    title={tab.hint}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                      active
                        ? 'accent-primary-pill font-bold'
                        : 'surface-pill text-main hover:border-white/25'
                    }`}
                  >
                    <span className="font-mono text-[10px]">[{tab.chapter}]</span>
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span className="rounded-full bg-black/20 px-1.5 py-0.5 font-mono text-[9.5px]">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="hidden items-center gap-3 font-mono text-[11px] text-muted xl:flex">
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                {currentRole.team}
              </span>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="surface-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] text-main"
              >
                <Command className="h-3 w-3" /> Ctrl+K
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="surface-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] text-main"
              >
                <Settings className="h-3 w-3" /> Cloud AI
              </button>
            </div>
          </div>
        </div>

        {/* Main Workspace Content */}
        <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 space-y-6">
          {bannerError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              Connection notice: {bannerError}. Ensure the backend server is running on port 8000.
            </div>
          )}

          {/* Compact Executive Live Pulse Bar */}
          {metrics && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab('memories')}
                className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-white/25"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Saved Team Notes
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold text-main">
                    {metrics.total_memories} Memories
                  </div>
                </div>
                <Database className="h-5 w-5" style={{ color: 'var(--accent-hero)' }} />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('graph')}
                className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-white/25"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Mapped System Links
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold text-main">
                    {metrics.services_count} Apps · {metrics.edges_count} Links
                  </div>
                </div>
                <Layers className="h-5 w-5" style={{ color: 'var(--accent-hero)' }} />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pr_gate')}
                className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-white/25"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    PR Safety Gate
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold text-emerald-300">
                    {prReview ? `${prReview.risk_score}/100 Last Scan` : 'Ready'}
                  </div>
                </div>
                <GitPullRequest className="h-5 w-5 text-emerald-400" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('learning')}
                className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-white/25"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    New Lessons Learned
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold" style={{ color: 'var(--accent-hero)' }}>
                    {metrics.newly_learned_count} Live Updates
                  </div>
                </div>
                <Sparkles className="h-5 w-5" style={{ color: 'var(--accent-hero)' }} />
              </button>
            </div>
          )}

          {activeTab === 'ask' && (
            <AskWorkbench
              currentRole={currentRole}
              onAsk={handleAsk}
              lastResponse={lastAsk}
              loading={askLoading}
              theme={theme}
              variant={variant}
              memoryCount={metrics?.total_memories || memories.length || 10}
              newlyLearnedCount={metrics?.newly_learned_count || 0}
              onNotify={showToast}
              onJumpToGraph={(serviceId) => {
                if (serviceId) setSelectedServiceId(serviceId);
                setActiveTab('graph');
              }}
            />
          )}

          {activeTab === 'graph' && (
            <DependencyGraphView
              services={services}
              edges={edges}
              selectedServiceId={selectedServiceId}
              onSelectService={setSelectedServiceId}
              onAnalyzeImpact={handleAnalyzeImpact}
              impactResult={impactResult}
              loading={impactLoading}
              theme={theme}
            />
          )}

          {activeTab === 'pr_gate' && (
            <PRSafetyGateView
              onReviewPR={handleReviewPR}
              reviewResult={prReview}
              loading={prLoading}
              onNotify={showToast}
            />
          )}

          {activeTab === 'learning' && (
            <LearningLabView
              onAskQuery={(q) => handleAsk(q)}
              onConfirmIncident={handleConfirmIncident}
              onCompareReplay={(change, targetId) =>
                api.compareReplay({
                  proposed_change: change,
                  target_service_id: targetId || null,
                  role_id: roleId,
                })
              }
              onResetDemo={handleResetDemo}
            />
          )}

          {activeTab === 'memories' && (
            <MemoryBankView
              memories={memories}
              timeline={timeline}
              onboardingBrief={onboardingBrief}
              redactedNotice={redactedNotice}
              services={services}
              onIngest={handleIngest}
            />
          )}

          {activeTab === 'telemetry' && (
            <ObservabilityView metrics={metrics} telemetry={telemetry} />
          )}
        </main>

        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          roles={roles}
          services={services}
          onNavigateTab={(tab) => jumpToWorkspace(tab)}
          onSelectRole={(id) => void handleRoleChange(id)}
          onRunQuestion={(q) => {
            jumpToWorkspace('ask');
            void handleAsk(q);
          }}
          onInspectService={(sid) => {
            setSelectedServiceId(sid);
            jumpToWorkspace('graph');
          }}
        />

        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          config={config}
          onSaveConfig={async (payload) => {
            const updated = await api.updateConfig(payload);
            setConfig(updated);
            showToast('Cloud integration settings updated');
            await refreshMetadata(roleId);
          }}
          onResetDemo={handleResetDemo}
        />
      </div>
    </div>
  );
}

export default App;
