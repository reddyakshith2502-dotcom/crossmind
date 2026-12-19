import type {
  AskResponse,
  CounterfactualReplayResponse,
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

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getRoles: () => request<{ roles: UserRoleProfile[] }>('/api/roles'),
  getGraph: () => request<{ services: ServiceNode[]; edges: DependencyEdge[] }>('/api/graph'),
  getMemories: (roleId: string, category?: string, serviceId?: string) => {
    const params = new URLSearchParams({ role_id: roleId });
    if (category && category !== 'all') params.set('category', category);
    if (serviceId) params.set('service_id', serviceId);
    return request<{ memories: MemoryRecord[]; redacted_notice?: RedactedNotice | null; count: number }>(
      `/api/memories?${params.toString()}`
    );
  },
  ask: (query: string, roleId: string, serviceFilter?: string) =>
    request<AskResponse>('/api/ask', {
      method: 'POST',
      body: JSON.stringify({ query, role_id: roleId, service_filter: serviceFilter || null }),
    }),
  analyzeImpact: (proposedChange: string, targetServiceId: string | null, roleId: string) =>
    request<ImpactAnalyzeResponse>('/api/impact/analyze', {
      method: 'POST',
      body: JSON.stringify({
        proposed_change: proposedChange,
        target_service_id: targetServiceId,
        role_id: roleId,
      }),
    }),
  ingestKnowledge: (payload: {
    title: string;
    raw_text: string;
    source_type: SourceType;
    source_ref: string;
    source_author: string;
    team: string;
    service_ids: string[];
    permission_scope: PermissionScope;
    category?: MemoryCategory;
  }, roleId: string) =>
    request<{ status: string; memory: MemoryRecord }>(`/api/knowledge/ingest?role_id=${encodeURIComponent(roleId)}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  confirmIncident: (payload: {
    title: string;
    service_id: string;
    team: string;
    symptom: string;
    root_cause: string;
    resolution: string;
    recommendation_update: string;
    severity: 'P0' | 'P1' | 'P2';
  }, roleId: string) =>
    request<{ status: string; memories_created: MemoryRecord[] }>(
      `/api/incidents/confirm?role_id=${encodeURIComponent(roleId)}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  getTelemetry: (limit = 30) => request<{ events: TelemetryEvent[] }>(`/api/telemetry?limit=${limit}`),
  getMetrics: () => request<MetricsSummary>('/api/metrics'),
  resetDemo: () => request<{ status: string; seeded_memories: number }>('/api/demo/reset', { method: 'POST' }),
  getConfig: () => request<RuntimeConfig>('/api/config'),
  updateConfig: (payload: {
    hindsight_api_url?: string;
    hindsight_api_key?: string;
    hindsight_bank_id?: string;
    groq_api_key?: string;
    groq_model?: string;
  }) =>
    request<RuntimeConfig>('/api/config', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reviewPR: (payload: {
    pr_title: string;
    author: string;
    changed_files: string[];
    diff_snippet: string;
    role_id: string;
  }) =>
    request<PRReviewResponse>('/api/pr/review', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getTimeline: (roleId: string) =>
    request<{ items: TimelineItem[]; redacted_notice?: RedactedNotice | null; count: number }>(
      `/api/timeline?role_id=${encodeURIComponent(roleId)}`
    ),
  getOnboardingBrief: (roleId: string) =>
    request<OnboardingBriefResponse>(`/api/onboarding/${encodeURIComponent(roleId)}`),
  compareReplay: (payload: {
    proposed_change: string;
    target_service_id?: string | null;
    role_id: string;
  }) =>
    request<CounterfactualReplayResponse>('/api/replay/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
