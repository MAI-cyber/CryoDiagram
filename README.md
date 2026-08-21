# CryoDiagram

An editor for cryogenic wiring diagrams — the signal chain through a dilution
fridge, drawn by laying wire between plates instead of by hand on a whiteboard.

Lines come from counts you set. Every line crosses every plate, and each
crossing is a connector; a wire exists only where you dragged one. Components
drop onto the wire, attenuators bolt to the plates they are heat-sunk through,
and the whole diagram copies to the clipboard as a picture that links back to
itself.

## Running it

The editor is entirely client-side. Node 20 or newer:

```bash
cd frontend
npm install
npm run dev
```

Then open the URL it prints (5173 unless something already has that port).

## Using it

**Lines.** Set counts for RO in, Pump, Drive, Flux and RO out in the right-hand
panel. Each line appears with a connector on every plate.

**Wire.** Drag a connector to the plate above or below. A plate connector is a
feedthrough — one wire in from above, one out below. The coldest plate wires
down to the sample box.

**Components.** Drag from the palette onto a wire. Attenuators land on a plate
connector instead, because that is where they are heat-sunk; pick the value
before you drop it, or type an arbitrary one.

**Junctions.** Components with more than two ports — couplers, circulators,
hybrids, mixers, bias tees — carry their own connectors. Drag one to a plate or
to another component's port. The third port faces the pump line, since that is
usually what feeds it.

**Wire type.** Click a wire, shift-click for more, then set the selection to
copper or superconducting. `SC` draws as a doubled line.

**Copy.** Copies a PNG plus an HTML link version. Pasted into anything that
takes rich text, the picture is clickable and opens the editor with the diagram
loaded — the whole model travels, gzipped, in the URL fragment.

The canvas opens locked so a stray scroll cannot move it mid-drag. The padlock
in the bottom-left controls releases it.

## Publishing it

Pushing to `main` builds the editor and deploys it to GitHub Pages. Turn it on
once, in **Settings -> Pages -> Source: GitHub Actions** — without that the
workflow runs and only the deploy step fails, which reads like a broken build
rather than a setting nobody enabled.

The build uses a relative base, so it works at any path and survives the repo
being renamed. That matters more than it sounds: a copied diagram links back to
wherever the editor is served from, so once it is deployed, every link works on
any machine. Run it locally and those links point at your localhost, which is
useful to nobody else.

## Layout

```
frontend/            Vite + React + TypeScript. The editor.
  src/diagram/
    model.ts         Lanes, segments, components, junctions
    layout.ts        Fixed dimensions and drawing constants
    geometry.ts      Everything positional, computed from the model
    Glyph.tsx        Component symbols
    exportImage.tsx  SVG export, rasterising, clipboard
    share.ts         Diagram <-> URL
backend/             FastAPI. Serves the component vocabulary; not needed to draw.
docs/
  component-library.md   The palette, and what the reference images say
  reference/             The source images the spec was written from
```

`geometry.ts` is worth reading first. Bands are not a fixed height — each grows
to fit the busiest run that starts at its plate — and everything that draws
reads the same computed layout, so the wire, the components, the plates and the
photograph cannot disagree about where a stage begins.

## Backend

Optional. It serves the palette vocabulary and is not involved in drawing.

```bash
/opt/homebrew/opt/python@3.12/bin/python3.12 -m venv .venv
.venv/bin/pip install -e ".[dev]"
.venv/bin/uvicorn cryodiagram.api.app:app --reload --port 8000
```

## Checks

```bash
cd frontend && npm run build && npm run lint
.venv/bin/pytest && .venv/bin/ruff check . && .venv/bin/mypy backend/cryodiagram
```

## Where it came from

`docs/reference/` holds the three images the component set was read off: a
published legend, a published wiring figure, and a whiteboard photograph of two
fridges. `docs/component-library.md` records what each one settled, including
the glyphs the legend never documented and the one it draws twice.
