"""FastAPI application entrypoint for SupplyChain Hub."""

from __future__ import annotations

from contextlib import asynccontextmanager

import psycopg
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.db import close_pool, init_pool
from app.routers import consolidation, email, health, overview, po_tracking, pr_to_po, todo


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Manage PostgreSQL connection pool across application startup and shutdown."""
    init_pool()
    try:
        yield
    finally:
        close_pool()


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    settings = get_settings()
    application = FastAPI(
        title="SupplyChain Hub API",
        version="0.1.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(psycopg.DataError)
    async def invalid_value(_request: Request, _exc: psycopg.DataError) -> JSONResponse:
        """Turn values PostgreSQL cannot accept (e.g. NUL bytes) into a 400."""
        return JSONResponse(status_code=400, content={"detail": "Invalid request value"})

    application.include_router(health.router, prefix="/api")
    application.include_router(overview.router, prefix="/api")
    application.include_router(todo.router, prefix="/api")
    application.include_router(pr_to_po.router, prefix="/api")
    application.include_router(po_tracking.router, prefix="/api")
    application.include_router(consolidation.router, prefix="/api")
    application.include_router(email.router, prefix="/api")

    return application


app = create_app()
