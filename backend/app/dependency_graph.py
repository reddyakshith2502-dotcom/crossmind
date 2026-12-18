from __future__ import annotations

import time
import uuid
from collections import deque
from typing import Optional

from app.hindsight_engine import HindsightMemoryEngine, _now_iso
from app.models import (
    AffectedServiceImpact,
    DependencyEdge,
    ImpactAnalyzeResponse,
    ServiceNode,
    TelemetryEvent,
)


class DependencyIntelligenceEngine:
    """
    Cross-team service dependency graph analyzer.
    Computes multi-hop blast radius, separates verified vs. inferred vs. unconfirmed edges,
    and attaches historical Hindsight memory evidence for proposed changes.
    """

    def __init__(self, memory_engine: HindsightMemoryEngine) -> None:
        self.memory_engine = memory_engine

    def _infer_target_service(
        self, proposed_change: str, explicit_id: Optional[str], services: list[ServiceNode]
    ) -> ServiceNode:
        by_id = {s.id: s for s in services}
        if explicit_id and explicit_id in by_id:
            return by_id[explicit_id]

        text = proposed_change.lower()
        keyword_map: list[tuple[list[str], str]] = [
            (["payment-auth", "auth", "oauth", "hmac", "signature", "token", "hsm"], "payment-auth"),
            (["payment-api", "payment intent", "response", "payload", "authorize", "schema", "/v2/payments"], "payment-api"),
            (["ledger-db", "ledger", "postgres", "pgbouncer", "database", "migration"], "ledger-db"),
            (["settlement", "batch", "payout", "15k", "worker"], "settlement-batch"),
            (["reconciliation", "clearing", "t+0", "t+1"], "reconciliation-svc"),
            (["analytics", "telemetry", "flink", "clickhouse"], "analytics-stream"),
            (["gateway", "envoy", "ingress", "rate limit"], "api-gateway"),
            (["checkout", "frontend", "sdk", "ui"], "checkout-web"),
        ]
        for keywords, sid in keyword_map:
            if any(kw in text for kw in keywords):
                return by_id[sid]

        return by_id["payment-api"]

    async def analyze_impact(
        self,
        proposed_change: str,
        target_service_id: Optional[str] = None,
        role_id: str = "lead_eng",
    ) -> ImpactAnalyzeResponse:
        t0 = time.perf_counter()
        services = self.memory_engine.get_services()
        edges = self.memory_engine.get_edges()
        by_id = {s.id: s for s in services}

        target = self._infer_target_service(proposed_change, target_service_id, services)

        # Recall relevant historical memories for the proposed change + target service
        recalled, redacted_notice, _ = await self.memory_engine.recall(
            query=f"{target.name} {target.id} {proposed_change}",
            role_id=role_id,
            limit=6,
        )

        # Build undirected/bidirectional blast radius traversal up to 2 hops
        # Outgoing edges represent consumers/downstream dependencies; incoming edges represent callers/providers affected by contract changes
        adj: dict[str, list[tuple[str, DependencyEdge, str]]] = {s.id: [] for s in services}
        for e in edges:
            adj[e.source].append((e.target, e, "downstream"))
            adj[e.target].append((e.source, e, "upstream"))

        visited: dict[str, int] = {target.id: 0}
        queue: deque[str] = deque([target.id])
        discovered: list[tuple[ServiceNode, DependencyEdge, int, str]] = []
        seen_pairs: set[str] = set()

        while queue:
            curr = queue.popleft()
            dist = visited[curr]
            if dist >= 2:
                continue
            for neighbor_id, edge, direction in adj.get(curr, []):
                if neighbor_id == target.id:
                    continue
                if neighbor_id not in seen_pairs:
                    seen_pairs.add(neighbor_id)
                    discovered.append((by_id[neighbor_id], edge, dist + 1, direction))
                if neighbor_id not in visited:
                    visited[neighbor_id] = dist + 1
                    queue.append(neighbor_id)

        affected: list[AffectedServiceImpact] = []
        confirmed_count = 0
        inferred_count = 0
        unconfirmed_count = 0
        reviewers: list[str] = [f"{target.owner} ({target.team})"]
        checklist: list[str] = []

        for svc, edge, hop, direction in discovered:
            if edge.status == "verified":
                confirmed_count += 1
            elif edge.status == "inferred":
                inferred_count += 1
            else:
                unconfirmed_count += 1

            if hop == 1 and edge.status == "verified":
                severity = "high"
            elif hop == 1 or edge.status == "inferred":
                severity = "medium"
            else:
                severity = "low"

            svc_warnings = [
                item.memory
                for item in recalled
                if svc.id in item.memory.service_ids or target.id in item.memory.service_ids
            ][:2]

            why_prefix = "Direct dependency" if hop == 1 else "2-hop transitive impact"
            if edge.status == "inferred":
                why_text = f"{why_prefix} (inferred): {edge.relationship}."
            elif edge.status == "unconfirmed":
                why_text = f"{why_prefix} (unconfirmed): {edge.relationship}."
            else:
                why_text = f"{why_prefix} (verified): {edge.relationship}."

            affected.append(
                AffectedServiceImpact(
                    service=svc,
                    edge=edge,
                    hop_distance=hop,
                    impact_severity=severity,
                    confidence=edge.status,
                    why_affected=why_text,
                    suggested_check=edge.check_recommendation,
                    historical_warnings=svc_warnings,
                )
            )

            reviewer_label = f"{svc.owner} ({svc.team})"
            if reviewer_label not in reviewers and severity in ("high", "medium"):
                reviewers.append(reviewer_label)

            if edge.check_recommendation not in checklist:
                checklist.append(f"[{svc.name}] {edge.check_recommendation}")

        # Sort high -> medium -> low, verified first
        sev_rank = {"high": 0, "medium": 1, "low": 2}
        conf_rank = {"verified": 0, "inferred": 1, "unconfirmed": 2}
        affected.sort(key=lambda a: (a.hop_distance, sev_rank[a.impact_severity], conf_rank[a.confidence]))

        total_impacted = len(affected)
        headline = (
            f"This proposed change to {target.name} may affect {total_impacted} connected service(s) "
            f"({confirmed_count} verified, {inferred_count} inferred, {unconfirmed_count} unconfirmed). "
            f"Review cross-team contracts and historical incident evidence before approving."
        )

        elapsed = round((time.perf_counter() - t0) * 1000, 2)
        self.memory_engine.log_telemetry(
            TelemetryEvent(
                id=f"tel-{uuid.uuid4().hex[:8]}",
                operation="impact_scan",
                summary=f"Blast radius scan on {target.name}: {total_impacted} services flagged",
                category=f"{confirmed_count}v/{inferred_count}i/{unconfirmed_count}u",
                role_id=role_id,
                count=total_impacted,
                latency_ms=elapsed,
                timestamp=_now_iso(),
                mode="Dependency Graph + Hindsight",
            )
        )

        return ImpactAnalyzeResponse(
            proposed_change=proposed_change,
            target_service=target,
            headline_warning=headline,
            confirmed_count=confirmed_count,
            inferred_count=inferred_count,
            unconfirmed_count=unconfirmed_count,
            affected_services=affected,
            required_reviewers=reviewers,
            pre_merge_checklist=checklist[:6],
            relevant_memories=recalled,
            redacted_notice=redacted_notice,
            latency_ms=elapsed,
        )
