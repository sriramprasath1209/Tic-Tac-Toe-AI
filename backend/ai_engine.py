"""Minimax AI engine with alpha-beta pruning and configurable difficulty."""

from __future__ import annotations

import math
import random
import time
from dataclasses import dataclass

from backend.config import (
    AI_SYMBOL,
    DEFAULT_DIFFICULTY,
    DIFFICULTY_EASY,
    DIFFICULTY_HARD,
    DIFFICULTY_MEDIUM,
    EASY_RANDOM_PROBABILITY,
    EMPTY_CELL,
    HUMAN_SYMBOL,
    MEDIUM_MAX_DEPTH,
    MOVE_ORDER,
)
from backend.game_logic import (
    InvalidMoveError,
    check_winner,
    get_available_moves,
    get_opponent_symbol,
    is_board_full,
    validate_board,
    validate_difficulty,
    validate_player_symbol,
)


@dataclass(frozen=True)
class AIMoveResult:
    """Encapsulates the AI's selected move and search telemetry."""

    move: int
    score: int
    nodes_evaluated: int
    time_ms: float


def _ordered_available_moves(board: list[str]) -> list[int]:
    """Return empty indices ordered center -> corners -> edges for faster pruning."""
    return [idx for idx in MOVE_ORDER if board[idx] == EMPTY_CELL]


def minimax(
    board: list[str],
    depth: int,
    is_maximizing: bool,
    alpha: float,
    beta: float,
    max_depth: int | None = None,
    stats: dict[str, int] | None = None,
    ai_symbol: str = AI_SYMBOL,
    human_symbol: str = HUMAN_SYMBOL,
) -> int:
    """Evaluate board position recursively using Minimax with alpha-beta pruning.

    Scoring favors faster AI wins (``10 - depth``) and slower human wins
    (``depth - 10``), with ``0`` for draws or depth-limited cutoffs.
    """
    if stats is not None:
        stats["nodes"] += 1

    winner, _ = check_winner(board)
    if winner == ai_symbol:
        return 10 - depth
    if winner == human_symbol:
        return depth - 10
    if is_board_full(board):
        return 0
    if max_depth is not None and depth >= max_depth:
        return 0

    moves = _ordered_available_moves(board)

    if is_maximizing:
        best_score = -math.inf
        for move in moves:
            board[move] = ai_symbol
            score = minimax(
                board,
                depth + 1,
                False,
                alpha,
                beta,
                max_depth=max_depth,
                stats=stats,
                ai_symbol=ai_symbol,
                human_symbol=human_symbol,
            )
            board[move] = EMPTY_CELL
            if score > best_score:
                best_score = score
            if best_score > alpha:
                alpha = best_score
            if beta <= alpha:
                break
        return int(best_score)

    best_score = math.inf
    for move in moves:
        board[move] = human_symbol
        score = minimax(
            board,
            depth + 1,
            True,
            alpha,
            beta,
            max_depth=max_depth,
            stats=stats,
            ai_symbol=ai_symbol,
            human_symbol=human_symbol,
        )
        board[move] = EMPTY_CELL
        if score < best_score:
            best_score = score
        if best_score < beta:
            beta = best_score
        if beta <= alpha:
            break
    return int(best_score)


def _select_minimax_move(
    board: list[str],
    max_depth: int | None,
    ai_symbol: str = AI_SYMBOL,
    randomize_ties: bool = False,
    rng: random.Random | None = None,
) -> tuple[int, int, int]:
    """Evaluate all legal moves and return ``(best_move, best_score, nodes)``."""
    working_board = list(board)
    moves = _ordered_available_moves(working_board)
    if not moves:
        raise InvalidMoveError("No available moves on the board.")

    human_symbol = get_opponent_symbol(ai_symbol)
    stats = {"nodes": 0}
    alpha = -math.inf
    beta = math.inf
    best_score = -math.inf
    best_moves: list[int] = []

    for move in moves:
        working_board[move] = ai_symbol
        score = minimax(
            working_board,
            depth=1,
            is_maximizing=False,
            alpha=alpha,
            beta=beta,
            max_depth=max_depth,
            stats=stats,
            ai_symbol=ai_symbol,
            human_symbol=human_symbol,
        )
        working_board[move] = EMPTY_CELL

        if score > best_score:
            best_score = score
            best_moves = [move]
        elif score == best_score:
            best_moves.append(move)

        # Tighten alpha only for deterministic search so tied optimal moves
        # are all collected accurately when tie randomization is enabled.
        if not randomize_ties and best_score > alpha:
            alpha = best_score

    if randomize_ties and len(best_moves) > 1:
        chooser = rng or random
        chosen_move = chooser.choice(best_moves)
    else:
        chosen_move = best_moves[0]

    return chosen_move, int(best_score), stats["nodes"]


def choose_move(
    board: list[str],
    difficulty: str = DEFAULT_DIFFICULTY,
    ai_symbol: str = AI_SYMBOL,
    rng: random.Random | None = None,
) -> AIMoveResult:
    """Select the AI's next move for the given board, symbol, and difficulty level."""
    validated_board = validate_board(board)
    validated_difficulty = validate_difficulty(difficulty)
    validated_ai_symbol = validate_player_symbol(ai_symbol)

    available = get_available_moves(validated_board)
    if not available:
        raise InvalidMoveError("No available moves remaining on the board.")

    winner, _ = check_winner(validated_board)
    if winner is not None:
        raise InvalidMoveError("Cannot select AI move: game is already won.")

    start_time = time.perf_counter()
    chooser = rng or random

    if validated_difficulty == DIFFICULTY_EASY:
        if chooser.random() < EASY_RANDOM_PROBABILITY:
            move = chooser.choice(available)
            score = 0
            nodes = 1
        else:
            move, score, nodes = _select_minimax_move(
                validated_board,
                max_depth=MEDIUM_MAX_DEPTH,
                ai_symbol=validated_ai_symbol,
                randomize_ties=True,
                rng=rng,
            )
    elif validated_difficulty == DIFFICULTY_MEDIUM:
        move, score, nodes = _select_minimax_move(
            validated_board,
            max_depth=MEDIUM_MAX_DEPTH,
            ai_symbol=validated_ai_symbol,
            randomize_ties=True,
            rng=rng,
        )
    else:  # DIFFICULTY_HARD
        move, score, nodes = _select_minimax_move(
            validated_board,
            max_depth=None,
            ai_symbol=validated_ai_symbol,
            randomize_ties=False,
            rng=rng,
        )

    elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 3)
    return AIMoveResult(
        move=move,
        score=score,
        nodes_evaluated=nodes,
        time_ms=elapsed_ms,
    )
