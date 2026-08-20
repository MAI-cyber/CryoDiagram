from cryodiagram.library.catalog import CATALOG, CATALOG_BY_KIND, legend_kinds
from cryodiagram.models.diagram import ComponentKind


def test_every_component_kind_has_a_catalog_entry() -> None:
    assert {entry.kind for entry in CATALOG} == set(ComponentKind)


def test_catalog_lookup_is_keyed_by_kind() -> None:
    assert CATALOG_BY_KIND[ComponentKind.CIRCULATOR].label == "Circulator"


def test_the_legend_kinds_are_the_documented_ones() -> None:
    # Thirteen, not the legend's twelve: its single "Amplifier" entry is split
    # into HEMT and TWPA, which are different parts doing different jobs.
    assert len(legend_kinds()) == 13


def test_the_four_undocumented_glyphs_are_marked_as_such() -> None:
    off_legend = {entry.kind for entry in CATALOG if not entry.in_legend}
    assert off_legend == {
        ComponentKind.KL_FILTER,
        ComponentKind.CU_FILTER,
        ComponentKind.IR_FILTER,
        ComponentKind.SAMPLE,
    }


def test_attenuator_offers_the_four_published_values() -> None:
    assert CATALOG_BY_KIND[ComponentKind.ATTENUATOR].variants == ("20", "10", "6", "3")


def test_sample_has_an_adjustable_port_count() -> None:
    entry = CATALOG_BY_KIND[ComponentKind.SAMPLE]
    assert entry.ports_adjustable is True
    assert entry.default_port_count == 3


def test_fixed_port_components_are_not_adjustable() -> None:
    entry = CATALOG_BY_KIND[ComponentKind.ISOLATOR]
    assert entry.ports_adjustable is False
    assert entry.ports == ("in", "out")


def test_cu_filter_is_named_for_what_it_is() -> None:
    entry = CATALOG_BY_KIND[ComponentKind.CU_FILTER]
    assert "opper tape" in entry.label
