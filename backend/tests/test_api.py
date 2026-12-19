from __future__ import annotations

import os
import tempfile

from fastapi.testclient import TestClient

from app.hindsight_engine import HindsightMemoryEngine
from app.main import app, dependency_engine, memory_engine, synthesis_service


def _use_temp_db() -> None:
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".db")
    tmp.close()
    engine = HindsightMemoryEngine(db_path=tmp.name)
    memory_engine.db_path = engine.db_path
    memory_engine._init_db()
    dependency_engine.memory_engine = memory_engine
    synthesis_service.memory_engine = memory_engine


def test_health_and_seed() -> None:
    _use_temp_db()
    client = TestClient(app)
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    mem_res = client.get("/api/memories?role_id=sec_arch")
    assert mem_res.status_code == 200
    assert mem_res.json()["count"] >= 10


def test_permission_aware_filtering() -> None:
    _use_temp_db()
    client = TestClient(app)

    # New hire should have security_restricted HSM record redacted when querying HSM keys
    res_hire = client.post(
        "/api/ask",
        json={"query": "Can we rotate HSM keys for payment-auth with cloud KMS?", "role_id": "new_hire"},
    )
    assert res_hire.status_code == 200
    data_hire = res_hire.json()
    assert data_hire["redacted_notice"] is not None
    assert data_hire["redacted_notice"]["count"] >= 1
    assert all(item["memory"]["id"] != "mem-009" for item in data_hire["recalled_memories"])

    # Security architect should see mem-009
    res_sec = client.post(
        "/api/ask",
        json={"query": "Can we rotate HSM keys for payment-auth with cloud KMS?", "role_id": "sec_arch"},
    )
    assert res_sec.status_code == 200
    data_sec = res_sec.json()
    assert any(item["memory"]["id"] == "mem-009" for item in data_sec["recalled_memories"])


def test_dependency_intelligence_blast_radius() -> None:
    _use_temp_db()
    client = TestClient(app)
    res = client.post(
        "/api/impact/analyze",
        json={
            "proposed_change": "Rename transaction_ref_id and flatten response payload on Payment Intent API v2",
            "target_service_id": "payment-api",
            "role_id": "lead_eng",
        },
    )
    assert res.status_code == 200
    data = res.json()
    affected_ids = {item["service"]["id"] for item in data["affected_services"]}
    assert "checkout-web" in affected_ids
    assert "analytics-stream" in affected_ids
    assert "reconciliation-svc" in affected_ids
    assert data["confirmed_count"] >= 2
    assert data["inferred_count"] >= 1


def test_before_after_hindsight_learning() -> None:
    _use_temp_db()
    client = TestClient(app)
    query = "Should we route a new 15k writes/sec batch settlement job directly through PgBouncer to ledger-db?"

    before_res = client.post("/api/ask", json={"query": query, "role_id": "lead_eng"})
    assert before_res.status_code == 200
    before_data = before_res.json()
    assert not any(r["memory"]["is_newly_learned"] for r in before_data["recalled_memories"])

    confirm_res = client.post(
        "/api/incidents/confirm",
        json={
            "title": "PgBouncer Pool Exhaustion During High-Throughput Settlement",
            "service_id": "settlement-batch",
            "team": "Core Payments",
            "symptom": "Transaction pool saturated at 14k writes/sec causing 503 timeouts",
            "root_cause": "Direct synchronous batch writes through PgBouncer exhausted ledger-db locks",
            "resolution": "Introduced Redis/Kafka micro-batching buffer with 250-row chunked commits",
            "recommendation_update": "Do NOT route >10k writes/sec directly through PgBouncer to ledger-db; buffer via Kafka micro-batching first.",
            "severity": "P1",
        },
    )
    assert confirm_res.status_code == 200

    after_res = client.post("/api/ask", json={"query": query, "role_id": "lead_eng"})
    assert after_res.status_code == 200
    after_data = after_res.json()
    assert any(r["memory"]["is_newly_learned"] for r in after_data["recalled_memories"])
    assert "micro-batching" in after_data["suggested_next_step"].lower() or "pgbouncer" in after_data["suggested_next_step"].lower()


def test_pr_safety_gate_timeline_and_onboarding() -> None:
    _use_temp_db()
    client = TestClient(app)

    pr_res = client.post(
        "/api/pr/review",
        json={
            "pr_title": "PR #2104: Nest transaction_ref_id under metadata in Payment Intent API v2",
            "author": "elena.rostova",
            "changed_files": ["services/payment_api/schemas.py", "services/payment_api/routes.py"],
            "diff_snippet": "- return {'transaction_ref_id': ref_id}\n+ return {'metadata': {'transaction_ref_id': ref_id}}",
            "role_id": "lead_eng",
        },
    )
    assert pr_res.status_code == 200
    pr_data = pr_res.json()
    assert pr_data["risk_score"] >= 50
    assert "CROSSMIND AI" in pr_data["github_comment_markdown"]

    tl_res = client.get("/api/timeline?role_id=lead_eng")
    assert tl_res.status_code == 200
    assert tl_res.json()["count"] >= 9

    ob_res = client.get("/api/onboarding/new_hire")
    assert ob_res.status_code == 200
    ob_data = ob_res.json()
    assert ob_data["redacted_notice"] is not None
    assert len(ob_data["top_rules"]) >= 1


def test_counterfactual_replay_compare() -> None:
    _use_temp_db()
    client = TestClient(app)
    res = client.post(
        "/api/replay/compare",
        json={
            "proposed_change": "Replace legacy HMAC-SHA256 payment auth with OAuth3 JWT tokens",
            "target_service_id": "payment-auth",
            "role_id": "lead_eng",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["without_memory"]["verdict"] == "APPROVE"
    assert data["with_hindsight"]["verdict"] in ("WARN", "BLOCK")
    assert data["with_hindsight"]["risk_score"] > data["without_memory"]["risk_score"]
    assert len(data["with_hindsight"]["citations"]) >= 1


