from fastapi.testclient import TestClient

from ziwei_api.main import app


client = TestClient(app)


def test_create_chart_endpoint_returns_structured_chart():
    response = client.post(
        "/api/v1/charts",
        json={
            "gender": "male",
            "calendar": "solar",
            "birth_date": "1990-05-17",
            "birth_time": "08:30",
            "name": "Demo",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["life_palace"]
    assert len(payload["palaces"]) == 12


def test_create_and_get_report_endpoints():
    create_response = client.post(
        "/api/v1/reports",
        json={
            "birth": {
                "gender": "female",
                "calendar": "solar",
                "birth_date": "1988-11-03",
                "birth_time": "23:15",
            },
            "style": "deep",
        },
    )

    assert create_response.status_code == 200
    created = create_response.json()
    assert created["id"]
    assert created["sections"]["annual"]

    get_response = client.get(f"/api/v1/reports/{created['id']}")
    assert get_response.status_code == 200
    assert get_response.json()["id"] == created["id"]
