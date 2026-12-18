import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  Database,
  GitCompare,
  Layers,
  MessageSquareText,
  Network,
  Settings,
  Shield,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { api } from './api';
import { AskWorkbench } from './components/AskWorkbench';
import { DependencyGraphView } from './components/DependencyGraphView';
import { LearningLabView } from './components/LearningLabView';
import { MemoryBankView } from './components/MemoryBankView';
import { ObservabilityView } from './components/ObservabilityView';
import { SettingsModal } from './components/SettingsModal';
import type {
  AskResponse,
  DependencyEdge,
  ImpactAnalyzeResponse,
  MemoryCategory,
  MemoryRecord,
  MetricsSummary,
  PermissionScope,
  RedactedNotice,
  RuntimeConfig,
  ServiceNode,
  SourceType,
  TelemetryEvent,
  UserRoleProfile,
} from './types';

type TabKey = 'ask' | 'graph' | 'learning' | 'memories' | 'telemetry';

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('ask');
  const [roles, setRoles] = useState<UserRoleProfile[]>([]);
  const [roleId, setRoleId] = useState<string>('dev_payments');

  const [services, setServices] = useState<ServiceNode[]>([]);
  const [edges, setEdges] = useState<DependencyEdge[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('payment-api');

  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [redactedNotice, setRedactedNotice] = useState<RedactedNotice | null>(null);
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>([]);
  const [config, setConfig] = useState<RuntimeConfig | null>(null);

  const [lastAsk, setLastAsk] = useState<AskResponse | null>(null);
  const [askLoading, setAskLoading] = useState(false);

  const [impactResult, setImpactResult] = useState<ImpactAnalyzeResponse | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const refreshMetadata = useCallback(async (activeRole: string) => {
    try {
      const [memRes, metricsRes, telRes, cfgRes] = await Promise.all([
        api.getMemories(activeRole),
        api.getMetrics(),
        api.getTelemetry(30),
        api.getConfig(),
      ]);
      setMemories(memRes.memories);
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
        const initialAsk = await api.ask(
          'Why are we still using the old payment authentication method instead of the new OAuth3 service?',
          'dev_payments'
        );
        setLastAsk(initialAsk);
        setAskLoading(false);

        const initialImpact = await api.analyzeImpact(
          'Update the Payment Intent API v2 response format by nesting transaction_ref_id inside metadata and renaming next_action.',
          'payment-api',
          'lead_eng'
        );
        setImpactResult(initialImpact);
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
    await refreshMetadata(roleId);
    return res.memories_created;
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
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

  const navTabs: { key: TabKey; label: string; hint: string; icon: React.ReactNode; badge?: string }[] = [
    {
      key: 'ask',
      label: 'Ask Team Memory',
      hint: 'Why decisions were made',
      icon: <MessageSquareText className="h-4 w-4" />,
    },
    {
      key: 'graph',
      label: 'Change Impact Map',
      hint: 'See what might break',
      icon: <Network className="h-4 w-4" />,
      badge: 'Core',
    },
    {
      key: 'learning',
      label: 'Live Learning Demo',
      hint: 'Before vs. After',
      icon: <GitCompare className="h-4 w-4" />,
      badge: 'Hindsight',
    },
    {
      key: 'memories',
      label: 'Knowledge Library',
      hint: 'Saved notes & fixes',
      icon: <Database className="h-4 w-4" />,
      badge: metrics ? String(metrics.total_memories) : undefined,
    },
    {
      key: 'telemetry',
      label: 'Trust & Activity',
      hint: 'Privacy & accuracy',
      icon: <Activity className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#05070C] bg-aurora text-slate-100">
      {/* Sticky Top Command Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#05070C]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-400 to-indigo-600 text-slate-950 shadow-lg shadow-cyan-500/25">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-base font-extrabold tracking-tight text-white">
                  CROSSMIND AI
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  LIVE MEMORY ON
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Team Memory &amp; Change Impact Assistant · VelocePay Systems
              </p>
            </div>
          </div>

          {/* Right Controls: Role Switcher + Settings */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#0C101A] px-3 py-2"
              title="Switch team member role to see how private notes are protected"
            >
              <UserCheck className="h-4 w-4 text-cyan-400" />
              <span className="text-xs text-slate-400">Viewing as:</span>
              <select
                value={roleId}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="cursor-pointer bg-transparent text-xs font-semibold text-white outline-none"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id} className="bg-[#0C101A] text-slate-100">
                    {r.name} ({r.title})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#0C101A] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
            >
              <Settings className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">Connect Cloud AI</span>
            </button>
          </div>
        </div>

        {/* Navigation Rail */}
        <div className="border-t border-white/8 bg-[#080B12]/90">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
            <nav className="flex flex-wrap items-center gap-1.5 py-2">
              {navTabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    title={tab.hint}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-white/[0.1] text-white shadow-inner ring-1 ring-white/20'
                        : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                    }`}
                  >
                    <span className={active ? 'text-cyan-400' : 'text-slate-500'}>{tab.icon}</span>
                    <span>{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active
                            ? 'bg-cyan-400/20 text-cyan-200'
                            : 'bg-white/[0.07] text-slate-400'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="hidden items-center gap-3 text-xs text-slate-400 xl:flex">
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                Access: {currentRole.team}
              </span>
              {metrics?.newly_learned_count ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-0.5 text-xs font-semibold text-cyan-200">
                  <Sparkles className="h-3 w-3" /> {metrics.newly_learned_count} learned today
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-6">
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
              className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-cyan-400/40"
            >
              <div>
                <div className="text-[11px] font-medium text-slate-400">Saved Team Notes</div>
                <div className="mt-0.5 font-display text-lg font-extrabold text-white">
                  {metrics.total_memories} Memories
                </div>
              </div>
              <Database className="h-5 w-5 text-cyan-400/80" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('graph')}
              className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-indigo-400/40"
            >
              <div>
                <div className="text-[11px] font-medium text-slate-400">Mapped System Links</div>
                <div className="mt-0.5 font-display text-lg font-extrabold text-white">
                  {metrics.services_count} Apps · {metrics.edges_count} Links
                </div>
              </div>
              <Layers className="h-5 w-5 text-indigo-400/80" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('telemetry')}
              className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-emerald-400/40"
            >
              <div>
                <div className="text-[11px] font-medium text-slate-400">Proof-Backed Answers</div>
                <div className="mt-0.5 font-display text-lg font-extrabold text-emerald-300">
                  {metrics.answer_traceability_pct}% Verified
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-400/80" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('learning')}
              className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 text-left transition hover:border-cyan-400/40"
            >
              <div>
                <div className="text-[11px] font-medium text-slate-400">New Lessons Learned</div>
                <div className="mt-0.5 font-display text-lg font-extrabold text-cyan-300">
                  {metrics.newly_learned_count} Live Updates
                </div>
              </div>
              <Sparkles className="h-5 w-5 text-cyan-300/80" />
            </button>
          </div>
        )}

        {activeTab === 'ask' && (
          <AskWorkbench
            currentRole={currentRole}
            onAsk={handleAsk}
            lastResponse={lastAsk}
            loading={askLoading}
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
          />
        )}

        {activeTab === 'learning' && (
          <LearningLabView
            onAskQuery={(q) => handleAsk(q)}
            onConfirmIncident={handleConfirmIncident}
            onResetDemo={handleResetDemo}
          />
        )}

        {activeTab === 'memories' && (
          <MemoryBankView
            memories={memories}
            redactedNotice={redactedNotice}
            services={services}
            onIngest={handleIngest}
          />
        )}

        {activeTab === 'telemetry' && (
          <ObservabilityView metrics={metrics} telemetry={telemetry} />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={config}
        onSaveConfig={async (payload) => {
          const updated = await api.updateConfig(payload);
          setConfig(updated);
          await refreshMetadata(roleId);
        }}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}

export default App;
