import { MinesweeperGame } from "./game-engine.js";

const difficulties = {
  easy: { rows: 9, columns: 9, mines: 10, cellSize: "clamp(2.25rem, 7.5vw, 2.8rem)" },
  medium: { rows: 16, columns: 16, mines: 40, cellSize: "2.05rem" },
  expert: { rows: 16, columns: 30, mines: 99, cellSize: "1.8rem" },
};

const boardElement = document.querySelector("#game-board");
const mineCountElement = document.querySelector("#mine-count");
const timerElement = document.querySelector("#timer");
const messageElement = document.querySelector("#game-message");
const faceElement = document.querySelector("#face-status");
const restartButton = document.querySelector("#restart-button");
const flagModeButton = document.querySelector("#flag-mode-button");
const flagModeHint = document.querySelector("#flag-mode-hint");
const difficultyButtons = [...document.querySelectorAll(".difficulty-button")];

let difficulty = "easy";
let game = new MinesweeperGame(difficulties[difficulty]);
let flagMode = false;
let activeIndex = 0;
let timerInterval = null;
let startedAt = null;
let elapsedSeconds = 0;

function resetGame(nextDifficulty = difficulty) {
  difficulty = nextDifficulty;
  game = new MinesweeperGame(difficulties[difficulty]);
  flagMode = false;
  activeIndex = 0;
  startedAt = null;
  elapsedSeconds = 0;
  window.clearInterval(timerInterval);
  timerInterval = null;

  difficultyButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.difficulty === difficulty));
  });
  flagModeButton.setAttribute("aria-pressed", "false");
  flagModeHint.textContent = "关闭";
  render();
}

function render() {
  const focusedIndex = document.activeElement?.dataset?.cellIndex;
  const { rows, columns, mines, cellSize } = difficulties[difficulty];
  boardElement.style.setProperty("--columns", columns);
  boardElement.style.setProperty("--cell-size", cellSize);
  boardElement.setAttribute("aria-label", `${rows} 行 ${columns} 列，${mines} 颗地雷`);
  boardElement.replaceChildren();

  game.cells.forEach((cell, index) => {
    const row = Math.floor(index / columns) + 1;
    const column = (index % columns) + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cell";
    button.dataset.cellIndex = index;
    button.setAttribute("role", "gridcell");
    button.tabIndex = index === activeIndex ? 0 : -1;
    button.addEventListener("focus", () => {
      activeIndex = index;
    });
    button.addEventListener("click", () => handleCellClick(index));
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      handleFlag(index);
    });
    button.addEventListener("keydown", (event) => handleCellKeydown(event, index));

    if (cell.flagged) {
      button.classList.add("is-flagged");
      button.textContent = "⚑";
      button.setAttribute("aria-label", `第 ${row} 行第 ${column} 列，已插旗`);
    } else if (cell.revealed && cell.mine) {
      button.classList.add("is-revealed", "is-mine");
      if (index === game.explodedIndex) {
        button.classList.add("is-exploded");
      }
      button.textContent = "✹";
      button.setAttribute("aria-label", `第 ${row} 行第 ${column} 列，地雷`);
    } else if (cell.revealed) {
      button.classList.add("is-revealed");
      if (cell.adjacent > 0) {
        button.textContent = String(cell.adjacent);
        button.classList.add(`number-${cell.adjacent}`);
      }
      button.setAttribute("aria-label", cell.adjacent
        ? `第 ${row} 行第 ${column} 列，周围有 ${cell.adjacent} 颗地雷`
        : `第 ${row} 行第 ${column} 列，安全`);
    } else {
      button.setAttribute("aria-label", `第 ${row} 行第 ${column} 列，未翻开`);
    }

    if (game.lost && cell.flagged && !cell.mine) {
      button.classList.add("is-incorrect-flag");
      button.setAttribute("aria-label", `第 ${row} 行第 ${column} 列，错误的旗帜`);
    }
    if (game.finished) {
      button.disabled = true;
    }

    boardElement.append(button);
  });

  mineCountElement.textContent = String(game.remainingMines).padStart(3, "0");
  updateTimerDisplay();
  updateStatus();

  if (focusedIndex !== undefined) {
    boardElement.querySelector(`[data-cell-index="${focusedIndex}"]`)?.focus({ preventScroll: true });
  }
}

function handleCellClick(index) {
  activeIndex = index;
  if (flagMode) {
    handleFlag(index);
    return;
  }
  game.reveal(index);
  syncTimer();
  render();
}

function handleFlag(index) {
  activeIndex = index;
  game.toggleFlag(index);
  render();
}

function handleCellKeydown(event, index) {
  const columns = difficulties[difficulty].columns;
  let nextIndex = index;

  switch (event.key) {
    case "ArrowUp":
      nextIndex = index - columns;
      break;
    case "ArrowDown":
      nextIndex = index + columns;
      break;
    case "ArrowLeft":
      nextIndex = index - 1;
      break;
    case "ArrowRight":
      nextIndex = index + 1;
      break;
    case "f":
    case "F":
      event.preventDefault();
      handleFlag(index);
      return;
    default:
      return;
  }

  if (nextIndex >= 0 && nextIndex < game.cells.length) {
    if (Math.abs((nextIndex % columns) - (index % columns)) <= 1) {
      event.preventDefault();
      activeIndex = nextIndex;
      boardElement.querySelector(`[data-cell-index="${nextIndex}"]`)?.focus();
    }
  }
}

function syncTimer() {
  if (!game.started) {
    return;
  }

  if (game.finished) {
    updateTimerDisplay();
    window.clearInterval(timerInterval);
    timerInterval = null;
    return;
  }
  if (timerInterval !== null) {
    return;
  }

  startedAt = Date.now();
  timerInterval = window.setInterval(() => {
    updateTimerDisplay();
    if (game.finished) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }, 250);
}

function updateTimerDisplay() {
  elapsedSeconds = startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000);
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  timerElement.textContent = String(Math.min(elapsedSeconds, 99999)).padStart(3, "0");
  timerElement.setAttribute("aria-label", `用时 ${minutes} 分 ${seconds} 秒`);
}

function updateStatus() {
  if (game.won) {
    messageElement.textContent = `太棒了！你找出了所有安全格，用时 ${elapsedSeconds} 秒。`;
    faceElement.textContent = "😎";
    return;
  }
  if (game.lost) {
    messageElement.textContent = "踩到地雷了！没关系，再试一次吧。";
    faceElement.textContent = "😵";
    return;
  }
  if (flagMode) {
    messageElement.textContent = "旗帜模式已开启，点击方格插旗；再点一次即可取消。";
    faceElement.textContent = "🚩";
    return;
  }
  messageElement.textContent = game.started
    ? "继续根据数字推理，找出安全的方格。"
    : "点击任意方格开始，首次点击及周围都安全。";
  faceElement.textContent = game.started ? "😃" : "🙂";
}

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => resetGame(button.dataset.difficulty));
});

restartButton.addEventListener("click", () => resetGame());

flagModeButton.addEventListener("click", () => {
  flagMode = !flagMode;
  flagModeButton.setAttribute("aria-pressed", String(flagMode));
  flagModeHint.textContent = flagMode ? "开启" : "关闭";
  updateStatus();
});

resetGame();
