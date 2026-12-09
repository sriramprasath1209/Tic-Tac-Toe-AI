# Tic-Tac-Toe AI

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1%2B-111827?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Tests](https://img.shields.io/badge/Tests-71%20Passing-16A34A?logo=pytest&logoColor=white)](#13-testing)
[![License: MIT](https://img.shields.io/badge/License-MIT-2563EB.svg)](LICENSE)

A full-stack web application where a human player competes against an unbeatable AI opponent powered by the **Minimax algorithm with alpha-beta pruning**, backed by an authoritative Python/Flask REST API and a zero-framework ES6+ interface.

---

## Table of Contents

- [1. Overview](#1-overview)
- [2. Key Features](#2-key-features)
- [3. System Architecture](#3-system-architecture)
- [4. Technology Stack](#4-technology-stack)
- [5. Project Directory Structure](#5-project-directory-structure)
- [6. Installation and Setup](#6-installation-and-setup)
- [7. Environment Configuration](#7-environment-configuration)
- [8. Running the Application](#8-running-the-application)
- [9. Application Workflow](#9-application-workflow)
- [10. API Documentation](#10-api-documentation)
- [11. Client-Side Persistence](#11-client-side-persistence)
- [12. Screenshots](#12-screenshots)
- [13. Testing](#13-testing)
- [14. Usage Instructions](#14-usage-instructions)
- [15. Security Considerations](#15-security-considerations)
- [16. Future Enhancements](#16-future-enhancements)
- [17. Contribution Guidelines](#17-contribution-guidelines)
- [18. License](#18-license)
- [19. Author](#19-author)

---

## 1. Overview

**Tic-Tac-Toe AI** demonstrates deterministic game-tree search, strict three-layer separation of concerns, and responsive full-stack integration without heavy frontend frameworks. Developed as part of an internship program and presented to engineering peers, the project treats the Python backend as the single source of truth for board integrity, turn-order enforcement, and outcome evaluation.

On **Hard** difficulty, the AI engine executes full-depth Minimax search with alpha-beta pruning and center-corner-edge move ordering, guaranteeing optimal play whether the human competes as `X` or `O`, first or second. Real-time search telemetry, multi-theme styling, and step-by-step match replay make the decision-making process observable during interactive play.

---

## 2. Key Features

- **Unbeatable Minimax AI (`Hard` Mode)**: Full-depth Minimax search with alpha-beta pruning, depth-weighted scoring (`+10 - depth` for AI wins, `depth - 10` for human wins, `0` for draws), and prioritized move ordering (`4, 0, 2, 6, 8, 1, 3, 5, 7`). Exhaustively verified across all human move sequences for both `X` and `O`.
- **Three Difficulty Levels**:
  - `easy`: Selects random legal moves (`75%` probability) mixed with depth-2 Minimax (`25%`).
  - `medium`: Depth-limited Minimax (`max_depth = 2`) with randomized tie-breaking; takes immediate wins and blocks 1-ply threats while remaining beatable via deeper forks.
  - `hard` *(default)*: Full-depth deterministic Minimax with alpha-beta pruning.
- **Authoritative Server-Side Validation**: `backend/game_logic.py` validates board length (`9`), cell symbols (`"X"`, `"O"`, `""`), symmetric turn parity, integer bounds (rejecting booleans and non-integers), occupied cells, and post-game moves.
- **Configurable Settings Module**: Dedicated modal (`static/js/settings.js`) persisted in `localStorage` for switching **AI Difficulty**, **Your Symbol** (`Play as X` / `Play as O`), **Opening Move** (`You First` / `AI First`), and **Theme** (`Executive Light`, `Cool Mist`, `Warm Ivory`, `Midnight Slate`).
- **Game Stats, Move Timeline & AI Insights**:
  - Match score pill and balanced **Game Stats** rows for `You`, `AI`, and `Draws`.
  - Corner move-order badges (`1`–`9`) on placed cells synchronized with a fixed-height scrollable **Move Timeline**.
  - Live **AI Insights** reporting the active search mode, nodes evaluated, decision time (`ms`), and last AI cell.
- **Full-Screen Match Result & Replay Modals**: Animated outcome popup displaying the winner, move count, and session scores, plus a **View Board** option that opens a dedicated **Match Replay** modal playing back every move step-by-step alongside the Move Timeline until **Skip & New Match** / **New Match** is clicked.
- **Accessible & Responsive UI**: Semantic HTML5, sequential SVG stroke-draw mark animations (respecting `prefers-reduced-motion`), realistic client-side turn pacing (`450–1100 ms`), keyboard grid navigation (`Tab`, `Enter`/`Space`, Arrow keys), ARIA live announcements, and responsive layout down to `320px`.

---

## 3. System Architecture

The application enforces strict separation across three decoupled layers. `backend/game_logic.py` never imports `backend/ai_engine.py`, and the browser never computes authoritative win or draw outcomes locally.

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

### Layer Responsibilities

- **Presentation Layer (`templates/`, `static/`)**: Renders the 3×3 board, Settings modal, Game Stats, Move Timeline, AI Insights, and Result/Replay modals. Delegates all game state validation and AI move calculation to the Flask REST API via `static/js/api.js`.
- **Application & Rules Layer (`app.py`, `backend/game_logic.py`, `backend/config.py`)**: Parses incoming JSON requests, validates board invariants and turn parity, detects terminal outcomes (`human_win`, `ai_win`, `draw`), and returns structured `400`/`404`/`405`/`500` JSON errors.
- **AI Decision Layer (`backend/ai_engine.py`)**: Consumes validated board state from `game_logic.py`, runs Minimax with alpha-beta pruning (or difficulty-adjusted search), and returns `AIMoveResult` (`move`, `score`, `nodes_evaluated`, `time_ms`).

---

## 4. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend Language** | Python 3.10+ | Game rules, input validation, and recursive AI search engine |
| **Web Framework** | Flask (`>=3.1.0`) | HTTP routing, Jinja2 template serving, and JSON error handling |
| **AI Algorithm** | Minimax + Alpha-Beta Pruning | Optimal game-tree evaluation with move ordering and search telemetry |
| **Markup** | HTML5 | Semantic layout, accessible grid buttons, modal dialogs, ARIA live regions |
| **Styling** | CSS3 | Multi-theme CSS custom properties, Grid/Flexbox, keyframe & SVG stroke animations |
| **Client Logic** | Vanilla JavaScript (ES6+) | Modular `fetch` API client, settings controller, DOM updates, `localStorage` state |
| **Testing** | `pytest` (`>=9.0.0`) | Unit tests, exhaustive game-tree proofs, and Flask test-client integration tests |

---

## 5. Project Directory Structure

```text
Tic-Tac-Toe-AI/
├── app.py                     # Flask entry point, HTTP routes, cache headers, JSON error handlers
├── LICENSE                    # MIT License (2026 Sriramprasath R)
├── pytest.ini                 # Pytest pythonpath and test discovery settings
├── requirements.txt           # Minimal runtime and test dependencies (Flask, pytest)
├── README.md                  # Project documentation
├── .gitignore                 # Python, Flask, venv, pytest, and IDE ignore rules
├── backend/
│   ├── __init__.py            # Backend package marker
│   ├── config.py              # Symbols, winning lines, move order, difficulty & status constants
│   ├── game_logic.py          # Board validation, turn-parity rules, move application, outcomes
│   └── ai_engine.py           # Minimax with alpha-beta pruning, difficulty modes, telemetry
├── docs/
│   └── screenshots/           # UI screenshots referenced in documentation
│       ├── .gitkeep
│       ├── dashboard-main.jpg # Main workspace, Game Stats, Move Timeline, and AI Insights
│       ├── settings-modal.png # Settings modal (difficulty, symbol, opening move, theme)
│       ├── result-popup.jpg   # Full-screen match result modal
│       └── match-replay.jpg   # Full-screen step-by-step match replay modal
├── static/
│   ├── css/
│   │   └── style.css          # Multi-theme CSS variables, SVG stroke animations, responsive layout
│   └── js/
│       ├── api.js             # Fetch API client with friendly network/server error handling
│       ├── settings.js        # Settings modal controller and localStorage persistence
│       ├── ui.js              # DOM rendering, SVG marks, move badges, timeline, result/replay modals
│       └── game.js            # Match lifecycle, keyboard grid navigation, scoreboard, replay loop
├── templates/
│   └── index.html             # Semantic HTML5 shell, Settings, Result, and Replay modal markup
└── tests/
    ├── test_game_logic.py     # Unit tests for all 8 win lines, draws, validation, and symbols
    ├── test_ai_engine.py      # Tactical tests and exhaustive unbeatable Hard-mode proofs
    └── test_api.py            # Flask test-client integration tests for endpoints and error codes
```

---

## 6. Installation and Setup

### Prerequisites

- **Python 3.10 or higher**
- **pip**

### Setup Steps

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

---

## 7. Environment Configuration

No external `.env` file, API keys, or database credentials are required. `app.py` reads two optional environment variables at startup:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | TCP port for the Flask server (set e.g. `PORT=5050` if port `5000` is occupied by macOS AirPlay Receiver or another local service). |
| `FLASK_DEBUG` | `false` | Set to `"true"` to enable Flask debug mode. |

---

## 8. Running the Application

Start the Flask development server from the project root:

```bash
python app.py
```

To run on a custom port (for example `5050`):

```bash
PORT=5050 python app.py
```

*(Windows PowerShell: `$env:PORT="5050"; python app.py`)*

Open `http://127.0.0.1:5000` (or `http://127.0.0.1:5050`) in your browser.

---

## 9. Application Workflow

### Request & Turn Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant Browser as Frontend (game.js / api.js)
    participant Flask as Flask API (app.py)
    participant Rules as game_logic.py
    participant Engine as ai_engine.py

    User->>Browser: Clicks board cell (0-8)
    Browser->>Browser: Renders optimistic mark & thinking state
    Browser->>Flask: POST /api/move {board, player_move, difficulty, player_symbol}
    Flask->>Rules: apply_move() & evaluate_board()
    alt Invalid payload or illegal move
        Rules-->>Flask: raises InvalidMoveError
        Flask-->>Browser: 400 JSON {error}
        Browser->>Browser: Rolls back preview & displays error banner
    else Human win or draw
        Flask-->>Browser: 200 JSON {board, ai_move: null, status, winning_line}
        Browser->>Browser: Highlights winning cells & opens Result Pop-Up
    else Game in progress
        Flask->>Engine: choose_move(board, difficulty, ai_symbol)
        Engine-->>Flask: AIMoveResult(move, nodes_evaluated, time_ms)
        Flask->>Rules: apply_move() & evaluate_board()
        Flask-->>Browser: 200 JSON {board, ai_move, status, winning_line, nodes_evaluated, time_ms}
        Browser->>Browser: Applies realistic think delay, animates AI mark, updates timeline & stats
    end
```

### AI Decision Engine (`backend/ai_engine.py`)

Minimax evaluates terminal states with depth-weighted scores (`10 - depth` for AI win, `depth - 10` for human win, `0` for draw), encouraging faster victories and slower defeats. Alpha-beta pruning cuts branches whenever `beta <= alpha`, and exploring cells in center → corners → edges order (`4, 0, 2, 6, 8, 1, 3, 5, 7`) tightens bounds early.

- **Time Complexity**: $O(b^d)$ worst-case without pruning, approaching $O(b^{d/2})$ under optimal alpha-beta move ordering ($b \le 9$, $d \le 9$).
- **Space Complexity**: $O(d)$ recursion depth (maximum 9 stack frames using in-place move/undo).
- **Measured Pruning Impact (`Hard` mode)**:
  - **Empty board** (9 open cells): `7,864` nodes evaluated (`3.9 ms`) vs. `9! = 362,880` leaf permutations without pruning.
  - **After 1st corner move** (8 open cells): `1,606` nodes evaluated (`0.8 ms`).
  - **Mid-game** (6 open cells): `146` nodes evaluated (`0.08 ms`).

<details>
<summary>Core Minimax Implementation (from <code>backend/ai_engine.py</code>)</summary>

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

---

## 10. API Documentation

All API endpoints return `application/json` with `Cache-Control: no-store` headers.

| Method | Path | Request Body (JSON) | Success Response (`200 OK`) | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | — | Serves `templates/index.html` | `500` |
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

**Error Response (`400 Bad Request`):**
```json
{
  "error": "Cell 0 is already occupied."
}
```

---

## 11. Client-Side Persistence

This project does not use a server-side database; every Flask endpoint is stateless. Session scores and user preferences are stored locally in the browser via `localStorage`:

| `localStorage` Key | Schema | Managed By |
| :--- | :--- | :--- |
| `tictactoe_ai_scores_v1` | `{ "human": 0, "draws": 0, "ai": 0 }` | `static/js/game.js` |
| `tictactoe_ai_settings_v1` | `{ "theme": "light", "difficulty": "hard", "starter": "human", "playerSymbol": "X" }` | `static/js/settings.js` |

---

## 12. Screenshots

| Main Game Workspace | Settings Modal |
| :---: | :---: |
| ![Tic-Tac-Toe AI main workspace](docs/screenshots/dashboard-main.jpg) | ![Settings modal showing difficulty, symbol, opening move, and theme controls](docs/screenshots/settings-modal.png) |

| Full-Screen Match Result Pop-Up | Step-by-Step Match Replay Pop-Up |
| :---: | :---: |
| ![Full-screen match result modal showing victory summary and score strip](docs/screenshots/result-popup.jpg) | ![Full-screen match replay modal showing numbered moves and move timeline](docs/screenshots/match-replay.jpg) |

---

## 13. Testing

Run the automated test suite from the project root:

```bash
pytest -v
```

### Verified Test Summary (`71 passed in 0.14s`)

| Test Suite | Coverage Scope |
| :--- | :--- |
| `tests/test_game_logic.py` | All 8 winning lines for `X` and `O`, draw detection, symmetric turn-parity rules (human-first and AI-first, as `X` or `O`), occupied/out-of-range/boolean move rejection, post-game move rejection, and malformed board/difficulty/symbol checks |
| `tests/test_ai_engine.py` | Immediate win selection, depth-preference scoring (`10 - depth`), immediate threat blocking, `Easy` mode legality, and **exhaustive game-tree simulations** proving `Hard` mode never loses against any possible human move sequence (both `X` and `O`, first or second) |
| `tests/test_api.py` | Flask test-client integration tests for `GET /`, `GET /api/health`, `POST /api/move`, `POST /api/ai-first`, multi-turn `O`-player gameplay, and `400`/`404`/`405` JSON error handling |

---

## 14. Usage Instructions

1. Start the Flask server and open `http://127.0.0.1:5000` (or `http://127.0.0.1:5050`) in a browser.
2. Click any empty square on the 3×3 board—or navigate with `Tab` / Arrow keys and press `Enter` or `Space`—to place your mark.
3. Open **Settings** in the top-right header to configure:
   - **AI Difficulty**: `Easy`, `Medium`, or `Hard`.
   - **Your Symbol**: `Play as X` or `Play as O`.
   - **Opening Move**: `You First` or `AI First`.
   - **Theme**: `Executive Light`, `Cool Mist`, `Warm Ivory`, or `Midnight Slate`.
4. Monitor move coordinates in **Move Timeline** and search metrics in **AI Insights**.
5. When a match finishes, click **Play Again** in the result popup to start immediately, or click **View Board** to watch the **Match Replay** playback and click **New Match** when ready.
6. Use **New Match** or **Reset Scores** below the board at any time to restart or clear session scores.

---

## 15. Security Considerations

- **Server-Side Rule Enforcement**: All board validation (`9` cells, valid symbols, piece-count parity), turn-order checks, and terminal state evaluations run exclusively on the Python backend so client modifications cannot bypass game rules.
- **Strict Input Validation**: Rejects malformed JSON, missing fields, boolean/non-integer indices, out-of-range cell numbers, unsupported difficulty strings, and invalid symbols with explicit HTTP `400` JSON errors.
- **Same-Origin & Safe DOM Rendering**: Served from a single Flask origin without wildcard CORS exposure; dynamic timeline entries, status labels, and error messages are written via `textContent` rather than unsanitized HTML injection.
- **Deployment Scope**: Flask's built-in development server is intended for local execution and demonstrations; public deployments should use a production WSGI server (such as Gunicorn) with `FLASK_DEBUG=false` behind a reverse proxy.

---

## 16. Future Enhancements

- **Generalized `N × N` Grid Support**: Extend search to 4×4 and 5×5 boards using iterative deepening, heuristic evaluation, and transposition tables.
- **Real-Time Two-Player Mode**: Add WebSocket-backed multiplayer rooms alongside the single-player AI engine.
- **Containerization & CI/CD**: Add a `Dockerfile` and GitHub Actions workflow to automate `pytest` execution on every push and pull request.
- **Cloud Deployment**: Host the application with Gunicorn on a managed platform for public live-demo access.
- **Reinforcement-Learning Opponent**: Introduce an optional self-play / Q-learning agent to compare learned policies against deterministic Minimax.

---

## 17. Contribution Guidelines

Contributions, bug reports, and improvements are welcome:

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Maintain strict separation between HTTP routes (`app.py`), game rules (`backend/game_logic.py`), and AI search (`backend/ai_engine.py`).
3. Follow PEP 8 style guidelines and include docstrings for new Python modules, classes, and functions.
4. Add or update unit/API tests in `tests/` and verify `pytest -v` passes completely before submitting a pull request.

---

## 18. License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for full license text.

---

## 19. Author

**Sriramprasath R**  
B.Tech Information Technology — SRM Institute of Science and Technology, Tiruchirappalli (2024–2028)

- **GitHub**: [github.com/sriramprasath1209](https://github.com/sriramprasath1209)
- **LinkedIn**: [linkedin.com/in/sriramprasath-r-533477358](https://www.linkedin.com/in/sriramprasath-r-533477358)

*Open to Software Engineering, Full-Stack Development, and AI/ML internship and campus placement opportunities.*

---

### Acknowledgements

Developed as part of an internship program and presented to engineering colleagues to demonstrate full-stack API architecture and deterministic game-tree search.
