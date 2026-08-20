"""Schemas for a cryogenic wiring diagram.

The shape follows the reference images in docs/reference/. Two decisions carry
most of the weight:

* A component belongs to a `(line, stage)` pair rather than to a free position.
  Both drawings place attenuators at stage boundaries, never between them, so
  the regular structure is worth encoding rather than re-deriving from pixels.
* Cable material lives on the edge, not the node, and defaults to copper. The
  whiteboard marks `SC` on the runs that are superconducting and marks nothing
  on the runs that aren't; annotating the exception keeps diagrams terse.
"""

from __future__ import annotations

from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Stage(StrEnum):
    """Temperature stages, warm to cold."""

    RT = "RT"
    K50 = "50K"
    K4 = "4K"
    STILL = "Still"
    CP = "CP"
    MXC = "MXC"


STAGE_ORDER: tuple[Stage, ...] = (
    Stage.RT,
    Stage.K50,
    Stage.K4,
    Stage.STILL,
    Stage.CP,
    Stage.MXC,
)

STAGE_TEMPERATURE: dict[Stage, str] = {
    Stage.RT: "300 K",
    Stage.K50: "~50 K",
    Stage.K4: "~4 K",
    Stage.STILL: "~800 mK",
    Stage.CP: "~100 mK",
    Stage.MXC: "~10 mK",
}


class ComponentKind(StrEnum):
    """Everything the palette can place.

    The first twelve are the published legend. The last four are drawn in the
    figures but absent from it — see docs/component-library.md.
    """

    ATTENUATOR = "attenuator"
    FILTER = "filter"
    MW_SOURCE = "mw_source"
    HEMT = "hemt"
    TWPA = "twpa"
    IQ_MIXER = "iq_mixer"
    CIRCULATOR = "circulator"
    ISOLATOR = "isolator"
    BIAS_T = "bias_t"
    HYBRID = "hybrid"
    DC_SOURCE = "dc_source"
    SPECTRUM_ANALYZER = "spectrum_analyzer"
    DIRECTIONAL_COUPLER = "directional_coupler"

    KL_FILTER = "kl_filter"
    CU_FILTER = "cu_filter"
    IR_FILTER = "ir_filter"
    SAMPLE = "sample"


class LineRole(StrEnum):
    """What a line is for. Named after the whiteboard's own labels."""

    READOUT_IN = "readout_in"
    READOUT_OUT = "readout_out"
    PUMP = "pump"
    DRIVE = "drive"
    FLUX = "flux"
    DC_BIAS = "dc_bias"
    GROUND = "ground"


class CableMaterial(StrEnum):
    COPPER = "copper"
    SUPERCONDUCTING = "superconducting"


DEFAULT_SAMPLE_PORTS = 3
"""Matches the whiteboard. The published figure is the same box with more."""


class Line(BaseModel):
    """A signal path running top to bottom through the stages."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str
    name: str
    role: LineRole


class Component(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str
    kind: ComponentKind
    stage: Stage
    line_id: str | None = None
    label: str | None = None
    variant: str | None = None
    attenuation_db: float | None = Field(default=None, ge=0)
    port_count: int | None = Field(default=None, ge=1)

    @model_validator(mode="before")
    @classmethod
    def _default_sample_ports(cls, data: Any) -> Any:
        """Fill the sample default before validation — the model is frozen after."""
        if (
            isinstance(data, dict)
            and data.get("kind") == ComponentKind.SAMPLE
            and data.get("port_count") is None
        ):
            return {**data, "port_count": DEFAULT_SAMPLE_PORTS}
        return data

    @model_validator(mode="after")
    def _check_kind_requirements(self) -> Component:
        if self.kind is ComponentKind.ATTENUATOR and self.attenuation_db is None:
            raise ValueError("an attenuator needs attenuation_db")
        return self


class Edge(BaseModel):
    """A cable between two component ports."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str
    source: str
    source_port: str
    target: str
    target_port: str
    material: CableMaterial = CableMaterial.COPPER


class Diagram(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str
    name: str
    stages: tuple[Stage, ...] = STAGE_ORDER
    lines: tuple[Line, ...] = ()
    components: tuple[Component, ...] = ()
    edges: tuple[Edge, ...] = ()

    @model_validator(mode="after")
    def _check_references(self) -> Diagram:
        shown = set(self.stages)
        line_ids = {line.id for line in self.lines}
        component_ids = {component.id for component in self.components}

        for component in self.components:
            if component.stage not in shown:
                raise ValueError(
                    f"component {component.id!r} sits at stage {component.stage.value!r}, "
                    "which is not shown by this diagram"
                )
            if component.line_id is not None and component.line_id not in line_ids:
                raise ValueError(
                    f"component {component.id!r} refers to unknown line {component.line_id!r}"
                )

        for edge in self.edges:
            for endpoint in (edge.source, edge.target):
                if endpoint not in component_ids:
                    raise ValueError(f"edge {edge.id!r} refers to unknown component {endpoint!r}")

        return self


def line_attenuation_db(diagram: Diagram, line_id: str) -> float:
    """Total attenuation down one line.

    The number the drawing exists to communicate, so it is derived rather than
    stored — a stored total goes stale the moment someone drags an attenuator.
    """
    return sum(
        component.attenuation_db or 0.0
        for component in diagram.components
        if component.line_id == line_id and component.kind is ComponentKind.ATTENUATOR
    )
