"""FastAPI application factory.

Serves the palette vocabulary so the frontend has one source for stage names
and component kinds. Diagram persistence and export are not implemented yet.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict

from cryodiagram import __version__
from cryodiagram.library.catalog import CATALOG, STAGES, CatalogEntry, StageEntry

# Vite dev server. Tightened to the real origin before anything ships.
DEV_ORIGINS = ("http://localhost:5173", "http://127.0.0.1:5173")


class Library(BaseModel):
    """The palette, as the frontend consumes it."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    stages: tuple[StageEntry, ...]
    components: tuple[CatalogEntry, ...]


def create_app() -> FastAPI:
    app = FastAPI(title="CryoDiagram", version=__version__)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(DEV_ORIGINS),
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/library", response_model=Library)
    async def library() -> Library:
        """Everything the palette needs: the stages, and what can be placed."""
        return Library(stages=STAGES, components=CATALOG)

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok", "version": __version__}

    return app


app = create_app()
