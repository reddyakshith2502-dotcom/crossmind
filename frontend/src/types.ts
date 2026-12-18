export type MemoryCategory = 'world_fact' | 'experience' | 'opinion_rationale' | 'observation';
export type SourceType = 'github_pr' | 'adr' | 'incident' | 'teams_chat' | 'jira' | 'sharepoint';
export type ConfidenceLevel = 'verified' | 'inferred' | 'unconfirmed';
export type PermissionScope = 'public_org' | 'engineering' | 'payments_core' | 'security_restricted';

export interface UserRoleProfile {
  id: string;
  name: string;
  title: string;
  team: string;
  allowed_scopes: PermissionScope[];
  description: string;
}

export interface MemoryRecord {
  id: string;
  category: MemoryCategory;
  title: string;
  content: string;
  rationale?: string | null;
  outcome?: string | null;
  source_type: SourceType;
  source_ref: string;
  source_author: string;
  timestamp: string;
  team: string;
  service_ids: string[];
  tags: string[];
  permission_scope: PermissionScope;
  confidence: number;
  superseded_by?: string | null;
  supersedes?: string | null;
  hindsight_synced: boolean;
  is_newly_learned: boolean;
}

export interface ServiceNode {
  id: string;
  name: string;
  kind: 'service' | 'api' | 'database' | 'gateway';
  team: string;
  owner: string;
  criticality: 'tier-0' | 'tier-1' | 'tier-2';
  description: string;
  tech_stack: string[];
  x: number;
  y: number;
}

export interface DependencyEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  protocol: string;
  status: ConfidenceLevel;
  evidence_ref: string;
  evidence_summary: string;
  check_recommendation: string;
}

export interface RecallTraceItem {
  memory: MemoryRecord;
  relevance_score: number;
  match_reasons: string[];
}

export interface RedactedNotice {
  count: number;
  scopes: string[];
  message: string;
}

export interface ConflictAlert {
  topic: string;
  earlier_record: string;
  newer_record: string;
  explanation: string;
}

export interface AskResponse {
  query: string;
  role: UserRoleProfile;
  historical_context: string;
  what_happened_previously: string;
  suggested_next_step: string;
  summary_answer: string;
  evidence_traceability_pct: number;
  recalled_memories: RecallTraceItem[];
  redacted_notice?: RedactedNotice | null;
  conflict_alerts: ConflictAlert[];
  related_services: string[];
  engine_mode: string;
  latency_ms: number;
}

export interface AffectedServiceImpact {
  service: ServiceNode;
  edge: DependencyEdge;
  hop_distance: number;
  impact_severity: 'high' | 'medium' | 'low';
  confidence: ConfidenceLevel;
  why_affected: string;
  suggested_check: string;
  historical_warnings: MemoryRecord[];
}

export interface ImpactAnalyzeResponse {
  proposed_change: string;
  target_service?: ServiceNode | null;
  headline_warning: string;
  confirmed_count: number;
  inferred_count: number;
  unconfirmed_count: number;
  affected_services: AffectedServiceImpact[];
  required_reviewers: string[];
  pre_merge_checklist: string[];
  relevant_memories: RecallTraceItem[];
  redacted_notice?: RedactedNotice | null;
  latency_ms: number;
}

export interface TelemetryEvent {
  id: string;
  operation: 'retain' | 'recall' | 'reflect' | 'impact_scan' | 'permission_filter';
  summary: string;
  category?: string | null;
  role_id: string;
  count: number;
  latency_ms: number;
  timestamp: string;
  mode: string;
}

export interface MetricsSummary {
  total_memories: number;
  by_category: Record<MemoryCategory, number>;
  newly_learned_count: number;
  superseded_count: number;
  services_count: number;
  edges_count: number;
  edge_breakdown: {
    verified: number;
    inferred: number;
    unconfirmed: number;
  };
  answer_traceability_pct: number;
  dependency_coverage_pct: number;
  total_operations: number;
  memory_mode: string;
  groq_enabled: boolean;
  hindsight_cloud_enabled: boolean;
}

export interface RuntimeConfig {
  hindsight_api_url: string;
  hindsight_bank_id: string;
  hindsight_configured: boolean;
  groq_model: string;
  groq_configured: boolean;
  memory_mode: string;
}
