"""SupplyChain Hub backend package."""

from __future__ import annotations

import uvicorn


def main() -> None:
    """Run the FastAPI server using uvicorn."""
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
