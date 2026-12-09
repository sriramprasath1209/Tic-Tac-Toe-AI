"""Flask entry point and REST API routes for the Tic-Tac-Toe AI application."""

from __future__ import annotations

import os
from typing import Any

from flask import Flask, jsonify, render_template, request
from werkzeug.exceptions import BadRequest

from backend.ai_engine import choose_move
from backend.config import (
    DEFAULT_DIFFICULTY,
    HUMAN_SYMBOL,
    STATUS_IN_PROGRESS,
)
from backend.game_logic import (
    InvalidMoveError,
    apply_move,
    create_empty_board,
    evaluate_board,
    get_opponent_symbol,
    validate_difficulty,
    validate_player_symbol,
)

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0


@app.after_request
def disable_caching(response):
    """Prevent browser caching of dynamic HTML and ES module assets."""
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    return response


def _parse_json_payload() -> dict[str, Any]:
    """Parse and validate that the incoming request body is a JSON object."""
    try:
        payload = request.get_json(force=False, silent=False)
    except BadRequest as exc:
        raise InvalidMoveError("Request body must be valid JSON.") from exc

    if not isinstance(payload, dict):
        raise InvalidMoveError("Request body must be a JSON object.")
    return payload


def _build_move_response(
    board: list[str],
    ai_move: int | None,
    status: str,
    winning_line: list[int] | None,
    nodes_evaluated: int,
    time_ms: float,
) -> tuple[Any, int]:
    """Construct the standardized JSON payload for move endpoints."""
    return (
        jsonify(
            {
                "board": board,
                "ai_move": ai_move,
                "status": status,
                "winning_line": winning_line,
                "nodes_evaluated": nodes_evaluated,
                "time_ms": time_ms,
            }
        ),
        200,
    )


@app.get("/")
def index() -> str:
    """Serve the main Tic-Tac-Toe AI web interface."""
    return render_template("index.html")


@app.get("/api/health")
def health_check() -> tuple[Any, int]:
    """Return service health status."""
    return jsonify({"status": "ok"}), 200


@app.post("/api/move")
def handle_move() -> tuple[Any, int]:
    """Apply the human move, validate state, and respond with the AI counter-move."""
    payload = _parse_json_payload()

    if "board" not in payload:
        raise InvalidMoveError("Missing required field: 'board'.")
    if "player_move" not in payload:
        raise InvalidMoveError("Missing required field: 'player_move'.")

    difficulty = validate_difficulty(payload.get("difficulty", DEFAULT_DIFFICULTY))
    player_symbol = validate_player_symbol(payload.get("player_symbol", HUMAN_SYMBOL))
    ai_symbol = get_opponent_symbol(player_symbol)

    board_after_human = apply_move(
        payload["board"], payload["player_move"], player_symbol
    )

    status, winning_line = evaluate_board(board_after_human, human_symbol=player_symbol)
    if status != STATUS_IN_PROGRESS:
        return _build_move_response(
            board=board_after_human,
            ai_move=None,
            status=status,
            winning_line=winning_line,
            nodes_evaluated=0,
            time_ms=0.0,
        )

    ai_result = choose_move(
        board_after_human, difficulty=difficulty, ai_symbol=ai_symbol
    )
    board_after_ai = apply_move(board_after_human, ai_result.move, ai_symbol)
    final_status, final_winning_line = evaluate_board(
        board_after_ai, human_symbol=player_symbol
    )

    return _build_move_response(
        board=board_after_ai,
        ai_move=ai_result.move,
        status=final_status,
        winning_line=final_winning_line,
        nodes_evaluated=ai_result.nodes_evaluated,
        time_ms=ai_result.time_ms,
    )


@app.post("/api/ai-first")
def handle_ai_first() -> tuple[Any, int]:
    """Start a game where the AI plays the opening move."""
    payload = _parse_json_payload()
    difficulty = validate_difficulty(payload.get("difficulty", DEFAULT_DIFFICULTY))
    player_symbol = validate_player_symbol(payload.get("player_symbol", HUMAN_SYMBOL))
    ai_symbol = get_opponent_symbol(player_symbol)

    empty_board = create_empty_board()
    ai_result = choose_move(empty_board, difficulty=difficulty, ai_symbol=ai_symbol)
    board_after_ai = apply_move(empty_board, ai_result.move, ai_symbol)
    status, winning_line = evaluate_board(board_after_ai, human_symbol=player_symbol)

    return _build_move_response(
        board=board_after_ai,
        ai_move=ai_result.move,
        status=status,
        winning_line=winning_line,
        nodes_evaluated=ai_result.nodes_evaluated,
        time_ms=ai_result.time_ms,
    )


@app.errorhandler(InvalidMoveError)
def handle_invalid_move(error: InvalidMoveError) -> tuple[Any, int]:
    """Return HTTP 400 JSON errors for rule or payload validation failures."""
    return jsonify({"error": str(error)}), 400


@app.errorhandler(404)
def handle_not_found(_error: Exception) -> tuple[Any, int]:
    """Return HTTP 404 JSON error for unknown endpoints."""
    return jsonify({"error": "Endpoint not found."}), 404


@app.errorhandler(405)
def handle_method_not_allowed(_error: Exception) -> tuple[Any, int]:
    """Return HTTP 405 JSON error for unsupported HTTP methods."""
    return jsonify({"error": "Method not allowed."}), 405


@app.errorhandler(500)
def handle_internal_error(_error: Exception) -> tuple[Any, int]:
    """Return HTTP 500 JSON error for unexpected server failures."""
    return jsonify({"error": "An unexpected internal server error occurred."}), 500


if __name__ == "__main__":
    debug_mode = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=debug_mode, use_reloader=True)
