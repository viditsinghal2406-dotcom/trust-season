import { play } from './match.js';

// Round robin. Every pair meets once; each strategy also meets a copy of itself
// (counted once, from one side). Score = average points per round over all its matches.
export function roundRobin(roster, rounds, noise, rng, { selfPlay = true } = {}) {
  const totals = roster.map(() => 0);
  const games = roster.map(() => 0);
  for (let i = 0; i < roster.length; i++) {
    for (let j = i; j < roster.length; j++) {
      if (i === j && !selfPlay) continue;
      const r = play(roster[i], roster[j], rounds, noise, rng);
      totals[i] += r.sa; games[i] += rounds;
      if (i !== j) { totals[j] += r.sb; games[j] += rounds; }
    }
  }
  return roster
    .map((s, i) => ({ name: s.name, total: totals[i], perRound: totals[i] / games[i] }))
    .sort((x, y) => y.perRound - x.perRound);
}
