"""Unit and exhaustive game-tree tests for backend.ai_engine."""

from __future__ import annotations

import random

from backend.ai_engine import choose_move
from backend.config import (
    AI_SYMBOL,
    DIFFICULTY_EASY,
    DIFFICULTY_HARD,
    DIFFICULTY_MEDIUM,
    HUMAN_SYMBOL,
    STATUS_HUMAN_WIN,
    STATUS_IN_PROGRESS,
)
from backend.game_logic import (
    apply_move,
    create_empty_board,
    evaluate_board,
    get_available_moves,
)


def test_ai_takes_immediate_win() -> None:
    """Hard and Medium AI must take an immediate winning move when available."""
    # O can win immediately at index 2 (top row: 0, 1, 2).
    board = [
        "O", "O", "",
        "X", "X", "",
        "X", "", "",
    ]
    for difficulty in (DIFFICULTY_HARD, DIFFICULTY_MEDIUM):
        result = choose_move(board, difficulty=difficulty)
        assert result.move == 2
        assert result.nodes_evaluated >= 1
        assert result.time_ms >= 0.0


def test_ai_prefers_faster_win_over_slower_win() -> None:
    """Depth-scored Minimax must pick an immediate win over a delayed win."""
    # O has two in a row at (0, 1) -> immediate win at 2, and another line at (0, 3) -> 6.
    # Actually at (3, 4) -> 5 vs delayed win: let's set immediate win at 2 while 6 is empty.
    board = [
        "O", "O", "",
        "X", "X", "",
        "", "", "X",
    ]
    result = choose_move(board, difficulty=DIFFICULTY_HARD)
    assert result.move == 2
    assert result.score == 9  # 10 - depth(1)


def test_ai_blocks_immediate_human_win() -> None:
    """Hard and Medium AI must block an immediate human 3-in-a-row threat."""
    # X threatens to win at index 8 via main diagonal (0, 4, 8).
    board = [
        "X", "", "",
        "", "X", "",
        "O", "", "",
    ]
    for difficulty in (DIFFICULTY_HARD, DIFFICULTY_MEDIUM):
        result = choose_move(board, difficulty=difficulty)
        assert result.move == 8


def test_ai_hard_never_loses_human_first() -> None:
    """Exhaustively test ALL possible human move sequences when human moves first."""
    memo: dict[tuple[str, ...], int] = {}
    terminal_outcomes: list[str] = []

    def simulate_human_turn(board: list[str]) -> None:
        status, _ = evaluate_board(board)
        if status != STATUS_IN_PROGRESS:
            assert status != STATUS_HUMAN_WIN, f"Human won on board: {board}"
            terminal_outcomes.append(status)
            return

        for move in get_available_moves(board):
            board_after_human = apply_move(board, move, HUMAN_SYMBOL)
            human_status, _ = evaluate_board(board_after_human)
            if human_status != STATUS_IN_PROGRESS:
                assert human_status != STATUS_HUMAN_WIN, (
                    f"Human won after move {move} on board: {board_after_human}"
                )
                terminal_outcomes.append(human_status)
                continue

            board_key = tuple(board_after_human)
            if board_key not in memo:
                ai_result = choose_move(board_after_human, difficulty=DIFFICULTY_HARD)
                memo[board_key] = ai_result.move

            board_after_ai = apply_move(board_after_human, memo[board_key], AI_SYMBOL)
            simulate_human_turn(board_after_ai)

    simulate_human_turn(create_empty_board())
    assert len(terminal_outcomes) > 0
    assert STATUS_HUMAN_WIN not in terminal_outcomes


def test_ai_hard_never_loses_ai_first() -> None:
    """Exhaustively test ALL possible human move sequences when AI moves first."""
    memo: dict[tuple[str, ...], int] = {}
    terminal_outcomes: list[str] = []

    def simulate_human_turn(board: list[str]) -> None:
        status, _ = evaluate_board(board)
        if status != STATUS_IN_PROGRESS:
            assert status != STATUS_HUMAN_WIN, f"Human won on board: {board}"
            terminal_outcomes.append(status)
            return

        for move in get_available_moves(board):
            board_after_human = apply_move(board, move, HUMAN_SYMBOL)
            human_status, _ = evaluate_board(board_after_human)
            if human_status != STATUS_IN_PROGRESS:
                assert human_status != STATUS_HUMAN_WIN, (
                    f"Human won after move {move} on board: {board_after_human}"
                )
                terminal_outcomes.append(human_status)
                continue

            board_key = tuple(board_after_human)
            if board_key not in memo:
                ai_result = choose_move(board_after_human, difficulty=DIFFICULTY_HARD)
                memo[board_key] = ai_result.move

            board_after_ai = apply_move(board_after_human, memo[board_key], AI_SYMBOL)
            simulate_human_turn(board_after_ai)

    empty = create_empty_board()
    opening = choose_move(empty, difficulty=DIFFICULTY_HARD)
    board_after_opening = apply_move(empty, opening.move, AI_SYMBOL)
    simulate_human_turn(board_after_opening)

    assert len(terminal_outcomes) > 0
    assert STATUS_HUMAN_WIN not in terminal_outcomes


def test_easy_mode_returns_legal_move() -> None:
    """Easy AI always returns a valid empty cell index."""
    board = ["X", "O", "", "X", "", "", "", "", ""]
    rng = random.Random(42)
    for _ in range(15):
        result = choose_move(board, difficulty=DIFFICULTY_EASY, rng=rng)
        assert result.move in get_available_moves(board)


def test_ai_as_x_takes_win_and_blocks_o() -> None:
    """When human chooses O, AI playing as X takes immediate wins and blocks O threats."""
    win_board = ["X", "X", "", "O", "O", "", "O", "", ""]
    win_result = choose_move(win_board, difficulty=DIFFICULTY_HARD, ai_symbol=HUMAN_SYMBOL)
    assert win_result.move == 2

    block_board = ["O", "", "", "", "O", "", "X", "", ""]
    block_result = choose_move(block_board, difficulty=DIFFICULTY_HARD, ai_symbol=HUMAN_SYMBOL)
    assert block_result.move == 8


def test_ai_as_x_hard_never_loses_when_human_plays_o() -> None:
    """Exhaustively prove Hard AI playing X never loses against human playing O."""
    memo: dict[tuple[str, ...], int] = {}
    terminal_outcomes: list[str] = []

    def simulate_human_turn(board: list[str]) -> None:
        status, _ = evaluate_board(board, human_symbol=AI_SYMBOL)
        if status != STATUS_IN_PROGRESS:
            assert status != STATUS_HUMAN_WIN, f"Human (O) won on board: {board}"
            terminal_outcomes.append(status)
            return

        for move in get_available_moves(board):
            board_after_human = apply_move(board, move, AI_SYMBOL)
            human_status, _ = evaluate_board(board_after_human, human_symbol=AI_SYMBOL)
            if human_status != STATUS_IN_PROGRESS:
                assert human_status != STATUS_HUMAN_WIN, (
                    f"Human (O) won after move {move} on board: {board_after_human}"
                )
                terminal_outcomes.append(human_status)
                continue

            board_key = tuple(board_after_human)
            if board_key not in memo:
                ai_result = choose_move(
                    board_after_human, difficulty=DIFFICULTY_HARD, ai_symbol=HUMAN_SYMBOL
                )
                memo[board_key] = ai_result.move

            board_after_ai = apply_move(board_after_human, memo[board_key], HUMAN_SYMBOL)
            simulate_human_turn(board_after_ai)

    # Case 1: Human (O) moves first
    simulate_human_turn(create_empty_board())
    # Case 2: AI (X) moves first
    empty = create_empty_board()
    opening = choose_move(empty, difficulty=DIFFICULTY_HARD, ai_symbol=HUMAN_SYMBOL)
    simulate_human_turn(apply_move(empty, opening.move, HUMAN_SYMBOL))

    assert len(terminal_outcomes) > 0
    assert STATUS_HUMAN_WIN not in terminal_outcomes
