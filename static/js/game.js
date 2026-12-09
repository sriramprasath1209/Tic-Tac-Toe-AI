/**
 * Game state controller, event listeners, keyboard navigation, and localStorage scoreboard.
 */

import { requestAiFirstMove, sendPlayerMove } from "./api.js?v=7";
import { SettingsManager } from "./settings.js?v=7";
import { formatCellPosition, GameUI } from "./ui.js?v=7";

const SCORE_STORAGE_KEY = "tictactoe_ai_scores_v1";

const THINK_DELAY_RANGES = {
  easy: [450, 650],
  medium: [600, 850],
  hard: [750, 1100],
};

function getTargetThinkDelayMs(difficulty) {
  const [minMs, maxMs] = THINK_DELAY_RANGES[difficulty] || THINK_DELAY_RANGES.hard;
  return minMs + Math.random() * (maxMs - minMs);
}

function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function createEmptyBoard() {
  return Array(9).fill("");
}

function loadScores() {
  try {
    const raw = window.localStorage.getItem(SCORE_STORAGE_KEY);
    if (!raw) {
      return { human: 0, draws: 0, ai: 0 };
    }
    const parsed = JSON.parse(raw);
    return {
      human: Number.isInteger(parsed.human) && parsed.human >= 0 ? parsed.human : 0,
      draws: Number.isInteger(parsed.draws) && parsed.draws >= 0 ? parsed.draws : 0,
      ai: Number.isInteger(parsed.ai) && parsed.ai >= 0 ? parsed.ai : 0,
    };
  } catch (_err) {
    return { human: 0, draws: 0, ai: 0 };
  }
}

function saveScores(scores) {
  try {
    window.localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(scores));
  } catch (_err) {
    // Ignore storage quota / privacy-mode errors gracefully.
  }
}

class TicTacToeGame {
  constructor() {
    this.ui = new GameUI();
    this.settings = new SettingsManager({
      onDifficultyChange: (nextDifficulty) => {
        this.difficulty = nextDifficulty;
        this.syncConfigUI();
        this.ui.announce(`Difficulty set to ${this.difficulty}.`);
      },
      onSymbolChange: (nextSymbol) => {
        this.playerSymbol = nextSymbol;
        this.aiSymbol = nextSymbol === "X" ? "O" : "X";
        this.ui.renderPlayerSymbols(this.playerSymbol);
        this.syncConfigUI();
        this.startNewGame();
      },
      onStarterChange: (nextStarter) => {
        this.starter = nextStarter;
        this.syncConfigUI();
        this.startNewGame();
      },
      onThemeChange: (nextTheme) => {
        this.ui.announce(`Theme changed to ${nextTheme}.`);
      },
    });

    const initialSettings = this.settings.getSettings();
    this.board = createEmptyBoard();
    this.moveHistory = [];
    this.difficulty = initialSettings.difficulty;
    this.starter = initialSettings.starter;
    this.playerSymbol = initialSettings.playerSymbol;
    this.aiSymbol = this.playerSymbol === "X" ? "O" : "X";
    this.status = "in_progress";
    this.winningLine = null;
    this.isBusy = false;
    this.gameScored = false;
    this.roundId = 0;
    this.resultPopupTimer = null;
    this.scores = loadScores();

    this.bindEvents();
    this.ui.renderScores(this.scores);
    this.ui.renderPlayerSymbols(this.playerSymbol);
    this.syncConfigUI();
    this.startNewGame();
  }

  syncConfigUI() {
    this.ui.renderMatchConfig({
      difficulty: this.difficulty,
      starter: this.starter,
      playerSymbol: this.playerSymbol,
    });
  }

  bindEvents() {
    this.ui.cells.forEach((cell, index) => {
      cell.addEventListener("click", () => this.handleCellSelection(index));
      cell.addEventListener("keydown", (event) => this.handleGridNavigation(event, index));
    });

    document.getElementById("new-game-btn").addEventListener("click", () => {
      this.startNewGame();
    });

    document.getElementById("reset-scores-btn").addEventListener("click", () => {
      this.resetScores();
    });

    this.ui.resultPlayAgainBtn.addEventListener("click", () => {
      this.ui.hideResult(true);
      this.startNewGame();
    });

    this.ui.resultViewBoardBtn.addEventListener("click", () => {
      this.replayMatchAndRestart();
    });

    this.ui.replaySkipBtn.addEventListener("click", () => {
      this.ui.hideReplayModal(false);
      this.startNewGame();
    });

    this.ui.resultModal.addEventListener("click", (event) => {
      if (event.target === this.ui.resultModal) {
        this.ui.hideResult(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        !this.ui.resultModal.classList.contains("hidden")
      ) {
        this.ui.hideResult(false);
      }
    });
  }

  buildMoveOrderMap(extraMove = null) {
    const map = {};
    this.moveHistory.forEach(({ index, moveNumber }) => {
      map[index] = moveNumber;
    });
    if (extraMove !== null) {
      map[extraMove] = this.moveHistory.length + 1;
    }
    return map;
  }

  handleGridNavigation(event, index) {
    const row = Math.floor(index / 3);
    const col = index % 3;
    let targetIndex = null;

    if (event.key === "ArrowRight") {
      targetIndex = row * 3 + ((col + 1) % 3);
    } else if (event.key === "ArrowLeft") {
      targetIndex = row * 3 + ((col + 2) % 3);
    } else if (event.key === "ArrowDown") {
      targetIndex = ((row + 1) % 3) * 3 + col;
    } else if (event.key === "ArrowUp") {
      targetIndex = ((row + 2) % 3) * 3 + col;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      this.ui.cells[targetIndex].focus();
    }
  }

  async replayMatchAndRestart() {
    const replayRound = this.roundId;
    const savedMoves = [...this.moveHistory];
    const finalWinningLine = this.winningLine;
    const finalStatus = this.status;

    this.isBusy = true;
    this.ui.hideResult(true);

    if (!savedMoves.length) {
      this.startNewGame();
      return;
    }

    const replayBoard = createEmptyBoard();
    const replayedMoves = [];
    const replayOrderMap = {};

    this.ui.renderReplayStep(replayBoard, {
      status: "in_progress",
      moveOrderMap: {},
      replayedMoves: [],
      totalMoves: savedMoves.length,
      isComplete: false,
    });
    this.ui.showReplayModal();
    this.ui.announce("Opening match replay.");

    await delay(320);
    if (replayRound !== this.roundId) {
      return;
    }

    for (let i = 0; i < savedMoves.length; i += 1) {
      const step = savedMoves[i];
      replayBoard[step.index] = step.player;
      replayOrderMap[step.index] = step.moveNumber;
      replayedMoves.push(step);

      const isFinalStep = i === savedMoves.length - 1;
      this.ui.renderReplayStep(replayBoard, {
        winningLine: isFinalStep ? finalWinningLine : null,
        status: isFinalStep ? finalStatus : "in_progress",
        moveOrderMap: { ...replayOrderMap },
        replayedMoves,
        totalMoves: savedMoves.length,
        isComplete: isFinalStep,
      });

      if (!isFinalStep) {
        await delay(700);
        if (replayRound !== this.roundId) {
          return;
        }
      }
    }

    this.ui.announce("Replay complete. Click New Match when ready.");
  }

  async startNewGame() {
    this.roundId += 1;
    const currentRound = this.roundId;

    if (this.resultPopupTimer) {
      window.clearTimeout(this.resultPopupTimer);
      this.resultPopupTimer = null;
    }

    this.board = createEmptyBoard();
    this.moveHistory = [];
    this.status = "in_progress";
    this.winningLine = null;
    this.gameScored = false;
    this.ui.hideResult(true);
    this.ui.hideReplayModal(true);
    this.ui.hideError();
    this.ui.renderInsights();
    this.ui.renderMoveTimeline(this.moveHistory);

    if (this.starter === "ai") {
      this.isBusy = true;
      this.ui.setTurnIndicator("thinking", null, this.playerSymbol);
      this.ui.renderBoard(this.board, {
        isLocked: true,
        status: this.status,
        moveOrderMap: {},
      });

      try {
        const startedAt = performance.now();
        const result = await requestAiFirstMove(
          this.difficulty,
          this.playerSymbol
        );
        if (currentRound !== this.roundId) {
          return;
        }
        const remainingMs = Math.max(
          0,
          getTargetThinkDelayMs(this.difficulty) - (performance.now() - startedAt)
        );
        if (remainingMs > 0) {
          await delay(remainingMs);
        }
        if (currentRound !== this.roundId) {
          return;
        }
        const totalDecisionMs = Math.max(
          result.time_ms,
          performance.now() - startedAt
        );
        this.applyServerResponse(result, null, totalDecisionMs);
        this.ui.announce(
          `AI opened with ${this.aiSymbol} at ${formatCellPosition(result.ai_move)}. Your turn.`
        );
      } catch (error) {
        if (currentRound !== this.roundId) {
          return;
        }
        this.isBusy = false;
        this.ui.showError(error.message);
        this.ui.setTurnIndicator("human", null, this.playerSymbol);
        this.ui.renderBoard(this.board, {
          isLocked: true,
          status: this.status,
          moveOrderMap: {},
        });
      }
      return;
    }

    this.isBusy = false;
    this.ui.setTurnIndicator("human", null, this.playerSymbol);
    this.ui.renderBoard(this.board, {
      isLocked: false,
      status: this.status,
      moveOrderMap: {},
    });
    this.ui.announce(`New game started. You play as ${this.playerSymbol}. Your turn.`);
  }

  async handleCellSelection(index) {
    if (this.isBusy || this.status !== "in_progress" || this.board[index] !== "") {
      return;
    }

    const currentRound = this.roundId;
    const boardBeforeMove = [...this.board];

    // Optimistically display the human's mark while waiting for the authoritative response.
    const previewBoard = [...boardBeforeMove];
    previewBoard[index] = this.playerSymbol;

    this.isBusy = true;
    this.ui.hideError();
    this.ui.setTurnIndicator("thinking", null, this.playerSymbol);
    this.ui.renderBoard(previewBoard, {
      isLocked: true,
      status: "in_progress",
      moveOrderMap: this.buildMoveOrderMap(index),
    });

    try {
      const startedAt = performance.now();
      const result = await sendPlayerMove(
        boardBeforeMove,
        index,
        this.difficulty,
        this.playerSymbol
      );
      if (currentRound !== this.roundId) {
        return;
      }

      if (result.ai_move !== null) {
        const remainingMs = Math.max(
          0,
          getTargetThinkDelayMs(this.difficulty) - (performance.now() - startedAt)
        );
        if (remainingMs > 0) {
          await delay(remainingMs);
        }
        if (currentRound !== this.roundId) {
          return;
        }
      }

      const totalDecisionMs =
        result.ai_move !== null
          ? Math.max(result.time_ms, performance.now() - startedAt)
          : result.time_ms;

      this.applyServerResponse(result, index, totalDecisionMs);
    } catch (error) {
      if (currentRound !== this.roundId) {
        return;
      }
      // Roll back optimistic move and unlock so the player can retry cleanly.
      this.isBusy = false;
      this.ui.showError(error.message);
      this.ui.setTurnIndicator("human", null, this.playerSymbol);
      this.ui.renderBoard(boardBeforeMove, {
        isLocked: false,
        status: this.status,
        moveOrderMap: this.buildMoveOrderMap(),
      });
    }
  }

  applyServerResponse(result, humanMoveIndex, decisionTimeMs = result.time_ms) {
    if (humanMoveIndex !== null) {
      this.moveHistory.push({
        moveNumber: this.moveHistory.length + 1,
        player: this.playerSymbol,
        index: humanMoveIndex,
      });
    }

    if (result.ai_move !== null) {
      this.moveHistory.push({
        moveNumber: this.moveHistory.length + 1,
        player: this.aiSymbol,
        index: result.ai_move,
      });
    }

    this.board = result.board;
    this.status = result.status;
    this.winningLine = result.winning_line;
    this.isBusy = false;

    if (result.ai_move !== null) {
      this.ui.renderInsights({
        nodesEvaluated: result.nodes_evaluated,
        timeMs: decisionTimeMs,
        aiMove: result.ai_move,
      });
    }

    this.ui.renderMoveTimeline(this.moveHistory);
    this.ui.renderBoard(this.board, {
      isLocked: false,
      winningLine: this.winningLine,
      status: this.status,
      moveOrderMap: this.buildMoveOrderMap(),
    });

    if (this.status === "in_progress") {
      this.ui.setTurnIndicator("human", null, this.playerSymbol);
      if (result.ai_move !== null) {
        this.ui.announce(
          `AI placed ${this.aiSymbol} at ${formatCellPosition(result.ai_move)}. Your turn.`
        );
      }
      return;
    }

    this.ui.setTurnIndicator("game-over", this.status, this.playerSymbol);
    this.recordOutcomeOnce(this.status);

    const completedRound = this.roundId;
    const finalStatus = this.status;
    const finalMoveCount = this.moveHistory.length;
    this.resultPopupTimer = window.setTimeout(() => {
      this.resultPopupTimer = null;
      if (completedRound !== this.roundId) {
        return;
      }
      this.ui.showResult(finalStatus, this.playerSymbol, {
        scores: this.scores,
        moveCount: finalMoveCount,
      });
    }, 440);
  }

  recordOutcomeOnce(status) {
    if (this.gameScored) {
      return;
    }
    this.gameScored = true;

    if (status === "human_win") {
      this.scores.human += 1;
    } else if (status === "ai_win") {
      this.scores.ai += 1;
    } else if (status === "draw") {
      this.scores.draws += 1;
    }

    saveScores(this.scores);
    this.ui.renderScores(this.scores);
  }

  resetScores() {
    this.scores = { human: 0, draws: 0, ai: 0 };
    saveScores(this.scores);
    this.ui.renderScores(this.scores);
    this.ui.announce("Scoreboard reset to zero.");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new TicTacToeGame();
});
