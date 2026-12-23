"""LangGraph manual JSON ReAct loop for read-only historical part similarity analysis."""

from __future__ import annotations

import inspect
import json
import re
from typing import Any, TypedDict

from langgraph.graph import END, StateGraph

from app.agent.domo_client import DomoClientError, generate_text
from app.agent.instruction import SYSTEM_INSTRUCTION
from app.agent.tools.part_tools import (
    TOOL_REGISTRY,
    compare_part_specs,
    find_candidate_historical_parts,
    get_part_specifications,
)

SUGGEST_ONLY_NOTICE = (
    "Suggestion only — read-only historical comparison across all projects. "
    "Human engineering validation is required before reusing or substituting any part; "
    "no BOMs, PRs, or POs were modified."
)

MAX_REACT_STEPS = 6


class AgentState(TypedDict):
    project_id: str
    part_id: str
    model: str | None
    model_used: str
    step: int
    max_steps: int
    messages: list[dict[str, str]]
    tool_trace: list[dict[str, Any]]
    target_spec: dict[str, Any] | None
    candidates_result: dict[str, Any] | None
    comparisons: dict[str, dict[str, Any]]
    pending_tool_call: dict[str, Any] | None
    final_output: dict[str, Any] | None
    error: str | None


def _extract_json_object(raw_text: str) -> dict[str, Any] | None:
    """Robustly extract a JSON object even if wrapped in markdown fences or prose."""
    text = (raw_text or "").strip()
    if not text:
        return None

    # Strip fenced code blocks first if present
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.DOTALL | re.IGNORECASE)
    if fence_match:
        candidate = fence_match.group(1).strip()
        try:
            parsed = json.loads(candidate)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass

    # Try direct parse
    try:
        parsed = json.loads(text)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # Scan for balanced braces
    decoder = json.JSONDecoder()
    for idx, ch in enumerate(text):
        if ch == "{":
            try:
                parsed, _ = decoder.raw_decode(text[idx:])
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                continue
    return None


def _format_conversation_prompt(state: AgentState) -> str:
    lines: list[str] = [
        f"Target Request: Analyze part_id='{state['part_id']}' in project_id='{state['project_id']}' "
        "and identify reusable or interchangeable historical parts across ALL projects.",
        f"Current step: {state['step']} of {state['max_steps']}.",
        "",
        "Conversation & Tool Observation Log:",
    ]
    for msg in state["messages"]:
        role = msg.get("role", "user").upper()
        content = msg.get("content", "")
        lines.append(f"[{role}]\n{content}\n")

    lines.append(
        "Respond with a single valid JSON object matching Format A (call_tool) or Format B (final)."
    )
    return "\n".join(lines)


def _summarize_tool_result(tool_name: str, result: dict[str, Any]) -> str:
    if tool_name == "get_part_specifications":
        if not result.get("found"):
            return f"Part not found: {result.get('error', 'unknown')}"
        specs = result.get("specs") or {}
        flag = " [INCONCLUSIVE: missing/TBD specs]" if result.get("is_inconclusive") else ""
        return f"Loaded {len(specs)} specs for {result.get('part_id')} ({result.get('project_id')}){flag}."
    if tool_name == "find_candidate_historical_parts":
        if result.get("target_is_inconclusive"):
            return "Target part lacks sufficient physical specs (inconclusive); 0 candidates returned."
        cands = result.get("candidates") or []
        top_ids = ", ".join(f"{c['part_id']}@{c['project_id']}" for c in cands[:4])
        return f"Found {len(cands)} cross-project candidate(s){': ' + top_ids if top_ids else ''}."
    if tool_name == "compare_part_specs":
        if not result.get("found"):
            return f"Comparison failed: {result.get('error', 'not found')}"
        return (
            f"{result.get('source_part_id')} vs {result.get('candidate_part_id')} "
            f"({result.get('candidate_project_id')}): {result.get('match_type')} "
            f"score={result.get('similarity_score')}/100."
        )
    if tool_name == "list_historical_parts":
        return f"Listed {len(result.get('parts') or [])} historical part(s) (total={result.get('total', 0)})."
    return "Tool executed."


def _is_requested_part(
    state: AgentState,
    part_id: Any,
    project_id: Any,
) -> bool:
    """True when a part/project pair is the one the user asked to analyze."""
    return (
        str(part_id or "").strip().upper() == state["part_id"].strip().upper()
        and str(project_id or "").strip().upper() == state["project_id"].strip().upper()
    )


def _agent_node(state: AgentState) -> dict[str, Any]:
    if state["step"] >= state["max_steps"]:
        return {
            "pending_tool_call": None,
            "error": "Reached maximum ReAct reasoning steps; assembling grounded output from tool results.",
        }

    prompt = _format_conversation_prompt(state)
    try:
        output_text, model_id = generate_text(
            prompt=prompt,
            system=SYSTEM_INSTRUCTION,
            model=state.get("model"),
        )
    except DomoClientError as exc:
        return {
            "pending_tool_call": None,
            "error": str(exc),
        }

    parsed = _extract_json_object(output_text)
    if parsed is None:
        return {
            "model_used": model_id,
            "pending_tool_call": None,
            "error": "Model response was not valid JSON; assembling grounded output from tool results.",
        }

    action = str(parsed.get("action") or "").strip().lower()
    if action == "call_tool":
        tool_name = str(parsed.get("tool") or "").strip()
        args = parsed.get("args")
        if not isinstance(args, dict):
            args = {}
        if tool_name not in TOOL_REGISTRY:
            return {
                "model_used": model_id,
                "pending_tool_call": None,
                "error": f"Unknown tool '{tool_name}' requested; assembling grounded output.",
            }
        return {
            "model_used": model_id,
            "pending_tool_call": {"tool": tool_name, "args": args},
            "messages": [
                *state["messages"],
                {"role": "assistant", "content": json.dumps(parsed)},
            ],
        }

    if action == "final":
        return {
            "model_used": model_id,
            "pending_tool_call": None,
            "final_output": parsed,
            "messages": [
                *state["messages"],
                {"role": "assistant", "content": json.dumps(parsed)},
            ],
        }

    return {
        "model_used": model_id,
        "pending_tool_call": None,
        "error": f"Unexpected agent action '{action}'; assembling grounded output.",
    }


def _invoke_tool(tool_name: str, args: dict[str, Any]) -> dict[str, Any]:
    fn = TOOL_REGISTRY[tool_name]
    sig = inspect.signature(fn)
    accepted_kwargs = {k: v for k, v in args.items() if k in sig.parameters}
    return fn(**accepted_kwargs)


def _tool_node(state: AgentState) -> dict[str, Any]:
    call = state.get("pending_tool_call") or {}
    tool_name = str(call.get("tool") or "")
    args = dict(call.get("args") or {})
    next_step = state["step"] + 1

    try:
        result = _invoke_tool(tool_name, args)
    except Exception as exc:  # noqa: BLE001
        result = {"error": f"Tool execution error: {exc}"}

    summary_line = _summarize_tool_result(tool_name, result)
    trace_entry = {
        "step": next_step,
        "tool": tool_name,
        "args": args,
        "result_summary": summary_line,
    }

    target_spec = state.get("target_spec")
    candidates_result = state.get("candidates_result")
    comparisons = dict(state.get("comparisons") or {})

    # The model may look up other parts; only results about the requested one count
    if tool_name == "get_part_specifications" and result.get("found"):
        if _is_requested_part(state, result.get("part_id"), result.get("project_id")):
            target_spec = result
    elif tool_name == "find_candidate_historical_parts" and result.get("found_target"):
        if _is_requested_part(
            state, args.get("target_part_id"), args.get("target_project_id")
        ):
            candidates_result = result
    elif (
        tool_name == "compare_part_specs"
        and result.get("found")
        and _is_requested_part(
            state, args.get("source_part_id"), args.get("source_project_id")
        )
    ):
        comp_key = f"{result.get('candidate_project_id')}::{result.get('candidate_part_id')}"
        comparisons[comp_key] = result

    obs_payload = json.dumps(result, default=str)
    if len(obs_payload) > 6500:
        obs_payload = obs_payload[:6500] + "... [truncated]"

    return {
        "step": next_step,
        "pending_tool_call": None,
        "tool_trace": [*state["tool_trace"], trace_entry],
        "target_spec": target_spec,
        "candidates_result": candidates_result,
        "comparisons": comparisons,
        "messages": [
            *state["messages"],
            {"role": "tool", "content": f"{tool_name}({json.dumps(args)}): {obs_payload}"},
        ],
    }


def _route_after_agent(state: AgentState) -> str:
    if state.get("pending_tool_call") and state["step"] < state["max_steps"]:
        return "tool"
    return "end"


def _build_graph():
    workflow = StateGraph(AgentState)
    workflow.add_node("agent", _agent_node)
    workflow.add_node("tool", _tool_node)
    workflow.set_entry_point("agent")
    workflow.add_conditional_edges(
        "agent",
        _route_after_agent,
        {"tool": "tool", "end": END},
    )
    workflow.add_edge("tool", "agent")
    return workflow.compile()


_AGENT_GRAPH = _build_graph()


def _inconclusive_match_entry(reason: str) -> dict[str, Any]:
    return {
        "suggested_project_id": "N/A",
        "suggested_project_name": "Inconclusive — Incomplete Specifications",
        "suggested_part_id": "N/A",
        "suggested_part_name": "Specification Comparison Inconclusive",
        "match_type": "inconclusive",
        "similarity_score": 0,
        "attribute_comparison": [
            {
                "attribute": "Physical Specifications",
                "current_value": "Missing / Pending / TBD",
                "suggested_value": None,
                "status": "missing",
            }
        ],
        "ai_recommendation": (
            "Inconclusive — do not substitute or reuse. Obtain complete CAD dimensions, "
            "material specifications, and tolerances, then perform human engineering review."
        ),
        "reason": reason,
    }


def _format_comparison_reason(comp: dict[str, Any]) -> str:
    matching = comp.get("matching_attributes") or []
    differing = comp.get("differing_attributes") or []
    missing = comp.get("missing_attributes") or []
    parts: list[str] = []
    if matching:
        parts.append(f"Matching: {', '.join(matching)}.")
    if differing:
        parts.append(f"Differing: {', '.join(differing)}.")
    if missing:
        parts.append(f"Missing on one record: {', '.join(missing)}.")
    if not parts:
        return "Compared available part records."
    return " ".join(parts)


def _text_or_empty(value: Any) -> str:
    """Model output is untrusted: anything that is not a string is ignored."""
    return value.strip() if isinstance(value, str) else ""


def _match_from_comparison(
    comp: dict[str, Any],
    ai_recommendation: str | None = None,
    ai_reason: str | None = None,
) -> dict[str, Any]:
    match_type = comp.get("match_type", "similar_match")
    if match_type not in ("exact_match", "similar_match", "inconclusive"):
        match_type = "inconclusive" if comp.get("is_inconclusive") else "similar_match"

    score = int(comp.get("similarity_score") or 0)
    score = max(0, min(100, score))

    default_rec = (
        f"Suggest evaluating reuse of {comp['candidate_part_id']} from {comp['candidate_project_id']} "
        "(human engineering validation required before substitution)."
        if match_type != "inconclusive"
        else "Comparison is inconclusive; human engineering review required before reuse."
    )
    default_reason = _format_comparison_reason(comp)

    return {
        "suggested_project_id": comp["candidate_project_id"],
        "suggested_project_name": comp["candidate_project_name"],
        "suggested_part_id": comp["candidate_part_id"],
        "suggested_part_name": comp["candidate_part_name"],
        "match_type": match_type,
        "similarity_score": score,
        "attribute_comparison": comp.get("attribute_comparison") or [],
        "ai_recommendation": _text_or_empty(ai_recommendation) or default_rec,
        "reason": _text_or_empty(ai_reason) or default_reason,
    }


def _ensure_grounded_result(state: AgentState) -> dict[str, Any]:
    """
    Deterministic guard ensuring all responses are backed by live PostgreSQL tool outputs,
    incomplete/TBD specs are always marked inconclusive, and no specs are hallucinated.
    """
    tool_trace = list(state.get("tool_trace") or [])
    step_counter = state["step"]
    target_spec = state.get("target_spec")
    candidates_result = state.get("candidates_result")
    comparisons = dict(state.get("comparisons") or {})

    if target_spec is None:
        step_counter += 1
        args = {"part_id": state["part_id"], "project_id": state["project_id"]}
        target_spec = get_part_specifications(**args)
        tool_trace.append(
            {
                "step": step_counter,
                "tool": "get_part_specifications",
                "args": args,
                "result_summary": _summarize_tool_result("get_part_specifications", target_spec),
            }
        )

    if not target_spec.get("found"):
        return {
            "current_project_id": state["project_id"],
            "current_project_name": state["project_id"],
            "current_part_id": state["part_id"],
            "current_part_name": state["part_id"],
            "current_description": None,
            "current_specs": {},
            "model_used": state.get("model_used") or "deterministic-fallback",
            "notice": SUGGEST_ONLY_NOTICE,
            "summary": (
                f"Part '{state['part_id']}' in project '{state['project_id']}' was not found in "
                "BOM, PR, PO, or WO records; comparison is inconclusive."
            ),
            "tool_trace": tool_trace,
            "matches": [
                _inconclusive_match_entry(
                    "Target part could not be located in historical or active engineering/ERP tables."
                )
            ],
        }

    final_output = state.get("final_output") or {}

    if target_spec.get("is_inconclusive"):
        reason = (
            target_spec.get("inconclusive_reason")
            or "Comparison is inconclusive because key physical specifications are missing or marked TBD/pending."
        )
        ai_summary = str(final_output.get("summary") or "").strip()
        if "inconclusive" not in ai_summary.lower():
            ai_summary = (
                f"Comparison for {target_spec['part_id']} ({target_spec['part_name']}) is inconclusive: "
                f"{reason} Suggest-only check; human engineering validation is required."
            )
        return {
            "current_project_id": target_spec["project_id"],
            "current_project_name": target_spec["project_name"],
            "current_part_id": target_spec["part_id"],
            "current_part_name": target_spec["part_name"],
            "current_description": target_spec.get("description"),
            "current_specs": target_spec.get("specs") or {},
            "model_used": state.get("model_used") or "deterministic-fallback",
            "notice": SUGGEST_ONLY_NOTICE,
            "summary": ai_summary,
            "tool_trace": tool_trace,
            "matches": [_inconclusive_match_entry(reason)],
        }

    # Ensure candidates were searched if needed
    if candidates_result is None:
        step_counter += 1
        args = {
            "target_part_id": target_spec["part_id"],
            "target_project_id": target_spec["project_id"],
            "category": target_spec.get("category"),
            "limit": 15,
        }
        candidates_result = find_candidate_historical_parts(**args)
        tool_trace.append(
            {
                "step": step_counter,
                "tool": "find_candidate_historical_parts",
                "args": args,
                "result_summary": _summarize_tool_result(
                    "find_candidate_historical_parts", candidates_result
                ),
            }
        )

    candidates = candidates_result.get("candidates") or []

    # Ground Domo-selected matches via compare_part_specs, or evaluate top 3 candidates deterministically
    llm_matches = final_output.get("matches")
    grounded_matches: list[dict[str, Any]] = []
    seen_keys: set[str] = set()

    if isinstance(llm_matches, list) and llm_matches:
        for item in llm_matches[:5]:
            if not isinstance(item, dict):
                continue
            c_pid = str(item.get("suggested_project_id") or "").strip()
            c_part = str(item.get("suggested_part_id") or "").strip()
            if not c_part or c_part.upper() == "N/A":
                continue
            comp_key = f"{c_pid}::{c_part}"
            if comp_key in seen_keys:
                continue
            comp = comparisons.get(comp_key)
            if comp is None:
                step_counter += 1
                args = {
                    "source_part_id": target_spec["part_id"],
                    "candidate_part_id": c_part,
                    "source_project_id": target_spec["project_id"],
                    "candidate_project_id": c_pid or None,
                }
                comp = compare_part_specs(**args)
                tool_trace.append(
                    {
                        "step": step_counter,
                        "tool": "compare_part_specs",
                        "args": args,
                        "result_summary": _summarize_tool_result("compare_part_specs", comp),
                    }
                )
                if comp.get("found"):
                    comparisons[f"{comp['candidate_project_id']}::{comp['candidate_part_id']}"] = comp
            if comp and comp.get("found") and not _is_requested_part(
                state, comp.get("candidate_part_id"), comp.get("candidate_project_id")
            ):
                seen_keys.add(f"{comp['candidate_project_id']}::{comp['candidate_part_id']}")
                grounded_matches.append(
                    _match_from_comparison(
                        comp,
                        ai_recommendation=item.get("ai_recommendation"),
                        ai_reason=item.get("reason"),
                    )
                )

    if not grounded_matches and candidates:
        for cand in candidates[:3]:
            comp_key = f"{cand['project_id']}::{cand['part_id']}"
            if comp_key in seen_keys:
                continue
            comp = comparisons.get(comp_key)
            if comp is None:
                step_counter += 1
                args = {
                    "source_part_id": target_spec["part_id"],
                    "candidate_part_id": cand["part_id"],
                    "source_project_id": target_spec["project_id"],
                    "candidate_project_id": cand["project_id"],
                }
                comp = compare_part_specs(**args)
                tool_trace.append(
                    {
                        "step": step_counter,
                        "tool": "compare_part_specs",
                        "args": args,
                        "result_summary": _summarize_tool_result("compare_part_specs", comp),
                    }
                )
            if comp.get("found"):
                seen_keys.add(comp_key)
                grounded_matches.append(_match_from_comparison(comp))

    grounded_matches.sort(key=lambda m: -m["similarity_score"])

    summary = str(final_output.get("summary") or "").strip()
    if not summary or state.get("error"):
        if grounded_matches:
            top = grounded_matches[0]
            summary = (
                f"Analyzed {target_spec['part_id']} ({target_spec['part_name']}) across all historical "
                f"projects. Found {len(grounded_matches)} candidate match(es); strongest candidate is "
                f"{top['suggested_part_id']} ({top['suggested_part_name']}) from "
                f"{top['suggested_project_id']} with {top['similarity_score']}% specification similarity "
                f"({top['match_type']}). Engineering validation is required before reuse."
            )
        else:
            summary = (
                f"Analyzed {target_spec['part_id']} ({target_spec['part_name']}) across all historical "
                "projects. No sufficiently matching cross-project parts were found based on physical specifications."
            )

    return {
        "current_project_id": target_spec["project_id"],
        "current_project_name": target_spec["project_name"],
        "current_part_id": target_spec["part_id"],
        "current_part_name": target_spec["part_name"],
        "current_description": target_spec.get("description"),
        "current_specs": target_spec.get("specs") or {},
        "model_used": state.get("model_used") or "deterministic-fallback",
        "notice": SUGGEST_ONLY_NOTICE,
        "summary": summary,
        "tool_trace": tool_trace,
        "matches": grounded_matches,
    }


def analyze_similar_parts(
    project_id: str,
    part_id: str,
    model: str | None = None,
) -> dict[str, Any]:
    """Run the LangGraph ReAct agent (with deterministic grounding guard) for a target part."""
    initial_state: AgentState = {
        "project_id": project_id.strip(),
        "part_id": part_id.strip(),
        "model": model.strip() if model and model.strip() else None,
        "model_used": "",
        "step": 0,
        "max_steps": MAX_REACT_STEPS,
        "messages": [
            {
                "role": "user",
                "content": (
                    f"Find reusable historical parts for part_id='{part_id.strip()}' "
                    f"in project_id='{project_id.strip()}'. Start by calling get_part_specifications."
                ),
            }
        ],
        "tool_trace": [],
        "target_spec": None,
        "candidates_result": None,
        "comparisons": {},
        "pending_tool_call": None,
        "final_output": None,
        "error": None,
    }

    final_state = _AGENT_GRAPH.invoke(initial_state)
    return _ensure_grounded_result(final_state)
