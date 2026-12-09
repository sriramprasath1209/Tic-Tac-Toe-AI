/**
 * DOM rendering, crisp SVG symbols, corner move badges, and timeline updates.
 */

const DIFFICULTY_BADGES = {
  easy: "Casual AI",
  medium: "Depth-2 Minimax",
  hard: "Alpha-Beta",
};

const DIFFICULTY_LABELS = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const X_SVG = `
  <svg class="symbol symbol-x" viewBox="0 0 64 64" aria-hidden="true">
    <line class="x-stroke x-stroke-1" pathLength="100" x1="14" y1="14" x2="50" y2="50" stroke="currentColor" stroke-width="7" stroke-linecap="round" />
    <line class="x-stroke x-stroke-2" pathLength="100" x1="50" y1="14" x2="14" y2="50" stroke="currentColor" stroke-width="7" stroke-linecap="round" />
  </svg>
`;

const TROPHY_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
`;

const AI_CROWN_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M9 9h.01" />
    <path d="M15 9h.01" />
    <path d="M9 15h6" />
  </svg>
`;

const DRAW_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="5" y1="9" x2="19" y2="9" />
    <line x1="5" y1="15" x2="19" y2="15" />
  </svg>
`;

const O_SVG = `
  <svg class="symbol symbol-o" viewBox="0 0 64 64" aria-hidden="true">
    <circle class="o-stroke" pathLength="100" cx="32" cy="32" r="19" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" />
  </svg>
`;

export function formatCellPosition(index) {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  return `Row ${row}, Column ${col}`;
}

export function formatCellCoords(index) {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  return `(${row}, ${col})`;
}

function buildCellAriaLabel(index, symbol) {
  const position = formatCellPosition(index);
  const state = symbol === "" ? "empty" : symbol;
  return `${position}, ${state}`;
}

export class GameUI {
  constructor() {
    this.cells = Array.from(document.querySelectorAll("#board .cell"));
    this.replayCells = Array.from(document.querySelectorAll("#replay-board .replay-cell"));
    this.turnIndicator = document.getElementById("turn-indicator");
    this.turnLead = document.getElementById("turn-lead");
    this.turnText = document.getElementById("turn-text");
    this.humanSubstatus = document.getElementById("human-substatus");
    this.aiSubstatus = document.getElementById("ai-substatus");
    this.resultModal = document.getElementById("result-modal");
    this.resultCard = document.getElementById("result-card");
    this.resultModalIcon = document.getElementById("result-modal-icon");
    this.resultModalTitle = document.getElementById("result-modal-title");
    this.resultModalSubtitle = document.getElementById("result-modal-subtitle");
    this.resultLabelHuman = document.getElementById("result-label-human");
    this.resultLabelAi = document.getElementById("result-label-ai");
    this.resultScoreHuman = document.getElementById("result-score-human");
    this.resultScoreDraws = document.getElementById("result-score-draws");
    this.resultScoreAi = document.getElementById("result-score-ai");
    this.resultPlayAgainBtn = document.getElementById("result-play-again-btn");
    this.resultViewBoardBtn = document.getElementById("result-view-board-btn");
    this.resultCloseTimer = null;
    this.replayModal = document.getElementById("replay-modal");
    this.replayStatusText = document.getElementById("replay-status-text");
    this.replayTimeline = document.getElementById("replay-timeline");
    this.replaySkipBtn = document.getElementById("replay-skip-btn");
    this.replayCloseTimer = null;
    this.errorBanner = document.getElementById("error-banner");
    this.errorText = document.getElementById("error-text");
    this.scoreHuman = document.getElementById("score-human");
    this.scoreDraws = document.getElementById("score-draws");
    this.scoreAi = document.getElementById("score-ai");
    this.pillSideHuman = document.getElementById("pill-side-human");
    this.pillMarkHuman = document.getElementById("pill-mark-human");
    this.pillMarkAi = document.getElementById("pill-mark-ai");
    this.pillScoreHuman = document.getElementById("pill-score-human");
    this.pillScoreAi = document.getElementById("pill-score-ai");
    this.statMarkHuman = document.getElementById("stat-mark-human");
    this.statMarkAi = document.getElementById("stat-mark-ai");
    this.labelHuman = document.getElementById("label-human");
    this.labelAi = document.getElementById("label-ai");
    this.winsWrapHuman = document.getElementById("wins-wrap-human");
    this.winsWrapAi = document.getElementById("wins-wrap-ai");
    this.moveTimeline = document.getElementById("move-timeline");
    this.insightModeBadge = document.getElementById("insight-mode-badge");
    this.summaryDifficulty = document.getElementById("summary-difficulty");
    this.summaryStarter = document.getElementById("summary-starter");
    this.insightNodes = document.getElementById("insight-nodes");
    this.insightTime = document.getElementById("insight-time");
    this.insightMove = document.getElementById("insight-move");
    this.srAnnouncer = document.getElementById("sr-announcer");
  }

  renderPlayerSymbols(playerSymbol) {
    const humanIsX = playerSymbol === "X";
    const aiSymbol = humanIsX ? "O" : "X";

    this.pillSideHuman.classList.toggle("is-o", !humanIsX);
    this.pillMarkHuman.textContent = humanIsX ? "✕" : "◯";
    this.pillMarkHuman.className = `mini-mark ${humanIsX ? "mark-x" : "mark-o"}`;

    this.pillMarkAi.textContent = humanIsX ? "◯" : "✕";
    this.pillMarkAi.className = `mini-mark ${humanIsX ? "mark-o" : "mark-x"}`;

    this.pillScoreHuman.className = humanIsX ? "pill-num-x" : "pill-num-o";
    this.pillScoreAi.className = humanIsX ? "pill-num-o" : "pill-num-x";

    this.statMarkHuman.textContent = humanIsX ? "✕" : "◯";
    this.statMarkHuman.className = `stat-mark ${humanIsX ? "mark-x" : "mark-o"}`;
    this.labelHuman.textContent = `You (${playerSymbol})`;
    this.winsWrapHuman.className = `player-wins ${humanIsX ? "wins-x" : "wins-o"}`;

    this.statMarkAi.textContent = humanIsX ? "◯" : "✕";
    this.statMarkAi.className = `stat-mark ${humanIsX ? "mark-o" : "mark-x"}`;
    this.labelAi.textContent = `AI (${aiSymbol})`;
    this.winsWrapAi.className = `player-wins ${humanIsX ? "wins-o" : "wins-x"}`;

    this.resultLabelHuman.textContent = `You (${playerSymbol})`;
    this.resultLabelAi.textContent = `AI (${aiSymbol})`;
  }

  _syncBoardCells(
    cellElements,
    board,
    { isLocked = false, winningLine = null, status = "in_progress", moveOrderMap = {}, interactive = true } = {}
  ) {
    const winSet = new Set(winningLine || []);

    cellElements.forEach((cell, idx) => {
      const symbol = board[idx];
      const previousSymbol = cell.dataset.symbol || "";
      const moveNumber = moveOrderMap[idx] ?? null;

      if (interactive) {
        cell.setAttribute("aria-label", buildCellAriaLabel(idx, symbol));
      }
      cell.classList.remove("is-x", "is-o", "win-x", "win-o");

      if (symbol === "X") {
        cell.classList.add("is-x");
        if (previousSymbol !== "X") {
          cell.innerHTML = X_SVG;
        }
      } else if (symbol === "O") {
        cell.classList.add("is-o");
        if (previousSymbol !== "O") {
          cell.innerHTML = O_SVG;
        }
      } else {
        cell.innerHTML = "";
      }

      // Sync corner move-order badge cleanly without re-triggering SVG stroke animation.
      const existingBadge = cell.querySelector(".move-badge");
      if (symbol !== "" && moveNumber !== null) {
        if (existingBadge) {
          existingBadge.textContent = String(moveNumber);
        } else {
          const badge = document.createElement("span");
          badge.className = "move-badge";
          badge.setAttribute("aria-hidden", "true");
          badge.textContent = String(moveNumber);
          cell.appendChild(badge);
        }
      } else if (existingBadge) {
        existingBadge.remove();
      }

      cell.dataset.symbol = symbol;

      if (winSet.has(idx)) {
        cell.classList.add(symbol === "X" ? "win-x" : "win-o");
      }

      if (interactive) {
        cell.disabled = isLocked || symbol !== "" || status !== "in_progress";
      }
    });
  }

  renderBoard(
    board,
    { isLocked = false, winningLine = null, status = "in_progress", moveOrderMap = {} } = {}
  ) {
    this._syncBoardCells(this.cells, board, {
      isLocked,
      winningLine,
      status,
      moveOrderMap,
      interactive: true,
    });
  }

  setTurnIndicator(state, finalStatus = null, playerSymbol = "X", replayInfo = null) {
    const aiSymbol = playerSymbol === "X" ? "O" : "X";
    this.turnIndicator.classList.remove("thinking", "game-over", "turn-o", "replay");

    if (state === "replay") {
      this.turnIndicator.classList.add("replay");
      if (replayInfo?.isComplete) {
        this.turnLead.textContent = "Replay complete";
        this.turnText.textContent = "Starting new match...";
      } else {
        this.turnLead.textContent = "Match replay";
        this.turnText.textContent = replayInfo
          ? `Move ${replayInfo.currentMove} of ${replayInfo.totalMoves}`
          : "Replaying moves...";
      }
      this.humanSubstatus.textContent = "Replaying...";
      this.aiSubstatus.textContent = "Replaying...";
    } else if (state === "thinking") {
      this.turnIndicator.classList.add("thinking");
      if (aiSymbol === "O") {
        this.turnIndicator.classList.add("turn-o");
      }
      this.turnLead.textContent = `${aiSymbol}'s turn`;
      this.turnText.textContent = "AI is thinking...";
      this.humanSubstatus.textContent = "Waiting...";
      this.aiSubstatus.textContent = "Thinking...";
    } else if (state === "human") {
      if (playerSymbol === "O") {
        this.turnIndicator.classList.add("turn-o");
      }
      this.turnLead.textContent = `${playerSymbol}'s turn`;
      this.turnText.textContent = "Your move!";
      this.humanSubstatus.textContent = "Your turn";
      this.aiSubstatus.textContent = "Waiting...";
    } else {
      this.turnIndicator.classList.add("game-over");
      this.turnLead.textContent = "Match over";
      this.turnText.textContent = "Click New Match to play again";

      if (finalStatus === "human_win") {
        this.humanSubstatus.textContent = "Winner!";
        this.aiSubstatus.textContent = "Defeated";
      } else if (finalStatus === "ai_win") {
        this.humanSubstatus.textContent = "Defeated";
        this.aiSubstatus.textContent = "Winner!";
      } else {
        this.humanSubstatus.textContent = "Draw";
        this.aiSubstatus.textContent = "Draw";
      }
    }
  }

  _renderTimelineInto(container, moveHistory, { highlightLatest = false, emptyText = "No moves yet. Place your first mark." } = {}) {
    container.innerHTML = "";

    if (!moveHistory.length) {
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "timeline-empty";
      emptyMsg.textContent = emptyText;
      container.appendChild(emptyMsg);
      return;
    }

    moveHistory.forEach(({ moveNumber, player, index }, idx) => {
      const row = document.createElement("div");
      row.className = "timeline-item";
      if (highlightLatest && idx === moveHistory.length - 1) {
        row.classList.add("is-latest");
      }

      const numSpan = document.createElement("span");
      numSpan.className = "timeline-move-num";
      numSpan.textContent = `Move ${moveNumber}:`;

      const descSpan = document.createElement("span");
      descSpan.className = `timeline-move-desc ${player === "X" ? "is-x" : "is-o"}`;
      descSpan.textContent = `${player} placed at ${formatCellCoords(index)}`;

      row.append(numSpan, descSpan);
      container.appendChild(row);
    });

    container.scrollTop = container.scrollHeight;
  }

  renderMoveTimeline(moveHistory, { highlightLatest = false } = {}) {
    this._renderTimelineInto(this.moveTimeline, moveHistory, { highlightLatest });
  }

  showReplayModal() {
    if (this.replayCloseTimer) {
      window.clearTimeout(this.replayCloseTimer);
      this.replayCloseTimer = null;
    }
    this.replayModal.classList.remove("hidden", "closing");
    window.requestAnimationFrame(() => {
      this.replaySkipBtn.focus();
    });
  }

  renderReplayStep(
    board,
    { winningLine = null, status = "in_progress", moveOrderMap = {}, replayedMoves = [], totalMoves = 0, isComplete = false } = {}
  ) {
    this._syncBoardCells(this.replayCells, board, {
      winningLine,
      status,
      moveOrderMap,
      interactive: false,
    });
    this._renderTimelineInto(this.replayTimeline, replayedMoves, {
      highlightLatest: replayedMoves.length > 0,
      emptyText: "Starting replay...",
    });

    if (isComplete) {
      this.replayStatusText.textContent = "Replay complete";
      this.replaySkipBtn.textContent = "New Match";
    } else {
      this.replayStatusText.textContent = `Move ${replayedMoves.length} of ${totalMoves}`;
      this.replaySkipBtn.textContent = "Skip & New Match";
    }
  }

  hideReplayModal(immediate = false) {
    if (this.replayCloseTimer) {
      window.clearTimeout(this.replayCloseTimer);
      this.replayCloseTimer = null;
    }

    if (this.replayModal.classList.contains("hidden")) {
      return;
    }

    if (immediate) {
      this.replayModal.classList.add("hidden");
      this.replayModal.classList.remove("closing");
      return;
    }

    this.replayModal.classList.add("closing");
    this.replayCloseTimer = window.setTimeout(() => {
      this.replayModal.classList.add("hidden");
      this.replayModal.classList.remove("closing");
      this.replayCloseTimer = null;
    }, 180);
  }

  showResult(status, playerSymbol = "X", { scores, moveCount = 0 } = {}) {
    if (this.resultCloseTimer) {
      window.clearTimeout(this.resultCloseTimer);
      this.resultCloseTimer = null;
    }

    const aiSymbol = playerSymbol === "X" ? "O" : "X";
    this.resultModal.classList.remove("hidden", "closing");
    this.resultCard.classList.remove("win-x", "win-o", "draw");

    if (scores) {
      this.resultScoreHuman.textContent = String(scores.human);
      this.resultScoreDraws.textContent = String(scores.draws);
      this.resultScoreAi.textContent = String(scores.ai);
    }

    if (status === "human_win") {
      this.resultCard.classList.add(playerSymbol === "X" ? "win-x" : "win-o");
      this.resultModalIcon.innerHTML = TROPHY_SVG;
      this.resultModalTitle.textContent = "You Win!";
      this.resultModalSubtitle.textContent = `Victory as ${playerSymbol} in ${moveCount} moves.`;
      this.announce("Game over. You win!");
    } else if (status === "ai_win") {
      this.resultCard.classList.add(aiSymbol === "X" ? "win-x" : "win-o");
      this.resultModalIcon.innerHTML = AI_CROWN_SVG;
      this.resultModalTitle.textContent = "AI Wins!";
      this.resultModalSubtitle.textContent = `AI completed 3-in-a-row as ${aiSymbol} in ${moveCount} moves.`;
      this.announce("Game over. AI wins!");
    } else if (status === "draw") {
      this.resultCard.classList.add("draw");
      this.resultModalIcon.innerHTML = DRAW_SVG;
      this.resultModalTitle.textContent = "It's a Draw!";
      this.resultModalSubtitle.textContent = "All 9 squares claimed with no winner.";
      this.announce("Game over. It's a draw!");
    }

    window.requestAnimationFrame(() => {
      this.resultPlayAgainBtn.focus();
    });
  }

  hideResult(immediate = false) {
    if (this.resultCloseTimer) {
      window.clearTimeout(this.resultCloseTimer);
      this.resultCloseTimer = null;
    }

    if (this.resultModal.classList.contains("hidden")) {
      return;
    }

    if (immediate) {
      this.resultModal.classList.add("hidden");
      this.resultModal.classList.remove("closing");
      this.resultCard.classList.remove("win-x", "win-o", "draw");
      return;
    }

    this.resultModal.classList.add("closing");
    this.resultCloseTimer = window.setTimeout(() => {
      this.resultModal.classList.add("hidden");
      this.resultModal.classList.remove("closing");
      this.resultCard.classList.remove("win-x", "win-o", "draw");
      this.resultCloseTimer = null;
    }, 180);
  }

  showError(message) {
    this.errorText.textContent = message;
    this.errorBanner.classList.remove("hidden");
  }

  hideError() {
    this.errorBanner.classList.add("hidden");
    this.errorText.textContent = "";
  }

  renderScores(scores) {
    this.scoreHuman.textContent = String(scores.human);
    this.scoreDraws.textContent = String(scores.draws);
    this.scoreAi.textContent = String(scores.ai);
    this.pillScoreHuman.textContent = String(scores.human);
    this.pillScoreAi.textContent = String(scores.ai);
  }

  renderMatchConfig({ difficulty, starter, playerSymbol = "X" }) {
    const aiSymbol = playerSymbol === "X" ? "O" : "X";
    this.insightModeBadge.textContent = DIFFICULTY_BADGES[difficulty] || "Minimax";
    this.summaryDifficulty.textContent = DIFFICULTY_LABELS[difficulty] || "Hard";
    this.summaryStarter.textContent =
      starter === "human"
        ? `You First (${playerSymbol})`
        : `AI First (${aiSymbol})`;
  }

  renderInsights({ nodesEvaluated = null, timeMs = null, aiMove = null } = {}) {
    this.insightNodes.textContent =
      nodesEvaluated !== null ? nodesEvaluated.toLocaleString() : "—";
    this.insightTime.textContent =
      timeMs !== null
        ? timeMs >= 10
          ? `${Math.round(timeMs)} ms`
          : `${timeMs.toFixed(2)} ms`
        : "—";
    this.insightMove.textContent =
      aiMove !== null ? formatCellPosition(aiMove) : "—";
  }

  announce(message) {
    this.srAnnouncer.textContent = "";
    window.setTimeout(() => {
      this.srAnnouncer.textContent = message;
    }, 30);
  }
}
