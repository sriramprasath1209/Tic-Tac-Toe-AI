<div align="center">

# Tic-Tac-Toe AI

**A full-stack web application where a human competes against an unbeatable AI opponent powered by the Minimax algorithm with alpha-beta pruning.**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1%2B-111827?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563EB.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-71%20Passed-16A34A?logo=pytest&logoColor=white)](#9-testing)
[![Status](https://img.shields.io/badge/Status-Active-0EA5E9)](#1-overview)

[Overview](#1-overview) · [Architecture](#4-system-architecture) · [How the AI Works](#5-how-the-ai-works) · [API Docs](#8-api-documentation) · [Screenshots](#10-demo-and-screenshots) · [Getting Started](#7-getting-started)

</div>

---

## 1. Overview

Tic-Tac-Toe AI is a full-stack web application built to demonstrate deterministic game-tree search, clean three-layer software architecture, and responsive frontend engineering without heavy client-side frameworks. Built during an internship program and presented to engineering peers, the system enforces all game rules, board validation, and outcome detection on a Python Flask backend while keeping the browser focused on rendering and user interaction.

The AI engine evaluates future game states recursively via Minimax with alpha-beta pruning, giving players three difficulty levels—including an exhaustively verified, unbeatable **Hard** mode—paired with real-time search telemetry and step-by-step match replay.

### Table of Contents

- [1. Overview](#1-overview)
- [2. Key Features](#2-key-features)
- [3. Tech Stack](#3-tech-stack)
- [4. System Architecture](#4-system-architecture)
- [5. How the AI Works](#5-how-the-ai-works)
- [6. Project Structure](#6-project-structure)
- [7. Getting Started](#7-getting-started)
- [8. API Documentation](#8-api-documentation)
- [9. Testing](#9-testing)
- [10. Demo and Screenshots](#10-demo-and-screenshots)
- [11. Engineering Highlights](#11-engineering-highlights)
- [12. Challenges and Learnings](#12-challenges-and-learnings)
- [13. Future Improvements](#13-future-improvements)
- [14. Author](#14-author)
- [15. License and Acknowledgements](#15-license-and-acknowledgements)

---

## 2. Key Features

- **Unbeatable Minimax AI (`Hard` Mode)**: Full-depth Minimax search with alpha-beta pruning, depth-weighted scoring (`+10 - depth` / `depth - 10` / `0`), and center-corner-edge move ordering (`4, 0, 2, 6, 8, 1, 3, 5, 7`). Verified via exhaustive game-tree tests to never lose regardless of whether the human plays `X` or `O`, first or second.
- **Three Difficulty Modes**:
  - `Easy`: Random legal move selection (`75%` probability) mixed with depth-limited Minimax (`25%`).
  - `Medium`: Depth-limited Minimax (`max_depth = 2`) with randomized tie-breaking; takes immediate wins and blocks 1-ply threats while remaining vulnerable to deeper forks.
  - `Hard` *(default)*: Full-depth deterministic Minimax with alpha-beta pruning.
- **Authoritative Backend Rules & Input Validation**: `backend/game_logic.py` enforces board length (`9`), valid symbols (`"X"`, `"O"`, `""`), turn parity, bounds checking (rejecting booleans and non-integers), occupied-cell rejection, and post-game move rejection.
- **Dedicated Settings Module**: Configurable modal (`static/js/settings.js`) persisted in `localStorage` for switching **AI Difficulty**, **Your Symbol** (`Play as X` or `Play as O`), **Opening Move** (`You First` or `AI First`), and **Theme** (`Executive Light`, `Cool Mist`, `Warm Ivory`, `Midnight Slate`).
- **Live Telemetry, Stats & Move Timeline**:
  - Top match score pill and balanced **Game Stats** rows for `You`, `AI`, and `Draws` persisted in `localStorage`.
  - Corner move-order badges (`1`–`9`) on placed squares synchronized with a fixed-height scrollable **Move Timeline**.
  - **AI Insights** card reporting active search mode, nodes evaluated, decision time (`ms`), and last selected cell.
- **Full-Screen Match Result & Replay Modals**: Animated outcome popup displaying the winner, move count, and session scores, with a **View Board** option that opens a dedicated **Match Replay** modal playing back every move step-by-step until the user selects **Skip & New Match** / **New Match**.
- **Accessible, Responsive UI**: Semantic HTML5, SVG stroke-draw mark animations (with `prefers-reduced-motion` support), realistic client-side turn pacing (`450–1100 ms`), keyboard grid navigation (`Tab`, `Enter`/`Space`, Arrow keys), ARIA live announcements, and responsive layout down to `320px`.

---

## 3. Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend Language** | Python 3.10+ | Core game rules, validation, and recursive AI decision engine |
| **REST API** | Flask (`>=3.1.0`) | HTTP routing, Jinja2 template delivery, and structured JSON error handling |
| **AI Search** | Minimax + Alpha-Beta Pruning | Optimal game-tree evaluation with move ordering and telemetry |
| **Markup** | HTML5 | Semantic page structure, accessible grid buttons, modal dialogs, ARIA regions |
| **Styling** | CSS3 | Multi-theme CSS custom properties, Grid/Flexbox, keyframe & SVG stroke animations |
| **Frontend Logic** | Vanilla JavaScript (ES6+) | Modular `fetch` API client, settings manager, DOM controller, `localStorage` persistence |
| **Testing** | `pytest` (`>=9.0.0`) | Unit tests, exhaustive game-tree proofs, and Flask test-client integration tests |

---

## 4. System Architecture

The codebase enforces strict separation across three decoupled layers. The rules module (`backend/game_logic.py`) has zero dependency on the AI engine (`backend/ai_engine.py`), and the browser never computes authoritative win or draw outcomes locally.

```mermaid
flowchart LR
    subgraph Frontend["Presentation Layer (Browser)"]
        HTML["templates/index.html + style.css"]
        Game["static/js/game.js"]
        UI["static/js/ui.js"]
        Settings["static/js/settings.js"]
        API["static/js/api.js"]
        HTML --> UI
        Game <--> UI
        Game <--> Settings
        Game --> API
    end

    subgraph Backend["Application & Rules Layer (Flask)"]
        App["app.py (Routes & Error Handlers)"]
        Logic["backend/game_logic.py"]
        Config["backend/config.py"]
        App --> Logic
        Logic --> Config
    end

    subgraph Engine["AI Decision Layer"]
        AI["backend/ai_engine.py (Minimax + Alpha-Beta)"]
        App --> AI
        AI --> Logic
        AI --> Config
    end

    API <-->|"JSON over HTTP"| App
```

- **Frontend (`templates/`, `static/`)**: Renders the 3×3 board, Settings modal, Game Stats, Move Timeline, AI Insights, and Result/Replay modals. Communicates exclusively through `static/js/api.js` and persists scores/settings in `localStorage`.
- **Backend API & Rules (`app.py`, `backend/game_logic.py`, `backend/config.py`)**: Parses and validates JSON payloads, enforces turn parity and board invariants, evaluates terminal states, and returns standardized `400`/`404`/`405`/`500` JSON errors.
- **AI Engine (`backend/ai_engine.py`)**: Consumes board state from `game_logic.py`, selects optimal or difficulty-adjusted moves, and returns `AIMoveResult` telemetry (`move`, `score`, `nodes_evaluated`, `time_ms`).

---

## 5. How the AI Works

### Minimax with Depth-Weighted Scoring

Tic-Tac-Toe is modeled as a two-player, zero-sum, perfect-information game. On `Hard` difficulty, the AI explores the remaining game tree assuming optimal counter-play from the human player:

- **AI win**: `10 - depth` (prefers winning in fewer moves)
- **Human win**: `depth - 10` (delays unavoidable losses as long as possible)
- **Draw** *(or depth cutoff in `Medium` mode)*: `0`

### Alpha-Beta Pruning & Move Ordering

Alpha-beta pruning tracks two bounds during depth-first search:
- **`alpha`**: Best score guaranteed so far for the maximizing player (AI).
- **`beta`**: Best score guaranteed so far for the minimizing player (Human).

Whenever `beta <= alpha`, the current branch cannot influence the parent decision and is pruned immediately. Exploring empty squares in center → corners → edges order (`4, 0, 2, 6, 8, 1, 3, 5, 7`) tightens bounds early and substantially reduces visited nodes without altering the optimal minimax value.

<details>
<summary>Simplified Core Implementation (from <code>backend/ai_engine.py</code>)</summary>

```python
def minimax(board, depth, is_maximizing, alpha, beta, max_depth=None, ai_symbol="O", human_symbol="X"):
    winner, _ = check_winner(board)
    if winner == ai_symbol:
        return 10 - depth
    if winner == human_symbol:
        return depth - 10
    if is_board_full(board):
        return 0
    if max_depth is not None and depth >= max_depth:
        return 0

    for move in _ordered_available_moves(board):
        board[move] = ai_symbol if is_maximizing else human_symbol
        score = minimax(
            board, depth + 1, not is_maximizing, alpha, beta,
            max_depth=max_depth, ai_symbol=ai_symbol, human_symbol=human_symbol,
        )
        board[move] = EMPTY_CELL

        if is_maximizing:
            alpha = max(alpha, score)
        else:
            beta = min(beta, score)
        if beta <= alpha:
            break
    return alpha if is_maximizing else beta
```

</details>

### Complexity & Measured Pruning Impact

- **Time Complexity**: $O(b^d)$ worst-case without pruning, approaching $O(b^{d/2})$ under optimal alpha-beta move ordering (for 3×3 Tic-Tac-Toe, branching factor $b \le 9$ and maximum depth $d = 9$).
- **Space Complexity**: $O(d)$ call-stack space (at most 9 recursive frames using in-place move/undo).
- **Measured Node Counts (`backend/ai_engine.py`, `Hard` mode)**:
  - **Empty board** (9 open cells, AI opening move): `7,864` nodes evaluated (`3.9 ms` measured) compared to `9! = 362,880` terminal leaf permutations without pruning.
  - **After 1st human corner move** (8 open cells): `1,606` nodes evaluated (`0.8 ms` measured).
  - **Mid-game (6 open cells)**: `146` nodes evaluated (`0.08 ms` measured).

Because the full 3×3 game tree is searched without heuristic truncation on `Hard`, the AI never misses a forced draw or winning line—verified exhaustively across all human move sequences in `tests/test_ai_engine.py`.

---

## 6. Project Structure

```text
Tic-Tac-Toe-AI/
├── app.py                     # Flask entry point, HTTP routes, cache headers, JSON error handlers
├── LICENSE                    # MIT License (2026 Sriramprasath R)
├── pytest.ini                 # Pytest pythonpath and test discovery settings
├── requirements.txt           # Minimal runtime and test dependencies (Flask, pytest)
├── README.md                  # Portfolio and developer documentation
├── .gitignore                 # Python, Flask, venv, cache, and IDE ignore rules
├── backend/
│   ├── __init__.py            # Backend package marker
│   ├── config.py              # Symbols, winning lines, move order, difficulty & status constants
│   ├── game_logic.py          # Board validation, turn-parity rules, move application, outcomes
│   └── ai_engine.py           # Minimax with alpha-beta pruning, difficulty modes, search telemetry
├── docs/
│   └── screenshots/           # Committed UI screenshots and .gitkeep
│       ├── .gitkeep
│       ├── dashboard-main.jpg # Main workspace screenshot
│       ├── settings-modal.png # Settings modal screenshot
│       ├── result-popup.jpg   # Match result modal screenshot
│       └── match-replay.jpg   # Step-by-step match replay modal screenshot
├── static/
│   ├── css/
│   │   └── style.css          # Multi-theme CSS variables, SVG stroke animations, responsive layout
│   └── js/
│       ├── api.js             # Fetch API client with friendly network/server error handling
│       ├── settings.js        # Settings modal controller and localStorage preference persistence
│       ├── ui.js              # DOM rendering, SVG marks, move badges, timeline, result/replay modals
│       └── game.js            # Match lifecycle, keyboard grid navigation, scoreboard, replay loop
├── templates/
│   └── index.html             # Semantic HTML5 shell, Settings, Result, and Replay modal markup
└── tests/
    ├── test_game_logic.py     # Unit tests for all 8 win lines, draws, validation, and symbols
    ├── test_ai_engine.py      # Tactical tests and exhaustive unbeatable Hard-mode simulations
    └── test_api.py            # Flask test-client integration tests for endpoints and error codes
```

---

## 7. Getting Started

### Prerequisites

- **Python 3.10+**
- **pip**

### Installation & Local Execution

1. **Clone the repository**
   ```bash
   git clone https://github.com/sriramprasath1209/Tic-Tac-Toe-AI.git
   cd Tic-Tac-Toe-AI
   ```

2. **Create and activate a virtual environment**

   **macOS / Linux:**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

   **Windows (PowerShell):**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run the application**
   ```bash
   python app.py
   ```
   *(If port `5000` is occupied—for example by macOS AirPlay Receiver—override the port with `PORT=5050 python app.py` on macOS/Linux or `$env:PORT="5050"; python app.py` in PowerShell.)*

5. **Open in browser**
   Navigate to `http://127.0.0.1:5000` (or `http://127.0.0.1:5050` if `PORT=5050` was set).

---

## 8. API Documentation

| Method | Path | Request Body (JSON) | Success Response (`200 OK`) | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | — | HTML5 application page | `500` |
| `GET` | `/api/health` | — | `{ "status": "ok" }` | `500` |
| `POST` | `/api/move` | `{ "board": [...], "player_move": 0..8, "difficulty": "hard", "player_symbol": "X" }` | `{ "board", "ai_move", "status", "winning_line", "nodes_evaluated", "time_ms" }` | `400`, `405`, `500` |
| `POST` | `/api/ai-first` | `{ "difficulty": "hard", "player_symbol": "X" }` | `{ "board", "ai_move", "status", "winning_line", "nodes_evaluated", "time_ms" }` | `400`, `405`, `500` |

### Example Request & Response (`POST /api/move`)

**Request:**
```json
{
  "board": ["", "", "", "", "", "", "", "", ""],
  "player_move": 0,
  "difficulty": "hard",
  "player_symbol": "X"
}
```

**Response (`200 OK`):**
```json
{
  "board": ["X", "", "", "", "O", "", "", "", ""],
  "ai_move": 4,
  "status": "in_progress",
  "winning_line": null,
  "nodes_evaluated": 1606,
  "time_ms": 0.817
}
```

**Validation Error (`400 Bad Request`):**
```json
{
  "error": "Cell 0 is already occupied."
}
```

---

## 9. Testing

Run the automated test suite from the repository root:

```bash
pytest -v
```

### Coverage & Verified Results

- **Observed Result**: **`71 passed in 0.14s`** (`pytest -v`)
- **`tests/test_game_logic.py`**: All 8 winning combinations for both `X` and `O`, draw detection, turn-parity enforcement (both human-first and AI-first, as `X` or `O`), occupied/out-of-range/boolean move rejection, post-game move rejection, and malformed board/difficulty/symbol validation.
- **`tests/test_ai_engine.py`**: Immediate win selection, depth-preference scoring, immediate threat blocking, `Easy` mode legality, and **exhaustive game-tree simulations** proving `Hard` mode never loses against any possible sequence of human moves (both `X` and `O`, human-first and AI-first).
- **`tests/test_api.py`**: Flask test-client coverage for `/`, `/api/health`, `/api/move`, `/api/ai-first`, multi-turn `O`-symbol gameplay, and `400`/`404`/`405` JSON error handlers.

---

## 10. Demo and Screenshots

> **Live Demo:** `[PLACEHOLDER: Add deployed application URL (e.g., Render / Railway / Fly.io) when hosted]`

| Main Workspace (`Cool Mist` Theme) | Settings Modal |
| :---: | :---: |
| ![Tic-Tac-Toe AI main workspace](docs/screenshots/dashboard-main.jpg) | ![Settings modal showing difficulty, symbol, opening move, and theme controls](docs/screenshots/settings-modal.png) |

| Full-Screen Match Result Pop-Up | Step-by-Step Match Replay Pop-Up |
| :---: | :---: |
| ![Full-screen match result modal showing victory summary and score strip](docs/screenshots/result-popup.jpg) | ![Full-screen match replay modal showing numbered moves and move timeline](docs/screenshots/match-replay.jpg) |

> **Gameplay GIF Placeholder:**
> ```markdown
> ![Tic-Tac-Toe AI Gameplay Demo](docs/screenshots/gameplay.gif)
> ```
> `[PLACEHOLDER: Record a short gameplay screen capture showing move placement, AI Insights telemetry, and Match Replay, and save it to docs/screenshots/gameplay.gif]`

<details>
<summary>Additional Recommended Screenshots to Capture (Optional)</summary>

| File Path | What to Capture |
| :--- | :--- |
| `docs/screenshots/gameplay.gif` | Full turn cycle: human move, AI thinking indicator, stroke-draw animation, result modal, and replay modal |
| `docs/screenshots/theme-midnight-slate.png` | Dark theme (`Midnight Slate`) showing a winning 3-in-a-row line highlight |
| `docs/screenshots/mobile-responsive.png` | Narrow viewport (`375px` or `320px`) confirming touch-friendly board scaling |

</details>

---

## 11. Engineering Highlights

- **Strict Separation of Concerns**: Decoupled presentation (`static/`, `templates/`), rule validation (`backend/game_logic.py`), and search algorithms (`backend/ai_engine.py`) so each layer can be tested and evolved independently.
- **Server-Side Source of Truth**: Prevented client-side state tampering by enforcing piece-count parity, turn order, and terminal outcomes exclusively on the Python backend.
- **Algorithmic Optimization with Telemetry**: Combined alpha-beta pruning with center-corner-edge move ordering (`7,864` vs `362,880` empty-board leaf permutations) and surfaced live node/timing metrics in the UI.
- **Exhaustive Correctness Verification**: Replaced spot-check AI tests with full game-tree DFS simulations verifying zero human wins are reachable on `Hard` across all move orders and player symbols.
- **Zero-Framework Accessible Frontend**: Built a multi-theme, keyboard-navigable, WCAG-conscious interface (`ARIA` grid labels, `aria-live` announcements, `prefers-reduced-motion`) using only vanilla ES6+ modules and CSS variables.

---

## 12. Challenges and Learnings

- **Symmetric Turn-Parity Validation**: Supporting both `AI First` and configurable `Play as X` / `Play as O` required generalizing turn validation from hardcoded `X`/`O` counts to an invariant checking that the active player never already holds more marks than the opponent.
- **Realistic Pacing Without Slowing Tests**: Adding artificial delays in Python would have slowed exhaustive pytest game-tree runs; isolating turn-pacing delays (`450–1100 ms`) in the frontend controller preserved `0.14s` backend test execution.
- **Browser & Server Cache Consistency**: During development, cached ES module imports and Jinja templates masked backend updates; configuring `TEMPLATES_AUTO_RELOAD`, `Cache-Control: no-store`, and versioned asset queries resolved stale state issues.
- `[PLACEHOLDER: Add one personal takeaway from presenting this project to colleagues during your internship]`
- `[PLACEHOLDER: Add one design or debugging challenge you found most valuable]`

---

## 13. Future Improvements

- **Generalized `N × N` Grid Support**: Extend the engine to 4×4 or 5×5 boards with depth-limited iterative deepening, heuristic evaluation, and transposition tables.
- **Real-Time Multiplayer Mode**: Add WebSocket-based player-vs-player rooms alongside the AI engine.
- **Containerization & CI/CD**: Package with a `Dockerfile` and configure a GitHub Actions workflow to run `pytest` on every pull request.
- **Cloud Deployment**: Deploy behind Gunicorn on a managed platform (Render, Railway, or Fly.io) to provide a persistent live demo URL.
- **Reinforcement-Learning Opponent**: Add an optional Q-learning / self-play agent for side-by-side comparison against deterministic Minimax.

---

## 14. Author

**Sriramprasath R**  
B.Tech Information Technology — SRM Institute of Science and Technology, Tiruchirappalli (2024–2028)

- **GitHub**: [github.com/sriramprasath1209](https://github.com/sriramprasath1209)
- **LinkedIn**: [linkedin.com/in/sriramprasath-r-533477358](https://www.linkedin.com/in/sriramprasath-r-533477358)

*Open to Software Engineering, Full-Stack Development, and AI/ML internship and campus placement opportunities.*

---

## 15. License and Acknowledgements

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

Developed as part of an internship program and demonstrated to engineering colleagues to showcase full-stack API design and game-tree search fundamentals.
