// Moves: 1 = cooperate, 0 = cheat. Payoffs are (mine, theirs).
export const T = 5, R = 3, P = 1, S = 0;

export function payoff(mine, theirs) {
  if (mine && theirs) return [R, R];
  if (mine && !theirs) return [S, T];
  if (!mine && theirs) return [T, S];
  return [P, P];
}
