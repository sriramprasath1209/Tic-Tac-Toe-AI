/**
 * Dedicated Settings module managing match configuration, appearance theme,
 * modal interactions, and localStorage persistence.
 */

const SETTINGS_STORAGE_KEY = "tictactoe_ai_settings_v1";

export const VALID_THEMES = ["light", "mist", "ivory", "slate"];
const VALID_DIFFICULTIES = ["easy", "medium", "hard"];
const VALID_STARTERS = ["human", "ai"];
const VALID_SYMBOLS = ["X", "O"];

const DEFAULT_SETTINGS = {
  theme: "light",
  difficulty: "hard",
  starter: "human",
  playerSymbol: "X",
};

function loadSavedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw);
    return {
      theme: VALID_THEMES.includes(parsed.theme)
        ? parsed.theme
        : DEFAULT_SETTINGS.theme,
      difficulty: VALID_DIFFICULTIES.includes(parsed.difficulty)
        ? parsed.difficulty
        : DEFAULT_SETTINGS.difficulty,
      starter: VALID_STARTERS.includes(parsed.starter)
        ? parsed.starter
        : DEFAULT_SETTINGS.starter,
      playerSymbol: VALID_SYMBOLS.includes(parsed.playerSymbol)
        ? parsed.playerSymbol
        : DEFAULT_SETTINGS.playerSymbol,
    };
  } catch (_err) {
    return { ...DEFAULT_SETTINGS };
  }
}

function persistSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (_err) {
    // Ignore storage errors in restricted browsing modes.
  }
}

export class SettingsManager {
  constructor({
    onDifficultyChange,
    onStarterChange,
    onSymbolChange,
    onThemeChange,
  } = {}) {
    this.state = loadSavedSettings();
    this.callbacks = {
      onDifficultyChange,
      onStarterChange,
      onSymbolChange,
      onThemeChange,
    };

    this.modal = document.getElementById("settings-modal");
    this.openBtn = document.getElementById("open-settings-btn");
    this.closeBtn = document.getElementById("close-settings-btn");
    this.doneBtn = document.getElementById("done-settings-btn");
    this.themeButtons = Array.from(document.querySelectorAll("[data-theme-choice]"));
    this.difficultyButtons = Array.from(document.querySelectorAll("[data-difficulty]"));
    this.starterButtons = Array.from(document.querySelectorAll("[data-starter]"));
    this.symbolButtons = Array.from(document.querySelectorAll("[data-player-symbol]"));
    this.starterHumanBtn = document.getElementById("starter-human-btn");
    this.starterAiBtn = document.getElementById("starter-ai-btn");
    this.lastFocusedElement = null;

    this.applyTheme(this.state.theme);
    this.renderControls();
    this.bindEvents();
  }

  getSettings() {
    return { ...this.state };
  }

  bindEvents() {
    this.openBtn.addEventListener("click", () => this.open());
    this.closeBtn.addEventListener("click", () => this.close());
    this.doneBtn.addEventListener("click", () => this.close());

    this.modal.addEventListener("click", (event) => {
      if (event.target === this.modal) {
        this.close();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !this.modal.classList.contains("hidden")) {
        this.close();
      }
    });

    this.themeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextTheme = btn.dataset.themeChoice;
        if (VALID_THEMES.includes(nextTheme) && nextTheme !== this.state.theme) {
          this.state.theme = nextTheme;
          persistSettings(this.state);
          this.applyTheme(nextTheme);
          this.renderControls();
          this.callbacks.onThemeChange?.(nextTheme);
        }
      });
    });

    this.difficultyButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextDifficulty = btn.dataset.difficulty;
        if (
          VALID_DIFFICULTIES.includes(nextDifficulty) &&
          nextDifficulty !== this.state.difficulty
        ) {
          this.state.difficulty = nextDifficulty;
          persistSettings(this.state);
          this.renderControls();
          this.callbacks.onDifficultyChange?.(nextDifficulty);
        }
      });
    });

    this.symbolButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSymbol = btn.dataset.playerSymbol;
        if (
          VALID_SYMBOLS.includes(nextSymbol) &&
          nextSymbol !== this.state.playerSymbol
        ) {
          this.state.playerSymbol = nextSymbol;
          persistSettings(this.state);
          this.renderControls();
          this.callbacks.onSymbolChange?.(nextSymbol);
        }
      });
    });

    this.starterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextStarter = btn.dataset.starter;
        if (
          VALID_STARTERS.includes(nextStarter) &&
          nextStarter !== this.state.starter
        ) {
          this.state.starter = nextStarter;
          persistSettings(this.state);
          this.renderControls();
          this.callbacks.onStarterChange?.(nextStarter);
        }
      });
    });
  }

  applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }

  renderControls() {
    this.themeButtons.forEach((btn) => {
      const active = btn.dataset.themeChoice === this.state.theme;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    this.difficultyButtons.forEach((btn) => {
      const active = btn.dataset.difficulty === this.state.difficulty;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    this.symbolButtons.forEach((btn) => {
      const active = btn.dataset.playerSymbol === this.state.playerSymbol;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const aiSymbol = this.state.playerSymbol === "X" ? "O" : "X";
    this.starterHumanBtn.textContent = `You First (${this.state.playerSymbol})`;
    this.starterAiBtn.textContent = `AI First (${aiSymbol})`;

    this.starterButtons.forEach((btn) => {
      const active = btn.dataset.starter === this.state.starter;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  open() {
    this.lastFocusedElement = document.activeElement;
    this.modal.classList.remove("hidden");
    this.openBtn.setAttribute("aria-expanded", "true");
    this.closeBtn.focus();
  }

  close() {
    this.modal.classList.add("hidden");
    this.openBtn.setAttribute("aria-expanded", "false");
    if (this.lastFocusedElement && typeof this.lastFocusedElement.focus === "function") {
      this.lastFocusedElement.focus();
    }
  }
}
