// Easy, Normal or Hard. Every sport asks this file how hard it should be.
export const DIFFICULTIES = {
  easy: { name: 'EASY', color: '#2ecc40' },
  normal: { name: 'NORMAL', color: '#ffd43b' },
  hard: { name: 'HARD', color: '#ff2e4d' },
};

// Pick the number for the current difficulty, e.g. byDifficulty(game, { easy: 20, normal: 30, hard: 40 })
export function byDifficulty(game, values) {
  return values[game.difficulty] ?? values.normal;
}
