"""FastAPI application factory.

Skeleton only: the app exists so the toolchain is verifiable end to end.
Diagram persistence, the component catalog endpoint, and export live behind
the schemas in docs/component-library.md and are not implemented yet.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from cryodiagram import __version__

# Vite dev server. Tightened to the real origin before anything ships.
DEV_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")


def create_app() -> FastAPI:
    app = FastAPI(title="CryoDiagram", version=__version__)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(DEV_ORIGINS),
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok", "version": __version__}

    return app


app = create_app()
