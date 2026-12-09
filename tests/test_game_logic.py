"""Unit tests for backend.game_logic rules, validation, and outcome detection."""

from __future__ import annotations

import pytest

from backend.config import (
    AI_SYMBOL,
    HUMAN_SYMBOL,
    STATUS_AI_WIN,
    STATUS_DRAW,
    STATUS_HUMAN_WIN,
    STATUS_IN_PROGRESS,
    WINNING_COMBINATIONS,
)
from backend.game_logic import (
    InvalidMoveError,
    apply_move,
    check_winner,
    create_empty_board,
    evaluate_board,
    get_available_moves,
    is_board_full,
    validate_board,
    validate_difficulty,
    validate_player_symbol,
)


@pytest.mark.parametrize("combo", WINNING_COMBINATIONS)
@pytest.mark.parametrize("player", [HUMAN_SYMBOL, AI_SYMBOL])
def test_all_winning_combinations_for_both_players(
    combo: tuple[int, int, int], player: str
) -> None:
    """Every one of the 8 winning lines should be detected for both X and O."""
    board = create_empty_board()
    for idx in combo:
        board[idx] = player

    winner, line = check_winner(board)
    assert winner == player
    assert line == list(combo)

    status, eval_line = evaluate_board(board)
    expected_status = STATUS_HUMAN_WIN if player == HUMAN_SYMBOL else STATUS_AI_WIN
    assert status == expected_status
    assert eval_line == list(combo)


def test_draw_detection() -> None:
    """A full board with no winner should evaluate as a draw."""
    draw_board = [
        "X", "O", "X",
        "X", "O", "O",
        "O", "X", "X",
    ]
    assert is_board_full(draw_board) is True
    assert check_winner(draw_board) == (None, None)
    assert evaluate_board(draw_board) == (STATUS_DRAW, None)


def test_in_progress_board() -> None:
    """An incomplete board without a winner evaluates as in_progress."""
    board = ["X", "", "O", "", "", "", "", "", ""]
    assert is_board_full(board) is False
    assert evaluate_board(board) == (STATUS_IN_PROGRESS, None)
    assert get_available_moves(board) == [1, 3, 4, 5, 6, 7, 8]


def test_apply_move_valid_human_and_ai() -> None:
    """Valid moves should return a new board without mutating the input."""
    board = create_empty_board()
    after_x = apply_move(board, 4, HUMAN_SYMBOL)
    assert board == create_empty_board()
    assert after_x[4] == HUMAN_SYMBOL

    after_o = apply_move(after_x, 0, AI_SYMBOL)
    assert after_o[0] == AI_SYMBOL
    assert after_o[4] == HUMAN_SYMBOL


def test_apply_move_rejects_occupied_cell() -> None:
    """Moving onto an already occupied cell raises InvalidMoveError."""
    board = ["X", "O", "", "", "", "", "", "", ""]
    with pytest.raises(InvalidMoveError, match="already occupied"):
        apply_move(board, 1, HUMAN_SYMBOL)


@pytest.mark.parametrize("bad_index", [-1, 9, 100, "4", True, False, None])
def test_apply_move_rejects_out_of_range_or_non_int(bad_index: object) -> None:
    """Out-of-range or non-integer indices must be rejected."""
    board = create_empty_board()
    with pytest.raises(InvalidMoveError):
        apply_move(board, bad_index, HUMAN_SYMBOL)


def test_apply_move_rejects_wrong_turn() -> None:
    """Human cannot move twice in a row when X already exceeds O."""
    board = ["X", "", "", "", "", "", "", "", ""]
    with pytest.raises(InvalidMoveError, match="Invalid turn"):
        apply_move(board, 1, HUMAN_SYMBOL)


def test_apply_move_allows_human_after_ai_first() -> None:
    """When AI opens first (O=1, X=0), human X can legally respond."""
    board = ["", "", "", "", "O", "", "", "", ""]
    updated = apply_move(board, 0, HUMAN_SYMBOL)
    assert updated[0] == HUMAN_SYMBOL
    assert updated[4] == AI_SYMBOL


def test_apply_move_rejects_move_after_game_over() -> None:
    """Moves after a win or draw must be rejected."""
    won_board = [
        "X", "X", "X",
        "O", "O", "",
        "", "", "",
    ]
    with pytest.raises(InvalidMoveError, match="already over"):
        apply_move(won_board, 5, AI_SYMBOL)

    draw_board = [
        "X", "O", "X",
        "X", "O", "O",
        "O", "X", "X",
    ]
    with pytest.raises(InvalidMoveError, match="already over"):
        apply_move(draw_board, 0, HUMAN_SYMBOL)


@pytest.mark.parametrize(
    "bad_board",
    [
        [],
        ["X"] * 8,
        ["X"] * 10,
        "XXXXXXXXX",
        ["X", "Z", "", "", "", "", "", "", ""],
        ["X", "X", "X", "", "", "", "", "", ""],
        ["O", "O", "", "", "", "", "", "", ""],
        [1, "", "", "", "", "", "", "", ""],
    ],
)
def test_validate_board_rejects_invalid_states(bad_board: object) -> None:
    """Malformed boards, invalid symbols, and impossible piece counts fail."""
    with pytest.raises(InvalidMoveError):
        validate_board(bad_board)


def test_validate_difficulty() -> None:
    """Only easy, medium, and hard are valid difficulty strings."""
    assert validate_difficulty("easy") == "easy"
    assert validate_difficulty("medium") == "medium"
    assert validate_difficulty("hard") == "hard"
    for invalid in ("impossible", "HARD", "", None, 1):
        with pytest.raises(InvalidMoveError):
            validate_difficulty(invalid)


def test_validate_player_symbol() -> None:
    """Only X and O are valid player symbols."""
    assert validate_player_symbol("X") == "X"
    assert validate_player_symbol("O") == "O"
    for invalid in ("x", "o", "", "Z", None, 1):
        with pytest.raises(InvalidMoveError):
            validate_player_symbol(invalid)


def test_evaluate_board_when_human_plays_o() -> None:
    """When human_symbol is O, an O line returns human_win and an X line returns ai_win."""
    o_win_board = ["O", "O", "O", "X", "X", "", "", "", ""]
    status, line = evaluate_board(o_win_board, human_symbol=AI_SYMBOL)
    assert status == STATUS_HUMAN_WIN
    assert line == [0, 1, 2]

    x_win_board = ["X", "X", "X", "O", "O", "", "", "", ""]
    status, line = evaluate_board(x_win_board, human_symbol=AI_SYMBOL)
    assert status == STATUS_AI_WIN
    assert line == [0, 1, 2]


def test_apply_move_for_o_first_and_wrong_turn() -> None:
    """O can open on an empty board, and cannot move twice in a row."""
    board = create_empty_board()
    after_o = apply_move(board, 4, AI_SYMBOL)
    assert after_o[4] == AI_SYMBOL
    with pytest.raises(InvalidMoveError, match="Invalid turn"):
        apply_move(after_o, 0, AI_SYMBOL)
