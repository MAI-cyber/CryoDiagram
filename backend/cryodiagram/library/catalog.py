"""The palette: what can be placed, what it is called, and what it connects to.

Glyph descriptions are deliberately terse strings rather than SVG — the drawing
lives in the frontend, and duplicating it here would give two places to be
wrong. What the backend owns is the vocabulary: kinds, labels, ports, variants.
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict

from cryodiagram.models.diagram import (
    DEFAULT_SAMPLE_PORTS,
    STAGE_ORDER,
    STAGE_TEMPERATURE,
    ComponentKind,
    Stage,
)


class CatalogEntry(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    kind: ComponentKind
    label: str
    glyph: str
    ports: tuple[str, ...]
    variants: tuple[str, ...] = ()
    in_legend: bool = True
    ports_adjustable: bool = False
    default_port_count: int | None = None
    note: str | None = None


class StageEntry(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    stage: Stage
    label: str
    typical_temperature: str
    order: int


CATALOG: tuple[CatalogEntry, ...] = (
    CatalogEntry(
        kind=ComponentKind.ATTENUATOR,
        label="Attenuator",
        glyph="zigzag-box",
        ports=("in", "out"),
        variants=("20", "10", "6", "3"),
    ),
    CatalogEntry(
        kind=ComponentKind.FILTER,
        label="Filter",
        glyph="slope-box",
        ports=("in", "out"),
        variants=("HP", "LP"),
        note="LP shares a glyph with the directional coupler; needs a label to disambiguate.",
    ),
    CatalogEntry(
        kind=ComponentKind.MW_SOURCE,
        label="MW source",
        glyph="sine-circle",
        ports=("out",),
    ),
    CatalogEntry(
        kind=ComponentKind.HEMT,
        label="HEMT",
        glyph="triangle",
        ports=("in", "out"),
        note="Carries a bias line up to room temperature.",
    ),
    CatalogEntry(
        kind=ComponentKind.TWPA,
        label="TWPA",
        glyph="triangle-wave",
        ports=("in", "out"),
    ),
    CatalogEntry(
        kind=ComponentKind.IQ_MIXER,
        label="IQ mixer",
        glyph="cross-circle",
        ports=("lo", "i", "q", "rf"),
    ),
    CatalogEntry(
        kind=ComponentKind.CIRCULATOR,
        label="Circulator",
        glyph="rotation-circle",
        ports=("in", "out", "terminated"),
        note="Drawn as a boxed 'G' on the whiteboard — same component.",
    ),
    CatalogEntry(
        kind=ComponentKind.ISOLATOR,
        label="Isolator",
        glyph="arrow-box",
        ports=("in", "out"),
    ),
    CatalogEntry(
        kind=ComponentKind.BIAS_T,
        label="Bias T",
        glyph="bias-t-box",
        ports=("dc", "ac", "out"),
    ),
    CatalogEntry(
        kind=ComponentKind.HYBRID,
        label="Hybrid",
        glyph="diamond",
        ports=("in1", "in2", "out1", "out2"),
    ),
    CatalogEntry(
        kind=ComponentKind.DC_SOURCE,
        label="dc Source",
        glyph="battery-box",
        ports=("out",),
    ),
    CatalogEntry(
        kind=ComponentKind.SPECTRUM_ANALYZER,
        label="Spectrum analyzer",
        glyph="sa-box",
        ports=("in",),
    ),
    CatalogEntry(
        kind=ComponentKind.DIRECTIONAL_COUPLER,
        label="Directional coupler",
        glyph="curve-box",
        ports=("in", "out", "coupled"),
        note="Shares a glyph with the LP filter; needs a label to disambiguate.",
    ),
    CatalogEntry(
        kind=ComponentKind.KL_FILTER,
        label="K&L low-pass filter",
        glyph="labelled-slope-box",
        ports=("in", "out"),
        in_legend=False,
    ),
    CatalogEntry(
        kind=ComponentKind.CU_FILTER,
        label="Copper tape filter",
        glyph="labelled-slope-box",
        ports=("in", "out"),
        in_legend=False,
        note="RF and microwave attenuation. Published figure only.",
    ),
    CatalogEntry(
        kind=ComponentKind.IR_FILTER,
        label="IR filter",
        glyph="labelled-slope-box",
        ports=("in", "out"),
        in_legend=False,
        note="Whiteboard only, on Marie's MXC lines.",
    ),
    CatalogEntry(
        kind=ComponentKind.SAMPLE,
        label="Sample",
        glyph="sample-box",
        ports=(),
        in_legend=False,
        ports_adjustable=True,
        default_port_count=DEFAULT_SAMPLE_PORTS,
        note="Port count is set per instance; ports are named p1..pN.",
    ),
)

CATALOG_BY_KIND: dict[ComponentKind, CatalogEntry] = {entry.kind: entry for entry in CATALOG}

STAGES: tuple[StageEntry, ...] = tuple(
    StageEntry(
        stage=stage,
        label=stage.value,
        typical_temperature=STAGE_TEMPERATURE[stage],
        order=index,
    )
    for index, stage in enumerate(STAGE_ORDER)
)


def legend_kinds() -> tuple[ComponentKind, ...]:
    """The kinds the published legend actually documents."""
    return tuple(entry.kind for entry in CATALOG if entry.in_legend)
