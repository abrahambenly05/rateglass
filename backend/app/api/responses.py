"""Error responses for the openAPI docs, so Swagger UI lists every status an endpoint can return."""

from http import HTTPStatus
from typing import Any

from pydantic import BaseModel


class ErrorResponse(BaseModel):
    detail: str


def error_responses(errors: dict[int, str | list[str]]) -> dict[int | str, dict[str, Any]]:
    """Builds the `responses` argument of a route from status codes and their error messages."""
    responses: dict[int | str, dict[str, Any]] = {}
    for code, messages in errors.items():
        if isinstance(messages, str):
            content = {"example": {"detail": messages}}
        else:
            content = {
                "examples": {
                    f"example_{index}": {"summary": message, "value": {"detail": message}}
                    for index, message in enumerate(messages, start=1)
                }
            }
        responses[code] = {
            "model": ErrorResponse,
            "description": HTTPStatus(code).phrase,
            "content": {"application/json": content},
        }
    return responses


NOT_AUTHENTICATED: dict[int, str | list[str]] = {401: "Not authenticated."}
ADMIN_ONLY: dict[int, str | list[str]] = {**NOT_AUTHENTICATED, 403: "Admin access required."}
