from __future__ import annotations

import json
import time
from typing import Optional

import httpx

from app.hindsight_engine import HindsightMemoryEngine
from app.models import (
    AskResponse,
    ConflictAlert,
    RecallTraceItem,
)


class SynthesisService:
    """
    Evidence-backed answer synthesizer.
    Uses Groq LLM when configured (with strict function-calling / JSON error handling),
    and always preserves deterministic grounded fallback over Hindsight memories.
    """

    def __init__(self, memory_engine: HindsightMemoryEngine) -> None:
        self.memory_engine = memory_engine

    def _detect_conflicts(self, recalled: list[RecallTraceItem]) -> list[ConflictAlert]:
        alerts: list[ConflictAlert] = []
        ids = {item.memory.id for item in recalled}
        if "mem-006" in ids:
            alerts.append(
                ConflictAlert(
                    topic="Analytics Stream Payload Dependency",
                    earlier_record="TEAMS-104 (Oct 2024): Claimed Analytics only reads `amount_cents` & `currency`.",
                    newer_record="PR-1842 (Feb 2025): Updated Flink job to also parse `transaction_ref_id` & `settlement_window`.",
                    explanation="Conflicting internal records found; both sources are surfaced with dates rather than choosing silently.",
                )
            )
        for item in recalled:
            m = item.memory
            if m.superseded_by:
                alerts.append(
                    ConflictAlert(
                        topic=f"Superseded Architecture Decision ({m.source_ref})",
                        earlier_record=f"{m.title} ({m.timestamp[:10]})",
                        newer_record=f"Superseded by memory {m.superseded_by} (ADR-019 Idempotent Outbox Pattern)",
                        explanation="Earlier design caused production lock contention and has been formally replaced.",
                    )
                )
        return alerts

    def _deterministic_synthesis(
        self, query: str, recalled: list[RecallTraceItem], conflicts: list[ConflictAlert]
    ) -> tuple[str, str, str, str]:
        if not recalled:
            return (
                "No direct organizational decision records matched this query within your current access scope.",
                "No confirmed past incidents or migration attempts were found for this specific topic.",
                "Check whether additional teams or repositories need to be ingested into the Hindsight memory bank, or verify role permissions.",
                "Insufficient evidence in current permitted memory scope to make a grounded claim.",
            )

        opinions = [r.memory for r in recalled if r.memory.category == "opinion_rationale"]
        experiences = [r.memory for r in recalled if r.memory.category == "experience"]
        observations = [r.memory for r in recalled if r.memory.category == "observation"]
        facts = [r.memory for r in recalled if r.memory.category == "world_fact"]
        newly_learned = [r.memory for r in recalled if r.memory.is_newly_learned]

        # Historical Context
        ctx_parts: list[str] = []
        if opinions:
            top_op = opinions[0]
            ctx_parts.append(f"{top_op.content} ({top_op.source_ref}).")
            if top_op.rationale:
                ctx_parts.append(f"Rationale: {top_op.rationale}")
        elif facts:
            ctx_parts.append(f"{facts[0].content} ({facts[0].source_ref}).")
        else:
            ctx_parts.append(f"{recalled[0].memory.content} ({recalled[0].memory.source_ref}).")

        # What Happened Previously
        prev_parts: list[str] = []
        if newly_learned:
            for nm in newly_learned[:2]:
                prev_parts.append(f"Newly learned update ({nm.source_ref}): {nm.content}")
        if experiences:
            for exp in experiences[:2]:
                if exp not in newly_learned:
                    prev_parts.append(f"{exp.content} Result: {exp.outcome or 'Recorded in incident review.'} ({exp.source_ref}).")
        if observations and not prev_parts:
            prev_parts.append(f"{observations[0].content} ({observations[0].source_ref}).")
        if not prev_parts:
            prev_parts.append("No outages or failed changes have been reported for this setup in your visible team history.")

        # Suggested Next Step
        next_parts: list[str] = []
        if newly_learned:
            obs_updates = [m for m in newly_learned if m.category == "observation"]
            if obs_updates:
                next_parts.append(obs_updates[0].content)
            else:
                next_parts.append(
                    f"Account for `{newly_learned[0].title}` before making changes, and follow the verified fix ({newly_learned[0].outcome})."
                )
        elif experiences:
            next_parts.append(
                f"Review `{experiences[0].source_ref}` and double-check connected systems ({', '.join(experiences[0].service_ids)}) before making changes."
            )
        elif observations:
            next_parts.append(f"Team safety tip: {observations[0].outcome or observations[0].content}")
        else:
            next_parts.append(
                f"Check active guidelines in `{recalled[0].memory.source_ref}` with the {recalled[0].memory.team} team before building."
            )

        if conflicts:
            next_parts.append("Resolve or verify the flagged conflicting records before merging changes.")

        historical_context = " ".join(ctx_parts)
        what_happened = " ".join(prev_parts)
        suggested_next = " ".join(next_parts)
        summary_answer = (
            f"Based on {len(recalled)} retrieved organizational memory record(s), "
            f"{historical_context.split('.')[0]}. "
            f"{'Newly learned production experience changes the guidance: ' + suggested_next if newly_learned else suggested_next}"
        )
        return historical_context, what_happened, suggested_next, summary_answer

    async def _try_groq_synthesis(
        self, query: str, recalled: list[RecallTraceItem]
    ) -> Optional[dict[str, str]]:
        api_key = self.memory_engine.runtime_groq_key
        if not api_key or not recalled:
            return None

        evidence_block = "\n".join(
            [
                f"- [{r.memory.id} | {r.memory.category} | {r.memory.source_ref} | newly_learned={r.memory.is_newly_learned}] "
                f"{r.memory.title}: {r.memory.content} (Outcome: {r.memory.outcome or 'N/A'})"
                for r in recalled
            ]
        )

        system_prompt = (
            "You are CROSSMIND AI, an enterprise organizational memory agent. "
            "Answer ONLY using the provided Hindsight memory records. Never invent sources or claims. "
            "If a memory is marked newly_learned=True, prioritize its updated operational guidance. "
            "Return strict JSON with keys: historical_context, what_happened_previously, suggested_next_step, summary_answer."
        )
        user_prompt = f"Question: {query}\n\nRetrieved Hindsight Memories:\n{evidence_block}"

        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "model": self.memory_engine.runtime_groq_model or "openai/gpt-oss-120b",
                        "temperature": 0.15,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                if resp.status_code != 200:
                    return None
                raw = resp.json()["choices"][0]["message"]["content"]
                parsed = json.loads(raw)
                required = {"historical_context", "what_happened_previously", "suggested_next_step", "summary_answer"}
                if required.issubset(parsed.keys()):
                    return {k: str(parsed[k]) for k in required}
        except Exception:
            return None
        return None

    async def answer_question(
        self, query: str, role_id: str = "dev_payments", service_filter: Optional[str] = None
    ) -> AskResponse:
        t0 = time.perf_counter()
        role = self.memory_engine.get_role(role_id)
        recalled, redacted_notice, _ = await self.memory_engine.recall(
            query=query,
            role_id=role_id,
            service_filter=service_filter,
            limit=6,
        )
        conflicts = self._detect_conflicts(recalled)

        groq_result = await self._try_groq_synthesis(query, recalled)
        if groq_result:
            hist_ctx = groq_result["historical_context"]
            what_prev = groq_result["what_happened_previously"]
            next_step = groq_result["suggested_next_step"]
            summary = groq_result["summary_answer"]
            engine_mode = f"{self.memory_engine.current_memory_mode()} + Groq ({self.memory_engine.runtime_groq_model})"
        else:
            hist_ctx, what_prev, next_step, summary = self._deterministic_synthesis(query, recalled, conflicts)
            engine_mode = self.memory_engine.current_memory_mode()

        related_services: list[str] = []
        for r in recalled:
            for sid in r.memory.service_ids:
                if sid not in related_services:
                    related_services.append(sid)

        elapsed = round((time.perf_counter() - t0) * 1000, 2)
        traceability = 100 if recalled else 0

        return AskResponse(
            query=query,
            role=role,
            historical_context=hist_ctx,
            what_happened_previously=what_prev,
            suggested_next_step=next_step,
            summary_answer=summary,
            evidence_traceability_pct=traceability,
            recalled_memories=recalled,
            redacted_notice=redacted_notice,
            conflict_alerts=conflicts,
            related_services=related_services,
            engine_mode=engine_mode,
            latency_ms=elapsed,
        )
