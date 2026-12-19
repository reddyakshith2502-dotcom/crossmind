from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field

MemoryCategory = Literal["world_fact", "experience", "opinion_rationale", "observation"]
SourceType = Literal["github_pr", "adr", "incident", "teams_chat", "jira", "sharepoint"]
ConfidenceLevel = Literal["verified", "inferred", "unconfirmed"]
PermissionScope = Literal["public_org", "engineering", "payments_core", "security_restricted"]


class UserRoleProfile(BaseModel):
    id: str
    name: str
    title: str
    team: str
    allowed_scopes: list[PermissionScope]
    description: str


class MemoryRecord(BaseModel):
    id: str
    category: MemoryCategory
    title: str
    content: str
    rationale: Optional[str] = None
    outcome: Optional[str] = None
    source_type: SourceType
    source_ref: str
    source_author: str
    timestamp: str
    team: str
    service_ids: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    permission_scope: PermissionScope = "engineering"
    confidence: float = 0.92
    superseded_by: Optional[str] = None
    supersedes: Optional[str] = None
    hindsight_synced: bool = False
    is_newly_learned: bool = False


class ServiceNode(BaseModel):
    id: str
    name: str
    kind: Literal["service", "api", "database", "gateway"]
    team: str
    owner: str
    criticality: Literal["tier-0", "tier-1", "tier-2"]
    description: str
    tech_stack: list[str] = Field(default_factory=list)
    x: float
    y: float


class DependencyEdge(BaseModel):
    id: str
    source: str
    target: str
    relationship: str
    protocol: str
    status: ConfidenceLevel
    evidence_ref: str
    evidence_summary: str
    check_recommendation: str


class RecallTraceItem(BaseModel):
    memory: MemoryRecord
    relevance_score: float
    match_reasons: list[str]


class RedactedNotice(BaseModel):
    count: int
    scopes: list[str]
    message: str


class ConflictAlert(BaseModel):
    topic: str
    earlier_record: str
    newer_record: str
    explanation: str


class AskRequest(BaseModel):
    query: str
    role_id: str = "dev_payments"
    service_filter: Optional[str] = None


class AskResponse(BaseModel):
    query: str
    role: UserRoleProfile
    historical_context: str
    what_happened_previously: str
    suggested_next_step: str
    summary_answer: str
    evidence_traceability_pct: int
    recalled_memories: list[RecallTraceItem]
    redacted_notice: Optional[RedactedNotice] = None
    conflict_alerts: list[ConflictAlert] = Field(default_factory=list)
    related_services: list[str] = Field(default_factory=list)
    engine_mode: str
    latency_ms: float


class ImpactAnalyzeRequest(BaseModel):
    proposed_change: str
    target_service_id: Optional[str] = None
    role_id: str = "lead_eng"


class AffectedServiceImpact(BaseModel):
    service: ServiceNode
    edge: DependencyEdge
    hop_distance: int
    impact_severity: Literal["high", "medium", "low"]
    confidence: ConfidenceLevel
    why_affected: str
    suggested_check: str
    historical_warnings: list[MemoryRecord] = Field(default_factory=list)


class ImpactAnalyzeResponse(BaseModel):
    proposed_change: str
    target_service: Optional[ServiceNode]
    headline_warning: str
    confirmed_count: int
    inferred_count: int
    unconfirmed_count: int
    affected_services: list[AffectedServiceImpact]
    required_reviewers: list[str]
    pre_merge_checklist: list[str]
    relevant_memories: list[RecallTraceItem]
    redacted_notice: Optional[RedactedNotice] = None
    latency_ms: float


class IngestKnowledgeRequest(BaseModel):
    title: str
    raw_text: str
    source_type: SourceType = "teams_chat"
    source_ref: str = "MANUAL-INGEST"
    source_author: str = "Engineering Team"
    team: str = "Core Payments"
    service_ids: list[str] = Field(default_factory=list)
    permission_scope: PermissionScope = "engineering"
    category: Optional[MemoryCategory] = None


class ConfirmIncidentRequest(BaseModel):
    title: str
    service_id: str
    team: str = "Core Payments"
    symptom: str
    root_cause: str
    resolution: str
    recommendation_update: str
    severity: Literal["P0", "P1", "P2"] = "P1"


class RuntimeConfigRequest(BaseModel):
    hindsight_api_url: Optional[str] = None
    hindsight_api_key: Optional[str] = None
    hindsight_bank_id: Optional[str] = None
    groq_api_key: Optional[str] = None
    groq_model: Optional[str] = None


class TelemetryEvent(BaseModel):
    id: str
    operation: Literal["retain", "recall", "reflect", "impact_scan", "permission_filter"]
    summary: str
    category: Optional[str] = None
    role_id: str
    count: int
    latency_ms: float
    timestamp: str
    mode: str


class PRReviewRequest(BaseModel):
    pr_title: str
    author: str = "alex.rivera"
    changed_files: list[str] = Field(default_factory=list)
    diff_snippet: str
    role_id: str = "lead_eng"


class PRReviewResponse(BaseModel):
    pr_title: str
    author: str
    risk_score: int
    verdict: Literal["safe_to_merge", "review_required", "block_until_verified"]
    verdict_label: str
    verdict_summary: str
    detected_services: list[ServiceNode] = Field(default_factory=list)
    affected_services: list[AffectedServiceImpact] = Field(default_factory=list)
    recalled_warnings: list[RecallTraceItem] = Field(default_factory=list)
    required_reviewers: list[str] = Field(default_factory=list)
    action_items: list[str] = Field(default_factory=list)
    github_comment_markdown: str
    redacted_notice: Optional[RedactedNotice] = None
    latency_ms: float


class TimelineItem(BaseModel):
    id: str
    date: str
    year: str
    category: MemoryCategory
    title: str
    summary: str
    impact_note: Optional[str] = None
    team: str
    source_ref: str
    service_ids: list[str] = Field(default_factory=list)
    is_superseded: bool = False
    is_newly_learned: bool = False


class OnboardingBriefResponse(BaseModel):
    role: UserRoleProfile
    welcome_headline: str
    top_rules: list[str]
    critical_traps: list[MemoryRecord]
    key_owners: list[dict[str, str]]
    accessible_count: int
    redacted_notice: Optional[RedactedNotice] = None


class CounterfactualReplayRequest(BaseModel):
    proposed_change: str
    target_service_id: Optional[str] = None
    role_id: str = "lead_eng"


class ReplaySide(BaseModel):
    label: str
    verdict: Literal["APPROVE", "WARN", "BLOCK"]
    risk_score: int
    reasoning: str
    citations: list[str] = Field(default_factory=list)
    blind_spots: list[str] = Field(default_factory=list)
    traceability_pct: int


class CounterfactualReplayResponse(BaseModel):
    proposed_change: str
    target_service_name: str
    without_memory: ReplaySide
    with_hindsight: ReplaySide
    delta_summary: str
    recalled_memories: list[RecallTraceItem] = Field(default_factory=list)
    affected_services_count: int
    redacted_notice: Optional[RedactedNotice] = None
    latency_ms: float

