import { beats, townSweep, NICE_FIELD, FORGIVE_MIX } from './core/sweep.js';
import { titForTat, generousTitForTat } from './core/strategies.js';
import { play } from './core/match.js';
import { makeRng } from './core/rng.js';

// Lets a reader rerun a claim on seeds of their own, off the main thread.
const seeds = (from, n) => Array.from({ length: n }, (_, i) => from + i);

onmessage = ({ data: { claim, from } }) => {
  const S = seeds(from, 100);
  const runs = {
    generousPairsEarnMore: () => ({
      wins: S.filter((seed) => play(generousTitForTat(), generousTitForTat(), 200, 0.05, makeRng(seed)).sa
        > play(titForTat(), titForTat(), 200, 0.05, makeRng(seed)).sa).length,
      n: S.length,
    }),
    generousTrailsHeadOn: () => beats(NICE_FIELD, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds: S, selfPlay: false }),
    forgiversSpreadOnTheGrid: () => {
      const town = (mixed) => townSweep({ mix: FORGIVE_MIX, rounds: 10, noise: 0.05, mixed, seeds: S }).forgiversAhead;
      return { grid: town(false), strangers: town(true), n: S.length };
    },
  };
  postMessage({ claim, from, result: runs[claim]() });
};
