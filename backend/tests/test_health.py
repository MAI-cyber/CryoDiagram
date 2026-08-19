from fastapi.testclient import TestClient

from cryodiagram import __version__
from cryodiagram.api.app import create_app


def test_health_reports_ok_and_version() -> None:
    # Arrange
    client = TestClient(create_app())

    # Act
    response = client.get("/health")

    # Assert
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": __version__}
