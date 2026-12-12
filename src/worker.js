import { beats, townSweep, NICE_FIELD } from './core/sweep.js';
import { makeRoster } from './core/strategies.js';

// Lets a reader rerun a claim on seeds of their own, off the main thread.
const seeds = (from, n) => Array.from({ length: n }, (_, i) => from + i);
const mix = [30, 30, 40, 0, 0, 0, 0];

onmessage = ({ data: { claim, from } }) => {
  const S = seeds(from, 100);
  const runs = {
    oneShotCheatWins: () => beats(makeRoster, 'Always cheat', 'Tit for tat', { rounds: 1, noise: 0, seeds: S }),
    longGameTftBeatsCheat: () => beats(makeRoster, 'Tit for tat', 'Always cheat', { rounds: 200, noise: 0, seeds: S }),
    generousWinsAmongNice: () => beats(NICE_FIELD, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds: S }),
    generousLosesInFullRoster: () => beats(makeRoster, 'Generous tit for tat', 'Tit for tat', { rounds: 200, noise: 0.05, seeds: S }),
    neighboursProtectCooperators: () => ({
      spatial: townSweep({ mix, rounds: 2, mixed: false, seeds: S }),
      mixed: townSweep({ mix, rounds: 2, mixed: true, seeds: S }),
    }),
  };
  postMessage({ claim, from, result: runs[claim]() });
};
