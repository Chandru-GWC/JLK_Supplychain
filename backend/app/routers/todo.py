"""To Do Kanban endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from app.db import get_conn
from app.models import TodoResponse, UpdateTodoStageRequest, UpdateTodoStageResponse
from app.services.todo import get_todo, update_todo_stage

router = APIRouter(tags=["todo"])


@router.get("/todo", response_model=TodoResponse)
def read_todo(
    days: int = Query(default=90, ge=0, le=36500),
    severity: str | None = Query(default=None),
    type: str | None = Query(default=None),
    search: str | None = Query(default=None),
) -> TodoResponse:
    """Return buyer To Do items enforcing the 90-day PO filter."""
    with get_conn() as conn:
        return get_todo(
            conn,
            days=days,
            severity=severity,
            item_type=type,
            search=search,
        )


@router.patch("/todo/{item_id}/stage", response_model=UpdateTodoStageResponse)
def patch_todo_stage(
    item_id: str,
    payload: UpdateTodoStageRequest,
) -> UpdateTodoStageResponse:
    """Update a work item's Kanban stage in PostgreSQL."""
    with get_conn() as conn:
        try:
            updated = update_todo_stage(conn, item_id=item_id, stage=payload.stage)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    if updated is None:
        raise HTTPException(status_code=404, detail="Work item not found")
    return updated
