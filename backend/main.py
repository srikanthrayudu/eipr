"""Entrypoint to run the FastAPI application.

This module runs the ASGI app defined in `app.main:app` using uvicorn when
executed directly. Use an ASGI server in production.
"""

from __future__ import annotations

import uvicorn


def run() -> None:
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)


if __name__ == "__main__":
    run()
