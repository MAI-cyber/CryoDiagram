import pytest
from pydantic import ValidationError

from cryodiagram.models.diagram import (
    STAGE_ORDER,
    CableMaterial,
    Component,
    ComponentKind,
    Diagram,
    Edge,
    Line,
    LineRole,
    Stage,
    line_attenuation_db,
)


def drive_line() -> Line:
    return Line(id="l1", name="RO in", role=LineRole.READOUT_IN)


def attenuator(cid: str, stage: Stage, db: float) -> Component:
    return Component(
        id=cid, kind=ComponentKind.ATTENUATOR, stage=stage, line_id="l1", attenuation_db=db
    )


def test_stage_order_runs_warm_to_cold() -> None:
    assert STAGE_ORDER == (Stage.RT, Stage.K50, Stage.K4, Stage.STILL, Stage.CP, Stage.MXC)


def test_diagram_may_omit_warm_stages_like_the_published_figure() -> None:
    # Arrange / Act
    diagram = Diagram(
        id="d1", name="published", stages=(Stage.K4, Stage.STILL, Stage.CP, Stage.MXC)
    )

    # Assert
    assert Stage.RT not in diagram.stages


def test_component_stage_must_be_one_the_diagram_shows() -> None:
    with pytest.raises(ValidationError, match="not shown by this diagram"):
        Diagram(
            id="d1",
            name="d",
            stages=(Stage.MXC,),
            lines=(drive_line(),),
            components=(attenuator("c1", Stage.K4, 20),),
        )


def test_component_line_must_exist() -> None:
    with pytest.raises(ValidationError, match="unknown line"):
        Diagram(
            id="d1",
            name="d",
            stages=(Stage.MXC,),
            components=(attenuator("c1", Stage.MXC, 20),),
        )


def test_attenuator_requires_a_value() -> None:
    with pytest.raises(ValidationError, match="attenuation_db"):
        Component(id="c1", kind=ComponentKind.ATTENUATOR, stage=Stage.MXC)


def test_sample_box_defaults_to_three_ports() -> None:
    sample = Component(id="s1", kind=ComponentKind.SAMPLE, stage=Stage.MXC)
    assert sample.port_count == 3


def test_sample_box_port_count_is_adjustable() -> None:
    sample = Component(id="s1", kind=ComponentKind.SAMPLE, stage=Stage.MXC, port_count=10)
    assert sample.port_count == 10


def test_cables_are_copper_unless_marked_superconducting() -> None:
    edge = Edge(id="e1", source="c1", source_port="out", target="c2", target_port="in")
    assert edge.material is CableMaterial.COPPER


def test_edges_must_reference_components_that_exist() -> None:
    with pytest.raises(ValidationError, match="unknown component"):
        Diagram(
            id="d1",
            name="d",
            stages=(Stage.MXC,),
            lines=(drive_line(),),
            components=(attenuator("c1", Stage.MXC, 20),),
            edges=(Edge(id="e1", source="c1", source_port="out", target="nope", target_port="in"),),
        )


def test_published_drive_chain_totals_59_db() -> None:
    """The fixture from docs/component-library.md: 20/10/6/3/20 down to MXC."""
    # Arrange
    diagram = Diagram(
        id="d1",
        name="published drive line",
        stages=(Stage.K4, Stage.STILL, Stage.CP, Stage.MXC),
        lines=(drive_line(),),
        components=(
            attenuator("a1", Stage.K4, 20),
            attenuator("a2", Stage.STILL, 10),
            attenuator("a3", Stage.CP, 6),
            attenuator("a4", Stage.MXC, 3),
            attenuator("a5", Stage.MXC, 20),
            Component(id="f1", kind=ComponentKind.KL_FILTER, stage=Stage.MXC, line_id="l1"),
        ),
    )

    # Act / Assert
    assert line_attenuation_db(diagram, "l1") == 59.0


def test_attenuation_ignores_other_lines() -> None:
    diagram = Diagram(
        id="d1",
        name="d",
        stages=(Stage.MXC,),
        lines=(drive_line(), Line(id="l2", name="Pump", role=LineRole.PUMP)),
        components=(
            attenuator("a1", Stage.MXC, 20),
            Component(
                id="a2",
                kind=ComponentKind.ATTENUATOR,
                stage=Stage.MXC,
                line_id="l2",
                attenuation_db=30,
            ),
        ),
    )
    assert line_attenuation_db(diagram, "l1") == 20.0
