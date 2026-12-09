"""Configuration constants for the Tic-Tac-Toe AI application."""

HUMAN_SYMBOL: str = "X"
AI_SYMBOL: str = "O"
EMPTY_CELL: str = ""
VALID_SYMBOLS: frozenset[str] = frozenset({HUMAN_SYMBOL, AI_SYMBOL, EMPTY_CELL})

BOARD_SIZE: int = 9

# All 8 winning line index triplets on a 3x3 row-major board.
WINNING_COMBINATIONS: tuple[tuple[int, int, int], ...] = (
    (0, 1, 2),  # Top row
    (3, 4, 5),  # Middle row
    (6, 7, 8),  # Bottom row
    (0, 3, 6),  # Left column
    (1, 4, 7),  # Middle column
    (2, 5, 8),  # Right column
    (0, 4, 8),  # Main diagonal
    (2, 4, 6),  # Anti-diagonal
)

# Priority order (center -> corners -> edges) improves alpha-beta pruning efficiency.
MOVE_ORDER: tuple[int, ...] = (4, 0, 2, 6, 8, 1, 3, 5, 7)

DIFFICULTY_EASY: str = "easy"
DIFFICULTY_MEDIUM: str = "medium"
DIFFICULTY_HARD: str = "hard"
VALID_DIFFICULTIES: frozenset[str] = frozenset(
    {DIFFICULTY_EASY, DIFFICULTY_MEDIUM, DIFFICULTY_HARD}
)
DEFAULT_DIFFICULTY: str = DIFFICULTY_HARD

# Difficulty tuning parameters.
MEDIUM_MAX_DEPTH: int = 2
EASY_RANDOM_PROBABILITY: float = 0.75

# Authoritative game status values returned by the API.
STATUS_IN_PROGRESS: str = "in_progress"
STATUS_HUMAN_WIN: str = "human_win"
STATUS_AI_WIN: str = "ai_win"
STATUS_DRAW: str = "draw"
