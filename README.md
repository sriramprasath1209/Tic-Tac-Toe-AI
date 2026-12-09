# Tic-Tac-Toe AI

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1%2B-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Pytest](https://img.shields.io/badge/Tests-71%20Passing-2EA44F?logo=pytest&logoColor=white)](https://docs.pytest.org/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](#license)

A full-stack, single-page web application for playing Tic-Tac-Toe against a configurable AI opponent powered by the **Minimax algorithm with alpha-beta pruning**. Designed around a strict three-layer architecture, the Python backend acts as the sole source of truth for game rules, state validation, and move calculation, while a lightweight Vanilla ES6+ frontend delivers accessible, responsive gameplay and real-time search telemetry.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Directory Structure](#project-directory-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Application Workflow](#application-workflow)
- [API Documentation](#api-documentation)
- [Client-Side State and Persistence](#client-side-state-and-persistence)
- [Testing](#testing)
- [Screenshots and Demo](#screenshots-and-demo)
- [Usage Instructions](#usage-instructions)
- [Security Considerations](#security-considerations)
- [Future Enhancements](#future-enhancements)
- [Contribution Guidelines](#contribution-guidelines)
- [License](#license)
- [Author](#author)

---

## Project Overview

Tic-Tac-Toe AI pairs an authoritative Flask REST API and deterministic game-tree search engine with a clean, single-viewport web interface. All board validation, turn-parity enforcement, and win/draw detection execute exclusively on the server so client state cannot drift from game rules.

The AI engine supports three difficulty tiers—from casual play up to an exhaustively verified, unbeatable **Hard** mode using depth-weighted Minimax with alpha-beta pruning and center-corner-edge move ordering.

---

## Key Features

- **Unbeatable Hard Difficulty**: Full-depth Minimax with alpha-beta pruning and depth-weighted scoring (`+10 - depth` for AI wins, `depth - 10` for human wins, `0` for draws). Exhaustively verified across all possible human move sequences whether the AI plays `X` or `O`, first or second.
- **Three AI Difficulty Modes**:
  - `easy`: Selects a random legal move with `0.75` probability and depth-2 Minimax otherwise.
  - `medium`: Depth-limited Minimax (`max_depth = 2`) with randomized tie-breaking; takes immediate wins and blocks 1-ply threats while remaining beatable via deeper forks.
  - `hard` *(default)*: Deterministic full-depth Minimax with alpha-beta pruning.
- **Configurable Settings Modal**: Dedicated dialog (`static/js/settings.js`) for selecting **AI Difficulty**, **Your Symbol** (`Play as X` or `Play as O`), **Opening Move** (`You First` or `AI First`), and **Theme** (`Executive Light`, `Cool Mist`, `Warm Ivory`, `Midnight Slate`), persisted in `localStorage`.
- **Authoritative Server Validation**: Rejects malformed payloads, out-of-range indices, occupied cells, impossible `X`/`O` counts, out-of-turn requests, and moves submitted after match completion.
- **Game Stats, Move Timeline & AI Insights**:
  - Top match score pill and balanced **Game Stats** rows for `You`, `AI`, and `Draws`.
  - Numbered corner move badges (`1`–`9`) on placed cells paired with a fixed-height scrollable **Move Timeline**.
  - Live **AI Insights** displaying the active search mode, nodes evaluated, decision time (`ms`), and last selected cell.
- **Full-Screen Result & Step-by-Step Replay Modals**:
  - Animated match result popup showing outcome, move count, updated score strip, **Play Again**, and **View Board**.
  - Dedicated **Match Replay** popup that plays back each move onto a replay grid alongside the **Move Timeline** and stays open until you click **Skip & New Match** / **New Match**.
- **Accessible, Responsive Frontend**:
  - Sequential SVG stroke-draw animations for `X` and `O` (with `prefers-reduced-motion` support).
  - Realistic client-side thinking pacing (`450–1100 ms` scaled by difficulty) with safe cancellation on match reset.
  - Semantic HTML5, keyboard grid navigation (Tab, Enter/Space, Arrow keys, Escape for modal), dynamic ARIA cell labels, `aria-live` status announcements, and responsive layout down to `320px`.

---

## System Architecture

The application enforces strict separation between **Presentation**, **Web/Game Rules**, and **AI Decision-Making**. `backend/game_logic.py` has zero dependency on `backend/ai_engine.py`, ensuring rules remain independent of search heuristics.

```mermaid
flowchart LR
    subgraph Client["Frontend (Browser)"]
        UI["HTML5 / CSS3 / ui.js"]
        Settings["settings.js (localStorage)"]
        Controller["game.js (Controller)"]
        API["api.js (fetch client)"]
        UI <--> Controller
        Settings <--> Controller
        Controller --> API
    end

    subgraph Server["Backend (Flask REST API)"]
        Routes["app.py (Routes & JSON Errors)"]
        Rules["backend/game_logic.py (Validation & Outcomes)"]
        Config["backend/config.py (Constants)"]
        Routes --> Rules
        Rules --> Config
    end

    subgraph AI["AI Engine"]
        Minimax["backend/ai_engine.py (Minimax + Alpha-Beta)"]
        Routes --> Minimax
        Minimax --> Rules
        Minimax --> Config
    end

    API <-->|"HTTP / JSON"| Routes
```

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Language** | Python 3.10+ | Backend API, game rules, and Minimax search engine |
| **Web Framework** | Flask (`>=3.1.0`) | HTTP routing, template rendering, and JSON error handling |
| **AI Algorithm** | Minimax + Alpha-Beta Pruning | Optimal move selection with move ordering and telemetry |
| **Markup** | HTML5 | Semantic layout, accessible grid buttons, ARIA live regions |
| **Styling** | CSS3 | Multi-theme CSS variables, Grid/Flexbox, SVG stroke animations |
| **Client Scripting** | Vanilla JavaScript (ES6+) | Modular game controller, `fetch` API client, `localStorage` state |
| **Testing** | `pytest` (`>=9.0.0`) | Unit, exhaustive game-tree, and Flask test-client integration tests |

---

## Project Directory Structure

```text
Tic-Tac-Toe/
├── app.py                     # Flask application entry point, routes, and error handlers
├── pytest.ini                 # Pytest root pythonpath and test discovery configuration
├── requirements.txt           # Python runtime and testing dependencies
├── README.md                  # Project documentation
├── .gitignore                 # Excludes .venv, __pycache__, and pytest cache artifacts
├── backend/
│   ├── __init__.py            # Backend package initialization
│   ├── config.py              # Symbols, winning lines, difficulty settings, status constants
│   ├── game_logic.py          # Board validation, turn parity, move application, outcomes
│   └── ai_engine.py           # Depth-scored Minimax with alpha-beta pruning & difficulty modes
├── docs/
│   └── screenshots/           # Application UI screenshots for documentation
│       ├── dashboard-main.jpg # Main game workspace, Game Stats, and AI Insights
│       ├── settings-modal.png # Settings modal (difficulty, symbol, opening move, theme)
│       ├── result-popup.jpg   # Full-screen match result modal
│       └── match-replay.jpg   # Full-screen step-by-step match replay modal
├── static/
│   ├── css/
│   │   └── style.css          # Multi-theme CSS variables, animations, responsive layout
│   └── js/
│       ├── api.js             # Fetch wrapper for /api/move and /api/ai-first
│       ├── settings.js        # Settings modal management and localStorage persistence
│       ├── ui.js              # DOM updates, SVG marks, move badges, timeline, ARIA updates
│       └── game.js            # Match lifecycle, keyboard navigation, scoreboard controller
├── templates/
│   └── index.html             # Single-page HTML5 shell and Settings modal markup
└── tests/
    ├── test_game_logic.py     # Win lines, draw detection, validation, and symbol tests
    ├── test_ai_engine.py      # Tactical tests and exhaustive unbeatable Hard-mode proofs
    └── test_api.py            # Flask test client tests for endpoints and error responses
```

---

## Installation and Setup

### Prerequisites

- **Python 3.10 or higher**
- **pip** (bundled with Python)

### Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Tic-Tac-Toe
   ```

2. **Create and activate a virtual environment**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
   *(On Windows: `.venv\Scripts\activate`)*

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

---

## Environment Configuration

The application runs out of the box with sensible defaults and supports two optional environment variables in `app.py`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | TCP port for the Flask development server (for example, set `PORT=5050` if port `5000` is occupied by macOS AirPlay Receiver or another local service). |
| `FLASK_DEBUG` | `false` | Set to `true` to enable Flask's interactive debugger. |

Example:
```bash
export PORT=5050
export FLASK_DEBUG=false
```

---

## Running the Application

Start the Flask server from the project root with the virtual environment active:

```bash
python app.py
```

Or specify a custom port inline:

```bash
PORT=5050 python app.py
```

Open your browser to `http://127.0.0.1:5000` (or `http://127.0.0.1:5050` when overriding `PORT`).

> **Note**: `app.py` configures `TEMPLATES_AUTO_RELOAD = True`, `SEND_FILE_MAX_AGE_DEFAULT = 0`, `Cache-Control: no-store` headers, and `use_reloader=True` so template, CSS, JS, and Python changes are reflected cleanly during local development.

---

## Application Workflow

```mermaid
sequenceDiagram
    actor User
    participant Browser as Frontend (game.js / api.js)
    participant Flask as Flask API (app.py)
    participant Rules as game_logic.py
    participant Engine as ai_engine.py

    User->>Browser: Clicks board cell (0-8)
    Browser->>Browser: Renders optimistic player mark & thinking state
    Browser->>Flask: POST /api/move {board, player_move, difficulty, player_symbol}
    Flask->>Rules: apply_move() & evaluate_board()
    alt Invalid payload or illegal move
        Rules-->>Flask: raises InvalidMoveError
        Flask-->>Browser: 400 JSON {error}
        Browser->>Browser: Rolls back preview & displays error banner
    else Human win or draw
        Flask-->>Browser: 200 JSON {board, ai_move: null, status, winning_line}
        Browser->>Browser: Highlights winning line & updates scoreboard
    else Game in progress
        Flask->>Engine: choose_move(board, difficulty, ai_symbol)
        Engine-->>Flask: AIMoveResult(move, nodes_evaluated, time_ms)
        Flask->>Rules: apply_move() & evaluate_board()
        Flask-->>Browser: 200 JSON {board, ai_move, status, winning_line, nodes_evaluated, time_ms}
        Browser->>Browser: Applies realistic think delay, draws AI mark, updates timeline & stats
    end
```

---

## API Documentation

All API responses are `application/json`.

### Endpoint Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Serves the single-page web interface (`templates/index.html`) |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/move` | Validates and applies the human move, then computes the AI counter-move |
| `POST` | `/api/ai-first` | Requests the AI's opening move on an empty board |

### `GET /api/health`

**Response (`200 OK`)**
```json
{
  "status": "ok"
}
```

### `POST /api/move`

**Request Body**
```json
{
  "board": ["", "", "", "", "", "", "", "", ""],
  "player_move": 4,
  "difficulty": "hard",
  "player_symbol": "X"
}
```
- `board` *(required)*: Array of 9 strings (`"X"`, `"O"`, or `""`) representing the board **before** `player_move`.
- `player_move` *(required)*: Integer `0`–`8` (row-major cell index).
- `difficulty` *(optional, default `"hard"`)*: `"easy"`, `"medium"`, or `"hard"`.
- `player_symbol` *(optional, default `"X"`)*: `"X"` or `"O"`.

**Response (`200 OK`)**
```json
{
  "board": ["O", "", "", "", "X", "", "", "", ""],
  "ai_move": 0,
  "status": "in_progress",
  "winning_line": null,
  "nodes_evaluated": 2384,
  "time_ms": 1.42
}
```
- `status`: `"in_progress"`, `"human_win"`, `"ai_win"`, or `"draw"`.
- `ai_move`: Integer `0`–`8`, or `null` when the human's move ends the match.
- `winning_line`: 3-element integer array (e.g. `[0, 1, 2]`), or `null`.

### `POST /api/ai-first`

**Request Body**
```json
{
  "difficulty": "hard",
  "player_symbol": "X"
}
```

**Response (`200 OK`)**: Same response schema as `POST /api/move`.

### Error Responses

Invalid payloads, illegal moves, out-of-turn requests, unknown routes, and internal server errors return structured JSON with HTTP status `400`, `404`, `405`, or `500`:

```json
{
  "error": "Cell 4 is already occupied."
}
```

---

## Client-Side State and Persistence

This application does not use a server-side database. Each API request is stateless, and client preferences/session metrics are persisted locally in the browser via `localStorage`:

| `localStorage` Key | Stored Structure | Managed By |
| :--- | :--- | :--- |
| `tictactoe_ai_scores_v1` | `{ "human": 0, "draws": 0, "ai": 0 }` | `static/js/game.js` |
| `tictactoe_ai_settings_v1` | `{ "theme": "light", "difficulty": "hard", "starter": "human", "playerSymbol": "X" }` | `static/js/settings.js` |

---

## Testing

The test suite uses `pytest` (configured via `pytest.ini`) and covers rule validation, AI tactics, exhaustive Hard-mode proofs, and Flask API contracts.

### Run the Test Suite

```bash
pytest -v
```

### Verified Test Coverage (`71 passed`)

| Test Module | Coverage Scope |
| :--- | :--- |
| `tests/test_game_logic.py` | All 8 winning combinations for `X` and `O`, draw detection, turn-parity validation, occupied/out-of-range/boolean move rejection, post-game move rejection, malformed boards, difficulty & symbol validation |
| `tests/test_ai_engine.py` | Immediate win selection, depth-preference scoring (`10 - depth`), immediate threat blocking, Easy mode move legality, and **exhaustive game-tree simulations** proving Hard mode never loses whether playing `O` or `X`, first or second |
| `tests/test_api.py` | Flask test client integration tests for `GET /`, `GET /api/health`, `POST /api/move`, `POST /api/ai-first`, multi-turn `O`-player flow, and `400`/`404`/`405` JSON error handling |

---

## Screenshots and Demo

| Main Game Workspace | Settings Modal |
| :---: | :---: |
| ![Main Game Workspace](docs/screenshots/dashboard-main.jpg) | ![Settings Modal](docs/screenshots/settings-modal.png) |
| **3×3 Board, Game Stats, Move Timeline & AI Insights** | **Difficulty, Symbol, Opening Move & Theme Selector** |

| Match Result Pop-Up | Match Replay Pop-Up |
| :---: | :---: |
| ![Match Result Pop-Up](docs/screenshots/result-popup.jpg) | ![Match Replay Pop-Up](docs/screenshots/match-replay.jpg) |
| **Full-Screen Animated Outcome & Session Score Strip** | **Step-by-Step Replay Board & Highlighted Move Timeline** |

---

## Usage Instructions

1. Start the application and open it in your browser.
2. Click any empty cell on the 3×3 board (or focus a cell with `Tab` / Arrow keys and press `Enter` or `Space`) to place your mark.
3. Click **Settings** in the top-right bar to customize:
   - **AI Difficulty**: `Easy`, `Medium`, or `Hard`.
   - **Your Symbol**: `Play as X` or `Play as O`.
   - **Opening Move**: `You First` or `AI First`.
   - **Theme**: `Executive Light`, `Cool Mist`, `Warm Ivory`, or `Midnight Slate`.
4. Track round-by-round move coordinates in **Move Timeline** and search statistics in **AI Insights**.
5. When a match ends, use **Play Again** in the result popup to start immediately, or click **View Board** to watch a step-by-step **Match Replay** and then click **New Match** when ready.
6. Use **New Match** or **Reset Scores** below the board at any time to start fresh or reset session counters.

---

## Security Considerations

- **Server-Authoritative State**: All move legality checks, board integrity validation (`9` cells, valid symbols, piece-count parity), and win/draw evaluations run exclusively on the Python backend; client requests cannot bypass turn order or force invalid outcomes.
- **Strict Input Type & Bounds Checking**: Explicitly rejects booleans, non-integers, out-of-range cell indices, invalid symbols, unsupported difficulty strings, and malformed JSON bodies with HTTP `400`.
- **Same-Origin Architecture & Safe DOM Rendering**: The frontend is served from the same Flask origin without wildcard CORS exposure, and dynamic DOM text (timeline entries, error messages, status labels) is assigned via `textContent` rather than unsanitized HTML interpolation.
- **Development Server Scope**: Flask's built-in server is intended for local development and demonstration; use a production WSGI server (such as Gunicorn) with `FLASK_DEBUG=false` behind a reverse proxy for public deployment.

---

## Future Enhancements

- Add a `LICENSE` file (MIT) and automated CI workflow (GitHub Actions running `pytest`) to the repository.
- Support configurable `N x N` board sizes with iterative deepening and transposition tables.
- Add post-match move replay with per-move Minimax evaluation scores.
- Add optional real-time two-player mode over WebSockets.

---

## Contribution Guidelines

Contributions, bug reports, and improvements are welcome:

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature`).
2. Keep game rules (`backend/game_logic.py`), AI search (`backend/ai_engine.py`), and HTTP routing (`app.py`) cleanly separated.
3. Follow PEP 8 conventions and include docstrings for new Python functions and classes.
4. Add or update unit/API tests in `tests/` and ensure `pytest -v` passes completely before opening a pull request.

---

## License

This project is intended for distribution under the **MIT License** (note: a `LICENSE` file has not yet been added to this repository).

---

## Author

**Sriram Prasath** — CodSoft Internship Project  
Repository: `https://github.com/<your-username>/tic-tac-toe-ai`
