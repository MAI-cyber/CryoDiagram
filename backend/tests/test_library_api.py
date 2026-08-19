from fastapi.testclient import TestClient

from cryodiagram.api.app import create_app
from cryodiagram.models.diagram import ComponentKind, Stage


def test_library_lists_every_stage_warm_to_cold() -> None:
    client = TestClient(create_app())

    payload = client.get("/api/library").json()

    assert [stage["stage"] for stage in payload["stages"]] == [
        Stage.RT,
        Stage.K50,
        Stage.K4,
        Stage.STILL,
        Stage.CP,
        Stage.MXC,
    ]


def test_library_stages_carry_a_typical_temperature() -> None:
    client = TestClient(create_app())

    payload = client.get("/api/library").json()

    assert payload["stages"][-1]["typical_temperature"] == "~10 mK"


def test_library_lists_every_component_kind() -> None:
    client = TestClient(create_app())

    payload = client.get("/api/library").json()

    assert {entry["kind"] for entry in payload["components"]} == {k.value for k in ComponentKind}
