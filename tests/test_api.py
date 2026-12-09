"""Integration tests for Flask REST API endpoints using Flask's test client."""

from __future__ import annotations

import pytest

from app import app


@pytest.fixture()
def client():
    """Provide a configured Flask test client."""
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_index_serves_html(client) -> None:
    """GET / returns 200 and serves the Tic-Tac-Toe AI HTML page."""
    response = client.get("/")
    assert response.status_code == 200
    assert b"Tic-Tac-Toe AI" in response.data
    assert b"Powered by Minimax" not in response.data


def test_health_endpoint(client) -> None:
    """GET /api/health returns 200 and status ok."""
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_post_move_valid_in_progress(client) -> None:
    """POST /api/move applies player move and returns valid AI response."""
    response = client.post(
        "/api/move",
        json={
            "board": ["", "", "", "", "", "", "", "", ""],
            "player_move": 0,
            "difficulty": "hard",
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["board"][0] == "X"
    assert isinstance(data["ai_move"], int)
    assert data["board"][data["ai_move"]] == "O"
    assert data["status"] == "in_progress"
    assert data["winning_line"] is None
    assert data["nodes_evaluated"] > 0
    assert data["time_ms"] >= 0


def test_post_move_human_winning_move_skips_ai(client) -> None:
    """When human completes a winning line, AI does not place another move."""
    response = client.post(
        "/api/move",
        json={
            "board": ["X", "X", "", "O", "O", "", "", "", ""],
            "player_move": 2,
            "difficulty": "hard",
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "human_win"
    assert data["winning_line"] == [0, 1, 2]
    assert data["ai_move"] is None


def test_post_move_draw_on_ninth_cell(client) -> None:
    """Playing the final empty cell into a draw returns status 'draw'."""
    response = client.post(
        "/api/move",
        json={
            "board": ["X", "O", "X", "X", "O", "O", "O", "X", ""],
            "player_move": 8,
            "difficulty": "hard",
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "draw"
    assert data["winning_line"] is None
    assert data["ai_move"] is None


def test_post_ai_first_valid(client) -> None:
    """POST /api/ai-first makes an opening move for O."""
    response = client.post("/api/ai-first", json={"difficulty": "hard"})
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "in_progress"
    assert data["winning_line"] is None
    assert isinstance(data["ai_move"], int)
    assert data["board"].count("O") == 1
    assert data["board"].count("X") == 0
    assert data["board"][data["ai_move"]] == "O"


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"board": ["", "", "", "", "", "", "", "", ""]},
        {"board": ["", ""], "player_move": 0, "difficulty": "hard"},
        {
            "board": ["X", "", "", "", "", "", "", "", ""],
            "player_move": 0,
            "difficulty": "hard",
        },
        {
            "board": ["", "", "", "", "", "", "", "", ""],
            "player_move": 9,
            "difficulty": "hard",
        },
        {
            "board": ["", "", "", "", "", "", "", "", ""],
            "player_move": 0,
            "difficulty": "godmode",
        },
        {
            "board": ["X", "X", "X", "O", "O", "", "", "", ""],
            "player_move": 5,
            "difficulty": "hard",
        },
        {
            "board": ["X", "X", "", "", "", "", "", "", ""],
            "player_move": 2,
            "difficulty": "hard",
        },
    ],
)
def test_post_move_rejects_invalid_requests(client, payload: dict) -> None:
    """Invalid payloads return HTTP 400 with a JSON error message."""
    response = client.post("/api/move", json=payload)
    assert response.status_code == 400
    data = response.get_json()
    assert "error" in data


def test_invalid_json_body_returns_400(client) -> None:
    """Malformed JSON body returns HTTP 400 JSON error."""
    response = client.post(
        "/api/move", data="not-json", content_type="application/json"
    )
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_unknown_route_returns_404_json(client) -> None:
    """Unknown routes return HTTP 404 JSON error."""
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    assert "error" in response.get_json()


def test_wrong_method_returns_405_json(client) -> None:
    """Unsupported HTTP methods return HTTP 405 JSON error."""
    response = client.get("/api/move")
    assert response.status_code == 405
    assert "error" in response.get_json()


def test_post_move_with_player_symbol_o(client) -> None:
    """Human playing as O receives AI counter-move with X."""
    response = client.post(
        "/api/move",
        json={
            "board": ["", "", "", "", "", "", "", "", ""],
            "player_move": 4,
            "difficulty": "hard",
            "player_symbol": "O",
        },
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["board"][4] == "O"
    assert isinstance(data["ai_move"], int)
    assert data["board"][data["ai_move"]] == "X"
    assert data["status"] == "in_progress"


def test_post_ai_first_when_player_symbol_o(client) -> None:
    """When human chooses O, /api/ai-first opens with X."""
    response = client.post(
        "/api/ai-first", json={"difficulty": "hard", "player_symbol": "O"}
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["board"][data["ai_move"]] == "X"
    assert data["board"].count("X") == 1
    assert data["board"].count("O") == 0


def test_post_move_rejects_invalid_player_symbol(client) -> None:
    """Unsupported player_symbol returns HTTP 400."""
    response = client.post(
        "/api/move",
        json={
            "board": ["", "", "", "", "", "", "", "", ""],
            "player_move": 0,
            "difficulty": "hard",
            "player_symbol": "Z",
        },
    )
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_full_game_flow_when_human_plays_o(client) -> None:
    """Verify multi-turn gameplay preserves human=O and ai=X across all moves."""
    board = ["", "", "", "", "", "", "", "", ""]
    status = "in_progress"

    while status == "in_progress":
        next_human_move = board.index("")
        response = client.post(
            "/api/move",
            json={
                "board": board,
                "player_move": next_human_move,
                "difficulty": "hard",
                "player_symbol": "O",
            },
        )
        assert response.status_code == 200
        data = response.get_json()
        assert data["board"][next_human_move] == "O"
        if data["ai_move"] is not None:
            assert data["board"][data["ai_move"]] == "X"
        board = data["board"]
        status = data["status"]

    assert status in ("ai_win", "draw")
