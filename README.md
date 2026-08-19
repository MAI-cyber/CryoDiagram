# CryoDiagram

An editor for cryogenic wiring diagrams — the signal chain through a dilution
fridge, stage by stage, drawn by dragging components onto temperature bands
instead of by hand on a whiteboard.

**Status: scaffold.** The repo, the toolchains, and the component spec exist.
The editor does not yet.

## Layout

```
backend/          FastAPI service (Python 3.12.13, .venv)
  cryodiagram/
    api/app.py    app factory — /health only so far
    models/       diagram schemas (empty)
    library/      component catalog (empty)
  tests/
frontend/         Vite + React 19 + TypeScript
  src/App.tsx     React Flow canvas — pans and zooms, draws nothing yet
docs/
  component-library.md   the palette, read off the reference images
```

## Setup

The venv is committed-adjacent, not committed. To rebuild it:

```bash
/opt/homebrew/opt/python@3.12/bin/python3.12 -m venv .venv
.venv/bin/pip install -e ".[dev]"
```

Frontend:

```bash
cd frontend && npm install
```

## Running

Two processes. Backend:

```bash
.venv/bin/uvicorn cryodiagram.api.app:app --reload --port 8000
```

Frontend (proxies `/api` and `/health` to the backend):

```bash
cd frontend && npm run dev
```

## Checks

```bash
.venv/bin/pytest                       # backend tests
.venv/bin/ruff check .                 # lint + import order
.venv/bin/black --check backend        # format
.venv/bin/mypy backend/cryodiagram     # types
cd frontend && npm run build           # tsc + vite
cd frontend && npm run lint            # oxlint
```

## Where this is going

Drag components from a palette onto a diagram, wire them together, delete them,
save and reload. The reference points are the published figure (attenuator
chains from 4K down to MXC, HEMT at 4K, TWPA and circulator at MXC) and the
whiteboard drawing of the *Marie* and *Emmy* fridges — six stages, coloured
lines per role, `SC` annotations on the superconducting runs.

`docs/component-library.md` has the full palette, including the five items on
the whiteboard that aren't in the published legend and need naming first.
