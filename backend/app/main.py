from __future__ import annotations

from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.dependency_graph import DependencyIntelligenceEngine
from app.hindsight_engine import HindsightMemoryEngine
from app.llm_service import SynthesisService
from app.models import (
    AskRequest,
    AskResponse,
    ConfirmIncidentRequest,
    CounterfactualReplayRequest,
    CounterfactualReplayResponse,
    ImpactAnalyzeRequest,
    ImpactAnalyzeResponse,
    IngestKnowledgeRequest,
    OnboardingBriefResponse,
    PRReviewRequest,
    PRReviewResponse,
    RuntimeConfigRequest,
)
from app.pr_reviewer import PRSafetyGateService

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Organizational Memory & Cross-Team Dependency Intelligence Agent powered by Hindsight",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

memory_engine = HindsightMemoryEngine()
dependency_engine = DependencyIntelligenceEngine(memory_engine)
synthesis_service = SynthesisService(memory_engine)
pr_gate_service = PRSafetyGateService(memory_engine, dependency_engine)


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "memory_mode": memory_engine.current_memory_mode(),
    }


@app.get("/api/roles")
def list_roles() -> dict:
    return {"roles": memory_engine.get_roles()}


@app.get("/api/graph")
def get_dependency_graph() -> dict:
    return {
        "services": memory_engine.get_services(),
        "edges": memory_engine.get_edges(),
    }


@app.get("/api/memories")
def list_memories(
    role_id: str = "lead_eng",
    category: Optional[str] = None,
    service_id: Optional[str] = None,
) -> dict:
    memories, redacted = memory_engine.list_memories(
        role_id=role_id, category=category, service_id=service_id
    )
    return {
        "memories": memories,
        "redacted_notice": redacted,
        "count": len(memories),
    }


@app.post("/api/ask", response_model=AskResponse)
async def ask_organization(req: AskRequest) -> AskResponse:
    return await synthesis_service.answer_question(
        query=req.query,
        role_id=req.role_id,
        service_filter=req.service_filter,
    )


@app.post("/api/impact/analyze", response_model=ImpactAnalyzeResponse)
async def analyze_proposed_change(req: ImpactAnalyzeRequest) -> ImpactAnalyzeResponse:
    return await dependency_engine.analyze_impact(
        proposed_change=req.proposed_change,
        target_service_id=req.target_service_id,
        role_id=req.role_id,
    )


@app.post("/api/pr/review", response_model=PRReviewResponse)
async def review_pull_request(req: PRReviewRequest) -> PRReviewResponse:
    return await pr_gate_service.review_pr(req)


@app.get("/api/timeline")
def get_decision_timeline(role_id: str = "lead_eng") -> dict:
    items, redacted = pr_gate_service.get_timeline(role_id=role_id)
    return {"items": items, "redacted_notice": redacted, "count": len(items)}


@app.get("/api/onboarding/{role_id}", response_model=OnboardingBriefResponse)
def get_onboarding_brief(role_id: str) -> OnboardingBriefResponse:
    return pr_gate_service.get_onboarding_brief(role_id=role_id)


@app.post("/api/replay/compare", response_model=CounterfactualReplayResponse)
async def compare_counterfactual_replay(req: CounterfactualReplayRequest) -> CounterfactualReplayResponse:
    return await pr_gate_service.counterfactual_replay(req)


@app.post("/api/knowledge/ingest")
async def ingest_knowledge(req: IngestKnowledgeRequest, role_id: str = "lead_eng") -> dict:
    mem = await memory_engine.ingest_artifact(req, role_id=role_id)
    return {"status": "retained", "memory": mem}


@app.post("/api/incidents/confirm")
async def confirm_incident(req: ConfirmIncidentRequest, role_id: str = "lead_eng") -> dict:
    created = await memory_engine.confirm_incident(req, role_id=role_id)
    return {"status": "learned", "memories_created": created}


@app.get("/api/telemetry")
def get_telemetry(limit: int = 30) -> dict:
    return {"events": memory_engine.get_telemetry(limit=limit)}


@app.get("/api/metrics")
def get_metrics() -> dict:
    return memory_engine.get_metrics_summary()


@app.post("/api/demo/reset")
def reset_demo() -> dict:
    count = memory_engine.reset_demo()
    return {"status": "reset", "seeded_memories": count}


@app.get("/api/config")
def get_runtime_config() -> dict:
    return {
        "hindsight_api_url": memory_engine.runtime_hindsight_url,
        "hindsight_bank_id": memory_engine.runtime_bank_id,
        "hindsight_configured": bool(memory_engine.runtime_hindsight_key),
        "groq_model": memory_engine.runtime_groq_model,
        "groq_configured": bool(memory_engine.runtime_groq_key),
        "memory_mode": memory_engine.current_memory_mode(),
    }


@app.post("/api/config")
def update_runtime_config(req: RuntimeConfigRequest) -> dict:
    if req.hindsight_api_url is not None:
        memory_engine.runtime_hindsight_url = req.hindsight_api_url.strip()
    if req.hindsight_api_key is not None:
        memory_engine.runtime_hindsight_key = req.hindsight_api_key.strip()
    if req.hindsight_bank_id is not None and req.hindsight_bank_id.strip():
        memory_engine.runtime_bank_id = req.hindsight_bank_id.strip()
    if req.groq_api_key is not None:
        memory_engine.runtime_groq_key = req.groq_api_key.strip()
    if req.groq_model is not None and req.groq_model.strip():
        memory_engine.runtime_groq_model = req.groq_model.strip()
    return get_runtime_config()
