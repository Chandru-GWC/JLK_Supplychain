"""HTTP client for Domo AI Services text generation endpoint."""

from __future__ import annotations

from typing import Any

import httpx

from app.config import get_settings


class DomoClientError(RuntimeError):
    """Raised when the Domo text generation request fails or returns an invalid payload."""


def generate_text(
    prompt: str,
    system: str | None = None,
    model: str | None = None,
    temperature: float = 0.1,
    max_tokens: int = 1800,
    timeout: float = 45.0,
) -> tuple[str, str]:
    """
    Call POST {DOMO_INSTANCE}/api/ai/v1/text/generation and return (output, model_id).
    Only includes "model" in the JSON payload when a non-empty model name is configured/passed.
    """
    settings = get_settings()
    if not settings.domo_instance or not settings.domo_developer_token:
        raise DomoClientError(
            "DOMO_INSTANCE and DOMO_DEVELOPER_TOKEN must be configured in backend/.env."
        )

    url = f"{settings.domo_instance}/api/ai/v1/text/generation"
    headers = {
        "Content-Type": "application/json",
        "X-DOMO-Developer-Token": settings.domo_developer_token,
    }

    payload: dict[str, Any] = {
        "input": prompt,
        "modelConfiguration": {
            "temperature": temperature,
            "max_tokens": max_tokens,
        },
    }
    if system:
        payload["system"] = system

    resolved_model = (model if model is not None else settings.domo_model).strip()
    if resolved_model:
        payload["model"] = resolved_model

    try:
        with httpx.Client(timeout=timeout) as client:
            response = client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        body_preview = exc.response.text[:300] if exc.response is not None else ""
        raise DomoClientError(
            f"Domo AI request failed with HTTP {exc.response.status_code}: {body_preview}"
        ) from exc
    except (httpx.HTTPError, ValueError) as exc:
        raise DomoClientError(f"Domo AI request failed: {exc}") from exc

    output = data.get("output")
    if output is None and isinstance(data.get("choices"), list) and data["choices"]:
        first = data["choices"][0]
        if isinstance(first, dict):
            output = first.get("output") or first.get("text")

    if output is None:
        raise DomoClientError("Domo AI response did not include an 'output' field.")

    model_id = str(data.get("modelId") or resolved_model or "domo-default")
    return str(output), model_id
