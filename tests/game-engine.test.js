import test from "node:test";
import assert from "node:assert/strict";

import { MinesweeperGame } from "../src/game-engine.js";

test("the first revealed cell and its neighbors are always safe", () => {
  const game = new MinesweeperGame({ rows: 9, columns: 9, mines: 10, random: () => 0 });

  assert.equal(game.reveal(40), true);

  for (let row = 3; row <= 5; row += 1) {
    for (let column = 3; column <= 5; column += 1) {
      assert.equal(game.getCell(row * 9 + column).mine, false);
    }
  }
  assert.equal(game.getCell(40).revealed, true);
});

test("flags update the remaining count and prevent a cell from being revealed", () => {
  const game = new MinesweeperGame({ rows: 4, columns: 4, mines: 2 });

  assert.equal(game.toggleFlag(0), true);
  assert.equal(game.remainingMines, 1);
  assert.equal(game.reveal(0), false);
  assert.equal(game.started, false);
  assert.equal(game.toggleFlag(0), true);
  assert.equal(game.remainingMines, 2);
});

test("revealing a mine ends the game and later actions are ignored", () => {
  const game = new MinesweeperGame({ rows: 4, columns: 4, mines: 1, random: () => 0.999 });

  game.reveal(0);
  assert.equal(game.getCell(15).mine, true);
  assert.equal(game.reveal(15), true);
  assert.equal(game.lost, true);
  assert.equal(game.getCell(15).revealed, true);
  assert.equal(game.reveal(1), false);
  assert.equal(game.toggleFlag(1), false);
});

test("revealing every safe cell wins the game", () => {
  const game = new MinesweeperGame({ rows: 5, columns: 5, mines: 3, random: () => 0 });

  game.reveal(12);
  game.cells.forEach((cell, index) => {
    if (!cell.mine && !cell.revealed) {
      game.reveal(index);
    }
  });

  assert.equal(game.won, true);
  assert.equal(game.finished, true);
});

test("invalid board dimensions and mine counts are rejected", () => {
  assert.throws(() => new MinesweeperGame({ rows: 1, columns: 4, mines: 1 }), RangeError);
  assert.throws(() => new MinesweeperGame({ rows: 4, columns: 4, mines: 16 }), RangeError);
});
