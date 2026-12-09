"""Authoritative Tic-Tac-Toe rules, board validation, and outcome detection.

This module intentionally has zero dependency on ``ai_engine`` so game rules
remain completely decoupled from AI search logic.
"""

from __future__ import annotations

from typing import Sequence

from backend.config import (
    AI_SYMBOL,
    BOARD_SIZE,
    EMPTY_CELL,
    HUMAN_SYMBOL,
    STATUS_AI_WIN,
    STATUS_DRAW,
    STATUS_HUMAN_WIN,
    STATUS_IN_PROGRESS,
    VALID_DIFFICULTIES,
    VALID_SYMBOLS,
    WINNING_COMBINATIONS,
)


class InvalidMoveError(ValueError):
    """Raised when a board state, move index, or turn order violates game rules."""


def create_empty_board() -> list[str]:
    """Return a fresh 9-cell empty board."""
    return [EMPTY_CELL] * BOARD_SIZE


def validate_difficulty(difficulty: object) -> str:
    """Validate and return the requested AI difficulty level."""
    if not isinstance(difficulty, str) or difficulty not in VALID_DIFFICULTIES:
        allowed = ", ".join(sorted(VALID_DIFFICULTIES))
        raise InvalidMoveError(
            f"Invalid difficulty {difficulty!r}. Expected one of: {allowed}."
        )
    return difficulty


def validate_player_symbol(symbol: object) -> str:
    """Validate and return a player symbol ('X' or 'O')."""
    if not isinstance(symbol, str) or symbol not in (HUMAN_SYMBOL, AI_SYMBOL):
        raise InvalidMoveError(
            f"Invalid player symbol {symbol!r}. Expected 'X' or 'O'."
        )
    return symbol


def get_opponent_symbol(symbol: str) -> str:
    """Return the opposing symbol ('O' for 'X', 'X' for 'O')."""
    return AI_SYMBOL if symbol == HUMAN_SYMBOL else HUMAN_SYMBOL


def validate_board(board: object) -> list[str]:
    """Validate board structure, cell symbols, and X/O piece count parity.

    Returns a clean shallow copy of the validated board list.
    """
    if not isinstance(board, list) or len(board) != BOARD_SIZE:
        raise InvalidMoveError(
            f"Board must be a list of exactly {BOARD_SIZE} cells."
        )

    for idx, cell in enumerate(board):
        if not isinstance(cell, str) or cell not in VALID_SYMBOLS:
            raise InvalidMoveError(
                f"Invalid symbol {cell!r} at index {idx}. Allowed: 'X', 'O', or ''."
            )

    x_count = board.count(HUMAN_SYMBOL)
    o_count = board.count(AI_SYMBOL)
    if abs(x_count - o_count) > 1:
        raise InvalidMoveError(
            f"Impossible board state: X count ({x_count}) and O count ({o_count}) differ by more than 1."
        )

    return list(board)


def check_winner(board: Sequence[str]) -> tuple[str | None, list[int] | None]:
    """Return ``(winner_symbol, winning_line)`` if a player has 3-in-a-row."""
    for a, b, c in WINNING_COMBINATIONS:
        symbol = board[a]
        if symbol != EMPTY_CELL and symbol == board[b] == board[c]:
            return symbol, [a, b, c]
    return None, None


def is_board_full(board: Sequence[str]) -> bool:
    """Return True when every cell on the board is occupied."""
    return all(cell != EMPTY_CELL for cell in board)


def get_available_moves(board: Sequence[str]) -> list[int]:
    """Return indices of all empty cells in ascending order."""
    return [idx for idx, cell in enumerate(board) if cell == EMPTY_CELL]


def evaluate_board(
    board: Sequence[str], human_symbol: str = HUMAN_SYMBOL
) -> tuple[str, list[int] | None]:
    """Determine authoritative game status and winning line for ``human_symbol``."""
    ai_symbol = get_opponent_symbol(human_symbol)
    winner, line = check_winner(board)
    if winner == human_symbol:
        return STATUS_HUMAN_WIN, line
    if winner == ai_symbol:
        return STATUS_AI_WIN, line
    if is_board_full(board):
        return STATUS_DRAW, None
    return STATUS_IN_PROGRESS, None


def _validate_turn_for_player(board: Sequence[str], player: str) -> None:
    """Verify that it is legally ``player``'s turn given current X/O counts."""
    x_count = board.count(HUMAN_SYMBOL)
    o_count = board.count(AI_SYMBOL)

    if player == HUMAN_SYMBOL:
        # Human (X) can move when X==O (human-first) or O==X+1 (AI-first).
        if x_count > o_count:
            raise InvalidMoveError(
                "Invalid turn: it is O's turn, not X's turn."
            )
    elif player == AI_SYMBOL:
        # AI (O) can move when X==O+1 (human-first) or X==O (AI-first / opening).
        if o_count > x_count:
            raise InvalidMoveError(
                "Invalid turn: it is X's turn, not O's turn."
            )
    else:
        raise InvalidMoveError(f"Unknown player symbol {player!r}.")


def apply_move(board: list[str], index: object, player: str) -> list[str]:
    """Validate and apply a move for ``player`` at ``index``, returning a new board."""
    validated_board = validate_board(board)

    status, _ = evaluate_board(validated_board)
    if status != STATUS_IN_PROGRESS:
        raise InvalidMoveError(
            f"Cannot place move: game is already over ({status})."
        )

    _validate_turn_for_player(validated_board, player)

    if isinstance(index, bool) or not isinstance(index, int):
        raise InvalidMoveError(
            f"Move index must be an integer between 0 and {BOARD_SIZE - 1}."
        )

    if not (0 <= index < BOARD_SIZE):
        raise InvalidMoveError(
            f"Move index {index} is out of range (must be 0 to {BOARD_SIZE - 1})."
        )

    if validated_board[index] != EMPTY_CELL:
        raise InvalidMoveError(f"Cell {index} is already occupied.")

    updated_board = list(validated_board)
    updated_board[index] = player
    return updated_board
