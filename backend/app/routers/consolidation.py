"""Delivery consolidation analytics and similar-parts reuse endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.agent.agent import analyze_similar_parts
from app.agent.tools.part_tools import list_historical_parts
from app.db import get_conn
from app.models import (
    ConsolidationResponse,
    HistoricalPartOption,
    SimilarPartsAnalyzeRequest,
    SimilarPartsAnalyzeResponse,
    SimilarPartsListResponse,
)
from app.services.consolidation import get_consolidation

router = APIRouter(tags=["consolidation"])


@router.get("/consolidation", response_model=ConsolidationResponse)
def read_consolidation(
    days: int = Query(default=365, ge=0, le=36500),
    project: str | None = Query(default=None),
    status: str | None = Query(default=None),
    search: str | None = Query(default=None),
) -> ConsolidationResponse:
    """Return consolidated delivery outcomes, on-time rates, and project delays."""
    with get_conn() as conn:
        return get_consolidation(
            conn,
            days=days,
            project=project,
            status=status,
            search=search,
        )


@router.get(
    "/consolidation/similar-parts/parts",
    response_model=SimilarPartsListResponse,
)
def read_similar_parts_catalog(
    project: str | None = Query(default=None),
    search: str | None = Query(default=None),
) -> SimilarPartsListResponse:
    """Return deduplicated parts across BOM, PR, and PO tables across all projects."""
    result = list_historical_parts(project_id=project, search=search, limit=5000)
    allowed_sources = {"eng.bom_lines", "erp.scm_pr_items", "erp.scm_po_items"}
    parts = [
        HistoricalPartOption(**item)
        for item in result.get("parts", [])
        if item.get("source") in allowed_sources
    ]
    return SimilarPartsListResponse(parts=parts)


@router.post(
    "/consolidation/similar-parts/analyze",
    response_model=SimilarPartsAnalyzeResponse,
)
def analyze_similar_parts_endpoint(
    payload: SimilarPartsAnalyzeRequest,
) -> SimilarPartsAnalyzeResponse:
    """Run read-only LangGraph AI analysis to suggest similar historical parts."""
    result = analyze_similar_parts(
        project_id=payload.project_id,
        part_id=payload.part_id,
        model=payload.model,
    )
    return SimilarPartsAnalyzeResponse(**result)
