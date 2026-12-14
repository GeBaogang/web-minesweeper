export class MinesweeperGame {
  constructor({ rows, columns, mines, random = Math.random }) {
    if (!Number.isInteger(rows) || rows < 2) {
      throw new RangeError("rows must be an integer greater than 1");
    }
    if (!Number.isInteger(columns) || columns < 2) {
      throw new RangeError("columns must be an integer greater than 1");
    }
    if (!Number.isInteger(mines) || mines < 1 || mines >= rows * columns) {
      throw new RangeError("mines must be an integer between 1 and the number of cells");
    }

    this.rows = rows;
    this.columns = columns;
    this.mineTotal = mines;
    this.random = random;
    this.cells = Array.from({ length: rows * columns }, () => ({
      mine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
    }));
    this.started = false;
    this.won = false;
    this.lost = false;
    this.explodedIndex = null;
    this.revealedSafeCount = 0;
    this.flagCount = 0;
  }

  get remainingMines() {
    return this.mineTotal - this.flagCount;
  }

  get finished() {
    return this.won || this.lost;
  }

  getCell(index) {
    return this.cells[index];
  }

  toggleFlag(index) {
    const cell = this.cells[index];
    if (!cell || cell.revealed || this.finished) {
      return false;
    }

    cell.flagged = !cell.flagged;
    this.flagCount += cell.flagged ? 1 : -1;
    return true;
  }

  reveal(index) {
    const firstCell = this.cells[index];
    if (!firstCell || firstCell.revealed || firstCell.flagged || this.finished) {
      return false;
    }

    if (!this.started) {
      this.started = true;
      this.placeMines(index);
    }

    if (firstCell.mine) {
      this.explodedIndex = index;
      this.lost = true;
      this.cells.forEach((cell) => {
        if (cell.mine) {
          cell.revealed = true;
        }
      });
      return true;
    }

    this.revealSafeRegion(index);
    if (this.revealedSafeCount === this.cells.length - this.mineTotal) {
      this.won = true;
    }
    return true;
  }

  placeMines(safeIndex) {
    const safeRow = Math.floor(safeIndex / this.columns);
    const safeColumn = safeIndex % this.columns;
    let candidates = this.cells
      .map((_, index) => index)
      .filter((index) => {
        const row = Math.floor(index / this.columns);
        const column = index % this.columns;
        return Math.abs(row - safeRow) > 1 || Math.abs(column - safeColumn) > 1;
      });

    if (candidates.length < this.mineTotal) {
      candidates = this.cells.map((_, index) => index).filter((index) => index !== safeIndex);
    }

    for (let count = 0; count < this.mineTotal; count += 1) {
      const selected = Math.floor(this.random() * candidates.length);
      this.cells[candidates.splice(selected, 1)[0]].mine = true;
    }

    this.cells.forEach((cell, index) => {
      if (!cell.mine) {
        cell.adjacent = this.neighborIndices(index).filter((neighbor) => this.cells[neighbor].mine).length;
      }
    });
  }

  revealSafeRegion(startIndex) {
    const pending = [startIndex];
    while (pending.length > 0) {
      const index = pending.pop();
      const cell = this.cells[index];
      if (cell.revealed || cell.flagged || cell.mine) {
        continue;
      }

      cell.revealed = true;
      this.revealedSafeCount += 1;
      if (cell.adjacent === 0) {
        pending.push(...this.neighborIndices(index));
      }
    }
  }

  neighborIndices(index) {
    const row = Math.floor(index / this.columns);
    const column = index % this.columns;
    const neighbors = [];

    for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
      for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
        if (rowOffset === 0 && columnOffset === 0) {
          continue;
        }
        const neighborRow = row + rowOffset;
        const neighborColumn = column + columnOffset;
        if (neighborRow >= 0 && neighborRow < this.rows && neighborColumn >= 0 && neighborColumn < this.columns) {
          neighbors.push(neighborRow * this.columns + neighborColumn);
        }
      }
    }

    return neighbors;
  }
}
